![Voyage — Plan together. Keep moving offline.](docs/portfolio/mockups/voyage.jpg)

# Voyage

**An offline-first travel planner for groups.** Build an itinerary on the web, change it from your phone without a signal, and split expenses in the currencies you actually paid in.

[Watch the 66-second demo](docs/portfolio/walkthrough.webm) · [Browse original screens](docs/portfolio/screens/README.md) · [Read the case study](docs/portfolio/Case_Study.md) · [Run locally](#run-locally)

## A day on the Ligurian coast

Noor adds the morning ferry to Vernazza. Amal sees it appear in the shared itinerary without refreshing. The group can follow the numbered stops on the map or use the day list to change the order, move a stop to another date, or save it for later in **Ideas**.

[![Five coastal stops on the desktop map and the reorder screen on iPhone 16](docs/portfolio/mockups/planner.jpg)](docs/portfolio/screens/web/day-planner.png)

The owner chooses who can edit or view the trip. Travellers can share notes, assign checklist items and follow changes through the trip inbox. Maps use bundled regional geography and town labels. Route lines are direct estimates.

## When the signal drops

The Expo app saves an edit and its queued operation in one SQLite transaction. If the app closes before the server replies, the phone can retry with the same operation ID. The server recognises duplicates and the phone pulls changes it missed.

[![Create a trip and queue an edit on iPhone, then explore saved places and a synced stop on Android](docs/portfolio/mockups/companion.jpg)](docs/portfolio/screens/README.md)

In the [Android restart test](docs/portfolio/README.md#the-same-destination-offline), a queued stop survived a force-stop and synced exactly once after reconnection. The iPhone 16 captures show synthetic data with offline mode simulated.

## Who owes what?

Amal paid **¥10,000** for three rail passes. At the fixture rate of 0.0067 USD per yen, that comes to **$67.00**. Voyage assigns the extra cent deterministically, giving shares of $22.34, $22.33 and $22.33.

| Noor records a payment | Amal confirms receipt |
|---|---|
| [![A pending payment leaves the balances unchanged](docs/portfolio/screens/web/pending.png)](docs/portfolio/screens/web/pending.png) | [![Noor’s balance reaches zero after confirmation](docs/portfolio/screens/web/receipt.png)](docs/portfolio/screens/web/receipt.png) |

Balances change only after confirmation. Voyage records payments made elsewhere and never moves money. The [shared money library](packages/money/index.js) uses integer minor units, half-even currency conversion and largest-remainder allocation. PostgreSQL checks that both sets of shares add up.

## A draft the group can review

The optional assistant proposes up to six stops for review. If someone edits a day before approval, Voyage skips that day and saves the remaining selections. The demo uses a deterministic local simulation. [How approval works](docs/portfolio/README.md)

[![A private proposal with the harbour visit and a nature walk selected for approval](docs/portfolio/draft.png)](docs/portfolio/screens/web/review.png)

## Run locally

Follow the [setup guide](docs/08-delivery/Setup_Guide.md) for first-time installation. With dependencies and Chromium cached, run the isolated demo using Node.js 24+, pnpm 12.30.1 and PostgreSQL 18 with `citext`. It uses fictional travellers in a temporary database and needs no API key.

```sh
pnpm install --offline --frozen-lockfile
NEXT_TELEMETRY_DISABLED=1 TURBO_TELEMETRY_DISABLED=1 pnpm build
bash tools/portfolio.sh demo
```

## Inside the project

| Area | Implementation |
|---|---|
| [Web](apps/web) | Next.js, React, MapLibre and the [Alpine White design system](docs/05-design/Design_System.md) |
| [Mobile](apps/mobile) | React Native, Expo Router, SQLite and an account-specific outbox |
| [API](apps/api) | NestJS modules, PostgreSQL transactions and Socket.IO change hints |
| [Shared packages](packages) | Permissions, money calculations and sync contracts |
| [Architecture](docs/portfolio/Case_Study.md) | System diagram, lost-reply sequence and schema overview |

## Verification

The [local audit](docs/07-quality-assurance/QA_Audit_Log.md) passed 90 API, mobile and web tests, 12 journeys in each of three browser engines and 42,000 financial cases. The [story review](docs/07-quality-assurance/Portfolio_Review.md) verified 41 of 64 scenarios and documented limits for the other 23.

[Feature guide](docs/08-delivery/Feature_Guide.md) · [OpenAPI](docs/03-api/openapi.yaml) · [Design and image credits](docs/05-design/Design_References.md) · [Documentation](docs/INDEX.md)
