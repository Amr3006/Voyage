# Requirements and Use Cases

> These are full-product journeys. Use the SRS release for each referenced FR. In the pilot exercise only email, core planning, access, sync and base-currency ledger paths. Preserve the alternate flows for subsequent releases.

> Use cases elaborate the functional requirements in [Software_Requirements_Specification.md](Software_Requirements_Specification.md). Alternate-flow identifiers refer to the main-flow step they deviate from.

## UC-01 — Register and verify an account

- **Primary actor:** Guest
- **Preconditions:** No active session.
- **Trigger:** Guest opens Voyage and chooses Create account.
- **Postconditions:** Account exists; email verified (or pending).
- **Requirements:** FR-AUTH-001, FR-AUTH-006, FR-LND-001

**Main flow**

1. Guest enters email, password and display name.
2. System validates input and password policy.
3. System creates the account and issues a session.
4. System sends a verification email.
5. Guest follows the link; System marks the email verified.

**Alternate / exception flows**

- 2a. Email already registered → System shows EMAIL_TAKEN and offers sign-in.
- 5a. Link expired → Guest requests a new email (rate limited).
- 1a. Guest chooses Google/Apple → UC-02.

## UC-02 — Sign in and link providers

- **Primary actor:** Guest / User
- **Preconditions:** Account exists or OAuth available.
- **Trigger:** User chooses Sign in.
- **Postconditions:** Session active.
- **Requirements:** FR-AUTH-002, FR-AUTH-003, FR-AUTH-004, FR-AUTH-005

**Main flow**

1. User chooses email+password, Google or Apple.
2. System verifies credentials or the provider ID token.
3. System issues access and refresh tokens bound to the device.
4. User lands on the trip list.

**Alternate / exception flows**

- 2a. Wrong credentials → identical error; throttling applies.
- 2b. Provider email matches an existing password account → System requires sign-in to that account before linking (no auto-merge).
- 4a. From settings a signed-in user links or unlinks a provider; the last sign-in method cannot be removed.

## UC-03 — Maintain session and account security

- **Primary actor:** User
- **Preconditions:** Signed in.
- **Trigger:** Access token expires, or user opens Security settings.
- **Postconditions:** Only legitimate sessions remain valid.
- **Requirements:** FR-AUTH-007, FR-AUTH-008, FR-AUTH-009, FR-AUTH-010

**Main flow**

1. Client calls refresh with the refresh token.
2. System rotates the token and returns a new access token.
3. User may list sessions, revoke one, sign out everywhere, or change password.

**Alternate / exception flows**

- 1a. Refresh token reused → System revokes the family; user must sign in again.
- Reset: user requests reset, follows emailed token, sets password; all sessions revoked.

## UC-04 — Create and manage a trip

- **Primary actor:** User / Owner / Editor
- **Preconditions:** Signed in.
- **Trigger:** User taps New trip.
- **Postconditions:** Trip exists with a single owner.
- **Requirements:** FR-TRP-001, FR-TRP-002, FR-TRP-003, FR-TRP-004, FR-TRP-005, FR-TRP-006, FR-TRP-007

**Main flow**

1. User enters title, destination, dates, timezone and base currency.
2. System validates and creates the trip with the user as owner.
3. Trip appears in the list and overview opens.
4. Editors may later adjust details; owner may archive or delete.

**Alternate / exception flows**

- 2a. Offline (mobile) → trip is created locally and queued (client id).
- 4a. Shortening dates → affected items move to Ideas flagged.
- 4b. Archived trip → writes rejected.

## UC-05 — Invite collaborators and join a trip

- **Primary actor:** Owner / Invitee
- **Preconditions:** Owner has a trip.
- **Trigger:** Owner chooses Invite.
- **Postconditions:** Invitee is a member with the invited role.
- **Requirements:** FR-INV-001, FR-INV-002, FR-INV-003, FR-INV-004, FR-INV-005

**Main flow**

1. Owner chooses email or link, role and expiry.
2. System creates the invitation and sends email or returns the link.
3. Invitee opens the link; System shows a preview.
4. Invitee signs in or registers, then accepts.
5. System creates the membership atomically and notifies the owner.

**Alternate / exception flows**

- 4a. Email-bound invite with different verified email → rejected.
- 4b. Link at max uses or expired → INVITATION_EXPIRED.
- 4c. Invitee declines → invitation closed.
- Owner revokes at any time.

## UC-06 — Manage members and roles

- **Primary actor:** Owner
- **Preconditions:** Trip has members.
- **Trigger:** Owner opens Members.
- **Postconditions:** Exactly one owner; permissions current.
- **Requirements:** FR-MEM-001, FR-MEM-002, FR-MEM-003, FR-MEM-004, FR-MEM-005, FR-MEM-006, FR-AUD-001

**Main flow**

1. Owner changes a role, removes a member, or transfers ownership.
2. System applies the change atomically and audits it.
3. System revokes access immediately for removed members across REST, sync and sockets.

**Alternate / exception flows**

- 1a. Owner tries to leave → must transfer first.
- 1b. Add placeholder participant for splitting.

## UC-07 — Plan the itinerary

- **Primary actor:** Editor
- **Preconditions:** Editor on a non-archived trip.
- **Trigger:** Editor opens a day.
- **Postconditions:** Itinerary reflects the plan.
- **Requirements:** FR-ITN-001, FR-ITN-002, FR-ITN-003, FR-ITN-004, FR-ITN-005, FR-ITN-006, FR-ITN-008

**Main flow**

1. Editor adds an item with title, type, time and optional place.
2. System stores it at the end of the day (fractional position).
3. Editor drags it to a new position or day.
4. System persists the new key; other members see it in real time.

**Alternate / exception flows**

- 1a. Offline → local write + outbox.
- 3a. Concurrent move by another editor → both apply without conflict.
- Delete → undo for 10 s; restore for 30 days.

## UC-08 — Discover and save places on the map

- **Primary actor:** Editor / Viewer
- **Preconditions:** Member of trip.
- **Trigger:** Member opens Map or Places.
- **Postconditions:** Place stored in the trip shortlist.
- **Requirements:** FR-MAP-001, FR-MAP-002, FR-MAP-005, FR-PLC-001, FR-PLC-002, FR-PLC-003

**Main flow**

1. Member searches a place or long-presses the map.
2. System returns provider results with attribution.
3. Editor saves a place; System de-duplicates by provider id.
4. Editor tags it or adds it to a day.

**Alternate / exception flows**

- 2a. Provider down → manual entry or retry; cached results shown.
- Viewers can browse but not save.

## UC-09 — View a day route and travel times

- **Primary actor:** Member
- **Preconditions:** Day has 2+ located items.
- **Trigger:** Member opens the day map.
- **Postconditions:** Route displayed.
- **Requirements:** FR-ITN-009, FR-MAP-003

**Main flow**

1. Client requests the route for the chosen mode.
2. System returns cached or freshly computed geometry and totals.
3. Client draws the polyline and travel chips between items.

**Alternate / exception flows**

- 1a. Offline → last cached route or straight-line estimate marked as such.
- 1b. Provider error → estimates only.

## UC-10 — Record a shared expense

- **Primary actor:** Editor
- **Preconditions:** Members exist.
- **Trigger:** Editor taps Add expense.
- **Postconditions:** Ledger consistent; sum of nets is zero.
- **Requirements:** FR-EXP-001, FR-EXP-002, FR-EXP-003, FR-EXP-004, FR-EXP-006, FR-EXP-007, FR-EXP-008

**Main flow**

1. Editor enters title, amount, currency, payer, date.
2. Editor chooses participants and split method.
3. If currency differs from base, Editor confirms the FX rate.
4. System computes allocation and base amounts, stores expense and splits atomically.
5. Members are notified; balances update.

**Alternate / exception flows**

- 4a. Split inputs invalid → SPLIT_SUM_MISMATCH.
- 4b. Offline → queued; server recomputes shares on sync (server is authoritative).
- Edit/delete → recomputation; concurrent monetary edits → conflict (UC-16).

## UC-11 — Review balances and settle up

- **Primary actor:** Member
- **Preconditions:** Expenses exist.
- **Trigger:** Member opens Settle up.
- **Postconditions:** Confirmed settlements reduce balances.
- **Requirements:** FR-EXP-005, FR-SET-001, FR-SET-002, FR-SET-003

**Main flow**

1. System shows balances and a minimal payment plan.
2. Payer records a payment.
3. Payee confirms receipt.
4. System updates balances and notifies both.

**Alternate / exception flows**

- 2a. Payee records → auto-confirmed.
- 3a. Payee rejects → status rejected; balances unchanged.
- Payer or owner cancels a pending payment.

## UC-12 — Manage the trip budget

- **Primary actor:** Editor / Member
- **Preconditions:** Trip has a base currency.
- **Trigger:** Editor opens Budget.
- **Postconditions:** Budget stored.
- **Requirements:** FR-BUD-001, FR-BUD-002

**Main flow**

1. Editor sets an overall budget and per-category limits.
2. System computes actual and planned spend.
3. Members see state (ok / warning / over).

**Alternate / exception flows**

- No budget set → spend only.

## UC-13 — Store bookings and travel documents

- **Primary actor:** Editor
- **Preconditions:** Editor on trip.
- **Trigger:** Editor opens Bookings.
- **Postconditions:** Booking and documents stored.
- **Requirements:** FR-BKG-001, FR-BKG-002, FR-BKG-003, FR-DOC-001, FR-DOC-002

**Main flow**

1. Editor creates a booking with type-specific fields.
2. Editor uploads a document via presigned URL.
3. System verifies size and type, attaches it to the booking.
4. Booking appears on the timeline and map.

**Alternate / exception flows**

- 3a. Wrong type/too large → rejected.
- Sensitive kinds visible only to uploader.

## UC-14 — Keep notes and checklists

- **Primary actor:** Editor
- **Preconditions:** Editor on trip.
- **Trigger:** Editor opens Notes or Checklists.
- **Postconditions:** Planner content stored.
- **Requirements:** FR-NOT-001, FR-CHK-001, FR-CHK-002, FR-AI-013

**Main flow**

1. Editor creates a note or checklist.
2. Members check items; progress updates.
3. Editor reorders items.

**Alternate / exception flows**

- Two members check the same item offline → no conflict (LWW boolean).

## UC-15 — Work offline and synchronise

- **Primary actor:** Member (mobile)
- **Preconditions:** Trip data previously synced.
- **Trigger:** Device loses connectivity.
- **Postconditions:** Replicas converge.
- **Requirements:** FR-MAP-004, FR-DOC-003, FR-OFF-001, FR-OFF-002, FR-OFF-003, FR-OFF-004, FR-OFF-007, FR-OFF-008, FR-OFF-009, FR-OFF-010

**Main flow**

1. App continues reading and writing local SQLite.
2. Writes are stored with outbox operations.
3. Connectivity returns; app pushes the outbox in order.
4. App pulls changes since per-trip cursors and applies them.
5. Status returns to synced.

**Alternate / exception flows**

- 3a. Op rejected (permission) → dead-letter with explanation.
- 3b. Conflict → UC-16.
- 4a. RESYNC_REQUIRED → snapshot rebuild.
- 4b. Revoked → local data purged.

## UC-16 — Resolve a synchronisation conflict

- **Primary actor:** Member
- **Preconditions:** A conflict exists.
- **Trigger:** Conflict badge or notification.
- **Postconditions:** Conflict closed; entity consistent.
- **Requirements:** FR-OFF-005, FR-OFF-006

**Main flow**

1. Member opens the conflict inbox.
2. System shows both versions with changed fields highlighted.
3. Member chooses keep mine, keep theirs or merges manually.
4. System applies the decision as a new versioned operation.

**Alternate / exception flows**

- Delete-vs-edit → offer Restore with my changes or Discard.
- Another member resolves first → conflict dismissed.

## UC-17 — Collaborate in real time

- **Primary actor:** Member
- **Preconditions:** Two or more members online.
- **Trigger:** A member edits.
- **Postconditions:** Views converge.
- **Requirements:** FR-RT-001, FR-RT-002, FR-RT-003, FR-RT-004

**Main flow**

1. System commits the change and emits a hint to the trip room.
2. Other clients pull the change and update the UI.
3. Presence avatars show who is viewing.

**Alternate / exception flows**

- Socket drops → client reconnects, re-joins and pulls missed changes.
- Removed member → socket closed.

## UC-18 — Receive notifications

- **Primary actor:** User
- **Preconditions:** Event occurs.
- **Trigger:** Domain event is published.
- **Postconditions:** Notifications delivered.
- **Requirements:** FR-USR-003, FR-USR-006, FR-SET-004, FR-NTF-001, FR-NTF-002, FR-NTF-003, FR-NTF-004, FR-OPS-001

**Main flow**

1. System creates a notification row via the outbox.
2. System emits realtime, push and/or email per preferences.
3. User opens the notification centre and marks items read.

**Alternate / exception flows**

- Push disabled → in-app only.
- Trip muted → suppressed.

## UC-19 — Generate an itinerary with AI

- **Primary actor:** Editor
- **Preconditions:** AI enabled; quota available.
- **Trigger:** Editor taps Plan with AI.
- **Postconditions:** Proposal available; no data changed.
- **Requirements:** FR-AI-001, FR-AI-002, FR-AI-011

**Main flow**

1. Editor enters a prompt and constraints.
2. System builds minimal context and calls the model with a structured-output schema.
3. System validates output and grounding; stores a proposal.
4. Editor reviews the diff and approves some or all operations (UC-21).

**Alternate / exception flows**

- AI disabled → option hidden.
- Validation fails twice → AI_OUTPUT_INVALID with retry.
- Provider down → AI_UNAVAILABLE; rest of app unaffected.

## UC-20 — Chat with the AI assistant

- **Primary actor:** Member
- **Preconditions:** AI enabled.
- **Trigger:** Member opens Assistant.
- **Postconditions:** Answer delivered; nothing mutated.
- **Requirements:** FR-AI-003, FR-AI-012

**Main flow**

1. Member asks a question.
2. System runs a bounded tool loop using read tools under the member's permissions.
3. System streams the answer with citations of trip entities.

**Alternate / exception flows**

- Tool step cap hit → partial answer with notice.
- Quota exhausted → AI_QUOTA_EXCEEDED.

## UC-21 — Edit the itinerary with natural language

- **Primary actor:** Editor
- **Preconditions:** AI enabled; editor role.
- **Trigger:** Editor types an edit request.
- **Postconditions:** Only approved operations applied.
- **Requirements:** FR-AI-004, FR-AI-005

**Main flow**

1. Model calls write tools which append operations to a proposal.
2. System validates arguments and base versions.
3. Editor sees a diff and approves selected operations.
4. System executes approved operations via normal commands.

**Alternate / exception flows**

- Target changed meanwhile → operation stale, skipped.
- Proposal older than 24 h → expired.

## UC-22 — Extract a receipt or booking

- **Primary actor:** Editor
- **Preconditions:** Document uploaded; AI enabled; document not sensitive.
- **Trigger:** Editor taps Extract.
- **Postconditions:** Draft confirmed or discarded.
- **Requirements:** FR-AI-006, FR-AI-007

**Main flow**

1. System sends the file to a multimodal model with an extraction schema.
2. System validates output and attaches confidence per field.
3. Editor reviews a prefilled form and confirms.
4. System creates the expense or booking through the normal command.

**Alternate / exception flows**

- Low confidence fields highlighted.
- Sensitive kind → refused.

## UC-23 — Get recommendations and semantic search

- **Primary actor:** Member
- **Preconditions:** AI enabled for semantic features.
- **Trigger:** Member opens Discover or searches.
- **Postconditions:** Recommendations shown.
- **Requirements:** FR-AI-009, FR-AI-010

**Main flow**

1. System retrieves candidate POIs and the member's preference/saved-place signals.
2. Model ranks and explains candidates; only real candidates may be returned.
3. Member saves a recommendation as a place.

**Alternate / exception flows**

- AI off → keyword search only; Discover shows non-personalised nearby places.

## UC-24 — Manage account, privacy and preferences

- **Primary actor:** User
- **Preconditions:** Signed in.
- **Trigger:** User opens Settings.
- **Postconditions:** Account state updated.
- **Requirements:** FR-USR-001, FR-USR-002, FR-USR-004, FR-USR-005, FR-I18N-001, FR-I18N-002, FR-A11Y-001

**Main flow**

1. User edits profile and preferences.
2. User may export data or request deletion.
3. System processes export or schedules deletion after 14 days.

**Alternate / exception flows**

- Deletion blocked while owning shared trips.
- Cancel deletion within grace period.

## UC-25 — Optimise a day's route

- **Primary actor:** Editor
- **Preconditions:** Day has 3+ located items.
- **Trigger:** Editor taps Optimise.
- **Postconditions:** Order changed only if applied.
- **Requirements:** FR-ITN-007, FR-AI-008

**Main flow**

1. System computes a duration matrix and a suggested order.
2. Client shows before/after totals.
3. Editor applies or dismisses.

**Alternate / exception flows**

- Fixed-time items constrain order.
- Provider down → disabled with explanation.

## UC-26 — Search trip content

- **Primary actor:** Member
- **Preconditions:** Member of trip.
- **Trigger:** Member opens Search.
- **Postconditions:** Results displayed.
- **Requirements:** FR-SRC-001

**Main flow**

1. Member types a query.
2. System returns ranked matches across items, places, notes, bookings.

**Alternate / exception flows**

- Offline mobile → local SQLite search.

## Use case ↔ requirement index

| Use case | Name | Requirements |
|---|---|---|
| UC-01 | Register and verify an account | FR-AUTH-001, FR-AUTH-006, FR-LND-001 |
| UC-02 | Sign in and link providers | FR-AUTH-002, FR-AUTH-003, FR-AUTH-004, FR-AUTH-005 |
| UC-03 | Maintain session and account security | FR-AUTH-007, FR-AUTH-008, FR-AUTH-009, FR-AUTH-010 |
| UC-04 | Create and manage a trip | FR-TRP-001, FR-TRP-002, FR-TRP-003, FR-TRP-004, FR-TRP-005, FR-TRP-006, FR-TRP-007 |
| UC-05 | Invite collaborators and join a trip | FR-INV-001, FR-INV-002, FR-INV-003, FR-INV-004, FR-INV-005 |
| UC-06 | Manage members and roles | FR-MEM-001, FR-MEM-002, FR-MEM-003, FR-MEM-004, FR-MEM-005, FR-MEM-006, FR-AUD-001 |
| UC-07 | Plan the itinerary | FR-ITN-001, FR-ITN-002, FR-ITN-003, FR-ITN-004, FR-ITN-005, FR-ITN-006, FR-ITN-008 |
| UC-08 | Discover and save places on the map | FR-MAP-001, FR-MAP-002, FR-MAP-005, FR-PLC-001, FR-PLC-002, FR-PLC-003 |
| UC-09 | View a day route and travel times | FR-ITN-009, FR-MAP-003 |
| UC-10 | Record a shared expense | FR-EXP-001, FR-EXP-002, FR-EXP-003, FR-EXP-004, FR-EXP-006, FR-EXP-007, FR-EXP-008 |
| UC-11 | Review balances and settle up | FR-EXP-005, FR-SET-001, FR-SET-002, FR-SET-003 |
| UC-12 | Manage the trip budget | FR-BUD-001, FR-BUD-002 |
| UC-13 | Store bookings and travel documents | FR-BKG-001, FR-BKG-002, FR-BKG-003, FR-DOC-001, FR-DOC-002 |
| UC-14 | Keep notes and checklists | FR-NOT-001, FR-CHK-001, FR-CHK-002, FR-AI-013 |
| UC-15 | Work offline and synchronise | FR-MAP-004, FR-DOC-003, FR-OFF-001, FR-OFF-002, FR-OFF-003, FR-OFF-004, FR-OFF-007, FR-OFF-008, FR-OFF-009, FR-OFF-010 |
| UC-16 | Resolve a synchronisation conflict | FR-OFF-005, FR-OFF-006 |
| UC-17 | Collaborate in real time | FR-RT-001, FR-RT-002, FR-RT-003, FR-RT-004 |
| UC-18 | Receive notifications | FR-USR-003, FR-USR-006, FR-SET-004, FR-NTF-001, FR-NTF-002, FR-NTF-003, FR-NTF-004, FR-OPS-001 |
| UC-19 | Generate an itinerary with AI | FR-AI-001, FR-AI-002, FR-AI-011 |
| UC-20 | Chat with the AI assistant | FR-AI-003, FR-AI-012 |
| UC-21 | Edit the itinerary with natural language | FR-AI-004, FR-AI-005 |
| UC-22 | Extract a receipt or booking | FR-AI-006, FR-AI-007 |
| UC-23 | Get recommendations and semantic search | FR-AI-009, FR-AI-010 |
| UC-24 | Manage account, privacy and preferences | FR-USR-001, FR-USR-002, FR-USR-004, FR-USR-005, FR-I18N-001, FR-I18N-002, FR-A11Y-001 |
| UC-25 | Optimise a day's route | FR-ITN-007, FR-AI-008 |
| UC-26 | Search trip content | FR-SRC-001 |
