"""Per-account AI planning assistant: encrypted provider settings and proposals.

The API key is stored only as AES-256-GCM ciphertext (AAD = account id) under the
server master key UNIFR_AI_ENCRYPTION_KEY and is never returned, logged or echoed.
"""

import json
import os
import re
import time
from collections.abc import Iterator
from datetime import datetime, timezone
from typing import Annotated, Any, Literal, Self

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from fastapi import APIRouter, Depends, Header, Request
from pydantic import Field, SecretStr, field_validator, model_validator
from sqlalchemy import create_engine, delete, insert, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.exc import SQLAlchemyError

from . import ai_providers
from .account_models import Contract, PrivateError, validate_plan
from .account_repository import AccountRepository, ai_limits, ai_settings
from .account_routes import cookie_auth, secret
from .account_security import AccountError, digest, token
from .ai_agent import Agent
from .catalogue_read import CatalogueReadService
from .catalogue_routes import catalogue_engine
from .config import Settings

SEMESTER = r"^(AS|SS)-20\d{2}$"
HOURLY_ACCOUNT_LIMIT = 30
HOURLY_GLOBAL_LIMIT = 300
VALIDATION_TIMEOUT = 20.0

router = APIRouter(
    prefix="/api/v1/account/ai",
    tags=["account-ai"],
    dependencies=[Depends(cookie_auth)],
    responses={
        code: {"model": PrivateError} for code in (400, 401, 403, 409, 413, 422, 429, 502, 503)
    },
)


class AiSettings(Contract):
    available: bool
    configured: bool
    provider: Literal["anthropic", "openai_compatible"] | None = None
    model: str | None = None
    base_url: str | None = None
    key_last4: str | None = None


class AiSettingsUpdate(Contract):
    provider: Literal["anthropic", "openai_compatible"]
    model: str = Field(min_length=1, max_length=100)
    base_url: str | None = Field(default=None, max_length=500)
    api_key: SecretStr = Field(min_length=8, max_length=400)

    @field_validator("model")
    @classmethod
    def clean_model(cls, value: str) -> str:
        value = value.strip()
        if not value or not re.fullmatch(r"[\w.:/@+-]+", value):
            raise ValueError("Invalid model")
        return value


class AiModelsRequest(Contract):
    provider: Literal["anthropic", "openai_compatible"]
    base_url: str | None = Field(default=None, max_length=500)
    api_key: SecretStr | None = Field(default=None, min_length=8, max_length=400)


class AiModel(Contract):
    id: str
    name: str | None = None


class AiModels(Contract):
    models: list[AiModel]


class AiHistoryItem(Contract):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=8000)


class AiProposeRequest(Contract):
    plan: dict[str, Any]
    semester: str = Field(pattern=SEMESTER)
    goal: str = Field(min_length=1, max_length=2000)
    language: Literal["de", "fr", "en"]
    requirements: dict[str, Any] | None = None
    history: list[AiHistoryItem] = Field(default_factory=list, max_length=10)

    @field_validator("plan")
    @classmethod
    def valid_plan(cls, value: dict[str, Any]) -> dict[str, Any]:
        return validate_plan(value)

    @field_validator("requirements")
    @classmethod
    def bounded(cls, value: dict[str, Any] | None) -> dict[str, Any] | None:
        if value is not None and len(json.dumps(value, ensure_ascii=False)) > 200_000:
            raise ValueError("Requirements too large")
        return value

    @model_validator(mode="after")
    def known_semester(self) -> Self:
        if self.semester not in self.plan["semesters"]:
            raise ValueError("Unknown semester")
        return self


class AiOperation(Contract):
    op: Literal["add", "remove", "move", "swap"]
    code: str
    semester: str | None
    replaces: str | None
    rationale: str


class AiProposal(Contract):
    id: str
    summary: str
    operations: list[AiOperation]
    warnings: list[str]
    model: str


def master_key() -> bytes | None:
    value = Settings().ai_encryption_key.strip()
    if not re.fullmatch(r"[0-9a-fA-F]{64}", value):
        return None
    return bytes.fromhex(value)


def encrypt(key: bytes, user_id: str, plaintext: str) -> tuple[bytes, bytes]:
    nonce = os.urandom(12)
    return AESGCM(key).encrypt(nonce, plaintext.encode(), user_id.encode()), nonce


def decrypt(key: bytes, user_id: str, ciphertext: bytes, nonce: bytes) -> str:
    return AESGCM(key).decrypt(nonce, ciphertext, user_id.encode()).decode()


class AiRepository(AccountRepository):
    def _limit(self, conn: Any, user_id: str) -> None:
        """Hourly fixed-window counters; a blocked attempt rolls back with its transaction."""
        window = int(time.time()) // 3600
        conn.execute(delete(ai_limits).where(ai_limits.c.window < window))
        for key, maximum in (
            ("ai:global", HOURLY_GLOBAL_LIMIT),
            ("ai:user:" + user_id, HOURLY_ACCOUNT_LIMIT),
        ):
            stmt = (pg_insert if conn.dialect.name == "postgresql" else sqlite_insert)(ai_limits)
            stmt = stmt.values(key=digest(key), window=window, attempts=1)
            count = conn.execute(
                stmt.on_conflict_do_update(
                    index_elements=[ai_limits.c.key], set_={"attempts": ai_limits.c.attempts + 1}
                ).returning(ai_limits.c.attempts)
            ).scalar_one()
            if count > maximum:
                raise AccountError(429, "Try again later")

    def read(self, cookie: str | None) -> AiSettings:
        with self.engine.begin() as conn:
            owner = self._owner(conn, cookie)
            row = conn.execute(select(ai_settings).where(ai_settings.c.user_id == owner.id)).first()
        if row is None:
            return AiSettings(available=master_key() is not None, configured=False)
        return AiSettings(
            available=master_key() is not None,
            configured=True,
            provider=row.provider,
            model=row.model,
            base_url=row.base_url,
            key_last4=row.key_last4,
        )

    def begin_call(self, cookie: str | None) -> str:
        """Authenticate and consume one unit of the hourly provider-call budget."""
        with self.engine.begin() as conn:
            owner = self._owner(conn, cookie)
            self._limit(conn, owner.id)
            return str(owner.id)

    def configured(self, cookie: str | None) -> bool:
        with self.engine.begin() as conn:
            owner = self._owner(conn, cookie)
            row = conn.execute(
                select(ai_settings.c.user_id).where(ai_settings.c.user_id == owner.id)
            ).first()
        return row is not None

    def save(self, cookie: str | None, body: AiSettingsUpdate, base_url: str | None) -> None:
        key = master_key()
        assert key is not None
        with self.engine.begin() as conn:
            owner = self._owner(conn, cookie)
            plaintext = body.api_key.get_secret_value()
            ciphertext, nonce = encrypt(key, owner.id, plaintext)
            conn.execute(delete(ai_settings).where(ai_settings.c.user_id == owner.id))
            conn.execute(
                insert(ai_settings).values(
                    user_id=owner.id,
                    provider=body.provider,
                    base_url=base_url,
                    model=body.model,
                    key_ciphertext=ciphertext,
                    key_nonce=nonce,
                    key_last4=plaintext[-4:],
                    updated_at=datetime.now(timezone.utc).isoformat(),
                )
            )

    def remove(self, cookie: str | None) -> None:
        with self.engine.begin() as conn:
            owner = self._owner(conn, cookie)
            conn.execute(delete(ai_settings).where(ai_settings.c.user_id == owner.id))

    def credentials(self, user_id: str) -> tuple[str, str, str | None, str]:
        key = master_key()
        assert key is not None
        with self.engine.connect() as conn:
            row = conn.execute(select(ai_settings).where(ai_settings.c.user_id == user_id)).first()
        if row is None:
            raise AccountError(400, "ai_not_configured")
        try:
            plaintext = decrypt(key, user_id, row.key_ciphertext, row.key_nonce)
        except InvalidTag as error:
            # Master key rotated or row tampered with: the user must re-enter the key.
            raise AccountError(400, "ai_not_configured") from error
        return row.provider, row.model, row.base_url, plaintext


def ai_repository(
    expected_owner: Annotated[str | None, Header(alias="X-Unifr-Account")] = None,
) -> Iterator[AiRepository]:
    engine = create_engine(Settings().database_url)
    try:
        yield AiRepository(engine, expected_owner=expected_owner)
    finally:
        engine.dispose()


AiRepo = Annotated[AiRepository, Depends(ai_repository)]


def require_available() -> None:
    if master_key() is None:
        raise AccountError(503, "ai_unavailable")


def provider_failure(error: ai_providers.ProviderError) -> AccountError:
    return AccountError(502, error.code)


@router.get("/settings", response_model=AiSettings)
def read_settings(request: Request, repo: AiRepo) -> AiSettings:
    return repo.read(secret(request))


def vetted_base_url(provider: str, value: str | None) -> str | None:
    if provider != "openai_compatible":
        return None
    if not value:
        raise AccountError(400, "invalid_base_url")
    try:
        base_url = ai_providers.normalize_base_url(value)
        ai_providers.resolve_public(base_url)
    except ai_providers.InvalidBaseUrl as error:
        raise AccountError(400, "invalid_base_url") from error
    return base_url


@router.put("/settings", response_model=AiSettings)
def write_settings(body: AiSettingsUpdate, request: Request, repo: AiRepo) -> AiSettings:
    require_available()
    cookie = secret(request)
    base_url = vetted_base_url(body.provider, body.base_url)
    repo.begin_call(cookie)
    provider = ai_providers.create_provider(
        body.provider, body.model, body.api_key.get_secret_value(), base_url
    )
    try:
        provider.validate(VALIDATION_TIMEOUT)
    except ai_providers.ProviderError as error:
        if error.code == "provider_auth":
            raise AccountError(400, "provider_auth") from error
        raise provider_failure(error) from error
    repo.save(cookie, body, base_url)
    return repo.read(cookie)


@router.post("/models", response_model=AiModels)
def list_models(body: AiModelsRequest, request: Request, repo: AiRepo) -> AiModels:
    """List the provider's models with the entered key, or the saved one when omitted."""
    require_available()
    cookie = secret(request)
    base_url = vetted_base_url(body.provider, body.base_url)
    user_id = repo.begin_call(cookie)
    if body.api_key is not None:
        key = body.api_key.get_secret_value()
    else:
        stored_provider, _, stored_base_url, key = repo.credentials(user_id)
        # A saved key is only reused for the provider and endpoint it was saved for.
        if stored_provider != body.provider or stored_base_url != base_url:
            raise AccountError(400, "ai_not_configured")
    provider = ai_providers.create_provider(body.provider, "", key, base_url)
    try:
        models = provider.models(VALIDATION_TIMEOUT)
    except ai_providers.ProviderError as error:
        if error.code == "provider_auth":
            raise AccountError(400, "provider_auth") from error
        raise provider_failure(error) from error
    return AiModels(
        models=[AiModel(id=m.id, name=m.name) for m in models[: ai_providers.MAX_MODELS]]
    )


@router.delete("/settings", status_code=204)
def delete_settings(request: Request, repo: AiRepo) -> None:
    repo.remove(secret(request))


@router.post("/propose", response_model=AiProposal)
def propose(body: AiProposeRequest, request: Request, repo: AiRepo) -> AiProposal:
    cookie = secret(request)
    is_configured = repo.configured(cookie)  # authenticate before revealing availability
    require_available()
    if not is_configured:
        raise AccountError(400, "ai_not_configured")
    user_id = repo.begin_call(cookie)
    name, model, base_url, key = repo.credentials(user_id)
    try:
        catalogue: CatalogueReadService | None = CatalogueReadService(
            catalogue_engine(Settings().database_url)
        )
    except SQLAlchemyError:
        catalogue = None
    agent = Agent(
        ai_providers.create_provider(name, model, key, base_url),
        catalogue,
        plan=body.plan,
        semester=body.semester,
        goal=body.goal,
        language=body.language,
        requirements=body.requirements,
        history=[item.model_dump() for item in body.history],
    )
    try:
        result = agent.run()
    except ai_providers.ProviderError as error:
        raise provider_failure(error) from error
    return AiProposal(
        id=token(),
        summary=result.summary,
        operations=[AiOperation(**op.model_dump()) for op in result.operations],
        warnings=result.warnings,
        model=model,
    )
