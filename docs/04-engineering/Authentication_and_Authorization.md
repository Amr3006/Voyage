# Authentication and Authorization

> Implements FR-AUTH-001..010, FR-MEM-001, NFR-SEC-001/002/007, ADR-007. S1 email and session endpoints implemented locally. OAuth, trip roles and native integration remain planned.

## 1. Authentication

### 1.1 Credentials and tokens

| Item | Design |
|---|---|
| Password | 12–128 chars (consecutive spaces count once for the minimum); reject top-10k common passwords and passwords containing the e-mail local part; no composition rules (NIST-style); argon2id (≥ 19 MiB memory, ≥ 2 iterations, parallelism 1 as a floor, tuned upward on the real host); per-hash random salt; optional server-side pepper in secret store; rehash-on-login when parameters change |
| Access token | JWT, **EdDSA (Ed25519)**, 15 min; claims `sub`, `sid` (session family), `iat`, `exp`, `aud=voyage-api`, `iss`; **no roles or trip data** (membership is looked up per request, so removals are instant) |
| Refresh token | 256-bit random opaque value `rt_…`; only SHA-256 hash stored; sliding 30-day expiry, absolute 180-day cap; rotated on every use; family id enables reuse detection |
| Key management | Signing key pair in secret store; `kid` header; rotation overlap publishes previous public key for 24 h |
| E-mail/reset tokens | 256-bit random, hashed at rest, single use, 24 h (verify) / 1 h (reset) |

### 1.2 Client storage

| Client | Access token | Refresh token |
|---|---|---|
| Mobile | memory | `expo-secure-store` (Keychain/Keystore) |
| Web | memory (JS variable) | `HttpOnly; Secure; SameSite=Lax; Path=/api/auth` cookie, set by the API through the Next.js same-site proxy |

Web CSRF defence: refresh/logout endpoints require the custom header `X-Voyage-CSRF: 1` and an `Origin` matching the allow-list; `SameSite=Lax` prevents cross-site POST cookies; CORS is allow-list-only with credentials disabled for the API origin (proxy handles cookies).

#### Mobile credential storage contract for S5

Supply a device UUID, platform and email credentials on registration and login. Keep the access token in process memory. Implement an Expo SecureStore adapter with an account-scoped record containing the device ID and opaque refresh token. Exclude credentials from SQLite, caches, analytics, backups and logs.

On cold start read the record and submit one refresh per session. Concurrent callers must await the same result. Persist the replacement securely before releasing the new access token. Never retry a rotated credential after a lost response. Require sign-in after uncertain rotation, a failed secure write or a 401. On logout revoke the family when reachable and erase both local credentials even if the network is unavailable. Surface incomplete server revocation. Mock secure storage in tests and verify keychain behaviour on devices in S5.

### 1.3 OAuth / OIDC

```text
Native (iOS/Android):  app → provider SDK (nonce) → ID token → POST /auth/oauth/{provider} {idToken, nonce}
Web:                   app → provider authorize (state, PKCE challenge) → redirect with code
                       → POST /auth/oauth/{provider} {code, codeVerifier, redirectUri}
Server verification:   fetch+cache JWKS; verify signature, iss, aud (our client ids), exp/iat skew ≤ 60 s, nonce;
                       for Apple accept the name only on first sign-in; treat "is_private_email" as unverifiable for invitation matching
```

### 1.4 Account linking policy (FR-AUTH-005)

| Situation | Behaviour |
|---|---|
| Provider identity already linked | Sign in to that account |
| New provider identity, provider-verified email matches **no** account | Create account (e-mail marked verified only if the provider asserts `email_verified`) |
| New provider identity, email matches an existing account | **No merge.** Respond `409` "link required"; user must sign in to the existing account (password or other linked provider) and link from Settings |
| Link from authenticated session | Allowed; identity must not belong to another account |
| Unlink | Allowed only if another sign-in method remains |
| Pre-hijacking defence | An account created with an *unverified* e-mail cannot be linked-by-email later; password registration with an e-mail that later appears via OAuth requires verification first |

### 1.5 Hardening

Progressive throttling per (account, IP) and per IP (e.g. 5 failures/15 min per account → exponential delay); constant-time comparison; identical errors/timing for unknown e-mail (dummy hash); generic reset responses; session list and "sign out everywhere"; password change/reset revokes all families; e-mail notification on new-device login (R2) and password change when enabled (R4+).

## 2. Authorization

### 2.1 Model

RBAC per trip with roles **Owner > Editor > Viewer**, plus resource-specific rules (document sensitivity, settlement actors, AI approval). A single package `@voyage/permissions` exposes:

```ts
can(actor: { userId, memberId, role }, action: Action, resource?: { ownerUserId?, uploadedBy?, sensitive?, settlement?: {from,to,status} }): Decision
```

It is invoked by the application layer in **every** channel: REST handlers, `MutationService` (sync and AI approvals), WebSocket room joins, search, AI read tools and export jobs. Controllers declare the required action via decorator for documentation and a coarse early check, but the authoritative check is in the use case.

Rules of the road: deny by default; membership is looked up from the database per request (no trust in token claims); a non-member receives `404` (not `403`) to avoid leaking trip existence; role changes take effect immediately; the *effective actor* of an approved AI operation is the approving human.

### 2.2 Permission matrix

`✓` allowed · `—` denied · `own` only on one's own record · `payee`/`payer` actor-specific.

| Action | Viewer | Editor | Owner |
|---|:-:|:-:|:-:|
| trip.read, summary, members.list | ✓ | ✓ | ✓ |
| trip.update (title, dates, …) | — | ✓ | ✓ |
| trip.archive / unarchive / delete | — | — | ✓ |
| trip.duplicate | — | ✓ | ✓ |
| member.addPlaceholder | — | ✓ | ✓ |
| member.changeRole / remove | — | — | ✓ |
| member.leave | ✓ | ✓ | — (transfer first) |
| ownership.transfer | — | — | ✓ |
| invitation.create / list / revoke | — | — | ✓ |
| itinerary.read | ✓ | ✓ | ✓ |
| itinerary.create / update / move / delete / restore | — | ✓ | ✓ |
| place.read | ✓ | ✓ | ✓ |
| place.create / update / delete | — | ✓ | ✓ |
| expense.read, balances, budget.read | ✓ | ✓ | ✓ |
| expense.create / update / delete / restore, budget.put | — | ✓ | ✓ |
| settlement.create | — | ✓ | ✓ |
| settlement.confirm / reject | payee only | payee | payee (owner may not confirm for others) |
| settlement.cancel | — | payer | payer or owner |
| booking.read | ✓ | ✓ | ✓ |
| booking.create / update / delete | — | ✓ | ✓ |
| document.list (non-sensitive) / download | ✓ | ✓ | ✓ |
| document.list / download (sensitive) | own | own | own |
| document.upload / update | — | ✓ | ✓ |
| document.delete | — | own | own or owner (non-sensitive) |
| note / checklist read | ✓ | ✓ | ✓ |
| note / checklist create / update / delete | — | ✓ | ✓ |
| search.keyword | ✓ | ✓ | ✓ |
| ai.assistant (read tools), ai.recommend, ai.semanticSearch | ✓ | ✓ | ✓ |
| ai.generate, ai.extract, ai.proposal.approve | — | ✓ | ✓ |
| ai.proposal.reject | creator | creator | creator or owner |
| sync.push | per-operation, using the action above | | |
| sync.pull | ✓ (visible entities only) | ✓ | ✓ |
| realtime.join | ✓ | ✓ | ✓ |
| conflict.resolve | — | own ops | own ops |

Account-level actions (profile, preferences, sessions, export, deletion, notifications) apply to the authenticated user only.

### 2.3 Enforcement points and tests

1. `AccessPolicy` unit tests: exhaustive role × action × resource table (generated from the matrix above).
2. Per-endpoint integration test: for every operation in `openapi.yaml`, call as non-member, Viewer, Editor, Owner and assert the expected status (TC-XC-002).
3. IDOR tests: use ids from trip B while authenticated for trip A (TC-XC-001).
4. WebSocket: join without membership refused; removal disconnects within 1 s (FR-RT-003).
5. AI: tool registry per role; a Viewer's registry contains no write tools; approval re-checks permissions at apply time (FR-AI-005).

## 3. Sessions and device management

`GET /auth/sessions` lists families (platform, UA, last used); `DELETE /auth/sessions/{id}` revokes. A revoked family's access tokens remain valid up to 15 minutes unless the `sid` is checked against a revocation set — **decision:** protected endpoints and the WebSocket check `sid` against an in-memory + DB revocation lookup (cached ≤ 30 s), making revocation effective within 30 s; membership removal is immediate because membership is read per request.

## 4. Open items

- Passkeys (WebAuthn) are a candidate future addition (not scheduled).
- Step-up authentication before showing sensitive documents is optional in R4+ (device biometrics on mobile).
