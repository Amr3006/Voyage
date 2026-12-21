# Deployment Guide

> R1 is a web preview and R2 is a restricted test-account pilot. R3 is the first public release candidate. Provision provider credentials only for enabled integrations. Private upload storage, Apple login and push delivery remain R4+ work.

> **Status:** Proposed runbook. Nothing has been deployed. Provider limits and prices change; every "verify" item must be checked on the provider's current documentation when executing this guide.

## 1. Topology and accounts

See [Deployment_Diagram.md](../02-architecture/Deployment_Diagram.md). Accounts needed: GitHub, Neon (PostgreSQL), Render (API) or an equivalent container host, Vercel or Cloudflare Pages (web), Cloudflare R2 (objects/tiles), an e-mail provider, Expo (EAS), Google Cloud (OAuth client), Apple Developer (paid; Sign in with Apple and iOS distribution), AI provider account (optional).

## 2. Provisioning order

1. **Database:** create a PostgreSQL 16+ project; enable `vector`, `citext`, `pgcrypto`; create roles `voyage_app` (DML only) and `voyage_migrate` (DDL); record pooled and direct connection strings (verify extension availability on the plan).
2. **Object storage:** create private bucket `voyage-files` (documents, exports) and bucket `voyage-tiles` (public read for PMTiles if self-hosted); create a scoped API token; configure CORS for presigned PUT from web/mobile origins; lifecycle rule to delete pending uploads after 24 h.
3. **Secrets:** generate Ed25519 signing key pair (`kid` versioned), password pepper (32 random bytes), cursor-signing key, webhook/job secrets. Store only in the host secret managers.
4. **Migrations:** run the migration job against the database with `voyage_migrate`.
5. **API host:** deploy the Docker image; set environment variables (§3); set health check path `/health`; expose HTTPS and WebSocket; set instance size per NFR-SCL-001 reference.
6. **Web host:** connect repository, set `NEXT_PUBLIC_*` variables and the API rewrite target; configure domains.
7. **OAuth:** create Google OAuth clients (web + iOS + Android) with exact redirect URIs/bundle ids; configure Sign in with Apple (service id, key, team id) — verify current setup steps.
8. **Mail/Push:** configure sender domain (SPF/DKIM/DMARC) and Expo push credentials (APNs key, FCM).
9. **Observability:** create OTLP endpoint credentials; import dashboards and alerts (Observability.md).
10. **Smoke test:** create a trip, invite a member, edit a stop and verify a live refresh. From R2 add offline replay and a balanced expense. From R3 verify AI-off fallback and proposal approval. Exercise document upload only once enabled in R4+.

## 3. Environment variables (API)

| Variable | Purpose | Notes |
|---|---|---|
| `NODE_ENV`, `PORT`, `LOG_LEVEL` | Runtime | |
| `DATABASE_URL`, `DATABASE_DIRECT_URL` | Pooled (app) and direct (migrations/pg-boss LISTEN) | TLS required |
| `JWT_PRIVATE_KEY`, `JWT_KEY_ID`, `JWT_PUBLIC_KEYS` | Access token signing/verification | Rotation overlap 24 h |
| `PASSWORD_PEPPER` | Optional pepper | Secret manager |
| `CURSOR_SIGNING_KEY` | Pagination cursor signatures | |
| `GOOGLE_CLIENT_IDS`, `APPLE_CLIENT_IDS`, `APPLE_TEAM_ID`, `APPLE_KEY_ID`, `APPLE_PRIVATE_KEY` | OIDC audiences | |
| `WEB_ORIGINS`, `APP_URL`, `API_URL` | CORS allow-list and link generation | No wildcards |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Object storage | Scoped token |
| `MAIL_PROVIDER`, `MAIL_API_KEY`, `MAIL_FROM` | E-mail | |
| `EXPO_ACCESS_TOKEN` | Push | |
| `GEOCODER_URL/KEY`, `ROUTING_URL/KEY`, `TILE_STYLE_URL`, `FX_PROVIDER_URL` | Geo ports | Allow-listed hosts |
| `AI_ENABLED`, `AI_PROVIDER`, `AI_API_KEY`, `AI_MODELS_FAST/SMART/VISION`, `AI_DAILY_TOKEN_BUDGET`, `AI_KILL_SWITCH` | AI | `AI_ENABLED=false` by default |
| `OTEL_EXPORTER_OTLP_ENDPOINT`, `OTEL_EXPORTER_OTLP_HEADERS`, `OTEL_SERVICE_NAME` | Telemetry | |
| `WORKER` | `1` to run only jobs | Optional |
| `FEATURE_FLAGS` | JSON flags (sync rollout etc.) | |

All variables are validated at boot by a Zod config schema; the process refuses to start on missing/invalid values.

## 4. Release procedure (production)

1. Confirm release exit criteria and staging verification.
2. Tag `vX.Y.Z`; approve the `release` workflow.
3. Migration job runs; verify success.
4. API deploys; wait for readiness; web deploys.
5. Verify dashboards (error rate, latency, sync failures) for 30 minutes; run production smoke (read-only + a test trip).
6. Mobile: promote the tested build; staged rollout (e.g. 10% → 50% → 100% where stores allow); OTA only if runtime-compatible.
7. Announce and log in the Agile Logbook.

## 5. Rollback

| Scenario | Action |
|---|---|
| Bad API/web release | Redeploy previous image (migrations are backward compatible within one release) |
| Bad migration | Stop; apply documented rollback script if reversible, otherwise restore (below) |
| Bad OTA update | Republish previous update group |
| Sync defect | Disable sync rollout flag; clients continue local-only with outbox preserved |
| AI problem | `AI_KILL_SWITCH=true` (no deploy needed if hot-reloaded) |
| Compromised key | Rotate keys, revoke all sessions (token family purge), notify as required |

## 6. Backup and restore

- **Nightly logical backup** (pg_dump custom format) by a scheduled job, client-side encrypted, uploaded to a separate bucket; retained 30 days (NFR-REL-002: RPO ≤ 24 h on free tier). Provider PITR improves RPO if the plan allows (verify).
- **Restore drill (quarterly, TC-XC-015):** restore into an empty database; run ledger/ownership invariant SQL; start the API against it; verify a client cursor ahead of the restored data receives `RESYNC_REQUIRED`.
- Object storage: versioning (if available) or periodic bucket sync to a second bucket.

## 7. Operational runbooks (skeletons)

| Alert | First checks | Actions |
|---|---|---|
| API 5xx spike | Recent deploy? DB reachable? Provider errors? | Roll back; check `/health/ready`; inspect traces by `requestId` |
| Sync failure rate up | `sync_ops_total{status=rejected}` by code; recent client release | Disable rollout flag; fix; add regression test |
| Resync storm | `resync_required_total`; backup restore or compaction job? | Verify compaction horizon; stagger snapshots |
| DB connections exhausted | Pool metrics, long transactions | Restart API, tune pool, kill long queries |
| AI cost spike | Tokens/user, quota hits | Lower budget, enable kill switch |
| Suspected breach | Auth anomaly dashboards | Rotate keys, revoke sessions, follow breach procedure in Data_Privacy_and_Retention §7 |

## 8. Domains, cookies and CORS

Prefer one registrable domain (`app.` and `api.` subdomains) so cookies are same-site; otherwise rely on the Next.js rewrite proxy (ADR-007). CORS allow-list contains only the web origin(s); mobile apps do not use CORS. HSTS preloading only after domains are final.

## 9. Mobile store checklist (manual)

App privacy labels/data-safety form from Data_Privacy_and_Retention; in-app account deletion present; Sign in with Apple present where other social login exists (verify current guideline); permissions strings (camera, photos, notifications, location if used); tile/geocoder attribution visible; licences screen; content rating; test credentials for reviewers; export-compliance answers (standard encryption); screenshots in light and dark.

## 10. Items to verify at deployment time

Free-tier limits and sleep behaviour (Render, Neon, R2, Vercel/Cloudflare), extension availability (pgvector), EAS free-tier build quotas, e-mail daily caps, AI free-tier terms/data use, current Apple/Google fees and guidelines, domain registrar prices.
