# Web Page Specifications

## S13 · Plan with AI

Inside Assistant, show Plan with AI to connected editors and owners after the consent check. Use the Alpine White form and existing private review list. Include prompt, optional dates, pace, budget level, fill or append mode and required saved places. Explain limits, show progress and retry guidance, and keep review selection empty initially. Only approved stops enter the shared planner. Keep the manual planner available offline on mobile.

## S8.5 · Alpine White

Login, registration and recovery share the split cover and single-column form. The signed-in profile has its own workspace header and return to My trips. A panoramic ridge cover frames the avatar, full name, email and verification state. Personal details and Regional preferences separate the four editable fields. Use paired fields on tablets and desktops, stacking below 621px. Keep Sign out separate from Save changes. Trip home uses a featured journey, search, filters and grid/list controls. Empty searches offer reset and return keyboard focus to the search field. Long names shorten in the header and remain available in profile. A traveller’s own membership event must not replace trip creation feedback. Trip pages expose Overview, Day planner and Expenses alongside persistent read-only guidance. Overview pairs facts with members and invitation actions. Planner pairs a day rail and selectable timeline with a regional map and place list. Ledger groups signed balances and settlement actions, with scrollable comparison and payment sheets. Narrow sheets open against the bottom edge.

At 720px and below, links take keyboard and touch users between the day stops and regional map. The expense editor focuses the title. Expense history initially renders 25 visible entries. Show more expenses reveals up to 25 more and moves focus to the first additional entry. Balances and settlements still use the full dataset.

The following Phase 1 specifications retain feature requirements. Current visual guidance is in [Design System](Design_System.md).

> **Status:** Proposed. The web app is a *powerful collaborative planning workspace*: simultaneous map and itinerary, persistent navigation, detailed expense management and AI assistance; the public landing page is more immersive and editorial. Built with Next.js App Router (landing and marketing server-rendered; the workspace is client-heavy), Tailwind v4 and shadcn/ui restyled with Voyage tokens. Layout behaviour per breakpoint: [Responsive_Design.md](Responsive_Design.md). Every page implements the state matrix in Design_System §8.

## Index

The index dates the first usable version of each screen. Specifications include later states. In R1–R2 hide unavailable actions and navigation destinations. Keep expenses in base currency, use email sign-in, and provide invitations through People. Notes, lists, routes, FX, Google, in-app notifications and AI planning enter R3. Bookings, files, budgets, extraction, discovery, presence, web cache and advanced search remain in R4+.

| ID | Screen | Release | Requirements |
|---|---|---|---|
| WP-01 | [Landing page](#wp-01) | R4+ | FR-LND-001, NFR-PERF-006 |
| WP-02 | [Sign in / sign up](#wp-02) | R1 | FR-AUTH-001..005 |
| WP-03 | [Verify e-mail and reset password](#wp-03) | R1 | FR-AUTH-006, FR-AUTH-007 |
| WP-04 | [Trips dashboard](#wp-04) | R1 | FR-TRP-001, FR-TRP-002, FR-TRP-006 |
| WP-05 | [Create / edit trip](#wp-05) | R1 | FR-TRP-001, FR-TRP-003 |
| WP-06 | [Trip workspace shell](#wp-06) | R1 | FR-RT-001, FR-RT-002, FR-A11Y-001 |
| WP-07 | [Itinerary and map workspace](#wp-07) | R1 | FR-ITN-001..006, FR-MAP-001..005 |
| WP-08 | [Item detail drawer](#wp-08) | R1 | FR-ITN-002, FR-ITN-005 |
| WP-09 | [Places](#wp-09) | R1 | FR-PLC-001..003, FR-MAP-002 |
| WP-10 | [Expenses](#wp-10) | R2 | FR-EXP-001, FR-EXP-006, FR-EXP-007 |
| WP-11 | [Expense editor](#wp-11) | R2 | FR-EXP-002..004, FR-EXP-008 |
| WP-12 | [Balances and settle up](#wp-12) | R2 | FR-EXP-005, FR-SET-001..003 |
| WP-13 | [Budget](#wp-13) | R4+ | FR-BUD-001, FR-BUD-002 |
| WP-14 | [Bookings](#wp-14) | R4+ | FR-BKG-001..003 |
| WP-15 | [Documents](#wp-15) | R4+ | FR-DOC-001, FR-DOC-002 |
| WP-16 | [Notes and lists](#wp-16) | R3 | FR-NOT-001, FR-CHK-001, FR-CHK-002 |
| WP-17 | [People and invitations](#wp-17) | R1 | FR-MEM-001..005, FR-INV-001..005, FR-AUD-001 |
| WP-18 | [Join invitation page](#wp-18) | R1 | FR-INV-003 |
| WP-19 | [Notifications](#wp-19) | R3 | FR-NTF-001 |
| WP-20 | [Conflicts](#wp-20) | R2 | FR-OFF-005, FR-OFF-006 |
| WP-21 | [Search and command palette](#wp-21) | R4+ | FR-SRC-001, FR-AI-010 |
| WP-22 | [Settings](#wp-22) | R1 | FR-USR-001..005, FR-AUTH-005..009, FR-AI-001 |
| WP-23 | [AI assistant panel](#wp-23) | R3 | FR-AI-003, FR-AI-004 |
| WP-24 | [AI proposal review](#wp-24) | R3 | FR-AI-005, FR-AI-002 |
| WP-25 | [Extraction review](#wp-25) | R4+ | FR-AI-006, FR-AI-007 |
| WP-26 | [Discover](#wp-26) | R4+ | FR-AI-009 |

<a id="wp-01"></a>

## WP-01 — Landing page

**Release:** R4+ · **Requirements:** FR-LND-001, NFR-PERF-006

**Purpose.** Convey the product and drive sign-up.

**Layout and components.** Full-bleed hero (photo-to-contour transition, Fraunces display, one expressive word), scroll-driven route drawing, sections: plan on a map, collaborate in real time, money that balances, works offline, optional AI; proof strip (verified facts only), footer with privacy and licences.

**Interactions and accessibility.** Reduced motion → static composition; CTA keyboard reachable; images with explicit sizes.

| State | Behaviour |
|---|---|
| Loading | Server-rendered; no spinners |
| Empty | n/a |
| Error | Static fallbacks for imagery |
| Offline | Cached shell via service worker (R4+) |
| Conflict | n/a |

<a id="wp-02"></a>

## WP-02 — Sign in / sign up

**Release:** R1 · **Requirements:** FR-AUTH-001..005

**Purpose.** Authenticate.

**Layout and components.** Split layout: form panel + cartographic panel; e-mail/password, Google, (Apple on request), link-required flow explanation.

**Interactions and accessibility.** Password managers supported; error summary at top for screen readers.

| State | Behaviour |
|---|---|
| Loading | Button spinner |
| Empty | n/a |
| Error | As mobile |
| Offline | Banner |
| Conflict | n/a |

<a id="wp-03"></a>

## WP-03 — Verify e-mail and reset password

**Release:** R1 · **Requirements:** FR-AUTH-006, FR-AUTH-007

**Purpose.** Complete token-based flows.

**Layout and components.** Centered card pages with status illustration and clear next action.

**Interactions and accessibility.** Autosubmit token on load with fallback button.

| State | Behaviour |
|---|---|
| Loading | Spinner |
| Empty | n/a |
| Error | Expired token + resend |
| Offline | Banner |
| Conflict | n/a |

<a id="wp-04"></a>

## WP-04 — Trips dashboard

**Release:** R1 · **Requirements:** FR-TRP-001, FR-TRP-002, FR-TRP-006

**Purpose.** Overview of all trips.

**Release scope.** R1 supports trip buckets and text search. After creation, open the new trip’s basic summary with title, destination and dates. In-app notifications start in R3. The full FR-TRP-006 overview, spend versus budget and advanced search start in R4+.

**Layout and components.** Persistent sidebar (Trips, Search, Notifications, Settings); main area with "Next up" editorial banner and a table-like list/grid toggle (cover, dates, members, spend vs budget, status); filters and search; "New trip" button.

**Interactions and accessibility.** Keyboard: `N` new trip, `/` search; list rows are links.

| State | Behaviour |
|---|---|
| Loading | Skeleton rows |
| Empty | Illustrated empty state with Join/Create |
| Error | Inline retry |
| Offline | Banner; read-only cache (R4+) |
| Conflict | n/a |

<a id="wp-05"></a>

## WP-05 — Create / edit trip

**Release:** R1 · **Requirements:** FR-TRP-001, FR-TRP-003

**Purpose.** Define trip basics.

**Layout and components.** Modal wizard (destination with map preview, dates, currency/timezone, title) and a Details tab in trip settings; destructive zone (archive/delete) for owners.

**Interactions and accessibility.** Focus trap; `Esc` closes with discard confirmation if dirty.

| State | Behaviour |
|---|---|
| Loading | Button spinner |
| Empty | n/a |
| Error | Inline validation + server errors |
| Offline | Disabled with reason |
| Conflict | Version conflict dialog (reload or overwrite) |

<a id="wp-06"></a>

## WP-06 — Trip workspace shell

**Release:** R1 · **Requirements:** FR-RT-001, FR-RT-002, FR-A11Y-001

**Purpose.** Persistent frame for all trip views.

**Layout and components.** Left sidebar (trip sections: Overview, Itinerary, Places, Money, Bookings, Documents, Notes & Lists, People, Assistant), top bar (trip title, dates, presence stack, invite, sync/connection indicator, search/command palette, theme), content region; collapsible sidebar; breadcrumbs.

**Interactions and accessibility.** `⌘/Ctrl-K` palette; skip links; `g` then letter shortcuts (documented, discoverable).

| State | Behaviour |
|---|---|
| Loading | Shell renders immediately; content skeletons |
| Empty | n/a |
| Error | Error boundary with `requestId` |
| Offline | Connection banner; mutations queued in memory with warning |
| Conflict | Conflict badge in top bar |

<a id="wp-07"></a>

## WP-07 — Itinerary and map workspace

**Release:** R1 · **Requirements:** FR-ITN-001..006, FR-MAP-001..005

**Purpose.** Plan with the map in view.

**Layout and components.** Three panes: date rail (days with counts and daily spend) | day timeline (editorial header, entries with category rail, mono times, travel chips; drag handles) | map (numbered markers, route, saved places). Selecting any item highlights it in all panes. Unscheduled Ideas drawer.

**Interactions and accessibility.** DnD via dnd-kit with pointer, touch and keyboard (`Space`, arrows); multi-select move; inline edit of title/time; right-click/menu for actions.

| State | Behaviour |
|---|---|
| Loading | Timeline skeleton; map after style load |
| Empty | Day empty state with Add stop, Pick from places |
| Error | Row-level retry; map unavailable chip |
| Offline | Connection banner; edits disabled after grace period with explanation |
| Conflict | Row badge → conflict drawer with diff |

<a id="wp-08"></a>

## WP-08 — Item detail drawer

**Release:** R1 · **Requirements:** FR-ITN-002, FR-ITN-005

**Purpose.** Edit an item without losing context.

**Layout and components.** Right drawer (420 px): fields as in mobile + place map snippet, linked booking, cost estimate, activity history (who changed what), delete/restore.

**Interactions and accessibility.** Auto-save on blur with "Saved" status; optimistic concurrency with live merge notices.

| State | Behaviour |
|---|---|
| Loading | Skeleton |
| Empty | n/a |
| Error | Inline |
| Offline | Read-only |
| Conflict | "Updated by Sara" banner with refresh/merge |

<a id="wp-09"></a>

## WP-09 — Places

**Release:** R1 · **Requirements:** FR-PLC-001..003, FR-MAP-002

**Purpose.** Build the shortlist.

**Layout and components.** Split: list with filters/tags and map; search-as-you-type with provider attribution; bulk actions; drag a place onto a day in the rail.

**Interactions and accessibility.** Keyboard add-to-day menu.

| State | Behaviour |
|---|---|
| Loading | Skeletons |
| Empty | Contour art + search prompt |
| Error | Provider fallback manual form |
| Offline | Read cache |
| Conflict | Dedupe notice |

<a id="wp-10"></a>

## WP-10 — Expenses

**Release:** R2 · **Requirements:** FR-EXP-001, FR-EXP-006, FR-EXP-007

**Purpose.** Detailed expense management.

**Release scope.** R2 shows the unfiltered expense table in base currency. Show separate original and converted amounts from R3. Advanced filters, category and daily totals, budget progress, receipt indicators and CSV export start in R4+.

**Layout and components.** Data table (date, title, category, payer, amount original, base amount, split summary, receipt icon) with sorting, filters, column chooser, totals row, CSV export; side panel with spend by category/day and budget progress.

**Interactions and accessibility.** Row click opens editor; keyboard row navigation; bulk delete with Undo.

| State | Behaviour |
|---|---|
| Loading | Table skeleton |
| Empty | Illustrated empty state |
| Error | Retry |
| Offline | Banner; edits disabled |
| Conflict | Conflict marker on rows |

<a id="wp-11"></a>

## WP-11 — Expense editor

**Release:** R2 · **Requirements:** FR-EXP-002..004, FR-EXP-008

**Purpose.** Create/edit with confidence.

**Layout and components.** Modal/drawer with money field, FX row, split editor (tabs for methods, member table with live shares and remainder), receipt dropzone, notes, linked itinerary item; preview of resulting balances change.

**Interactions and accessibility.** Live validation; keyboard-first member toggles.

| State | Behaviour |
|---|---|
| Loading | n/a |
| Empty | n/a |
| Error | Sum mismatch etc. |
| Offline | Disabled with reason |
| Conflict | Money-field conflict dialog showing both versions |

<a id="wp-12"></a>

## WP-12 — Balances and settle up

**Release:** R2 · **Requirements:** FR-EXP-005, FR-SET-001..003

**Purpose.** Resolve who owes whom.

**Layout and components.** Left: balance chart (diverging bars + table); right: suggested payments and settlement list with state chips; record-payment dialog; history timeline.

**Interactions and accessibility.** Charts have table equivalents; confirm dialogs name amounts.

| State | Behaviour |
|---|---|
| Loading | Skeleton |
| Empty | "All settled" illustration |
| Error | Retry |
| Offline | Banner |
| Conflict | Stale state message |

<a id="wp-13"></a>

## WP-13 — Budget

**Release:** R4+ · **Requirements:** FR-BUD-001, FR-BUD-002

**Purpose.** Plan and monitor budget.

**Layout and components.** Category table with limit inputs (money fields), spent/planned bars, overall gauge, planned items drill-down.

**Interactions and accessibility.** Inline editing with undo.

| State | Behaviour |
|---|---|
| Loading | Skeleton |
| Empty | Set budget prompt |
| Error | Retry |
| Offline | Read only |
| Conflict | Limit conflict dialog |

<a id="wp-14"></a>

## WP-14 — Bookings

**Release:** R4+ · **Requirements:** FR-BKG-001..003

**Purpose.** Overview of reservations.

**Layout and components.** Table/timeline toggle (type, title, provider, dates in local zones, status chip, cost, documents); add booking drawer with type-specific forms; copy code.

**Interactions and accessibility.** Filter by type/date.

| State | Behaviour |
|---|---|
| Loading | Skeleton |
| Empty | Add first booking |
| Error | Retry |
| Offline | Read only |
| Conflict | Schedule conflict diff |

<a id="wp-15"></a>

## WP-15 — Documents

**Release:** R4+ · **Requirements:** FR-DOC-001, FR-DOC-002

**Purpose.** Store and share trip files.

**Layout and components.** Dropzone + grid; tiles with type icon, uploader, sensitivity lock; viewer modal; sensitive items visible only to uploader (explained).

**Interactions and accessibility.** Drag-drop and button upload; progress and cancel.

| State | Behaviour |
|---|---|
| Loading | Skeleton |
| Empty | Dropzone with guidance |
| Error | Rejected file reasons |
| Offline | Read only |
| Conflict | n/a |

<a id="wp-16"></a>

## WP-16 — Notes and lists

**Release:** R3 · **Requirements:** FR-NOT-001, FR-CHK-001, FR-CHK-002

**Purpose.** Collaborate on text and tasks.

**Layout and components.** Two-column: notes list + Markdown editor with preview; checklists board with progress and assignees; drag reorder.

**Interactions and accessibility.** Autosave; conflict diff for note body.

| State | Behaviour |
|---|---|
| Loading | Skeleton |
| Empty | Templates |
| Error | Retry |
| Offline | Read only |
| Conflict | Text diff dialog |

<a id="wp-17"></a>

## WP-17 — People and invitations

**Release:** R1 · **Requirements:** FR-MEM-001..005, FR-INV-001..005, FR-AUD-001

**Purpose.** Manage membership.

**Layout and components.** Members table (role select for owners, remove, placeholder badge), invite dialog (e-mail/link, role, expiry), pending invitations with copy/revoke, transfer ownership, audit log tab (owner).

**Interactions and accessibility.** Role explanations; destructive confirmations.

| State | Behaviour |
|---|---|
| Loading | Skeleton |
| Empty | Invite prompt |
| Error | Rate-limit messages |
| Offline | Disabled |
| Conflict | n/a |

<a id="wp-18"></a>

## WP-18 — Join invitation page

**Release:** R1 · **Requirements:** FR-INV-003

**Purpose.** Accept an invite from a link.

**Layout and components.** Centered editorial card with trip preview, role, Accept/Decline, sign-in step preserving the token.

**Interactions and accessibility.** Accessible status messages.

| State | Behaviour |
|---|---|
| Loading | Skeleton |
| Empty | n/a |
| Error | Expired/mismatch explanations |
| Offline | Banner |
| Conflict | n/a |

<a id="wp-19"></a>

## WP-19 — Notifications

**Release:** R3 · **Requirements:** FR-NTF-001

**Purpose.** Review events.

**Layout and components.** Popover list from the top bar plus a full page with filters; mark read; deep links.

**Interactions and accessibility.** `aria-live` polite for new items.

| State | Behaviour |
|---|---|
| Loading | Skeleton |
| Empty | "All caught up" |
| Error | Retry |
| Offline | Cached list |
| Conflict | n/a |

<a id="wp-20"></a>

## WP-20 — Conflicts

**Release:** R2 · **Requirements:** FR-OFF-005, FR-OFF-006

**Purpose.** Resolve concurrent edits (web conflicts arise from version mismatches).

**Layout and components.** Drawer/page listing open conflicts with side-by-side diff and choices.

**Interactions and accessibility.** Keyboard-operable choices.

| State | Behaviour |
|---|---|
| Loading | Skeleton |
| Empty | No conflicts |
| Error | Retry |
| Offline | Disabled |
| Conflict | This is the surface |

<a id="wp-21"></a>

## WP-21 — Search and command palette

**Release:** R4+ · **Requirements:** FR-SRC-001, FR-AI-010

**Purpose.** Jump anywhere.

**Layout and components.** Modal palette: search results grouped by type, actions (Add stop, Add expense, Invite), recent items; AI entries only when enabled.

**Interactions and accessibility.** Full keyboard; results announced.

| State | Behaviour |
|---|---|
| Loading | Inline spinner |
| Empty | Suggestions |
| Error | Fallback to keyword |
| Offline | Keyword over cached data only |
| Conflict | n/a |

<a id="wp-22"></a>

## WP-22 — Settings

**Release:** R1 · **Requirements:** FR-USR-001..005, FR-AUTH-005..009, FR-AI-001

**Purpose.** Account, security, preferences, privacy.

**Layout and components.** Tabbed pages: Profile, Preferences, Notifications, Security (sessions, linked accounts), Privacy & data (export, delete), AI (opt-in, disclosure, usage), About.

**Interactions and accessibility.** Re-authentication for sensitive changes.

| State | Behaviour |
|---|---|
| Loading | Skeleton |
| Empty | n/a |
| Error | Inline |
| Offline | Disabled with reason |
| Conflict | n/a |

<a id="wp-23"></a>

## WP-23 — AI assistant panel

**Release:** R3 · **Requirements:** FR-AI-003, FR-AI-004

**Purpose.** Ask and edit with AI beside the plan.

**Layout and components.** Resizable right panel with conversation, citations as entity chips (hover highlights item/marker), suggestion chips, quota meter, "Plan with AI" prompt with constraints form; Viewer sees read-only mode.

**Interactions and accessibility.** `Esc` stops generation; focus returns to composer.

| State | Behaviour |
|---|---|
| Loading | Streaming |
| Empty | Starter prompts |
| Error | Quota/provider messages with non-AI alternative |
| Offline | Disabled |
| Conflict | n/a |

<a id="wp-24"></a>

## WP-24 — AI proposal review

**Release:** R3 · **Requirements:** FR-AI-005, FR-AI-002

**Purpose.** Approve AI changes.

**Layout and components.** Diff table/timeline overlay on the itinerary: ghost rows for additions, strike-through for removals, before→after for changes, rationale popovers, per-row checkboxes, sticky approve bar.

**Interactions and accessibility.** Keyboard approve/skip; stale rows disabled.

| State | Behaviour |
|---|---|
| Loading | Generating placeholder |
| Empty | n/a |
| Error | Failed/expired with regenerate |
| Offline | Disabled |
| Conflict | Stale handling |

<a id="wp-25"></a>

## WP-25 — Extraction review

**Release:** R4+ · **Requirements:** FR-AI-006, FR-AI-007

**Purpose.** Verify extracted receipts/bookings.

**Layout and components.** Split view: document viewer with highlighted regions on the left, prefilled form with confidence markers on the right.

**Interactions and accessibility.** Click a field to highlight its source region.

| State | Behaviour |
|---|---|
| Loading | Processing |
| Empty | n/a |
| Error | Manual fallback |
| Offline | Disabled |
| Conflict | n/a |

<a id="wp-26"></a>

## WP-26 — Discover

**Release:** R4+ · **Requirements:** FR-AI-009

**Purpose.** Suggest places.

**Layout and components.** Candidate cards beside the map with reasons and Save/Add to day.

**Interactions and accessibility.** Filters; list/map toggle.

| State | Behaviour |
|---|---|
| Loading | Skeleton |
| Empty | Prompt to save places |
| Error | Non-AI nearby fallback |
| Offline | Cached |
| Conflict | n/a |
