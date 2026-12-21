# ADR-004: Conflict resolution: server-ordered operations with field-level clocks

- **Status:** Proposed (accepted on approval of the Phase 1 blueprint)
- **Date:** 2026-12-19
- **Deciders:** Amr (project owner)
- **Supersedes / related:** see Technology_Stack.md, System_Architecture.md

## Context

Concurrent edits happen offline, sometimes to the same entity. Silent last-write-wins can destroy money data; blocking every concurrent edit is unusable.

## Decision

Each syncable row carries `version` (+1 per accepted mutation) and `field_clocks` (field → version of last change). A client operation carries `baseVersion`. The server performs a **3-way field-level merge**: fields changed after `baseVersion` by others are *conflicting* only if the operation also changes them. Policy per field class: **auto-merge** disjoint fields; **LWW by server order** for designated low-stakes scalar fields (title, time, checked flag…); **manual conflict** for monetary fields, free-text bodies and delete-vs-edit on financial/document entities. Ordering uses **fractional indexes** so reorders never conflict. Deletes are **tombstones** (90-day horizon). Operations are **idempotent by `opId`**. Client clocks are never used.

## Alternatives considered

- *Whole-entity LWW:* loses concurrent disjoint edits.
- *Vector clocks / HLC for all fields:* more machinery than a server-authoritative design needs, since every write passes through one server.
- *Operational transform/CRDT for text:* deferred (R4+) behind the same `notes.body` field policy.

## Consequences and trade-offs

(+) Rare, explainable conflicts; no silent money loss; simple to test exhaustively (merge table). (−) Per-field clocks add storage (`jsonb`) — acceptable at our scale; manual conflict UI required (UC-16).

## Verification

Traceable through the requirements listed in the RTM; tests are defined in Test_Cases.md. Nothing in this ADR has been implemented yet.
