# ADR-008: Realtime delivery: hints plus pull

- **Status:** Proposed (accepted on approval of the Phase 1 blueprint)
- **Date:** 2026-12-19
- **Deciders:** Amr (project owner)
- **Supersedes / related:** see Technology_Stack.md, System_Architecture.md

## Context

Collaboration needs fast updates, but WebSocket delivery is lossy (drops, reorder, reconnect) and horizontally scaled sockets complicate ordering.

## Decision

Socket.IO rooms per trip carry **small change hints** `{tripId, seq}` and **ephemeral presence**. Clients react by **pulling** authoritative changes via the same sync endpoint (mobile) or invalidating queries (web). Hints are emitted by the outbox relay *after commit*. Membership is checked on join and on every role change/removal (rooms closed immediately). A 60-second foreground poll and reconnect pull guarantee delivery even if hints are lost.

## Alternatives considered

- *Push full payloads over sockets:* faster but requires ordering/dup handling and re-implements sync.
- *SSE/long-poll only:* no bidirectional presence; Socket.IO already chosen in brief.
- *Postgres LISTEN/NOTIFY as primary bus:* usable later for multi-instance fan-out.

## Consequences and trade-offs

(+) Correctness independent of sockets; trivial scaling story (Redis adapter later). (−) One extra HTTP round trip per hint — acceptable.

## Verification

Traceable through the requirements listed in the RTM; tests are defined in Test_Cases.md. Nothing in this ADR has been implemented yet.
