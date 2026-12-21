# Sequence Diagrams

> Detailed internal collaborations. Participant names correspond to modules/components in [System_Architecture.md](System_Architecture.md).

## 1. REST mutation through the single write path (ADR-010)

```mermaid
sequenceDiagram
  participant C as Client
  participant API as Controller
  participant MS as MutationService
  participant AP as AccessPolicy
  participant H as EntityHandler
  participant DB as PostgreSQL
  participant OB as Outbox relay
  participant RT as Realtime gateway
  C->>API: PATCH /trips/T/itinerary-items/I (If-Match: 3, Idempotency-Key)
  API->>MS: apply(Mutation baseVersion=3, actor)
  MS->>AP: can(actor, itinerary.update, trip T)
  AP-->>MS: allowed
  MS->>DB: BEGIN
  MS->>DB: SELECT processed_operations WHERE op_id
  DB-->>MS: none
  MS->>DB: UPDATE trips SET change_seq = change_seq + 1 RETURNING (row lock)
  MS->>DB: SELECT item FOR UPDATE
  MS->>H: validate and merge(patch, fieldClocks, baseVersion)
  H-->>MS: merged patch, mergedFields
  MS->>DB: UPDATE item (version+1, field_clocks)
  MS->>DB: INSERT change_log, outbox_events, processed_operations
  MS->>DB: COMMIT
  MS-->>API: result applied (version 4, seq 129)
  API-->>C: 200 item with ETag 4
  OB->>DB: poll unprocessed outbox events
  OB->>RT: emit trip.changed hint to room trip T
```

## 2. Google sign-in on mobile (ID-token flow)

```mermaid
sequenceDiagram
  participant U as User
  participant App as Mobile app
  participant G as Google
  participant API as Auth module
  participant DB as PostgreSQL
  U->>App: Continue with Google
  App->>G: native sign-in with nonce
  G-->>App: ID token
  App->>API: POST /auth/oauth/google (idToken, nonce, deviceId)
  API->>G: fetch JWKS (cached)
  API->>API: verify signature, iss, aud, exp, nonce
  API->>DB: find identity by provider and subject
  alt identity exists
    API->>DB: load user
  else email matches existing password account
    API-->>App: 409 link required
  else new user
    API->>DB: create user, identity, preferences
  end
  API->>DB: create refresh token family
  API-->>App: accessToken, refreshToken, user
  App->>App: store refresh token in SecureStore
```

## 3. Sync push and pull

```mermaid
sequenceDiagram
  participant App as Sync engine
  participant L as Local SQLite
  participant API as Sync controller
  participant MS as MutationService
  participant DB as PostgreSQL
  App->>L: read outbox, coalesce, order
  App->>API: POST /sync/push (deviceId, operations)
  loop each operation in order
    API->>MS: apply(op)
    alt entity dependency failed earlier
      MS-->>API: skipped
    else normal
      MS->>DB: transaction as in write path
      MS-->>API: applied, merged, conflict, rejected or duplicate
    end
  end
  API-->>App: results
  App->>L: BEGIN, update outbox and entity versions, COMMIT
  App->>API: POST /sync/pull (cursors per trip)
  API->>DB: membership check per trip
  API->>DB: change_log WHERE seq greater than cursor, coalesce by entity, load current rows
  API-->>App: changes, newCursor, hasMore, resyncRequired, revoked
  App->>L: BEGIN, upsert entities and tombstones, advance cursors, COMMIT
  opt hasMore
    App->>API: pull again
  end
```

## 4. Realtime join, hint and revocation

```mermaid
sequenceDiagram
  participant A as Client A
  participant B as Client B
  participant GW as Gateway
  participant TR as Trips facade
  participant OB as Outbox relay
  A->>GW: connect (auth token)
  GW->>GW: verify JWT
  A->>GW: trip:join tripId
  GW->>TR: isActiveMember(user, trip)
  TR-->>GW: yes
  GW-->>A: joined and presence snapshot
  B->>GW: connect and join
  GW-->>A: presence update
  OB->>GW: change event (tripId, seq)
  GW-->>A: trip.changed hint
  GW-->>B: trip.changed hint
  A->>A: pull authoritative changes
  Note over GW,TR: owner removes member B
  TR->>GW: membership.revoked(B, trip)
  GW->>B: disconnect from room, emit access.revoked
```

## 5. Conflict detection and resolution

```mermaid
sequenceDiagram
  participant D1 as Device 1
  participant D2 as Device 2
  participant S as Server
  participant DB as PostgreSQL
  Note over D1,D2: both hold expense E at version 2
  D1->>S: push update E amount=13000 baseVersion=2
  S->>DB: apply, version 3, field_clocks.amount=3
  S-->>D1: applied version 3
  D2->>S: push update E amount=12500 baseVersion=2
  S->>DB: amount clock 3 is greater than base 2 and policy is manual
  S->>DB: INSERT sync_conflicts open
  S-->>D2: conflict(conflictId, serverState, conflictingFields=amount)
  D2->>D2: show conflict inbox, user chooses merged value
  D2->>S: resolveConflict(keep_mine or merged)
  S->>DB: apply as new mutation baseVersion=3, mark conflict resolved
  S-->>D2: applied version 4
```

## 6. AI natural-language edit with proposal

```mermaid
sequenceDiagram
  participant U as Editor
  participant API as AI controller
  participant OR as AssistantOrchestrator
  participant Q as QuotaService
  participant CB as ContextBuilder
  participant P as AiProvider
  participant TL as ToolRegistry
  participant PR as Proposal store
  participant MS as MutationService
  U->>API: POST message (SSE)
  API->>Q: check quota and AI enabled
  API->>OR: run(conversation, message)
  OR->>CB: build minimal context (no sensitive docs)
  loop at most 6 steps
    OR->>P: streamText(messages, tools)
    P-->>OR: tool call get_day or propose_move_item
    alt read tool
      OR->>TL: execute with caller permissions
      TL-->>OR: result as data
    else write tool
      OR->>TL: validate args and grounding
      TL->>PR: append operation with baseVersion
      TL-->>OR: operation accepted
    end
  end
  OR-->>U: stream answer and proposal id
  U->>API: POST /ai/proposals/id/approve (opIds)
  API->>MS: apply each approved operation as approver
  MS-->>API: per-operation results
  API-->>U: ProposalApplyResult
```

## 7. Receipt extraction job

```mermaid
sequenceDiagram
  participant U as Editor
  participant API as AI controller
  participant J as Job runner
  participant S as Object storage
  participant P as AiProvider vision
  participant PR as Proposal store
  participant RT as Realtime
  U->>API: POST documents/D/extract target=expense
  API->>API: check kind not sensitive, quota, AI enabled
  API->>PR: create proposal status generating
  API-->>U: 202 proposal id
  API->>J: enqueue extraction job
  J->>S: get file via signed URL
  J->>P: generateObject(image, ExtractedReceipt schema)
  P-->>J: structured result
  J->>J: validate totals, currency, date window, confidence
  J->>PR: set status pending with draft expense operation
  J->>RT: ai.proposal.ready
  RT-->>U: event
```

## 8. Invitation acceptance (transaction view)

```mermaid
sequenceDiagram
  participant U as Invitee
  participant API as Invitations controller
  participant UC as AcceptInvitation use case
  participant DB as PostgreSQL
  participant OB as Outbox
  U->>API: POST /invitations/token/accept
  API->>UC: execute(user, token)
  UC->>DB: BEGIN
  UC->>DB: SELECT invitation WHERE token_hash FOR UPDATE
  UC->>UC: check status, expiry, uses, email binding
  UC->>DB: INSERT trip_members
  UC->>DB: UPDATE invitations use_count + 1
  UC->>DB: UPDATE trips change_seq + 1, INSERT change_log for member
  UC->>OB: INSERT event member_joined
  UC->>DB: COMMIT
  UC-->>API: trip and member
  API-->>U: 200
```

## 9. Account deletion job

```mermaid
sequenceDiagram
  participant U as User
  participant API as Users controller
  participant J as Job runner
  participant DB as PostgreSQL
  participant S as Object storage
  U->>API: POST /users/me/deletion
  API->>DB: check owned trips with other members
  alt blocked
    API-->>U: 409 ACCOUNT_DELETION_BLOCKED
  else allowed
    API->>DB: status pending_deletion, schedule job in 14 days
    API-->>U: 202 scheduledFor
  end
  Note over J: grace period elapses
  J->>DB: re-check still pending
  loop each trip
    J->>DB: transaction: anonymise authored rows, remove membership, bump seq
  end
  J->>S: delete user documents and exports
  J->>DB: delete tokens, devices, preferences, identities, user
```
