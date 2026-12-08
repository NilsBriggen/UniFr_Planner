# AI planning assistant

Signed-in users can connect their own LLM provider key (bring your own key) and ask
for a proposal that changes the course composition of one semester. The server never
changes a plan: it returns a reviewed, validated proposal that the browser shows for
the user to apply or reject.

## API

All routes are under `/api/v1/account/ai`. They use the session cookie,
honour `X-Unifr-Account`, and go through the account boundary (allowed origin for
mutations, `no-store`, 6 MB body limit).

- `GET /settings` returns `available`, `configured`, `provider`, `model`, `base_url`
  and `key_last4`. The key itself is never returned.
- `PUT /settings` takes `provider` (`anthropic` | `openai_compatible`), `model`,
  `base_url` (HTTPS, required for `openai_compatible`) and `api_key`. Before saving,
  the server checks the key with a one-token provider call. A rejected key returns
  400 `provider_auth`.
- `DELETE /settings` removes the stored key.
- `POST /propose` takes the guest plan, the target `semester`, a `goal`, the
  `language`, an optional `requirements` summary from the browser (≤ 200 KB) and up to
  10 earlier turns. It returns `{id, summary, operations[], warnings[], model}`.

Errors are `{"detail": code}`:

- 400: `ai_not_configured`, `provider_auth`, `invalid_base_url`
- 429: rate limited
- 502: `provider_auth`, `provider_quota`, `provider_timeout`, `provider_error`
- 503: `ai_unavailable`

## Design

- `ai_providers.py` talks to the Anthropic Messages API (`claude-sonnet-5-5` by default)
  or to any OpenAI-compatible `/chat/completions` endpoint with function calling. It
  uses only the standard library (`http.client`), with timeouts and no redirects.
- `ai_agent.py` runs a bounded tool loop: at most 12 model rounds, with a 300 s total
  deadline. The model gets read-only catalogue tools (`search_courses`, `get_course`,
  `list_terms`, `semester_offerings`, all backed by `CatalogueReadService`, with
  truncated results). It finishes by calling `propose_changes`.
- Every operation is checked again on the server. Invalid operations are dropped and
  each drop is listed in `warnings`. An operation is kept only if:
  - **Course:** it exists in the published catalogue and has an offering in the
    target semester.
  - **Semester:** add, move and swap use only the target semester.
  - **Plan:** remove, move and the course a swap replaces must be in the active
    scenario, and must not be pinned or completed.
- Rate limits are hourly: 30 provider calls per account and 300 overall (table
  `account_ai_rate_limit`). Both saving settings and requesting a proposal count.

## Security

- The API key is encrypted with AES-256-GCM and a random nonce under the server master
  key. The account id is the associated data, so a ciphertext copied to another
  account does not decrypt. The table is `account_ai_settings`. Deleting the account
  deletes the row too, and the foreign key also cascades.
- Keys, prompts, tool traffic and model responses are never logged. Validation errors
  never echo input.
- For `openai_compatible` base URLs, the server enforces:
  - HTTPS only, with no userinfo, query or fragment.
  - Every DNS answer must be a public address. Loopback, private, link-local,
    reserved, multicast, CGNAT and mapped forms are rejected.
  - The connection is pinned to the vetted IP, while SNI and certificate checks still
    use the hostname. This blocks DNS rebinding.
  - The check runs again on every call.

## Operations

Set `UNIFR_AI_ENCRYPTION_KEY` to 64 hex characters (`openssl rand -hex 32`) in the
production environment. It is passed to the API by `compose.production.yaml`. If the
key is empty or malformed, the feature is disabled: settings report
`available: false`, and `PUT /settings` and `/propose` return 503 `ai_unavailable`.

Rotating or losing the key makes stored provider keys unreadable. Proposals then
return `ai_not_configured` until users enter their key again. Back the key up
separately from database backups.

Outbound HTTPS from the API container must reach `api.anthropic.com`, plus any
OpenAI-compatible hosts that users configure.
