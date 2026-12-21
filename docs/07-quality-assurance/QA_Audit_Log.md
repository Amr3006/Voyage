# QA Audit Log

> **Living document.** Phase 1 covers design artefacts. Application behaviour, security, accessibility and performance remain unverified. Append the date, revision, environment, command, expected result, observed result, evidence and follow-up for each new run. Retain failures alongside subsequent runs.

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
