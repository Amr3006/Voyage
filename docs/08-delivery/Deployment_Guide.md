# Local portfolio project

Use the [local setup guide](Setup_Guide.md). Hosting and staging are out of scope. The provider instructions below are historical reference only.

# Archived deployment guide

> R1 is a web preview and R2 is a restricted test-account pilot. R3 is the first public release candidate. Provision provider credentials only for enabled integrations. Private upload storage, Apple login and push delivery remain R4+ work.

> **Status:** Proposed runbook. Nothing has been deployed. Provider limits and prices change; every "verify" item must be checked on the provider's current documentation when executing this guide.

## Sprint 1 staging verification

This verifies a temporary test installation. The later release plan below covers services beyond S1. Do not use real accounts or personal data. Review plan limits and prices before creating any resource. Render web services can be publicly reachable. Use a restricted staging environment for account tests. The current SMTP adapter expects a local or private test inbox and does not authenticate to a commercial mail provider.

### 1. Check the GitHub run

1. Open [Sprint checks](https://github.com/Amr3006/Voyage/actions/workflows/ci.yml) and choose the run for `review/s0-s1-verification`. Confirm the short SHA matches `git rev-parse --short HEAD`.
2. Open **verify**. Check the build, PostgreSQL tests, coverage, Chromium flow and documentation steps. For a failure, inspect the first failed step. After fixing the cause, push a new commit. For a transient runner error use **Re-run failed jobs**.
3. Only after review, merge the branch through a pull request. The push trigger operates on the review branch. The manual **Run workflow** option becomes available once the workflow is on the default branch. See [GitHub's workflow instructions](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).

### 2. Prepare an empty staging database

1. Create a dedicated PostgreSQL 16+ database in [Neon](https://neon.com/docs/get-started/connect-neon) or an equivalent host. In the SQL editor for that empty database, run [001_identity.sql](../../apps/api/sql/001_identity.sql) once as its owner. This script creates tables. Skip it if the database is already migrated.
2. In the same Neon SQL Editor as the migration owner, run [neon_runtime_role.sql](../../apps/api/sql/neon_runtime_role.sql) once. It generates a disposable password internally and creates a restricted role with login disabled. If the role already exists, stop and check its privileges. Neon console-created roles inherit administrator privileges by default. See [Neon role management](https://neon.com/docs/manage/roles).
3. On the same branch open **Postgres database → Roles → voyage_app → … → Reset password**. Reset it and save the generated password in a password manager. Never paste the real password in SQL, screenshots, Git or chat.
4. In SQL Editor as the migration owner run `ALTER ROLE voyage_app LOGIN;` after the reset. Check access with the query below. Expect true, false, true.

```sql
SELECT rolcanlogin AS login_enabled,
       pg_has_role('voyage_app','neon_superuser','MEMBER') AS admin_member,
       has_table_privilege('voyage_app','public.users','SELECT') AS can_read_users
FROM pg_roles WHERE rolname='voyage_app';
```

5. Click **Connect** on the same branch, select the migrated database and role **voyage_app**, enable pooling and copy the full TLS connection string. Store it as `DATABASE_URL` in the Render API service environment only. Never put the owner URL in the application. Rotate exposed credentials and replace affected service secrets.

### 3. Deploy the two services

In the [Render dashboard](https://render.com/docs/web-services) use **New → Web Service** twice. Connect the private GitHub repository, select the reviewed branch and use Node 24. Leave **Root Directory** empty for both so the [workspace lockfile stays available](https://render.com/docs/monorepo-support). Disable automatic deployments while testing. Confirm each service uses the same commit.

| Setting | API | Web |
|---|---|---|
| Build command | `npx --yes pnpm@12.30.1 install --frozen-lockfile --prod=false && npx --yes pnpm@12.30.1 --filter @voyage/api build` | `npx --yes pnpm@12.30.1 install --frozen-lockfile --prod=false && npx --yes pnpm@12.30.1 --filter @voyage/web build` |
| Start command | `node apps/api/dist/main.js` | `cd apps/web && node node_modules/next/dist/bin/next start --hostname 0.0.0.0 --port "$PORT"` |
| Health check | `/health/ready` | `/login` |
| Variables on both | `NODE_VERSION=24.24.0`, `NODE_ENV=production` | Same |

1. Generate fresh staging keys locally. On macOS, run the following from the repository root. The two values go to your clipboard one at a time. Paste the first into Render before running the second copy command. Use a new directory for each environment.

```bash
keydir=$(mktemp -d)
generator="$PWD/tools/dev-identity.mjs"
(cd "$keydir" && node "$generator")
sed -n 's/^JWT_PRIVATE_KEY=//p' "$keydir/.env.identity" | tr -d '\n' | pbcopy
# Paste as JWT_PRIVATE_KEY in the API settings, then run the next command.
sed -n 's/^MAIL_TOKEN_KEY=//p' "$keydir/.env.identity" | tr -d '\n' | pbcopy
# Paste as MAIL_TOKEN_KEY in the API settings, then clear the clipboard.
pbcopy < /dev/null
```

2. Store the two keys and database URL only on the API. Set `JWT_KID=staging-v1` and `APP_VERSION` to the reviewed short commit SHA. Keep a protected backup of the keys and dispose of the temporary key file when finished.
3. Set `API_ORIGIN` on the web service to the API's HTTPS origin. Set `WEB_ORIGIN` on **both** services to the web HTTPS origin. Use exact origins without trailing slash or path. Once Render assigns the addresses, save and redeploy both services.
4. For registration and reset tests configure `SMTP_HOST` and `SMTP_PORT` on the API to reach a private test inbox over a trusted network. Keep its UI private because it contains sign-in recovery links. Without this service, stop after the read-only checks below. Never use the local loopback SMTP default for a separate hosted inbox.

### 4. Verify and record the deployment

Replace both origins with your own values. Run from the checked-out deployment commit using Node 24.

```bash
API_ORIGIN=https://your-api.onrender.com \
WEB_ORIGIN=https://your-web.onrender.com \
EXPECTED_VERSION=$(git rev-parse --short HEAD) \
node tools/verify-deployment.mjs
```

Expect five PASS lines. Liveness, database readiness and login must return 200. The direct and proxied profile requests must both return 401 with the expected unauthenticated problem. No accounts are created. An incorrect version, redirect, timeout or unexpected response fails the script. Confirm the **web** commit independently in its host dashboard.

With the test inbox configured, register a synthetic user, verify the email, save a profile, reload, sign out, reset the password and sign in again. Confirm 11-character passwords are rejected and a compliant 12-character password succeeds. Record the commit, Actions URL, service revisions, results and date in the QA audit log. Exclude credentials and email links. Suspend or delete temporary resources after verification according to your retention and billing preferences.

---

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
