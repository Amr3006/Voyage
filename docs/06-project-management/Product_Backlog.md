# Product Backlog

## 2026-12-30 · Sprint 14 local review · Portfolio hardening

Use the [Sprint 14 plan](Portfolio_Hardening.md) for task criteria and the [64-story register](../07-quality-assurance/Portfolio_Review.md) for evidence. Checked tasks cover the local scope in the [dated QA log](../07-quality-assurance/QA_Audit_Log.md). Keep the original follow-ups below open until their own criteria pass.

- [x] A1–A2 · Reproduce setup and classify the existing 64 R1–R3 stories, including partial MVP evidence.
- [x] B1 · Verify authorization, private history, retention and access revocation across all local channels.
- [x] B2 · Test offline recovery, sync convergence, ledger accuracy and restore integrity.
- [x] B3 · Repeat the deterministic AI safety and quality gates.
- [x] C1–C2 · Verify accessible critical journeys, local reliability and performance. Identify device evidence gaps.
- [x] E1–E2 · Create the local demonstration, recording, case study, diagrams, CV evidence and interview notes.
- [x] G1 · Rerun regressions and record the portfolio verdict and residual risks.
- [x] D · Implemented one-shot Gemini evaluation and tested with mocked transport. Deterministic providers remain available without a key.
- [ ] D · Live test only after local readiness confirmation and a current free-tier and billing check. See [setup](../08-delivery/Setup_Guide.md).

### Findings · 30 December · [QA evidence](../07-quality-assurance/QA_Audit_Log.md)

- [x] High · AI-002 / ITN-004 · Append to a day with an 08:45–10:00 PostgreSQL time range. A conflicting 09:00 draft now starts at noon. b01a30e
- [x] Medium · AUTH-001 / INV-001 · Delay SMTP completion during shutdown. The worker drains before pool closure. 952b454
- [x] Medium · OPS-001 / AUTH-002 · Run the additional journey in a shared browser IP window. Separate test databases avoid quota interference without weakening throttling. d590638
- [x] Medium · AI-011 · Simulate HTTP 429 inside the circuit. Preserve a safe error classification and discard raw provider details. d45e1b6
- [x] Medium · A11Y-001 · Doubled-text keyboard test assumed identical button tab stops. Verified form-field navigation and Enter activation separately on all three engines. 4d92578
- [ ] Local review limits · Keep the [23 limited rows](../07-quality-assurance/Portfolio_Review.md) linked to the original follow-ups below. Repeat the emulator journey with a standalone build and verify real device storage and accessibility.

**Optional and unscheduled.** Local model experiments are deferred. F covers an interactive showcase. Neither requires a purchase. Keep paid infrastructure, real provider registration, production operations and distribution outside this milestone.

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

## Open follow-ups after Sprint 13

### Sprint 13 follow-ups

- [ ] AI-002 · The local template uses limited English themes, one-hour slots, six stops, one to three total stops per day and rough budget categories. Evaluate longer and more varied trips, repeated places, transit, timezone changes, accessibility needs, prices and opening hours. No live verification or personalization is implied. Decide whether to retire the replace_ideas compatibility value, which currently preserves Ideas.
- [ ] AI-002/003/004 · Obtain three independent usefulness ratings per prompt and held-out semantic, citation and ambiguity evaluation. Expand scenario diversity beyond the synthetic calendar and supported edit grammar. Complete the human red-team and authorised provider gates already tracked below.
- [ ] AI-002/005/011/012 · Stress sustained concurrent work across processes, account and permission changes, stop-switch races, crash recovery, muted and missed notifications, terminal failure recovery by polling, quota rollover, queue latency and retention of hashes and restored data. The local worker polls one job at a time. Retry keys held in client memory do not survive app death. Check private history before resubmission.
- [ ] AI-002/A11Y-001/OFF-009 · Verify on signed physical devices with assistive technology, large text, long place lists, stale tabs, expired sessions, interruptions and native reconnect. Exercise the manual mobile alternative offline, approval racing queued work and the Maestro offline flow. Maestro was unavailable locally. Confirm draft review announcements, focus and navigation with representative users.
- [ ] OPS-001 · Repeat the numbered migration workflow on hosted CI and target PostgreSQL, with pinned Node and Playwright revisions, only when authorised. Recheck browser timing, mail queue warnings, authenticated SMTP and backup expiry. Preserve earlier operations and pilot checks.

### Earlier follow-ups

These tasks retain their parent stories and release gates. Sprint 14 covers only the local checks identified above. Remaining release work is unscheduled. The S13 and R4+ stories remain in their existing sections. Close each checkbox with dated evidence in the [QA log](../07-quality-assurance/QA_Audit_Log.md) and update the [traceability matrix](../01-requirements/Requirements_Traceability_Matrix.md) where applicable. Use the [acceptance criteria](../07-quality-assurance/Acceptance_Criteria.md), [test cases](../07-quality-assurance/Test_Cases.md) and [MVP closure review](../07-quality-assurance/MVP_Closure.md) for verification.

### Sprint 12 follow-ups

- [ ] AI-003 · Verify streaming, cancellation, session renewal, private history deletion, focus and sentence announcements on physical Android and iOS with large text and screen readers. Verify that interrupted requests recover without duplicate charges.
- [ ] AI-003/012 · Test scheduled chat and proposal retention at the 90-day and 30-day boundaries, including restored backups, revoked membership, account deletion and stale open tabs. Review how users can erase history with AI disabled.
- [ ] AI-003/004 · Evaluate independent paraphrases, multilingual and multi-turn questions, ambiguous titles and dates, and citations against a held-out dataset. Measure first-token latency and accuracy separately from deterministic fixture replay.
- [ ] AI-004/005 · Review overlapping times, date changes, conflicting moves and large proposal diffs on reference devices. Extend supported edit vocabulary only with validated schemas, grounding, explicit review and denial tests.
- [ ] AI-005 · Stress simultaneous decisions, session loss, lost approval replies and offline mobile edits racing approval. Verify server versions, skipped rows, device convergence and audit records after reconnect.
- [ ] AI-011/012 · Verify provider error handling and redaction under load, including failures after stream start. Review real usage metering, tool anomaly alerts and provider terms before enabling external inference.

### R3 implementation and provider dependencies

- [ ] AUTH-003/005 · Implement the VoyageGoogle native credential module on Android and iOS. Verify picker cancellation, fresh nonces, explicit linking, account mismatch and unlink safeguards with synthetic identities.
- [ ] AUTH-003/005 · After Google registration and redirect configuration, verify native and web login, real signing-key rotation and invalid credentials on registered builds.
- [ ] MAP-003 · Implement a street-routing adapter for walking, cycling and driving. Verify ordered legs, totals, barriers, unreachable stops, timeouts and clearly labelled direct estimates offline.
- [ ] MAP-002/003 · Select licensed routing data or service. Review street and business search, detail, attribution, privacy and cost. Verify real route accuracy against known journeys.
- [ ] EXP-003 · Choose an approved rate source and implement ingestion with pair, date, precision and provenance checks. Verify stale or unavailable quotes preserve manual confirmation and never reprice historical expenses.
- [ ] USR-004/AUD-001 · Verify deletion deadlines, anonymization, cache erasure, audit retention and expiry of deleted data from encrypted backups and restored copies.
- [ ] NOT-001/CHK-001/NTF-001 · Verify native Markdown safety, pinning, assignments, tied ordering, simultaneous offline checks, read receipts, badge reconciliation and revoked-trip cleanup after process death.
- [ ] AI-001/011 · Verify consent withdrawal across devices, offline and outage messaging, runtime stop across API processes and quota rollover under load. Verify no provider calls while disabled.
- [ ] AI-011 · Before enabling paid or asynchronous capabilities, enforce actual provider usage accounting, output limits, concurrent job limits, cancellation and monthly budget alerts. Exercise timeout and failover without duplicate charges.
- [ ] AI-012 · Extend the [fixture evaluation](../04-engineering/AI_Evaluation_Strategy.md) to assistant retrieval and future tools as introduced. Verify scoped IDs, role changes, hostile text, disclosure prevention, audit redaction and no unapproved writes. Run human red-team review before public release.
- [ ] AI provider decision · Review data use, retention, training terms, cost and consent wording before any real provider trial. With separate authorization, measure live quality, latency and cost against the evaluation gates. Keep AI default-off.

### Remaining pilot acceptance and device checks

- [ ] AUTH-002 · Measure authentication timing and throttling across accounts behind a trusted proxy. Verify assurance requirements, session renewal, revocation and account recovery across supported browsers and devices.
- [ ] MEM-001/TRP-004 · Complete the role and state matrix across REST, sync, sockets and future AI tools. Cover archived, deleted and cross-trip targets, duplicate requests, stale roles and timed purge. Assert denied writes leave state unchanged. Review collaboration paths against ADR-010.
- [ ] MEM-003/OFF-009 · Resolve room eviction versus socket closure, repeat intermittent invitation revocation and missed-hint tests, inspect device storage after removal and confirm unaffected trips remain usable.
- [ ] MEM-006/SET-003 · Check distinct former-member labels and suffix collisions, historical balances, late role changes, viewer payee decisions and durable offline notification delivery.
- [ ] ITN-002/003 and trip flows · Verify native field parity, offline wizard and summary, one-owner replay, invitation deep links through verification, legacy and tied positions, drag and alternative controls on both platforms.
- [ ] MAP-001/002/005 · Measure 300-marker pan and zoom on reference devices, rapid-input search request counts, map selection, details sheet focus and accessible non-map navigation.
- [ ] OFF-001/007 · Record reference devices. Run standalone signed builds without Metro, inspect bundled fonts and icons, measure 500-item screens and verify every cached screen, sync state and account boundary after restart.
- [ ] OFF-005/006 · Expand the convergence simulator beyond title and notes. Interrupt push, pull and acknowledgement stages, exercise long reconnects, multi-page pulls, tombstone expiry, restore races, conflict decisions and expired conflict audit/export.
- [ ] OFF-008 · Test upgrade, real storage corruption, backup failure, interrupted recovery cleanup and queue preservation. Verify Keychain/Keystore failures, backup exclusion, account switching, logout and revocation on physical iOS and Android.
- [ ] EXP/SET · Repeat golden vectors across client engines and devices. Exercise offline trip and expense dependencies, split conflicts, rebase, process death, restore near capacity, former payers and large-ledger usability.
- [ ] A11Y-001 · Complete WCAG 2.2 AA review across core and new controls with keyboard, VoiceOver, TalkBack, 200% text and reduced motion. Extend token contrast coverage and inspect empty, loading, error, pending, conflict, offline and revoked states. Record Alpine White design review.

### Engineering and operational release gates

- [ ] TE-02/04/10 · Verify clean frozen builds, migration drift, coverage thresholds, contract and security checks, repeatable Maestro fixtures and an intentional hosted CI failure that blocks delivery.
- [ ] TE-05 · Verify request correlation, PII-safe logs and traces, key storage, provider failures, conflict telemetry and alert delivery across proxy, API, mail and monitoring boundaries.
- [ ] Performance and reliability · Run sustained mixed writes, large-ledger reads, replay and reconnect load on the reference container. Measure latency, convergence and realtime reliability. Resolve single-process relay scaling before multi-instance deployment.
- [ ] TE-11 · Schedule encrypted backups, rehearse isolated restores, measure recovery objectives and verify ownership, ledger invariants, sync cursors and retention after restore.
- [ ] OPS-001 · Before separately authorized deployment, rotate previously disclosed credentials, verify hosting and signing prerequisites, run readiness and deployment smoke checks and confirm transactional email delivery. Investigate mail queue warnings under controlled shutdown.
- [ ] Release review · Reconcile all 16 partial MVP stories and AC-G1–G7 against recorded evidence. Obtain explicit pilot and public release decisions separately.

External accounts, devices, hosted CI, live providers and deployment remain dependencies. This list grants no authorization to access them.

## 2026-12-29 · Sprint 10 local review

S9 audit repairs landed in 2c29ef8 and 416481b. S10 planning (38a14fd) preceded FX (933be9b), planning tools, routes and inbox (bb728b2), then regression fixes (416481b). NOT-001, CHK-001, NTF-001 and EXP-003 passed local scenarios. MAP-003 displays direct estimates. Street routing and native Google sign-in remain open. This review preceded Sprint 11. Earlier planning entries below record prior decisions. See the [QA log](../07-quality-assurance/QA_Audit_Log.md) for evidence and outstanding checks.

## Sprint 8.6 — MVP completion and hardening · 2026-12-29

Follow-up on AUTH-008 and ITN-003 plus MEM-001, MEM-006, SET-003 and OFF-008. The [current assessment](../07-quality-assurance/MVP_Closure.md) replaces the S8.5 status counts. No new IDs or reassignment of original story sprints.

> [MVP closure review · S0–8.6](../07-quality-assurance/MVP_Closure.md) — Local verification complete for selected flows. Pilot acceptance remains open.

S8.5 consolidates product-wide redesign between S8 and S9 under existing stories, including A11Y-001. Story assignments stay unchanged. The requirements matrix records current local evidence. See Sprint_Planning and QA_Audit_Log.

> 48 MVP stories (32 in R1 and 16 in R2), 16 flagship additions in R3 and 48 unscheduled improvements in R4+. All 112 stories retain their IDs and acceptance criteria. Sprint assignments are planning targets. Record changes in [Agile_Logbook.md](Agile_Logbook.md).

## Release overview

| Release | Sprints | Stories | Outcome |
|---|---|---|---|
| R1 | S0–S4 | 32 | Online collaboration |
| R2 | S5–S8.6 | 16 | Offline mobile and shared ledger, MVP pilot |
| R3 | S9–S13 | 16 | Flagship release |
| R4+ | — | 48 | Post-MVP improvements, unscheduled |

R1 delivers a collaborative web planner with email authentication, verified email invitations, role management, itinerary editing, map selection and saved places. R2 adds the offline mobile client, base-currency expenses, balances and settlements. R2 is a controlled pilot. Use test accounts until the privacy review and deletion workflow are ready for public use.

R3 adds Google sign-in and linking, account deletion, audit history, notes, checklists, in-app notifications, routes, FX and opt-in AI generation, chat and approved edits. R4+ retains all other improvements, including Apple login, budgets, bookings, documents, extraction, recommendations, semantic search, offline map regions and web caching.

Release labels indicate the earliest available capability. Shared endpoints and views expose only the fields and actions needed by active stories. Include basic expense and saved-place lists with their creation flows, and verification, reset and invitation emails with identity and invitation flows. Advanced filters, analytics, organisation and digests stay in R4+. All split methods in EXP-002 remain together to preserve the tested allocation rules. Enforce access control, data isolation, accessibility, privacy, idempotency and balance invariants from first use.

## S0 — Foundation and readiness (R1)

| Story | Title | Size | Priority | Requirement |
|---|---|---|---|---|
| US-OPS-001 | Health and readiness probes | S | MVP | FR-OPS-001 |

## S1 — Email identity, sessions and profile (R1)

| Story | Title | Size | Priority | Requirement |
|---|---|---|---|---|
| US-AUTH-001 | Email registration | M | MVP | FR-AUTH-001 |
| US-AUTH-002 | Email sign-in with throttling | M | MVP | FR-AUTH-002 |
| US-AUTH-006 | Email verification | S | MVP | FR-AUTH-006 |
| US-AUTH-007 | Password reset | M | MVP | FR-AUTH-007 |
| US-AUTH-008 | Sessions and token rotation | L | MVP | FR-AUTH-008 |
| US-USR-001 | Profile management | M | MVP | FR-USR-001 |

## S2 — Trip lifecycle and accessible shell (R1)

| Story | Title | Size | Priority | Requirement |
|---|---|---|---|---|
| US-TRP-001 | Create a trip | M | MVP | FR-TRP-001 |
| US-TRP-002 | Trip list and search | M | MVP | FR-TRP-002 |
| US-TRP-003 | Edit trip details | M | MVP | FR-TRP-003 |
| US-TRP-004 | Archive and delete trips | M | MVP | FR-TRP-004 |
| US-MEM-001 | Role-based access control | L | MVP | FR-MEM-001 |
| US-MEM-002 | View members | S | MVP | FR-MEM-002 |
| US-A11Y-001 | Accessibility conformance | L | MVP | FR-A11Y-001 |

## S3 — Email invitations, roles and live updates (R1)

| Story | Title | Size | Priority | Requirement |
|---|---|---|---|---|
| US-MEM-003 | Change role, remove, leave | M | MVP | FR-MEM-003 |
| US-MEM-004 | Transfer ownership | M | MVP | FR-MEM-004 |
| US-MEM-006 | History retention after removal | M | MVP | FR-MEM-006 |
| US-INV-001 | Email invitations | M | MVP | FR-INV-001 |
| US-INV-003 | Preview, accept, decline | M | MVP | FR-INV-003 |
| US-INV-004 | Manage invitations | S | MVP | FR-INV-004 |
| US-INV-005 | Email-bound invitations | M | MVP | FR-INV-005 |
| US-RT-001 | Realtime change propagation | L | MVP | FR-RT-001 |
| US-RT-003 | Realtime authorisation | M | MVP | FR-RT-003 |

## S4 — Day planner, map selection and saved places (R1)

| Story | Title | Size | Priority | Requirement |
|---|---|---|---|---|
| US-ITN-001 | Day-by-day itinerary | M | MVP | FR-ITN-001 |
| US-ITN-002 | Itinerary item CRUD | M | MVP | FR-ITN-002 |
| US-ITN-003 | Drag-and-drop reordering | L | MVP | FR-ITN-003 |
| US-ITN-004 | Times, durations and overlap warnings | M | MVP | FR-ITN-004 |
| US-ITN-006 | Undo and restore deletes | M | MVP | FR-ITN-006 |
| US-MAP-001 | Interactive map | L | MVP | FR-MAP-001 |
| US-MAP-002 | Place search | M | MVP | FR-MAP-002 |
| US-MAP-005 | Linked map and list selection | M | MVP | FR-MAP-005 |
| US-PLC-001 | Save places | M | MVP | FR-PLC-001 |

## S5 — SQLite, durable writes and sync status (R2)

| Story | Title | Size | Priority | Requirement |
|---|---|---|---|---|
| US-OFF-001 | Offline reading | L | MVP | FR-OFF-001 |
| US-OFF-002 | Offline writing and outbox | L | MVP | FR-OFF-002 |
| US-OFF-007 | Sync status visibility | M | MVP | FR-OFF-007 |

## S6 — Replay, conflicts, recovery and revocation (R2)

| Story | Title | Size | Priority | Requirement |
|---|---|---|---|---|
| US-OFF-003 | Automatic synchronisation | L | MVP | FR-OFF-003 |
| US-OFF-004 | Idempotent operations | M | MVP | FR-OFF-004 |
| US-OFF-005 | Conflict policies | XL | MVP | FR-OFF-005 |
| US-OFF-006 | Tombstones and delete-vs-edit | L | MVP | FR-OFF-006 |
| US-OFF-008 | Resync recovery | L | MVP | FR-OFF-008 |
| US-OFF-009 | Access revocation propagates | M | MVP | FR-OFF-009 |

## S7 — Base-currency expenses and balances (R2)

| Story | Title | Size | Priority | Requirement |
|---|---|---|---|---|
| US-EXP-001 | Record an expense | M | MVP | FR-EXP-001 |
| US-EXP-002 | Split methods | L | MVP | FR-EXP-002 |
| US-EXP-004 | Edit, delete, restore expenses | M | MVP | FR-EXP-004 |
| US-EXP-005 | Balances | M | MVP | FR-EXP-005 |

## S8 — Settlement lifecycle and MVP verification (R2)

| Story | Title | Size | Priority | Requirement |
|---|---|---|---|---|
| US-SET-001 | Settlement suggestions | L | MVP | FR-SET-001 |
| US-SET-002 | Record a settlement | M | MVP | FR-SET-002 |
| US-SET-003 | Confirm, reject, cancel | M | MVP | FR-SET-003 |

## S9 — Google linking, privacy and audit (R3)

In local review. Synthetic Google identity and redirect tests cover the web and API paths. Provider configuration and live device verification remain open. See the [QA log](../07-quality-assurance/QA_Audit_Log.md).

| Story | Title | Size | Priority | Requirement |
|---|---|---|---|---|
| US-AUTH-003 | Google sign-in | M | Flagship | FR-AUTH-003 |
| US-AUTH-005 | Account linking without takeover | M | Flagship | FR-AUTH-005 |
| US-USR-004 | Account deletion | L | Flagship | FR-USR-004 |
| US-AUD-001 | Audit trail | M | Flagship | FR-AUD-001 |

## S10 — Notes, lists, routing, notifications and FX (R3)

| Story | Title | Size | Priority | Requirement |
|---|---|---|---|---|
| US-NOT-001 | Trip notes | S | Flagship | FR-NOT-001 |
| US-CHK-001 | Checklists | M | Flagship | FR-CHK-001 |
| US-MAP-003 | Day route polyline | M | Flagship | FR-MAP-003 |
| US-NTF-001 | Notification centre | M | Flagship | FR-NTF-001 |
| US-EXP-003 | Multi-currency expenses | M | Flagship | FR-EXP-003 |

## S11 — AI consent, budgets and context protection (R3)

| Story | Title | Size | Priority | Requirement |
|---|---|---|---|---|
| US-AI-001 | AI opt-in and graceful absence | M | Flagship | FR-AI-001 |
| US-AI-011 | Quotas, fallback and kill switch | M | Flagship | FR-AI-011 |
| US-AI-012 | Prompt-injection and data protection | L | Flagship | FR-AI-012 |

## S12 — Grounded assistant and approved edits (R3)

| Story | Title | Size | Priority | Requirement |
|---|---|---|---|---|
| US-AI-003 | Trip-aware assistant | L | Flagship | FR-AI-003 |
| US-AI-004 | Natural-language editing | XL | Flagship | FR-AI-004 |
| US-AI-005 | Proposal approval and staleness | L | Flagship | FR-AI-005 |

## S13 — Itinerary generation and flagship evaluation (R3)

| Story | Title | Size | Priority | Requirement |
|---|---|---|---|---|
| US-AI-002 | AI itinerary generation | L | Flagship | FR-AI-002 |

## Post-MVP backlog — later improvements (R4+)

Review after R3 using pilot feedback, effort and dependencies. Deliver private file handling before receipt or booking extraction, device registration before push, and consent before personalisation. No delivery date is implied.

| Story | Title | Size | Priority | Requirement |
|---|---|---|---|---|
| US-I18N-001 | Internationalisation foundations | M | Improvement | FR-I18N-001 |
| US-AUTH-009 | Change password | S | Improvement | FR-AUTH-009 |
| US-USR-002 | Travel and app preferences | M | Improvement | FR-USR-002 |
| US-INV-002 | Shareable invite links | M | Improvement | FR-INV-002 |
| US-TRP-006 | Trip overview | M | Improvement | FR-TRP-006 |
| US-ITN-005 | Link items to places and bookings | M | Improvement | FR-ITN-005 |
| US-CHK-002 | Reorder and progress | S | Improvement | FR-CHK-002 |
| US-SRC-001 | Keyword search | M | Improvement | FR-SRC-001 |
| US-PLC-002 | Organise places | M | Improvement | FR-PLC-002 |
| US-PLC-003 | De-duplicate places | S | Improvement | FR-PLC-003 |
| US-RT-002 | Presence | M | Improvement | FR-RT-002 |
| US-LND-001 | Public landing page | L | Improvement | FR-LND-001 |
| US-EXP-006 | Expense list and analytics | M | Improvement | FR-EXP-006 |
| US-EXP-008 | Receipt attachment | M | Improvement | FR-EXP-008 |
| US-BUD-001 | Trip budget | M | Improvement | FR-BUD-001 |
| US-BUD-002 | Spend versus budget | M | Improvement | FR-BUD-002 |
| US-BKG-001 | Bookings | M | Improvement | FR-BKG-001 |
| US-BKG-002 | Bookings on timeline and map | M | Improvement | FR-BKG-002 |
| US-BKG-003 | Confirmation codes at hand | S | Improvement | FR-BKG-003 |
| US-DOC-001 | Document upload | L | Improvement | FR-DOC-001 |
| US-DOC-002 | Document access control | M | Improvement | FR-DOC-002 |
| US-DOC-003 | Documents offline | M | Improvement | FR-DOC-003 |
| US-ITN-009 | Travel time between items | M | Improvement | FR-ITN-009 |
| US-MEM-005 | Placeholder participants | M | Improvement | FR-MEM-005 |
| US-NTF-002 | Push notifications | M | Improvement | FR-NTF-002 |
| US-NTF-003 | Email notifications | M | Improvement | FR-NTF-003 |
| US-USR-003 | Notification preferences | S | Improvement | FR-USR-003 |
| US-USR-005 | Personal data export | M | Improvement | FR-USR-005 |
| US-USR-006 | Device registration | S | Improvement | FR-USR-006 |
| US-AUTH-004 | Apple sign-in | M | Improvement | FR-AUTH-004 |
| US-AI-006 | Receipt extraction | L | Improvement | FR-AI-006 |
| US-AI-007 | Booking extraction | M | Improvement | FR-AI-007 |
| US-ITN-007 | Deterministic day-route optimisation | L | Improvement | FR-ITN-007 |
| US-AI-008 | Explained optimisation | S | Improvement | FR-AI-008 |
| US-AI-009 | Personalised recommendations | L | Improvement | FR-AI-009 |
| US-AI-010 | Semantic search | L | Improvement | FR-AI-010 |
| US-ITN-008 | Calendar export | M | Improvement | FR-ITN-008 |
| US-EXP-007 | CSV export | S | Improvement | FR-EXP-007 |
| US-TRP-005 | Duplicate trip as template | M | Improvement | FR-TRP-005 |
| US-TRP-007 | Custom cover photo | S | Improvement | FR-TRP-007 |
| US-MAP-004 | Offline map regions | L | Improvement | FR-MAP-004 |
| US-OFF-010 | Web read cache | M | Improvement | FR-OFF-010 |
| US-RT-004 | Editing indicators | S | Improvement | FR-RT-004 |
| US-NTF-004 | Trip reminders | M | Improvement | FR-NTF-004 |
| US-SET-004 | Settlement reminders | S | Improvement | FR-SET-004 |
| US-AUTH-010 | TOTP multi-factor authentication | M | Improvement | FR-AUTH-010 |
| US-AI-013 | AI packing suggestions | M | Improvement | FR-AI-013 |
| US-I18N-002 | Arabic and additional languages | M | Improvement | FR-I18N-002 |

## Technical enablers (not user stories)

| ID | Enabler | Needed by |
|---|---|---|
| TE-01 | Turborepo/pnpm monorepo, shared tsconfig/eslint, dependency-cruiser rules | S0 |
| TE-02 | CI pipeline (lint, typecheck, unit, integration with Testcontainers, OpenAPI diff, gitleaks, OSV) | S0 basic checks, expand with each feature |
| TE-03 | Design tokens package (colour, type, spacing, motion) with contrast unit tests | S2 |
| TE-04 | Prisma baseline migration + hand-written SQL migrations for CHECKs/partial indexes/triggers; drift check in CI | S2 |
| TE-05 | OpenTelemetry bootstrap, pino logging with redaction, request-id propagation | S1 |
| TE-06 | `@voyage/money` package with golden vectors and property tests | S7 |
| TE-07 | `@voyage/sync-protocol` package (operation types, merge function, fractional index) | S2 contract, S5–S6 replay |
| TE-08 | `@voyage/permissions` policy package | S2 |
| TE-09 | Provider integration spikes | S1 email, S4 maps, S10 routing, S11 AI, R4+ push and embeddings |
| TE-10 | Seed/demo data generator and Maestro/Playwright fixtures | S3 |
| TE-11 | Nightly logical backup job to object storage + restore drill script | S8 |

## 2026-12-29 · Sprint 10

S9 review 2c29ef8 retains native provider and external release gaps. The initial S10 plan covered five existing stories. See Sprint_Planning and QA_Audit_Log.

## 2026-12-29 · Sprint 11 implementation plan

After the f48f815 audit and checklist repair, implement AI-001 consent and disclosure on both clients, AI-011 atomic daily limits, global disable and bounded fake failover, then AI-012 strict read-only validation, minimised context and content-free audit. Exercise an authenticated local diagnostic with synthetic fixtures, including concurrent quota use, hostile content and provider failure. Run the full offline regression suite against disposable databases. No assistant, proposals or generation this sprint. Keep earlier pilot and provider gates open.

## 2026-12-29 · Sprint 12 local plan

Build AI-003 scoped itinerary questions, citations, private history and SSE. Build AI-004 deterministic local edit parsing and strict proposal diffs. Build AI-005 selected approval through MutationService with fresh permission and version checks, 24-hour expiry, rejection and safe retries. Align conversation creation with UC-20 and the permission matrix so viewers can ask questions. Keep edits editor-only. Verify API, web and mobile, hostile input, role changes, concurrency, retention, offline absence and existing regressions on disposable local fixtures. Keep AI off by default. Carry forward unresolved release gates. Generation remains S13.
