# Local development

## Sprint 14D · Optional Gemini test setup

Gemini is optional. The current application uses local fixtures. No key is needed for normal development, automated tests or the portfolio walkthrough.

1. When the live adapter is ready for testing, Codex checks that `apps/api/.env` is Git-ignored and untracked. Create it with owner-only permissions if absent. Add the following entry only if missing, preserving all existing values.
   ```dotenv
   GEMINI_API_KEY=
   ```
2. Codex tells the owner the file is ready. The owner pastes a Google AI Studio key for a free-tier project with billing disabled after the equals sign, saves locally and replies “ready”. Never paste the key into chat or include it in logs, screenshots, commits or shared configuration.
3. The isolated test reads only the key entry into the API test process. Never load the root .env or pass the key to web, mobile or build processes. A key alone must never enable AI. Require explicit live test selection, server enablement and account consent with an accurate external processing disclosure.
4. Verify the selected model is free before testing. Send only sanitized synthetic inputs to Gemini. Enforce quotas, timeouts and proposal approval. On missing credentials, outage or exhausted quota, report the live check as skipped or failed and offer the labelled local simulation. Never enable billing. Restore default-off settings after testing.

**External processing disclosure.** Running the following explicit probe sends Google a fixed instruction to return two synthetic slot indexes and durations. Google processes that fixture under its applicable terms. No trip fields, prompts, notes, locations, user IDs or chat history are sent. A key alone has no effect. The synthetic editor opts in, the server checks consent and quota and the test verifies private grounding, selective approval and stale rejection. The normal product UI remains a simulation.

After [local setup](../portfolio/README.md), use `bash tools/portfolio.sh gemini` only with owner confirmation, billing disabled and verified free access to the configured gemini-2.5-flash-lite model. Skip if availability or cost is uncertain. The test permits one external request with a 15-second timeout. A failure is a failed live check. Use `bash tools/portfolio.sh api` for the separately labelled simulation. No public service uses this credential.

## S13 local verification

For tests, isolate PostgreSQL and use numbered migrations 001 through 013 in order for each browser database. Do not run the unnumbered role script. The API suite creates and migrates its own temporary schemas in a separate disposable database. Set TEST_DATABASE_URL explicitly. Build the API before its tests. AI remains disabled until server and account opt in. See the [local walkthrough](../../README.md) and [evaluation](../../evals/results/s13.md).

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
4. Keep a second signed-in member on the same day to see the new entry arrive. After reconnecting the planner refetches the server state. Offline editing is available in the mobile client.

MapLibre loads its worker, geometry and labels locally. Geometry comes from [Natural Earth](https://www.naturalearthdata.com/) through world-atlas. Town search and labels use [GeoNames](https://www.geonames.org/) through all-the-cities, attributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The app groups labels by longitude and ranks search results locally. This regional map has no street or business database.

## Mobile development client

Use Node 24 and pnpm 12.30.1. The workspace pins Expo 58.1.4, React Native 0.88.2, React 19.3.0, expo-sqlite 58.0.19 and MapLibre RN 11.5.2. Keep Reanimated 4.7.1 and Worklets 0.13.3 pinned to the Expo manifest. MapLibre needs a development build. Native folders are generated locally. Leave the API listening on loopback port 3000. Use a disposable API and account for testing. The normal launcher above uses persistent development data.

For Android, install SDK platform 37.0, Build Tools 36.0.0 and 37.0.0, NDK 27.1.12297006, CMake 3.22.1 and a compatible JDK. Start a test emulator and set ANDROID_HOME. From the repo root run

```sh
adb reverse tcp:3000 tcp:3000
adb reverse tcp:8081 tcp:8081
cd apps/mobile
pnpm exec expo prebuild --no-install
pnpm exec expo run:android --device
```

On macOS with CocoaPods and an installed iOS simulator runtime use `pnpm exec expo run:ios` instead. For a previously installed client run `pnpm start --localhost` from apps/mobile. The default API address is 127.0.0.1.

For a physical iPhone, connect it to the Mac, enable Developer Mode, configure an Apple development team in Xcode and join the same trusted private Wi-Fi. From the repository root run `npm run iphone` and choose the connected device. For an already installed development build run `npm run iphone -- --start` and open the development client using the Metro QR code. Allow local network access. If the numeric address fails, run `scutil --get LocalHostName` on the Mac and enter `http://<name>.local:8081` manually in Voyage. If Metro connects over the wired link but registration fails over Wi-Fi, stop the launcher and run `VOYAGE_INTERFACE=anri0 npm run iphone -- --start` with the phone connected. Replace anri0 with the active iPhone interface from `ifconfig`. This binds the test API to its link-local IPv6 address and uses the Mac’s .local hostname for both services. Reopen the app to load the new API address. Stop any previous Metro session on port 8081 first.

When building manually after CocoaPods installation, open `apps/mobile/ios/Voyage.xcworkspace` so Xcode builds the Pods targets too. Missing EXConstants module maps can indicate that Xcode opened the standalone project. If iOS reports an untrusted developer on first launch, verify the signing identity and use Settings → General → VPN & Device Management to trust that development profile. Allow Voyage to access the local network.

Phone mode binds a separate HTTP API to the private IPv4 address on en0, port 36300. Set VOYAGE_INTERFACE to select another Wi-Fi interface. It stores test data and keys under .local/iphone and uses Mailpit on http://127.0.0.1:36303. Anyone on that network may be able to reach Metro and the API. Use disposable credentials only. Stop the launcher with Ctrl+C when finished. Restart it after changing networks.

1. Sign in or register while connected. Wait for Synced or tap Sync now. Open a downloaded trip and inspect its members, scheduled stops, Ideas and Places. The map uses bundled regional boundaries from Natural Earth via world-atlas. Typing coordinates works without gestures.
2. Disconnect the test device from the API. Create a trip, add one stop and save a place. Expect three pending operations on a fresh account. Rename that unsent stop and verify that the count stays at three. Tap Details to check the trip breakdown.
3. Force-stop and reopen without access to the API. Keep Metro available over USB for development bundles. Validate the trip, its sole provisional owner, the edited stop, place and counts. Reconnect to the isolated API with migrations 001–005. Expect Synced within ten seconds. Check one owner, one stop and one place from a second client. Change notes on two offline copies, reconnect each and compare both versions in Details. Remove an editor while disconnected and verify their trip disappears on reconnect.
4. Signing out locks the local copy and removes credentials. Signing back in as the same account reopens the queue. Offline logout cannot confirm server revocation. Uninstalling or clearing app data destroys unsent work.

Run `pnpm --filter @voyage/mobile test` for host SQLite, process-kill, credential and status checks. From apps/mobile, `pnpm exec expo export --platform android --platform ios` checks Metro output. This does not verify a native executable. The test suite uses Node SQLite and a fake SecureStore. Native keychain, rendering, airplane mode and accessibility require separate verification.

## Verification

Use a disposable local PostgreSQL database for TEST_DATABASE_URL. Run pnpm lint, pnpm typecheck, pnpm build and pnpm test. For browser checks, apply the numbered migrations to an empty test database, install Chromium with pnpm exec playwright install chromium from apps/web and run pnpm exec playwright test there. Do not point tests at your personal development data.

## Future milestones (inactive proposals)

```bash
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
| `node --test apps/api/test/convergence.test.cjs` | Sync convergence simulator |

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

### Android offline smoke test

Use a fresh disposable emulator and test account, with no queued edits. Start the development client, dismiss the developer menu and sign in. Keep Metro on 8081 using adb reverse. From the repository root run `maestro test apps/mobile/.maestro/offline.yaml` with a local Maestro installation. This test toggles airplane mode, writes three records and force-stops the app. It restores the radio setting to enabled connectivity on exit. Use a disposable emulator only. For a strict offline check also disconnect the test API and close existing connections, since adb reverse can still reach a loopback server in airplane mode.

## Expense ledger

Use numbered migrations through 010 and the local workspace package @voyage/money. Use a disposable local cluster for tests. Existing mobile installations refresh their cursors on the first schema 4 open. In Expenses, enter an amount in major units. Equal uses participant IDs to break ties, exact entries must total the purchase, percentages must total 100 and shares must be positive integers. Confirm the preview before saving. On mobile, disconnect and create a trip and purchase together. Reconnect and compare the web list and balances. Review pending decisions in Details. Test restoration within 30 days. SQLite v5 adds planning entries and v6 adds inbox metadata. For manual FX, try 12,000 JPY at 0.00670000 USD per JPY and check for USD 80.40.

## Local settlement walkthrough

1. Add a second account as editor. Create a 20.00 expense paid by the owner and split equally between the two travellers.
2. As the second traveller, open Expenses and choose Use suggestion. Check the amount and recipient. Save only after exchanging money outside Voyage.
3. Verify both nets remain unchanged while pending. As owner, choose Confirm receipt and check the names and amount. Check both nets reach zero and the payer sees the confirmation.
4. Repeat with Reject payment or Cancel payment. Neither changes net amounts. To test offline, queue a payment on mobile, restart, then reconnect. Inspect Details after a competing decision.
5. Run Chromium tests only against a disposable database migrated through 010. The planner test waits for the loopback rate window when needed. Screenshots are generated in apps/web/test-results.
