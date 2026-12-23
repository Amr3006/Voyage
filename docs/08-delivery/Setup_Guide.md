# Setup Guide (Developer Onboarding)

> Sprint 0 includes the API probes. Later milestones below remain proposals. No schema or migrations are needed for the probes.

Export `DATABASE_URL` for PostgreSQL before starting the API. Missing or unreachable PostgreSQL makes readiness return 503. Configure `STORAGE_HEALTH_URL` when object storage is enabled. Its GET must return 2xx. The API uses `PORT` (default 3000) and `APP_VERSION` (default 0.1.0). Both `/health` and `/health/ready` also work under `/v1`.

For the full integration suite, export `TEST_DATABASE_URL` pointing to a disposable PostgreSQL instance. Without it the recovery test skips. The CI workflow supplies PostgreSQL 16. Documentation checks require Python with openapi-spec-validator, PyYAML and jsonschema.

## 1. Prerequisites

| Tool | Version guidance |
|---|---|
| Node.js | 24.24.0 tested |
| pnpm | 12.x (pin via `packageManager` and Corepack) |
| Docker + Compose | For PostgreSQL+pgvector, MinIO, Mailpit, Grafana LGTM |
| Xcode (macOS) | For iOS simulator and development builds |
| Android Studio | Emulator and SDK |
| Maestro CLI | Mobile e2e (local) |
| Git, GitHub CLI | |

## 2. Bootstrap sequence by milestone

Start from the existing Voyage root. Only the first group is part of S0. Use an existing pnpm 12.30.1 installation or install it as shown.

```bash
# S0 — minimal workspace, API and health probes
npm install --global pnpm@12.30.1
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm build
pnpm test
pnpm start

# S1 — web identity and the first contract checks
npx create-next-app@latest apps/web --ts --tailwind --app
mkdir -p packages/contracts apps/api/openapi
cp docs/03-api/openapi.yaml apps/api/openapi/openapi.yaml

# S2 — trip write boundary after DDL verification
mkdir -p packages/{permissions,sync-protocol,design-tokens/src} apps/api/prisma/sql
cp docs/02-architecture/schema.sql apps/api/prisma/sql/0001_baseline.sql
cp docs/05-design/design-tokens.json packages/design-tokens/src/

# S4 — native map and SQLite compatibility
npx create-expo-app@latest apps/mobile --template default

# S7 — ledger conformance
mkdir -p packages/money/test
cp docs/04-engineering/reference-vectors/golden_vectors.json packages/money/test/

# S11 — optional AI planning contracts
mkdir -p packages/ai-schemas
```

## 3. Local infrastructure (`docker-compose.yml`, proposed — untested)

```yaml
services:
  db:
    image: pgvector/pgvector:pg16
    environment: { POSTGRES_USER: voyage, POSTGRES_PASSWORD: voyage, POSTGRES_DB: voyage }
    ports: ["5432:5432"]
    volumes: ["dbdata:/var/lib/postgresql/data"]
  minio:
    image: minio/minio
    command: server /data --console-address ":9001"
    environment: { MINIO_ROOT_USER: voyage, MINIO_ROOT_PASSWORD: voyagevoyage }
    ports: ["9000:9000", "9001:9001"]
  mailpit:
    image: axllent/mailpit
    ports: ["8025:8025", "1025:1025"]
  grafana:
    image: grafana/otel-lgtm
    ports: ["3000:3000", "4317:4317", "4318:4318"]
volumes: { dbdata: {} }
```

## 4. Environment

Create `apps/api/.env` from the variable table in [Deployment_Guide §3](Deployment_Guide.md) with local values (e.g. `DATABASE_URL=postgresql://voyage:voyage@localhost:5432/voyage`, `S3_ENDPOINT=http://localhost:9000`, `MAIL_*` pointing to Mailpit SMTP `localhost:1025`, `AI_ENABLED=false`). Never commit `.env`; provide `.env.example`.

## 5. Daily commands (proposed scripts)

| Command | Purpose |
|---|---|
| `pnpm dev` | Turbo: API watch, web dev server, Expo dev client |
| `pnpm test` / `pnpm test:unit` / `pnpm test:int` | Jest suites (integration starts Testcontainers) |
| `pnpm test:e2e:web` | Playwright |
| `pnpm test:e2e:mobile` | Maestro flows |
| `pnpm db:migrate` / `pnpm db:seed` | Migrations and deterministic demo data |
| `pnpm lint` / `pnpm typecheck` / `pnpm boundaries` | Static checks |
| `pnpm docs:check` | Links, Mermaid render, OpenAPI validate, traceability |
| `pnpm sim:sync --seeds 1000` | Sync convergence simulator |

## 6. First-day checklist

1. Read HANDOFF.md, then docs in the order listed there.
2. Run the Sprint-0 spikes (TypeScript 6.0 vs 7, Expo development build with MapLibre + SQLite, Prisma 7.10 + SQL migrations).
3. Bring up Compose; apply `schema.sql`; run the T01–T22 tests (`docs/02-architecture/ddl-verification/`).
4. Implement `@voyage/money` against the golden vectors before anything else.
5. Create the CI workflow and make the empty product green.

## 7. Troubleshooting (anticipated)

| Symptom | Likely cause | Fix |
|---|---|---|
| Expo app cannot load MapLibre | Running in Expo Go | Use a development build (`expo run:ios/android` or EAS dev profile) |
| `vector` extension missing | Plain Postgres image | Use `pgvector/pgvector:pg16` or enable extension in the hosted DB |
| Prisma drift errors | CHECK/trigger SQL not applied | Run the SQL migration folder; keep Prisma and SQL migrations paired |
| Socket.IO not connecting from web | Proxy/CORS config | Connect WebSocket directly to API origin with token auth |
| Time-dependent tests flaky | Real clock used | Inject clock; use fixed trip timezone |

## 8. Contribution workflow

Branch → implement with tests and doc updates → run `pnpm docs:check && pnpm test` → PR using the template (requirement ids, tests, a11y, observability, docs) → CI → squash merge.
