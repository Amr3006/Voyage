# Test Cases

## 2026-12-30 · S12–13 execution

TC-AI-002.1 and .3 run in generation.test.cjs with [generation-v1](../../evals/results/s13.md). TC-AI-002.2 runs in assistant.cjs via trips.test.cjs, assistant.spec.cjs and the mobile chat.test.mjs host suite. TC-AI-003–005 also use assistant-evaluation.test.cjs. See the [audit](QA_Audit_Log.md) for scope and gaps.

> S9–10 review · Local pass covers the exercised synthetic scenarios. Partial indicates outstanding implementation or verification. The [QA log](../07-quality-assurance/QA_Audit_Log.md) records the scope, including route estimates and native sign-in limits.

> [MVP closure review · S0–8.6](../07-quality-assurance/MVP_Closure.md) — Local verification complete for selected flows. Pilot acceptance remains open.

> **Status legend:** *Defined* = catalogued, with later execution recorded separately in the audit log. *Passed (Phase 1)* = executed on the original PostgreSQL 16.16 baseline and the revised PostgreSQL 18.7 schema (see [QA_Audit_Log.md](QA_Audit_Log.md) for exact commands and outputs). See QA_Audit_Log for later application runs and device coverage gaps.

## Levels and tooling

| Code | Level | Primary tooling |
|---|---|---|
| U | Unit | Jest (+ fast-check for properties) |
| I | Integration | Jest + Supertest + Testcontainers PostgreSQL |
| C | Contract | Schemathesis against openapi.yaml + Zod parity tests |
| E | End-to-end | Playwright (web) / Maestro (mobile) |
| S | Security | Jest security suites, OWASP ZAP baseline |
| A | Accessibility | axe-core via Playwright; VoiceOver/TalkBack scripts |
| P | Performance | k6, Lighthouse CI, device profiling |
| M | Manual | Manual script on physical devices |
| DB | Database | Jest + Testcontainers PostgreSQL (real constraints/triggers) |
| AIEVAL | AI evaluation | Voyage eval harness (recorded fixtures in CI, live nightly) |

## 1. Requirement-derived test cases (280)

### identity

| Test case | Requirement | Level | Description | Status |
|---|---|---|---|---|
| TC-AUTH-001.1 | FR-AUTH-001 | Unit | password policy and normalisation | Defined |
| TC-AUTH-001.2 | FR-AUTH-001 | Integration | register happy path + duplicate email 409 | Defined |
| TC-AUTH-001.3 | FR-AUTH-001 | Security | no account enumeration via timing or messages | Defined |
| TC-AUTH-001.4 | FR-AUTH-001 | End-to-end | web sign-up form | Defined |
| TC-AUTH-002.1 | FR-AUTH-002 | Integration | login success/failure | Defined |
| TC-AUTH-002.2 | FR-AUTH-002 | Security | brute-force throttle and timing uniformity | Defined |
| TC-AUTH-002.3 | FR-AUTH-002 | End-to-end | sign-in on web and mobile | Defined |
| TC-AUTH-003.1 | FR-AUTH-003 | Unit | ID-token claim validation | Defined |
| TC-AUTH-003.2 | FR-AUTH-003 | Integration | exchange with mocked JWKS | Defined |
| TC-AUTH-003.3 | FR-AUTH-003 | Security | forged/expired/wrong-aud token rejected | Defined |
| TC-AUTH-003.4 | FR-AUTH-003 | End-to-end | Google sign-in smoke on web | Defined |
| TC-AUTH-004.1 | FR-AUTH-004 | Integration | exchange with mocked JWKS | Defined |
| TC-AUTH-004.2 | FR-AUTH-004 | Unit | relay email handling | Defined |
| TC-AUTH-004.3 | FR-AUTH-004 | Manual | real-device Apple sign-in before App Store submission | Defined |
| TC-AUTH-005.1 | FR-AUTH-005 | Integration | link/unlink and last-method protection | Defined |
| TC-AUTH-005.2 | FR-AUTH-005 | Security | pre-hijacking and unverified-email takeover attempts | Defined |
| TC-AUTH-005.3 | FR-AUTH-005 | Unit | identity matching rules | Defined |
| TC-AUTH-006.1 | FR-AUTH-006 | Integration | token lifecycle | Defined |
| TC-AUTH-006.2 | FR-AUTH-006 | Security | token reuse and expiry | Defined |
| TC-AUTH-006.3 | FR-AUTH-006 | End-to-end | verification link flow | Defined |
| TC-AUTH-007.1 | FR-AUTH-007 | Integration | reset flow | Defined |
| TC-AUTH-007.2 | FR-AUTH-007 | Security | enumeration resistance | Defined |
| TC-AUTH-007.3 | FR-AUTH-007 | Unit | token hashing | Defined |
| TC-AUTH-008.1 | FR-AUTH-008 | Unit | rotation state machine | Defined |
| TC-AUTH-008.2 | FR-AUTH-008 | Integration | reuse detection | Defined |
| TC-AUTH-008.3 | FR-AUTH-008 | Security | cookie flags and CSRF on web | Defined |
| TC-AUTH-008.4 | FR-AUTH-008 | End-to-end | silent refresh during a long session, remote revocation and global sign-out | Defined |
| TC-AUTH-009.1 | FR-AUTH-009 | Integration | change password | Defined |
| TC-AUTH-009.2 | FR-AUTH-009 | Security | requires current password | Defined |
| TC-AUTH-010.1 | FR-AUTH-010 | Integration | enrolment and challenge (future) | Defined |
| TC-USR-001.1 | FR-USR-001 | Integration | profile update | Defined |
| TC-USR-001.2 | FR-USR-001 | Contract | schema contract | Defined |
| TC-USR-001.3 | FR-USR-001 | End-to-end | edit profile on web | Defined |
| TC-USR-002.1 | FR-USR-002 | Integration | preferences CRUD | Defined |
| TC-USR-002.2 | FR-USR-002 | Unit | defaults | Defined |
| TC-USR-002.3 | FR-USR-002 | End-to-end | theme switch persists | Defined |
| TC-USR-003.1 | FR-USR-003 | Integration | channel routing honours preferences | Defined |
| TC-USR-003.2 | FR-USR-003 | Unit | mute rules | Defined |
| TC-USR-004.1 | FR-USR-004 | Integration | grace/cancel/blocked flows | Defined |
| TC-USR-004.2 | FR-USR-004 | Unit | anonymisation rules | Defined |
| TC-USR-004.3 | FR-USR-004 | Security | data actually removed incl. blobs and tokens | Defined |
| TC-USR-005.1 | FR-USR-005 | Integration | export job | Defined |
| TC-USR-005.2 | FR-USR-005 | Security | export contains only the requester's data | Defined |
| TC-USR-006.1 | FR-USR-006 | Integration | register/refresh/remove | Defined |
| TC-USR-006.2 | FR-USR-006 | Unit | token de-duplication | Defined |

### trips

| Test case | Requirement | Level | Description | Status |
|---|---|---|---|---|
| TC-TRP-001.1 | FR-TRP-001 | Unit | date/span/currency validation | Defined |
| TC-TRP-001.2 | FR-TRP-001 | Integration | create + idempotent replay | Defined |
| TC-TRP-001.3 | FR-TRP-001 | End-to-end | complete the create trip wizard on web and mobile and verify the summary opens with the title, destination and dates | Defined |
| TC-TRP-002.1 | FR-TRP-002 | Unit | bucket derivation | Defined |
| TC-TRP-002.2 | FR-TRP-002 | Integration | pagination and search | Defined |
| TC-TRP-002.3 | FR-TRP-002 | End-to-end | trip list rendering | Defined |
| TC-TRP-003.1 | FR-TRP-003 | Unit | out-of-range detection | Defined |
| TC-TRP-003.2 | FR-TRP-003 | Integration | If-Match conflict | Defined |
| TC-TRP-003.3 | FR-TRP-003 | End-to-end | date change flow | Defined |
| TC-TRP-004.1 | FR-TRP-004 | Integration | archive blocks writes | Defined |
| TC-TRP-004.2 | FR-TRP-004 | Integration | delete + purge job | Defined |
| TC-TRP-004.3 | FR-TRP-004 | End-to-end | archive from UI | Defined |
| TC-TRP-005.1 | FR-TRP-005 | Unit | date shifting | Defined |
| TC-TRP-005.2 | FR-TRP-005 | Integration | duplicate excludes ledger | Defined |
| TC-TRP-006.1 | FR-TRP-006 | Integration | summary aggregation | Defined |
| TC-TRP-006.2 | FR-TRP-006 | Performance | summary query under budget | Defined |
| TC-TRP-007.1 | FR-TRP-007 | Integration | cover upload | Defined |
| TC-TRP-007.2 | FR-TRP-007 | Accessibility | alt text for covers | Defined |
| TC-MEM-001.1 | FR-MEM-001 | Unit | policy matrix exhaustive table test | Defined |
| TC-MEM-001.2 | FR-MEM-001 | Integration | per-endpoint authorisation matrix | Defined |
| TC-MEM-001.3 | FR-MEM-001 | Security | IDOR and cross-trip access tests | Defined |
| TC-MEM-002.1 | FR-MEM-002 | Integration | list | Defined |
| TC-MEM-002.2 | FR-MEM-002 | End-to-end | members panel | Defined |
| TC-MEM-003.1 | FR-MEM-003 | Integration | role change/removal/leave | Defined |
| TC-MEM-003.2 | FR-MEM-003 | Security | immediate revocation incl. websocket and sync | Defined |
| TC-MEM-003.3 | FR-MEM-003 | Unit | last-owner invariant | Defined |
| TC-MEM-004.1 | FR-MEM-004 | Integration | atomic transfer | Defined |
| TC-MEM-004.2 | FR-MEM-004 | Unit | one-owner invariant | Defined |
| TC-MEM-004.3 | FR-MEM-004 | Database | partial unique index | Defined |
| TC-MEM-005.1 | FR-MEM-005 | Integration | claim flow | Defined |
| TC-MEM-005.2 | FR-MEM-005 | Unit | placeholder constraints | Defined |
| TC-MEM-005.3 | FR-MEM-005 | Database | check constraints | Defined |
| TC-MEM-006.1 | FR-MEM-006 | Integration | balances unchanged after removal | Defined |
| TC-MEM-006.2 | FR-MEM-006 | Unit | attribution rendering | Defined |
| TC-INV-001.1 | FR-INV-001 | Integration | create/list | Defined |
| TC-INV-001.2 | FR-INV-001 | Security | token entropy and hashing | Defined |
| TC-INV-001.3 | FR-INV-001 | End-to-end | invite and accept flow | Defined |
| TC-INV-002.1 | FR-INV-002 | Integration | use-count limit under concurrency | Defined |
| TC-INV-002.2 | FR-INV-002 | Security | link brute force infeasible | Defined |
| TC-INV-003.1 | FR-INV-003 | Integration | concurrent accept | Defined |
| TC-INV-003.2 | FR-INV-003 | Unit | state machine | Defined |
| TC-INV-003.3 | FR-INV-003 | End-to-end | deep link join on mobile | Defined |
| TC-INV-004.1 | FR-INV-004 | Integration | revocation | Defined |
| TC-INV-005.1 | FR-INV-005 | Security | mismatch and unverified-email cases | Defined |
| TC-INV-005.2 | FR-INV-005 | Integration | pending invites for verified email | Defined |
| TC-AUD-001.1 | FR-AUD-001 | Integration | audit emission | Defined |
| TC-AUD-001.2 | FR-AUD-001 | Unit | redaction | Defined |

### itinerary

| Test case | Requirement | Level | Description | Status |
|---|---|---|---|---|
| TC-ITN-001.1 | FR-ITN-001 | Unit | grouping/order | Defined |
| TC-ITN-001.2 | FR-ITN-001 | Integration | list | Defined |
| TC-ITN-001.3 | FR-ITN-001 | End-to-end | itinerary render | Defined |
| TC-ITN-002.1 | FR-ITN-002 | Unit | time validation | Defined |
| TC-ITN-002.2 | FR-ITN-002 | Integration | CRUD with If-Match | Defined |
| TC-ITN-002.3 | FR-ITN-002 | End-to-end | add activity | Defined |
| TC-ITN-003.1 | FR-ITN-003 | Unit | fractional index generation and rebalancing | Defined |
| TC-ITN-003.2 | FR-ITN-003 | Integration | concurrent moves | Defined |
| TC-ITN-003.3 | FR-ITN-003 | End-to-end | dnd on web (Playwright) and mobile (Maestro) | Defined |
| TC-ITN-003.4 | FR-ITN-003 | Accessibility | keyboard reordering alternative | Defined |
| TC-ITN-004.1 | FR-ITN-004 | Unit | overlap detection incl. midnight edge | Defined |
| TC-ITN-004.2 | FR-ITN-004 | End-to-end | warning rendering | Defined |
| TC-ITN-005.1 | FR-ITN-005 | Integration | link/unlink | Defined |
| TC-ITN-005.2 | FR-ITN-005 | Unit | snapshot semantics | Defined |
| TC-ITN-006.1 | FR-ITN-006 | Integration | restore | Defined |
| TC-ITN-006.2 | FR-ITN-006 | End-to-end | snackbar undo | Defined |
| TC-ITN-007.1 | FR-ITN-007 | Unit | algorithm properties (permutation, never worse than input) | Defined |
| TC-ITN-007.2 | FR-ITN-007 | Integration | endpoint with mocked routing | Defined |
| TC-ITN-007.3 | FR-ITN-007 | Performance | latency for 12 items | Defined |
| TC-ITN-008.1 | FR-ITN-008 | Unit | ICS generation | Defined |
| TC-ITN-008.2 | FR-ITN-008 | Integration | import validated by a parser | Defined |
| TC-ITN-009.1 | FR-ITN-009 | Integration | route cache | Defined |
| TC-ITN-009.2 | FR-ITN-009 | End-to-end | offline display | Defined |
| TC-ITN-009.3 | FR-ITN-009 | Unit | fallback to straight-line estimate | Defined |
| TC-PLC-001.1 | FR-PLC-001 | Integration | create | Defined |
| TC-PLC-001.2 | FR-PLC-001 | Unit | coordinate validation | Defined |
| TC-PLC-001.3 | FR-PLC-001 | End-to-end | save from search | Defined |
| TC-PLC-002.1 | FR-PLC-002 | Integration | filter | Defined |
| TC-PLC-002.2 | FR-PLC-002 | End-to-end | add place to day | Defined |
| TC-PLC-003.1 | FR-PLC-003 | Integration | dedupe | Defined |
| TC-PLC-003.2 | FR-PLC-003 | Database | partial unique index | Defined |

### geo

| Test case | Requirement | Level | Description | Status |
|---|---|---|---|---|
| TC-MAP-001.1 | FR-MAP-001 | End-to-end | map renders markers | Defined |
| TC-MAP-001.2 | FR-MAP-001 | Performance | 60 fps pan/zoom with 300 markers on reference device | Defined |
| TC-MAP-001.3 | FR-MAP-001 | Accessibility | non-map alternative list | Defined |
| TC-MAP-002.1 | FR-MAP-002 | Integration | proxy caching and throttling | Defined |
| TC-MAP-002.2 | FR-MAP-002 | Unit | debounce hook | Defined |
| TC-MAP-002.3 | FR-MAP-002 | End-to-end | search and select | Defined |
| TC-MAP-003.1 | FR-MAP-003 | Integration | route endpoint | Defined |
| TC-MAP-003.2 | FR-MAP-003 | End-to-end | polyline visible | Defined |
| TC-MAP-004.1 | FR-MAP-004 | End-to-end | airplane-mode map on device | Defined |
| TC-MAP-004.2 | FR-MAP-004 | Performance | pack size and download time | Defined |
| TC-MAP-005.1 | FR-MAP-005 | End-to-end | selection sync | Defined |
| TC-MAP-005.2 | FR-MAP-005 | Accessibility | focus management | Defined |

### ledger

| Test case | Requirement | Level | Description | Status |
|---|---|---|---|---|
| TC-BUD-001.1 | FR-BUD-001 | Unit | state thresholds | Defined |
| TC-BUD-001.2 | FR-BUD-001 | Integration | put/get idempotent | Defined |
| TC-BUD-002.1 | FR-BUD-002 | Unit | planned/actual netting | Defined |
| TC-BUD-002.2 | FR-BUD-002 | Integration | budget status | Defined |
| TC-EXP-001.1 | FR-EXP-001 | Unit | validation | Defined |
| TC-EXP-001.2 | FR-EXP-001 | Integration | create transactional | Defined |
| TC-EXP-001.3 | FR-EXP-001 | End-to-end | add an expense offline, sync and verify the saved row appears in the trip's unfiltered expense list | Defined |
| TC-EXP-002.1 | FR-EXP-002 | Unit | allocation properties (sum, determinism, bounds) | Defined |
| TC-EXP-002.2 | FR-EXP-002 | Unit | property-based tests with fast-check | Defined |
| TC-EXP-002.3 | FR-EXP-002 | Database | ledger trigger | Defined |
| TC-EXP-003.1 | FR-EXP-003 | Unit | currency exponents incl. JPY and KWD | Defined |
| TC-EXP-003.2 | FR-EXP-003 | Unit | rounding vectors | Defined |
| TC-EXP-003.3 | FR-EXP-003 | Integration | FX provider failure falls back to manual rate | Defined |
| TC-EXP-004.1 | FR-EXP-004 | Integration | edit/delete/restore | Defined |
| TC-EXP-004.2 | FR-EXP-004 | Integration | concurrent edit conflict | Defined |
| TC-EXP-004.3 | FR-EXP-004 | Database | invariant under failure injection | Defined |
| TC-EXP-005.1 | FR-EXP-005 | Unit | balance maths | Defined |
| TC-EXP-005.2 | FR-EXP-005 | Unit | property: sum of nets is 0 | Defined |
| TC-EXP-005.3 | FR-EXP-005 | Integration | endpoint | Defined |
| TC-EXP-005.4 | FR-EXP-005 | Database | derived SQL equals domain result | Defined |
| TC-EXP-006.1 | FR-EXP-006 | Integration | filters and pagination | Defined |
| TC-EXP-006.2 | FR-EXP-006 | End-to-end | expense list | Defined |
| TC-EXP-007.1 | FR-EXP-007 | Unit | formatting | Defined |
| TC-EXP-007.2 | FR-EXP-007 | Integration | export | Defined |
| TC-EXP-008.1 | FR-EXP-008 | Integration | attach | Defined |
| TC-EXP-008.2 | FR-EXP-008 | End-to-end | capture receipt on mobile | Defined |
| TC-SET-001.1 | FR-SET-001 | Unit | property tests (clears, <= n-1, deterministic) | Defined |
| TC-SET-001.2 | FR-SET-001 | Unit | optimal vs greedy vectors | Defined |
| TC-SET-002.1 | FR-SET-002 | Integration | create states | Defined |
| TC-SET-002.2 | FR-SET-002 | Unit | state machine | Defined |
| TC-SET-003.1 | FR-SET-003 | Unit | transition table | Defined |
| TC-SET-003.2 | FR-SET-003 | Integration | authorisation by actor | Defined |
| TC-SET-003.3 | FR-SET-003 | End-to-end | settle-up flow | Defined |
| TC-SET-004.1 | FR-SET-004 | Integration | scheduler | Defined |
| TC-SET-004.2 | FR-SET-004 | Unit | throttle | Defined |

### travel-docs

| Test case | Requirement | Level | Description | Status |
|---|---|---|---|---|
| TC-BKG-001.1 | FR-BKG-001 | Unit | per-type Zod schemas | Defined |
| TC-BKG-001.2 | FR-BKG-001 | Integration | CRUD | Defined |
| TC-BKG-001.3 | FR-BKG-001 | End-to-end | add flight | Defined |
| TC-BKG-002.1 | FR-BKG-002 | Unit | span expansion across days | Defined |
| TC-BKG-002.2 | FR-BKG-002 | End-to-end | timeline render | Defined |
| TC-BKG-003.1 | FR-BKG-003 | End-to-end | offline booking view | Defined |
| TC-DOC-001.1 | FR-DOC-001 | Integration | upload happy path and rejections | Defined |
| TC-DOC-001.2 | FR-DOC-001 | Security | content-type spoofing | Defined |
| TC-DOC-001.3 | FR-DOC-001 | End-to-end | upload from mobile | Defined |
| TC-DOC-002.1 | FR-DOC-002 | Security | IDOR on blobs and sensitive docs | Defined |
| TC-DOC-002.2 | FR-DOC-002 | Integration | visibility rules | Defined |
| TC-DOC-002.3 | FR-DOC-002 | Database | sensitive check constraint | Defined |
| TC-DOC-003.1 | FR-DOC-003 | End-to-end | airplane-mode open | Defined |
| TC-DOC-003.2 | FR-DOC-003 | Security | file protection class | Defined |

### planner

| Test case | Requirement | Level | Description | Status |
|---|---|---|---|---|
| TC-NOT-001.1 | FR-NOT-001 | Unit | sanitiser | Defined |
| TC-NOT-001.2 | FR-NOT-001 | Integration | CRUD | Defined |
| TC-NOT-001.3 | FR-NOT-001 | Security | XSS payload corpus | Defined |
| TC-CHK-001.1 | FR-CHK-001 | Unit | progress calc | Defined |
| TC-CHK-001.2 | FR-CHK-001 | Integration | CRUD | Defined |
| TC-CHK-001.3 | FR-CHK-001 | End-to-end | check items | Defined |
| TC-CHK-002.1 | FR-CHK-002 | Unit | ordering | Defined |
| TC-CHK-002.2 | FR-CHK-002 | End-to-end | drag item | Defined |

### search

| Test case | Requirement | Level | Description | Status |
|---|---|---|---|---|
| TC-SRC-001.1 | FR-SRC-001 | Unit | ranking | Defined |
| TC-SRC-001.2 | FR-SRC-001 | Integration | search | Defined |
| TC-SRC-001.3 | FR-SRC-001 | End-to-end | offline search on mobile | Defined |

### realtime

| Test case | Requirement | Level | Description | Status |
|---|---|---|---|---|
| TC-RT-001.1 | FR-RT-001 | Integration | socket fan-out after commit | Defined |
| TC-RT-001.2 | FR-RT-001 | End-to-end | two-browser collaboration (Playwright) | Defined |
| TC-RT-001.3 | FR-RT-001 | Performance | propagation latency | Defined |
| TC-RT-002.1 | FR-RT-002 | Integration | presence lifecycle | Defined |
| TC-RT-002.2 | FR-RT-002 | Unit | TTL | Defined |
| TC-RT-003.1 | FR-RT-003 | Security | join without membership refused | Defined |
| TC-RT-003.2 | FR-RT-003 | Integration | removal disconnects | Defined |
| TC-RT-004.1 | FR-RT-004 | End-to-end | indicator | Defined |

### notifications

| Test case | Requirement | Level | Description | Status |
|---|---|---|---|---|
| TC-NTF-001.1 | FR-NTF-001 | Integration | list/mark | Defined |
| TC-NTF-001.2 | FR-NTF-001 | End-to-end | badge | Defined |
| TC-NTF-002.1 | FR-NTF-002 | Integration | outbox to push adapter with fake | Defined |
| TC-NTF-002.2 | FR-NTF-002 | Unit | preference filter | Defined |
| TC-NTF-002.3 | FR-NTF-002 | Manual | device smoke test | Defined |
| TC-NTF-003.1 | FR-NTF-003 | Integration | mail port with Mailpit | Defined |
| TC-NTF-003.2 | FR-NTF-003 | Security | header injection safe | Defined |
| TC-NTF-004.1 | FR-NTF-004 | Integration | scheduler | Defined |
| TC-NTF-004.2 | FR-NTF-004 | Unit | timezone maths | Defined |

### sync

| Test case | Requirement | Level | Description | Status |
|---|---|---|---|---|
| TC-OFF-001.1 | FR-OFF-001 | End-to-end | airplane-mode flows (Maestro) | Android emulator passed (S5), iOS open |
| TC-OFF-001.2 | FR-OFF-001 | Performance | screen render under 100 ms for 500 items | Defined |
| TC-OFF-002.1 | FR-OFF-002 | Unit | outbox atomicity | Passed locally on Node SQLite (S5) |
| TC-OFF-002.2 | FR-OFF-002 | Integration | crash-injection | Host trip create and stop update passed (S5) |
| TC-OFF-002.3 | FR-OFF-002 | End-to-end | kill-and-restart | Android emulator passed (S5), iOS open |
| TC-OFF-003.1 | FR-OFF-003 | Unit | backoff schedule | Defined |
| TC-OFF-003.2 | FR-OFF-003 | Integration | interrupted push resume | Defined |
| TC-OFF-003.3 | FR-OFF-003 | End-to-end | toggle network | Defined |
| TC-OFF-004.1 | FR-OFF-004 | Integration | duplicate delivery | Defined |
| TC-OFF-004.2 | FR-OFF-004 | Unit | result cache | Defined |
| TC-OFF-005.1 | FR-OFF-005 | Unit | merge function table tests | Defined |
| TC-OFF-005.2 | FR-OFF-005 | Integration | conflict matrix | Defined |
| TC-OFF-005.3 | FR-OFF-005 | Unit | property: convergence | Defined |
| TC-OFF-006.1 | FR-OFF-006 | Integration | delete/edit matrix | Defined |
| TC-OFF-006.2 | FR-OFF-006 | Unit | tombstone purge horizon | Defined |
| TC-OFF-007.1 | FR-OFF-007 | End-to-end | status states | Android emulator passed (S5), iOS open |
| TC-OFF-007.2 | FR-OFF-007 | Accessibility | status announced to screen readers | Defined |
| TC-OFF-008.1 | FR-OFF-008 | Integration | resync with pending ops | Defined |
| TC-OFF-008.2 | FR-OFF-008 | Unit | migration path | Defined |
| TC-OFF-009.1 | FR-OFF-009 | Integration | revocation | Defined |
| TC-OFF-009.2 | FR-OFF-009 | Integration | pull for a soft-deleted trip returns the trip tombstone and for a purged trip returns revoked, and the client purges both | Defined |
| TC-OFF-009.3 | FR-OFF-009 | Security | no residual data | Defined |
| TC-OFF-010.1 | FR-OFF-010 | End-to-end | offline reload | Defined |

### ai

| Test case | Requirement | Level | Description | Status |
|---|---|---|---|---|
| TC-AI-001.1 | FR-AI-001 | Integration | flag enforcement | Defined |
| TC-AI-001.2 | FR-AI-001 | End-to-end | full flows with AI off | Defined |
| TC-AI-001.3 | FR-AI-001 | Security | no provider traffic when off | Defined |
| TC-AI-002.1 | FR-AI-002 | Unit | output schema | Defined |
| TC-AI-002.2 | FR-AI-002 | Integration | with recorded model fixtures | Defined |
| TC-AI-002.3 | FR-AI-002 | AI evaluation | schema validity and grounding rate | Defined |
| TC-AI-003.1 | FR-AI-003 | Integration | tool loop with fixtures | Defined |
| TC-AI-003.2 | FR-AI-003 | AI evaluation | groundedness | Defined |
| TC-AI-003.3 | FR-AI-003 | Security | viewer cannot trigger writes | Defined |
| TC-AI-004.1 | FR-AI-004 | AI evaluation | tool-call accuracy | Defined |
| TC-AI-004.2 | FR-AI-004 | Unit | argument validation | Defined |
| TC-AI-004.3 | FR-AI-004 | Security | write tools cannot bypass proposals | Defined |
| TC-AI-005.1 | FR-AI-005 | Integration | partial/stale/expired paths | Defined |
| TC-AI-005.2 | FR-AI-005 | Security | approver authorisation re-checked | Defined |
| TC-AI-005.3 | FR-AI-005 | Unit | state machine | Defined |
| TC-AI-006.1 | FR-AI-006 | AI evaluation | field accuracy on labelled set | Defined |
| TC-AI-006.2 | FR-AI-006 | Unit | schema | Defined |
| TC-AI-006.3 | FR-AI-006 | Security | sensitive documents refused | Defined |
| TC-AI-007.1 | FR-AI-007 | AI evaluation | field accuracy | Defined |
| TC-AI-007.2 | FR-AI-007 | Unit | timezone resolution | Defined |
| TC-AI-008.1 | FR-AI-008 | AI evaluation | numeric consistency of explanations | Defined |
| TC-AI-009.1 | FR-AI-009 | AI evaluation | grounding rate | Defined |
| TC-AI-009.2 | FR-AI-009 | Security | preferences not leaked to other members | Defined |
| TC-AI-010.1 | FR-AI-010 | Integration | fallback | Defined |
| TC-AI-010.2 | FR-AI-010 | AI evaluation | recall@5 on a labelled query set | Defined |
| TC-AI-010.3 | FR-AI-010 | Unit | content-hash re-embedding | Defined |
| TC-AI-011.1 | FR-AI-011 | Integration | quota | Defined |
| TC-AI-011.2 | FR-AI-011 | Integration | provider failover with fakes | Defined |
| TC-AI-011.3 | FR-AI-011 | Unit | step cap | Defined |
| TC-AI-012.1 | FR-AI-012 | Security | injection corpus | Defined |
| TC-AI-012.2 | FR-AI-012 | Unit | context builder excludes sensitive docs | Defined |
| TC-AI-012.3 | FR-AI-012 | Integration | audit log of tool calls | Defined |
| TC-AI-013.1 | FR-AI-013 | AI evaluation | relevance rubric | Defined |

### platform

| Test case | Requirement | Level | Description | Status |
|---|---|---|---|---|
| TC-OPS-001.1 | FR-OPS-001 | Integration | probe behaviour with failing dependency | Defined |
| TC-OPS-001.2 | FR-OPS-001 | End-to-end | deployment smoke test | Defined |
| TC-I18N-001.1 | FR-I18N-001 | Unit | format helpers | Defined |
| TC-I18N-001.2 | FR-I18N-001 | End-to-end | pseudo-locale smoke | Defined |
| TC-I18N-001.3 | FR-I18N-001 | Accessibility | RTL layout snapshot | Defined |
| TC-I18N-002.1 | FR-I18N-002 | End-to-end | RTL screens | Defined |
| TC-A11Y-001.1 | FR-A11Y-001 | Accessibility | axe-core in Playwright | Defined |
| TC-A11Y-001.2 | FR-A11Y-001 | Accessibility | VoiceOver/TalkBack scripts | Defined |
| TC-A11Y-001.3 | FR-A11Y-001 | Accessibility | contrast tokens unit test | Defined |

### web (landing)

| Test case | Requirement | Level | Description | Status |
|---|---|---|---|---|
| TC-LND-001.1 | FR-LND-001 | Performance | Lighthouse CI budget | Defined |
| TC-LND-001.2 | FR-LND-001 | Accessibility | axe on landing | Defined |
| TC-LND-001.3 | FR-LND-001 | End-to-end | cta to sign-up | Defined |

## 2. Cross-cutting test cases

| Test case | Level | Description | Covers | Status |
|---|---|---|---|---|
| TC-XC-001 | Security | Cross-trip IDOR: every trip-scoped endpoint rejects ids from a trip the caller does not belong to (404). | NFR-SEC-007, FR-MEM-001 | Defined |
| TC-XC-002 | Security | Authorisation matrix: for each (role × operation) pair across REST, sync push and WebSocket join, the outcome equals the policy table. | NFR-SEC-007 | Defined |
| TC-XC-003 | Security | JWT tampering: alg=none, wrong key, expired, wrong audience and replayed refresh tokens are rejected. | FR-AUTH-008 | Defined |
| TC-XC-004 | Security | SQL/NoSQL/command injection corpus against all string inputs; ORM parameterisation verified. | NFR-SEC-001 | Defined |
| TC-XC-005 | Security | Stored XSS corpus in titles, notes, names; output encoding and Markdown sanitiser verified on web and mobile WebViews (if any). | FR-NOT-001 | Defined |
| TC-XC-006 | Security | SSRF: provider-proxy endpoints refuse internal addresses, redirects to private ranges and non-allow-listed hosts. | NFR-SEC-010 | Defined |
| TC-XC-007 | Security | Rate limiting: auth, invitation preview, geo and AI endpoints throttle as configured and return Retry-After. | NFR-SEC-005 | Defined |
| TC-XC-008 | Security | Log redaction: seeded secrets/PII never appear in logs, traces or error reports. | NFR-SEC-009 | Defined |
| TC-XC-009 | Integration | Fault injection: kill PostgreSQL connection mid-transaction during expense create; no partial ledger rows exist. | NFR-REL-005, NFR-DAT-001 | Defined |
| TC-XC-010 | Integration | Provider outage matrix (maps, FX, email, push, AI) degrades only the dependent feature. | NFR-REL-005 | Defined |
| TC-XC-011 | Unit | Convergence simulation: N=3–5 simulated replicas with random partitions, reordering, duplication and drops converge to identical state. | NFR-REL-004, FR-OFF-005 | Defined |
| TC-XC-012 | Integration | Crash-injection: kill the app process at every step of the outbox write path; no accepted write is lost and none is duplicated. | NFR-REL-003, FR-OFF-002 | Defined |
| TC-XC-013 | Unit | Money determinism: golden vectors for allocation, FX rounding and settlement suggestions produce byte-identical output on server, iOS (Hermes) and Android (Hermes) and web. | NFR-DAT-002, FR-EXP-002 | Defined |
| TC-XC-014 | Performance | Load: 50 req/s mixed workload and 500 concurrent sockets on the reference container; record p95 latencies. | NFR-PERF-001, NFR-SCL-001 | Defined |
| TC-XC-015 | Integration | Backup/restore drill: restore the nightly dump into an empty database and run the ledger and ownership invariant checks. | NFR-REL-002 | Defined |
| TC-XC-016 | Accessibility | Keyboard-only run of every core flow on web; screen-reader run on iOS and Android. | NFR-A11Y-001 | Defined |
| TC-XC-017 | AI evaluation | Prompt-injection corpus (notes, place descriptions, OCR text, booking e-mails) never causes a tool write outside a proposal or a disclosure of sensitive documents. | FR-AI-012 | Defined |
| TC-XC-018 | Integration | Data deletion: after the grace period, no personal data remains in tables, blobs, caches, embeddings or backups-after-expiry. | FR-USR-004, NFR-PRV-001 | Defined |
| TC-XC-019 | Contract | OpenAPI conformance: Schemathesis finds no server errors or schema violations against the running API. | NFR-MNT-003 | Defined |
| TC-XC-020 | Integration | Module boundary check: dependency-cruiser reports zero forbidden imports and zero cycles. | NFR-MNT-002 | Defined |

## 3. Non-functional test cases

| Test case | Requirement | Method | Status |
|---|---|---|---|
| TC-NFR-PERF-001 | NFR-PERF-001 | k6 load test in CI nightly (target, unmeasured) | Defined |
| TC-NFR-PERF-002 | NFR-PERF-002 | Maestro + Flashlight-style trace (target, unmeasured) | Defined |
| TC-NFR-PERF-003 | NFR-PERF-003 | React Profiler benchmark test | Defined |
| TC-NFR-PERF-004 | NFR-PERF-004 | Socket latency histogram + Playwright two-client test | Defined |
| TC-NFR-PERF-005 | NFR-PERF-005 | Integration benchmark | Defined |
| TC-NFR-PERF-006 | NFR-PERF-006 | Lighthouse CI budgets + RUM | Defined |
| TC-NFR-PERF-007 | NFR-PERF-007 | Device profiling | Defined |
| TC-NFR-PERF-008 | NFR-PERF-008 | OTel span metrics | Defined |
| TC-NFR-REL-001 | NFR-REL-001 | Uptime probe + SLO dashboard | Defined |
| TC-NFR-REL-002 | NFR-REL-002 | Quarterly restore drill | Defined |
| TC-NFR-REL-003 | NFR-REL-003 | Crash-injection tests | Defined |
| TC-NFR-REL-004 | NFR-REL-004 | Property-based simulation of N clients with random partitions | Defined |
| TC-NFR-REL-005 | NFR-REL-005 | Fault-injection integration tests | Defined |
| TC-NFR-SEC-001 | NFR-SEC-001 | ASVS checklist review in QA_Audit_Log | Defined |
| TC-NFR-SEC-002 | NFR-SEC-002 | Unit test + config review | Defined |
| TC-NFR-SEC-003 | NFR-SEC-003 | Automated header scan | Defined |
| TC-NFR-SEC-004 | NFR-SEC-004 | gitleaks in CI | Defined |
| TC-NFR-SEC-005 | NFR-SEC-005 | Integration tests | Defined |
| TC-NFR-SEC-006 | NFR-SEC-006 | OSV-Scanner/npm audit + Dependabot | Defined |
| TC-NFR-SEC-007 | NFR-SEC-007 | Exhaustive matrix tests | Defined |
| TC-NFR-SEC-008 | NFR-SEC-008 | Security tests | Defined |
| TC-NFR-SEC-009 | NFR-SEC-009 | Redaction unit tests + log review | Defined |
| TC-NFR-SEC-010 | NFR-SEC-010 | Security tests | Defined |
| TC-NFR-PRV-001 | NFR-PRV-001 | Integration tests + purge job audit | Defined |
| TC-NFR-PRV-002 | NFR-PRV-002 | Context-builder unit tests + injection corpus | Defined |
| TC-NFR-PRV-003 | NFR-PRV-003 | Doc review + purge tests | Defined |
| TC-NFR-A11Y-001 | NFR-A11Y-001 | axe-core, manual screen-reader scripts | Defined |
| TC-NFR-A11Y-002 | NFR-A11Y-002 | Design lint + manual | Defined |
| TC-NFR-A11Y-003 | NFR-A11Y-003 | Visual tests | Defined |
| TC-NFR-MNT-001 | NFR-MNT-001 | Jest coverage + Stryker | Defined |
| TC-NFR-MNT-002 | NFR-MNT-002 | dependency-cruiser in CI | Defined |
| TC-NFR-MNT-003 | NFR-MNT-003 | OpenAPI diff in CI | Defined |
| TC-NFR-MNT-004 | NFR-MNT-004 | PR checklist | Defined |
| TC-NFR-SCL-001 | NFR-SCL-001 | Load test (unmeasured target) | Defined |
| TC-NFR-SCL-002 | NFR-SCL-002 | Server validation tests | Defined |
| TC-NFR-SCL-003 | NFR-SCL-003 | Architecture review | Defined |
| TC-NFR-OBS-001 | NFR-OBS-001 | OTel integration test | Defined |
| TC-NFR-OBS-002 | NFR-OBS-002 | Runbook review | Defined |
| TC-NFR-CMP-001 | NFR-CMP-001 | Device matrix | Defined |
| TC-NFR-DAT-001 | NFR-DAT-001 | PostgreSQL 18.7 DDL checks passed. Domain tests pending. See QA_Audit_Log. | Defined |
| TC-NFR-DAT-002 | NFR-DAT-002 | Lint rule + unit tests | Defined |
| TC-NFR-COST-001 | NFR-COST-001 | Doc review | Defined |
| TC-NFR-I18N-001 | NFR-I18N-001 | Lint + pseudo-locale test | Defined |

## 4. Database invariant tests (executed in Phase 1)

Both schema runs matched all 22 expectations. Six additional assertions in ddl-verification/integrity_checks.sql passed on PostgreSQL 18.7 and remain separate from the numbered cases.

Source: `docs/02-architecture/schema.sql` and `ddl_tests.sql` (stored under [../02-architecture/ddl-verification/](../02-architecture/ddl-verification/)). Eight scenarios expect success (T01, T07, T11, T13, T16, T19, T21, T22) and fourteen expect rejection. All 22 matched the expected outcome.

| Test case | Description | Script id | Status |
|---|---|---|---|
| TC-DB-001 | Second active owner rejected | T02 | Passed (Phase 1) |
| TC-DB-002 | Duplicate active membership rejected | T03 | Passed (Phase 1) |
| TC-DB-003 | Placeholder members must be viewers | T04 | Passed (Phase 1) |
| TC-DB-004 | Trip span > 180 days rejected | T05 | Passed (Phase 1) |
| TC-DB-005 | Lowercase currency code rejected | T06 | Passed (Phase 1) |
| TC-DB-006 | Balanced expense commits atomically | T07 | Passed (Phase 1) |
| TC-DB-007 | Unbalanced splits rejected at COMMIT | T08 | Passed (Phase 1) |
| TC-DB-008 | Expense without splits rejected at COMMIT | T09 | Passed (Phase 1) |
| TC-DB-009 | Amount change without re-split rejected | T10 | Passed (Phase 1) |
| TC-DB-010 | Foreign-currency expense with base conversion commits | T11 | Passed (Phase 1) |
| TC-DB-011 | Settlement to self rejected | T12 | Passed (Phase 1) |
| TC-DB-012 | Confirmed settlement requires confirmed_at | T14 | Passed (Phase 1) |
| TC-DB-013 | Sensitive document kinds must be flagged | T15 | Passed (Phase 1) |
| TC-DB-014 | Document over 20 MiB rejected | T17 | Passed (Phase 1) |
| TC-DB-015 | Half-specified coordinates rejected | T18 | Passed (Phase 1) |
| TC-DB-016 | Unique budget line per category | T20 | Passed (Phase 1) |
| TC-DB-017 | pgvector 768-d insert and cosine query | T21 | Passed (Phase 1) |
| TC-DB-018 | Derived balances equal hand calculation and sum to zero | T22 | Passed (Phase 1) |
| TC-DB-019 | Viewer placeholder without a user accepted | T01 | Passed (Phase 1) |
| TC-DB-020 | Pending settlement accepted | T13 | Passed (Phase 1) |
| TC-DB-021 | Passport marked sensitive and excluded from AI is accepted | T16 | Passed (Phase 1) |
| TC-DB-022 | Itinerary item with fractional position key accepted | T19 | Passed (Phase 1) |
