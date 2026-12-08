"""AI assistant boundary: encrypted settings, SSRF guard, limits and validated proposals."""

import copy

import pytest
from cryptography.exceptions import InvalidTag
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select

from unifr_api import ai_providers, ai_routes
from unifr_api.account_repository import ai_settings
from unifr_api.ai_providers import ProviderError, ToolCall, Turn
from unifr_api.catalogue import SqlCatalogueRepository
from unifr_api.main import app
from test_accounts import ORIGIN, PASSWORD, plan, register
from test_catalogue_api import publish

KEY = "ab" * 32
API_KEY = "sk-test-SECRET-value-1234"
AI = "/api/v1/account/ai"


@pytest.fixture
def client(tmp_path, monkeypatch):
    from alembic import command
    from alembic.config import Config

    url = f"sqlite:///{tmp_path}/ai.sqlite"
    monkeypatch.setenv("UNIFR_DATABASE_URL", url)
    monkeypatch.setenv("UNIFR_ACCOUNT_ORIGINS", f'["{ORIGIN}"]')
    monkeypatch.setenv("UNIFR_AI_ENCRYPTION_KEY", KEY)
    command.upgrade(Config("alembic.ini"), "head")
    with TestClient(app, base_url=ORIGIN, headers={"Origin": ORIGIN}) as client:
        client.db_url = url
        yield client


class FakeProvider:
    def __init__(self, turns=None, fail=None):
        self.model = "fake"
        self.turns = list(turns or [])
        self.fail = fail
        self.seen = []

    def validate(self, timeout):
        if self.fail:
            raise ProviderError(self.fail)

    def models(self, timeout):
        if self.fail:
            raise ProviderError(self.fail)
        return [
            ai_providers.ModelInfo("claude-sonnet-5-5", "Claude Sonnet 5.5"),
            ai_providers.ModelInfo("claude-haiku-5-5"),
        ]

    def complete(self, system, messages, tools, timeout):
        self.seen.append(copy.deepcopy(messages))
        if self.fail:
            raise ProviderError(self.fail)
        return self.turns.pop(0)


@pytest.fixture
def fake(monkeypatch):
    holder = {"provider": FakeProvider(), "calls": []}

    def create(*args):
        holder["calls"].append(args)
        return holder["provider"]

    monkeypatch.setattr(ai_providers, "create_provider", create)
    return holder


def configure(client):
    response = client.put(
        AI + "/settings",
        json={"provider": "anthropic", "model": "claude-sonnet-5-5", "api_key": API_KEY},
    )
    assert response.status_code == 200, response.text
    return response


def test_settings_round_trip_never_echoes_key_and_binds_ciphertext(client, fake):
    register(client)
    assert client.get(AI + "/settings").json() == {
        "available": True,
        "configured": False,
        "provider": None,
        "model": None,
        "base_url": None,
        "key_last4": None,
    }
    response = configure(client)
    assert API_KEY not in response.text
    assert response.json() == {
        "available": True,
        "configured": True,
        "provider": "anthropic",
        "model": "claude-sonnet-5-5",
        "base_url": None,
        "key_last4": "1234",
    }
    assert API_KEY not in client.get(AI + "/settings").text
    with create_engine(client.db_url).connect() as conn:
        row = conn.execute(select(ai_settings)).one()
    assert API_KEY.encode() not in row.key_ciphertext
    assert ai_routes.decrypt(bytes.fromhex(KEY), row.user_id, row.key_ciphertext, row.key_nonce)
    with pytest.raises(InvalidTag):
        ai_routes.decrypt(bytes.fromhex(KEY), "other-user", row.key_ciphertext, row.key_nonce)
    assert client.delete(AI + "/settings").status_code == 204
    assert client.get(AI + "/settings").json()["configured"] is False


def test_auth_owner_mismatch_and_provider_auth(client, fake):
    assert client.get(AI + "/settings").status_code == 401
    created = register(client)
    assert client.get(AI + "/settings", headers={"X-Unifr-Account": "other"}).status_code == 409
    assert (
        client.get(AI + "/settings", headers={"X-Unifr-Account": created["accountId"]}).status_code
        == 200
    )
    fake["provider"] = FakeProvider(fail="provider_auth")
    response = client.put(
        AI + "/settings", json={"provider": "anthropic", "model": "m", "api_key": API_KEY}
    )
    assert response.status_code == 400 and response.json() == {"detail": "provider_auth"}
    assert API_KEY not in response.text
    bad = client.put(AI + "/settings", json={"provider": "anthropic", "model": "m", "api_key": "x"})
    assert bad.status_code == 422 and bad.json() == {"detail": "Invalid input"}


def test_unavailable_without_master_key(client, fake, monkeypatch):
    register(client)
    monkeypatch.delenv("UNIFR_AI_ENCRYPTION_KEY")
    assert client.get(AI + "/settings").json()["available"] is False
    response = client.put(
        AI + "/settings", json={"provider": "anthropic", "model": "m", "api_key": API_KEY}
    )
    assert response.status_code == 503 and response.json() == {"detail": "ai_unavailable"}
    propose = client.post(AI + "/propose", json=request_body())
    assert propose.status_code == 503


@pytest.mark.parametrize(
    "url",
    [
        "https://127.0.0.1/v1",
        "https://10.1.2.3/v1",
        "https://169.254.169.254/latest",
        "https://100.64.0.1/v1",
        "https://[::1]/v1",
        "http://api.example.com/v1",
        "https://user:pw@api.example.com/v1",
        None,
    ],
)
def test_ssrf_rejections(client, fake, url):
    register(client)
    response = client.put(
        AI + "/settings",
        json={"provider": "openai_compatible", "model": "m", "base_url": url, "api_key": API_KEY},
    )
    assert response.status_code == 400 and response.json() == {"detail": "invalid_base_url"}


def test_public_base_url_is_pinned(monkeypatch):
    monkeypatch.setattr(
        ai_providers.socket,
        "getaddrinfo",
        lambda *a, **k: [(2, 1, 6, "", ("93.184.216.34", 443))],
    )
    assert ai_providers.resolve_public("https://llm.example.com/v1/") == (
        "llm.example.com",
        443,
        "93.184.216.34",
        "/v1",
    )
    monkeypatch.setattr(
        ai_providers.socket,
        "getaddrinfo",
        lambda *a, **k: [(2, 1, 6, "", ("93.184.216.34", 443)), (2, 1, 6, "", ("10.0.0.1", 443))],
    )
    with pytest.raises(ai_providers.InvalidBaseUrl):
        ai_providers.resolve_public("https://rebind.example.com")


def test_rate_limit(client, fake, monkeypatch):
    register(client)
    monkeypatch.setattr(ai_routes, "HOURLY_ACCOUNT_LIMIT", 2)
    configure(client)
    configure(client)
    response = client.put(
        AI + "/settings", json={"provider": "anthropic", "model": "m", "api_key": API_KEY}
    )
    assert response.status_code == 429
    assert int(response.headers["retry-after"]) > 0


def scenario_plan():
    value = plan()
    value["semesters"] = ["AS-2026", "SS-2027"]

    def course(cid, code, status, semester, pinned=False):
        return {
            "id": cid,
            "code": code,
            "titles": {"en": code},
            "ects": 6,
            "status": status,
            "semester": semester,
            "pinned": pinned,
            "offering": None,
        }

    value["scenarios"][0]["courses"] = [
        course("a", "C1", "completed", "AS-2026"),
        course("b", "C3", "planned", "SS-2027"),
        course("c", "X9", "planned", "SS-2027", pinned=True),
    ]
    return value


def request_body(**overrides):
    body = {
        "plan": scenario_plan(),
        "semester": "SS-2027",
        "goal": "Lighter semester with French courses",
        "language": "en",
        "requirements": {"remainingEcts": 30},
        "history": [{"role": "user", "content": "earlier"}],
    }
    body.update(overrides)
    return body


def test_propose_validates_operations(client, fake):
    publish(SqlCatalogueRepository(create_engine(client.db_url), allow_sqlite=True))
    register(client)
    configure(client)
    fake["provider"] = provider = FakeProvider(
        turns=[
            Turn(calls=[ToolCall("t1", "search_courses", {"language": "fr", "term": "SS-2027"})]),
            Turn(
                text="done",
                calls=[
                    ToolCall(
                        "t2",
                        "propose_changes",
                        {
                            "summary": "Swap in Écologie.",
                            "operations": [
                                {
                                    "op": "swap",
                                    "code": "C2",
                                    "semester": "SS-2027",
                                    "replaces": "C3",
                                    "rationale": "French",
                                },
                                {
                                    "op": "add",
                                    "code": "C1",
                                    "semester": "SS-2027",
                                    "rationale": "x",
                                },
                                {"op": "remove", "code": "X9", "rationale": "pinned"},
                                {"op": "add", "code": "NOPE", "rationale": "x"},
                                {
                                    "op": "add",
                                    "code": "C2",
                                    "semester": "AS-2026",
                                    "rationale": "x",
                                },
                            ],
                        },
                    )
                ],
            ),
        ]
    )
    response = client.post(AI + "/propose", json=request_body())
    assert response.status_code == 200, response.text
    proposal = response.json()
    assert proposal["summary"] == "Swap in Écologie."
    assert proposal["model"] == "claude-sonnet-5-5"
    assert proposal["operations"] == [
        {
            "op": "swap",
            "code": "C2",
            "semester": "SS-2027",
            "replaces": "C3",
            "rationale": "French",
        }
    ]
    assert len(proposal["warnings"]) == 4
    tool_result = provider.seen[1][-1]["results"][0][1]
    assert '"C2"' in tool_result and '"C1"' not in tool_result
    assert "Lighter semester" in provider.seen[0][0]["text"]


def test_propose_errors(client, fake):
    register(client)
    assert client.post(AI + "/propose", json=request_body()).json() == {
        "detail": "ai_not_configured"
    }
    assert client.post(AI + "/propose", json=request_body(semester="AS-2030")).status_code == 422
    configure(client)
    fake["provider"] = FakeProvider(fail="provider_quota")
    response = client.post(AI + "/propose", json=request_body())
    assert response.status_code == 502 and response.json() == {"detail": "provider_quota"}


def test_account_deletion_removes_settings(client, fake):
    register(client)
    configure(client)
    response = client.request("DELETE", "/api/v1/account", json={"password": PASSWORD})
    assert response.status_code == 204
    with create_engine(client.db_url).connect() as conn:
        assert conn.execute(select(ai_settings)).first() is None


PUBLIC_DNS = [(2, 1, 6, "", ("93.184.216.34", 443))]


def test_models_with_entered_and_stored_key(client, fake, monkeypatch):
    register(client)
    response = client.post(AI + "/models", json={"provider": "anthropic", "api_key": API_KEY})
    assert response.status_code == 200, response.text
    assert response.json() == {
        "models": [
            {"id": "claude-sonnet-5-5", "name": "Claude Sonnet 5.5"},
            {"id": "claude-haiku-5-5", "name": None},
        ]
    }
    assert API_KEY not in response.text
    assert fake["calls"][-1] == ("anthropic", "", API_KEY, None)
    # No key and nothing saved.
    missing = client.post(AI + "/models", json={"provider": "anthropic", "api_key": None})
    assert missing.status_code == 400 and missing.json() == {"detail": "ai_not_configured"}
    configure(client)
    stored = client.post(AI + "/models", json={"provider": "anthropic"})
    assert stored.status_code == 200
    assert fake["calls"][-1] == ("anthropic", "", API_KEY, None)
    # The saved key is never sent to a different provider or endpoint.
    monkeypatch.setattr(ai_providers.socket, "getaddrinfo", lambda *a, **k: PUBLIC_DNS)
    other = client.post(
        AI + "/models",
        json={"provider": "openai_compatible", "base_url": "https://llm.example.com/v1"},
    )
    assert other.status_code == 400 and other.json() == {"detail": "ai_not_configured"}
    short = client.post(AI + "/models", json={"provider": "anthropic", "api_key": "x"})
    assert short.status_code == 422


def test_models_errors_and_ssrf(client, fake, monkeypatch):
    assert client.post(AI + "/models", json={"provider": "anthropic"}).status_code == 401
    register(client)
    fake["provider"] = FakeProvider(fail="provider_auth")
    response = client.post(AI + "/models", json={"provider": "anthropic", "api_key": API_KEY})
    assert response.status_code == 400 and response.json() == {"detail": "provider_auth"}
    assert API_KEY not in response.text
    fake["provider"] = FakeProvider(fail="provider_quota")
    response = client.post(AI + "/models", json={"provider": "anthropic", "api_key": API_KEY})
    assert response.status_code == 502 and response.json() == {"detail": "provider_quota"}
    for url in ("https://127.0.0.1/v1", "https://169.254.169.254/x", "http://a.example", None):
        response = client.post(
            AI + "/models",
            json={"provider": "openai_compatible", "base_url": url, "api_key": API_KEY},
        )
        assert response.status_code == 400 and response.json() == {"detail": "invalid_base_url"}
    monkeypatch.setattr(ai_routes, "HOURLY_ACCOUNT_LIMIT", 2)
    response = client.post(AI + "/models", json={"provider": "anthropic", "api_key": API_KEY})
    assert response.status_code == 429


def test_provider_model_parsing(monkeypatch):
    requests = []
    pages = [
        {
            "data": [
                {"id": "claude-new", "display_name": "Claude New"},
                {"id": "", "display_name": "skip"},
                "junk",
            ],
            "has_more": True,
            "last_id": "claude-new",
        },
        {"data": [{"id": "claude-old"}, {"id": "claude-new"}], "has_more": False},
    ]

    def fake_get(connection, path, headers):
        requests.append((path, headers))
        return pages.pop(0)

    monkeypatch.setattr(ai_providers, "_get", fake_get)
    models = ai_providers.AnthropicProvider("", API_KEY).models(5)
    assert models == [
        ai_providers.ModelInfo("claude-new", "Claude New"),
        ai_providers.ModelInfo("claude-old"),
    ]
    assert requests[0][0] == "/v1/models?limit=1000"
    assert requests[1][0] == "/v1/models?limit=1000&after_id=claude-new"
    assert requests[0][1]["x-api-key"] == API_KEY
    assert requests[0][1]["anthropic-version"] == "2023-06-01"

    monkeypatch.setattr(ai_providers.socket, "getaddrinfo", lambda *a, **k: PUBLIC_DNS)
    requests.clear()
    pages.append({"data": [{"id": "zeta"}, {"id": "Alpha"}, {"id": "beta"}]})
    models = ai_providers.OpenAICompatibleProvider(
        "", API_KEY, "https://llm.example.com/v1"
    ).models(5)
    assert [m.id for m in models] == ["Alpha", "beta", "zeta"]
    assert requests == [("/v1/models", {"authorization": "Bearer " + API_KEY})]
    pages.append({"error": "nope"})
    with pytest.raises(ProviderError):
        ai_providers.OpenAICompatibleProvider("", API_KEY, "https://llm.example.com/v1").models(5)
    monkeypatch.setattr(
        ai_providers.socket, "getaddrinfo", lambda *a, **k: [(2, 1, 6, "", ("10.0.0.1", 443))]
    )
    with pytest.raises(ProviderError):
        ai_providers.OpenAICompatibleProvider("", API_KEY, "https://llm.example.com/v1").models(5)
