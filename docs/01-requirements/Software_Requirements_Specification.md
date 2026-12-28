# Software Requirements Specification — Voyage

> **Status:** Proposed baseline v0.1 (Phase 1) · **Audience:** engineers, QA, product · **Standard:** structured after ISO/IEC/IEEE 29148 (adapted for a solo portfolio project).

## 1. Introduction

### 1.1 Purpose
This document specifies what Voyage must do and the qualities it must have. It is the contractual source for [User_Stories.md](User_Stories.md), [Requirements_Traceability_Matrix.md](Requirements_Traceability_Matrix.md), the API contracts and the test cases. Where this document and any other disagree, **this document wins** until an ADR amends it.

### 1.2 Scope
Voyage is an AI-assisted, offline-first, collaborative travel-planning platform delivered as an Expo/React Native mobile app, a Next.js web app and a NestJS modular-monolith API. The product is fully functional without AI; AI features are opt-in enhancements (BR-AI-01).

### 1.3 Definitions
See [Glossary.md](Glossary.md). Requirement IDs follow `FR-<AREA>-<NNN>` (functional), `NFR-<CAT>-<NNN>` (non-functional), `UC-NN` (use case), `BR-<AREA>-NN` (business rule), `TC-<FR or NFR id>.<n>` (test case).

### 1.4 Priorities and releases

| Priority | Meaning | Releases | Count |
|---|---|---|---|
| M — MVP | Controlled pilot | R1–R2 | 48 |
| A — Flagship | Post-MVP release | R3 | 16 |
| I — Improvement | Retained without a sprint commitment | R4+ | 48 |

R1 delivers a collaborative web planner with email authentication, verified email invitations, role management, itinerary editing, map selection and saved places. R2 adds the offline mobile client, base-currency expenses, balances and settlements. R2 is a controlled pilot. Use test accounts until the privacy review and deletion workflow are ready for public use.

R3 adds Google sign-in and linking, account deletion, audit history, notes, checklists, in-app notifications, routes, FX and opt-in AI generation, chat and approved edits. R4+ retains all other improvements, including Apple login, budgets, bookings, documents, extraction, recommendations, semantic search, offline map regions and web caching.

Release labels indicate the earliest available capability. Shared endpoints and views expose only the fields and actions needed by active stories. Include basic expense and saved-place lists with their creation flows, and verification, reset and invitation emails with identity and invitation flows. Advanced filters, analytics, organisation and digests stay in R4+. All split methods in EXP-002 remain together to preserve the tested allocation rules. Enforce access control, data isolation, accessibility, privacy, idempotency and balance invariants from first use.

## 2. Overall description

### 2.1 Product perspective
Voyage is a new standalone product. It depends on external providers behind replaceable ports: OAuth (Google, Apple), map tiles/geocoding/routing, FX rates, e-mail, push, object storage and LLM providers (see [Technology_Stack.md](../02-architecture/Technology_Stack.md) and ADR-009). A context diagram is in [System_Architecture.md](../02-architecture/System_Architecture.md).

### 2.2 User classes
See [Actor_Classifications.md](Actor_Classifications.md): Guest, User, Invitee, trip roles Owner / Editor / Viewer, Platform operator, and external systems.

### 2.3 Operating environment
Mobile: iOS and Android via Expo SDK 58 (minimum OS versions per Expo SDK 58; verify in S4). Web: evergreen browsers (last two versions). Server: Node.js LTS on Linux containers, PostgreSQL 16+ with pgvector.

### 2.4 Constraints
- Free and open-source technologies and free-tier hosting where practical; every paid or quota-limited item is declared in the cost register.
- Solo developer; schedule assumes part-time capacity (see [Sprint_Planning.md](../06-project-management/Sprint_Planning.md)).
- Third-party provider terms (OSM tile and Nominatim policies, store policies) constrain architecture (ADR-009).
- Offline-first applies to the mobile app; the web app is online-first with a read cache planned for R4+.

### 2.5 Assumptions and dependencies
- A1 Users have a smartphone for mobile features; web users have a modern browser.
- A2 Trips are small groups (≤ 30 members); real-time co-editing of the same text field is rare.
- A3 Currency exchange rates are *suggestions*; users confirm the rate stored on an expense.
- A4 Free-tier AI quotas are sufficient for development and demos; production use may require a paid provider (flagged, never silently enabled).
- A5 Items on a trip use the trip timezone; cross-timezone travel is represented by timezone-aware bookings, not per-item timezones.
- A6 Public services (OSM Nominatim, public OSRM) are **not** used for production traffic (ADR-009).

## 3. System features (functional requirements)

Every requirement uses *shall* (mandatory within its priority) or *should/could* (F-priority). Acceptance criteria and tests are in [Acceptance_Criteria.md](../07-quality-assurance/Acceptance_Criteria.md) and [Test_Cases.md](../07-quality-assurance/Test_Cases.md).

### 3.1 Module: identity

| ID | Priority | Release | Requirement |
|---|---|---|---|
| FR-AUTH-001 | MVP | R1 | **Email registration.** The system shall create an account from email, password (12-128 chars (consecutive spaces count once for the minimum), not in a common-password list) and display name, hash the password with argon2id, and send an email-verification message. |
| FR-AUTH-002 | MVP | R1 | **Email sign-in with throttling.** The system shall authenticate email+password sign-ins in constant time, return one identical error for unknown email and wrong password, and apply progressive throttling per account and per IP. |
| FR-AUTH-003 | Flagship | R3 | **Google sign-in.** The system shall support Google sign-in and sign-up using OIDC (native ID-token flow on mobile, authorization-code + PKCE on web) with signature, issuer, audience, expiry and nonce validation. |
| FR-AUTH-004 | Improvement | R4+ | **Apple sign-in.** The system shall support Sign in with Apple, accepting the user's name only on first sign-in and handling private-relay email addresses. |
| FR-AUTH-005 | Flagship | R3 | **Account linking without takeover.** The system shall link an OAuth identity to an existing account only from an authenticated session or after the user proves ownership of the existing account, and shall never auto-merge accounts on an unverified provider email. |
| FR-AUTH-006 | MVP | R1 | **Email verification.** The system shall verify email ownership with a single-use token valid for 24 hours and allow resending with rate limits. |
| FR-AUTH-007 | MVP | R1 | **Password reset.** The system shall reset passwords through a single-use one-hour token, always answer the request with 202, and revoke all sessions on success. |
| FR-AUTH-008 | MVP | R1 | **Sessions and token rotation.** The system shall issue 15-minute access tokens and rotating 30-day refresh tokens, detect refresh-token reuse by revoking the token family, and let users list and revoke sessions. |
| FR-AUTH-009 | Improvement | R4+ | **Change password.** The system shall let a user change their password with the current password and revoke every other session. |
| FR-AUTH-010 | Improvement | R4+ | **TOTP multi-factor authentication.** The system should support TOTP-based second-factor authentication with recovery codes. |
| FR-USR-001 | MVP | R1 | **Profile management.** The system shall let a user view and edit display name, avatar, locale and timezone. |
| FR-USR-002 | Improvement | R4+ | **Travel and app preferences.** The system shall store home currency, unit system, theme, travel styles, pace, budget level and food preferences, with defaults applied to new trips. |
| FR-USR-003 | Improvement | R4+ | **Notification preferences.** The system shall let users enable or disable push, email and digest channels globally and mute individual trips. |
| FR-USR-004 | Flagship | R3 | **Account deletion.** The system shall let a user request account deletion with a 14-day grace period, block deletion while they own trips with other members, and then erase or anonymise personal data. |
| FR-USR-005 | Improvement | R4+ | **Personal data export.** The system shall produce a downloadable archive (JSON plus uploaded files) of everything the user owns or authored within 24 hours of request. |
| FR-USR-006 | Improvement | R4+ | **Device registration.** The system shall register devices with push tokens, refresh them on app start, and remove them on sign-out. |

### 3.2 Module: trips

| ID | Priority | Release | Requirement |
|---|---|---|---|
| FR-TRP-001 | MVP | R1 | **Create a trip.** The system shall create a trip with title, destination, dates (end >= start, span <= 180 days), IANA timezone and base currency, and make the creator the owner. In R1, the system shall also open a basic trip summary after creation showing at least the trip's title, destination and dates. |
| FR-TRP-002 | MVP | R1 | **Trip list and search.** The system shall list the user's trips bucketed as ongoing, upcoming, past and archived with text search. |
| FR-TRP-003 | MVP | R1 | **Edit trip details.** The system shall let editors edit trip details with optimistic concurrency, and flag (not delete) itinerary items that fall outside new dates. |
| FR-TRP-004 | MVP | R1 | **Archive and delete trips.** The system shall let the owner archive (read-only) or soft-delete a trip, retaining deleted trips for 30 days before purge. |
| FR-TRP-005 | Improvement | R4+ | **Duplicate trip as template.** The system shall duplicate a trip's itinerary skeleton, places and checklists (not expenses, documents or members) into a new trip with shifted dates. |
| FR-TRP-006 | Improvement | R4+ | **Trip overview.** The system shall present a per-trip overview: dates, countdown, next item, budget status, balance, pending settlements and open conflicts. |
| FR-TRP-007 | Improvement | R4+ | **Custom cover photo.** The system should allow a custom cover image uploaded as a document-class file, falling back to a generated topographic cover. |
| FR-MEM-001 | MVP | R1 | **Role-based access control.** Viewers may only confirm or reject a pending settlement payable to their own active membership on a live, unarchived trip. Other trip writes remain forbidden to viewers. The system shall enforce Owner, Editor and Viewer permissions on every REST, sync, WebSocket and AI-tool path through one shared policy, denying by default and revealing no information about trips the caller does not belong to. |
| FR-MEM-002 | MVP | R1 | **View members.** The system shall list members with role, colour and join date. |
| FR-MEM-003 | MVP | R1 | **Change role, remove, leave.** The system shall let the owner change roles and remove members and let any non-owner leave, revoking access immediately. |
| FR-MEM-004 | MVP | R1 | **Transfer ownership.** The system shall transfer ownership to an existing user-member atomically, demoting the previous owner to Editor, keeping exactly one owner. |
| FR-MEM-005 | Improvement | R4+ | **Placeholder participants.** The system shall allow participants without accounts (placeholders) for expense splitting and let them be claimed through an invitation. |
| FR-MEM-006 | MVP | R1 | **History retention after removal.** The system shall retain a removed member's authored content and expense attribution while hiding their access and personal data per retention rules. |
| FR-INV-001 | MVP | R1 | **Email invitations.** The system shall invite by email with a role (Editor or Viewer) and a 7-day default expiry, sending a message containing a single-use tokenised link. |
| FR-INV-002 | Improvement | R4+ | **Shareable invite links.** The system shall create revocable invite links with role, expiry (<= 30 days) and maximum uses (<= 50). |
| FR-INV-003 | MVP | R1 | **Preview, accept, decline.** The system shall show an invitation preview, and on acceptance create the membership atomically, increment use count and notify the owner. |
| FR-INV-004 | MVP | R1 | **Manage invitations.** The system shall let the owner list and revoke pending invitations. |
| FR-INV-005 | MVP | R1 | **Email-bound invitations.** The system shall require that the accepting account has a verified email equal to the invited email for email invitations. |
| FR-AUD-001 | Flagship | R3 | **Audit trail.** The system shall record audit events for role changes, removals, invitation creation, ownership transfer, deletions, exports and AI approvals, retained 12 months. |

### 3.3 Module: itinerary

| ID | Priority | Release | Requirement |
|---|---|---|---|
| FR-ITN-001 | MVP | R1 | **Day-by-day itinerary.** The system shall present itinerary items grouped by trip day in order, with a separate Ideas bucket for unscheduled items. |
| FR-ITN-002 | MVP | R1 | **Itinerary item CRUD.** The system shall create, edit and delete items with type, title, notes, times, duration, place, location and cost estimate, validating inputs. |
| FR-ITN-003 | MVP | R1 | **Drag-and-drop reordering.** The system shall let editors reorder items within a day and move them across days by drag-and-drop (web) or long-press drag (mobile), persisting order with fractional indexing so that concurrent moves never collide. |
| FR-ITN-004 | MVP | R1 | **Times, durations and overlap warnings.** The system shall store times as local wall-clock values in the trip timezone, compute durations, and warn (not block) on overlapping timed items. |
| FR-ITN-005 | Improvement | R4+ | **Link items to places and bookings.** The system shall let an item reference a saved place or booking and show its coordinates on the map. |
| FR-ITN-006 | MVP | R1 | **Undo and restore deletes.** The system shall soft-delete items, offer immediate undo, and allow restore for 30 days. |
| FR-ITN-007 | Improvement | R4+ | **Deterministic day-route optimisation.** The system shall suggest a reordered day minimising total travel time using nearest-neighbour plus 2-opt over a routing matrix, honouring fixed-time items, never mutating data until applied. |
| FR-ITN-008 | Improvement | R4+ | **Calendar export.** The system shall export the itinerary as an iCalendar file with correct timezones. |
| FR-ITN-009 | Improvement | R4+ | **Travel time between items.** The system shall show estimated travel time and distance between consecutive located items, cached for offline display. |
| FR-PLC-001 | MVP | R1 | **Save places.** The system shall save places from search results, map long-press or manual entry, scoped to the trip. |
| FR-PLC-002 | Improvement | R4+ | **Organise places.** The system shall support tags, category and notes on places, filtering the shortlist, and adding a place to a chosen day. |
| FR-PLC-003 | Improvement | R4+ | **De-duplicate places.** The system shall prevent the same provider place being saved twice in a trip, returning the existing place. |

### 3.4 Module: geo

| ID | Priority | Release | Requirement |
|---|---|---|---|
| FR-MAP-001 | MVP | R1 | **Interactive map.** The system shall show a MapLibre map with numbered markers for the selected day's items, a saved-places layer, and fit-to-bounds. |
| FR-MAP-002 | MVP | R1 | **Place search.** The system shall provide debounced place search with provider attribution, bias to the trip destination, and server-side caching and throttling. |
| FR-MAP-003 | Flagship | R3 | **Day route polyline.** The system shall draw a route polyline between consecutive located items for walking, cycling or driving. |
| FR-MAP-004 | Improvement | R4+ | **Offline map regions.** The system shall let users download map tiles for the trip bounding box for offline use within a size cap. |
| FR-MAP-005 | MVP | R1 | **Linked map and list selection.** The system shall synchronise selection between map markers and itinerary cards, with a split view on web. |

### 3.5 Module: ledger

| ID | Priority | Release | Requirement |
|---|---|---|---|
| FR-BUD-001 | Improvement | R4+ | **Trip budget.** The system shall store an overall budget and optional per-category limits in the trip base currency. |
| FR-BUD-002 | Improvement | R4+ | **Spend versus budget.** The system shall compute actual spend from expenses and planned spend from item estimates and bookings not yet expensed, flagging warning at >= 80% and over at > 100%. |
| FR-EXP-001 | MVP | R2 | **Record an expense.** The system shall record an expense with title, amount, currency, payer, date and category, assigning the creator and a client-generated id. In R2, the system shall also provide an unfiltered list of the trip's expenses. |
| FR-EXP-002 | MVP | R2 | **Split methods.** The system shall split an expense equally, by exact amounts, by percentage (basis points) or by shares among selected members, allocating minor units deterministically with the largest-remainder method so shares sum exactly to the amount. |
| FR-EXP-003 | Flagship | R3 | **Multi-currency expenses.** The system shall accept expenses in any supported currency with an explicit user-confirmed FX rate, convert to the base currency using integer arithmetic with round-half-even, and store the rate. |
| FR-EXP-004 | MVP | R2 | **Edit, delete, restore expenses.** The system shall allow editing, soft-deleting and restoring expenses with optimistic concurrency, recomputing splits atomically and recording an audit event. |
| FR-EXP-005 | MVP | R2 | **Balances.** The system shall compute each member's paid, owed, settled and net amount in base currency, with all nets summing to zero. |
| FR-EXP-006 | Improvement | R4+ | **Expense list and analytics.** The system shall list expenses filtered by category, payer, date and text, with totals per category and day. |
| FR-EXP-007 | Improvement | R4+ | **CSV export.** The system shall export expenses and splits to CSV with currency-aware decimals. |
| FR-EXP-008 | Improvement | R4+ | **Receipt attachment.** The system shall attach an uploaded receipt document to an expense. |
| FR-SET-001 | MVP | R2 | **Settlement suggestions.** The system shall suggest a minimal set of payments that clears all balances: optimal subset-matching for up to 12 non-zero members, deterministic greedy beyond. |
| FR-SET-002 | MVP | R2 | **Record a settlement.** The system shall record payments between members in base currency; a payee-recorded settlement is confirmed immediately, a payer-recorded one is pending. |
| FR-SET-003 | MVP | R2 | **Confirm, reject, cancel.** The system shall let the payee confirm or reject, and the payer or owner cancel, pending settlements; only confirmed settlements affect balances. |
| FR-SET-004 | Improvement | R4+ | **Settlement reminders.** The system shall send opt-in reminders to members with outstanding balances after the trip ends. |

### 3.6 Module: travel-docs

| ID | Priority | Release | Requirement |
|---|---|---|---|
| FR-BKG-001 | Improvement | R4+ | **Bookings.** The system shall manage typed bookings (flight, lodging, train, car rental, activity, restaurant, other) with timezone-aware start/end, confirmation code, cost and notes validated by a per-type schema. |
| FR-BKG-002 | Improvement | R4+ | **Bookings on timeline and map.** The system shall show bookings on the itinerary timeline (lodging as multi-day span) and on the map. |
| FR-BKG-003 | Improvement | R4+ | **Confirmation codes at hand.** The system shall make confirmation codes one-tap copyable and available offline. |
| FR-DOC-001 | Improvement | R4+ | **Document upload.** The system shall upload documents up to 20 MiB (PDF, JPEG, PNG, WebP, HEIC, text) via presigned URL, verifying size and magic bytes on completion. |
| FR-DOC-002 | Improvement | R4+ | **Document access control.** The system shall restrict documents to trip members, mark passport/visa/insurance as sensitive (visible only to the uploader), and serve files only through 5-minute signed URLs. |
| FR-DOC-003 | Improvement | R4+ | **Documents offline.** The system shall let users pin documents for offline use, storing them in the app sandbox with OS file protection. |

### 3.7 Module: planner

| ID | Priority | Release | Requirement |
|---|---|---|---|
| FR-NOT-001 | Flagship | R3 | **Trip notes.** The system shall manage Markdown notes with pinning, sanitised on render. |
| FR-CHK-001 | Flagship | R3 | **Checklists.** The system shall manage packing, to-do and custom checklists with items that can be checked and assigned. |
| FR-CHK-002 | Improvement | R4+ | **Reorder and progress.** The system shall reorder checklists and items with fractional indexing and show completion progress. |

### 3.8 Module: search

| ID | Priority | Release | Requirement |
|---|---|---|---|
| FR-SRC-001 | Improvement | R4+ | **Keyword search.** The system shall search items, places, notes and bookings of a trip by keyword with trigram-tolerant matching, working offline on mobile. |

### 3.9 Module: realtime

| ID | Priority | Release | Requirement |
|---|---|---|---|
| FR-RT-001 | MVP | R1 | **Realtime change propagation.** The system shall push a change hint to every connected member of a trip within 2 seconds (p95) after commit, and clients shall pull the authoritative change. |
| FR-RT-002 | Improvement | R4+ | **Presence.** The system shall show which members are currently viewing the trip using ephemeral presence not persisted to the database. |
| FR-RT-003 | MVP | R1 | **Realtime authorisation.** The system shall authenticate WebSocket handshakes, authorise room joins by active membership, and close rooms immediately on role change or removal. |
| FR-RT-004 | Improvement | R4+ | **Editing indicators.** The system should show soft "X is editing" indicators on items and notes, advisory only. |

### 3.10 Module: notifications

| ID | Priority | Release | Requirement |
|---|---|---|---|
| FR-NTF-001 | Flagship | R3 | **Notification centre.** The system shall store and list in-app notifications with unread counts and mark-read. |
| FR-NTF-002 | Improvement | R4+ | **Push notifications.** The system shall deliver push notifications through Expo's push service for invitations, member joins, expenses, settlement requests and conflicts, respecting preferences, with batching and retry. |
| FR-NTF-003 | Improvement | R4+ | **Email notifications.** The system shall send transactional emails (verification, reset, invitation) and an optional digest. |
| FR-NTF-004 | Improvement | R4+ | **Trip reminders.** The system should send reminders the evening before each trip day and before bookings with check-in times. |

### 3.11 Module: sync

| ID | Priority | Release | Requirement |
|---|---|---|---|
| FR-OFF-001 | MVP | R2 | **Offline reading.** The mobile app shall read all data of the user's trips from the local SQLite database with no network access. |
| FR-OFF-002 | MVP | R2 | **Offline writing and outbox.** The mobile app shall apply writes locally in the same SQLite transaction as an outbox record so no accepted write is lost across restarts or crashes. |
| FR-OFF-003 | MVP | R2 | **Automatic synchronisation.** The mobile app shall push then pull on connectivity regain, foreground, realtime hint and a periodic timer, with exponential backoff and jitter, and resume after interruption. |
| FR-OFF-004 | MVP | R2 | **Idempotent operations.** The server shall treat each operation id as an idempotency key, returning the original result for duplicates for 30 days. |
| FR-OFF-005 | MVP | R2 | **Conflict policies.** The system shall detect conflicts via per-field clocks and apply per-entity policy: auto-merge disjoint fields, last-writer-wins for designated low-stakes fields, manual resolution for monetary and free-text fields. |
| FR-OFF-006 | MVP | R2 | **Tombstones and delete-vs-edit.** The system shall retain deletion tombstones for 90 days and resolve delete-vs-edit per policy (delete wins with undo for low-stakes entities, conflict for financial and document entities). |
| FR-OFF-007 | MVP | R2 | **Sync status visibility.** The app shall display global sync state (synced, syncing, N pending, offline, error) and a per-item pending marker. |
| FR-OFF-008 | MVP | R2 | **Resync recovery.** The app shall recover from RESYNC_REQUIRED, local DB corruption or a schema upgrade by rebuilding from a server snapshot while preserving unsent outbox operations. |
| FR-OFF-009 | MVP | R2 | **Access revocation propagates.** The app shall purge a trip's local data (and cached documents) when sync reports access revoked. |
| FR-OFF-010 | Improvement | R4+ | **Web read cache.** The web app should cache recently viewed trips for read-only offline access via a service worker. |

### 3.12 Module: ai

| ID | Priority | Release | Requirement |
|---|---|---|---|
| FR-AI-001 | Flagship | R3 | **AI opt-in and graceful absence.** The system shall keep AI disabled until the user opts in, disclose what data is sent, and keep all non-AI features fully functional when AI is disabled or the provider is down. |
| FR-AI-002 | Flagship | R3 | **AI itinerary generation.** The system shall generate itinerary drafts from a prompt, constraints and saved places as a schema-validated proposal that never auto-applies. |
| FR-AI-003 | Flagship | R3 | **Trip-aware assistant.** The system shall provide a streaming assistant that answers questions about the trip using permission-scoped read tools only. |
| FR-AI-004 | Flagship | R3 | **Natural-language editing.** The system shall translate natural-language edit requests into validated tool calls that create proposals (diffs) rather than direct changes. |
| FR-AI-005 | Flagship | R3 | **Proposal approval and staleness.** The system shall apply approved proposal operations through the standard domain commands under the approver's permissions, support partial approval, expire proposals after 24 hours and skip operations whose target version changed. |
| FR-AI-006 | Improvement | R4+ | **Receipt extraction.** The system shall extract merchant, date, currency, total, tax and line items from a receipt image or PDF into a draft expense proposal with per-field confidence for human review. |
| FR-AI-007 | Improvement | R4+ | **Booking extraction.** The system shall extract booking details from confirmation PDFs, images or pasted text into a draft booking proposal. |
| FR-AI-008 | Improvement | R4+ | **Explained optimisation.** The system should explain an optimisation result in natural language using the deterministic optimiser's output as ground truth. |
| FR-AI-009 | Improvement | R4+ | **Personalised recommendations.** The system shall recommend places by combining preferences, saved places and candidate POIs from the geo provider, recommending only real candidates with reasons. |
| FR-AI-010 | Improvement | R4+ | **Semantic search.** The system shall embed trip content and serve semantic search with cosine similarity, falling back to keyword search when AI is unavailable. |
| FR-AI-011 | Flagship | R3 | **Quotas, fallback and kill switch.** The system shall enforce per-user daily token budgets, cap tool-loop steps, fall back across providers, and expose a global kill switch. |
| FR-AI-012 | Flagship | R3 | **Prompt-injection and data protection.** The system shall treat trip content, documents and web data as untrusted, exclude sensitive documents from model context, log tool calls (not raw prompts) for audit, and validate every tool argument. |
| FR-AI-013 | Improvement | R4+ | **AI packing suggestions.** The system could suggest packing items from destination weather and planned activities. |

### 3.13 Module: platform

| ID | Priority | Release | Requirement |
|---|---|---|---|
| FR-OPS-001 | MVP | R1 | **Health and readiness probes.** The API shall expose unauthenticated liveness and readiness probes (database and object storage checks) for orchestrators and uptime monitors. |
| FR-I18N-001 | Improvement | R4+ | **Internationalisation foundations.** The apps shall externalise all user-facing strings, format dates, numbers and currencies via Intl, and use logical (RTL-safe) layout properties from day one. |
| FR-I18N-002 | Improvement | R4+ | **Arabic and additional languages.** The apps could ship Arabic (RTL) and other translations. |
| FR-A11Y-001 | MVP | R1 | **Accessibility conformance.** Core flows on web and mobile shall meet WCAG 2.2 AA, support screen readers, 200% text scaling and reduced motion, with keyboard-operable reordering alternatives. |

### 3.14 Module: web (landing)

| ID | Priority | Release | Requirement |
|---|---|---|---|
| FR-LND-001 | Improvement | R4+ | **Public landing page.** The web app shall provide an immersive editorial landing page with SEO metadata, performance budgets and accessible motion. |

## 4. External interface requirements

- **User interfaces:** Editorial Cartography design system ([Design_System.md](../05-design/Design_System.md)); mobile and web specifications in [Mobile_Screen_Specifications.md](../05-design/Mobile_Screen_Specifications.md) and [Web_Page_Specifications.md](../05-design/Web_Page_Specifications.md).
- **Programmatic interfaces:** REST under `/v1` ([openapi.yaml](../03-api/openapi.yaml)), Socket.IO namespace `/realtime` ([WebSocket_Contract.md](../03-api/WebSocket_Contract.md)), SSE for AI streaming.
- **Third-party interfaces:** OAuth/OIDC (Google, Apple); MapLibre-compatible vector tiles; geocoding and routing providers behind ports; FX provider; SMTP/HTTP e-mail API; Expo Push; S3-compatible object storage; LLM providers via the AI SDK adapter.
- **Communications:** HTTPS/TLS 1.2+, WSS; no plaintext transport.

## 5. Non-functional requirements

Summarised in [Non_Functional_Requirements.md](Non_Functional_Requirements.md) (43 measurable requirements across performance, reliability, security, privacy, accessibility, maintainability, scalability, observability, compatibility, data integrity, cost and localisation).

## 6. Business rules

These rules are normative and referenced by tests and ADRs.

| ID | Rule |
|---|---|
| BR-TRP-01 | A trip has exactly one active Owner at every committed instant (DB partial unique index and deferred existence check; ownership transfer is one transaction). |
| BR-TRP-02 | A trip spans at most 180 days with endDate >= startDate; timezone is an IANA zone; baseCurrency is in the supported ISO 4217 subset and is immutable once a non-deleted expense or settlement exists. |
| BR-TRP-03 | Archived trips are read-only for every role; only the Owner may unarchive or delete. |
| BR-TRP-04 | Deleted trips are soft-deleted and purged after 30 days. While soft-deleted, members' devices receive the trip tombstone through sync; after the purge, a pull that names the trip returns revoked (no reason, to avoid leaking existence) and the device deletes its local copy. A device offline for 31-89 days therefore cannot keep a deleted trip: the 90-day tombstone horizon only governs entities inside live trips. |
| BR-TRP-05 | Changing trip dates never deletes items; items outside the new range move to the Ideas bucket flagged "outside dates". |
| BR-MEM-01 | Roles are ordered Owner > Editor > Viewer; the permission matrix in Authentication_and_Authorization.md is the single policy for REST, sync, WebSocket and AI tools. |
| BR-MEM-02 | Only the Owner invites, changes roles, removes members, archives, deletes or transfers ownership; Editors may add placeholder participants. |
| BR-MEM-03 | Removing a member revokes access immediately on every channel; their authored content and ledger entries remain, attributed to the member record. |
| BR-MEM-04 | A user has at most one active membership per trip; placeholders are role Viewer, have no account and no access. |
| BR-INV-01 | Invitations never grant Owner; email invitations require the accepting account to have the same verified email; tokens are 256-bit random and stored only as hashes. |
| BR-INV-02 | Email invitations are single-use; link invitations allow at most 50 uses and expire within 30 days (default 7); acceptance is atomic with the use-count increment. |
| BR-ITN-01 | Item order is (dayDate, position, id) where position is a fractional-index string compared bytewise; id breaks ties. |
| BR-ITN-02 | Item times are local wall-clock values in the trip timezone; overlapping timed items produce warnings, never errors. |
| BR-ITN-03 | An item stores a snapshot of its title and coordinates; deleting a saved place unlinks items but never deletes them. |
| BR-ITN-04 | Deletes are tombstones. The UI offers restore for 30 days; tombstones are retained for 90 days for synchronisation correctness, then purged. |
| BR-EXP-01 | Money is an integer count of minor units plus an ISO 4217 code; the minor-unit exponent comes from the currency table (JPY 0, USD 2, KWD 3); floating point is forbidden for money. |
| BR-EXP-02 | An expense has amount > 0, at least one split, and a payer and split members who are active participants of the trip (users or placeholders). |
| BR-EXP-03 | Sum of shareMinor equals amountMinor and sum of baseShareMinor equals baseAmountMinor, enforced in the domain and by deferred database triggers. |
| BR-EXP-04 | Remainders are allocated by the largest-remainder method; ties are broken by ascending memberId so allocation is deterministic. |
| BR-EXP-05 | Foreign-currency expenses store the user-confirmed fxRate (numeric 18,8). baseAmountMinor = round-half-even(amountMinor x fxRate x 10^(baseExp-exp)) using integer arithmetic. |
| BR-EXP-06 | Percent splits use basis points summing to 10000; share splits use positive integer weights; exact splits must sum to the amount. |
| BR-EXP-07 | Base-currency shares are allocated from baseAmountMinor in proportion to the original shares using the same largest-remainder rule. |
| BR-SET-01 | Balances are derived on read from non-deleted expenses and confirmed settlements; the sum of all nets is exactly zero. |
| BR-SET-02 | Settlement states: pending -> confirmed \| rejected \| cancelled. A payee-recorded settlement is created confirmed; payer-recorded is pending; only the payee confirms/rejects; payer or Owner cancels. |
| BR-SET-03 | Settlements are denominated in the trip base currency and never edited; mistakes are corrected by cancelling or recording a counter-settlement. |
| BR-SET-04 | Settlement suggestions are advisory and never create records automatically. |
| BR-DOC-01 | Documents of kind passport, visa or insurance are sensitive: visible only to their uploader and never placed in AI context. |
| BR-DOC-02 | Documents are at most 20 MiB, of an allow-listed MIME type whose magic bytes match; blobs are private and served only by 5-minute signed URLs. |
| BR-SYNC-01 | The server order of accepted operations is authoritative; client timestamps are advisory and never used to order or resolve. |
| BR-SYNC-02 | Each accepted mutation increments the entity version by exactly 1; every non-create operation carries baseVersion. |
| BR-SYNC-03 | Each trip has a gap-free change sequence assigned inside the mutating transaction (row-locked counter on the trip). |
| BR-SYNC-04 | An operation id is processed at most once; its result is replayed for duplicates for 30 days. |
| BR-SYNC-05 | Conflicts are decided per entity and field class: auto-merge disjoint fields; last-writer-wins for designated low-stakes fields; manual resolution for monetary and free-text fields (see Conflict_Resolution.md). |
| BR-SYNC-06 | A pull cursor older than the compaction horizon (90 days) yields RESYNC_REQUIRED and a snapshot rebuild; unsent outbox operations are preserved. A pull naming a trip that no longer exists or that the caller no longer belongs to returns revoked=true. |
| BR-AI-01 | AI features are off until the user opts in and can be disabled at any time; core features never depend on AI. |
| BR-AI-02 | AI never mutates data directly: write tools create proposals; a human approves; approved operations run through the same domain commands under the approver's permissions. |
| BR-AI-03 | Sensitive documents and personal identifiers (passport numbers, card numbers, full emails of other members) are never included in model context. |
| BR-AI-04 | Every tool argument is schema-validated; unknown entity ids are rejected; proposals expire after 24 hours; operations whose target version changed are reported stale and skipped. |
| BR-AI-05 | Each user has a daily token budget; tool loops are capped at 6 steps; provider calls time out after 60 s. |
| BR-USR-01 | Account deletion has a 14-day grace period and is blocked while the user owns trips with other active members. |
| BR-NTF-01 | Notifications honour channel preferences and trip mutes; the in-app record is always created unless the trip is muted. |
| BR-LIM-01 | Per-trip limits: 30 members, 2,000 itinerary items, 5,000 expenses, 1,000 places, 500 documents; enforced server-side with clear errors. |

## 7. Data requirements

Logical model: [ERD.md](../02-architecture/ERD.md). Physical model and constraints: [Database_Schema.md](../02-architecture/Database_Schema.md) (the DDL was executed against PostgreSQL 16 in Phase 1; see [QA_Audit_Log.md](../07-quality-assurance/QA_Audit_Log.md)). Retention and privacy: [Data_Privacy_and_Retention.md](../04-engineering/Data_Privacy_and_Retention.md).

## 8. Release scope

| Release | Sprints | Theme | Requirements |
|---|---|---|---|
| R1 | S0–S4 | Online collaboration | 32 |
| R2 | S5–S8 | Offline mobile and shared ledger, MVP pilot | 16 |
| R3 | S9–S13 | Flagship release | 16 |
| R4+ | — | Post-MVP improvements, unscheduled | 48 |

## 9. Open questions

See HANDOFF.md §Open questions and [Risk_Register.md](../06-project-management/Risk_Register.md). Key open items: confirmation of Expo SDK 58 minimum OS versions, final geocoding/routing/tile provider selection (spike in S4), free-tier AI model selection (spike in S11), and Apple Developer Program enrolment for store distribution (paid).
