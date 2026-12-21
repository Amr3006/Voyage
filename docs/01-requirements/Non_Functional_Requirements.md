# Non-Functional Requirements

> Apply each quality gate from the first release exposing the relevant capability. Cross-cutting controls apply from R1. File checks begin with R4+ uploads, AI checks with R3 and mobile sync checks with R2. Deferral never permits an unprotected interface.

> Targets are **proposed and unmeasured** in Phase 1. Each is verifiable by the method listed; measured results will be recorded in the QA documents only after they are actually obtained.

## Performance

| ID | Requirement | Verification | Priority | Test case |
|---|---|---|---|---|
| NFR-PERF-001 | API read p95 <= 300 ms and write p95 <= 500 ms at 50 requests/s on the reference deployment (excluding AI and provider-proxied calls). | k6 load test in CI nightly (target, unmeasured) | MVP | TC-NFR-PERF-001 |
| NFR-PERF-002 | Mobile cold start to interactive trip list <= 2.5 s on the reference mid-range device with 20 trips cached. | Maestro + Flashlight-style trace (target, unmeasured) | MVP | TC-NFR-PERF-002 |
| NFR-PERF-003 | Any local-data screen renders <= 100 ms after navigation for a trip with 500 items. | React Profiler benchmark test | MVP | TC-NFR-PERF-003 |
| NFR-PERF-004 | Realtime change hint reaches connected members <= 2 s p95 after commit. | Socket latency histogram + Playwright two-client test | MVP | TC-NFR-PERF-004 |
| NFR-PERF-005 | Sync pull of 1,000 changes completes <= 3 s on a simulated 4G profile. | Integration benchmark | MVP | TC-NFR-PERF-005 |
| NFR-PERF-006 | Web Core Web Vitals at p75: LCP <= 2.5 s, INP <= 200 ms, CLS <= 0.1 (landing and app shell). | Lighthouse CI budgets + RUM | MVP | TC-NFR-PERF-006 |
| NFR-PERF-007 | Map pans and zooms at >= 55 fps with 300 markers on the reference device. | Device profiling | MVP | TC-NFR-PERF-007 |
| NFR-PERF-008 | AI assistant first token <= 3 s p95 (excluding provider outages). | OTel span metrics | Flagship | TC-NFR-PERF-008 |

## Reliability

| ID | Requirement | Verification | Priority | Test case |
|---|---|---|---|---|
| NFR-REL-001 | API monthly availability target 99.5% (best effort on free tier; no SLA promised). | Uptime probe + SLO dashboard | MVP | TC-NFR-REL-001 |
| NFR-REL-002 | Recovery objectives: RPO <= 24 h and RTO <= 4 h on free tier (nightly logical backup to object storage); RPO <= 5 min with provider PITR if upgraded. | Quarterly restore drill | MVP | TC-NFR-REL-002 |
| NFR-REL-003 | Zero loss of locally accepted offline writes across app kill, crash or reboot. | Crash-injection tests | MVP | TC-NFR-REL-003 |
| NFR-REL-004 | Eventual convergence: after all operations are delivered, every replica holds identical state for every entity. | Property-based simulation of N clients with random partitions | MVP | TC-NFR-REL-004 |
| NFR-REL-005 | Provider outages (maps, FX, AI, email, push) degrade only the dependent feature; core planning and ledger remain usable. | Fault-injection integration tests | MVP | TC-NFR-REL-005 |

## Security

| ID | Requirement | Verification | Priority | Test case |
|---|---|---|---|---|
| NFR-SEC-001 | API targets OWASP ASVS 4.0 Level 2 for authentication, session, access control, validation and API verification. | ASVS checklist review in QA_Audit_Log | MVP | TC-NFR-SEC-001 |
| NFR-SEC-002 | Passwords hashed with argon2id (memory >= 19 MiB, iterations >= 2, parallelism 1 as OWASP minimum, tuned upward on production hardware). | Unit test + config review | MVP | TC-NFR-SEC-002 |
| NFR-SEC-003 | TLS 1.2+ only, HSTS, secure headers (CSP, frame-ancestors, nosniff), CORS allow-list. | Automated header scan | MVP | TC-NFR-SEC-003 |
| NFR-SEC-004 | No secrets in the repository or logs; secret scanning in CI; all secrets via environment/secret manager. | gitleaks in CI | MVP | TC-NFR-SEC-004 |
| NFR-SEC-005 | Rate limiting on all endpoints with stricter limits on authentication, invitations preview, geo proxy and AI. | Integration tests | MVP | TC-NFR-SEC-005 |
| NFR-SEC-006 | Dependencies scanned for known vulnerabilities on every PR and weekly; critical findings block release. | OSV-Scanner/npm audit + Dependabot | MVP | TC-NFR-SEC-006 |
| NFR-SEC-007 | Authorisation is deny-by-default and uniformly enforced across REST, sync, WebSocket and AI tools by one policy module. | Exhaustive matrix tests | MVP | TC-NFR-SEC-007 |
| NFR-SEC-008 | Document blobs are private, served only through 5-minute signed URLs; sensitive documents only to their uploader. | Security tests | Improvement | TC-NFR-SEC-008 |
| NFR-SEC-009 | Logs, traces and error reports contain no passwords, tokens, document contents, prompts or full email addresses. | Redaction unit tests + log review | MVP | TC-NFR-SEC-009 |
| NFR-SEC-010 | Outbound fetches (provider calls, webhooks) use allow-listed hosts and block private address ranges (SSRF defence). | Security tests | MVP | TC-NFR-SEC-010 |

## Privacy

| ID | Requirement | Verification | Priority | Test case |
|---|---|---|---|---|
| NFR-PRV-001 | Data export and deletion fulfilled within the stated windows (24 h export, 14-day grace + 30-day purge). | Integration tests + purge job audit | Flagship | TC-NFR-PRV-001 |
| NFR-PRV-002 | Only the minimum necessary trip context is sent to AI providers; sensitive documents and personal identifiers are never sent. | Context-builder unit tests + injection corpus | Flagship | TC-NFR-PRV-002 |
| NFR-PRV-003 | Published retention schedule per data class (see Data_Privacy_and_Retention). | Doc review + purge tests | MVP | TC-NFR-PRV-003 |

## Accessibility

| ID | Requirement | Verification | Priority | Test case |
|---|---|---|---|---|
| NFR-A11Y-001 | WCAG 2.2 Level AA for core flows on web and mobile. | axe-core, manual screen-reader scripts | MVP | TC-NFR-A11Y-001 |
| NFR-A11Y-002 | Touch targets >= 44x44 pt (iOS) / 48x48 dp (Android); focus visible; text scalable to 200% without loss. | Design lint + manual | MVP | TC-NFR-A11Y-002 |
| NFR-A11Y-003 | All motion respects reduced-motion settings; no information conveyed by colour alone. | Visual tests | MVP | TC-NFR-A11Y-003 |

## Maintainability

| ID | Requirement | Verification | Priority | Test case |
|---|---|---|---|---|
| NFR-MNT-001 | Coverage gates: domain >= 90%, application >= 80%, overall >= 75% lines; mutation testing on money and sync packages. | Jest coverage + Stryker | MVP | TC-NFR-MNT-001 |
| NFR-MNT-002 | Zero module-boundary and dependency-direction violations; zero circular dependencies. | dependency-cruiser in CI | MVP | TC-NFR-MNT-002 |
| NFR-MNT-003 | Breaking API changes are detected in CI by diffing openapi.yaml; breaking changes require a new major version. | OpenAPI diff in CI | MVP | TC-NFR-MNT-003 |
| NFR-MNT-004 | Every significant architectural decision has an ADR; docs and code change together. | PR checklist | MVP | TC-NFR-MNT-004 |

## Scalability

| ID | Requirement | Verification | Priority | Test case |
|---|---|---|---|---|
| NFR-SCL-001 | Reference capacity target: 5,000 MAU, 500 concurrent WebSocket connections and 50 req/s on a single API instance. | Load test (unmeasured target) | MVP | TC-NFR-SCL-001 |
| NFR-SCL-002 | Hard limits: 30 members, 2,000 items, 5,000 expenses, 1,000 places, 500 documents per trip. | Server validation tests | MVP | TC-NFR-SCL-002 |
| NFR-SCL-003 | A documented horizontal path exists (Redis adapter for Socket.IO, read replicas, queue workers) without changing module boundaries. | Architecture review | Flagship | TC-NFR-SCL-003 |

## Observability

| ID | Requirement | Verification | Priority | Test case |
|---|---|---|---|---|
| NFR-OBS-001 | Every request/operation carries a trace and request id across API, jobs and AI calls; RED metrics per module. | OTel integration test | MVP | TC-NFR-OBS-001 |
| NFR-OBS-002 | SLO dashboards and alerts for availability, latency, sync failure rate and AI error rate. | Runbook review | MVP | TC-NFR-OBS-002 |

## Compatibility

| ID | Requirement | Verification | Priority | Test case |
|---|---|---|---|---|
| NFR-CMP-001 | Web: last two versions of Chrome, Edge, Firefox, Safari. Mobile: iOS and Android versions supported by Expo SDK 58 (verify in Sprint 0). | Device matrix | MVP | TC-NFR-CMP-001 |

## Data integrity

| ID | Requirement | Verification | Priority | Test case |
|---|---|---|---|---|
| NFR-DAT-001 | Ledger invariants (split sums, single owner, sensitive-document rules) are enforced in the database as well as in the domain. | PostgreSQL 18.7 DDL checks passed. Domain tests pending. See QA_Audit_Log. | MVP | TC-NFR-DAT-001 |
| NFR-DAT-002 | All monetary arithmetic uses integers (minor units) with documented rounding; floating point is forbidden for money. | Lint rule + unit tests | MVP | TC-NFR-DAT-002 |

## Cost

| ID | Requirement | Verification | Priority | Test case |
|---|---|---|---|---|
| NFR-COST-001 | MVP runs on free tiers; every paid or limited component is listed in the cost register (Technology_Stack §Cost register) before adoption. | Doc review | MVP | TC-NFR-COST-001 |

## Localisation

| ID | Requirement | Verification | Priority | Test case |
|---|---|---|---|---|
| NFR-I18N-001 | No hard-coded user-facing strings; Intl for dates, numbers and currency; RTL-safe layout properties. | Lint + pseudo-locale test | MVP | TC-NFR-I18N-001 |

## Reference device and environment profiles

- **Reference mid-range phone (to be fixed in S4):** a 3–4-year-old mid-tier Android device and the oldest iPhone supported by Expo SDK 58.
- **Reference server:** a single 0.5 vCPU / 512 MB container behind TLS with a free-tier PostgreSQL; numbers are re-based when the real hosting choice is made.
- **Network profiles:** Fast 4G (9 Mbps / 170 ms RTT), Slow 3G (400 kbps / 400 ms), offline.

## Cost register pointer

Free-tier assumptions and unavoidable costs (Apple Developer Program, domain) are listed in [Technology_Stack.md](../02-architecture/Technology_Stack.md#3-cost-register).
