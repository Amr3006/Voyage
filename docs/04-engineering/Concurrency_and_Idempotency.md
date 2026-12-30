# Concurrency and Idempotency

### S12–13 local implementation

The preference and trip locks serialise admission. A generation key is scoped to user and trip. A matching request recovers the original proposal while retained. A different body returns 422. The worker locks and rechecks the generating row before publishing. Approval locks the proposal, validates pending status, checks current access and applies selected operations and the decision in one transaction. The same decision key and selection replay the recorded response. A different decision after closure returns 409. These are the implemented semantics for the proposal rows below.

> Implements BR-SYNC-02..04 and ADR-010. Applies to REST, sync, jobs and AI approvals alike.

## 1. Concurrency control layers

| Layer | Mechanism | Protects against |
|---|---|---|
| Optimistic, per entity | `version` + `If-Match`/`baseVersion`; field clocks | Lost updates between clients |
| Pessimistic, per trip | `UPDATE trips SET change_seq = change_seq + 1 … RETURNING` (row lock) at the start of every mutating transaction | Out-of-order / gapped sequences; concurrent writers to one trip |
| Row locks | `SELECT … FOR UPDATE` on the entity, invitation, refresh token | Double-spend of invitation uses, token rotation races |
| Database constraints | Partial unique indexes, CHECKs, deferred triggers | Bugs in application logic (defence in depth) |
| Serialisation of jobs | pg-boss singleton keys per (job, entity) | Duplicate purge/export/embedding work |

**Why a per-trip lock is acceptable:** trips are small groups; write rates per trip are tiny (tens per minute); the lock is held only for one short transaction. It buys a gap-free commit-ordered `seq`, which is what makes cursor-based pulls correct (a plain `bigserial` can commit out of order and cause clients to skip changes).

### 1.1 Lock ordering (deadlock avoidance)

Always: (1) trip counter row → (2) entity rows in ascending `id` order → (3) child rows. Multi-entity operations (ownership transfer, expense + splits) follow this order. Deadlock errors (`40P01`) and serialization failures are retried up to 3 times with jitter inside the unit of work.

### 1.2 Isolation level

`READ COMMITTED` is sufficient because correctness-critical reads occur *after* the trip lock and entity locks. `REPEATABLE READ` is used only for read-only reporting queries that need a consistent snapshot (balances, snapshot endpoint).

## 2. Idempotency

### 2.1 Sync operations

- `opId` (UUIDv7) generated once when the op is enqueued; stored in the outbox and reused on every retry.
- Server: `SELECT … FROM processed_operations WHERE op_id = $1` **inside the trip-locked transaction**; if present → return the stored result with `status: duplicate`, original `entityVersion`/`seq`. Otherwise apply and insert the result in the same transaction (the `op_id` primary key also stops a concurrent duplicate that slipped past the check).
- Retention 30 days (BR-SYNC-04). Operations older than that are never replayed by the client (dead-lettered locally).
- `opId` is bound to `user_id`; a different user presenting the same `opId` is rejected (prevents probing).

### 2.2 REST POSTs

`Idempotency-Key` header (8–128 chars). Stored in `idempotency_keys(user_id, key, method, path, request_hash, response_status, response_body)` for 24 h. Replays return the stored response with header `Idempotency-Replayed: true`. Same key + different body hash → `422 IDEMPOTENCY_KEY_REUSED`. A key reserved but not completed (crash) is released after 60 s. Entity creates with a **client-supplied id** are inherently idempotent: replay returns `200` with the existing entity (`201` the first time).

### 2.3 Natural idempotency

| Operation | Why it is safe to repeat |
|---|---|
| `PUT /budget` | Replace semantics |
| `PUT /users/me/devices/{id}` | Upsert by id |
| Mark notification read | Set-once |
| Accept invitation by same user | Second call → `ALREADY_MEMBER` (409) with the same membership returned in the problem body |
| Approve proposal | Operations carry stable `opId`s (the proposal's op ids); re-approving reports each as `duplicate` |

### 2.4 Event delivery (outbox)

The outbox relay is **at-least-once**. Consumers are idempotent: realtime hints carry `seq` (clients ignore ≤ cursor), notification creation uses the unique `(event_id, user_id)` pair with the durable outbox ID and an insert-on-conflict no-op, embedding jobs are keyed by `(entity, content_hash)`, push batches de-duplicate by notification id.

## 3. ETag and conditional requests

- Entity `GET`/`POST`/`PATCH` responses carry `ETag: "<version>"`.
- `PATCH`/`DELETE` require `If-Match`; missing → `428 PRECONDITION_REQUIRED`; stale → `409 VERSION_CONFLICT` with the current entity (so the client can re-apply or show a conflict).
- `GET` supports `If-None-Match` → `304`.

## 4. Specific hot spots

| Hot spot | Technique |
|---|---|
| Invitation over-use | `FOR UPDATE` on the invitation row; `use_count <= max_uses` CHECK as backstop |
| Refresh-token rotation | `FOR UPDATE` on token; mark `rotated_at`, insert successor atomically; replay detects `rotated_at IS NOT NULL` |
| Ownership transfer | Single transaction under trip lock; demote old owner first, then promote (partial unique index checked at statement end) |
| Expense edits | Trip lock + `FOR UPDATE`; delete/insert splits; deferred triggers verify sums at COMMIT |
| Fractional position rebalance | Under trip lock; each changed row gets its own version and change_log entry |
| Counter-style fields | None stored (balances derived) |
| AI proposal approval | `UPDATE ai_proposals SET status … WHERE id AND status='pending' RETURNING` (compare-and-set) before applying operations |

## 5. Retries and timeouts

Client retry policy: exponential backoff `min(60 s, 2^n s)` with 50–150% jitter; idempotent operations only (all writes are). Server timeouts: request 30 s (AI streaming 120 s), DB statement timeout 10 s, lock timeout 3 s (`lock_timeout`) → `503` with `Retry-After`, never an unbounded wait.

## 6. Test plan

- Concurrency integration tests (Testcontainers): 20 parallel accepts of a 5-use link → exactly 5 memberships; 50 parallel pushes of the same `opId` → one application; parallel mutations on one trip yield strictly consecutive `seq`.
- Deadlock test: opposing multi-entity transactions complete with retries.
- Crash test: kill the server between statements — nothing partial is visible (transaction), retries are safe.
