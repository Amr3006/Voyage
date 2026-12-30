# WebSocket Contract (Socket.IO)

### S13 local delivery

A successful, unmuted generation publishes ai.proposal.ready through the requester’s notification relay. The payload includes only tripId, proposalId and pending status. Clients also poll the private proposal for completion and errors. Failed jobs use polling in this implementation. The broader event catalogue below is the release target.

> Sprint 10 local behavior · notification.new targets the recipient after commit through the outbox. Refresh the inbox on reconnect.

> R1 delivers authorised change hints and room revocation. Refetch the relevant REST resources until sync pull ships in R2. In-app notifications and proposal hints enter R3. Presence and editing indicators are R4+ improvements.

> Implements FR-RT-001..004, ADR-008. **Hints plus pull:** socket messages are never the source of truth. Status: proposed.

## 1. Connection

| Item | Value |
|---|---|
| Server | Socket.IO 4.x, namespace `/realtime`, path `/socket.io` |
| Transports | `websocket` preferred, `polling` fallback |
| Auth | `io(url + "/realtime", { auth: { token: "<access JWT>", deviceId: "<uuid>" } })`; verified in a handshake middleware. Invalid → `connect_error` with `data.code = UNAUTHENTICATED` |
| Token refresh | On `connect_error` with `TOKEN_EXPIRED` the client refreshes and reconnects with the new token. Long-lived sockets re-authenticate via the `auth:refresh` event before expiry (the server closes the socket at token expiry + 30 s grace if not refreshed) |
| Multiplicity | One active socket per `deviceId`; a newer connection replaces the older |
| Heartbeat | Socket.IO ping interval 25 s / timeout 20 s |
| Limits | ≤ 20 joined rooms/socket; inbound events ≤ 30/s/socket (excess dropped with `error`); payload ≤ 8 KiB |

## 2. Rooms

| Room | Joined by | Content |
|---|---|---|
| `user:{userId}` | Automatically on connect | Notifications, account events, conflict notices |
| `trip:{tripId}` | `trip:join` after membership check | Change hints, presence, member events |

Trip room UUIDs use lowercase. A role hint at or before the authorized join sequence cannot evict that newer join. Removal always checks current membership.

Membership is re-validated on every `trip:join`, on role/membership events (the server removes affected sockets from rooms immediately) and on token refresh.

## 3. Client → server events

| Event | Payload | Ack | Rules |
|---|---|---|---|
| `trip:join` | `{ "tripId": "uuid" }` | `{ "ok": true, "presence": [PresenceEntry], "seq": 129 }` or `{ "ok": false, "code": "NOT_FOUND" }` | Non-members get `NOT_FOUND` (never `FORBIDDEN`) |
| `trip:leave` | `{ "tripId": "uuid" }` | `{ "ok": true }` | |
| `presence:update` | `{ "tripId": "uuid", "view": "itinerary" \| "map" \| "expenses" \| "docs" \| "assistant", "focusId": "uuid"? }` | — | Ephemeral; throttled to 1 per 2 s |
| `editing:start` / `editing:stop` | `{ "tripId", "entityType", "entityId" }` | — | R4+ advisory indicators (FR-RT-004); auto-expire after 30 s |
| `auth:refresh` | `{ "token": "<new access JWT>" }` | `{ "ok": true }` | |

## 4. Server → client events

| Event | Payload | Meaning / client action |
|---|---|---|
| `trip.changed` | `{ "tripId", "seq": 129, "entityType"?: "itinerary_item", "entityId"?: "uuid", "actorMemberId"?: "uuid" }` | A commit happened; **pull** (mobile) or **invalidate queries** (web). `seq` ≤ local cursor ⇒ ignore. Coalesced: at most one hint per trip per 250 ms |
| `member.changed` | `{ "tripId", "memberId", "change": "joined" \| "role_changed" \| "removed" }` | Refresh members; show toast |
| `access.revoked` | `{ "tripId" }` | Immediately leave trip UI, purge local data |
| `presence.state` | `{ "tripId", "members": [PresenceEntry] }` | Full presence snapshot (on join and every 30 s) |
| `presence.delta` | `{ "tripId", "joined"?: PresenceEntry, "left"?: "memberId", "updated"?: PresenceEntry }` | Incremental |
| `editing.state` | `{ "tripId", "entityType", "entityId", "memberId", "active": true }` | R4+ |
| `notification.new` | `{ "id", "type", "tripId"?, "createdAt" }` | Fetch notification list/unread count |
| `ai.proposal.ready` | `{ "tripId", "proposalId", "status": "pending" \| "failed" }` | R3; open proposal review |
| `conflict.detected` | `{ "conflictId", "tripId", "entityType", "entityId" }` | Show conflict badge |
| `error` | `{ "code", "message", "event"? }` | Non-fatal per-event error (e.g. `RATE_LIMITED`) |
| `server.maintenance` | `{ "reconnectAfterMs": 5000 }` | Graceful restart notice |

`PresenceEntry = { "memberId": "uuid", "displayName": "string", "colorToken": "member-1", "view": "itinerary", "focusId"?: "uuid", "since": "RFC3339" }`. Presence is held in memory; entries expire 30 s after the last heartbeat or disconnect.

## 5. Examples

```json
// server → client
{ "event": "trip.changed", "data": { "tripId": "018f3c2a-0000-7000-8000-0000000000b1", "seq": 129, "entityType": "itinerary_item", "entityId": "018f3c2a-0000-7000-8000-0000000000d1", "actorMemberId": "018f3c2a-0000-7000-8000-0000000000c2" } }
// client → server (ack shown)
{ "event": "trip:join", "data": { "tripId": "018f3c2a-0000-7000-8000-0000000000b1" }, "ack": { "ok": true, "seq": 129, "presence": [] } }
```

## 6. Delivery guarantees and recovery

- **At-most-once, best effort.** Hints can be lost or duplicated; correctness comes from pull.
- On every (re)connect and `joined` transition the client performs a pull; a 60 s foreground poll covers silent failures.
- Reconnection: exponential backoff 1 s → 30 s with jitter (Socket.IO defaults tuned); after `access.revoked` or authentication failure the client stops retrying that room.
- Ordering: `seq` per trip is monotonic; clients ignore stale hints.

## 7. Server implementation notes

- The gateway subscribes to the outbox relay in-process (single instance). For multiple instances: Socket.IO Redis adapter (later) — events remain stateless hints.
- All inbound events are validated with Zod; unknown events ignored.
- Metrics: connections, rooms, hints sent/s, ack latency, auth failures; traces for `trip:join`.
- Security: no data other than ids and sequence numbers is emitted in hints; presence exposes only display name and view; AI events contain ids only.

## 8. Tests

Two-client Playwright test (propagation ≤ 2 s p95 in CI-sized environment), join-without-membership refused, removal disconnects within 1 s, token expiry handling, hint coalescing, rate-limit enforcement, reconnect-then-pull consistency.

## Sprint 8 payment notices

After commit, the trip relay sends settlement.changed with tripId, id and status to an active recipient in the room. Pending and cancelled records notify the payee. Confirmed and rejected records notify the payer. The ordinary trip.changed hint triggers refresh for active travellers. Notices are best effort. The settlement list and sync pull remain authoritative when disconnected. The durable notification inbox remains R3.
