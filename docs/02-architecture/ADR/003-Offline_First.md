# ADR-003: Offline-first architecture for mobile

- **Status:** Proposed (accepted on approval of the Phase 1 blueprint)
- **Date:** 2026-12-19
- **Deciders:** Amr (project owner)
- **Supersedes / related:** see Technology_Stack.md, System_Architecture.md

## Context

Travellers lose connectivity precisely when the plan matters. Cloud-first apps with caches feel broken offline; writes are lost or blocked. Web offline is not required for MVP.

## Decision

On mobile, **SQLite (Drizzle) is the source of truth** for all reads and writes. Every user write executes in one SQLite transaction together with an **outbox record**; a sync engine pushes outbox operations and pulls changes using **server-assigned per-trip sequences** (see Offline_Sync_Strategy). Entity ids are **client-generated UUIDv7**, so creation never waits for the server. The server is authoritative for ordering, versions, validation and monetary computation; clients predict, the server confirms. Web is online-first (TanStack Query + optimistic updates) with a read-only service-worker cache planned for R4+.

## Alternatives considered

- *Cloud-first with query cache persistence:* simple, but offline writes need the same machinery anyway and reads become best-effort.
- *Adopt a sync product (PowerSync, WatermelonDB sync, ElectricSQL, Replicache):* faster start, but opinionated schemas/licensing/hosting, and weaker control over our field-level merge, financial rules and authorisation. Rejected for portfolio value and control; the decision is revisited if the custom engine becomes a schedule risk (R-02).
- *CRDT everywhere (Automerge/Yjs):* strong convergence, poor fit for validated monetary rules and server-side authorisation; reserved for future rich-text notes.

## Consequences and trade-offs

(+) Instant UI, zero-loss writes, explicit semantics. (−) Largest engineering risk of the project (R-02): mitigated by a documented protocol, shared pure package, property-based convergence simulation and crash-injection tests; vertical slice (itinerary items) first.

## Verification

Traceable through the requirements listed in the RTM; tests are defined in Test_Cases.md. Nothing in this ADR has been implemented yet.
