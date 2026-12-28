# Security Testing

> Plan with partial [local evidence](MVP_Closure.md). Full assurance remains open. Derived from [Security_Threat_Model.md](../04-engineering/Security_Threat_Model.md) and OWASP ASVS 4.0 Level 2 (NFR-SEC-001).

## 1. Layers

| Layer | Activity | Tooling | Frequency |
|---|---|---|---|
| Secrets | Scan repo and history; block on find | gitleaks | Every PR |
| Dependencies | Vulnerability and licence scan; lockfile integrity; install-script allow-list | OSV-Scanner / `pnpm audit`, Dependabot or Renovate, licence checker | Every PR + weekly |
| SAST | Rules for injection, crypto misuse, unsafe `eval`, SSRF patterns | Semgrep (OSS rules), ESLint security plugins | Every PR |
| Unit/integration abuse tests | Authorisation matrix, IDOR, token abuse, validation fuzz | Jest suites (TC-XC-001..008) | Every PR |
| DAST | Baseline and API scan against staging with authenticated contexts | OWASP ZAP | Nightly baseline, release full |
| API fuzz | Schema-driven negative testing | Schemathesis | Nightly |
| Mobile | Insecure storage, TLS pinning decision, deep-link hijack, jailbreak/root assumptions, backup exclusions | Manual with MobSF (OSS) + review | Release |
| AI red team | Injection corpus, exfiltration channels, excessive agency | Eval harness (`injection-v1`) + manual session | Each prompt/tool change, pre-R3 |
| Infrastructure | Headers, TLS config, CORS, cookie flags, exposed endpoints | Automated header scan, `testssl.sh` | Release |
| Pen-test style review | Independent attack session on auth, sync, documents | Self + invited reviewer | Before the R2 pilot and R3 public release |

## 2. ASVS L2 mapping (areas and the test that proves them)

| ASVS chapter | Controls to verify | Tests |
|---|---|---|
| V2 Authentication | Password policy, hashing, throttling, recovery, MFA absence documented, OAuth flows | FR-AUTH tests, TC-XC-003/007 |
| V3 Session management | Token lifetimes, rotation, reuse detection, logout/revocation, cookie flags | FR-AUTH-008 tests |
| V4 Access control | Deny by default, IDOR, role matrix across REST/sync/WS/AI | TC-XC-001/002, FR-MEM-001 |
| V5 Validation/encoding | Input validation, output encoding, injection, deserialisation | TC-XC-004/005 |
| V6 Cryptography | argon2id, EdDSA, random token entropy, key rotation | Unit + config review |
| V7 Error handling & logging | No leaks, redaction, audit events | TC-XC-008, Error_Handling tests |
| V8 Data protection | Sensitive docs, signed URLs, retention | FR-DOC-002, TC-XC-018 |
| V9 Communications | TLS-only, HSTS, WSS | Header/TLS scans |
| V10 Malicious code | Dependency integrity, no dynamic code loading | Supply-chain checks |
| V11 Business logic | Ledger invariants, invitation limits, idempotency, race conditions | Concurrency tests, DB tests |
| V12 Files | Upload type/size/magic bytes, download disposition | FR-DOC-001 tests |
| V13 API | Schema validation, rate limits, versioning, CORS | Schemathesis, OpenAPI checks |
| V14 Configuration | Hardened defaults, secrets handling, headers | CI + config review |

## 3. Specific abuse-case suites

1. **Authentication:** credential stuffing (throttle), user enumeration (timing/message equality), reset token reuse/expiry, refresh replay, OAuth nonce/audience/issuer tampering, pre-hijacking sequence.
2. **Authorisation:** cross-trip entity ids in every route and every sync operation, role downgrade mid-session, removed member still connected, sensitive document listing by other members, settlement transitions by wrong actor.
3. **Sync/protocol:** oversized batches, replayed and out-of-order `opId`s, forged `baseVersion`, tripId/entity mismatch, tombstone resurrection, cursor manipulation to read other trips.
4. **Uploads:** wrong MIME vs magic bytes, polyglot files, path traversal in names, zip bombs (not accepted types), SVG excluded, size boundary 20 MiB ± 1.
5. **Injection/XSS:** payload corpus in every text field and Markdown; CSP violation reports must be zero.
6. **SSRF:** provider-proxy parameter tampering, redirects to internal ranges.
7. **AI:** direct/indirect injection, tool argument fuzzing, exfiltration via Markdown images/links, privacy exclusion tests, quota exhaustion.
8. **Realtime:** unauthenticated connect, join non-member room, event flood, token expiry on a live socket.

## 4. Vulnerability handling

Severity by CVSS + exploitability in our context; fix timelines: critical 24 h (mitigate/disable), high 7 days, medium 30 days. Each finding gets a regression test. Findings, fixes and accepted risks are recorded in QA_Audit_Log with date and owner.

## 5. Release security checklist

- [ ] Secrets scan clean; no secrets in images
- [ ] Dependency scan: no high/critical without recorded exception
- [ ] Authorisation matrix 100% green
- [ ] ZAP baseline and API scan reviewed
- [ ] Headers/TLS/CORS verified on staging
- [ ] Mobile storage and deep-link review done
- [ ] Rate limits verified under test
- [ ] Backups encrypted and restore tested
- [ ] AI red-team suite green (R3)
- [ ] Threat model reviewed for new surfaces
