# State Machine Diagrams

> Each machine lists legal transitions, guards and who may trigger them. Illegal transitions must be rejected by the domain and covered by a transition-table unit test.

## 1. Invitation

```mermaid
stateDiagram-v2
  [*] --> pending: created by owner
  pending --> accepted: accept (valid, uses left)
  pending --> pending: accept on link invite while uses remain
  pending --> declined: invitee declines
  pending --> revoked: owner revokes
  pending --> expired: expiry time passes or max uses reached
  accepted --> [*]
  declined --> [*]
  revoked --> [*]
  expired --> [*]
```

Guards: email invitations are single-use and email-bound; link invitations stay `pending` until max uses or expiry. Expiry is evaluated lazily on read and by a daily job.

## 2. Settlement (BR-SET-02)

```mermaid
stateDiagram-v2
  [*] --> pending: recorded by payer
  [*] --> confirmed: recorded by payee
  pending --> confirmed: payee confirms
  pending --> rejected: payee rejects
  pending --> cancelled: payer or owner cancels
  confirmed --> [*]
  rejected --> [*]
  cancelled --> [*]
```

Only `confirmed` affects balances. No transition leaves a terminal state; corrections are new records.

## 3. AI proposal

```mermaid
stateDiagram-v2
  [*] --> generating: async job started
  [*] --> pending: created synchronously by assistant tools
  generating --> pending: output validated
  generating --> failed: provider error or invalid output
  pending --> applied: all approved operations applied
  pending --> partially_applied: some stale or failed
  pending --> rejected: user rejects
  pending --> expired: 24 h elapsed
  pending --> stale: every operation target changed
  applied --> [*]
  partially_applied --> [*]
  rejected --> [*]
  expired --> [*]
  stale --> [*]
  failed --> [*]
```

## 4. Client outbox operation lifecycle (mobile)

```mermaid
stateDiagram-v2
  [*] --> queued: local write committed
  queued --> inflight: batch sent
  inflight --> queued: network error or timeout (retry with backoff)
  inflight --> done: applied, merged or duplicate
  inflight --> conflicted: server returned conflict
  inflight --> deadletter: rejected (permission, validation, archived)
  queued --> skipped: dependency rejected
  conflicted --> queued: resolved with keep mine or merged
  conflicted --> done: resolved with keep theirs
  deadletter --> queued: user fixes and retries
  deadletter --> discarded: user discards
  skipped --> queued: dependency resolved
  done --> [*]
  discarded --> [*]
```

## 5. Global sync status (shown in UI)

```mermaid
stateDiagram-v2
  [*] --> synced
  synced --> pending: local write queued
  pending --> syncing: online and engine running
  syncing --> synced: outbox empty and pull complete
  syncing --> pending: partial progress, more queued
  syncing --> error: auth failure or repeated server error
  pending --> offline: connectivity lost
  synced --> offline: connectivity lost
  offline --> pending: connectivity regained with queue
  offline --> synced: connectivity regained, nothing queued
  error --> syncing: user retry or token refreshed
  syncing --> resyncing: RESYNC_REQUIRED
  resyncing --> synced: snapshot rebuilt
```

## 6. Refresh-token family

```mermaid
stateDiagram-v2
  [*] --> active: login issues token 1
  active --> active: refresh rotates to next token
  active --> revoked: logout, logout-all, password change or reset
  active --> revoked: reuse of rotated token detected
  active --> expired: 30 days without use
  revoked --> [*]
  expired --> [*]
```

## 7. Trip lifecycle (derived and explicit)

```mermaid
stateDiagram-v2
  [*] --> upcoming: created, today before start
  upcoming --> ongoing: start date reached
  ongoing --> past: end date passed
  upcoming --> archived: owner archives
  ongoing --> archived: owner archives
  past --> archived: owner archives
  archived --> upcoming: unarchive and dates in future
  archived --> past: unarchive and dates passed
  upcoming --> deleted: owner deletes
  ongoing --> deleted: owner deletes
  past --> deleted: owner deletes
  archived --> deleted: owner deletes
  deleted --> [*]: purged after 30 days
```

`upcoming/ongoing/past` are *derived* from dates and the trip timezone; only `archived` and `deleted` are stored (`archived_at`, `deleted_at`).

## 8. Document upload and extraction

```mermaid
stateDiagram-v2
  [*] --> pending: record created, presigned URL issued
  pending --> uploaded: complete verified (size, magic bytes)
  pending --> removed: stale after 24 h or verification fails
  uploaded --> queued: extraction requested
  queued --> processing: job picked up
  processing --> review: draft proposal created
  processing --> failed: provider or validation failure
  review --> confirmed: user approves draft
  review --> uploaded: user rejects draft
  failed --> queued: retry
  confirmed --> [*]
  removed --> [*]
```

## 9. WebSocket connection (client)

```mermaid
stateDiagram-v2
  [*] --> disconnected
  disconnected --> connecting: app foreground or token available
  connecting --> authenticating: transport open
  authenticating --> joined: auth ok and rooms joined
  authenticating --> disconnected: auth failed
  joined --> reconnecting: transport lost
  reconnecting --> connecting: backoff timer
  joined --> disconnected: sign-out or revoked
  joined --> joined: heartbeat and hints
```

On every transition into `joined` the client runs a pull to close any gap.

## 10. Booking

```mermaid
stateDiagram-v2
  [*] --> planned
  planned --> confirmed: confirmation code or user marks confirmed
  confirmed --> planned: user reverts
  planned --> cancelled
  confirmed --> cancelled
  cancelled --> planned: user reinstates
```
