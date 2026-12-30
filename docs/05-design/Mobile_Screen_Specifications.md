# Mobile Screen Specifications

## S13 · Plan with AI

Inside Assistant, show Plan with AI to connected editors and owners after the consent check. Use the Alpine White form and existing private review list. Include prompt, optional dates, pace, budget level, fill or append mode and required saved places. Explain limits, show progress and retry guidance, and keep review selection empty initially. Only approved stops enter the shared planner. Keep the manual planner available offline on mobile.

## S8.5 · Alpine White

The implemented Expo companion shares one screen tree on Android and iOS. Sign-in and registration have a short summit cover. The journal keeps sync details above trips and shows the ridge on the first journey or empty state. New journey includes date and zone guidance. Trip details expand above Itinerary, Places and Expenses. Keep local changes visible while offline. Sync details separate device and server values before choosing or combining them. Account administration and invitation management remain web workflows.

Sync details respect top, side and bottom safe areas, with a scrollable comparison and keyboard-aware combined text field. Keep the sheet header and actions reachable at enlarged text sizes.

The following Phase 1 specifications retain feature requirements. Current visual guidance is in [Design System](Design_System.md).

> **Status:** Proposed. The mobile app is a *personal travel companion*: quick actions, one-handed use, offline by default. Visual language: [Design_System.md](Design_System.md); influences: [Design_References.md](Design_References.md). Navigation: Expo Router with a root stack and a bottom tab bar (**Trips · Explore · Saved · You**); inside a trip, a contextual tab bar (**Plan · Map · Money · Docs · People**) and a persistent sync indicator. Every screen implements the state matrix in Design_System §8; the rows below state the screen-specific behaviour. Touch targets ≥ 44 pt; dynamic type to 200%; reduced-motion alternatives; screen-reader order follows visual order.

## Index

The index dates the first usable version of each screen. Specifications include later states. In R1–R2 hide unavailable actions and navigation destinations. Keep expenses in base currency, use email sign-in, and provide invitations through People. Notes, lists, routes, FX, Google, in-app notifications and AI planning enter R3. Bookings, files, budgets, extraction, discovery, presence, web cache and advanced search remain in R4+.

| ID | Screen | Release | Requirements |
|---|---|---|---|
| MS-01 | [Welcome and onboarding](#ms-01) | R4+ | FR-LND-001, FR-I18N-001 |
| MS-02 | [Sign in / Create account](#ms-02) | R1 | FR-AUTH-001..005 |
| MS-03 | [Verify e-mail](#ms-03) | R1 | FR-AUTH-006 |
| MS-04 | [Forgot / reset password](#ms-04) | R1 | FR-AUTH-007 |
| MS-05 | [Trips home](#ms-05) | R2 | FR-TRP-002, FR-TRP-006, FR-OFF-007 |
| MS-06 | [Create trip](#ms-06) | R2 | FR-TRP-001 |
| MS-07 | [Trip overview](#ms-07) | R2 | FR-TRP-001, FR-TRP-006, FR-MEM-002 |
| MS-08 | [Itinerary — day view](#ms-08) | R2 | FR-ITN-001..006, FR-ITN-009 |
| MS-09 | [Add / edit item](#ms-09) | R2 | FR-ITN-002, FR-ITN-004, FR-ITN-005 |
| MS-10 | [Day map](#ms-10) | R2 | FR-MAP-001, FR-MAP-003, FR-MAP-005, FR-ITN-009 |
| MS-11 | [Place search and detail](#ms-11) | R2 | FR-MAP-002, FR-PLC-001 |
| MS-12 | [Saved places](#ms-12) | R2 | FR-PLC-001..003 |
| MS-13 | [Expenses list](#ms-13) | R2 | FR-EXP-006, FR-EXP-001 |
| MS-14 | [Add / edit expense](#ms-14) | R2 | FR-EXP-001..004, FR-EXP-008 |
| MS-15 | [Balances and settle up](#ms-15) | R2 | FR-EXP-005, FR-SET-001..003 |
| MS-16 | [Budget](#ms-16) | R4+ | FR-BUD-001, FR-BUD-002 |
| MS-17 | [Bookings](#ms-17) | R4+ | FR-BKG-001..003 |
| MS-18 | [Documents wallet](#ms-18) | R4+ | FR-DOC-001..003 |
| MS-19 | [Notes and checklists](#ms-19) | R3 | FR-NOT-001, FR-CHK-001, FR-CHK-002 |
| MS-20 | [People and invitations](#ms-20) | R2 | FR-MEM-001..005, FR-INV-001..005 |
| MS-21 | [Join invitation (deep link)](#ms-21) | R2 | FR-INV-003, FR-INV-005 |
| MS-22 | [Notifications](#ms-22) | R3 | FR-NTF-001, FR-NTF-002 |
| MS-23 | [Sync details and conflict inbox](#ms-23) | R2 | FR-OFF-005..008 |
| MS-24 | [Search](#ms-24) | R4+ | FR-SRC-001, FR-AI-010 |
| MS-25 | [Settings and account](#ms-25) | R1 | FR-USR-001..006, FR-AUTH-005..009, FR-AI-001 |
| MS-26 | [AI assistant](#ms-26) | R3 | FR-AI-003, FR-AI-004, FR-AI-011 |
| MS-27 | [AI proposal review](#ms-27) | R3 | FR-AI-005 |
| MS-28 | [Receipt capture and extraction review](#ms-28) | R4+ | FR-AI-006, FR-EXP-008 |
| MS-29 | [Discover and recommendations](#ms-29) | R4+ | FR-AI-009, FR-PLC-001 |

<a id="ms-01"></a>

## MS-01 — Welcome and onboarding

**Release:** R4+ · **Requirements:** FR-LND-001, FR-I18N-001

**Purpose.** Introduce Voyage and get to sign-in in under 15 seconds.

**Layout and components.** Full-bleed editorial slides (3) with contour-line backdrop, Fraunces display headline, page dots, "Get started" primary and "I have an account" ghost button.

**Interactions and accessibility.** Swipe or tap through; skip always visible; reduced-motion shows static slides.

| State | Behaviour |
|---|---|
| Loading | Fonts preloaded; static first slide if assets are late |
| Empty | n/a |
| Error | n/a |
| Offline | Works fully offline |
| Conflict | n/a |

<a id="ms-02"></a>

## MS-02 — Sign in / Create account

**Release:** R1 · **Requirements:** FR-AUTH-001..005

**Purpose.** Authenticate with e-mail, Google or Apple.

**Layout and components.** Segmented "Sign in | Create account"; e-mail + password fields (show/hide), "Continue with Google/Apple" buttons (Apple shown on iOS), inline password guidance (length, not composition), terms link.

**Interactions and accessibility.** Submit disables with spinner; keyboard-aware; biometric re-unlock after first sign-in (device setting).

| State | Behaviour |
|---|---|
| Loading | Button spinner, fields locked |
| Empty | n/a |
| Error | Inline field errors; generic "E-mail or password is incorrect"; throttle message with countdown; link-required message when Google e-mail matches a password account |
| Offline | Banner "You need a connection to sign in"; existing signed-in users open straight to cached data |
| Conflict | n/a |

<a id="ms-03"></a>

## MS-03 — Verify e-mail

**Release:** R1 · **Requirements:** FR-AUTH-006

**Purpose.** Confirm ownership of the address.

**Layout and components.** Illustrated envelope contour art, address shown, "Open mail app", "Resend" (cooldown timer), "Change address".

**Interactions and accessibility.** Deep link `voyage://verify?token=` completes automatically.

| State | Behaviour |
|---|---|
| Loading | Verifying spinner |
| Empty | n/a |
| Error | Expired/used token → explain and offer resend |
| Offline | Resend disabled with reason |
| Conflict | n/a |

<a id="ms-04"></a>

## MS-04 — Forgot / reset password

**Release:** R1 · **Requirements:** FR-AUTH-007

**Purpose.** Recover access.

**Layout and components.** Single e-mail field → confirmation screen (always the same text) → reset form from deep link.

**Interactions and accessibility.** New password strength helper; success signs out other devices notice.

| State | Behaviour |
|---|---|
| Loading | Spinner |
| Empty | n/a |
| Error | Invalid/expired token explained |
| Offline | Disabled with reason |
| Conflict | n/a |

<a id="ms-05"></a>

## MS-05 — Trips home

**Release:** R2 · **Requirements:** FR-TRP-002, FR-TRP-006, FR-OFF-007

**Purpose.** See and open trips; resume planning.

**Layout and components.** Header with greeting and sync indicator; "Next up" hero card (cover, dates mono, countdown); buckets Ongoing / Upcoming / Past (collapsible) as editorial list rows (not identical cards) with cover thumbnail, presence/member avatars; search; contextual "New trip" button.

**Interactions and accessibility.** Pull to refresh (triggers sync); long-press for archive; swipe actions with visible menu alternative.

| State | Behaviour |
|---|---|
| Loading | Skeleton rows; cached trips shown instantly |
| Empty | Contour illustration, "Where to next?", New trip CTA, Join with link |
| Error | Inline retry (only for refresh failures; list stays visible) |
| Offline | Neutral "Offline — showing saved trips" banner; all rows tappable |
| Conflict | Trip rows with conflicts show an info badge |

<a id="ms-06"></a>

## MS-06 — Create trip

**Release:** R2 · **Requirements:** FR-TRP-001

**Purpose.** Create a trip in four quick steps.

**Layout and components.** Stepper: destination (search with map preview) → dates (range calendar with trip length) → currency & timezone (defaults from preferences/destination) → name & cover (generated topographic cover, photo later).

**Interactions and accessibility.** Back/forward preserved; creation works offline (client id).

| State | Behaviour |
|---|---|
| Loading | Search spinner |
| Empty | n/a |
| Error | Date span >180 days or invalid → inline |
| Offline | Destination search falls back to manual name; trip syncs later |
| Conflict | n/a |

<a id="ms-07"></a>

## MS-07 — Trip overview

**Release:** R2 · **Requirements:** FR-TRP-001, FR-TRP-006, FR-MEM-002

**Purpose.** Glance: what is next and what needs attention.

**Release scope.** R2 opens the basic summary with title, destination and dates. It can also show itinerary details, balances, pending settlements and sync conflicts. Notes and checklists start in R3. The full FR-TRP-006 overview, budget comparison, presence and Docs start in R4+.

**Layout and components.** Cover header with Fraunces title, dates and mono coordinates; "Up next" card; stat strip (days, items, spend vs budget, your balance); attention list (pending settlement, conflicts, unscheduled ideas); trip tab bar (Plan, Map, Money, Docs, People). Hide Docs until R4+. Open Notes and checklists from the trip overview starting in R3.

**Interactions and accessibility.** Tap tiles to deep-link; presence avatars show who is active.

| State | Behaviour |
|---|---|
| Loading | Skeleton of tiles |
| Empty | Brand-new trip: checklist "Add your first stop" |
| Error | Section-level retry |
| Offline | Cached badge on map-dependent tiles |
| Conflict | Attention list shows "2 changes need your decision" |

<a id="ms-08"></a>

## MS-08 — Itinerary — day view

**Release:** R2 · **Requirements:** FR-ITN-001..006, FR-ITN-009

**Purpose.** Plan and follow the day.

**Layout and components.** Sticky day chip rail (01…; today marker; unscheduled "Ideas" chip); editorial day header (Fraunces title, date, summary of items/distance); timeline of items with category rail, mono times, travel chips; booking spans; add button; reorder mode via long-press with haptics.

**Interactions and accessibility.** Drag with auto-scroll and drop indicator; "Move to day…" menu is the accessible alternative; swipe left to delete with Undo snackbar (10 s).

| State | Behaviour |
|---|---|
| Loading | Skeleton timeline |
| Empty | Day contour art + "Nothing planned yet" + Add stop / Pick from saved places |
| Error | Row-level error marker with retry |
| Offline | Fully functional; items with queued changes show clay pending dot |
| Conflict | Row badge "Needs your decision" opens diff |

<a id="ms-09"></a>

## MS-09 — Add / edit item

**Release:** R2 · **Requirements:** FR-ITN-002, FR-ITN-004, FR-ITN-005

**Purpose.** Capture a stop quickly.

**Layout and components.** Bottom sheet: title (autofocus), type chips, place picker (search + saved), time pickers (trip timezone shown), duration, notes, cost estimate (money field), link booking. Quick-add mode: title + place only.

**Interactions and accessibility.** Save keeps keyboard flow; overlap warning inline (non-blocking).

| State | Behaviour |
|---|---|
| Loading | Save is instant (local) |
| Empty | n/a |
| Error | Validation inline (end before start) |
| Offline | Place search limited to saved places and cached results; manual location allowed |
| Conflict | If item changed remotely while editing: banner "Updated by Sara — review changes" |

<a id="ms-10"></a>

## MS-10 — Day map

**Release:** R2 · **Requirements:** FR-MAP-001, FR-MAP-003, FR-MAP-005, FR-ITN-009

**Purpose.** See the day geographically.

**Layout and components.** Full-screen MapLibre map (Voyage style), numbered markers, dashed route, saved-places layer toggle, mode switch (walk/cycle/drive), "Today's stops" bottom sheet with detents and list in order; attribution always shown.

**Interactions and accessibility.** Marker ↔ list selection sync; recenter; fit day; long-press map to drop a place.

| State | Behaviour |
|---|---|
| Loading | Style skeleton + list first |
| Empty | Centre on destination with prompt to add located stops |
| Error | Tiles failing → list remains; "Map unavailable" chip with retry |
| Offline | Cached tiles only within downloaded region; routes marked cached/estimate |
| Conflict | n/a |

<a id="ms-11"></a>

## MS-11 — Place search and detail

**Release:** R2 · **Requirements:** FR-MAP-002, FR-PLC-001

**Purpose.** Find and save places.

**Layout and components.** Search field with recent and saved suggestions; results with category icon, distance, provider attribution; place detail sheet (address, hours text marked unverified, website/phone, map snippet) with Save, Add to day, Share.

**Interactions and accessibility.** Debounced 300 ms; results keyboard navigable.

| State | Behaviour |
|---|---|
| Loading | Result skeletons |
| Empty | "No matches — add it manually" |
| Error | Provider error → manual entry affordance |
| Offline | Search only within saved/cached; message explains |
| Conflict | n/a |

<a id="ms-12"></a>

## MS-12 — Saved places

**Release:** R2 · **Requirements:** FR-PLC-001..003

**Purpose.** Curate the shortlist.

**Layout and components.** Filter chips by tag/category; list + map toggle; row shows name, tags, "On day 3" badge; bulk "Add selected to day".

**Interactions and accessibility.** Swipe tag/delete with menu alternative.

| State | Behaviour |
|---|---|
| Loading | Skeletons |
| Empty | Contour art + "Save places from search or the map" |
| Error | Retry |
| Offline | Fully available |
| Conflict | Duplicate save returns existing place with toast |

<a id="ms-13"></a>

## MS-13 — Expenses list

**Release:** R2 · **Requirements:** FR-EXP-006, FR-EXP-001

**Purpose.** Review spending.

**Release scope.** R2 shows the unfiltered expense list in base currency. Show separate original and converted amounts from R3. Category bars, daily spending trends and advanced filters start in R4+.

**Layout and components.** Summary header (total in base currency, by category mini-bars, per-day sparkline); list grouped by day with expense rows (payer avatar, amount original + base in mono, split chip); filters; FAB "Add expense".

**Interactions and accessibility.** Tap opens detail; swipe delete (Undo).

| State | Behaviour |
|---|---|
| Loading | Skeletons |
| Empty | "No expenses yet" + Add expense |
| Error | Retry |
| Offline | Available; "pending" markers; FX suggestions disabled |
| Conflict | Row badge when manual conflict |

<a id="ms-14"></a>

## MS-14 — Add / edit expense

**Release:** R2 · **Requirements:** FR-EXP-001..004, FR-EXP-008

**Purpose.** Record a shared cost accurately.

**Layout and components.** Money field with currency selector and exponent-aware keypad; payer picker; date; category; split editor (segmented Equal | Exact | Percent | Shares) with member checklist and live computed shares and running remainder; FX row when currency ≠ base (suggested rate, editable, shows converted base amount); receipt attach/capture.

**Interactions and accessibility.** Live validation "Remaining 2.50"; shares preview uses `@voyage/money` (same as server).

| State | Behaviour |
|---|---|
| Loading | n/a (local) |
| Empty | n/a |
| Error | Sum mismatch, missing rate, member removed |
| Offline | Allowed; manual rate; server recomputes on sync and may adjust by ≤ 1 minor unit — shown after sync |
| Conflict | Edit conflict opens diff of money fields |

<a id="ms-15"></a>

## MS-15 — Balances and settle up

**Release:** R2 · **Requirements:** FR-EXP-005, FR-SET-001..003

**Purpose.** Know who owes whom and settle.

**Layout and components.** Diverging balance bars per member with signed amounts; "Suggested payments" list; "Record payment" sheet; pending settlements with Confirm / Reject / Cancel actions by role; history.

**Interactions and accessibility.** Confirming asks for explicit confirmation showing amount and names.

| State | Behaviour |
|---|---|
| Loading | Skeleton bars |
| Empty | "All settled" with contour art |
| Error | Retry |
| Offline | Balances computed locally; settlements queue; confirmations need sync (shown as pending) |
| Conflict | Settlement state conflict explained ("already confirmed") |

<a id="ms-16"></a>

## MS-16 — Budget

**Release:** R4+ · **Requirements:** FR-BUD-001, FR-BUD-002

**Purpose.** Control spending.

**Layout and components.** Overall ring/bar plus per-category rows with limit ticks, spent and planned; edit limits (Editors).

**Interactions and accessibility.** State icon + text (OK / 80% / Over).

| State | Behaviour |
|---|---|
| Loading | Skeleton |
| Empty | "Set a budget" prompt |
| Error | Retry |
| Offline | Available |
| Conflict | Limit edit conflict dialog |

<a id="ms-17"></a>

## MS-17 — Bookings

**Release:** R4+ · **Requirements:** FR-BKG-001..003

**Purpose.** Keep reservations handy.

**Layout and components.** Chronological list grouped by type icon; ticket-style card (route/place, times with tz, confirmation code with copy); detail with attached documents; add booking sheet with type-specific fields.

**Interactions and accessibility.** Copy code with haptic; open in maps.

| State | Behaviour |
|---|---|
| Loading | Skeleton |
| Empty | "Add flights, stays and tickets" |
| Error | Retry |
| Offline | Full detail incl. code and pinned documents |
| Conflict | Schedule/cost conflicts use diff |

<a id="ms-18"></a>

## MS-18 — Documents wallet

**Release:** R4+ · **Requirements:** FR-DOC-001..003

**Purpose.** Access tickets and IDs offline and safely.

**Layout and components.** Grid/list of document tiles (type icon, name, size, pin-offline toggle, lock for sensitive); viewer (PDF/image) with share disabled for sensitive; biometric gate before opening sensitive items (device setting).

**Interactions and accessibility.** Upload via camera, photos, files; progress with resume.

| State | Behaviour |
|---|---|
| Loading | Tile skeletons; download progress |
| Empty | "Your travel documents live here" |
| Error | Upload failed → retry/discard; unsupported type explained |
| Offline | Pinned documents open; others show cloud icon |
| Conflict | n/a |

<a id="ms-19"></a>

## MS-19 — Notes and checklists

**Release:** R3 · **Requirements:** FR-NOT-001, FR-CHK-001, FR-CHK-002

**Purpose.** Capture thoughts and track to-dos.

**Layout and components.** Segmented Notes | Checklists; notes list with pinned section and Markdown editor (toolbar); checklist with progress, assignee chips, add-item row, drag reorder.

**Interactions and accessibility.** Check animation "ink stroke"; assignee picker.

| State | Behaviour |
|---|---|
| Loading | Skeleton |
| Empty | Starter templates (Packing, To-do) offered |
| Error | Retry |
| Offline | Full editing |
| Conflict | Note body conflict → text diff; checklist toggles never conflict |

<a id="ms-20"></a>

## MS-20 — People and invitations

**Release:** R2 · **Requirements:** FR-MEM-001..005, FR-INV-001..005

**Purpose.** Manage who is on the trip.

**Layout and components.** Member list (avatar, role badge, "(left)"), invite sheet (e-mail or link, role, expiry), pending invitations with revoke, role change menu (Owner), placeholders, transfer ownership flow with confirmation.

**Interactions and accessibility.** Share sheet integration for links; role explanations inline.

| State | Behaviour |
|---|---|
| Loading | Skeleton |
| Empty | "Just you — invite someone" |
| Error | Rate-limit or invalid e-mail messages |
| Offline | Read-only; invitations need a connection |
| Conflict | n/a |

<a id="ms-21"></a>

## MS-21 — Join invitation (deep link)

**Release:** R2 · **Requirements:** FR-INV-003, FR-INV-005

**Purpose.** Join a trip from a link.

**Layout and components.** Preview card (cover/destination, dates, inviter, role), Accept / Decline; sign-in interstitial that returns to the invite.

**Interactions and accessibility.** Works from universal link or pasted code.

| State | Behaviour |
|---|---|
| Loading | Preview skeleton |
| Empty | n/a |
| Error | Expired/revoked/mismatched e-mail with next steps |
| Offline | "Connect to join" |
| Conflict | n/a |

<a id="ms-22"></a>

## MS-22 — Notifications

**Release:** R3 · **Requirements:** FR-NTF-001, FR-NTF-002

**Purpose.** Catch up on events.

**Layout and components.** Grouped list by day with actor avatar, text, trip chip; unread dot; mark all read; deep links.

**Interactions and accessibility.** Push opens the exact screen.

| State | Behaviour |
|---|---|
| Loading | Skeleton |
| Empty | "You are all caught up" |
| Error | Retry |
| Offline | Cached list |
| Conflict | Conflict notifications open inbox |

<a id="ms-23"></a>

## MS-23 — Sync details and conflict inbox

**Release:** R2 · **Requirements:** FR-OFF-005..008

**Purpose.** Understand and resolve sync issues.

**Layout and components.** Status header (Synced/N pending/Offline/Error + last sync time); sections: Conflicts (cards), Needs attention (dead letters with reason, Retry/Discard), Pending operations (counts per trip); diff view: Mine | Theirs with highlighted fields and Merge option; "Rebuild from server" advanced action.

**Interactions and accessibility.** Resolution confirms outcome via toast with Undo where possible.

| State | Behaviour |
|---|---|
| Loading | Spinner during retry |
| Empty | "Everything is in sync" |
| Error | Error detail with `requestId` copy |
| Offline | Status explains queue will send automatically |
| Conflict | This *is* the conflict surface |

<a id="ms-24"></a>

## MS-24 — Search

**Release:** R4+ · **Requirements:** FR-SRC-001, FR-AI-010

**Purpose.** Find anything in the trip.

**Layout and components.** Search bar with type filter chips; grouped results (Items, Places, Notes, Bookings) with highlighted snippets; "Semantic" badge when AI search is active.

**Interactions and accessibility.** Recent searches; keyboard navigation.

| State | Behaviour |
|---|---|
| Loading | Inline spinner (local is instant) |
| Empty | Suggestions + "No results" |
| Error | Fallback to keyword with notice |
| Offline | Local SQLite search |
| Conflict | n/a |

<a id="ms-25"></a>

## MS-25 — Settings and account

**Release:** R1 · **Requirements:** FR-USR-001..006, FR-AUTH-005..009, FR-AI-001

**Purpose.** Profile, security, preferences, privacy.

**Layout and components.** Sections: Profile, Preferences (currency, units, theme, travel styles), Notifications, Security (password, linked accounts, sessions), Privacy (export, delete, AI opt-in with disclosure), About/licences (map attribution).

**Interactions and accessibility.** Destructive actions require re-authentication and typed confirmation.

| State | Behaviour |
|---|---|
| Loading | Skeleton |
| Empty | n/a |
| Error | Inline |
| Offline | Preferences editable (sync later); security actions disabled with reason |
| Conflict | n/a |

<a id="ms-26"></a>

## MS-26 — AI assistant

**Release:** R3 · **Requirements:** FR-AI-003, FR-AI-004, FR-AI-011

**Purpose.** Ask about and adjust the plan.

**Layout and components.** Chat with streaming tokens, entity chips (tappable citations), suggestion chips, tool status ("Checking Day 3…"), quota indicator, "Review changes" card when a proposal exists; Viewer role gets read-only help.

**Interactions and accessibility.** Voice dictation via OS keyboard; copy; stop generation.

| State | Behaviour |
|---|---|
| Loading | Streaming indicator |
| Empty | Starter prompts based on trip state |
| Error | Provider/quota messages with non-AI alternative |
| Offline | Disabled with explanation (AI needs a connection) |
| Conflict | n/a |

<a id="ms-27"></a>

## MS-27 — AI proposal review

**Release:** R3 · **Requirements:** FR-AI-005

**Purpose.** Approve changes safely.

**Layout and components.** Diff list grouped by day: added/changed/removed rows with before→after, rationale, grounding chips; per-row checkboxes; destructive rows flagged; sticky "Approve selected" and "Reject"; expiry countdown.

**Interactions and accessibility.** Stale rows disabled with reason; success summary with Undo links.

| State | Behaviour |
|---|---|
| Loading | Generating state with progress |
| Empty | n/a |
| Error | Failed/expired states with regenerate option |
| Offline | Approve disabled until online |
| Conflict | Stale operations shown and skipped |

<a id="ms-28"></a>

## MS-28 — Receipt capture and extraction review

**Release:** R4+ · **Requirements:** FR-AI-006, FR-EXP-008

**Purpose.** Turn a receipt photo into an expense.

**Layout and components.** Camera/photo picker with edge guide; progress; prefilled expense form with confidence markers (low-confidence fields highlighted + "Check this"), image side-by-side on tablet; Confirm creates expense via normal flow.

**Interactions and accessibility.** Sensitive kinds refused with explanation.

| State | Behaviour |
|---|---|
| Loading | Processing state (async) |
| Empty | n/a |
| Error | Extraction failed → manual form prefilled with image attached |
| Offline | Image saved; extraction queued until online |
| Conflict | n/a |

<a id="ms-29"></a>

## MS-29 — Discover and recommendations

**Release:** R4+ · **Requirements:** FR-AI-009, FR-PLC-001

**Purpose.** Find places worth adding.

**Layout and components.** Horizontal sections (Near your stops, Matches your saved places) with candidate cards (name, category, reason line, "Unverified hours" tag), Save/Add to day; non-personalised nearby list when AI is off.

**Interactions and accessibility.** Filter chips; map toggle.

| State | Behaviour |
|---|---|
| Loading | Skeleton cards |
| Empty | "Save a few places to get suggestions" |
| Error | Provider fallback to non-AI nearby |
| Offline | Shows cached last results |
| Conflict | n/a |
