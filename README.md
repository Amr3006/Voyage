![Voyage — Plan together. Keep moving offline.](docs/portfolio/mockups/voyage.jpg)

# Voyage

**An offline-first travel planner for groups.** Build an itinerary on the web, change it from your phone without a signal, and split expenses in the currencies you actually paid in.

[Watch the 66-second demo](docs/portfolio/walkthrough.webm) · [Browse original screens](docs/portfolio/screens/README.md) · [Read the case study](docs/portfolio/Case_Study.md) · [Run locally](#run-locally)

## A day on the Ligurian coast

Noor adds the morning ferry to Vernazza. Amal sees it appear in the shared itinerary without refreshing. The group can follow the numbered stops on the map or use the day list to change the order, move a stop to another date, or save it for later in **Ideas**.

[![Desktop planner with five stops along the Italian coast and the same day in a narrow browser](docs/portfolio/mockups/planner.jpg)](docs/portfolio/screens/web/day-planner.png)

The owner chooses who can edit or view the trip. Travellers can share notes, assign checklist items and follow changes through the trip inbox. Maps use bundled regional geography and town labels. Route lines are direct estimates.

## When the signal drops

The Expo app saves an edit and its queued operation in one SQLite transaction. If the app closes before the server replies, the phone can retry with the same operation ID. The server recognises duplicates and the phone pulls changes it missed.

[![Four Android emulator captures showing trip creation, an offline trip, saved places and a synced stop](docs/portfolio/mockups/companion.jpg)](docs/portfolio/screens/README.md)

**Tested on Android.** With the API disconnected, the test added a stop called *Harbour*, force-stopped the app and reopened it. The pending edit was still there. After reconnecting, PostgreSQL contained one Harbour row at version 1. [See the restart sequence](docs/portfolio/README.md#the-same-destination-offline).

## Who owes what?

Amal paid **¥10,000** for three rail passes. At the fixture rate of 0.0067 USD per yen, that comes to **$67.00**. Voyage assigns the extra cent deterministically, giving shares of $22.34, $22.33 and $22.33.

| Noor records a payment | Amal confirms receipt |
|---|---|
| [![A pending payment leaves the balances unchanged](docs/portfolio/screens/web/pending.png)](docs/portfolio/screens/web/pending.png) | [![Noor’s balance reaches zero after confirmation](docs/portfolio/screens/web/receipt.png)](docs/portfolio/screens/web/receipt.png) |

Balances change only after confirmation. Voyage records payments made elsewhere and never moves money. The [shared money library](packages/money/index.js) uses integer minor units, half-even currency conversion and largest-remainder allocation. PostgreSQL checks that both sets of shares add up.

## A draft the group can review

The assistant is **off by default**. With consent, it can answer questions about the itinerary or propose up to six stops. In the [walkthrough](docs/portfolio/README.md), Amal selects visits for May 3 and 4. Noor adds a picnic on May 4 before approval. Voyage adds the May 3 visit and skips the changed day.

[![A private proposal with the harbour visit and a nature walk selected for approval](docs/portfolio/draft.png)](docs/portfolio/screens/web/review.png)

The demo uses a deterministic local simulation. The separate [Gemini test adapter](docs/08-delivery/Setup_Guide.md) is restricted to a synthetic exercise. Live provider results remain unverified.

## Run locally

The automated demo creates a temporary database, seeds three fictional travellers, drives Chromium, checks a restored backup and shuts everything down. Run it again for a fresh trip. No account, API key or hosting is required.

Use **Node.js 24+**, **pnpm 12.30.1**, **PostgreSQL 18** tools with `citext` on PATH, a populated pnpm cache and an installed Playwright Chromium browser. Run as a non-root user on a private workstation.

```sh
pnpm install --offline --frozen-lockfile
NEXT_TELEMETRY_DISABLED=1 TURBO_TELEMETRY_DISABLED=1 pnpm build
bash tools/portfolio.sh demo
```

For a first-time install or an interactive session, follow the [setup guide](docs/08-delivery/Setup_Guide.md). After setup, `npm run dev` starts the [web app](http://localhost:3001) and [local mail viewer](http://127.0.0.1:8025). This mode keeps local development data between sessions.

## Inside the project

| Area | Implementation |
|---|---|
| [Web](apps/web) | Next.js, React, MapLibre and the [Alpine White design system](docs/05-design/Design_System.md) |
| [Mobile](apps/mobile) | React Native, Expo Router, SQLite and an account-specific outbox |
| [API](apps/api) | NestJS modules, PostgreSQL transactions and Socket.IO change hints |
| [Shared packages](packages) | Permissions, money calculations and sync contracts |
| [Architecture](docs/portfolio/Case_Study.md) | System diagram, lost-reply sequence and schema overview |

## Verification

The [30 December 2026 local audit](docs/07-quality-assurance/QA_Audit_Log.md) recorded the following results on synthetic data.

| Check | Result |
|---|---|
| API, mobile host and web unit tests | 43, 44 and 3 passed |
| Chromium, Firefox and WebKit | 12 journeys passed per engine |
| Financial calculations | 42,000 generated cases passed |
| Offline convergence | 10,000 seeded schedules exercised |
| Itinerary simulation | 30 fixtures produced 101 proposed stops |
| Clean setup | Two independent installs, builds, walkthroughs and restores passed |

The [64-story review](docs/07-quality-assurance/Portfolio_Review.md) records **41 verified and 23 limited** local scenarios. Physical-device acceptance, comprehensive screen-reader testing, live integrations and production operations remain open.

<details>
<summary>Run the broader checks</summary>

After building, install or locate all three Playwright browsers as described in the [walkthrough](docs/portfolio/README.md). The database runner creates isolated fixtures for each test group.

```sh
pnpm lint
pnpm typecheck
pnpm --filter @voyage/mobile test
pnpm --filter @voyage/web test
bash tools/portfolio.sh api chromium firefox webkit
python3 tools/verification/check_documentation.py
```

</details>

[Feature guide](docs/08-delivery/Feature_Guide.md) · [OpenAPI](docs/03-api/openapi.yaml) · [Design and image credits](docs/05-design/Design_References.md) · [Backlog](docs/06-project-management/Product_Backlog.md) · [Documentation index](docs/INDEX.md)
