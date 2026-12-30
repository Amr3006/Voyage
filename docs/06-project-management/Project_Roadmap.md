# Project Roadmap

## 2026-12-30 · Sprint 14 local portfolio review

The [walkthrough](../portfolio/README.md), [case study](../portfolio/Case_Study.md) and [evidence register](../07-quality-assurance/Portfolio_Review.md) cover 41 verified and 23 limited local demonstrations. See the [QA log](../07-quality-assurance/QA_Audit_Log.md) for scope, failures and repairs. Production and pilot approvals remain open. The Gemini adapter has synthetic transport coverage only. No live result, publication, deployment or R4+ scheduling.

## 2026-12-30 · Sprint 13 local review

AI-002 completes the last scheduled R3 implementation slice with local fixtures. The [QA log](../07-quality-assurance/QA_Audit_Log.md) records the evaluation and evidence limits. R3 acceptance remains open. A final hardening sprint is proposed in [Sprint Planning](Sprint_Planning.md). Neither that sprint nor R4+ has started.

## 2026-12-30 · Sprint 12 local review

AI-003, AI-004 and AI-005 passed their principal scenarios with local fixtures. Planning e0f6f1d preceded the API and database in ae4ddd0, web and mobile in 4a1289d and audit fixes in 9c0232e. Viewers can ask questions. Only active editors and owners can propose or approve changes on writable trips. See the [QA log](../07-quality-assurance/QA_Audit_Log.md) for the test scope. S13 is ready for planning and has not started. Pilot and public release gates remain open.

## 2026-12-29 · Sprint 11 local review

AI-001, AI-011 and AI-012 passed the local fixture scenarios. Planning 1762b92 preceded the API and database work in 891da68 and client work in 19a7248. AI remains off by default. S10 repairs d0f3691 and 0948e0f cover tied checklist positions and notes routing. Native picker integration 03766da still needs a platform implementation and registration. Direct route estimates and manually confirmed exchange rates remain the supported paths. See the [QA log](../07-quality-assurance/QA_Audit_Log.md) for evidence and open release gates. This review preceded S12.

## 2026-12-29 · Sprint 10 local review

S9 audit repairs landed in 2c29ef8 and 416481b. S10 planning (38a14fd) preceded FX (933be9b), planning tools, routes and inbox (bb728b2), then regression fixes (416481b). NOT-001, CHK-001, NTF-001 and EXP-003 passed local scenarios. MAP-003 displays direct estimates. Street routing and native Google sign-in remain open. This review preceded Sprint 11. Earlier planning entries below record prior decisions. See the [QA log](../07-quality-assurance/QA_Audit_Log.md) for evidence and outstanding checks.

## Sprint 9 · 2026-12-29

Local R3 development started after the S8.6 repair. R2 pilot acceptance remains open.

## Sprint 8.6 — MVP completion and hardening · 2026-12-29

The R2 pilot gate now follows S8.6. Review the [remaining acceptance checks](../07-quality-assurance/MVP_Closure.md) before starting S9. The R1/R2 scope remains 48 stories.

> Proposed sequence for a part-time developer. S8.5 is in review. See the [MVP closure audit](../07-quality-assurance/MVP_Closure.md) before S9. Re-estimate after S1 using actual available hours and accepted work. Sprint numbers express ordering, not fixed dates.

## 1. Vision to releases

48 MVP stories (32 in R1 and 16 in R2), 16 flagship additions in R3 and 48 unscheduled improvements in R4+. All 112 stories retain their IDs and acceptance criteria.

| Release | Target | Stories | Outcome |
|---|---|---|---|
| R1 | S0–S4 | 32 | Online collaboration |
| R2 | S5–S8.6 | 16 | Offline mobile and shared ledger, MVP pilot |
| R3 | S9–S13 | 16 | Flagship release |
| R4+ | — | 48 | Post-MVP improvements, unscheduled |

R1 delivers a collaborative web planner with email authentication, verified email invitations, role management, itinerary editing, map selection and saved places. R2 adds the offline mobile client, base-currency expenses, balances and settlements. R2 is a controlled pilot. Use test accounts until the privacy review and deletion workflow are ready for public use.

R3 adds Google sign-in and linking, account deletion, audit history, notes, checklists, in-app notifications, routes, FX and opt-in AI generation, chat and approved edits. R4+ retains all other improvements, including Apple login, budgets, bookings, documents, extraction, recommendations, semantic search, offline map regions and web caching.

Release labels indicate the earliest available capability. Shared endpoints and views expose only the fields and actions needed by active stories. Include basic expense and saved-place lists with their creation flows, and verification, reset and invitation emails with identity and invitation flows. Advanced filters, analytics, organisation and digests stay in R4+. All split methods in EXP-002 remain together to preserve the tested allocation rules. Enforce access control, data isolation, accessibility, privacy, idempotency and balance invariants from first use.

## 2. Demonstrable milestones

| Target | Demonstration | Gate |
|---|---|---|
| S0–S2 | Sign in and create a trip with one owner | Health checks, accessible forms, transactional ownership and tenant isolation |
| S3–S4 | Two browsers plan a day on the same map | Verify invite binding, immediate removal and reconnection without presence |
| S5–S6 | Create a trip offline, restart and sync a dependent item | Simulate lost responses, conflicts, revoked access and expired cursors |
| S7–S8 | Split a bill and confirm a settlement offline and online | Reconcile after replay, test recovery and complete R2 checks before pilot |
| S8.5 | Alpine White across existing clients | Review visual, accessibility and workflow evidence |
| S8.6 | Session controls, offline reordering and hardening | Review remaining R2 gates before S9 |
| S9–S10 | Link Google, add notes, route stops and convert expenses | Review privacy, account deletion and cross-runtime FX vectors |
| S11–S13 | Review and approve an AI itinerary edit | Pass safety, grounding, AI-off, accessibility and operational gates |
| R4+ | Select improvements from observed friction | Define dependencies, acceptance tests and capacity before scheduling |

## 3. Scope control

Deliver the mutation boundary with the first trip write. Prove convergence on itinerary items before adding financial writes. A missed gate moves the milestone. Protect correctness and cut optional breadth first. Use the backlog for individual assignments and Acceptance_Criteria for release gates.

## 4. External decisions

Confirm the database and compiler at first use, map licensing by S4, mobile device targets before S5, pilot hosting by S8 and AI terms before S11. Default to manual places, private test builds and a fake AI provider if dependencies are unavailable. Keep provider-dependent stories open until verified.

## 5. Release sequence

```mermaid
flowchart TD
  A["R1 · Online collaboration · 32 stories<br/>S0–S2 · Foundations, identity and trips<br/>S3–S4 · Invitations, live planning and maps"]
  B["R2 · Offline mobile and ledger · 16 more<br/>S5–S6 · Local edits, sync and recovery<br/>S7–S8 · Expenses and settlements<br/>S8.5 · Alpine White<br/>S8.6 · MVP completion and hardening"]
  C["MVP pilot · 48 stories<br/>Test accounts only"]
  D["R3 · Flagship · 16 more<br/>S9–S10 · Privacy, routes, notes and FX<br/>S11–S13 · AI planning and evaluation"]
  E["Public release candidate · 64 stories"]
  F["R4+ · 48 retained improvements<br/>Unscheduled"]
  A --> B --> C --> D --> E
  E -. Review pilot feedback .-> F
  classDef gate fill:#254B40,color:#FFFCF6,stroke:#254B40
  classDef stage fill:#F7F4ED,color:#242C29,stroke:#254B40
  classDef later fill:#E8DFD0,color:#242C29,stroke:#A3532F
  class A,B,D stage
  class C,E gate
  class F later
```
