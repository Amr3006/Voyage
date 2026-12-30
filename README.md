# Voyage — local travel planner

**Plan together, keep editing offline and settle a shared bill down to the cent.** Voyage pairs a Next.js workspace with an Expo companion, a NestJS API and PostgreSQL.

[Watch the 66-second demo](docs/portfolio/walkthrough.webm) · [Run the walkthrough and read the transcript](docs/portfolio/README.md) · [Architecture and case study](docs/portfolio/Case_Study.md) · [CV and interview notes](docs/portfolio/Interview.md)

![A ferry stop linked to Vernazza harbour in the day planner](docs/portfolio/coast.png)

### Reproduce the local demonstration

Use Node 24+, pnpm 12.30.1, cached dependencies, PostgreSQL 18 tools on PATH and installed Playwright Chromium. Run in a clean checkout. See the [walkthrough](docs/portfolio/README.md) for browser paths and isolation.

```sh
pnpm install --offline --frozen-lockfile
NEXT_TELEMETRY_DISABLED=1 TURBO_TELEMETRY_DISABLED=1 pnpm build
bash tools/portfolio.sh demo
```

Run the last command again to reset. The demo creates synthetic accounts on loopback, checks a restored backup and discards its temporary cluster. No hosting, payment or API key is needed. AI starts off and the walkthrough explicitly opts into a simulation. The [optional Gemini probe](docs/08-delivery/Setup_Guide.md) is isolated from normal app traffic.

The [Sprint 14 register](docs/07-quality-assurance/Portfolio_Review.md) covers all 64 R1–R3 stories. Check the [dated QA log](docs/07-quality-assurance/QA_Audit_Log.md) for the exact local scope and release limitations.

## Sprint 13 · Plan with AI

Use only a disposable PostgreSQL database with migrations 001–013 for the local demo. AI defaults off. With the server flag and personal consent enabled, open an editable trip and choose **Assistant → Plan with AI** on web or a synced, connected phone. Try “Nature walk and local food”, choose a pace and select any required saved places. Leave dates blank for the trip or enter comma-separated trip dates such as `2028-02-28, 2028-02-29`. **Fill empty days** skips occupied days. **Append** looks for room alongside existing stops.

**Generate draft** creates a private proposal with up to six one-hour stops. Review the titles, dates and local times. Select the stops you want and choose **Approve selected**. If interrupted, refresh the private chat and choose **Review proposal**. Changed days and saved places can make a proposal stale. Reject or regenerate as needed. Approved stops sync like manual entries.

The simulation recognises a few English themes and saved-place names. Budget level changes activity suggestions only. It cannot verify prices, travel times or opening hours. It never records expenses. No external provider receives data. See the [fixture results](evals/results/s13.md) and [remaining checks](docs/06-project-management/Product_Backlog.md).

## Sprint 12 · Trip assistant

Use a disposable database with numbered migrations 001–013. AI is off by default. For a local simulation, enable the server flag and account consent described below, then open a trip and choose **Assistant**. Mobile requires a connection and a synced trip. Messages and approvals never enter the offline queue.

Ask “What is on day 3?”, “When is Museum?” or “Show Ideas”. The assistant cites itinerary records. Editors and owners can try “Move Museum to day 2 morning; add Lunch on day 3”. Review the proposed dates and times, select individual changes and choose **Approve selected** or **Reject proposal**. Approval closes the proposal. Changed targets are skipped. Proposals expire after 24 hours.

The local parser supports day and title queries, additions, moves, renames and removals. Use a day number or exact date when a weekday occurs twice. This is a deterministic simulation with no external inference. Private messages are stored on the local server. Delete a chat to remove its history and proposals. Approved itinerary changes remain.

## Sprint 11 · optional local checks

Apply numbered migrations 001–013. AI defaults to off. On web, open **Your profile → View AI preferences**. On mobile, use **AI preferences** below your trip list while connected. Consent changes require the server and never enter the offline queue. You can withdraw consent even during a provider outage.

For a disposable local API only, set `AI_ENABLED=true` and opt in to run a check. The two built-in providers are deterministic fixtures with no network access. No keys are needed. A check reserves 64 simulated tokens. Defaults are 10,000 tokens and 100 requests per user per UTC day, configurable with `AI_DAILY_TOKENS` and `AI_DAILY_REQUESTS`. Set `AI_PRIMARY_DOWN=true` to exercise fallback and also `AI_SECONDARY_DOWN=true` for outage. To stop new requests across processes immediately, run `UPDATE ai_control SET stopped=true` on the disposable database. Clearing that flag still requires server enablement and personal consent.

The mobile Google buttons require an optional VoyageGoogle native credential module, absent from this build. No external provider is required for email login or core planning.

## Sprint 10 · local preview

Apply numbered migrations 001–013 to a disposable PostgreSQL database for testing. In a trip, open **Notes & lists** for shared notes and assigned checklist items. Add two located stops on one day to preview a route in the web day planner or mobile Places. Lines connect stops directly and times are estimates. Use the inbox to review activity. Mobile queues individual read receipts offline.

For foreign purchases, confirm the rate in trip currency per purchase unit. If the local rate table has no quote, enter a manual rate. No live rate feed or street routing service is configured. Native Google credential acquisition remains open. See the [QA log](docs/07-quality-assurance/QA_Audit_Log.md) for release limits.

> [MVP closure review · S0–8.6](docs/07-quality-assurance/MVP_Closure.md) — Local verification complete for selected flows. Pilot acceptance remains open.

Run `npm run dev` from the repository root after [one-time setup](docs/08-delivery/Setup_Guide.md). Open [Voyage](http://localhost:3001) and [Mailpit](http://127.0.0.1:8025) to read verification, invitation and reset emails. Press Ctrl+C to stop. Data stays on your Mac under `.local/postgres`. No payment, external database or email account required.

Under **Your profile → Security**, select **View active sessions**. Revoke a different session or sign out everywhere. Revocation blocks subsequent authorized requests. Reload a second browser to verify sign-out.

**Sprint 9 local review.** Under **Your profile → Sign-in and privacy**, schedule deletion or cancel during the 14-day grace period. Transfer shared trips first. The hourly worker checks ownership again, erases solo trips and credentials, and retains anonymized references for shared records.

Google is optional. For a configured web client, set `GOOGLE_WEB_CLIENT_ID` on both servers and `GOOGLE_WEB_CLIENT_SECRET` on the API. Register the exact web origin with a trailing slash as the redirect URI. A verified password account can link Google from Profile. The API also accepts native credentials with the corresponding `GOOGLE_IOS_CLIENT_ID` or `GOOGLE_ANDROID_CLIENT_ID`. Local tests use synthetic identities.

On mobile, open **Itinerary → Reorder stops**. Hold **Move** and drag onto another visible stop, or tap **Move** to use the buttons or enter a trip date. Clear the date to return a stop to Ideas. Changes queue offline. Viewers may confirm or reject pending payments addressed to them in an active trip. They cannot create or cancel payments.

The sections below describe the wider product roadmap. The current implementation covers email accounts, trip management, email invitations, ownership transfers and live collaboration in an open trip. See the [two-browser demo](docs/08-delivery/Setup_Guide.md#local-collaboration-demo).

Open a trip and select **Day planner** to schedule stops, move them between days and Ideas, restore deleted stops, or save places. The local regional map uses Natural Earth geometry and GeoNames town labels. Search covers cities and towns. Use coordinates or a map long press for a specific address or attraction. See the [planner guide](docs/08-delivery/Setup_Guide.md#day-planner).

The [Expo companion](docs/08-delivery/Setup_Guide.md#mobile-development-client) downloads new trips from the local API. After sign-in you can read trips, create one, add or rename stops and save places offline. Changes stay in an account-specific SQLite queue on that device. Sync runs on reconnect, foreground, local edits, change hints and a one-minute timer. Open **Details** to review conflicting stop notes, rejected edits and deleted stops. The local API requires numbered migrations through 010. Use disposable test accounts.

Open **Expenses** on web or mobile to record purchases in the trip currency or another supported currency, preview equal, exact, percentage or weighted shares, and review balances. Owners and editors can change, delete and restore entries. Mobile can queue purchases on a new offline trip. Wait for confirmation before editing the same entry again. In **Settle up**, review suggested payments or record a payment already made. Only confirmed payments affect balances. Mobile queues decisions until sync. Voyage does not transfer money.

## What Voyage is

Plan a trip day by day on a real map, split costs exactly, keep tickets and documents available offline, collaborate with roles and live updates, and (optionally) let AI propose itinerary changes that you approve. The product is fully functional without AI. The [Alpine White design system](docs/05-design/Design_System.md) pairs bundled mountain imagery with stone backgrounds, slate type and precise route labels. S8.5 covers the existing web and native clients.

| Area | Choice (see ADRs for reasoning and deviations) |
|---|---|
| Mobile | React Native + Expo SDK 58 + Expo Router; SQLite (Drizzle) as source of truth with a persistent outbox |
| Web | Next.js + Tailwind v4 + shadcn/ui |
| Backend | NestJS modular monolith (pragmatic Clean Architecture), PostgreSQL 16 + pgvector via Prisma 7.10.x |
| Realtime | Socket.IO **hints** + pull; correctness never depends on sockets |
| Sync | Server-ordered operations, per-trip gap-free sequence, field-level clocks, idempotent `opId`s, tombstones |
| Money | Integer minor units, largest-remainder splits, round-half-even FX, derived balances, DB-enforced invariants |
| AI | Provider-independent port over the AI SDK; read tools + proposal-only writes; human approval |
| Maps | MapLibre; provider ports for tiles/geocoding/routing (no public OSM endpoints in production) |
| Tooling | pnpm + Turborepo, Zod, OpenAPI, Jest/Supertest/Playwright/Maestro, Docker, GitHub Actions, OpenTelemetry |

## Release scope

48 MVP stories (32 in R1 and 16 in R2), 16 flagship additions in R3 and 48 unscheduled improvements in R4+. All 112 stories retain their IDs and acceptance criteria.

R1 delivers a collaborative web planner with email authentication, verified email invitations, role management, itinerary editing, map selection and saved places. R2 adds the offline mobile client, base-currency expenses, balances and settlements. R2 is a controlled pilot. Use test accounts until the privacy review and deletion workflow are ready for public use.

R3 adds Google sign-in and linking, account deletion, audit history, notes, checklists, in-app notifications, routes, FX and opt-in AI generation, chat and approved edits. R4+ retains all other improvements, including Apple login, budgets, bookings, documents, extraction, recommendations, semantic search, offline map regions and web caching.

Release labels indicate the earliest available capability. Shared endpoints and views expose only the fields and actions needed by active stories. Include basic expense and saved-place lists with their creation flows, and verification, reset and invitation emails with identity and invitation flows. Advanced filters, analytics, organisation and digests stay in R4+. All split methods in EXP-002 remain together to preserve the tested allocation rules. Enforce access control, data isolation, accessibility, privacy, idempotency and balance invariants from first use.

## Start here

1. **[Product vision](docs/01-requirements/Product_Vision.md)** — who Voyage serves and what the MVP covers.
2. **[docs/INDEX.md](docs/INDEX.md)** — map of every document.
3. Design inspiration: [design reference/](<design reference/>) (27 original images, unchanged) analysed in [docs/05-design/Design_References.md](docs/05-design/Design_References.md).

## Phase 1 by the numbers (full product inventory)

| Item | Count |
|---|---|
| Functional requirements | 112 (48 MVP, 16 flagship additions, 48 later improvements) |
| Non-functional requirements | 43 |
| Use cases / business rules | 26 / 42 |
| API operations (OpenAPI 3.1) | 128 |
| Database tables | 32 |
| Defined test cases | 280 requirement-derived + 20 cross-cutting + 43 non-functional + 22 executed database tests |
| ADRs | 10 |
| Planned sprints | 15 planning targets including S8.5 Alpine White before S9 |

## What was actually verified in Phase 1 (and what was not)

| Verified by execution | Result |
|---|---|
| PostgreSQL schema | Original baseline on 16.16 with pgvector 0.6.0. Revised schema on 18.7 with pgvector 1.0.0. Both runs matched 22 expected outcomes across 32 tables. Six additional integrity assertions passed on 18.7. |
| Money/settlement algorithms | Property-checked (20,000 + 20,000 + 2,000 randomised cases); golden vectors exported |
| `openapi.yaml` | Valid OpenAPI 3.1 (`openapi-spec-validator`). All 149 JSON examples passed schema checks. |
| Mermaid diagrams | 72/72 parsed. 72/72 SVGs rendered. See [audit log](docs/07-quality-assurance/QA_Audit_Log.md) |
| Design tokens | All 57 WCAG contrast pairs computed and passing; two palette issues found and corrected |
| Package versions | Read from the npm registry on 2026-12-19/20 |
| Design images | SHA-256 identical to the upload |

**Not verified (no code exists):** application behaviour, sync convergence, performance, provider free-tier limits, toolchain compatibility (TypeScript 7, Expo+MapLibre development build), AI quality, accessibility audits, store policies. These are tracked as spikes and risks.

## Repository layout of this blueprint

```text
voyage/
├── README.md
├── design reference/{mobile,web}/        original reference images (unchanged)
├── tools/verification/                  documentation checks
└── docs/
    ├── INDEX.md
    ├── 01-requirements/      vision, SRS, actors, use cases, stories, NFRs, RTM, edge cases, glossary
    ├── 02-architecture/      system, stack, clean architecture, ERD, schema (+ schema.sql, ddl-verification), UML, activity, SSD, sequence, state, deployment, ADR/
    ├── 03-api/               standards, 14 contracts, WebSocket contract, openapi.yaml
    ├── 04-engineering/       sync, conflicts, concurrency, money, auth, threat model, AI (3), errors, privacy, reference-vectors/
    ├── 05-design/            direction, system, references, screen specs, flows, accessibility, responsive, design-tokens.json
    ├── 06-project-management/ roadmap, backlog, sprints, logbook, risks
    ├── 07-quality-assurance/ strategy, test cases, acceptance criteria, QA audit log, performance, security
    └── 08-delivery/          CI/CD, deployment, observability, setup, Preliminary_Report.pdf
```

## Conventions

IDs: `FR-*`, `NFR-*`, `UC-*`, `BR-*`, `US-*`, `TC-*`, `ADR-*`, `R-*` (risks), `MS-*`/`WP-*` (screens). Diagrams are Mermaid. The SRS owns behaviour and release scope. The backlog owns sprint assignments. OpenAPI owns HTTP shapes, schema.sql owns the proposed database and design-tokens.json owns visual values. Maintain the companion tables manually in the same change. The original registry generator is unavailable. Run `python3 tools/verification/check_documentation.py`, `openapi-spec-validator docs/03-api/openapi.yaml` and `python3 tools/verification/check_api_examples.py` before merging. The example checker requires PyYAML and jsonschema.

## Status and ownership

Owner: Amr · Phase 2 · Sprint 4. Costs: free/open-source by design; paid or limited items are listed in the cost register (Technology_Stack.md).
