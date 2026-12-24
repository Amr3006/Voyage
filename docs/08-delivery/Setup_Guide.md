# Local development

On macOS install Node 24+ and Homebrew, then run the following from the repository root. Dependencies need network access once. Skip the first two commands on the existing development Mac when dependencies are already installed.

```sh
brew install postgresql@18 mailpit
npx --yes pnpm@12.30.1 install --frozen-lockfile
npm run dev
```

The launcher creates a private PostgreSQL cluster, applies pending numbered SQL files in order, creates signing keys once, compiles the API and starts all four processes. PostgreSQL listens only on a private Unix socket. Set `PG_BIN` to your PostgreSQL bin directory if necessary. Keep the same major version for this cluster. Neither the root .env nor the old Render file is needed. No external database receives local changes. Keep Neon staging separate for a future deployment. Local migrations and data stay on this machine.

- Visit http://localhost:3001 to register using a fictional address. Keep this hostname for cookie and origin checks.
- Open http://127.0.0.1:8025 for Mailpit. Messages are temporary. Request a fresh verification email after a restart if needed.
- Check http://127.0.0.1:3000/health/ready for database readiness.
- Press Ctrl+C to stop. Restart after backend or migration edits. The web interface reloads during development. The database persists in .local/postgres. Keep .local and .env.identity private.

## Local collaboration demo

Run `node tools/demo.cjs` to print a fresh pair of fictional accounts and a trip. This is the same fixture used by Playwright. It makes no database writes.

1. Register the owner in one browser and the guest in a separate browser profile. Verify the guest through Mailpit in the guest browser.
2. Create a trip as owner. Under Members enter the guest address, choose Viewer or Editor and send the invitation. The default lifetime is seven days.
3. Open the Mailpit invitation in the guest browser. A signed-out guest can sign in from the preview. If registration requires a verification round trip, open the invitation again after verifying.
4. Accept and keep both trips open. Change the title, promote a viewer or transfer ownership. Removing a member returns their open workspace to My trips.

The launcher pins the browser socket to the loopback API with `REALTIME_ORIGIN`. The API accepts the configured web origin. Mail links carry a fragment, which the browser removes before forwarding the code through the local proxy. Never share a live Mailpit link.

## Day planner

Restart the launcher after installing the locked dependencies. Migration 004 runs after 003. Open a trip and choose **Day planner**. Owners and editors can write. Viewers and archived trips are read-only.

1. Choose a day or Ideas. Add a stop with local times in the trip timezone. Both times calculate the duration. For a stop crossing midnight, enter a start and duration. An overlap warns without blocking the save. Enter estimates in integer minor units.
2. Drag the handle onto another entry or day. The up and down buttons and day selector also work from the keyboard. Delete offers Undo. Recently deleted entries can be restored for 30 days.
3. Search for a city or town, enter coordinates manually, or hold or right-click the map. Save a place and add it to the selected day. Numbered markers correspond to the list order. Stars show the shortlist. The list works without WebGL.
4. Keep a second signed-in member on the same day to see the new entry arrive. After reconnecting the planner refetches the server state. Offline editing belongs to the mobile milestone.

MapLibre loads its worker, geometry and labels locally. Geometry comes from [Natural Earth](https://www.naturalearthdata.com/) through world-atlas. Town search and labels use [GeoNames](https://www.geonames.org/) through all-the-cities, attributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The app groups labels by longitude and ranks search results locally. This regional map has no street or business database.

## Verification

Use a disposable local PostgreSQL database for TEST_DATABASE_URL. Run pnpm lint, pnpm typecheck, pnpm build and pnpm test. For browser checks, apply the numbered migrations to an empty test database, install Chromium with pnpm exec playwright install chromium from apps/web and run pnpm exec playwright test there. Do not point tests at your personal development data.

## Future milestones (inactive proposals)

```bash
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
