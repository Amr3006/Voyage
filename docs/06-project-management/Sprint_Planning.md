# Sprint Planning

> **Status:** S8 local implementation is under verification. See the Agile Logbook and QA Audit Log for actual results. Velocity is unmeasured. Sprints are 2 weeks. Planning capacity is an *assumption* to be replaced by measured throughput after Sprint 1 (record in the Agile Logbook).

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
| S9 | R3 | Google linking, privacy and audit | AUTH-003, AUTH-005, USR-004, AUD-001 |
| S10 | R3 | Notes, lists, routing, notifications and FX | NOT-001, CHK-001, MAP-003, NTF-001, EXP-003 |
| S11 | R3 | AI consent, budgets and context protection | AI-001, AI-011, AI-012 |
| S12 | R3 | Grounded assistant and approved edits | AI-003, AI-004, AI-005 |
| S13 | R3 | Itinerary generation and flagship evaluation | AI-002 |

These are sequencing targets. At planning, split oversized groups across additional iterations using measured capacity. Record any reassignment in the backlog and matrix before commitment. S3 starts with a role-protected invite and S4 starts with one editable day. Do not hold back a working increment to complete the entire group.

## Dedicated UI/UX refinement milestones

- **Sprint 8, MVP refinement.** Reserve a separate review and implementation pass before MVP verification. Walk through account, trips, invitations, planning, maps, offline recovery, conflict decisions and the ledger on mobile and web. Test large text, keyboard paths, contrast, reduced motion, VoiceOver and TalkBack. Record screenshots, task outcomes, remaining defects and regression evidence.
- **After Sprint 13, flagship refinement.** Schedule a dedicated pass across the complete journey including AI consent, proposals, corrections and non-AI alternatives. Review responsive layouts, typography, navigation, content and performance against the established design system. Repeat usability and accessibility checks after fixes. Record outstanding gaps before release decisions.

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
