# API Standards

> **Status:** Proposed contract conventions (Phase 1). The machine-readable contract is [openapi.yaml](openapi.yaml) (OpenAPI 3.1, **validated** with `openapi-spec-validator`; 129 operations). Per-area contracts: `API_Contract_*.md`, maintained alongside OpenAPI. Release tags follow the earliest consuming story. R1 includes configuration, a basic trip summary and saved-place listing. R2 adds basic expense listing. The OpenAPI extension `x-voyage-release` marks earliest use. Later filters and advanced actions stay disabled.

## 1. General

| Topic | Standard |
|---|---|
| Base URL | `https://api.voyage.app/v1` (local `http://localhost:3001/v1`); web calls through the same-site proxy `/api/v1` |
| Versioning | Major version in the path. Additive changes (new optional fields, new endpoints, new enum values documented as extensible) are non-breaking; removals/renames/semantic changes need `/v2`. CI diffs the OpenAPI document. Deprecations announced with `Deprecation` and `Sunset` headers ≥ 90 days ahead |
| Media types | Requests/responses `application/json; charset=utf-8`; errors `application/problem+json`; AI streams `text/event-stream`; exports `text/csv`, `text/calendar` |
| Naming | `camelCase` JSON properties, `kebab-case` paths, plural nouns, verbs only for non-CRUD actions (`/move`, `/restore`, `/confirm`) |
| Identifiers | UUIDv7 strings, client-generatable for syncable entities |
| Timestamps | RFC 3339 UTC with `Z` (`2027-04-13T02:11:09Z`) for instants; `YYYY-MM-DD` for calendar dates; `HH:mm` for local times; IANA names for time zones |
| Money | Object `{ "amountMinor": 4850, "currency": "USD" }` — integer minor units, ISO 4217; FX rates as decimal **strings** (`"0.00670000"`) |
| Nullability | Absent = not provided (PATCH leaves unchanged); `null` = explicitly empty. Responses always include declared fields (nullable ones as `null`) |
| Unknown fields | Rejected in requests (`additionalProperties: false`) to catch typos; clients must ignore unknown response fields |
| Localisation | `Accept-Language` selects message language for human-readable `title/detail`; `code` is language-independent |
| Limits | Body ≤ 1 MiB (sync push ≤ 1 MiB/100 ops); strings ≤ documented max; per-trip entity limits (BR-LIM-01) |

## 2. Authentication and security headers

- `Authorization: Bearer <access JWT>`; public operations are marked `security: []` in OpenAPI.
- Web refresh cookie is `HttpOnly; Secure; SameSite=Lax; Path=/api/auth`; refresh/logout require `X-Voyage-CSRF: 1` and a valid `Origin`.
- Responses carry `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Cache-Control: no-store` for authenticated JSON, `Referrer-Policy: no-referrer`.
- CORS: explicit origin allow-list; no wildcard; credentials off for the API origin.

## 3. Request correlation

`X-Request-Id` accepted (or generated) and echoed; `traceparent` (W3C) propagated; both appear in logs and in the problem `requestId`.

## 4. Pagination, filtering, sorting

Cursor-based (keyset) pagination: `?limit=25&cursor=…` (limit 1–100, default 25). Response envelope `{ "data": […], "page": { "nextCursor": "…"|null, "limit": 25 } }`. Cursors are opaque, signed, expire in 24 h. Stable default ordering per resource (documented); filters are explicit query parameters; no free-form query language. Non-paginated lists (members, checklists…) are bounded by entity limits and return `{ "data": […] }`.

## 5. Concurrency and idempotency

| Mechanism | Rule |
|---|---|
| `ETag` / `If-Match` | Entity responses carry `ETag: "<version>"`. `PATCH`/`DELETE` and some state-changing `POST`s require `If-Match` → `428` if missing, `409 VERSION_CONFLICT` if stale (body includes the current entity) |
| `Idempotency-Key` | Optional on creating `POST`s (documented per operation); 24 h replay window; same key + different body → `422 IDEMPOTENCY_KEY_REUSED` |
| Client ids | Syncable entities accept client-generated UUIDv7 `id`; replays return the existing entity |
| Sync `opId` | Idempotency key for operations inside `/sync/push` (30 days) |

## 6. Rate limiting

Headers on every response: `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` (IETF draft style); `429` includes `Retry-After`. Initial policies (per user unless noted; tuned with real traffic): default 300 req/min; auth endpoints 10/min per IP+account; invitation preview 30/min per IP; geo proxy 60/min; sync push 60/min (≤ 100 ops each); AI 20 requests/min plus daily token budget; document upload requests 30/hour.

## 7. Server-sent events (AI)

`Content-Type: text/event-stream`, `Cache-Control: no-store`. Events: `token` `{text}`, `tool_status` `{tool,status}`, `proposal` `{proposalId}`, `done` `{messageId,usage}`, `error` `{code,message}`. A heartbeat comment (`: ping`) every 15 s. Clients may reconnect with `Last-Event-ID`; unfinished messages are fetched via `listConversationMessages`.

## 8. File upload and download

Two-step presigned flow: `requestDocumentUpload` → client `PUT` to object storage → `completeDocumentUpload` (server verifies size and magic bytes). Downloads use 5-minute signed URLs returned by `getDocumentDownloadUrl`. The API never proxies file bytes (keeps the free-tier instance light).

## 9. Error catalogue

All errors use RFC 9457 (`application/problem+json`) with fields `type`, `title`, `status`, `code`, `detail`, `instance`, `requestId`, optional `errors[]` (field problems) and `retryAfterSeconds`.

```json
{
  "type": "https://api.voyage.app/problems/split-sum-mismatch",
  "title": "Split sum mismatch",
  "status": 422,
  "code": "SPLIT_SUM_MISMATCH",
  "detail": "Exact split amounts sum to 11950 but the expense amount is 12000.",
  "instance": "/v1/trips/018f3c2a-0000-7000-8000-0000000000b1/expenses",
  "requestId": "req_01HZX3",
  "errors": [{ "path": "splits", "code": "sum_mismatch", "message": "Splits must sum to the amount." }]
}
```

| Code | HTTP | Title | Meaning |
|---|---|---|---|
| `VALIDATION_FAILED` | 422 | Validation failed | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `MALFORMED_REQUEST` | 400 | Malformed request | Body is not valid JSON or a required header is malformed. |
| `UNAUTHENTICATED` | 401 | Unauthenticated | Missing, invalid or expired credentials. |
| `TOKEN_EXPIRED` | 401 | Access token expired | Access token expired; refresh and retry once. |
| `INVALID_CREDENTIALS` | 401 | Invalid credentials | Email or password incorrect (identical response for unknown email). |
| `EMAIL_NOT_VERIFIED` | 403 | Email not verified | Action requires a verified email address. |
| `FORBIDDEN` | 403 | Forbidden | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Not found | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `EMAIL_TAKEN` | 409 | Email already registered | An account with this email exists. |
| `VERSION_CONFLICT` | 409 | Version conflict | If-Match version is stale; response carries the current entity. |
| `ENTITY_DELETED` | 409 | Entity deleted | Entity was deleted concurrently; use restore or discard. |
| `OWNER_REQUIRED` | 409 | Owner required | A trip must always have exactly one owner; transfer ownership first. |
| `TRIP_ARCHIVED` | 409 | Trip archived | Archived trips are read-only; unarchive first. |
| `BASE_CURRENCY_LOCKED` | 409 | Base currency locked | Base currency cannot change once expenses exist. |
| `MEMBER_NOT_IN_TRIP` | 422 | Member not in trip | Referenced member is not an active participant of this trip. |
| `SPLIT_SUM_MISMATCH` | 422 | Split sum mismatch | Split inputs do not sum to the amount (exact), 10000 bps (percent) or are invalid (shares). |
| `CURRENCY_UNSUPPORTED` | 422 | Currency unsupported | Currency is not in the supported ISO 4217 subset. |
| `FX_RATE_REQUIRED` | 422 | FX rate required | Foreign-currency expense needs an explicit fxRate. |
| `SETTLEMENT_INVALID_STATE` | 409 | Invalid settlement state | Transition not allowed from the current status or by this actor. |
| `INVITATION_INVALID` | 404 | Invitation invalid | Token unknown. |
| `INVITATION_EXPIRED` | 410 | Invitation expired | Invitation expired, was revoked, or reached its max uses. |
| `INVITATION_EMAIL_MISMATCH` | 403 | Invitation email mismatch | Invitation is bound to a different verified email. |
| `ALREADY_MEMBER` | 409 | Already a member | Caller is already an active member of the trip. |
| `RESYNC_REQUIRED` | 410 | Resync required | Cursor is older than the compaction/tombstone horizon; fetch a snapshot. |
| `BATCH_TOO_LARGE` | 413 | Batch too large | More than 100 operations or more than 1 MiB. |
| `PAYLOAD_TOO_LARGE` | 413 | Payload too large | Body exceeds the endpoint limit. |
| `UPLOAD_TOO_LARGE` | 413 | Upload too large | Document exceeds 20 MiB. |
| `UNSUPPORTED_MEDIA_TYPE` | 415 | Unsupported media type | MIME type not allow-listed or magic bytes mismatch. |
| `PRECONDITION_REQUIRED` | 428 | Precondition required | If-Match header is required for this operation. |
| `IDEMPOTENCY_KEY_REUSED` | 422 | Idempotency key reused | Same Idempotency-Key with a different request body. |
| `RATE_LIMITED` | 429 | Too many requests | Rate limit exceeded; honour Retry-After. |
| `AI_DISABLED` | 403 | AI disabled | The user has not enabled AI features or the platform flag is off. |
| `AI_QUOTA_EXCEEDED` | 429 | AI quota exceeded | Daily token or request budget exhausted. |
| `AI_UNAVAILABLE` | 503 | AI unavailable | Provider unavailable; core features unaffected. |
| `AI_OUTPUT_INVALID` | 502 | AI output invalid | Model output failed schema or grounding validation after retries. |
| `PROPOSAL_STALE` | 409 | Proposal stale | Entities changed since the proposal was created. |
| `PROPOSAL_EXPIRED` | 410 | Proposal expired | Proposal is past its expiry. |
| `SERVICE_UNAVAILABLE` | 503 | Service temporarily unavailable | Identity storage unavailable. Observe Retry-After. |
| `PROVIDER_UNAVAILABLE` | 503 | Provider unavailable | Geocoding, routing or FX provider is unavailable. |
| `ACCOUNT_DELETION_BLOCKED` | 409 | Account deletion blocked | User still owns trips with other members. |
| `INTERNAL` | 500 | Internal error | Unexpected server error; include requestId when reporting. |

Status code usage: `200` OK, `201` created, `202` accepted (async), `204` no content, `304` not modified; client errors as catalogued; `5xx` only for server faults and dependency outages.

## 10. Meta operations

| operationId | Method | Path | Purpose |
|---|---|---|---|
| `getClientConfig` | GET | `/meta/config` | Client bootstrap configuration |
| `getHealth` | GET | `/health` | Liveness probe |
| `getReadiness` | GET | `/health/ready` | Readiness probe (database, storage) |

`/health` and `/health/ready` are also exposed unversioned for orchestrators.

## 11. Contract governance

1. `openapi.yaml` is changed **before** code; schemas mirror `@voyage/contracts` (Zod) — a CI test compares the two.
2. CI: OpenAPI lint (Spectral), breaking-change diff against `main`, Schemathesis fuzzing of the running API, example validation.
3. Every operation lists its minimum access level and errors; every mutation documents idempotency and concurrency behaviour.
4. SDK/types for web and mobile are generated from or validated against the same contract.

### Local mobile bootstrap (S5)

Unauthenticated GET `/v1/meta/config` returns ClientConfig. Version 0.1.0 has discovery only, so both sync flags are false. The style URI `voyage://atlas/regional` denotes the built-in Natural Earth map. No remote tile request is required. Currency codes and exponents come from the API runtime's Intl data. The mobile package carries an offline code list checked against this response.
