# Responsive Design

## S8.5 · Alpine White

The active web breakpoints are 980px for the planner rail, 800px for account photography, 780px for stacked overview and dialogs, 720px for stacked planner and 540px for compact tabs. Native uses wrapping actions and scrollable content. Exercise portrait, landscape, text scaling and keyboard at each relevant transition.

The following Phase 1 specifications retain feature requirements. Current visual guidance is in [Design System](Design_System.md).

> Mobile and desktop experiences are designed around their **interaction models**, not merely scaled. This document defines breakpoints, layout transformations, input-modality handling and media behaviour. Status: proposed.

## 1. Platforms and strategy

| Surface | Strategy |
|---|---|
| Native app (Expo) | Phone-first (portrait), tablet layouts enhance (two-pane), landscape supported on tablets and as a map convenience on phones |
| Web workspace | Desktop-first for planning density, fluid down to tablets; phones get a simplified single-pane experience that mirrors the app's structure |
| Landing page | Mobile-first narrative; wider screens add layered parallax and side-by-side compositions |

## 2. Breakpoints (web, CSS px; mobile uses the same names via window size classes)

| Name | Width | Layout |
|---|---|---|
| `xs` | < 480 | Single column; bottom trip tab bar (Plan, Map, Money, Docs, People); sheets for details |
| `sm` | 480–767 | Single column with wider gutters; map/list toggle |
| `md` | 768–1023 | Two panes: itinerary + map (map collapsible); sidebar collapses to icons |
| `lg` | 1024–1439 | Three regions: sidebar (icons + labels) | content | map or detail drawer |
| `xl` | ≥ 1440 | Full workspace: date rail + day column + map/spend panel; content max-width 1440 centred; optional AI panel as a fourth region |

Use **container queries** for components (itinerary item, expense row, cards) so they adapt to their pane, and media queries only for page-level scaffolding.

## 3. Layout transformations

| Feature | Phone | Tablet / `md` | Desktop / `lg–xl` |
|---|---|---|---|
| Trip navigation | Bottom tabs | Left icon rail | Persistent sidebar with labels and presence |
| Itinerary + map | Map tab and Plan tab; "Today's stops" sheet over map | Split itinerary/map with draggable divider | Date rail + timeline + map; selection linked |
| Day selection | Chip rail under header | Chip rail | Left date rail with counts and daily spend |
| Item details | Bottom sheet (full height when editing) | Right drawer 360 px | Right drawer 420 px, map stays visible |
| Expenses | Grouped list, FAB | List + detail pane | Data table + side summary panel |
| Balances | Diverging bars list | Bars + suggestions side by side | Chart + table + suggestions + history |
| Documents | Grid 2-up, viewer full screen | Grid 3–4-up | Grid + inline viewer modal |
| Settings | Stacked sections | Master-detail | Tabbed pages |
| AI | Full-screen assistant, proposal review full screen | Sheet 50% / side drawer | Resizable side panel with overlay diff on timeline |
| Forms | Full-screen steps | Centered modal 560 px | Modal or drawer with inline validation |

## 4. Input modalities

- **Touch:** targets ≥ 44 pt, long-press for drag with haptic and visual lift, swipe actions always paired with a visible menu, bottom-anchored primary actions for thumb reach.
- **Pointer + keyboard:** hover states, tooltips (non-essential info only), context menus, keyboard shortcuts, resizable panes, multi-select with `Shift/Ctrl`.
- **Hybrid devices:** detect with `(pointer: coarse)`/`(hover: none)` per interaction, not per device class.
- **Orientation:** phone landscape keeps map and list side-by-side when width ≥ 640; lock is not imposed.

## 5. Content and media

| Topic | Rule |
|---|---|
| Images | `next/image` with responsive `srcset`, AVIF/WebP, explicit dimensions (no CLS); covers use art-directed crops (16:9 desktop, 4:5 phone); blurhash placeholders; mobile caches covers for offline |
| Maps | Map container uses `100dvh` minus chrome; resize observer triggers `map.resize()`; marker density adapts (clusters under zoom thresholds); attribution never hidden |
| Typography | Fluid sizes with `clamp()` on web for display levels; fixed scale for UI text; dynamic type on mobile |
| Tables | Desktop tables degrade to stacked key-value rows under `md` (not horizontal scroll) except the expense table which allows sticky first column + horizontal scroll with visible affordance |
| Density | Compact/comfortable toggle on web tables (row 40/56 px) |
| Safe areas | Mobile notches/home indicator; web uses `env(safe-area-inset-*)` for PWA/standalone |
| Foldables/large screens | Android window-size classes; two-pane when width ≥ 600 dp |

## 6. Performance budgets tied to responsiveness

Initial JS for the landing page ≤ 150 KB gzip (target); workspace route-level code splitting (map and editor lazily loaded); images ≤ 200 KB above the fold on mobile; map style/tiles preconnect; list virtualisation (FlashList / windowing) above 100 rows. Targets are unmeasured.

## 7. Print and export

Print stylesheet for an itinerary: single column, black on white, QR-free, hides navigation/map interactive chrome, shows day headings, times, addresses and confirmation codes (no sensitive documents). PDF export is a browser print in MVP (calendar `.ics` in R4+).

## 8. Testing

Playwright visual and functional tests at 360, 768, 1024, 1440 widths; Maestro on small phone, large phone and tablet emulators; container-query component tests; pseudo-locale and 200% text-size runs; landscape smoke tests.
