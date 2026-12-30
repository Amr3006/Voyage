# User Flows

## S13 · UF-08 local path

Opt in through AI preferences → open a synced trip → Assistant → Plan with AI → enter prompt and constraints → Generate draft → inspect the private proposal → choose stops → Approve selected or Reject proposal. An interrupted request can be checked through Refresh chat and Review proposal. Offline mobile edits still use the manual planner. A stale response identifies skipped operations.

## S8.5 · Alpine White

Existing journeys retain their mutation, role and replay rules. Use the trip view switcher to reach planning and expenses. In the mobile journal, open Details from the sync strip to inspect pending work, compare device and server values or retry. Keep feature-specific future flows in their assigned sprints.

The following Phase 1 specifications retain feature requirements. Current visual guidance is in [Design System](Design_System.md).

> Flows show the full design. In R1 and R2, bypass unavailable steps and hide entry points for later work. Follow the screen indexes and SRS §1.4 when preparing a release demo.

> End-to-end journeys across screens. Screen ids refer to [Mobile_Screen_Specifications.md](Mobile_Screen_Specifications.md) (MS-) and [Web_Page_Specifications.md](Web_Page_Specifications.md) (WP-). Each flow lists the requirements it exercises and the error/offline branches that must be designed, not just the happy path.

| ID | Flow | Platform | Requirements |
|---|---|---|---|
| UF-01 | First run: sign up → first trip → first stop | Both | FR-AUTH-001/006, FR-TRP-001, FR-ITN-002 |
| UF-02 | Invite and join | Both | FR-INV-001..005, FR-MEM-001 |
| UF-03 | Plan a day with map and drag-and-drop | Both | FR-ITN-001..006, FR-MAP-001..005, FR-PLC-001 |
| UF-04 | Record a shared expense in another currency and settle up | Both | FR-EXP-001..005, FR-SET-001..003 |
| UF-05 | Airplane-mode day: edit offline, reconnect, sync | Mobile | FR-OFF-001..008 |
| UF-06 | Resolve a conflict | Both | FR-OFF-005/006 |
| UF-07 | Store a booking and open its ticket offline | Mobile | FR-BKG-001..003, FR-DOC-001..003 |
| UF-08 | Plan with AI and approve a proposal | Both | FR-AI-001..005 |
| UF-09 | Capture a receipt and confirm the extracted expense | Mobile | FR-AI-006, FR-EXP-008 |
| UF-10 | Leave/removal and account deletion | Both | FR-MEM-003, FR-USR-004/005, FR-OFF-009 |

## UF-01 First run

```mermaid
flowchart TD
  A["Open app or landing page"] --> B["Choose Google, Apple or e-mail"]
  B --> C{"E-mail path?"}
  C -- yes --> D["Create account, see verify prompt"]
  C -- no --> E["Provider sign-in"]
  D --> F["Trips home: empty state"]
  E --> F
  F --> G["New trip: destination, dates, currency, name"]
  G --> H["Trip overview with first-stop checklist"]
  H --> I["Add first stop from search"]
  I --> J["Day view shows item on timeline and map"]
  D -.-> V["Verify e-mail later: banner until verified"]
  B -.-> L["Existing e-mail on provider: link-required explanation"]
```

Design notes: value before verification — users can plan immediately; verification gates only e-mail-bound invitations and recovery. Time-to-first-stop target ≤ 90 seconds.

## UF-02 Invite and join

```mermaid
flowchart TD
  O1["Owner: People, Invite"] --> O2["Choose e-mail or link, role, expiry"]
  O2 --> O3["Copy or share link"]
  O3 --> I1["Invitee opens link"]
  I1 --> I2["Preview: trip, inviter, role"]
  I2 --> I3{"Signed in?"}
  I3 -- no --> I4["Sign in or register, return to link"]
  I3 -- yes --> I5["Accept"]
  I4 --> I5
  I5 --> I6{"Outcome"}
  I6 -- ok --> I7["Trip opens, owner notified"]
  I6 -- "expired or revoked" --> I8["Explain and suggest asking the owner"]
  I6 -- "e-mail mismatch" --> I9["Explain which e-mail was invited, offer to switch account"]
```

## UF-03 Plan a day

```mermaid
flowchart TD
  A["Open Day 3"] --> B["Search or long-press map for a place"]
  B --> C["Save place"]
  C --> D["Add to day: quick sheet"]
  D --> E["Item appears at end with travel chip"]
  E --> F["Drag to reorder or Move to day menu"]
  F --> G["Map markers renumber, route redraws"]
  G --> H{"Overlap or long travel?"}
  H -- yes --> I["Inline warning chip with suggestion"]
  H -- no --> J["Done"]
  I --> J
```

Keyboard/assistive alternative: select item → `Move to…` menu (day + position) or arrow-key reorder; map alternative: the ordered list is the source of truth.

## UF-04 Record an expense and settle up

```mermaid
flowchart TD
  A["Add expense"] --> B["Amount and currency"]
  B --> C{"Currency differs from base?"}
  C -- yes --> D["Confirm FX rate: suggested or manual"]
  C -- no --> E["Pick payer and participants"]
  D --> E
  E --> F["Choose split method, see live shares"]
  F --> G{"Valid?"}
  G -- no --> H["Show remaining or mismatch"]
  H --> F
  G -- yes --> I["Save (local first)"]
  I --> J["Balances update"]
  J --> K["Settle up: suggestions"]
  K --> L["Record payment"]
  L --> M{"Recorded by payee?"}
  M -- yes --> N["Confirmed immediately"]
  M -- no --> O["Pending: payee confirms or rejects"]
```

## UF-05 Airplane-mode day

```mermaid
flowchart TD
  A["Before flight: app synced, documents pinned, map region downloaded"] --> B["Airplane mode"]
  B --> C["Open trip: all screens render from local data"]
  C --> D["Edit notes, check packing items, add expense"]
  D --> E["Pending dots and N pending in header"]
  E --> F["Land and reconnect"]
  F --> G["Auto sync: push then pull"]
  G --> H{"Any conflicts or rejects?"}
  H -- no --> I["Synced"]
  H -- yes --> J["Banner: 2 need attention, open Sync details"]
```

## UF-06 Resolve a conflict

```mermaid
flowchart TD
  A["Notification or badge: Needs your decision"] --> B["Open Sync details, Conflicts"]
  B --> C["Diff: Mine vs Theirs, changed fields marked"]
  C --> D{"Decision"}
  D -- "Keep mine" --> E["Re-send based on latest version"]
  D -- "Keep theirs" --> F["Discard my change"]
  D -- Merge --> G["Edit merged values"]
  G --> E
  E --> H["Confirmation toast with Undo where possible"]
  F --> H
```

## UF-07 Booking and offline ticket

```mermaid
flowchart TD
  A["Bookings, Add"] --> B["Choose type, fill fields, set time zones"]
  B --> C["Attach document: camera, photos or files"]
  C --> D["Upload with progress"]
  D --> E["Pin for offline"]
  E --> F["At the airport offline: open booking, copy code, open ticket"]
  C -.-> G["Sensitive kind: lock icon, biometric gate, visible only to uploader"]
```

## UF-08 Plan with AI

```mermaid
flowchart TD
  A["Settings: enable AI after reading disclosure"] --> B["Plan with AI: describe wishes and constraints"]
  B --> C["Generating (async) with progress"]
  C --> D["Proposal review: diff by day"]
  D --> E{"Decision"}
  E -- "Approve selected" --> F["Operations applied as normal edits"]
  E -- Reject --> G["Nothing changes"]
  F --> H["Undo available per item for 30 days"]
  C -.-> X["Provider down or quota: clear message, manual planning continues"]
```

## UF-09 Receipt capture

```mermaid
flowchart TD
  A["Add expense, Scan receipt"] --> B["Capture photo"]
  B --> C{"Online and AI enabled?"}
  C -- no --> D["Save image, manual form, extraction queued if AI enabled"]
  C -- yes --> E["Processing"]
  E --> F["Prefilled form, low-confidence fields marked"]
  F --> G["User edits and confirms"]
  G --> H["Expense created through normal flow"]
```

## UF-10 Leaving, removal and deletion

```mermaid
flowchart TD
  A["Member chooses Leave trip"] --> B{"Owner?"}
  B -- yes --> C["Prompt: transfer ownership first"]
  B -- no --> D["Confirm leave"]
  D --> E["Access revoked, local copy purged at next sync"]
  F["Settings, Delete account"] --> G{"Owns shared trips?"}
  G -- yes --> H["Blocked: transfer or delete those trips"]
  G -- no --> I["Re-authenticate, 14-day grace starts"]
  I --> J["Cancel any time, otherwise data erased"]
  K["Settings, Export data"] --> L["Export prepared, notification with link"]
```
