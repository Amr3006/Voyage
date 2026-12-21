# Security Threat Model

> Method: STRIDE over the data-flow diagram below, plus abuse cases for the product's distinctive risks (sync, ledger, invitations, AI). Targets OWASP ASVS L2 (NFR-SEC-001). Status: design-stage model; mitigations are *planned*, none are implemented or tested yet.

## 1. Assets

| Asset | Sensitivity | Notes |
|---|---|---|
| Credentials, refresh tokens | Critical | Account takeover |
| Travel documents (passport, visa, insurance, tickets) | Critical/High | Identity data; physical-safety implications (itinerary reveals absence from home) |
| Itinerary, bookings, location data | High | Stalking/burglary risk |
| Ledger and settlements | High | Integrity and fairness |
| Personal data (email, name, preferences) | Medium | GDPR scope |
| AI prompts/context | High | Third-party disclosure risk |
| Availability of sync | Medium | Trip-day usability |

## 2. Data-flow and trust boundaries

```mermaid
flowchart LR
  subgraph TB1["Untrusted: user devices and networks"]
    APPM["Mobile app"]
    APPW["Browser"]
  end
  subgraph TB2["Voyage-operated"]
    WEBH["Next.js edge"]
    API["NestJS API"]
    DB[("PostgreSQL")]
    OBJ[("Object storage")]
  end
  subgraph TB3["Third parties"]
    IDP["OIDC providers"]
    LLM["LLM provider"]
    GEO["Geo providers"]
    MAIL["E-mail / Push"]
  end
  APPM -- "TLS, bearer" --> API
  APPW -- "TLS, cookie+CSRF" --> WEBH
  WEBH -- "TLS proxy" --> API
  API --> DB
  API -- "presigned URLs" --> OBJ
  APPM -- "presigned PUT/GET" --> OBJ
  API --> IDP
  API --> LLM
  API --> GEO
  API --> MAIL
```

## 3. STRIDE analysis

| # | Threat | Category | Target | Mitigation (planned) | Residual risk |
|---|---|---|---|---|---|
| T1 | Credential stuffing / brute force | S | `/auth/login` | Throttling per account+IP, argon2id cost, breached-password list, new-device e-mail | Low–Med |
| T2 | Stolen refresh token reuse | S/E | `/auth/refresh` | Rotation + family revocation on reuse, SecureStore/HttpOnly storage | Low |
| T3 | Forged/replayed OIDC token | S | OAuth exchange | Signature, iss, aud, exp, nonce/PKCE checks; JWKS cache with refresh | Low |
| T4 | Account pre-hijacking / OAuth e-mail takeover | S | Linking | No auto-merge; verified e-mail only; link from authenticated session | Low |
| T5 | IDOR across trips | E/I | All `/trips/{id}/…` | Per-request membership lookup; 404 for non-members; exhaustive matrix test | Low |
| T6 | Role escalation via sync/AI/WebSocket paths | E | Mutation kernel | One policy module for all channels; effective actor = approver | Low |
| T7 | Tampering with money client-side | T | Expenses | Server recomputes shares/base amounts; DB deferred triggers; ignore client shares | Low |
| T8 | Replay/duplication of operations | T | Sync | `opId` idempotency, `If-Match`, version checks | Low |
| T9 | Invitation token guessing/leak | S/I | Invitations | 256-bit tokens hashed at rest, rate-limited preview, email binding, revocation, max uses | Low |
| T10 | Unauthorized document access | I | Documents/blobs | Private bucket, 5-min signed URLs after authz check, sensitive docs uploader-only, short TTL | Low–Med (URL sharing within TTL) |
| T11 | Malicious file upload | T/D | Upload | Allow-list MIME, magic-byte verification, size cap, no server-side rendering of user files in MVP, download with `Content-Disposition: attachment` and `nosniff` | Med (malware scanning deferred) |
| T12 | Stored XSS (titles, notes, names) | T/E | Web UI | Output encoding, Markdown sanitiser, CSP (no inline scripts, nonces), Trusted Types where supported | Low |
| T13 | CSRF on cookie endpoints | T | Refresh/logout | Custom header + Origin check + SameSite | Low |
| T14 | SSRF via provider proxies or URL fields | I/E | Geo/AI/fetch | Fixed provider hosts, no user-supplied URLs fetched, block private ranges, redirects disabled | Low |
| T15 | Prompt injection via trip content/documents/place data | T/E/I | AI | Untrusted delimiting, no write tools without approval, validated args, grounded ids, no network tools, output not auto-rendered with remote images/links | Med (inherent to LLMs) |
| T16 | Data exfiltration through AI output (markdown images/links) | I | AI UI | Render AI text as plain/limited Markdown; strip remote images; link warnings | Low |
| T17 | Sensitive data sent to LLM provider | I | AI | Context builder excludes sensitive docs/identifiers; opt-in; provider data-use terms reviewed; kill switch | Med (provider trust) |
| T18 | Denial of wallet via AI abuse | D | AI endpoints | Per-user daily budget, step cap, request size caps, global kill switch | Low |
| T19 | Sync flood / huge batches | D | `/sync/push` | Batch ≤ 100 ops / 1 MiB, per-user rate limits, bounded work per op | Low |
| T20 | WebSocket abuse / unauthenticated connect | D/S | Gateway | Auth on handshake, per-connection rate limit, max rooms per socket, payload caps | Low |
| T21 | Information leakage in errors/logs | I | All | Problem+JSON without stack traces; log redaction; no PII in traces | Low |
| T22 | Dependency compromise (npm supply chain) | T | Build | Lockfile, pinned versions, 14-day-old releases policy for new versions, OSV/Dependabot, `pnpm` script allow-list, provenance review for new deps | Med |
| T23 | Secrets leakage | I | Repo/CI | gitleaks, secret manager, no secrets in images, least-privilege CI tokens | Low |
| T24 | Local device theft (offline data) | I | Mobile | OS file protection, SecureStore for tokens, optional SQLCipher + biometric gate for sensitive documents, remote-wipe via revocation on next sync | Med (offline data on a compromised unlocked device) |
| T25 | Repudiation of destructive actions | R | Ledger/members | Audit events (actor, target, timestamp), tombstones with restore | Low |
| T26 | Enumeration of users via invitations/search | I | Invitations | Constant-shape responses, rate limits, no user search endpoint | Low |
| T27 | Backup exposure | I | Backups | Encrypted at rest by provider; dump encrypted client-side before upload | Low–Med |
| T28 | Timing/side channels on login | I | Auth | Dummy hash for unknown users; constant-time compare | Low |

## 4. Abuse cases (misuse stories)

1. *"I was removed from the trip but still see updates."* → Membership revoked immediately on REST, sync (`revoked`), sockets; local purge; tests FR-MEM-003/FR-OFF-009.
2. *"I craft a sync operation for another trip's entity id."* → Operation tripId must match the entity's trip; membership checked per op; rejected `NOT_FOUND`.
3. *"I replay an old settlement confirmation."* → State machine rejects transitions from terminal states; `opId` replay returns the original result.
4. *"A collaborator hides an instruction in a place description to make the assistant delete the itinerary."* → AI cannot delete; only propose; the proposal diff shows deletions prominently; grounded validation; approval required.
5. *"I upload a passport and ask the AI to summarise it."* → Sensitive kind refused for AI; context builder excludes; extraction endpoint returns `FORBIDDEN`.
6. *"I send 1M-op batches."* → Size limits; `BATCH_TOO_LARGE`.

## 5. Security requirements derived

NFR-SEC-001..010 and NFR-PRV-001..003 (see [Non_Functional_Requirements.md](../01-requirements/Non_Functional_Requirements.md)). Verification plan: [Security_Testing.md](../07-quality-assurance/Security_Testing.md).

## 6. Residual risks accepted for MVP

- No malware scanning of uploads (files are never rendered server-side and are served as attachments).
- Third-party LLM data handling depends on provider terms; AI is opt-in with a clear disclosure.
- Free-tier hosting has no formal SLA or advanced DDoS protection beyond platform defaults.

## 7. Review cadence

Revisit at each release gate (R1, R2, R3) and after any new external integration or change to the sync/auth protocols. Record outcomes in the QA audit log.
