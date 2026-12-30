# QA Audit Log

Track outstanding work in [Open audit follow-ups](../06-project-management/Product_Backlog.md#open-audit-follow-ups). Dated entries preserve the evidence available at each review.

## 2026-12-30 · Sprint 14 · Local portfolio verdict

**Ready for the bounded [local walkthrough](../portfolio/README.md).** The [register](Portfolio_Review.md) classifies all 64 R1–R3 stories, 41 verified and 23 limited. All 16 previously partial MVP stories were re-examined. The original release assessments stand. The 177 linked cases are catalogue definitions. They are not 177 separately executed tests. No pilot or production approval.

### Baseline, reproductions and repairs

- Started on main at 57a1fcd. Preserved the untracked deletion helper. Apple M2, Darwin 27 arm64, Node 26.13.1, pnpm 12.30.1 from the local npm tarball cache, PostgreSQL 18.7, SQLite v6 schema. Synthetic accounts only. No development database, hosted infrastructure, paid service, model call, deployment or remote Git operation.
- A1 · Baseline archive built. Two fresh Git archives at d590638 each installed 800 packages from cache with the frozen lockfile and built API and web from scratch. On each archive the [runner](../../tools/portfolio.sh) checked the disposable data directory, applied numbered SQL 001–013, created a fresh crew, ran the Chromium journey, compared a restored database and stopped. The later d45e1b6 circuit fix was built and tested separately. No role script or ignored repository helper was needed. An earlier recording run finished the test and comparison but re-entered restore when the running script was edited, colliding with its own disposable database. Both frozen rehearsals exited cleanly.
- AI-002 · The original parser interpreted the minute suffix of 08:45:00 as a non-number. A red regression showed a conflicting 09:00 visit. b01a30e selects 12:00 with either a 75-minute duration or a 10:00:00 end.
- AUTH-001 / INV-001 · A delayed delivery test showed shutdown completing before acknowledgement. 952b454 waits for the background delivery and closes the database in the following Nest lifecycle phase. Mail queue warnings still occur when the local SMTP fixture is absent. These warnings alone do not establish the shutdown race.
- AI-011 · 8e7efdc added the [external test adapter](../../apps/api/src/modules/ai/gemini.ts). A failing circuit test showed loss of the quota classification. d45e1b6 passes through only a sanitised public code. Tests cover HTTP 429, blocked output, malformed shape, arbitrary errors, one-use cap, header placement, grounding and selective approval using injected responses. No live model availability or free quota has been verified. Owner confirmation is outstanding. See [setup](../08-delivery/Setup_Guide.md).
- OPS-001 / AUTH-002 · Running all eleven original-plus-demo tests on one database gave 8 passes and failures in reflow and two security cases. The browser reported throttling. d590638 separates account, remaining regression and portfolio fixtures per browser without changing application limits. The extra enlarged-text test initially assumed every browser tabs through buttons. macOS WebKit skipped that stop. The revised check in 4d92578 requires reaching Password, tests 375 px document width at doubled computed text sizes and separately activates the recovery button with Enter after focusing it. This does not certify full hardware keyboard access.

### Evidence by layer

- B1 · API and browser fixtures cover owner, editor, viewer, unrelated and removed identities, invite binding and revocation, archive refusal, deleted-trip pull, revoked room rejoin, late role replay, token replay, targeted and global sign-out, private chat access, withdrawn consent, account deletion and former payer balances. Ledger denial and removal tests compare persisted balances and audit rows. The API suite tests time-shifted retention, including older audit entries and expiry. A wall-clock soak remains open. Unknown and known first login failure medians were 77.8 and 78.5 ms across 12 measurements each on the final run. No timing assurance under load.
- B2 · SQLite and HTTP tests cover killed creates, edits and expense acknowledgement, retry after lost replies, remote rebase, interrupted snapshot, deletion conflict, failed recovery import and revoked trip table purge. The convergence simulator exercised 10,000 seeded schedules on a subset of fields. Payment tests include conflicting and repeated decisions. The API upgrade preserved a populated 012 fixture with KWD preference, JPY trip, consent and pending proposal across 013. [Restore assertions](../../tools/portfolio-check.sql) matched expense identity and version, trip version and cursor, four stops, 10,000 yen, 6,700 cents, split sums, one confirmed payment, member nets and zero sum. Money verification matched golden vectors including JPY, USD and KWD and passed 20,000 allocation, 20,000 settlement and 2,000 pipeline cases.
- B3 · [S13 corpus](../../evals/results/s13.md) repeated with no score delta. 30/30 first-pass schedules, 101 creates, 30/30 required references and constraints. 100/100 day questions, 100/100 supported edits and 20/20 clarifications. No failures among 150 diagnostic injection and 40 privacy cases. Tested malformed responses, one repair, concurrent approval, stale place and day, outage, quota and no mutation before selection. Simulation evidence only.
- C1 · Chromium, Firefox and WebKit each passed 12/12 across groups. Each engine ran six account/planning cases, five accessibility, security and assistant cases and one portfolio case. Reflow covers 320 and 375 px, selected axe checks, reduced motion, alternative map/list controls and keyboard paths. The invitation journey passed on each engine including removal. No complete WCAG claim.
- C1 native · Android arm64 Debug and unsigned generic iOS Debug builds succeeded. An all-platform Expo command tried to resolve react-native-web. Separate offline exports for Android and iOS passed. No installed iOS runtime. On a disposable Pixel 6 API 36 emulator, logged in to a synthetic Ligurian trip, removed API forwarding, enabled airplane mode, added Harbour, force-stopped and reopened with Metro still reachable. One pending edit survived. After reconnect the screen showed Synced and an independent SQL count was one row at version 1. [Captures](../portfolio/README.md) show the sequence. Metro warned about offline manifest asset resolution. The emulator and temporary services were stopped and its AVD removed.
- C2 · [Performance targets](Performance_Testing.md) are reference conditions. SQLite read and sort of 500 stops took 0.52, 0.56 and 0.84 ms across three roles. This excludes rendering. Headless pan with 300 synthetic pins measured 60, 60 and 61 animation callbacks/s respectively in Chromium, Firefox and WebKit, one probe each. Five 5,000-expense HTTP balance reads took 13, 11, 11, 11 and 12 ms, with zero net each time. All 5,000 distinct entries paged successfully. Twenty loopback edits yielded 261 ms p95 to socket against the two-second goal. No errors in these probes. Native frame rate, reference-container throughput, radio reconnect latency and sustained load remain unmeasured.
- G1 · Final API 43/43, 97.96% measured API lines. Mobile host 44/44, web unit 3/3. Lint, boundaries, three application type checks, API and web builds passed. The documentation checker matches 64 assignments and statuses against original criteria, 130 operations, 32 documented tables and local links. OpenAPI and 150 JSON examples passed. The [portfolio package](../portfolio/README.md) at d77384f includes a 66.24-second captioned recording, transcript, screenshots, diagrams and interview material. Inspected the captures and sampled recording frames. Local transient logs are under .local/s14.

### Global criteria and residual risk

| Criterion | Local decision |
|---|---|
| G1 | Selected denials and replays passed. Exhaustive role × state × endpoint assurance remains open. |
| G2 | Invalid dates, malformed outputs and invalid ledger inputs rejected. Full problem-field parity remains open. |
| G3 | Stable operation retries, decision replay and duplicate payment checks passed. Long retention boundaries remain open. |
| G4 | Selected empty, offline, queued, conflict, error and disabled states covered. Device parity remains open. |
| G5 | Selected web axe, keyboard, text sizing and host contrast checks passed. VoiceOver, TalkBack and physical devices remain open. |
| G6 | Sampled redaction and audit events passed. Full trace and infrastructure log coverage remains open. |
| G7 | Register, setup, planning, backlog, case study and QA aligned. No HTTP or schema change. |

Keep [existing follow-ups](../06-project-management/Product_Backlog.md) for human and live provider review, native Google credentials, street routing, external FX, backup expiry, signed distribution, pinned CI, monitoring and security review. Interactive publication and R4+ remain unscheduled.

## 2026-12-30 · Independent Sprint 13 audit

Started at 143cc37 with only the unrelated untracked delete helper. Following the S12 repairs below, plan 458c1d7 preceded API 57a9c6c, clients 56d51b0, worker/privacy audit 6eefdf3, ledger focus b23bc0e and evaluation bec4368. All tests used synthetic data. No external AI provider, remote Git, deployment, Neon or development database was used.

### AI-002 findings and evidence

- TC-AI-002.1–3 passed for the deterministic local scope. The [flagship baseline](../../evals/results/s13.md) records 30 prompts, 101 proposed creates, 30/30 grounded place references and 30/30 constrained schedules. No costs, coordinates or provider references were invented. Separate cases covered malformed replies, one repair and rejection after two invalid replies. Untrusted text never reached the generation adapter.
- Verified editor admission, viewer denial, privacy across users, quota denial, required-place checks, matching and conflicting request keys, no stop before approval, selected creation through the planner and stale skips after schedule and saved-place changes. The initial viewer test used an already removed membership and correctly got 404. Moving it before removal tested the active viewer’s 403 as intended.
- The original worker could publish an obsolete candidate after queue delay. Paused the worker, queued two drafts, verified a third hit the limit, changed a saved-place version and restarted. Both failed with PROPOSAL_STALE and zero operations. A successful run emitted the private pending hint on a local authenticated socket. Deleting its chat removed the otherwise orphaned notice and left the approved stop intact.
- Audit also found duplicate assistant creates, a retime edge case with no usable duration, and the CI browser setup stopping at migration 010. Duplicate edits and unrepresentable retimes now require clarification. CI applies numbered files only. Hosted execution remains unverified.

### Reproduction and regression evidence

- Node 26.13.1, installed dependencies and PG18 on loopback. Applied 001–012 to a fresh database, inserted a synthetic owner, KWD preference, JPY trip, consent and pending proposal, then applied 013. Custom dump and restore into a second new database preserved these fields and assistant source. Removing preferences cascaded to zero proposals. Repeated after the privacy trigger change.
- API npm run coverage after build with isolated TEST_DATABASE_URL passed 38/38, no skips, 97.86% measured lines. Mobile npm test passed 44/44 including lost generation response, retry with the same key, private thread recovery, empty selection and no send after close. Web npm test passed 3/3. All three type checks, lint, dependency boundaries, API and Next production builds passed. Money verification in a temporary directory passed 20,000 allocation, 20,000 settlement and 2,000 pipeline cases with byte-identical golden vectors.
- Native builds used offline Gradle arm64 Debug and unsigned generic iOS Debug via Voyage.xcworkspace. Both passed. Offline Expo export passed for both platforms. The builds preceded the final disclosure copy update. Mobile host tests and exports were repeated after that update. No installed Maestro executable or iOS simulator runtime was available for native UI verification.
- Playwright's default revisions were absent. Used cached Chromium shell 1259, Firefox 1586 and WebKit 2405 with one worker and a new database per engine. Initial Chromium 9/10 exposed intermittent lost focus after expanding expense history. Initial Firefox and WebKit passed 10/10. Replaced animation-frame timing with a commit-time ref and stabilised synthetic row IDs across refreshes. The regression now verifies the first newly revealed row after each of two expansions. Selected axe rules and 375 px reflow checks cover assistant review and the draft form.
- Final full Playwright regression on fresh 013 databases passed Chromium, Firefox and WebKit 10/10 each. Local mail queue warnings persisted outside SMTP fixtures. No live delivery evidence. The last shared copy change cf9f4bf lists saved place names and distinguishes private drafts from approved stops. After rebuilding Next, assistant and security tests passed 3/3 again on each engine, including the new disclosure assertion. Stopped the disposable PG18 instance.
- Documentation and traceability checks matched all 130 operations. OpenAPI and all 150 JSON examples passed. Local logs under .local/s13 are temporary. See [Product Backlog](../06-project-management/Product_Backlog.md) for human evaluation, live quality, release, accessibility, device and operational gates. No R4+ or hardening sprint was started.

## 2026-12-30 · Independent S12 audit

At 143cc37 an editor downgraded to viewer could replay a stored edit SSE response (200 instead of 403). Approval still enforced current permissions. A request for day 1 and day 2 silently cited day 1 alone. Both new tests failed before c35033b. After repair all 35 API tests passed on isolated PG18 through 012 with 97.81% measured lines, including history, stale, subset, concurrent decisions, role and removal cases.

> **Living document.** Phase 1 covers design artefacts. Later entries record implementation checks. Append the date, revision, environment, command, expected result, observed result, evidence and follow-up for each new run. Retain failures alongside subsequent runs.

## 1. Phase 1 — evidence inherited from 19–20 December 2026

The [Agile Logbook](../06-project-management/Agile_Logbook.md) records this work. The checks below were reviewed on 22 December without repeating the settled runs. Where a transcript is missing, the recorded summary is the limit of the evidence.

| Check | Working directory and command | Recorded result | Evidence and scope |
|---|---|---|---|
| PostgreSQL schema | From [ddl-verification](../02-architecture/ddl-verification/), `psql -f ../schema.sql` on an empty database | 32 tables loaded without error on PostgreSQL 16.16, pgvector 0.6.0, citext and pgcrypto | [Environment and run notes](../02-architecture/ddl-verification/README.md). No separate schema-load transcript retained. |
| Database invariants | Same directory, `psql -f ddl_tests.sql` | All 22 outcomes matched after a shared trigger referencing an absent column was corrected. Eight scenarios succeeded and fourteen prohibited operations were rejected as intended. | [Test input](../02-architecture/ddl-verification/ddl_tests.sql) and [captured output](../02-architecture/ddl-verification/ddl_test_output.txt). Compare each scenario with its expected result, not just the process exit code. |
| Money and settlements | From [reference-vectors](../04-engineering/reference-vectors/), `python3 verify_money_algorithms.py` | `PASS: 20000 allocation, 20000 settlement, 2000 pipeline randomised cases`. Snapshot review also confirmed byte-for-byte vector reproduction. | [Output](../04-engineering/reference-vectors/verify_output.txt) and [vectors](../04-engineering/reference-vectors/golden_vectors.json). TypeScript parity remains pending. |
| WCAG contrast | Original command and script unavailable. The recorded method uses WCAG 2.x relative luminance and (lighter + 0.05) / (darker + 0.05). | 57 final light/dark pairs meet their stated thresholds. The initial muted-on-Ivory measurement was 4.44:1. The design now restricts that token to Card and specifies stronger text on Ivory. | [Measured ratios and corrections](../05-design/Design_System.md). Palette evidence only. |
| OpenAPI 3.1 | `openapi-spec-validator docs/03-api/openapi.yaml` from root, version 0.9.0 | Exit 0, `docs/03-api/openapi.yaml: OK`, empty stderr. 128 operations across 96 paths. | [Validation transcript](../03-api/openapi-validation.txt) and [contract](../03-api/openapi.yaml). No running server was tested. |
| Mermaid rendering | `mmdc --version` returned 12.2.0. Per-block commands ran in `docs/02-architecture/diagrams/`. | 72/72 SVGs rendered. | Source, ordinal, command, version, exit status and streams in `../02-architecture/diagrams/render-log.jsonl`. |

### 1.1 Database reconciliation

| Expected and observed | Scenarios | Count |
|---|---|---|
| Success | T01, T07, T11, T13, T16, T19, T21, T22 | 8 |
| Rejection | T02, T03, T04, T05, T06, T08, T09, T10, T12, T14, T15, T17, T18, T20 | 14 |

[Database cases](Test_Cases.md#4-database-invariant-tests-executed-in-phase-1) retain their existing IDs. TC-DB-019 through TC-DB-022 backfill T01, T13, T16 and T19 respectively. The scenario column is the join key.

## 2. 22 December 2026 — continuation audit (prior to scope revision)

Run these commands from the blueprint root. Counts refer to source blocks, including repeated diagram types.

| Check | Command | Observed result |
|---|---|---|
| SVG rendering attempt | `python3 docs/02-architecture/diagrams/render.py` | Initial run exited 1. Browser launch failed for blocks 1–72 before parsing. Retry exited 0. 72/72 SVGs rendered. |
| Render environment | Same script and inputs on both passes | Puppeteer could not launch Chromium inside the Codex sandbox. The second pass succeeded in Terminal with Node 22.23.5 and mmdc 12.2.0. |
| Syntax | `python3 docs/02-architecture/diagrams/render.py` enumerates the same 72 source blocks. | All 72 passed the earlier syntax-only check. The CLI run is recorded separately above. |
| Traceability | `python3 tools/verification/check_documentation.py` | 112 functional requirements, 112 stories with acceptance criteria, 26 use cases, 43 non-functional requirements and 42 business rules. All listed test IDs resolve. The four test sections contain 280, 20, 43 and 22 cases respectively. The matrix covers all 128 operation IDs. The 32 SQL table names match the schema document. |
| Navigation | Same review command, resolving file paths, heading slugs and explicit anchors | After restoring the two missing targets and correcting fragment links, 552 internal Markdown links resolve. At that revision, 109 stories were scheduled and three were unscheduled. See §4 for the replacement scope. |
| Preliminary report | `pdftoppm -scale-to 485 -png docs/08-delivery/Preliminary_Report.pdf docs/08-delivery/p` and `pdftotext docs/08-delivery/Preliminary_Report.pdf -` | Six pages rendered and visually reviewed. Text extraction succeeded. |

| Mermaid type after roadmap replacement | Blocks |
|---|---|
| flowchart-v2 | 30 |
| er | 8 |
| sequence | 16 |
| stateDiagram | 10 |
| class | 8 |
| **Total** | **72** |

For a rendering recheck, enumerate the fenced Mermaid blocks in README, HANDOFF and all Markdown under docs in sorted path and source order. For each block save the unchanged body as a numbered input, run `mmdc -i block.mmd -o block.svg` with distinct filenames, and record source, ordinal, renderer version, exit status and SVG inspection. Confirm label legibility and clipping before closing this item.

## 3. Pending implementation evidence

The [matrix](../01-requirements/Requirements_Traceability_Matrix.md) links planned checks to constraints. No client, server, deployment, device sync run, load benchmark, penetration test, assistive-technology session or live model evaluation exists. The 22 SQL scenarios are the only executed cases in the catalogue. Record implementation outcomes against their own build and environment.

## 4. 22 December 2026 — revised release baseline

The current plan supersedes the sprint assignments in §2. Historical outcomes remain tied to the artefacts tested at that time.

| Check | Evidence | Result |
|---|---|---|
| Scope | `python3 tools/verification/check_documentation.py` | 32 R1 and 16 R2 stories make up the MVP. R3 adds 16. The other 48 are unscheduled improvements. All 112 stories and 365 test entries remain. |
| OpenAPI | `openapi-spec-validator docs/03-api/openapi.yaml`, version 0.9.0 | Exit 0. 128 operations on 96 paths. Earliest release labels agree with the traceability matrix. The refreshed transcript is in docs/03-api/openapi-validation.txt. |
| Sync envelopes | Draft 2020-12 validation against SyncOperation | Four valid examples accepted and ten invalid examples rejected. No server, replica or convergence tests ran. |
| Diagrams | Compare fenced bodies to the numbered inputs | The subsequent stabilization pass replaced the Gantt chart in block 72. See §5. |
| Database | Local `initdb` failed during shared memory allocation | The sandbox attempt stopped before testing. The successful Terminal run is recorded in §5. |

## 5. 22 December 2026 — stabilization

| Scope | Method | Observed result |
|---|---|---|
| Revised database | Temporary isolated cluster in Terminal, PostgreSQL 18.7 and pgvector 1.0.0. Full commands and outputs in `../02-architecture/ddl-verification/database-results-18.txt`. | Nine commands exited 0. Schema, fixture and integrity inputs matched this revision. 32 tables, eight successes and fourteen expected rejections. Rejection messages matched the original run. Vector query and zero-sum balances passed. |
| Additional integrity assertions | `integrity_checks.sql` after the scenarios | Six passed. See the verification directory README for coverage and reproduction. The revised constraints still need a run on the deployment version if it differs. |
| Roadmap | `mmdc -i 72.mmd -o 72.svg` in the diagrams directory, version 12.2.0 | Browser launch failed in the sandbox. Terminal returned 0 and appended record 146. The flowchart covers R1 through R4+ without assigning dates to deferred work. |
| API examples | `python3 tools/verification/check_api_examples.py` in the validator environment | Initial comparison found scalar UUIDs in approveProposal, applyDayOrder and optimizeDay. After wrapping them in arrays, all 149 JSON examples passed. This verifies example shapes only. |
| Cross-document checks | `python3 tools/verification/check_documentation.py` | Exit 0. 552 internal links resolved. All 112 stories reconcile with the release split, sprint assignments and acceptance criteria. The four test sections contain 280, 20, 43 and 22 entries. |

## 2026-12-23 — Sprint 1 identity review

The clean export of 6eebc48 passed frozen installation, lint, type checks, builds, `pnpm test` with PostgreSQL 18 and `pnpm exec playwright test` from apps/web. Node 24.24.0, pnpm 12.30.1, local Chromium headless build 1259 and a loopback SMTP inbox were used. A test key was initially encoded incorrectly, clean web type checks needed CSS declarations and the default browser executable was unavailable. Fixed the fixture, added declarations and supplied the installed Chromium path. Hosted CI targets PostgreSQL 16.

### ASVS 4.0 Level 2 review of authentication controls

This is a scoped engineering review against the [project security mapping](Security_Testing.md). See also [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/), [password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) and [recovery guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html). No certification is claimed.

| Area | Evidence and remaining work |
|---|---|
| V2.1 Passwords | The SRS requires 10–128 characters. The ASVS 4 minimum of 12 is an open discrepancy. The server checks the first 10,000 common dictionary entries and the email local part. Paste, autofill and password reveal are available. No remote breached-password service. |
| V2.2 Abuse controls | The suite compares missing-account and incorrect-password errors and checks that attempt six is blocked with Retry-After. A dummy Argon2 verification covers missing users. Timing equivalence has not been benchmarked. Registration deliberately reports duplicate email per contract. The API sees the proxy address for web IP limits. Review trusted ingress and load limits before deployment. |
| V2.3–2.5 Credential handling and recovery | Argon2id with 19 MiB, two passes and parallelism one. Tests cover hash format, email expiry, one-time consumption, generic reset requests, reset and immediate session revocation. SMTP is local development only. |
| V2.6–2.10 Additional authenticators | No MFA, hardware authenticator or recovery-code support. Email links confirm ownership and reset passwords. Revisit assurance before public release. |
| V3 Sessions | Replayed and simultaneous rotations, web cookie attributes, CSRF rejection, session listing, individual and global logout tested. Browser reload restores a session. The 14-minute scheduled renewal was not time-advanced in the browser. |
| V4–V6 Access, input and keys | Profile changes derive ownership from the session. Strict schemas reject email edits. Tests include altered JWT, incorrect audience, expiry and old-key overlap. Check deployed key storage separately. |
| V7 Logging, TC-XC-008 | API test captures console output and checks for seeded email, passwords, JWT, refresh cookie and mail tokens. Request summaries contain operation, status, elapsed time and generated request ID. External telemetry and infrastructure logs remain unaudited. |
| Web accessibility | Automated axe WCAG A/AA checks on login, registration and profile. Chromium covers email links, sign-out, reset, sign-in and mobile-width overflow. Manual assistive-technology review remains open. |

## 2026-12-23 — S0 and S1 regression audit

Audited 72a6e28 and retested fixes b6f8991 and 42d8aad. Local result: the tested flows pass. No push, hosted CI run, external email or deployment was performed.

| Finding | Evidence and disposition |
|---|---|
| Profile edits postponed renewal | With the Playwright clock advanced ten minutes before saving, no request arrived at minute 14. The timer now follows the credential and account ID. The regression checks for a successful renewal before reload. A late save also preserves the latest credential. |
| Database refusal produced 500 on identity requests | Reproduced using a disconnected PostgreSQL URL. The filter now maps temporary connection failures to 503 with Retry-After and a sanitized problem. Updated all 13 identity operations. The health fixture clears inherited database configuration before startup. |
| Development dependency alerts | The initial production audit was clear. Full pnpm audit reported two high and five moderate advisories in transitive domutils and semver. Replaced the test mail parser with postal-mime and aligned semver to 7.8.6. The full audit then reported zero known advisories. |
| Stale workspace output | An early browser run used a previous build without avatar input. Rebuilding reproduced the independent timer defect. A full frozen install also restored workspace links after filtered dependency changes. Always build before running Playwright. |

### Reproduction and results

- Node 24.24.0, pnpm 12.30.1 and isolated PostgreSQL 16.16. Exported Git HEAD to an empty directory. Frozen install, lint and boundaries, type checks, both production builds and `pnpm test` passed. Five API test cases passed with no skips. The identity test covers many endpoint assertions in one case.
- With a disposable TEST_DATABASE_URL set, run `AUDIT_TIMING=1 pnpm --filter @voyage/api coverage` after building. The API gate requires 80% line coverage. Loaded compiled modules reached 96.10% lines, 83.53% branches and 93.81% functions. The mail module reached 75.49% lines in this suite. The browser suite exercises SMTP separately. This measure excludes server bootstrap, unimported files and web code. It cannot establish whole-project or separate domain-layer coverage.
- An alternating first-failure sample on PostgreSQL 16 after two warm-up pairs measured median 71.0 ms unknown and 72.0 ms known, 12 samples each. Throttle state was cleared between pairs in the isolated test schema. This small local sample cannot establish timing equivalence under load.
- Applied the S1 SQL to the disposable database and ran the production browser flow with Chromium headless build 1259 and a loopback SMTP inbox. All six account screens passed the configured axe WCAG 2.0/2.1 A and AA rules. Checked forward keyboard focus from email through password recovery to password, mobile width, account creation, verification, edits, renewal, reload, sign-out and recovery. Full manual assistive technology and cross-browser reviews remain open.
- Repeated coverage and browser suites on PostgreSQL 18.7. During a separate live stop and restart, readiness went 200 → 503 → 200 and unauthenticated GET /v1/users/me went 401 → 503 → 401. Liveness was 200 during downtime. The first restart harness used a reserved zsh variable. The corrected run completed and stopped the temporary servers.
- Documentation verification, OpenAPI validation and API examples passed for the export (149 examples) and working copy (150 examples).
- Retained the SRS 10-character minimum. [ASVS 4.0.3 V2.1.1](https://github.com/OWASP/ASVS/blob/v4.0.3/4.0/en/0x11-V2-Authentication.md) specifies 12, so this remains a product policy decision. Earlier review gaps around proxy IP attribution, managed infrastructure, profile propagation and mobile remain open.

## 2026-12-23 — Password minimum and hosted CI

- Resolved the earlier ASVS 4.0.3 V2.1.1 minimum discrepancy for registration and reset. Consecutive ASCII spaces count once for the minimum and the original input is hashed unchanged. Existing passwords remain usable at login. No forced reset or full ASVS certification is implied.
- [Hosted Sprint checks on cea90c0](https://github.com/Amr3006/Voyage/actions/runs/51359272456) passed on the review branch. The run included PostgreSQL 16, API coverage, Chromium with a local test inbox, documentation and OpenAPI checks.
- The read-only deployment script passed on local production builds. Live staging and provider mail delivery remain unverified. Follow the [staging guide](../08-delivery/Deployment_Guide.md).

## 2026-12-24 — Local S3 at 8c745be

Node 24, PostgreSQL 18 on loopback, Chromium headless shell 1259. Used only disposable databases and local SMTP.

- `pnpm lint`, `pnpm typecheck`, `pnpm build` and `pnpm --filter @voyage/api coverage` passed. Ten API tests passed with 96.58% measured line coverage. TC-RT-001.3 measured 258 ms p95 from REST request start to the second socket hint over 20 sequential edits. This is a local latency check under light load.
- `pnpm exec playwright test` in apps/web passed all three tests on a fresh database. Two browser contexts exercised email verification, joining, live profile and role changes, editing, reconnect and removal. The removal assertion allows one second. Axe checked selected states. Inspected profile screenshots at 1280×1400 and 1920×880 and asserted map label bounds. A separate loopback Mailpit instance captured the invitation subject.
- The first contract run exposed a trip-only conflict schema. Added the member alternative. Earlier browser runs needed an explicit second browser context for axe and a role-based locator for the updated member name. Reusing one database for consecutive runs hit auth throttling. Reran with fresh databases and unchanged rate limits.
- A temporary Prisma project initially included an unrelated role SQL script, causing a cluster role collision. Repeating with only numbered migrations in a fresh database passed deploy, status and introspection. No hosted database was accessed.
- Documentation verification and OpenAPI validation passed. The committed API examples numbered 149 and the working documents had 150. Native assistive technology, mobile sync, historical ledger balances and production load remain unverified.

## 2026-12-24 — Local S4 at 847c750

Tested a clean Git archive on Node 24, pnpm 12.30.1, disposable PostgreSQL 18 and Chromium headless shell 1259. Ran offline frozen installation, lint and dependency boundaries, typecheck, build, pnpm test, migrations 001–004 and Playwright. All passed. The 12 API and three web unit tests covered time boundaries, order, concurrent moves, rebalance, version checks, role restrictions, place snapshots, duplicate provider IDs and restoration. Separate API coverage measured 97.15% lines. The clean 20-edit REST-to-socket run measured 260 ms p95.

Four browser tests passed. A viewer received a live itinerary addition. The planner scenario checked seven days plus Ideas, six pins, marker focus, keyboard and pointer movement, edits, deletion, undo, debounced search, shortlist creation, map context menu, narrow layout and selected axe checks. A local pan with 300 synthetic saved places recorded 60 animation callbacks per second for one second. This measures browser scheduling only. Physical device frame rate, mobile gestures and full screen reader operation remain unverified.

The initial drag check started offscreen after keyboard movement. Scrolling the timeline into view and asserting the active drop target fixed the test. A build using dynamic server package resolution failed to prerender town files. Declaring the package as a server external and importing it statically fixed the build. The Expo compatibility check used the installed module manifest, native prebuild without installation and Metro export for both platforms. No native executable was run.

The documentation checker, OpenAPI validator and 150 JSON examples passed. No hosted services were used to run the app or tests.

## 2026-12-25 — Sprint 5 mobile persistence

Baseline 5486053 passed lint and boundaries, typecheck, Turbo test, 12 API cases, three web unit cases and five Chromium scenarios including planner and loopback registration. Local PG18 clusters used new temporary directories with numbered migrations 001–004. Each regression cluster stopped after its run. No development or hosted database was used.

30ba67f introduced WAL and atomic storage. At 9ac3689 a clean Git archive on Node 24.24.0 and pnpm 12.30.1 passed offline frozen installation, lint, typecheck, build via Turbo test, 13 API, 11 mobile, three web unit and five Chromium tests. API coverage measured 97.18% lines. Node test coverage for apps/mobile/src/*.ts measured 94.34% lines, excluding native UI. The REST-to-socket sample measured 255 ms p95 over 20 local edits.

- OFF-001. The integration test imported real NestJS trips, members, places and itinerary data into SQLite. Paged import tests covered partial failure and preserving local edits. Three 500-item host reads including sort took 0.78–1.27 ms. Native screen render under 100 ms remains unmeasured.
- OFF-002. Child processes received SIGKILL at five trip creation and six confirmed item edit boundaries. Restart recovered the full old or new state. Tests also covered an aborting outbox trigger, account separation, version preservation, archived and viewer denial, stable IDs and coalescing a never-attempted stop. Four operation shapes passed the OpenAPI validator. Replay, dependency release and post-server-commit crash tests belong to S6.
- OFF-007. Tested global labels, three pending operations after restart, per-trip counts, failed operations, item flags and 16 contrast pairs. Mock vault tests covered single-flight rotation, lost replies, failed persistence, unauthorized refresh and offline logout. These tests do not certify platform key storage or live announcements.
- The public config response passed the existing OpenAPI harness. The documentation checker, OpenAPI validation and 150 JSON examples passed. System Python lacked PyYAML so the examples ran with the validator's Python environment.
- An initial integration run stalled because a subtest was attached to the outer suite while its parent was running. Stopped that test worker, attached the check to the active planner test and reran on an empty cluster. Early mobile type and lint failures from the TopoJSON import and an HTTP 204 return were corrected before the clean run.

Native prebuild without installation and Metro export succeeded for Android and iOS in the clean archive. No installed iOS simulator runtime was listed. Keep physical reference devices, Maestro, VoiceOver, TalkBack and frame timing open.

### S5 Android development client

The first arm64 build failed compiling expo-modules-core against the automatically resolved Worklets 0.15.0. Pinning Worklets 0.13.3 and Reanimated 4.7.1 per Expo's bundled manifest resolved the C++ error. The SDK manager catalog uses platforms;android-37.0. The debug APK built with `./gradlew assembleDebug -PreactNativeArchitectures=arm64-v8a --max-workers=3`. The corrected dependency set in 42d3d0e passed a second frozen offline clean install, lint, typecheck, build via test, all 27 API/mobile/web tests, five Chromium scenarios, both prebuilds and both Metro exports.

- Maestro 2.14.0 ran on a temporary Android 36 arm64 Pixel 6 emulator at 1080 × 2400. The test API used a separate PG18 cluster and synthetic login. SMTP was intentionally unavailable. The sign-in flow fetched a Kyoto trip, its Castle stop and Kyoto Station. A separate host HTTP smoke passed refresh, logout and a local offline edit with a mock vault.
- TC-OFF-001.1, TC-OFF-002.3 and TC-OFF-007.1. The committed offline flow created a trip, stop and place in airplane mode. After force-stop it reopened the dev client through Metro, showed three pending, restored the stop and displayed the per-trip count in Details. The count persisted on reconnect. Further checks reopened downloaded and newly created data in airplane mode, including the saved place. Visual inspection confirmed the regional map, marker, coordinates and pending text. After force-stop, a copy of the emulator SQLite files reported WAL, integrity ok, one provisional member and three ordered create operations with zero attempts.
- Airplane mode alone can leave the adb loopback tunnel available. Repeated cold start with API forwarding explicitly removed. The first run showed an unnecessary load error alongside cached data. Waiting for a positive network signal and hiding stale connection errors cleared this on retest. A dark system status bar style improved contrast. Metro remained reachable for loading the development bundle.
- Revoked the synthetic Android session from a second authorized session while the emulator was offline. On reconnect refresh returned 401 and the app showed sign-in. Logging back in with the same account restored three pending changes. Trip membership revocation and local removal require S6.
- The first offline logout assertion failed because the loopback connection still returned HTTP 204. With the test API stopped and the forwarding rule removed, Maestro verified the unconfirmed-revocation warning, force-stopped the app and confirmed that the signed-out client showed no trip data after restart. All temporary PostgreSQL clusters and the emulator were stopped.
- Final local rerun after the connectivity change passed lint, boundaries, typecheck, Turbo test, 13 API, 11 mobile, three web unit, five Chromium and both Metro exports. Offline Expo development mode warned about resolving manifest assets. Fonts and map rendered on Android. Verify icon and font packaging in release builds.

## 2026-12-26–27 · Sprint 6 local sync

Baseline 7a9734e on macOS, Node 26 and disposable PostgreSQL 18 passed 13 API, 11 mobile and 3 web unit checks. No hosted database was used. The sandbox denied PostgreSQL shared memory, so both temporary clusters were initialized outside the sandbox on loopback. Development data was excluded.

- d9665dd added API replay and reads. 7ba7b0a connected mobile. One regression still called importTrips after the cursor migration. It failed and was changed to use the new bootstrap while retaining the Sprint 5 assertions. The API suite then passed. The new SQLite/HTTP test lost the root reply after commit, retried the same operation, checked one owner, changed notes from another client, resolved an actual conflict, restored a deleted item, downgraded the editor and verified removal cleared seven SQLite tables. Another integration check exercised merged text, paginated pulls, future and compacted cursors, private conflicts, deletion and purge.
- At 8ffa3ae, npm run build and npm run coverage in apps/api with TEST_DATABASE_URL on the fresh port 56579 cluster passed 17 tests, 97.34% lines. This includes malformed and oversized batch checks, authorization, replay isolation, 89/91-day tombstone tests and 31-day operation expiry. The seeded in-memory simulator exercised 10,000 title/notes schedules with 3–5 replicas. It tests a model using the shared merge policy. It does not simulate the full transport or SQLite implementation.
- At 8ffa3ae, Node test coverage on apps/mobile/test/*.test.mjs passed 21 tests, 90.07% lines for src/*.ts excluding UI. Cases include process kills during acknowledgement, expiry, retry jitter, v1 migration, recovery export/import, snapshot rollback, duplicate after a newer edit, malformed operation isolation and notes-only conflicts. Three web unit tests, lint, dependency boundaries, all TypeScript projects and both offline Expo exports passed. The frozen offline lockfile-only check passed. No fresh dependency installation was attempted.
- During the 7ba7b0a milestone, the production web build and five Chromium tests passed with migrations through 005. Android Gradle offline arm64 assembleDebug and unsigned generic iOS Debug workspace build succeeded with existing caches. Native debug builds use Metro. The offline development server warned about manifest assets. A temporary Expo launch with both offline and localhost flags failed, then succeeded with EXPO_OFFLINE in the environment. SMTP was deliberately unavailable for the device tests.
- Android API 36 disposable Pixel 6 emulator, adb UI Automator, local HTTP, Metro over USB. Registered via the form, removed API forwarding, enabled airplane mode, created Aswan, Temple and Island, force-stopped and reopened with three pending. After forwarding was restored and airplane mode disabled, PostgreSQL reached seq 4 with one owner, one item and one place in 2.27 seconds. The app showed Synced and Upcoming. This is one local sample. For a second trip a SQL fixture granted editor membership. The owner removed the editor via HTTP while the emulator had an offline edit. After reconnect the shared trip disappeared with an access notice, the unrelated trip remained and PostgreSQL had zero rejected item inserts. The host test separately verified table cleanup. A concurrent offline/HTTP notes edit showed Mine and Theirs. Keep mine saved the selected text at version 3. These device runs preceded the final UI and retry refinements in 8ffa3ae.
- Open checks include rerunning the final UI on native devices, physical iOS, real corruption and backup failure, process termination at every network boundary, long partitions, large-trip timing, accessibility and full security matrix. The 24-hour soak, hosted CI and deployment are outside local verification. Financial integration starts in S7. No release sign-off.

Documentation consistency, OpenAPI validation and all 150 JSON examples passed on December 27. The prior test environment was gone after session reset. The final process check found only the new temporary PG18 cluster among Sprint 6 services. It stopped cleanly.

## 2026-12-27 — Sprint 6 audit and Sprint 7 local checks

- S6 baseline at ce942be passed 17 API, 21 SQLite/mobile and three web units. a65ce4a fixed the oversized-request response before controller dispatch and normalized replay keys. The API rerun included a body over 1 MiB.
- 237eeae through e600890 on macOS with disposable PostgreSQL 18, migrations through 006. API build and coverage passed 20 tests, 97.65% API lines. Node tests cover 20,000 generated cases, rounding and allocation vectors, split trigger rollback, SQL versus domain balances, role restrictions, removed payers, stale edits, grouped money conflicts, restore and audit. The initial stale-edit response failed contract validation until Expense was added to Problem.current.
- SQLite plus real HTTP dropped the root reply and verified one confirmed owner, expense list entry, paid amount, delete, restore and eight-table revocation. Mobile Node coverage passed 25 tests, 90.73% of src TypeScript lines, excluding UI. Includes recovery, injected outbox failure, disjoint rebase and a remote currency change. This does not establish on-device process-death recovery for financial records.
- Production web build, three web units, type checks, lint and dependency boundaries passed. Playwright initially flagged balance contrast. Scoped the sidebar styles to keep balances legible and visible at narrow widths. All five Chromium scenarios then passed including axe on the percentage form, create, edit, delete and restore.
- Android arm64 Debug and unsigned generic iOS Debug compiled with cached native tools before the final JS refinements. Expo exported both final bundles offline. No S7 device UI run or cross-engine vector parity claim.
- Offline frozen lockfile-only policy verification stopped on missing registry metadata. Reused local npm artifacts for fast-check and pure-rand. Temporary cached metadata advanced verification to a missing postal-mime record. Clean install, CI, device accessibility, cap races, broader failure injection, large-ledger performance, all conflict choices and the full TC-XC-013 matrix remain open. No hosted services or development database used.
- Documentation consistency, OpenAPI validation and all 150 JSON examples passed locally.

## 2026-12-27 — Sprint 7 audit at 3381acc

- Re-ran the API build and coverage against disposable PostgreSQL 18. The first extended run encountered a one-second invitation revocation timeout and HTTP 429 during pagination after earlier scenarios shared the IP quota. Scoped socket cleanup to the invitation test and started the load case with a fresh rate window in the isolated schema. Production limits are unchanged. The independent invitation rerun passed. Intermittent timing remains a follow-up.
- Final API coverage passed 20 tests at 97.66% lines. Verified one winner for two actors at 4,999 live expenses, a clear validation error for the loser, one audit event, reconciled spend and 5,000 distinct rows across 50 pages. Verified stale and expired restore failures, former payer reassignment and the four split methods. SQLite to HTTP lost a trip reply and two expense replies. Three identical expense dispatches produced one charge.
- Mobile Node coverage passed 27 tests at 91.75% non-UI lines. SIGKILL at five SQLite acknowledgement boundaries verified pending status, replay and edit gating until confirmed data. Form tests covered participant removal, payer reselection and a currency change while editing. Three web units and five Chromium cases passed, including all split controls, invalid totals, lifecycle and axe.
- Lint, dependency boundaries, mobile type checking, production web build, both Expo exports, Android arm64 offline Debug and unsigned iOS Debug builds passed. No physical-device UI or timing claims. The cluster was stopped. Earlier clean-install and device follow-ups remain open.

## 2026-12-27 — Sprint 8 local settlement verification

Revisions 755600b, da8ca53 and dcf5638 on macOS. Used disposable PostgreSQL 18 databases with migrations 001 through 007. No remote Git operation or hosted service.

- API build and coverage passed 24 tests with 97.72% lines. TC-SET-001.1–2 matched the reference plans and checked 20,000 seeded settlement cases alongside 20,000 allocation cases. TC-SET-002/003 covered creation, immediate receipt, pending exclusion, actor and terminal matrix, stale versions, idempotency, a lost payment reply, a competing offline decision, concurrent confirm/cancel, paging, summary and domain parity, immutable SQL fields, archive and removal. The race produced one terminal write and one stale response.
- Mobile TypeScript and 29 Node tests passed with 93.11% non-UI lines. Checked queued payments across SQLite reopen, account export/import, confirmed-only effects, decision validation, duplicate prevention and purge. Offline Expo exports for both platforms, cached Gradle arm64 assembleDebug and unsigned generic-device Xcode Debug build passed. No S8 physical-device run.
- Production web build, three web unit tests, lint and dependency boundaries passed. Initial Playwright run passed the two-traveller journey but exhausted the shared IP rate window during planner and registration. Added pacing using RateLimit headers with unchanged production limits. All five final scenarios passed. TC-SET-003.3 checked a 20 EUR ferry expense, a 10 EUR suggestion, pending balances, explicit confirmation, payer notice and zero balance. Axe scans covered the modal and comparison table. Enter, Escape and focus return passed at 375 × 780 with reduced motion. Screenshot review caught overlapping buttons. Scoped footer and section rules and added a button-to-field geometry assertion. Inspected regenerated payment-mobile.png and payment-pending.png under apps/web/test-results. These local artifacts are overwritten on the next browser run.
- TC-XC-015 local rehearsal used pg_dump -Fc on a disposable browser fixture piped to pg_restore --exit-on-error --no-owner into a new empty database. Verified a single active owner per live trip, ran check_expense_ledger on two live expenses, started the restored API on loopback, logged into the fixture, verified a confirmed payment and cleared balances, and pulled with a cursor 100 ahead. The response requested resync. This checks a logical backup, not scheduled production recovery.
- TC-XC-014 partial smoke test on the restored API used 500 joined Socket.IO clients, one test account and distinct device IDs. Served 150 GETs across summary, balances, settlements, suggestions and expenses at 20 ms intervals. All clients stayed connected. Elapsed 2,985 ms and p95 6 ms. No writes, soak, reconnect storm or reference-container performance claim.
- Offline frozen lockfile-only policy verification passed twice with pnpm 12.30.1. This supersedes the previous missing-metadata result for this workspace. A clean install remains unverified. Documentation checks, OpenAPI validation and 150 examples passed. Open physical accessibility, cross-engine money parity and deployment-grade testing remain in HANDOFF.md.

## 2026-12-27 · S8.5 baseline before interface changes

At 91a62c1, fresh loopback PG18 on 55885 with numbered migrations 001–007 and separate databases per suite. Existing builds passed 24 API tests, 29 mobile host tests, 3 web units and 5 Chromium journeys including settlement decisions, planner, invitations and selected axe checks. Local ignored evidence in .local/s85/before.log and .local/s85/before/ (nine screenshots). Android API 36 debug login loaded behind the Expo developer menu (.local/s85/android.png). Recapture unobstructed before changing native UI. No iOS visual or physical device verification this session. Prior open issues remain open.

## 2026-12-28 · S8.5 Alpine White local review

Web and shared system 772f6e2, native journal 2e9dfcf, planner and history 565b172, sync sheet ca5b33f. Local evidence resides in the ignored .local/s85 folder. Open index.html or extract Voyage-S85.zip. The 32 images include ten before/after pairs. Verified local image decoding and page width at 375 and 1366px. Numeric IDs and the red avatar belong to fixtures. Expo overlays can appear in Android development captures.

| Check | Evidence and scope |
|---|---|
| S8 baseline and redesign | Disposable PG18 on 55885, numbered migrations through 007. Before and after logs show 24 API, 29 mobile host and 3 web unit checks passing per run. They include allocation, permissions, confirmed settlements, replay, revocation, interrupted writes and persistence. Mobile suite repeated after safe-area changes. |
| Web | Next production build and six Chromium journeys passed. Selected axe scans, password keyboard sequence, 320/768/1024px account reflow with 24px controls, reduced motion, 375px map jumps, settlement dialogs, 300 saved pins and focus after expanding 26 simulated expense entries. The initial trip dialog contrast failure during fade was fixed by keeping text opaque. |
| Additional engines | Used installed Firefox 1586 and WebKit 2405 by explicit executable path because the configured revisions were absent. Three selected checks each passed on fresh databases including account and trip lifecycle, numeric loopback registration and narrow reflow. WebKit on macOS needed Option-Tab to include buttons. One WebKit post-registration reload failed on a reused database. Fresh run passed, cause unconfirmed. Do not infer Safari or full cross-engine coverage. |
| Android API 36 | On a disposable Pixel 6 with the development APK and loopback Metro, signed in, disabled API forwarding and enabled airplane mode. Created Alpine Pass and Glacier Walk. Two edits survived force-stop and restart. Restored forwarding and network. Synced and checked one trip and one stop in PG. Reviewed the trip, offline map, ledger and enlarged text. The first native cover used its intrinsic height and obscured fields. Explicit responsive sizing corrected this. |
| Conflict and recovery | Changed stop notes from a second authenticated session while the emulator was offline. Reconnected, observed a conflict, restarted the test environment and compared both notes at Android font scale 1.6. Adjusted safe-area containment and keyboard behavior. Saved combined text, verified no pending changes and checked the resulting note in PG at version 3. This does not exercise corrupt database recovery. |
| Engineering | Lint, dependency boundaries, all workspace type checks, documentation checker, OpenAPI and 150 examples passed. Android arm64 Debug and unsigned generic iOS Debug compiled. Separate Android and iOS offline Expo exports passed. Repeated native builds and exports after sheet changes. An initial Expo all-platform export selected an unused web target without react-native-web. Web uses Next. Offline Metro warned about unresolved manifest assets. Review icons and release fonts on device. |

Remaining review covers physical devices, actual iOS rendering, VoiceOver, TalkBack, complete WCAG checks, long translated strings, device offline settlements, rejected/expired conflict permutations, role changes, synced removal, sustained large-ledger load and clean-install CI. S8 release gates, earlier invitation timing concerns and historical open items remain. No production deployment or external mail test. Temporary services stopped and test emulator removed.

## 2026-12-28 · S8.5 follow-up audit at a3507f3

Rebuilt API and production web locally using installed dependencies. Dedicated PG18 test cluster on port 55885 with fresh databases and numbered migrations through 007. Baseline at ceb3d02 passed 24 API, 29 mobile host, 3 web unit and 6 Chromium journeys. No native source changed in this audit.

A 72-character display name escaped the fixed-height header at 320 and 375px on all five tested screens. A selected filter also inherited the inactive hover fill, clearing a failed search lost keyboard focus, and the creator could receive a misleading member-joined notice for their own membership. Fixed these in the web workspace. View the ten local before/after captures in .local/s85/audit.html.

- Final Chromium run passed all seven journeys including the collaboration and settlement path. The new reflow.spec.cjs also passed in installed WebKit and Firefox. Verified trips, creation dialog, overview, day planner and expense form at 320, 375, 721, 781, 981 and 1280px. Checked selected filter hover, reset focus, trip creation notice and disable/re-enable behavior across disconnection. Browser logs in .local/s85/checked85.log, lastwebkit85.log and lastfirefox85.log.
- Lint, boundaries, client type checks, documentation validation, OpenAPI and 150 examples passed. Used local Next and Playwright executables and loopback config overrides because temporary pnpm was absent. No external email delivery. The isolated reflow run had no SMTP server and logged mail queue unavailability. The full account journey used its local SMTP fixture.
- No iOS Simulator runtime was installed. Device, screen-reader, full WCAG and earlier acceptance items remain open. Native builds and Android emulator evidence are from the prior S8.5 review.

## 2026-12-28 · Signed-in web profile

Replaced the shared authentication view with a dedicated Profile component. The first Chromium pass exposed an avatar sizing conflict and help text that changed the accessible Avatar URL label. Removed the legacy sizing rule, linked the instructions with aria-describedby and reran the audit.

Reviewed local profile renders at 320, 390, 768, 1280 and 1920px. Verified the cover overlaps the avatar without clipping, the form fits each viewport and keyboard focus lands on the profile heading. Production Next build, lint, boundaries, web type checks, documentation checks and all seven Chromium journeys passed. Coverage includes selected axe scans, verification, avatar replacement and fallback, editing, renewal, persistence, sign-out and return to trips. Subsequently extended the reflow test with a 72-character profile name at 320px and passed it in installed Chromium, Firefox and WebKit. The separate reflow fixtures used no live mail service. Evidence in .local/s85/profile/ and profile*86.log. No native change or new native acceptance claim.

## 2026-12-28 · S0–8.5 local closure audit

[Story decisions and blockers](MVP_Closure.md). Started at f858dd2 with only the unrelated untracked script. Source milestones b49c9ed, b67c05c, 2f27a5b and 4f81152. Local macOS, Node 26.13.1, cached pnpm 12.30.1, disposable PostgreSQL 18 on loopback 56483 with numbered SQL 001–007. Fresh databases per suite. No development or Neon data used. Evidence under ignored .local/closure is local and temporary.

| Check | Result | Evidence and limits |
|---|---|---|
| Clean installation | Pass | First clean typecheck missed JPEG declarations before Next generated next-env. Added images.d.ts. Independent Git archive of 4f81152 outside workspace passed pnpm install --offline --frozen-lockfile, pnpm typecheck (3), pnpm build (2). No approval changes for expo-sqlite or skills scripts. Native builds used existing dependencies. |
| Structure | Pass | npm run lint, 45 API modules, 175 dependencies, no violations. pnpm typecheck passed. |
| API | Pass | npm --prefix apps/api run coverage passed 24, measured compiled lines 97.66%. Corrected an initial duplicate test variable. Added stale membership hint and uppercase room coverage. Mixed-case cursor now yields an upsert and aliases fail 422. 20 REST-to-hint samples p95 259 ms. |
| Host | Pass | npm --prefix apps/mobile test passed 29 and npm --prefix apps/web test passed 3. Includes SIGKILL, rollback, restart and recovery. API suite includes 10,000 seeded sync schedules, golden money and settlement properties. |
| Browser | Pass | Playwright test --workers=1 with installed headless Chromium 1259, Firefox 1586 and WebKit 2405 passed 7 each. First default Firefox/WebKit launches lacked pinned binaries. Firefox was interrupted during shutdown. Fresh reruns used explicit cached paths. Firefox and WebKit preceded final cursor-only fix. Chromium reran after it. Earlier intermittent invitation timing and reused-DB WebKit issue remain on watch. SMTP fixture shutdown logged mail queue warnings. |
| UI and timing | Partial | Reviewed Chromium dashboard, profile, map, payment and 320px screenshots including wizard and expenses. No obvious clipping in samples. Selected axe, motion, keyboard and six-width reflow checks passed. 300 mock pins yielded 60/45/60 animation callbacks per second in Chromium/Firefox/WebKit and 25 in a busy earlier Chromium run. These are not frame delivery measurements. |
| Android | Partial | Offline Gradle arm64 assembleDebug and API 36 disposable Pixel 6 install passed. Viewed sign-in, empty state, new trip, pending itinerary and synced list. Signed in locally, removed API reverse and enabled airplane mode. Created Coast and two stops, observed three pending before and after force-stop. Restored reverse and connectivity. After five seconds SQL showed one trip, one owner and two stops. Metro remained available. Offline manifest asset warning persists. See pending.png, restart.png and reconnected.png. |
| iOS | Partial | Unsigned generic iOS Debug xcodebuild with installed workspace and Pods passed. Offline Expo exports passed for both platforms. No available simulator or physical acceptance run. |
| Restore | Pass, limited | pg_dump -Fc and pg_restore -e into empty restored database preserved one trip, seven items and one expense. No owner violations. check_expense_ledger passed. Prior confirmed payment drill remains separate. |
| Contracts | Pass | Documentation checker compares story text, release and sprint mappings, test references and closure results. OpenAPI validation and 150 JSON examples passed. |

The first contract note interrupted the standard operation heading layout. Moved it below Access and reran validation. Test services stopped and disposable AVD removed. No hosted CI, push or deployment. Global gates remain open as detailed in the audit.

## 2026-12-29 · S8.6 local verification

Start 579fbcc. Planning 46d712b, web sessions fabb985, settlement policy 557cb24, native workflows and recovery 390328d. [MVP closure](MVP_Closure.md) now records 32 local principal passes and 16 partial. No new stories. S9 paused.

- Used cached dependencies and isolated PostgreSQL 18 databases on loopback 56483 with SQL 001–007. No persistent development DB, Neon, hosted CI, deployment or remote Git. Local logs and synthetic screenshots are ignored under .local/closure.
- npm run lint and dependency checks passed (45 API modules, 175 dependencies). pnpm typecheck passed all three apps. Next production build passed. API coverage passed 24 with 97.66% compiled lines and local REST-to-hint p95 258 ms over 20 writes. Mobile host 31 and web unit 3 passed. The extended HTTP test initially assumed the rescued stop was first after adding a dated stop. Corrected the assertion to use its ID.
- Playwright with cached Chromium 1259 passed all eight journeys. The security scenario also passed with Firefox 1586 and WebKit 2405. It exercised two contexts, independent revocation and global sign-out, a 320px width check and selected axe rules. Reviewed the expanded narrow screenshot. No claim of immediate erasure of cached pixels in another tab. The server denies the revoked session, and reload requires login. Temporary SMTP fixture shutdown still produces intermittent mail queue warnings.
- Viewer payee decisions use the same actor check for REST and replay. Chromium verified viewer rejection without expense, payment creation or cancellation controls. API tests covered non-payee denial, cancellation denial, archive, confirmation via replay and duplicate replay. The permission unit matrix now covers all 13 shared action names. Cross-product endpoint coverage remains open.
- Offline Android arm64 Debug and unsigned generic iOS Debug builds passed. Initial native view typing was corrected. No installed iOS simulator. The API 36 disposable Pixel 6 became unresponsive and was restarted. On the emulator, initial drag could scroll the parent. Locking scroll at handle press fixed it. With airplane mode enabled and API forwarding removed, dragged Cafe from third to first, used Move down to place it second, then force-stopped and reopened through Metro. Two pending moves survived. After reconnect the UI and PostgreSQL agreed on Harbour, Cafe, Tower with versions 1, 3, 1. See drag86.png, controls86.png, restart86.png and synced86.png. Native builds preceded the final JS gesture correction. Final offline Expo exports passed for Android and iOS. Manifest asset warnings persist in development.
- Host SQLite tests cover move rollback, pending create dependency, anchor validation, snapshot rebase, restart, role loss and day changes. A damaged disposable SQLite copy failed closed. Simulated storage exhaustion rolled back import and retry restored the original queue. This exercise used a previously readable backup. On-device backup failure and corruption handling remain open.
- Local HTTP smoke on four synthetic trips for one user scheduled 50 requests/s for four seconds. 160 summary GETs had 4.93 ms p95 and 40 versioned description PATCHes had 5.88 ms p95 with no failures. No reference-container or sustained-load conclusion. Host SQLite reads and sort for 500 items took 0.71–2.36 ms, excluding rendering.
- Documentation cross-check, OpenAPI validator and all 150 JSON examples passed. Keep prior checks for hardware, assistive technology, security boundaries, release builds, reference performance, long recovery, operational sign-off and hosted verification open.

## 2026-12-29 · Independent S8.6 audit at b20d1ed

Sprint 9 remains on hold. The mobile move projection assumes every stored itinerary position is a valid fractional key. The API explicitly supports legacy plain-string positions by normalizing the affected day when it cannot generate a key. Two disposable host SQLite checks reproduced the mobile failure:

- Seed positions `1`, `2` and `3`, then move the third stop before the second. The client throws `invalid order key head: 1` and queues zero operations.
- Queue a move between valid fractional keys, then apply a replacement snapshot with numeric strings at the destination. The same projection throws during snapshot import. The transaction keeps the previous cursor and queued move, so retrying the same snapshot encounters the same failure.

The existing restart and snapshot tests use valid fractional keys and pass. Verify legacy and tied keys on both the enqueue and snapshot paths before reconsidering Sprint 9. Keep prior release gates open.


### Repair and re-audit

Mobile uses the server's destination-day rekeying rule for invalid, tied or overlong intermediate keys. The host regression verifies one queued move, correct ordering and cursor advancement across replacement snapshots for legacy and tied keys. All 32 mobile host tests, mobile type checking and lint passed. S9 development authorized. Physical device checks remain open.


## 2026-12-29 · Sprint 9 local review following 67f5c40

Disposable PostgreSQL 18 on loopback with migrations 001–007. The API build and 24 tests passed with 97.87% compiled line coverage. The Next production build, lint and boundaries, three web unit tests, documentation checks, OpenAPI and 150 JSON examples passed.

- AUTH-003 and AUTH-005 used ephemeral signing keys and local JWKS. Verified issuer, audience, expiry, signature, nonce, unverified email rejection, matching by subject, explicit linking, unlinking and last-method protection. A mocked token endpoint checked the verifier and redirect allow-list. The browser test intercepts the redirect and simulates the session response. Live provider and native sign-in UI remain open.
- USR-004 verifies a shared owner is blocked, retries retain the deadline, cancellation works, and a backdated account is processed by the same erasure function as the hourly job. Solo trips, credentials and devices were removed. Shared memberships retained their IDs and became Former member. A disabled anonymous user row preserves historical author foreign keys. The test advances database dates. Physical device caches, backups and a real 14-day wait remain unverified.
- AUD-001 validates transactional actor and target IDs, metadata limited to the new role, and no extra record on invitation retry or failed role change. The retention job removes records after 12 months. Export and AI approval events depend on those future features.
- Initial failures included an obsolete ledger audit count, the missing blocked-trip shape in Problem.current and a test IP quota exhausted by the additional deletion request. Scoped the assertion to include the removal event, documented the envelope and moved the blocking check to the identity fixture. The first browser run passed eight of nine. A room eviction overwrote the trip deletion success notice, so the client now ignores that late hint for the deleted ID.
- Rebuilt the app and reran all nine Chromium journeys on a fresh database. All passed including account deletion scheduling, cancellation after reload and simulated Google redirect. The local SMTP fixture still logged a mail queue warning. All three uncached type checks passed. Disposable services stopped.

## 2026-12-29 · Independent review of e39e13f

Rebuilt on loopback PG18, 001–007. All 24 API tests passed before and after the fixes. Added simultaneous exchange, repeated native credential, late cancellation, erasure audit, itinerary deletion and 13-month retention assertions. The old fixture accepted token replay. Successful links and exchanges now atomically consume a nonce digest for longer than the maximum token age. Tightened audience and provider error handling, aligned identity lock order, and prevented cancellation after the grace period. Added missing deletion events in the mutating transaction. Mobile now supports scheduling, cancellation and unlinking plus a tested native credential exchange boundary. Mobile typecheck and 33 host tests passed, as did lint and boundaries.

Native Google acquisition is missing from the mobile build. The local dependency set has no Google provider SDK. Real Google client registration, live JWKS, physical accessibility and cache erasure, backup expiry and hosted operations are unverified. These limits prevent full release acceptance. Browser runner uses the installed Next executable and explicit local Chromium 1259 because pnpm and Chromium 1260 were absent.

## 2026-12-29 · Sprint 9 follow-up and Sprint 10 local verification

Reviewed e39e13f through 416481b and browser fixture c77ee53 on macOS. Used synthetic identities, local signing keys, temporary PostgreSQL 18 databases and isolated SQLite clients. No live provider or development database was used.

| Area | Expected behavior and observed evidence |
| --- | --- |
| AUTH-003, AUTH-005 | Signed fixture tests exercised audience, nonce, replay, session issuance, link-required responses and last-method protection. Simulated browser callback checked S256 and state cleanup. Mobile credential exchange is tested at the adapter boundary. Native credential acquisition and sign-in/link UI are missing. |
| USR-004, AUD-001 | Tightened the cancellation deadline, ownership rechecks and lock ordering. Scrubbed invitation email from cached responses and added missing removal and erasure events. Local tests cover grace, anonymization, transaction rollback and retention. Backup expiry remains an operational check. |
| NOT-001 | Script markup remained inert. Disjoint updates merged, concurrent body changes required a decision and stale version writes were rejected. |
| CHK-001 | Two SQLite replicas checked the same item through HTTP replay and converged with empty queues and no conflict. Tested invalid parents and assignees, tombstones and revoked access. Fixed delayed checkbox feedback with rollback on failure. |
| MAP-003 | Located stops produced an ordered line and mode estimates. Direct segments do not follow roads. Navigation accuracy is unverified. |
| NTF-001 | Checked recipient isolation, inbox badge, read-all, mute preferences and offline read replay. Concurrent limit tests exposed a recipient foreign-key deadlock. A weaker row lock preserving key access and a membership recheck resolved it. |
| EXP-003 | Manual fallback, currency exponents, rounding, split conservation and restore checks passed. Migration 010 prevents interpreting deleted expenses in a changed base currency. Local quotes are synthetic. |

### Regression evidence

- Applied numbered migrations 001–010 to fresh databases. Upgraded a populated disposable 007 copy with 008–010 and preserved two expenses totalling 3,200 minor units. A separate custom-format dump and restore retained three planning rows, two notifications and fourteen audit rows with zero base split discrepancies.
- npm run lint passed including dependency checks. API, web and mobile type checks passed. API and Next production builds passed. API coverage reported 25 passing tests and 98.10% compiled line coverage. Web unit tests passed 3/3 and mobile host tests passed 37/37.
- The reference Python verifier passed 20,000 allocation, 20,000 settlement and 2,000 pipeline cases. Generated vectors matched the repository file byte for byte.
- Offline Android arm64 Debug and unsigned generic iOS Debug builds passed. Expo exported both platforms. Physical devices, assistive technology and signed distribution remain unverified.
- Playwright ran with one worker and cached browser executables. Chromium and Firefox passed 9/9 each. WebKit initially passed 8/9 because intercepted 302 responses are unsupported. Changed only the simulated provider to use page navigation. The focused OAuth journey then passed in all three engines. A full WebKit rerun on a fresh database passed 9/9. Selected browser states include axe, narrow layouts and reduced motion. Loopback mail fixture shutdown produced queue warnings.
- OpenAPI validation, 150 JSON examples and documentation checks passed. Real Google registration, keys and redirect configuration, live FX sourcing, street routing data and prior pilot gates remain open. Sprint 11 has not started.

## 2026-12-29 · Independent Sprint 10 audit and Sprint 11 local checks

Started from f48f815 with only the unrelated untracked deletion utility. Baseline API 25/25 on disposable loopback PostgreSQL 18. No development data, hosted databases, remote Git or paid providers used.

| Scope | Evidence and limits |
|---|---|
| NOT-001 | Replayed create, duplicate, stale edits, conflicts, delete and restore. Inert Markdown corpus passed. A trailing slash could cause the notes handler to select lists. 0948e0f corrected dispatch and added an HTTP regression. |
| CHK-001 | Reproduced HTTP 500 by giving two items the same position and inserting after the first. d0f3691 splits the tied run under the trip lock and publishes updated versions. 0948e0f aligns SQLite ordering with server ID ties. Concurrent checked values converged. |
| MAP-003 | Two equatorial stops one degree apart produced a 111,195 m leg. Web showed the day line. Straight segments and assumed speeds remain estimates. Street navigation needs both a routing adapter and licensed graph or service. |
| NTF-001 | Verified recipient isolation, mute, badge, read-all, offline read replay and revocation. Browser mail fixtures reported queue warnings during shutdown. External delivery remains untested. |
| EXP-003 | Explicit rates, missing-quote fallback, JPY 12,000 to USD 80.40, half-even KWD conversion, split conservation and restore checks passed. The local quote table requires supplied data. Automatic sourcing needs an ingestion adapter and approved feed. |
| AUTH-003/005 | Synthetic signed token and simulated browser exchange, session vault and linking checks passed. 03766da adds conditional mobile actions, cancellation and nonce tests. No VoyageGoogle platform module is bundled. Native credential acquisition still needs SDK integration, client registration and device verification. |
| AI-001 | Both flags and account consent gate admission. Disabled status and reserved AI routes reject requests. Integration instrumentation observed zero evaluator calls before admission. Consent upsert initially returned 500 due to ambiguous personalization column. Qualified the stored value and reran. Profile controls passed at 320px with axe. Mobile uses online-only consent without an outbox. |
| AI-011 | With a 64-token allowance two concurrent checks produced one success and one 429. Verified separate user budget, request cap, UTC rollover fixture, runtime stop, fallback, both providers down, planning access during outage, timeout, circuit recovery and six attempts including failure. Fixed the initial loop which counted successful replies only. |
| AI-012 | Local fixture v1, zero cost. 150 generated combinations of five sources, six hostile strings and five invalid tool shapes, plus 40 synthetic privacy cases passed. No raw text enters context. Hostile note remained unchanged. Audit contained a fixed tool label and digest. These are deterministic boundary tests. Assistant retrieval, live model quality and human red-team review remain unevaluated. |

### Final local evidence

- Fresh numbered migrations 001–011. A separate populated 010 upgrade preserved JPY and default-off consent. Custom dump and restore retained one 64-unit request. Preference deletion removed usage and audit rows.
- API 29/29, mobile host 40/40, web unit 3/3. Lint and dependency boundaries passed. All three type checks, API build and Next production build passed. Random money verifier passed 20,000 allocation, 20,000 settlement and 2,000 pipeline cases with byte-identical vectors.
- Chromium, Firefox and WebKit passed 9/9 each with separate disposable databases. Repeated both security journeys on each engine against the final API and migration. Browser checks cover selected accessibility states only.
- Android arm64 Debug and unsigned generic iOS Debug built. Expo all-platform export tried an unsupported React Native web target. Explicit Android and iOS exports passed, including after the last SQLite ordering change. Native builds preceded that JS-only change. The web client uses Next. No physical-device, signed distribution or screen-reader claim.
- OpenAPI validated, 150 JSON examples passed. Added checkAiSafety and updated the documentation invariant to 129 operations, still matching the matrix and contract indexes. Earlier pilot, hosted CI, retention, load and accessibility gates remain open. Ready for local S12 planning only. No S12 implementation.

## 2026-12-30 · Sprint 12 local implementation and audit

The initial baseline at ce5d6ac passed 29 API tests. The owner pushed through planning e0f6f1d during implementation. API ae4ddd0, clients 4a1289d and hardening 9c0232e were committed locally. UC-20 and the authorization matrix allow members to ask questions, so conversation creation now permits viewers. Edit and approval paths retain editor and owner checks.

| Story | Local evidence | Limits |
|---|---|---|
| AI-003 | Private history, membership removal, scoped answers, day and title search, cited stops, SSE replay and fragmented UTF-8. All 100 generated day queries cited the expected fixture. | Grammar-based simulation. Responses are assembled before streaming. Live latency, language quality and device announcements remain open. |
| AI-004 | 100 supported edit examples and 20 ambiguous cases passed. The Tuesday morning move produced one proposal. Verified no version change before approval, strict tool schemas, six-step limit, inert note content, unknown references and viewer denial. | No live inference, generation, document access or financial tools. |
| AI-005 | Verified partial selection, mixed and entirely stale targets, empty approval, rejection, 24-hour expiry, role changes, concurrent retries and unchanged unselected items. Normal mutations publish sync changes. | Physical-device races and extended load remain open. |

### Findings and repairs

- A shared-client regression reproduced an old proposal remaining visible after switching conversations. Explicitly cleared the proposal, selection, cursor and conversation ID. Added browser verification after deletion and a host regression for switching chats.
- Added message replay through both client IDs and HTTP keys and stable approval retry keys. The parser rejects competing first-position moves. The adapter receives only counts and a clarification flag. Invalid references are rejected. Quota exhaustion and outages pause sending while history remains accessible.
- The local upgrade from populated 011 to 012 and custom dump/restore preserved JPY, consent and 64 usage units. Removing the restored preferences cleared the synthetic conversation, message and proposal. The production retention schedule and backup expiry remain unverified.

### Regression evidence

- API 34/34, mobile host 43/43, web unit 3/3. Lint, dependency boundaries, all application type checks, API and Next production builds passed. Money verification passed 20,000 allocation, 20,000 settlement and 2,000 pipeline cases with matching vectors.
- Chromium, Firefox and WebKit passed 10/10 each on separate fresh databases. After final hardening and a session interruption, rebuilt the API and web client, repeated API and web unit tests, and reran the assistant and security journeys on all three engines. Each passed 3/3. The browser journey includes a 375px proposal check and selected axe rules. Local mail queue warnings recurred.
- Offline Android arm64 Debug, unsigned generic iOS Debug and both native exports passed. Mobile chat has host and build evidence. Physical devices, signed distribution and assistive technology remain unverified.
- See Product_Backlog for remaining follow-ups. S13 planning can proceed separately. No S13 implementation or release approval.

- Final documentation checks matched 130 OpenAPI operations to the matrix, found no broken local links and validated the specification and all 150 JSON examples.
