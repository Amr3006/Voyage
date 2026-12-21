# ADR-002: Modular monolith with enforced boundaries

- **Status:** Proposed (accepted on approval of the Phase 1 blueprint)
- **Date:** 2026-12-19
- **Deciders:** Amr (project owner)
- **Supersedes / related:** see Technology_Stack.md, System_Architecture.md

## Context

A solo developer must deliver three clients, a sync protocol and AI features on free hosting. Transactions span modules in important flows (trip sequence + entity + outbox; expense + splits). Microservices would add network failure modes, distributed transactions and cost without a scaling need (target: 5k MAU, one instance).

## Decision

Build one NestJS deployable organised as **modules with strict boundaries** (identity, trips, itinerary, ledger, travel-docs, planner, geo, sync, realtime, notifications, search, ai) over a **platform kernel**. Modules interact through published **facades** and **domain events via the transactional outbox**. Boundaries are enforced in CI with dependency-cruiser. Background work runs in-process via pg-boss; the same image can run as a dedicated worker (`WORKER=1`).

## Alternatives considered

- *Microservices:* operational overhead, distributed consistency for the ledger and sync, no demonstrated need.
- *Layered monolith without module rules:* tends to entangle; rejected.
- *Serverless functions:* poor fit for WebSockets and long-lived streaming; cold starts hurt sync.

## Consequences and trade-offs

(+) Local ACID transactions, simple deploy, easy debugging, extraction seams (ports + facades). (−) One scaling unit; one failure domain — mitigated by health checks and provider-port degradation. Extraction triggers (documented): independent scaling of AI/geo, or team growth.

## Verification

Traceable through the requirements listed in the RTM; tests are defined in Test_Cases.md. Nothing in this ADR has been implemented yet.
