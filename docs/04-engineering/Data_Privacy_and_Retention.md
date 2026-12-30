# Data Privacy and Retention

### S13 local simulation

Generation reads the prompt, schedule and active saved place names within the authorised trip. A digest supports idempotency. Only slot count reaches the local fixture. Private proposals store selected place references and titles. Queued slots are cleared on completion or failure. No raw generation prompt enters the transcript, audit log or offline store. Deleting the chat cascades to proposals and removes related inbox notices. Approved stops remain shared itinerary records. Existing proposal and chat cleanup periods apply.

> Privacy-by-design controls for GDPR-style obligations (NFR-PRV-001..003). This is an engineering plan, not legal advice; a lawyer should review the final privacy policy before public launch.

## 1. Data inventory

| Data class | Examples | Purpose | Storage | Sensitivity |
|---|---|---|---|---|
| Account | email, display name, locale, password hash, OAuth subject | Authentication, collaboration | PostgreSQL | Medium |
| Preferences | currency, travel styles, food preferences, AI flags | Personalisation | PostgreSQL | Medium |
| Trip content | itinerary, places, notes, checklists | Core product | PostgreSQL (+ SQLite on devices) | High (location/time patterns) |
| Ledger | expenses, settlements | Core product | PostgreSQL | High |
| Documents | tickets, receipts, passport/visa/insurance | Core product | Object storage (+ device cache) | Critical for sensitive kinds |
| Device data | push token, platform, app version | Notifications | PostgreSQL | Low–Medium |
| Operational | audit events, logs, traces, metrics | Security, operations | DB / log backend | Medium (redacted) |
| AI data | conversations, proposals, embeddings, usage counters | AI features | PostgreSQL | High |

## 2. Principles

Data minimisation (collect only what a feature needs); purpose limitation; privacy-protective defaults (AI off; sensitive documents uploader-only; no analytics SDKs in MVP); user control (export, delete, mute, opt-out); transparency (in-app disclosure of what AI receives); security (see threat model).

## 3. Retention schedule

| Data | Retention | Mechanism |
|---|---|---|
| Active account and trip data | While account/trip exists | — |
| Soft-deleted entities (tombstones) | 90 days (UI restore 30 days) | Nightly purge job |
| Soft-deleted trips | 30 days then purged with children and blobs; devices learn of the deletion via the trip tombstone (≤ 30 days) or a `revoked` pull response (after purge) | Purge job |
| Refresh tokens | Until expiry (≤ 180 days) or revocation + 30 days | Cleanup job |
| Auth/reset tokens | Expiry + 7 days | Cleanup job |
| `processed_operations` | 30 days | Cleanup job |
| `idempotency_keys` | 24 h | Cleanup job |
| `change_log` | 90 days | Compaction job |
| Notifications | 90 days (read) / 180 days (unread) | Cleanup job |
| Audit events | 12 months | Cleanup job |
| AI conversations/messages | 90 days (user can delete earlier); prompts/raw model I/O **not logged** (token counts only) | Cleanup job |
| AI proposals | 30 days after decision/expiry | Cleanup job |
| Embeddings | Deleted with source entity | FK cascade / job |
| Exports | 24 h after ready | Job |
| Logs/traces | 14–30 days on the free tier backend | Provider setting |
| Backups | 30 days rolling; encrypted | Backup job |
| Account after deletion request | 14-day grace, then erased; backups age out within 30 days | Deletion job |

## 4. User rights implementation

| Right | Implementation |
|---|---|
| Access / portability | `POST /users/me/exports` → archive (JSON + files) within 24 h; signed URL valid 24 h |
| Rectification | Profile/preferences editing |
| Erasure | `POST /users/me/deletion` (14-day grace); anonymises authored shared content ("Former member"), removes memberships, tokens, devices, preferences, embeddings, conversations and blobs; blocked while owning shared trips |
| Restriction/objection | AI opt-out toggle; notification preferences |
| Consent | AI opt-in is explicit and revocable; no tracking consent needed as no tracking is used in MVP |

## 5. Third-party sharing

| Recipient | Data | Basis | Controls |
|---|---|---|---|
| OIDC providers | Sign-in tokens | User action | Minimal scopes (openid, email, profile) |
| E-mail provider | Recipient address, message | Transactional | No marketing use |
| Expo push / APNs / FCM | Device token, notification text (kept generic, e.g. "New expense in Kyoto trip") | Notifications | No sensitive details in push bodies |
| Geo providers | Query strings, coordinates (no user identifiers; requests proxied by the API) | Feature | Proxy strips identifiers |
| FX provider | Currency pair and date | Feature | — |
| LLM/embedding provider | Minimal trip context for the request (never sensitive documents or identifiers) | Explicit AI opt-in | Provider data-use terms reviewed; free-tier terms may permit provider-side use of inputs, which is disclosed; kill switch; swap to a no-training/paid provider |
| Hosting (Neon/Render/R2/Vercel) | All stored data | Processing | Provider DPAs, EU region where available |

## 6. Children, location and special categories

The app is not directed at children (minimum age per store/legal requirements, to be stated in terms). Location data are user-entered places, not continuous device tracking (no background location in MVP). Passport/visa/insurance documents are treated as high-risk: uploader-only, never AI, optional biometric gate on device. The app must not require health or other special-category data.

## 7. Breach readiness

Detection (alerts on auth anomalies, token-reuse spikes), containment (global session revocation, key rotation, kill switches), assessment and notification procedure (72-hour supervisory-authority window if applicable), post-mortem. Runbook skeleton in [Deployment_Guide.md](../08-delivery/Deployment_Guide.md).

## 8. Privacy testing

TC-XC-018 (deletion completeness), NFR-PRV-001 export/delete timings, NFR-PRV-002 context-builder tests, log-redaction tests (TC-XC-008), and a periodic data-flow review whenever a new provider is added.
