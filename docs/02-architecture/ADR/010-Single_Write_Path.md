# ADR-010: One write path for REST, sync and AI approvals

- **Status:** Proposed (accepted on approval of the Phase 1 blueprint)
- **Date:** 2026-12-19
- **Deciders:** Amr (project owner)
- **Supersedes / related:** see Technology_Stack.md, System_Architecture.md

## Context

Having separate code for REST writes, sync-push writes and AI-applied edits would duplicate validation, authorisation and merge logic and invite divergence (the classic offline-sync bug source).

## Decision

All mutations are expressed as **Mutation** objects and executed by one **`MutationService`** in the platform kernel. Entity modules register **EntityHandlers** (validate create/update, compute merge policy, apply, project to entity DTO). A REST `PATCH` with `If-Match` is a one-operation mutation with `baseVersion = ETag`; sync push is a batch; an approved AI operation is a mutation attributed to the approver. Idempotency (`opId`), authorisation, locking of the trip sequence, `change_log`/outbox writes and result mapping are implemented once.

## Alternatives considered

- *CRUD services per module plus a separate sync adapter:* duplicated rules.
- *Event sourcing:* heavier than needed; the change log is not the source of truth.

## Consequences and trade-offs

(+) Consistency, less code, one test matrix. (−) A central kernel is a coupling point — mitigated by narrow handler interface and registry inversion (modules do not import sync).

## Verification

Traceable through the requirements listed in the RTM; tests are defined in Test_Cases.md. Nothing in this ADR has been implemented yet.
