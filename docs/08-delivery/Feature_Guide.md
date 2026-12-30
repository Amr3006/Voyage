# Voyage feature guide

For a disposable trip, start with the [automated walkthrough](../portfolio/README.md). For interactive use, follow the [development setup](Setup_Guide.md) first.

## Plan with AI

Use only a disposable PostgreSQL database with migrations 001–013 for the local demo. AI defaults off. With the server flag and personal consent enabled, open an editable trip and choose **Assistant → Plan with AI** on web or a synced, connected phone. Try “Nature walk and local food”, choose a pace and select any required saved places. Leave dates blank for the trip or enter comma-separated trip dates such as `2028-02-28, 2028-02-29`. **Fill empty days** skips occupied days. **Append** looks for room alongside existing stops.

**Generate draft** creates a private proposal with up to six one-hour stops. Review the titles, dates and local times. Select the stops you want and choose **Approve selected**. If interrupted, refresh the private chat and choose **Review proposal**. Changed days and saved places can make a proposal stale. Reject or regenerate as needed. Approved stops sync like manual entries.

The simulation recognises a few English themes and saved-place names. Budget level changes activity suggestions only. It cannot verify prices, travel times or opening hours. It never records expenses. No external provider receives data. See the [fixture results](../../evals/results/s13.md) and [remaining checks](../06-project-management/Product_Backlog.md).

## Trip assistant

Use a disposable database with numbered migrations 001–013. AI is off by default. For a local simulation, enable the server flag and account consent described below, then open a trip and choose **Assistant**. Mobile requires a connection and a synced trip. Messages and approvals never enter the offline queue.

Ask “What is on day 3?”, “When is Museum?” or “Show Ideas”. The assistant cites itinerary records. Editors and owners can try “Move Museum to day 2 morning; add Lunch on day 3”. Review the proposed dates and times, select individual changes and choose **Approve selected** or **Reject proposal**. Approval closes the proposal. Changed targets are skipped. Proposals expire after 24 hours.

The local parser supports day and title queries, additions, moves, renames and removals. Use a day number or exact date when a weekday occurs twice. This is a deterministic simulation with no external inference. Private messages are stored on the local server. Delete a chat to remove its history and proposals. Approved itinerary changes remain.

## Simulation settings

Apply numbered migrations 001–013. AI defaults to off. On web, open **Your profile → View AI preferences**. On mobile, use **AI preferences** below your trip list while connected. Consent changes require the server and never enter the offline queue. You can withdraw consent even during a provider outage.

For a disposable local API only, set `AI_ENABLED=true` and opt in to run a check. The two built-in providers are deterministic fixtures with no network access. No keys are needed. A check reserves 64 simulated tokens. Defaults are 10,000 tokens and 100 requests per user per UTC day, configurable with `AI_DAILY_TOKENS` and `AI_DAILY_REQUESTS`. Set `AI_PRIMARY_DOWN=true` to exercise fallback and also `AI_SECONDARY_DOWN=true` for outage. To stop new requests across processes immediately, run `UPDATE ai_control SET stopped=true` on the disposable database. Clearing that flag still requires server enablement and personal consent.

The mobile Google buttons require an optional VoyageGoogle native credential module, absent from this build. No external provider is required for email login or core planning.

## Notes, routes and currency

Apply numbered migrations 001–013 to a disposable PostgreSQL database for testing. In a trip, open **Notes & lists** for shared notes and assigned checklist items. Add two located stops on one day to preview a route in the web day planner or mobile Places. Lines connect stops directly and times are estimates. Use the inbox to review activity. Mobile queues individual read receipts offline.

For foreign purchases, confirm the rate in trip currency per purchase unit. If the local rate table has no quote, enter a manual rate. No live rate feed or street routing service is configured. Native Google credential acquisition remains open. See the [QA log](../07-quality-assurance/QA_Audit_Log.md) for release limits.

## Accounts and collaboration

Run `npm run dev` from the repository root after [one-time setup](../08-delivery/Setup_Guide.md). Open [Voyage](http://localhost:3001) and [Mailpit](http://127.0.0.1:8025) to read verification, invitation and reset emails. Press Ctrl+C to stop. Data stays on your Mac under `.local/postgres`. No payment, external database or email account required.

Under **Your profile → Security**, select **View active sessions**. Revoke a different session or sign out everywhere. Revocation blocks subsequent authorized requests. Reload a second browser to verify sign-out.

Under **Your profile → Sign-in and privacy**, schedule deletion or cancel during the 14-day grace period. Transfer shared trips first. The hourly worker checks ownership again, erases solo trips and credentials, and retains anonymized references for shared records.

Google is optional. For a configured web client, set `GOOGLE_WEB_CLIENT_ID` on both servers and `GOOGLE_WEB_CLIENT_SECRET` on the API. Register the exact web origin with a trailing slash as the redirect URI. A verified password account can link Google from Profile. The API also accepts native credentials with the corresponding `GOOGLE_IOS_CLIENT_ID` or `GOOGLE_ANDROID_CLIENT_ID`. Local tests use synthetic identities.

On mobile, open **Itinerary → Reorder stops**. Hold **Move** and drag onto another visible stop, or tap **Move** to use the buttons or enter a trip date. Clear the date to return a stop to Ideas. Changes queue offline. Viewers may confirm or reject pending payments addressed to them in an active trip. They cannot create or cancel payments.

## Planning and expenses

Voyage supports email accounts, trip management, email invitations, ownership transfers and live collaboration in an open trip. See the [two-browser demo](../08-delivery/Setup_Guide.md#local-collaboration-demo).

Open a trip and select **Day planner** to schedule stops, move them between days and Ideas, restore deleted stops, or save places. The local regional map uses Natural Earth geometry and GeoNames town labels. Search covers cities and towns. Use coordinates or a map long press for a specific address or attraction. See the [planner guide](../08-delivery/Setup_Guide.md#day-planner).

The [Expo companion](../08-delivery/Setup_Guide.md#mobile-development-client) downloads new trips from the local API. After sign-in you can read trips, create one, add or rename stops and save places offline. Changes stay in an account-specific SQLite queue on that device. Sync runs on reconnect, foreground, local edits, change hints and a one-minute timer. Open **Details** to review conflicting stop notes, rejected edits and deleted stops. The local API requires numbered migrations through 013. Use disposable test accounts.

Open **Expenses** on web or mobile to record purchases in the trip currency or another supported currency, preview equal, exact, percentage or weighted shares, and review balances. Owners and editors can change, delete and restore entries. Mobile can queue purchases on a new offline trip. Wait for confirmation before editing the same entry again. In **Settle up**, review suggested payments or record a payment already made. Only confirmed payments affect balances. Mobile queues decisions until sync. Voyage does not transfer money.
