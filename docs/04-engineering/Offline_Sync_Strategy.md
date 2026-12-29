# Offline Sync Strategy

> Sprint 10 local behavior · Mobile SQLite v5 stores planning entries. Version 6 caches notification metadata and pending individual reads. Retry on reconnect and clear private state on sign-out. Bulk acknowledgement requires connectivity.

> **Status:** Proposed protocol (ADR-003, ADR-004, ADR-010). Requirements: FR-OFF-001..010. Pure logic lives in `@voyage/sync-protocol`; the server entry points are `POST /sync/push`, `POST /sync/pull`, `GET /sync/trips/{id}/snapshot` ([API_Contract_Sync.md](../03-api/API_Contract_Sync.md)). S5 implements local persistence and initial REST import in apps/mobile. S6 replaces bootstrap with cursor discovery, snapshots and durable replay.

## 1. Design goals

1. Reads and writes never wait for the network (mobile).
2. No accepted write is ever lost; none is applied twice.
3. All replicas converge to the server state once operations are delivered.
4. Conflicts are rare, explained, and never silently destroy monetary data.
5. Recoverable from any failure: lost responses, app kill, clock skew, long offline periods, schema migrations, revoked access.

## 2. Model in one page

| Concept | Rule |
|---|---|
| Source of truth | Mobile: local SQLite. Server: PostgreSQL (authoritative for order, versions, validation, money). |
| Identity | Client-generated UUIDv7 for every entity → creates never need id remapping. |
| Ordering | Server assigns a **gap-free per-trip `seq`** inside the mutating transaction (row-locked counter on `trips`). Client clocks are advisory. |
| Versioning | Each entity has `version` (+1 per accepted mutation) and `field_clocks` (field → version of last change). |
| Writes | Operations with `opId` (idempotency key), `baseVersion`, `patch`. |
| Reads | Pull coalesced current entity states since a per-trip cursor. |
| Deletes | Tombstones (`deleted_at`), retained 90 days. |

## 3. Local database (mobile, Drizzle on SQLite)

Mirrors the syncable server tables (same column names, camelCase mapped) plus sync metadata:

| Local table | Purpose |
|---|---|
| `<entity>` tables (`itinerary_item`, `expense`, …) | Current local state incl. `version`, `deleted_at`, `_pending` (bool derived from outbox) |
| `outbox` | `op_id PK, trip_id, entity_type, entity_id, action, base_version, patch(json), status, attempts, next_attempt_at, error_code, created_seq` (local autoincrement for ordering) |
| `sync_cursor` | `trip_id PK, seq` |
| `sync_state` | `device_id, last_pull_at, schema_version, last_error` |
| `conflict` | Mirror of open `SyncConflict`s for the inbox |
| `doc_cache` | Pinned documents: `document_id, local_uri, size, sha256` |

All user writes follow the **local write transaction**:

```text
BEGIN
  apply patch to local row (optimistic), set version_local = version + 0 (unchanged server version)
  INSERT outbox(op_id=uuidv7(), base_version = row.version, patch, status='queued')
COMMIT          -- one SQLite transaction: row and op appear together or not at all
```

`base_version` is the **last server-confirmed version** of the row, not a local counter.

## 4. Push algorithm

```text
loop (triggered by: connectivity regained, app foreground, realtime hint, local write debounce 500 ms, 60 s timer):
  ops = outbox WHERE status IN ('queued') AND next_attempt_at <= now ORDER BY created_seq
  ops = coalesce(ops)                       // §4.1
  batch = take up to 100 ops or 1 MiB, preserving order per entity
  mark batch 'inflight'
  resp = POST /sync/push {deviceId, operations: batch}
  on network error/timeout/5xx: mark 'queued', attempts++, next_attempt_at = now + min(60s, 2^attempts s) * jitter(0.5..1.5)
  on 401 TOKEN_EXPIRED: refresh once, retry immediately
  on 200: for each result:
     applied|merged|duplicate -> status 'done'; write server version, update row.version; delete outbox row after pull confirms or immediately
     conflict                 -> status 'conflicted'; store conflict row; keep op out of the queue
     rejected                 -> status 'deadletter' (permission, validation, archived …); show reason
     skipped                  -> status 'skipped' (dependency)
```

### 4.1 Coalescing (only for *unsent* operations)

| Sequence on same entity | Result |
|---|---|
| create, update… | one create with merged final fields |
| create, … , delete | **nothing** (never reached the server) |
| update, update | one update with union of patches (later wins per field), `base_version` of the first |
| update, delete | delete only |
| delete, restore | cancel both |
| move, move | one move (last target) |

Coalescing never crosses an `inflight` boundary, and never reorders operations of different entities that depend on each other (e.g. an item and the place it references keep creation order).

### 4.2 Dependencies and `skipped`

If a `create` is rejected, every queued op on that entity — and ops that reference it (`savedPlaceId`, `checklistId`, `itineraryItemId`) — become `skipped` with the same `errorCode`, so the user sees one explanation instead of a cascade. Resolving or discarding the root re-queues or discards dependents.

## 5. Server push processing (summary)

### New trip bootstrap (R2)

Only a signed-in account with a cached identity may queue an offline trip. In one local transaction generate the trip UUID, create a provisional owner view for that account and enqueue a trip create with its own opId. Do not enqueue a membership grant. Match tripId and entityId, omit baseVersion and use the TripCreate shape. The server chooses the Owner from the authenticated principal and returns the authoritative membership through the first pull. Keep local references to the provisional owner separate from immutable sent payloads.

1. Exclude unacknowledged trips from pull discovery and revocation checks. Submit the root create first. Never send a dependent operation before its parent has a durable acknowledgement. Other trips can proceed independently.
2. Authenticate, validate the create and serialize retries on opId before testing membership. For an existing processed result require the same actor, trip and canonical request fingerprint and recheck current access before replay. Store the fingerprint inside processed_operations.result, outside the returned DTO. Deny mismatched input or a colliding trip ID without exposing the existing trip. A duplicate never grants access again.
3. In one transaction insert the trip and its one Owner, initialise the trip sequence, write the change records for both entities, outbox event and operation result. Roll back everything on failure. Competing initial creates resolve via the primary key. After a lost reply retry the identical operation. Never use the generic pre-existing-trip membership check for the initial insert.
4. Persist the acknowledgement, pull from zero, bind the real member ID and release pending items and expenses in dependency order. Mark a permanent root failure as rejected and dependent writes as skipped under §4.2. Keep timeouts retryable and apply the 30-day dead-letter policy. Once acknowledged, revocation always takes precedence.

Extend TC-OFF-002.3 and TC-OFF-004.1 with a trip, item and expense created offline. Kill the app after server commit before local acknowledgement, replay twice and verify one trip, one Owner, one item, one expense, contiguous changes and unchanged balances. Repeat with a rejected root, conflicting ID and revoked account. No dependent write may escape.

### Existing trips

For each operation, in order: authorise → idempotency check by `opId` → trip counter lock → load entity `FOR UPDATE` → validate → 3-way merge (see [Conflict_Resolution.md](Conflict_Resolution.md)) → write entity, `change_log`, `outbox_events`, `processed_operations` in one transaction → result. Each operation is its **own transaction** so a failing operation never blocks later independent ones. Results are returned in request order.

## 6. Pull algorithm

```text
request: cursors = { tripId: lastSeq }   // new trips appear with 0 via newTripIds discovery
server per trip T:
  if trip does not exist (purged) or user is not an active member: return {revoked: true}   // no reason: never leak existence
  if trip.deleted_at is set (soft-deleted, ≤ 30 days): return the trip as a tombstone change AND {revoked: true, revokedReason: 'trip_deleted'}
  if cursor > trips[T].change_seq: return {resyncRequired: true}       // server restored from an older backup
  if cursor < trips[T].compacted_through_seq: return {resyncRequired: true}
  rows  = change_log WHERE trip_id=T AND seq > cursor ORDER BY seq LIMIT n
  coalesce rows by (entity_type, entity_id) keeping max seq
  data  = current entity rows (tombstones as op='delete')   // never stale payloads
  filter by visibility (e.g. sensitive documents only for uploader)
  newCursor = last seq in rows ; hasMore = more rows exist
client:
  BEGIN
    for each change: if remote.version > local.version (or no local row): upsert; if delete: tombstone
    // pending local ops are preserved and re-applied over the new state (rebase) for display
    cursor[T] = newCursor
  COMMIT
  if hasMore: pull again
```

Properties: **idempotent** (re-applying a change with equal version is a no-op), **monotonic** (cursor only advances after a successful local commit), **resumable** (an interrupted pull simply restarts from the stored cursor), **atomic aggregates** (an expense and its splits are one entity).

**Deleted and purged trips (horizon interaction).** Trip soft-delete lasts 30 days and writes a `delete` change for the trip, so any device that syncs inside that window removes it. After the purge the trip row, memberships and `change_log` are gone (cascade), so a device that was offline for 31–89 days pulls with that trip id still in its cursor map and receives `revoked: true`; it deletes the trip's local rows, outbox operations, conflicts and pinned documents and tells the user "This trip is no longer available". The 90-day tombstone horizon (§9) governs entities *inside live trips*; it does not keep a purged trip alive on any device. Tested by FR-OFF-009 (TC-OFF-009.2).

New-trip discovery: `newTripIds` in the pull response lists trips whose membership appeared since the client's last pull (the server compares the client's cursor map with active memberships); the client then pulls them from cursor 0 (or uses the snapshot endpoint for large trips).

## 7. Rebase of pending operations

After a pull changes an entity that also has queued local operations, the client re-applies the pending patches over the new server row to keep the UI consistent with what the user intends. The queued operations keep their original `base_version`; the server remains the judge. If the pull shows the entity deleted, queued operations on it are marked `conflicted` (delete-vs-edit) per policy.

## 8. Snapshot, resync and migrations

| Trigger | Action |
|---|---|
| `resyncRequired` for trip T | `GET /sync/trips/T/snapshot`; in one local transaction replace T's rows (keeping `outbox` rows), set cursor to snapshot `seq`; re-apply pending ops |
| Local DB integrity check fails / migration fails | Export readable outbox to a recovery file, delete DB, rebuild from snapshots, re-import outbox |
| App update with local schema change | Drizzle migrations run before the sync engine starts; incompatible protocol versions force update via `/meta/config` `minSupportedAppVersion` |
| First install / sign-in on new device | Trip list first (usable immediately), then per-trip snapshots with progress |

## 9. Compaction and horizons

- `change_log` rows older than 90 days are deleted by a nightly job; `trips.compacted_through_seq` is set to the highest deleted seq.
- Tombstoned entities older than 90 days are hard-deleted in the same job.
- A client whose cursor is below `compacted_through_seq` receives `resyncRequired`.
- `processed_operations` older than 30 days are purged — operations older than that are not replayed (the app expires outbox ops queued longer than 30 days into `deadletter` with an explanation, which is why the horizon pair 30/90 is consistent).

## 10. Revocation and security

On `revoked: true` the client deletes the trip's rows, outbox ops, conflicts, pinned documents and notifications for that trip. Local data at rest relies on OS file protection; SQLCipher (via the Expo SQLite config plugin) is an optional hardening to verify in Sprint 8. Sensitive document *blobs* are stored in the app sandbox with the strongest available file-protection class and cleared on sign-out. Tokens live in `expo-secure-store`.

## 11. Documents and large payloads

Entity sync carries document **metadata** only. Blobs are downloaded on demand (or when pinned) through signed URLs, with resumable downloads and a separate cache index; uploads use presigned PUT with retry, driven by a `pending_upload` queue separate from the entity outbox (metadata op is created first with `uploadStatus=pending`).

## 12. Multi-device and web

A user's devices are independent replicas (distinct `deviceId`) following the same protocol; their concurrent edits are ordinary concurrent edits. The web client uses the REST path of the same single write path with `If-Match` and has no persistent outbox in MVP (writes require connectivity; the UI queues in memory during brief drops and warns before the tab closes with unsent changes).

## 13. Failure modes

| Failure | Behaviour |
|---|---|
| Response lost after server commit | Retry with same `opId` → `duplicate` with the original result |
| Server restart mid-batch | Completed ops are durable; the rest are retried |
| Two devices push the same logical edit | Two operations with different `opId`; second may merge or conflict per policy |
| Clock skew | No effect (ordering is server-side) |
| Token expiry mid-batch | Refresh, retry; idempotent |
| Poison operation (always rejected) | Goes to dead-letter after the first permanent error; never blocks the queue |
| Pull returns more than a page | `hasMore` loop; UI shows progress |
| Backup restore on server | Cursors ahead of server → `resyncRequired` |

## 14. Observability

Client metrics (sent via batched, privacy-safe telemetry when enabled): outbox depth, oldest op age, push/pull latency, conflicts per 1,000 ops, dead letters, resyncs. Server: `sync_ops_total{status}`, `sync_push_duration`, `sync_pull_changes`, `resync_required_total`, `conflicts_open`. Alerts when dead-letter or resync rates spike after a release.

## 15. Test strategy (see TC-XC-011, TC-XC-012)

- **Convergence simulator** (pure TS): N=3–5 replicas, random operations from a model of entities, random partitions, duplication, reordering, drops, restarts; invariant: after quiescence all replicas equal server state and no accepted op is lost; ≥10,000 schedules nightly, seeds printed for reproduction.
- **Crash injection:** kill the process at every await in the outbox write path and push loop.
- **Protocol contract tests:** every `status` combination from the server is fed to the client reducer.
- **Soak:** 24-hour randomised sync against staging (R2 exit).

### Sprint 5 storage notes

One SQLite file per account. Migration 1 uses SQLite user_version, a composite trip and entity key, a JSON body for each REST projection, and separate version and deletion columns. Pending is an indexed EXISTS query. The store uses synchronous Drizzle statements under BEGIN IMMEDIATE with WAL and FULL durability. An unconfirmed row has version zero locally. An edit to a never-attempted stop create folds into that create. An acknowledged row retains its server version across edits. Read outbox in created_seq order, parse patch and omit null base_version for creates. Never send provisional member IDs.

REST imports have no sequence guarantee. Only seed missing trips and leave cursors absent until S6. Keep provisional trips out of discovery. A successful import timestamp records completion of discovery, not push acknowledgement. Migration failures must preserve the original file. See the S6 implementation below.

### Sprint 6 local implementation

Migration 005 and SQLite user_version 2 support the current trip and planner surface. Sync uses the same MutationService as REST for trip create/update/delete, itinerary create/update/move/delete/restore and saved-place create. Member administration remains online. Expense persistence starts in S7. No document or notification caches exist yet.

The mobile client pushes eligible edits, pulls every known cursor and discovers other memberships. A missing watermark (including a Sprint 5 import), a new membership or a resync flag triggers a snapshot. A provisional trip stays excluded until its create succeeds. The next snapshot replaces its owner and opens the dependency gate. Batches include only the first eligible command for each entity. Attempts are persisted before dispatch. A restart requeues interrupted attempts under the original operation ID. Rejected edits remain available in Details, with dependent work blocked. Restore queues a restore followed by an edit based on the acknowledged restore version.

Startup checks SQLite integrity. For a failed v1 migration or reported integrity failure, the app can stage a readable, account-checked outbox in a separate SQLite file, verify it and copy the rebuilt database back using SQLite backup. A later pull rebuilds confirmed data. Future versions, unverifiable accounts and unreadable queues fail closed. Device corruption testing remains open. The recovery file is internal and temporary. No credentials are exported.

## Sprint 7 implementation

SQLite schema 3 adds expense projections and invalidates prior cursors once to backfill existing trips. The account queue survives migration. A new offline trip uses a local owner marker in its expense create payload. Bind that marker in the snapshot transaction only before first dispatch. An acknowledged root without a cursor still blocks children. The client keeps one pending mutation per expense. Disjoint patches reapply over pulled financial data. A currency change excludes an incompatible provisional expense from local balances while retaining the original command for rejection and review. Revocation also clears expense projections.

An expense acknowledgement removes its queued operation and marks the local projection as awaiting pull in the same SQLite transaction. The UI keeps that row read-only until a confirmed projection or tombstone replaces it. Restarting between acknowledgement and pull cannot produce a new expense update with base version zero.

## Sprint 8 settlement projection

SQLite schema 4 invalidates old cursors once to backfill settlements. A local create shows pending regardless of which party entered it. A local decision leaves the last confirmed projection intact until a server pull. Both operations are durable account outbox entries. Recovery rebuilds outstanding creates after the trip snapshot. Currency mismatches reject the command. A stale decision remains available for review in Details and cannot replace a terminal result. Revocation clears the settlement table with the other trip-scoped data.
