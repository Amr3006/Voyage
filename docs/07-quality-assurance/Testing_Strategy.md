# Testing Strategy

> Run applicable checks as each story enters scope. The catalogue includes deferred features. R2 requires offline and ledger evidence, R3 adds AI safety and R4+ adds file, extraction and search checks.

> **Status:** Proposed strategy. See [MVP closure](MVP_Closure.md) for current application runs. The only tests executed in Phase 1 are the PostgreSQL DDL invariant tests and the money-algorithm property script (see [QA_Audit_Log.md](QA_Audit_Log.md)). Test cases: [Test_Cases.md](Test_Cases.md); criteria: [Acceptance_Criteria.md](Acceptance_Criteria.md).

## 1. Objectives

Prove the product-defining guarantees — no lost offline writes, convergent sync, exact money, correct authorisation, safe AI — rather than chase coverage numbers; keep feedback fast (unit < 1 minute, PR pipeline < 15 minutes); make every requirement traceable to tests.

## 2. Test pyramid and tooling

| Level | Scope | Tools | Runs |
|---|---|---|---|
| Unit | Pure domain, shared packages, reducers, validators, hooks | Jest 30, fast-check (properties), golden vectors | Every commit/PR |
| Component | React and RN components in isolation with states | React Testing Library, React Native Testing Library | PR |
| Integration | Use cases + repositories against real PostgreSQL; controllers via Supertest; adapters via contract tests | Jest, Supertest, Testcontainers (PG + pgvector), recorded provider fixtures | PR |
| Contract | API ↔ `openapi.yaml`; Zod ↔ OpenAPI; entity schemas ↔ Prisma/Drizzle | Schemathesis, Spectral, parity tests | PR + nightly fuzz |
| End-to-end web | Critical journeys, two-browser realtime | Playwright | PR (smoke), nightly (full) |
| End-to-end mobile | Offline flows, drag reorder, documents, deep links | Maestro (local CLI) on iOS simulator + Android emulator | Nightly + release |
| Property/simulation | Sync convergence, money, ordering | fast-check, custom simulator | PR (short seeds), nightly (≥ 10,000 schedules) |
| Security | Authorisation matrix, abuse cases, ZAP baseline, secret/dependency scanning | Jest suites, OWASP ZAP, gitleaks, OSV | PR + weekly |
| Accessibility | axe, keyboard, screen-reader scripts | axe-core/Playwright, manual | PR (axe), release (manual) |
| Performance | API load, web vitals, device profiling | k6, Lighthouse CI, platform profilers | Nightly (API/web), release (device) |
| AI evaluation | Schema validity, grounding, injection, extraction accuracy | Eval harness (fixtures in CI, live nightly) | PR (fixtures), nightly/pre-release (live) |
| Database | Constraints, triggers, migrations, drift | Testcontainers + SQL suite (T01–T22 seed), `prisma migrate diff` | PR |
| Mutation | Test quality of money, sync, permissions packages | Stryker (verify version/compat) | Weekly |

## 3. Principles

1. **Test behaviour at the right level.** Rules live in pure packages (fast, exhaustive); integration tests prove wiring and SQL; e2e covers a few journeys, not every branch.
2. **Real PostgreSQL, not mocks, for anything touching constraints, locks or SQL.**
3. **Deterministic by construction.** Injected clock, id generator, random seed (printed on failure); no sleeps — await conditions.
4. **Every defect gets a regression test** at the lowest feasible level.
5. **Fakes for every port** (mail, push, geo, FX, storage, AI); contract tests keep fakes honest.
6. **Never claim what was not run.** Results are recorded only from real runs (QA_Audit_Log).

## 4. Environments and data

| Environment | Data | Notes |
|---|---|---|
| Unit/CI | In-memory + Testcontainers; factories (`buildTrip`, `buildExpense`) | Each test owns its data; transactions rolled back or per-test schemas |
| Local/dev | Seed generator creating realistic trips (Kyoto, Lisbon), members, expenses in JPY/EUR/USD, conflicts | Deterministic seed |
| Staging | Synthetic only; production data never copied | Resettable |
| Fixtures | `golden_vectors.json`, recorded AI/provider responses, receipt/booking sample set, injection corpus | Versioned; licences/consent recorded |

## 5. Coverage and quality gates

- Line coverage: domain ≥ 90%, application ≥ 80%, overall ≥ 75% (NFR-MNT-001) — gates, but secondary to property/mutation results on `money`, `sync-protocol`, `permissions` (mutation score target ≥ 90%).
- Zero boundary violations/cycles; zero serious/critical axe issues; zero high/critical vulnerabilities; OpenAPI diff shows no unapproved breaking change; flaky tests quarantined within 24 h and fixed within a sprint.

## 6. Traceability

Each test file/describe carries the TC id (`TC-EXP-002.1`) and requirement id in its name; CI script `check-traceability` fails if an RTM test id has no test, or a test references an unknown id. The RTM and Test_Cases are regenerated from the registry.

## 7. Offline/sync-specific strategy

- **Simulator:** deterministic multi-replica model with fault injection (drop, duplicate, delay, reorder, partition, restart); invariants: convergence, no lost accepted write, idempotency, monotonic cursors, tombstone propagation, authorisation respected.
- **Protocol tests:** table-driven merge tests from the policy table (every entity × field class × concurrent/non-concurrent × deleted).
- **Client crash tests:** kill at each step of the write and push paths.
- **Network chaos in e2e:** Maestro toggling airplane mode; toxiproxy-style latency/drop in integration.
- **Long-run soak:** 24 h randomised against staging before R2.

## 8. Money-specific strategy

Golden vectors on all runtimes; property tests (sum invariants, order independence, bounded error); DB parity (SQL-derived vs domain balances); mutation testing; UI tests for exponent handling (JPY, KWD); localisation tests for number parsing (comma/dot decimals, Arabic-Indic digits).

## 9. Manual and exploratory testing

Charters per release: first-run experience, two-device collaboration, flaky network on a real phone, low-battery/low-storage, background/foreground transitions, deep links and invitations, RTL pseudo-locale, large text, document upload on cellular. Findings logged as defects with severity.

## 10. Defect management

Severity: S1 data loss/security/ledger error (stop-ship), S2 core flow broken, S3 degraded, S4 cosmetic. SLA targets (solo): S1 same day, S2 within the sprint. Each S1/S2 gets a regression test and a logbook entry.

## 11. Release testing checklist

CI green; nightly simulator ≥ 10,000 seeds; Maestro offline suite on both platforms; manual SR scripts; security checklist; performance run against budgets; migration rehearsal on a staging copy; backup/restore drill (TC-XC-015); store-review checklist.

## 12. Exit and reporting

Test results are recorded per run in QA_Audit_Log (date, commit, environment, pass/fail counts, notable failures, links to artefacts). Percentages are never reported without the underlying counts.
