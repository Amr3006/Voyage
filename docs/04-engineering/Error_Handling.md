# Error Handling

> Applies to API, clients, jobs and AI. The catalogue of codes is in [API_Standards.md](../03-api/API_Standards.md#9-error-catalogue) and mirrored in `openapi.yaml` components.

## 1. Principles

1. **Errors are part of the contract.** Every non-2xx response is `application/problem+json` (RFC 9457) with a stable `code`; clients branch on `code`, never on text.
2. **Fail closed, fail loudly, fail safely.** Validation and authorisation fail before any write; transactions roll back entirely; no partial state.
3. **No internals leak.** Stack traces, SQL, provider messages and ids of other tenants never reach responses.
4. **Retryability is explicit.** `Retry-After` on 429/503; all writes are idempotent so clients may retry safely.
5. **Degrade by dependency.** Provider failures map to feature-specific errors (`PROVIDER_UNAVAILABLE`, `AI_UNAVAILABLE`) and never to `500`.

## 2. Error taxonomy and flow

| Class | Examples | Origin | HTTP | Handling |
|---|---|---|---|---|
| Validation | bad date, split sum mismatch | Zod pipe / domain | 400/422 | `errors[]` with paths; client highlights fields |
| Authentication | expired token | Auth guard | 401 | Client refreshes once, else sign-in |
| Authorisation | role too low, non-member | Policy | 403/404 | UI hides actions by role; 404 for non-members |
| Conflict | stale version, deleted entity, settlement state | Domain / merge | 409 | Show conflict UI / refresh and retry |
| Precondition | missing If-Match | Controller | 428 | Developer error; fixed client-side |
| Rate limit | throttling | Guard | 429 | Backoff using Retry-After |
| Not found | unknown id | Repository | 404 | — |
| Gone | expired invitation, resync required | Domain | 410 | Dedicated UX (invite expired, resync) |
| Payload | too large, unsupported type | Pipe/guard | 413/415 | Show limit |
| Provider | geo/fx/AI down | Adapter | 502/503 | Degrade feature, offer manual path |
| Internal | bug, DB down | Anywhere | 500/503 | Generic message with `requestId`; alert |

```mermaid
flowchart LR
  A["Throw domain error or provider error"] --> B["Application layer maps to ApplicationError(code)"]
  B --> C["Global exception filter"]
  C --> D{"Known code?"}
  D -- yes --> E["problem+json with status from catalogue"]
  D -- no --> F["Log with stack, return INTERNAL 500 + requestId"]
  E --> G["Metrics: errors_total{code}"]
  F --> G
```

## 3. Backend implementation rules

- Domain code throws typed errors (`DomainError` subclasses with `code`); infrastructure translates provider/DB exceptions (`23505` unique violation → conflict code; `23514` check violation → `VALIDATION_FAILED`/`SPLIT_SUM_MISMATCH`; `40001/40P01` → retry then `503`).
- One global exception filter converts errors to problem+json and attaches `requestId` and `traceId`.
- Errors are logged once at the boundary with level by class (4xx info/warn, 5xx error); validation payload values are not logged.
- Jobs: bounded retries with exponential backoff, dead-letter queue visible to the operator, idempotent handlers.

## 4. Client rules

| Client | Behaviour |
|---|---|
| Web | Central API client maps problems to typed errors; `401 TOKEN_EXPIRED` → single refresh + replay; toast for transient errors, inline for validation; error boundary with `requestId` for unexpected errors |
| Mobile | Same mapping; sync engine treats `5xx/network` as retryable, `4xx` (except 401/409/410/429) as permanent → dead-letter; offline is a *state*, not an error |
| Forms | Server `errors[].path` mapped to fields; first invalid field focused and announced to screen readers |

## 5. User-facing messaging

Plain, specific, actionable, never blaming: what happened → what it means → what to do. Examples: "Sara changed this expense while you were offline — choose which amount to keep." / "You're offline. Your change is saved and will sync when you're back." Copy lives in the i18n catalogue keyed by `code`.

## 6. AI errors

`AI_DISABLED`, `AI_QUOTA_EXCEEDED`, `AI_UNAVAILABLE`, `AI_OUTPUT_INVALID`, `PROPOSAL_STALE/EXPIRED`. AI failures never block non-AI flows; partial streams end with an `error` SSE event and are persisted as failed messages.

## 7. Testing

Unit tests for each mapper; integration tests asserting the status, `code` and shape for every error in the catalogue; contract tests (Schemathesis) ensure no response violates the Problem schema; chaos tests (TC-XC-009/010) validate degradation paths.
