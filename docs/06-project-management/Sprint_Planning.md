# Sprint Planning

**S14D update · 2026-12-30.** Optional Gemini free-tier testing replaces the local model experiment. Follow the [backend key handoff](../08-delivery/Setup_Guide.md) at test time. No credentials are required to begin the sprint.

## 2026-12-30 · Sprint 14 prepared · Portfolio hardening

The [Sprint 14 plan](Portfolio_Hardening.md) defines a $0 local portfolio milestone. Execution has not started. Begin with clean setup and the [64-story register](../07-quality-assurance/Portfolio_Review.md), then repair and retest critical paths before collecting portfolio assets. Keep the existing two-task work limit. This cross-sprint review preserves the original assignments and release definition of done.

## 2026-12-30 · Sprint 13 local review

AI-002 passed its principal local fixture scenario. S12 audit c35033b preceded plan 458c1d7, API and migration 57a9c6c, clients 56d51b0, queue and privacy fixes 6eefdf3, focus correction b23bc0e, evaluation bec4368 and consent clarification cf9f4bf. See the [QA log](../07-quality-assurance/QA_Audit_Log.md) and [fixture baseline](../../evals/results/s13.md). The earlier plans and reviews below are historical. R3 release gates remain open.

**Proposed final hardening sprint, unstarted.** Reconcile outstanding acceptance evidence across S0–13. Prioritise authorization, privacy and retention, offline recovery and money convergence, then accessible device journeys, reliability under load and restore drills. Exit with a reviewed story matrix, repeatable evidence and explicit release decisions. Keep R4+ separate.

## 2026-12-30 · Sprint 13 plan

Following the S12 audit c35033b, deliver AI-002 (UC-19) on disposable local fixtures. First extend the contract and PostgreSQL for private, retryable generation. Validate prompt, selected days, pace, mode and saved places. Use bounded local adapters, recheck access and grounding, notify only the requester and route selected creates through existing approval. Then add shared recovery and Alpine White web and mobile controls. No offline AI queue or financial writes.

Acceptance requires TC-AI-002.1–3, including malformed output and repair, role changes, stale references, quota, non-mutation before review, 30 generation cases and the R3 safety, assistant and edit suites. Audit and rerun regressions. Keep live and human gates open. No hardening or R4+ work.

## 2026-12-30 · Sprint 12 local review

AI-003, AI-004 and AI-005 passed their principal scenarios with local fixtures. Planning e0f6f1d preceded the API and database in ae4ddd0, web and mobile in 4a1289d and audit fixes in 9c0232e. Viewers can ask questions. Only active editors and owners can propose or approve changes on writable trips. See the [QA log](../07-quality-assurance/QA_Audit_Log.md) for the test scope. S13 is ready for planning and has not started. Pilot and public release gates remain open.

## 2026-12-29 · Sprint 11 local review

AI-001, AI-011 and AI-012 passed the local fixture scenarios. Planning 1762b92 preceded the API and database work in 891da68 and client work in 19a7248. AI remains off by default. S10 repairs d0f3691 and 0948e0f cover tied checklist positions and notes routing. Native picker integration 03766da still needs a platform implementation and registration. Direct route estimates and manually confirmed exchange rates remain the supported paths. See the [QA log](../07-quality-assurance/QA_Audit_Log.md) for evidence and open release gates. This review preceded S12.

## 2026-12-29 · Sprint 10 local review

S9 audit repairs landed in 2c29ef8 and 416481b. S10 planning (38a14fd) preceded FX (933be9b), planning tools, routes and inbox (bb728b2), then regression fixes (416481b). NOT-001, CHK-001, NTF-001 and EXP-003 passed local scenarios. MAP-003 displays direct estimates. Street routing and native Google sign-in remain open. This review preceded Sprint 11. Earlier planning entries below record prior decisions. See the [QA log](../07-quality-assurance/QA_Audit_Log.md) for evidence and outstanding checks.

## 2026-12-29 · Sprint 9 in progress

The owner authorized S9 after repair and re-audit. Mobile enqueue and snapshot replay now rekey legacy and tied positions in the same transaction. All 32 host tests, mobile type checking and lint passed. Prior R2 release gates remain open.

S9 covers AUD-001 transactional audit history, AUTH-003 Google exchange, AUTH-005 explicit linking and USR-004 account deletion. Use local synthetic identities and disposable databases. Verify redaction, denial paths, cancellation and retention.

## Sprint 8.6 — MVP completion and hardening · 2026-12-29

Local implementation in review. No increase to the 48 stories. Original story assignments stay in the matrix. Acceptance checks for the sprint follow.

- AUTH-008 — list sessions, identify this device, revoke another session independently and sign out everywhere. Check separate browser contexts and expired access.
- ITN-003 — long-press to reorder on mobile, with button alternatives, date and Ideas moves, transactional offline queue, replay, restart and role checks.
- SET-003 and MEM-001/006 — allow only the active viewer payee to confirm or reject their own pending receipt. Keep creation, cancellation, other writes and archived trips restricted. Distinguish former participants without personal details.
- Retest security, recovery, accessibility, financial accuracy and performance locally. Record measured results and retain external, device and unverified release gates.

See [results by story](../07-quality-assurance/MVP_Closure.md). Local scenarios passed for the two missing workflows. Keep physical devices, complete accessibility, permission coverage and operational gates open.

> [MVP closure review · S0–8.6](../07-quality-assurance/MVP_Closure.md) — Local verification complete for selected flows. Pilot acceptance remains open.

> **Status:** S8.6 local implementation in review. Physical device and accessibility acceptance are open. S8 acceptance remains open. See the Agile Logbook and QA Audit Log for actual results. Velocity is unmeasured. Sprints are 2 weeks. Planning capacity is an *assumption* to be replaced by measured throughput after Sprint 1 (record in the Agile Logbook).

## 1. Working agreements

- **Cadence:** planning (Monday, 1 h), mid-sprint check (Thursday week 1, 15 min), review + retrospective (Friday week 2, 1 h). Solo mode: the "review" is a recorded demo; the "retrospective" is a written entry.
- **WIP limit:** max 2 stories in progress.
- **Definition of Ready:** story has acceptance criteria, API/DB impact identified, design reference (for UI), tests outlined, dependencies available.
- **Definition of Done:** see HANDOFF.md §Definition of done (code + tests + docs + a11y + observability + traceability updated).
- **Sizing:** S/M/L/XL relative sizes (initial). Planning rule of thumb until calibrated: ≤ 1 XL, or ≤ 2 L + 2 M, or equivalent, per sprint — to be adjusted.
- **Change control:** scope changes recorded in the logbook; docs and RTM updated in the same PR.

## 2. Sprint goals and contents

| Sprint | Release | Goal | Stories |
|---|---|---|---|
| S0 | R1 | Foundation and readiness | OPS-001 |
| S1 | R1 | Email identity, sessions and profile | AUTH-001, AUTH-002, AUTH-006, AUTH-007, AUTH-008, USR-001 |
| S2 | R1 | Trip lifecycle and accessible shell | TRP-001, TRP-002, TRP-003, TRP-004, MEM-001, MEM-002, A11Y-001 |
| S3 | R1 | Email invitations, roles and live updates | MEM-003, MEM-004, MEM-006, INV-001, INV-003, INV-004, INV-005, RT-001, RT-003 |
| S4 | R1 | Day planner, map selection and saved places | ITN-001, ITN-002, ITN-003, ITN-004, ITN-006, MAP-001, MAP-002, MAP-005, PLC-001 |
| S5 | R2 | SQLite, durable writes and sync status | OFF-001, OFF-002, OFF-007 |
| S6 | R2 | Replay, conflicts, recovery and revocation | OFF-003, OFF-004, OFF-005, OFF-006, OFF-008, OFF-009 |
| S7 | R2 | Base-currency expenses and balances | EXP-001, EXP-002, EXP-004, EXP-005 |
| S8 | R2 | Settlement lifecycle and MVP verification | SET-001, SET-002, SET-003 |
| S8.5 | R2 | Alpine White redesign | Cross-cutting work across existing stories |
| S8.6 | R2 | MVP completion and hardening | Revisit existing stories, no new IDs |
| S9 | R3 | Google linking, privacy and audit | AUTH-003, AUTH-005, USR-004, AUD-001 |
| S10 | R3 | Notes, lists, routing, notifications and FX | NOT-001, CHK-001, MAP-003, NTF-001, EXP-003 |
| S11 | R3 | AI consent, budgets and context protection | AI-001, AI-011, AI-012 |
| S12 | R3 | Grounded assistant and approved edits | AI-003, AI-004, AI-005 |
| S13 | R3 | Itinerary generation and flagship evaluation | AI-002 |

These are sequencing targets. At planning, split oversized groups across additional iterations using measured capacity. Record any reassignment in the backlog and matrix before commitment. S3 starts with a role-protected invite and S4 starts with one editable day. Do not hold back a working increment to complete the entire group.

## S8.5 — Major UI/UX redesign

1. Audit S8 journeys and capture baseline desktop, narrow web and mobile views using isolated fixtures.
2. Build Alpine White tokens, local imagery, type hierarchy and reusable navigation, fields, feedback and actions.
3. Apply to account, profile, trips, members, invitations, planning, maps, expenses, settlements, sync, conflict decisions and recovery wherever implemented.
4. Compare renders, exercise empty, pending, offline, denied and recovery paths. Verify focus, reduced motion, contrast, large text, screen readers and layout across Chromium, Android and iOS.
5. Require unchanged permissions, money results, persistence and replay. Record test and build evidence, before/after captures and open defects before S9 review.

This is the sole product-wide design sprint. Future features include their own accessibility and interaction checks using this system. All S8 release checks remain in force.

## S0 — Foundations (detailed)

1. Create the pnpm workspace and a minimal API with health and readiness probes.
2. Run lint, type checks, one integration test and documentation verification in CI.
3. Timebox the TypeScript compatibility check to one day and record the selected versions.

Exit when a clean checkout builds, readiness reports a disconnected database and CI catches a deliberately failing test. Defer the Prisma migration rehearsal to S2 before trip persistence, Expo/MapLibre and SQLite compatibility to S4 before mobile work, money vectors to S7 and restore drills to S8. Add telemetry and redaction with identity in S1. Establish permissions, accessible tokens and the mutation contract before the first trip write in S2.

## S1 — Identity core (detailed)

**Tasks**

1. Auth module: register, login, refresh rotation with family reuse detection, logout/logout-all, sessions list, verify e-mail, reset (argon2id, EdDSA JWT).
2. Mail port + Mailpit adapter; throttling policies; problem+json error filter and catalogue.
3. User profile endpoints; web sign-in/up pages; mobile credential storage contract for S5.
4. Security tests: throttling, enumeration, token tampering, reuse detection; OpenAPI conformance for auth endpoints.

**Exit criteria**

- US-AUTH-001/002/006/007/008 and US-USR-001 meet acceptance criteria
- ASVS L2 authentication checklist rows reviewed and recorded
- No secrets in logs (TC-XC-008 subset green)

## S2–S13 outline

Details are written at the start of each sprint from the backlog; the table in §2 is the initial sequencing plan. Each sprint planning entry must include: selected stories, risks addressed (Risk_Register ids), test additions, doc updates and the demo script.

## 3. Planning template (copy into the Agile Logbook at sprint start)

```text
Sprint <n> — <goal>   Dates: <start>–<end>   Capacity assumption: <hours>
Selected stories: <ids, sizes>
Risks addressed: <R-ids>
Tests to add: <TC ids>
Docs to update: <files>
Demo: <script>
Stretch (if ahead): <ids>
```

## 4. Release trains

| Train | Cut | Gate |
|---|---|---|
| Preview (web) | every merge to main | CI green |
| Staging (API + web + mobile internal build) | end of each sprint | Sprint exit criteria |
| Production | after R3 exit criteria | Release exit criteria + manual approval |

## 2026-12-29 · Sprint 10 local implementation plan

Following 2c29ef8, retain S9 native provider and release gaps. S10 stays local with disposable PostgreSQL, synthetic identities and Alpine White controls. No S11 work.

- NOT-001 and CHK-001 share authorized writes, versioned snapshots and offline replay. Render Markdown without executable HTML, pin notes, flag overlapping body changes, and converge concurrent checked values. Test assignment, progress, deletion and access loss.
- MAP-003 connects ordered located stops with mode-specific totals and an accessible equivalent. Label local geometric estimates and keep external routing disabled.
- NTF-001 persists recipient-scoped events, signals unread changes and supports individual and bulk read actions. Check privacy and trip mute behavior.
- EXP-003 takes explicit manual rates when suggestions are unavailable. Verify JPY 12000 at 0.00670000 gives USD 8040 minor units, half-even conversion, exact base shares, stale currency rejection and offline parity.
- Recheck migration, contracts, regression suites, browser and native builds. Record partial results separately from verified scenarios.

## 2026-12-29 · Sprint 11 implementation plan

After the f48f815 audit and checklist repair, implement AI-001 consent and disclosure on both clients, AI-011 atomic daily limits, global disable and bounded fake failover, then AI-012 strict read-only validation, minimised context and content-free audit. Exercise an authenticated local diagnostic with synthetic fixtures, including concurrent quota use, hostile content and provider failure. Run the full offline regression suite against disposable databases. No assistant, proposals or generation this sprint. Keep earlier pilot and provider gates open.

## 2026-12-29 · Sprint 12 local plan

Build AI-003 scoped itinerary questions, citations, private history and SSE. Build AI-004 deterministic local edit parsing and strict proposal diffs. Build AI-005 selected approval through MutationService with fresh permission and version checks, 24-hour expiry, rejection and safe retries. Align conversation creation with UC-20 and the permission matrix so viewers can ask questions. Keep edits editor-only. Verify API, web and mobile, hostile input, role changes, concurrency, retention, offline absence and existing regressions on disposable local fixtures. Keep AI off by default. Carry forward unresolved release gates. Generation remains S13.
