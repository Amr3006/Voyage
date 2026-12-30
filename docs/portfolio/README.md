# Voyage · One trip, three travellers

[Watch the captioned walkthrough, 66 seconds](walkthrough.webm) · [Original screens](screens/README.md) · [Technical case study](Case_Study.md) · [CV and interview notes](Interview.md) · [Evidence register](../07-quality-assurance/Portfolio_Review.md)

A ferry changes, someone loses signal and three travellers share a bill in a different currency. Voyage keeps the itinerary editable on mobile, shows who owes what and lets the group review proposed stops before anyone adds them.

![A route list and map identify the same ferry at Vernazza harbour](coast.png)

## Run it locally

Use a clean checkout with Node 24 or newer, pnpm 12.30.1, PostgreSQL 18 client and server binaries including citext, the cached lockfile dependencies and Playwright Chromium. Put the PostgreSQL tools on PATH. Use a non-root account. On the tested Mac the PostgreSQL directory was /opt/homebrew/opt/postgresql@18/bin. If the installed browser is outside Playwright’s expected cache, export chromium_path with the local executable path. The same convention applies to firefox_path and webkit_path.

```sh
pnpm install --offline --frozen-lockfile
NEXT_TELEMETRY_DISABLED=1 TURBO_TELEMETRY_DISABLED=1 pnpm build
bash tools/portfolio.sh demo
```

This is an automated browser walkthrough. It starts a temporary trust-authenticated cluster on loopback 56414, checks its data directory, migrates 001–013 and starts the API and web on 3310 and 3311. Reserve 3312 for local test mail. Run on a private workstation. The fixture registers synthetic accounts and seeds roles directly. The editor uses authenticated HTTP while Playwright drives the owner's browser. The test verifies the resulting database against a restored copy. On exit it stops and discards the cluster. Repeat the last command for a reset. No development server, owner account, model key or persistent trip is required.

For a fresh recording run `CAPTURE_DIR="$PWD/.local/captures" RECORD_DEMO=1 bash tools/portfolio.sh demo`. Copy the WebM from apps/web/test-results before running another browser suite. Use `bash tools/portfolio.sh api chromium firefox webkit` for the broader database and browser checks. Run mobile and web unit suites with `pnpm --filter @voyage/mobile test` and `pnpm --filter @voyage/web test`. The native sequence below is separate.

## Walkthrough and transcript

| Approximate time | Action and visible result |
|---|---|
| [00–11](crew.png) | Amal owns the Ligurian coast trip. Noor edits and Lina views. Personal AI consent starts off. |
| [11–22](coast.png) | Noor adds Morning ferry at 08:30. Amal sees it without refreshing. The numbered stop links to saved Vernazza harbour. The list works independently of the map. |
| [22–33](pending.png) | Amal paid JPY 10,000 for rail passes. The confirmed synthetic rate of 0.00670000 USD per yen gives 6,700 cents. The yen split is 3,334 / 3,333 / 3,333. Conversion and allocation give 2,234 / 2,233 / 2,233 cents. Noor reports a payment. The pending row leaves all balances unchanged. |
| [33–44](receipt.png) | Amal confirms receipt. Noor owes zero. Lina still owes USD 22.33 in the recording. Only a ledger entry changes. Voyage transfers no funds. |
| [44–55](draft.png) | After an explicit preferences update, the local simulation proposes six visits including the saved harbour. Amal selects May 3 and 4. |
| [55–66](decision.png) | Noor adds a May 4 picnic before approval. The decision reads “partially applied”. The test verifies that May 3 was added, the picnic survived and no other draft visit was created. After consent withdrawal it adds an evening stroll manually. |

Member IDs determine ties. A fresh run may assign the extra cent to a different traveller. The script computes Noor’s payment from the returned balance. The recording uses the deterministic simulation throughout.

## The same destination offline

Separate Android API 36 development build, fresh EUR fixture, no financial records. Metro stayed connected. API forwarding was removed during airplane mode. Open the cached trip, type Harbour in Stop title, leave the date empty and tap Add stop. Force-stop the app, reopen with Metro, open the cached trip, restore API forwarding and disable airplane mode. Check the server for one Harbour row at version 1. The host crash tests repeat the transaction boundaries independently.

| Saved locally | After process restart | Reconnected |
|---|---|---|
| ![Harbour in Ideas and one pending](offline.jpg) | ![Offline trip list still shows one pending](restart.jpg) | ![Synced itinerary includes Harbour](device.jpg) |

All images are local captures of synthetic fixtures. The [landscape notes](../05-design/Design_References.md) describe the original illustrations. Regional geometry uses Natural Earth via world-atlas and populated place labels use GeoNames via all-the-cities. Keep map attribution visible. No external publication or distribution approval is implied.
