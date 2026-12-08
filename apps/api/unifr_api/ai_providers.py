"""Outbound LLM provider adapters (stdlib HTTP only).

Keys, prompts and responses are never logged. User-supplied OpenAI-compatible base URLs
are SSRF-guarded: HTTPS only, no userinfo, every resolved address must be public, and
the connection is pinned to the vetted address while TLS still verifies the hostname.
Redirects are never followed (http.client does not follow them; 3xx is an error).
"""

from __future__ import annotations

import http.client
import ipaddress
import json
import socket
import ssl
from dataclasses import dataclass, field
from typing import Any, Literal, Protocol
from urllib.parse import urlsplit

ANTHROPIC_URL = "https://api.anthropic.com/v1/messages"
ANTHROPIC_VERSION = "2023-06-01"
DEFAULT_ANTHROPIC_MODEL = "claude-sonnet-5-5"
MAX_RESPONSE_BYTES = 4_000_000
MAX_OUTPUT_TOKENS = 4096

ProviderName = Literal["anthropic", "openai_compatible"]


class ProviderError(Exception):
    """code is one of provider_auth, provider_quota, provider_timeout, provider_error."""

    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


class InvalidBaseUrl(Exception):
    pass


@dataclass(frozen=True)
class ToolCall:
    id: str
    name: str
    arguments: dict[str, Any]


@dataclass
class Turn:
    text: str = ""
    calls: list[ToolCall] = field(default_factory=list)


@dataclass(frozen=True)
class Tool:
    name: str
    description: str
    parameters: dict[str, Any]


# Provider-neutral conversation items:
#   {"role": "user", "text": str}
#   {"role": "assistant", "text": str, "calls": list[ToolCall]}
#   {"role": "tool", "results": list[tuple[str, str]]}  (tool call id, content)
Message = dict[str, Any]


class Provider(Protocol):
    model: str

    def complete(
        self, system: str, messages: list[Message], tools: list[Tool], timeout: float
    ) -> Turn: ...

    def validate(self, timeout: float) -> None: ...


def _public(address: str) -> bool:
    ip = ipaddress.ip_address(address.split("%", 1)[0])
    if isinstance(ip, ipaddress.IPv6Address):
        mapped = ip.ipv4_mapped or ip.sixtofour
        if mapped is not None:
            ip = mapped
    shared = ipaddress.ip_network("100.64.0.0/10")  # CGNAT
    return not (
        ip.is_private
        or ip.is_loopback
        or ip.is_link_local
        or ip.is_reserved
        or ip.is_multicast
        or ip.is_unspecified
        or (isinstance(ip, ipaddress.IPv4Address) and ip in shared)
        or not ip.is_global
    )


def normalize_base_url(value: str) -> str:
    """Syntactic check only (no DNS). Returns the URL without a trailing slash."""
    try:
        parts = urlsplit(value.strip())
        port = parts.port
    except ValueError as error:
        raise InvalidBaseUrl() from error
    if (
        parts.scheme != "https"
        or not parts.hostname
        or parts.username is not None
        or parts.password is not None
        or "@" in parts.netloc
        or parts.query
        or parts.fragment
        or len(value) > 500
        or (port is not None and not 0 < port < 65536)
    ):
        raise InvalidBaseUrl()
    return value.strip().rstrip("/")


def resolve_public(base_url: str) -> tuple[str, int, str, str]:
    """Return (hostname, port, vetted ip, path prefix) or raise InvalidBaseUrl."""
    parts = urlsplit(normalize_base_url(base_url))
    host = parts.hostname
    assert host is not None
    port = parts.port or 443
    try:
        infos = socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)
    except (socket.gaierror, UnicodeError, OSError) as error:
        raise InvalidBaseUrl() from error
    addresses = [str(info[4][0]) for info in infos]
    if not addresses or not all(_public(address) for address in addresses):
        raise InvalidBaseUrl()
    return host, port, addresses[0], parts.path.rstrip("/")


class PinnedHTTPSConnection(http.client.HTTPSConnection):
    """Connect to a pre-vetted IP, but use the hostname for SNI and certificate checks."""

    def __init__(self, host: str, ip: str, port: int, timeout: float):
        super().__init__(host, port, timeout=timeout, context=ssl.create_default_context())
        self._ip = ip

    def connect(self) -> None:
        sock = socket.create_connection((self._ip, self.port), self.timeout)
        self.sock = self._context.wrap_socket(  # type: ignore[attr-defined]
            sock, server_hostname=self.host
        )


def _post(
    connection: http.client.HTTPSConnection, path: str, headers: dict[str, str], body: Any
) -> Any:
    try:
        connection.request(
            "POST",
            path,
            body=json.dumps(body, ensure_ascii=False).encode(),
            headers={**headers, "content-type": "application/json", "accept": "application/json"},
        )
        response = connection.getresponse()
        data = response.read(MAX_RESPONSE_BYTES + 1)
    except (TimeoutError, socket.timeout) as error:
        raise ProviderError("provider_timeout") from error
    except (OSError, http.client.HTTPException) as error:
        raise ProviderError("provider_error") from error
    finally:
        connection.close()
    status = response.status
    if status in (401, 403):
        raise ProviderError("provider_auth")
    if status in (402, 429):
        raise ProviderError("provider_quota")
    if status in (408, 504):
        raise ProviderError("provider_timeout")
    if status != 200 or len(data) > MAX_RESPONSE_BYTES:
        raise ProviderError("provider_error")
    try:
        return json.loads(data)
    except ValueError as error:
        raise ProviderError("provider_error") from error


def _object(value: Any) -> dict[str, Any]:
    if isinstance(value, dict):
        return value
    if isinstance(value, str):
        try:
            parsed = json.loads(value or "{}")
        except ValueError:
            return {}
        return parsed if isinstance(parsed, dict) else {}
    return {}


class AnthropicProvider:
    def __init__(self, model: str, key: str):
        self.model = model
        self._key = key

    def _send(self, body: dict[str, Any], timeout: float) -> Any:
        connection = http.client.HTTPSConnection(
            "api.anthropic.com", 443, timeout=timeout, context=ssl.create_default_context()
        )
        return _post(
            connection,
            "/v1/messages",
            {"x-api-key": self._key, "anthropic-version": ANTHROPIC_VERSION},
            body,
        )

    @staticmethod
    def _messages(messages: list[Message]) -> list[dict[str, Any]]:
        result: list[dict[str, Any]] = []
        for message in messages:
            if message["role"] == "user":
                result.append({"role": "user", "content": message["text"]})
            elif message["role"] == "assistant":
                blocks: list[dict[str, Any]] = []
                if message.get("text"):
                    blocks.append({"type": "text", "text": message["text"]})
                for call in message.get("calls", []):
                    blocks.append(
                        {
                            "type": "tool_use",
                            "id": call.id,
                            "name": call.name,
                            "input": call.arguments,
                        }
                    )
                result.append({"role": "assistant", "content": blocks or message.get("text", "")})
            else:
                result.append(
                    {
                        "role": "user",
                        "content": [
                            {"type": "tool_result", "tool_use_id": identifier, "content": content}
                            for identifier, content in message["results"]
                        ],
                    }
                )
        return result

    def complete(
        self, system: str, messages: list[Message], tools: list[Tool], timeout: float
    ) -> Turn:
        data = self._send(
            {
                "model": self.model,
                "max_tokens": MAX_OUTPUT_TOKENS,
                "system": system,
                "messages": self._messages(messages),
                "tools": [
                    {"name": t.name, "description": t.description, "input_schema": t.parameters}
                    for t in tools
                ],
            },
            timeout,
        )
        turn = Turn()
        content = data.get("content") if isinstance(data, dict) else None
        if not isinstance(content, list):
            raise ProviderError("provider_error")
        for block in content:
            if not isinstance(block, dict):
                continue
            if block.get("type") == "text":
                turn.text += str(block.get("text", ""))
            elif block.get("type") == "tool_use":
                turn.calls.append(
                    ToolCall(
                        id=str(block.get("id", "")),
                        name=str(block.get("name", "")),
                        arguments=_object(block.get("input")),
                    )
                )
        return turn

    def validate(self, timeout: float) -> None:
        self._send(
            {
                "model": self.model,
                "max_tokens": 1,
                "messages": [{"role": "user", "content": "ping"}],
            },
            timeout,
        )


class OpenAICompatibleProvider:
    def __init__(self, model: str, key: str, base_url: str):
        self.model = model
        self._key = key
        self._base_url = base_url

    def _send(self, body: dict[str, Any], timeout: float) -> Any:
        try:
            host, port, ip, prefix = resolve_public(self._base_url)
        except InvalidBaseUrl as error:
            raise ProviderError("provider_error") from error
        connection = PinnedHTTPSConnection(host, ip, port, timeout)
        return _post(
            connection,
            prefix + "/chat/completions",
            {"authorization": "Bearer " + self._key},
            body,
        )

    @staticmethod
    def _messages(system: str, messages: list[Message]) -> list[dict[str, Any]]:
        result: list[dict[str, Any]] = [{"role": "system", "content": system}]
        for message in messages:
            if message["role"] == "user":
                result.append({"role": "user", "content": message["text"]})
            elif message["role"] == "assistant":
                item: dict[str, Any] = {"role": "assistant", "content": message.get("text") or ""}
                if message.get("calls"):
                    item["tool_calls"] = [
                        {
                            "id": call.id,
                            "type": "function",
                            "function": {
                                "name": call.name,
                                "arguments": json.dumps(call.arguments, ensure_ascii=False),
                            },
                        }
                        for call in message["calls"]
                    ]
                result.append(item)
            else:
                for identifier, content in message["results"]:
                    result.append({"role": "tool", "tool_call_id": identifier, "content": content})
        return result

    def complete(
        self, system: str, messages: list[Message], tools: list[Tool], timeout: float
    ) -> Turn:
        data = self._send(
            {
                "model": self.model,
                "max_tokens": MAX_OUTPUT_TOKENS,
                "messages": self._messages(system, messages),
                "tools": [
                    {
                        "type": "function",
                        "function": {
                            "name": t.name,
                            "description": t.description,
                            "parameters": t.parameters,
                        },
                    }
                    for t in tools
                ],
            },
            timeout,
        )
        try:
            message = data["choices"][0]["message"]
        except (KeyError, IndexError, TypeError) as error:
            raise ProviderError("provider_error") from error
        if not isinstance(message, dict):
            raise ProviderError("provider_error")
        turn = Turn(text=str(message.get("content") or ""))
        for index, call in enumerate(message.get("tool_calls") or []):
            if not isinstance(call, dict) or not isinstance(call.get("function"), dict):
                continue
            turn.calls.append(
                ToolCall(
                    id=str(call.get("id") or f"call_{index}"),
                    name=str(call["function"].get("name", "")),
                    arguments=_object(call["function"].get("arguments")),
                )
            )
        return turn

    def validate(self, timeout: float) -> None:
        self._send(
            {
                "model": self.model,
                "max_tokens": 1,
                "messages": [{"role": "user", "content": "ping"}],
            },
            timeout,
        )


def create_provider(provider: str, model: str, key: str, base_url: str | None) -> Provider:
    if provider == "anthropic":
        return AnthropicProvider(model, key)
    if provider == "openai_compatible" and base_url:
        return OpenAICompatibleProvider(model, key, base_url)
    raise ProviderError("provider_error")
