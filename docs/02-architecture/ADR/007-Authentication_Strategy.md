# ADR-007: Authentication and session strategy

- **Status:** Proposed (accepted on approval of the Phase 1 blueprint)
- **Date:** 2026-12-19
- **Deciders:** Amr (project owner)
- **Supersedes / related:** see Technology_Stack.md, System_Architecture.md

## Context

Requirements: email+password, Google and Apple, account linking without takeover, mobile and web sessions, immediate revocation, no vendor lock-in, free.

## Decision

First-party auth module (no Passport, no hosted auth vendor). **Passwords:** argon2id. **OAuth:** native clients send provider **ID tokens** (nonce-bound); web uses **authorization-code + PKCE** exchanged by the API; tokens verified against provider JWKS with `jose`. **Linking:** only from an authenticated session; never auto-merge on e-mail. **Sessions:** 15-minute **EdDSA JWT access tokens** + **opaque rotating refresh tokens** (hash stored, family reuse detection, 30-day sliding expiry). **Mobile:** refresh token in `expo-secure-store`. **Web:** refresh token in an `HttpOnly; Secure; SameSite=Lax` cookie on a first-party path via a **Next.js rewrite proxy** (`/api/*` → API) so cookies are first-party even on platform subdomains; access token in memory; CSRF defended by custom-header requirement + Origin check. WebSocket handshake carries the access token.

## Alternatives considered

- *Better Auth / Auth.js:* faster, but session model and mobile/ID-token flows would need adaptation and obscure the security work this project demonstrates.
- *Hosted (Clerk, Auth0, Firebase):* cost/lock-in and free-tier limits.
- *Long-lived JWTs:* no revocation.
- *Cookies only:* awkward for native clients.

## Consequences and trade-offs

(+) Full control, revocation, portable. (−) We own security bugs — mitigated by ASVS L2 checklist, abuse-case tests, small surface. Apple Sign-In is required on iOS when other social logins are offered (verify current App Store guideline before submission).

## Verification

Traceable through the requirements listed in the RTM; tests are defined in Test_Cases.md. Nothing in this ADR has been implemented yet.
