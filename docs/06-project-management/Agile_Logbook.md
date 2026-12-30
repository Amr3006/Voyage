# Agile Logbook

## Current status

| Area | Latest record |
|---|---|
| Sprint 14 | Local portfolio walkthrough complete. [Demo and case study](../portfolio/README.md) |
| Scope | [64 R1–R3 stories](../07-quality-assurance/Portfolio_Review.md) reviewed locally. 41 verified and 23 limited. |
| Release | Pilot and production approval remain open. Gemini has mock transport coverage only. |
| Follow-ups | [Open audit work](Product_Backlog.md#open-audit-follow-ups) · [Risk register](Risk_Register.md) · [QA evidence](../07-quality-assurance/QA_Audit_Log.md) |
| Velocity | No measured velocity recorded. |

## Sprint history

Entries run from planning to review. Each records what was known at the time. Use the current status above for decisions that supersede earlier plans.

- [Phase 1](#phase-1) · Documentation and scope
- [Sprints 0 to 4](#sprints-0-to-4) · Foundation, identity, collaboration and planning
- [Sprints 5 to 8](#sprints-5-to-8) · Offline sync, expenses and settlements
- [Sprints 8.5 and 8.6](#sprints-85-and-86) · Alpine White and MVP closure
- [Sprints 9 and 10](#sprints-9-and-10) · Account privacy, planning tools and FX
- [Sprints 11 to 13](#sprints-11-to-13) · AI consent, assistant and itinerary generation
- [Sprint 14](#sprint-14) · Portfolio hardening and presentation

## Phase 1

### 19–20 Dec 2026 — Phase 1 (documentation)

**Done**
- Analysed the 27 supplied design references (12 mobile, 15 web) and packaged them unchanged under `design reference/` (SHA-256 verified identical to the upload).
- Authored the requirements set (112 functional requirements, 43 non-functional, 26 use cases, 42 business rules, edge cases), the architecture set (system, stack, clean architecture, ERD, schema, UML, activity, sequence, state, deployment diagrams, 10 ADRs), the API set (128 operations in `openapi.yaml`, 14 contracts, standards, WebSocket contract), engineering set (sync, conflict, concurrency, money, auth, threat model, AI ×3, errors, privacy), design set, project-management set, QA set and delivery set.
- Executed the PostgreSQL schema on PostgreSQL 16.16 + pgvector and ran 22 invariant tests.
- Property-checked the money and settlement algorithms with a throwaway script and exported golden vectors.
- Computed WCAG contrast for the palette and all derived tokens.
- Validated `openapi.yaml` (OpenAPI 3.1) and rendered all Mermaid diagrams with `mmdc`.

**Surprises and defects found during Phase 1 (all fixed in the documents)**
- The first DDL test run exposed a defect in my shared ledger trigger function (it referenced a column absent on one of the two tables). Fixed; all 22 tests re-run.
- The supplied light-mode muted text (`#68746D` on Ivory) is 4.44:1 and Clay text is ≈ 3:1 — both below AA; corrective tokens were defined.
- npm registry check: `prisma`'s `latest` tag is a release candidate; `nestjs-zod` peers exclude NestJS 12; TypeScript `latest` is 7.1.2 → ADR-001 deviations.
- A faulty string replacement of mine truncated one row of the delete-vs-edit table in Conflict_Resolution.md; found during a user review of the interim zip and repaired.
- Purged-trip handling for devices offline 31–89 days was under-specified; rule added (BR-TRP-04, BR-SYNC-06, FR-OFF-009 test, E-S13).

**Not done / carried over**: everything in Sprint 0 onward; no application code exists.
**Decisions**: see ADR-001…010 (status: proposed pending owner approval).
**Next**: owner reviews the blueprint, answers open questions in HANDOFF.md, then Sprint 0.

### 22 Dec 2026 · Phase 1 verification amendment

The earlier entry reports rendering with `mmdc`. No render manifest survives to establish its scope. The current set contains 72 Mermaid blocks, all syntax-checked. Browser startup failed during the rendering recheck. See the [audit log](../07-quality-assurance/QA_Audit_Log.md) for evidence and limitations. No implementation sprint has started.

### 22 Dec 2026 · Scope revision before S0

Reduced the MVP from 87 to 48 stories. R3 adds 16 flagship stories. All 48 remaining stories stay in the unscheduled post-MVP backlog, including the three previously marked future. The original 19-sprint estimate is superseded. No delivery velocity or completed sprint is implied. Review capacity after S1 and choose later work only after validation.

### 22 Dec 2026 · Phase 1 stabilization

Reconciled the 48-story MVP across the rollout plan and diagram 72. Preserved the original database evidence and captured the PostgreSQL 18.7 run. Corrected three JSON examples, clarified payee confirmation and mobile navigation, and aligned deployment ordering. The QA audit records the checks. No sprint has started.

## Sprints 0 to 4

### 23 Dec 2026 · S0 foundation and compatibility check

- Added the workspace, API probes and GitHub Actions workflow. Storage becomes a required check when configured.
- Selected Node 24.24.0, pnpm 12.30.1, Turbo 2.11.17, NestJS 12.7.3 and TypeScript 6.0.3. TypeScript 7.1.2 passed an isolated no-emit check. Keep 6.0.3 until the wider toolchain is verified.
- A clean Git export passed frozen installation, lint, boundary checks, type checks, build and three HTTP tests with temporary PostgreSQL 18. A deliberate test failure propagated through Turbo in that copy.
- Fixed the documentation checker to exclude dependencies and support checkouts without the private handoff. The tracked OpenAPI and examples passed locally.
- Pending hosted CI evidence on PostgreSQL 16 and a deployment smoke test. No velocity recorded.

### 23 Dec 2026 · S1 email identity and profiles

- Started S1 at the owner's request. Implemented the six scheduled stories at the identity boundary, including a Next.js account flow, SMTP delivery, database-backed sessions and an S5 mobile storage contract.
- Used the identity subset of the reference DDL with a mail retry queue and rate-limit buckets. Reconcile with incremental migrations in S2. No paid services introduced.
- Local API and browser evidence and ASVS gaps are recorded in the QA audit log. Shared-trip propagation needs trip membership and sync. Native storage remains scheduled for S5.
- Hosted CI and deployment checks are outstanding. Keep S0 hosted evidence open. Re-estimate after acceptance with actual effort data. No measured velocity yet.

### 23 Dec 2026 · S0/S1 regression audit

Fixed refresh scheduling after profile edits, temporary database failure responses and flagged test dependencies. Added timing diagnostics, an API coverage gate and browser checks for focus, accessibility and renewal. PostgreSQL 16.16 and 18.7 passed locally, including a live restart on 18.7. See the QA audit log for scope and outstanding checks. S2 has not started.

### 23 Dec 2026 · Hosted checks

The review branch passed GitHub Actions on cea90c0. Registration and reset now require 12 characters. A staging smoke script and setup steps are available. Hosted staging is still pending. No merge or release was performed.

### 23 Dec 2026 · S2 planning

Scope is TRP-001 (M), TRP-002 (M), TRP-003 (M), TRP-004 (M), MEM-001 (L), MEM-002 (S) and A11Y-001. Capacity remains unmeasured. Address R-06 and R-14 with a local stack and R-10 with shared access checks. The owner selected local-only operation, including PostgreSQL and email. No staging required. Render verification is deferred because even the free account requires an authorization the owner cannot fund. No payment or new hosted service is authorized.

Test trip creation, replay, bucket search, stale writes, date changes, roles, soft deletion and keyboard navigation. Update setup, migration, API and QA documentation. Demo by registering locally, creating and editing a trip, inspecting its members, then archiving and restoring it.

### 24 Dec 2026 · S3 local collaboration

Added owner-only email invitations, verified acceptance, decline and revocation. Owners can change roles, remove people and transfer ownership. Leaving and removal retain membership history. S7 will exercise attribution against real balances. The web client refreshes an open trip on authorized Socket.IO hints and after reconnect. Membership and profile updates use the existing trip sequence. Presence stays deferred.

The demo uses two browser profiles and local SMTP. TE-10 provides generated identities and a trip shared with Playwright. Native Maestro execution awaits a mobile app. Local PostgreSQL 18 rehearsal verified Prisma migration order. No deployment, hosted credentials or external email delivery were needed.

### 24 Dec 2026 · S4 day planning and local geography

Rechecked S3 first on a new local database. All 10 API tests and three browser tests passed. Implemented ITN-001/002/003/004/006, MAP-001/002/005 and PLC-001 on the web and API. The itinerary shares membership checks, optimistic versions and change hints with the trip workspace. Date changes move affected items to Ideas. Selection, ordering and saved place creation have keyboard paths.

ADR-009 keeps providers replaceable. For local use the selected sources are Natural Earth and GeoNames. No provider accounts or service keys are required. The mobile spike identified the Expo-matched package versions and exported Android and iOS bundles. Before S5 storage work, check a native development build on an available device. Street-level map data, external geocoding and routing are outside this local implementation.

## Sprints 5 to 8

### 25 Dec 2026 · Sprint 5 local implementation

30ba67f adds the native workspace, migration and atomic writes. 9ac3689 connects authentication, REST discovery, trip and planner views, offline map, per-item markers and the status sheet. The public configuration handler closes the bootstrap gap for mobile. Both platforms use the Expo compatibility set established in S4.

Sprint 5 reads cached data without a network round trip. REST can discover new trips but cannot establish an authoritative sync cursor. Existing snapshots stay intact. Sprint 6 must replace this bridge with push, pull, conflict handling, missed-change recovery and revocation. Review device evidence separately before accepting the three stories. No hosted verification or release.

42d3d0e pins the two Expo-native peers required by the Android compiler and adds the Maestro force-stop flow. Android emulator evidence now covers offline reading, durable writes and sync status. The checklist retains iOS, screen readers and hardware performance checks.

### 26 Dec 2026 · Sprint 6 local implementation

OFF-003/004/005/006/008/009 address partition and replay risk R-02. Baseline at 7a9734e passed 13 API, 11 mobile and 3 web unit checks. d9665dd added migration 005 and the shared field policy, replay and reads. 7ba7b0a connected the mobile queue, conflict decisions, recovery and end-to-end SQLite/HTTP checks. See QA_Audit_Log for remaining checks and Setup_Guide for the offline demo. Sprint 8 and the period after Sprint 13 each have a dedicated UI/UX refinement milestone in Sprint_Planning. Keep ledger integration in S7 and leave release acceptance open.

2026-12-27 · 8ffa3ae isolated malformed commands and protected concurrent title changes during notes editing. Added acknowledgement crash and retention checks. The Android reconnect and removal runs are recorded separately from final host tests. Sprint 7 can begin locally with financial conflict and dependency tests carried forward.

### 27 Dec 2026 · Sprint 6 audit and Sprint 7 ledger

Rechecked the sync baseline and corrected oversized HTTP errors and replay key normalization in a65ce4a. EXP-001, EXP-002, EXP-004 and EXP-005 now have local implementations in 237eeae, 54339b2 and e600890. Mobile gates expense replay on confirmed trip membership. Both clients share input conversion, allocation and edit diffs. The API reads balances in one aggregate statement under the trip lock. Settlement effects remain zero pending S8. The RTM stays in progress pending device, installation and broader acceptance evidence. Retain the dedicated S8 and post-S13 refinement milestones.

### 27 Dec 2026 · Sprint 8 local settlements and MVP review

SET-001/002/003 use the shared suggestion algorithm, settlement permissions, locked mutation path and SQLite replay. Confirmed payments update balances and summaries. No payment provider is involved. The dedicated UI pass improved signed balances, comparison tables, pending decisions, keyboard focus, reduced motion, payment sheets and mobile accessibility semantics. Review caught an account footer style overlapping payment fields. Scope and regression evidence are in QA_Audit_Log. Physical-device and full MVP acceptance remain open. Keep the next dedicated refinement pass after S13.

## Sprints 8.5 and 8.6

### 27 Dec 2026 · S8.5 scope decision

Owner consolidated remaining S8 and post-S13 design work into one Alpine White sprint before S9. This supersedes both dates in earlier log entries. Preserve S8 evidence and open pilot checks. Future features, including AI journeys, retain feature-specific usability and accessibility acceptance.

### 28 Dec 2026 · S8.5 local review

Implemented the Alpine White light theme and bundled journal covers in 772f6e2, native workflows in 2e9dfcf, keyboard map links and progressive expense history in 565b172 and safe-area conflict handling in ca5b33f. No schema, permission, financial or sync contract changes. Reuse the current S8.5 sections in docs/05-design for subsequent features. QA_Audit_Log records regression counts, screenshot locations, failed attempts, corrections and remaining device review. Leave S8.5 in review. S9 has not begun.

### 28 Dec 2026 · S8.5 regression audit

a3507f3 fixes profile overlap, filter contrast, focus after search reset and self-join feedback. See QA_Audit_Log for seven Chromium journeys, the cross-engine reflow check, and remaining native acceptance. S8.5 remains in review. S9 is untouched.

### 28 Dec 2026 · S8.5 profile follow-up

The signed-in web profile now uses the trip workspace header, a ridge panorama, traveller identity and grouped personal and regional settings. Login and registration keep their existing authentication layout. Updated the design specifications and replaced obsolete profile map checks with layout, accessibility and persistence checks. See QA_Audit_Log. S9 remains untouched.

### 28 Dec 2026 · MVP closure review

Reviewed S0–8.5 with no scope change. S2 retrospective evidence combines 23d5051 with this run of lifecycle, role, archive and date undo tests. The original review and unverified checks remain historical. Fixed pre-build image types (b49c9ed), delayed role eviction (b67c05c) and cursor normalization (4f81152). Added scheduled date undo coverage (2f27a5b). [Closure audit](../07-quality-assurance/MVP_Closure.md) records 30 local passes, 16 partial stories and two gaps. Keep R2 acceptance and S9 on hold.

### 29 Dec 2026 · Sprint 8.6 — MVP completion and hardening

46d712b scheduled S8.6. fabb985 added session management, 557cb24 implemented the payee exception and 390328d delivered native reordering, mobile payment decisions and recovery checks. The R2 pilot remains on hold. Review [local evidence](../07-quality-assurance/QA_Audit_Log.md) and outstanding device and operational checks before S9.

## Sprints 9 and 10

### 29 Dec 2026 · Sprint 9 in progress

The owner authorized S9 after repair and re-audit. Mobile enqueue and snapshot replay now rekey legacy and tied positions in the same transaction. All 32 host tests, mobile type checking and lint passed. Prior R2 release gates remain open.

AUTH-003 and AUTH-005 use Google subject IDs, a nonce and browser PKCE. Matching an existing email prompts explicit linking. USR-004 uses the existing pending-deletion columns and hourly cleanup. AUD-001 extends the existing ledger audit table. No additional migration is needed. Live Google, native provider UI and device checks remain open.

### 29 Dec 2026 · Sprint 10

S9 review 2c29ef8 retains native provider and external release gaps. S10 in progress under the five existing stories. See Sprint_Planning and QA_Audit_Log.

### 29 Dec 2026 · Sprint 10 local review

S9 audit repairs landed in 2c29ef8 and 416481b. S10 planning (38a14fd) preceded FX (933be9b), planning tools, routes and inbox (bb728b2), then regression fixes (416481b). NOT-001, CHK-001, NTF-001 and EXP-003 passed local scenarios. MAP-003 displays direct estimates. Street routing and native Google sign-in remain open. This review preceded Sprint 11. Earlier planning entries below record prior decisions. See the [QA log](../07-quality-assurance/QA_Audit_Log.md) for evidence and outstanding checks.

## Sprints 11 to 13

### 29 Dec 2026 · Sprint 11 implementation plan

After the f48f815 audit and checklist repair, implement AI-001 consent and disclosure on both clients, AI-011 atomic daily limits, global disable and bounded fake failover, then AI-012 strict read-only validation, minimised context and content-free audit. Exercise an authenticated local diagnostic with synthetic fixtures, including concurrent quota use, hostile content and provider failure. Run the full offline regression suite against disposable databases. No assistant, proposals or generation this sprint. Keep earlier pilot and provider gates open.

### 29 Dec 2026 · Sprint 11 local review

AI-001, AI-011 and AI-012 passed the local fixture scenarios. Planning 1762b92 preceded the API and database work in 891da68 and client work in 19a7248. AI remains off by default. S10 repairs d0f3691 and 0948e0f cover tied checklist positions and notes routing. Native picker integration 03766da still needs a platform implementation and registration. Direct route estimates and manually confirmed exchange rates remain the supported paths. See the [QA log](../07-quality-assurance/QA_Audit_Log.md) for evidence and open release gates. This review preceded S12.

### 29 Dec 2026 · Sprint 12 local plan

Build AI-003 scoped itinerary questions, citations, private history and SSE. Build AI-004 deterministic local edit parsing and strict proposal diffs. Build AI-005 selected approval through MutationService with fresh permission and version checks, 24-hour expiry, rejection and safe retries. Align conversation creation with UC-20 and the permission matrix so viewers can ask questions. Keep edits editor-only. Verify API, web and mobile, hostile input, role changes, concurrency, retention, offline absence and existing regressions on disposable local fixtures. Keep AI off by default. Carry forward unresolved release gates. Generation remains S13.

### 30 Dec 2026 · Sprint 12 local review

AI-003, AI-004 and AI-005 passed their principal scenarios with local fixtures. Planning e0f6f1d preceded the API and database in ae4ddd0, web and mobile in 4a1289d and audit fixes in 9c0232e. Viewers can ask questions. Only active editors and owners can propose or approve changes on writable trips. See the [QA log](../07-quality-assurance/QA_Audit_Log.md) for the test scope. S13 is ready for planning and has not started. Pilot and public release gates remain open.

### 30 Dec 2026 · Sprint 13 plan

Following the S12 audit c35033b, deliver AI-002 (UC-19) on disposable local fixtures. First extend the contract and PostgreSQL for private, retryable generation. Validate prompt, selected days, pace, mode and saved places. Use bounded local adapters, recheck access and grounding, notify only the requester and route selected creates through existing approval. Then add shared recovery and Alpine White web and mobile controls. No offline AI queue or financial writes.

Acceptance requires TC-AI-002.1–3, including malformed output and repair, role changes, stale references, quota, non-mutation before review, 30 generation cases and the R3 safety, assistant and edit suites. Audit and rerun regressions. Keep live and human gates open. No hardening or R4+ work.

### 30 Dec 2026 · Sprint 13 local review

AI-002 passed its principal local fixture scenario. S12 audit c35033b preceded plan 458c1d7, API and migration 57a9c6c, clients 56d51b0, queue and privacy fixes 6eefdf3, focus correction b23bc0e, evaluation bec4368 and consent clarification cf9f4bf. See the [QA log](../07-quality-assurance/QA_Audit_Log.md) and [fixture baseline](../../evals/results/s13.md). The earlier plans and reviews below are historical. R3 release gates remain open.

**Proposed final hardening sprint, unstarted.** Reconcile outstanding acceptance evidence across S0–13. Prioritise authorization, privacy and retention, offline recovery and money convergence, then accessible device journeys, reliability under load and restore drills. Exit with a reviewed story matrix, repeatable evidence and explicit release decisions. Keep R4+ separate.

## Sprint 14

### 30 Dec 2026 · Sprint 14 prepared · Portfolio hardening

The owner prioritised CV and portfolio value and requested a free-only publication option. Prepared the [Sprint 14 plan](Portfolio_Hardening.md) and [64-story register](../07-quality-assurance/Portfolio_Review.md) from 721ceeb. Retained production requirements and previous findings. No implementation, device testing, provider setup or publication performed in this planning step.

### 30 Dec 2026 · Provider preference

The owner selected Gemini for optional free-tier testing. Codex will prepare the ignored API environment file when needed and the owner will enter the key locally. Only sanitized synthetic fixtures may leave the machine for this test. Implementation and live testing remain pending.

### 30 Dec 2026 · Sprint 14 local portfolio review

The [walkthrough](../portfolio/README.md), [case study](../portfolio/Case_Study.md) and [evidence register](../07-quality-assurance/Portfolio_Review.md) cover 41 verified and 23 limited local demonstrations. See the [QA log](../07-quality-assurance/QA_Audit_Log.md) for scope, failures and repairs. Production and pilot approvals remain open. The Gemini adapter has synthetic transport coverage only. No live result, publication, deployment or R4+ scheduling.

Started from 57a1fcd. Audited the original criteria, corrected scheduling and shutdown races, isolated browser quotas and reproduced offline Android recovery. Kept Alpine White and SQLite v6. Captured the captioned demo and documented its limitations. The earlier entries record the decisions at the time.

### 31 Dec 2026 · Portfolio presentation and backlog

The [README](../../README.md) now combines desktop, Android and physical iPhone 16 captures (708492d). The iPhone fixture used in-memory data and simulated offline mode. Device recovery and accessibility remain open. The [backlog](Product_Backlog.md#open-audit-follow-ups) groups outstanding audit work separately from completed reviews (e466822).

## Recording an entry

Append a dated entry to the relevant sprint. Record completed work, decisions, defects, carry-over and next steps where applicable. Link supporting evidence. Update the status table without rewriting earlier decisions. Report velocity or burndown only when measured.
