# Design System · Alpine White

S8.5 uses [design-tokens.json](design-tokens.json) directly. The Next root layout exposes the light palette as CSS properties. Expo imports the same values in the journal and map. The dark palette and the original component catalogue remain proposals. Current implementation takes precedence over Phase 1 examples.

- Use the Voyage mountain mark, Postcard and its photo caption on the web. Native uses an editorial wordmark and bundled Image covers. Keep trip labels independent of illustrative cover geography. On the signed-in profile, place the 128px avatar across the lower edge of the ridge cover. Reduce it to 88px on screens up to 620px wide.
- Use Manrope 800 for major headings, 500–600 for body copy and 700–800 for actions. Reserve Fraunces for editorial captions or the wordmark. Use IBM Plex Mono for metadata. Body copy starts at 16. Permit wrapping and system font scaling.
- Desktop has a maximum 1400px workspace, 24px overview gaps, and three planner columns above 980px. Dates move into a horizontal rail at 980px and the map stacks below the list at 720px. Native content caps at 720 logical pixels. Keep sheets scrollable and interactive fields visible with the keyboard.
- Web controls use 160ms feedback and a short 220ms entrance translation under normal motion settings. Keep text opaque. Native actions use immediate pressed feedback. Reuse Button and Field for consistent labels, focus and disabled semantics. Preserve manual coordinate entry and non-drag itinerary actions.
- Stone separates sections, white groups related controls, and cold blue shows selection. Use text for offline, pending, read-only and failure conditions. Always show both values before destructive conflict decisions.

## 1. Colour

### 1.1 Core tokens

| Token | Light | Dark |
|---|---|---|
| `background` | `#F5F5F2` | `#151E1B` |
| `surface` | `#FFFFFF` | `#222E29` |
| `surface2` | `#E3ECF1` | `#2C3933` |
| `primary` | `#263D47` | `#8FB7A0` |
| `primaryHover` | `#142B36` | `#A3C7B3` |
| `onPrimary` | `#FFFFFF` | `#151E1B` |
| `accent` | `#C96E43` | `#D99A76` |
| `onAccent` | `#101B20` | `#151E1B` |
| `clayText` | `#943F20` | `#D99A76` |
| `text` | `#172C36` | `#F1ECE3` |
| `textMuted` | `#536976` | `#A3B0A8` |
| `textMutedStrong` | `#455E6B` | `#A3B0A8` |
| `border` | `#D1D9DD` | `#36463E` |
| `borderStrong` | `#718692` | `#6F8278` |
| `disabled` | `#718692` | `#6F8278` |
| `focusRing` | `#105E86` | `#8FB7A0` |
| `scrim (photo text)` | `rgba(21,30,27,0.55)` | `rgba(21,30,27,0.65)` |

### 1.2 Historical audit of the supplied palette (computed in Phase 1)

| Finding | Measured | Token response |
|---|---|---|
| Muted `#68746D` on Ivory `#F7F4ED` | 4.44:1 — just below 4.5 | Use **`text-muted-strong` `#55615A`** for body-size muted text on Ivory and Sand; `text-muted` only on Card |
| Clay `#C77B58` as text on Ivory/Card | ≈ 3:1 | Clay is **never used for small text**; use `clay-text` `#A3532F` (≥ 4.5 on Ivory and Card). Clay stays for fills, icons and large graphics |
| Ink on Clay button | 4.36:1 | Accent button label uses `on-accent` `#1A211F` (5.0:1) |
| Light border `#DDD6C9` on Ivory | ≈ 1.3:1 | Decorative dividers only; **controls use `border-strong`** (≥ 3:1, WCAG 1.4.11) |
| Dark palette | all text pairs ≥ 4.5:1 | No change; add dark `border-strong` |

### 1.3 Semantic colours (accessible; text on tint ≥ 4.5:1)

| Semantic | Light text/icon | Light tint | Dark text/icon | Dark tint |
|---|---|---|---|---|
| success | `#2E6B47` | `#E2EEE4` | `#7CC49A` | `#1F3A2C` |
| warning | `#8A5A00` | `#F5E8CC` | `#E2B25A` | `#40331A` |
| danger | `#B03A2E` | `#F6DDD7` | `#F08C7C` | `#44241F` |
| info | `#2B6485` | `#DCE9F1` | `#7DB4D8` | `#1E3544` |

Semantics always pair colour with an icon and words (never colour alone).

### 1.4 Proposed component states

| State | Rule |
|---|---|
| Hover (web) | Fill shifts to `primary-hover`; surfaces get a 4% ink overlay; links underline |
| Pressed | Scale 0.98 + overlay 8%; mobile haptic (light) on primary actions |
| Focus-visible | 2 px outline `focus-ring`, 2 px offset, never removed; ≥ 3:1 against adjacent colours |
| Disabled | `disabled` colour, no shadow; the reason is available (tooltip/helper), not just greying |
| Selected | 2 px `primary` indicator + filled check/underline (not only tint) |
| Error | `danger` border + icon + message linked via `aria-describedby` |
| Loading | Skeleton shimmer (static under reduced motion) or inline spinner for actions |
| Pending sync | Small clay "pending" dot and `Syncing…` label on the row |

### 1.5 Domain colours

**Member colours** (avatar fill, presence ring, expense chips; text is `text` colour on the fill, ≥ 5.8:1 in both modes; always accompanied by initials):

| Token | Light fill | Dark fill |
|---|---|---|
| member-1 | `#C9DDD0` | `#35574A` |
| member-2 | `#F0D3C2` | `#6A4A38` |
| member-3 | `#D5D9EC` | `#3D4766` |
| member-4 | `#EBDDA8` | `#66592A` |
| member-5 | `#E5C9D6` | `#66405A` |
| member-6 | `#BFD9DD` | `#2F5A62` |
| member-7 | `#D9D2BF` | `#55503A` |
| member-8 | `#CFE0B8` | `#4A6130` |

**Itinerary category colours** (3 px left rail and icon; ≥ 4:1 against Card in light and ≥ 5.9:1 against Surface in dark; the type is also named by icon and label):

| Type | Light | Dark |
|---|---|---|
| activity | `#B3623F` | `#D99A76` |
| meal | `#8F6B12` | `#D9B45A` |
| transport | `#3F7494` | `#7DB4D8` |
| lodging | `#254B40` | `#8FB7A0` |
| note | `#6E5F8F` | `#B7A6DB` |
| other | `#6F7A73` | `#A3B0A8` |

**Budget state:** ok = `success`, warning = `warning`, over = `danger`, each with icon + text.

### 1.6 Phase 1 contrast archive · old palette only

| Mode | Pair | Colours | Ratio | Required |
|---|---|---|---|---|
| light | ink on bg | `#242C29` on `#F7F4ED` | 13.03:1 | ≥ 4.5 |
| light | ink on card | `#242C29` on `#FFFCF6` | 13.98:1 | ≥ 4.5 |
| light | ink on sand | `#242C29` on `#E8DFD0` | 10.83:1 | ≥ 4.5 |
| light | muted-strong on bg | `#55615A` on `#F7F4ED` | 5.89:1 | ≥ 4.5 |
| light | muted-strong on card | `#55615A` on `#FFFCF6` | 6.32:1 | ≥ 4.5 |
| light | muted-strong on sand | `#55615A` on `#E8DFD0` | 4.90:1 | ≥ 4.5 |
| light | muted on card | `#68746D` on `#FFFCF6` | 4.76:1 | ≥ 4.5 |
| light | primary on bg | `#254B40` on `#F7F4ED` | 8.85:1 | ≥ 4.5 |
| light | clay-text on bg | `#A3532F` on `#F7F4ED` | 4.98:1 | ≥ 4.5 |
| light | primary on card | `#254B40` on `#FFFCF6` | 9.50:1 | ≥ 4.5 |
| light | clay-text on card | `#A3532F` on `#FFFCF6` | 5.35:1 | ≥ 4.5 |
| light | ivory on primary (button) | `#F7F4ED` on `#254B40` | 8.85:1 | ≥ 4.5 |
| light | ivory on primary-hover | `#F7F4ED` on `#1C3A31` | 11.25:1 | ≥ 4.5 |
| light | ink-on-clay on clay (accent button) | `#1A211F` on `#C77B58` | 5.00:1 | ≥ 4.5 |
| light | clay (icon/graphic) on card | `#C77B58` on `#FFFCF6` | 3.20:1 | ≥ 3.0 |
| light | border-strong on card (input boundary) | `#7F8982` on `#FFFCF6` | 3.53:1 | ≥ 3.0 |
| light | border-strong on bg | `#7F8982` on `#F7F4ED` | 3.29:1 | ≥ 3.0 |
| light | focus ring (primary) on bg | `#254B40` on `#F7F4ED` | 8.85:1 | ≥ 3.0 |
| light | success on bg | `#2E6B47` on `#F7F4ED` | 5.78:1 | ≥ 4.5 |
| light | success on card | `#2E6B47` on `#FFFCF6` | 6.20:1 | ≥ 4.5 |
| light | success on tint | `#2E6B47` on `#E2EEE4` | 5.31:1 | ≥ 4.5 |
| light | warning on bg | `#8A5A00` on `#F7F4ED` | 5.40:1 | ≥ 4.5 |
| light | warning on card | `#8A5A00` on `#FFFCF6` | 5.79:1 | ≥ 4.5 |
| light | warning on tint | `#8A5A00` on `#F5E8CC` | 4.88:1 | ≥ 4.5 |
| light | danger on bg | `#B03A2E` on `#F7F4ED` | 5.48:1 | ≥ 4.5 |
| light | danger on card | `#B03A2E` on `#FFFCF6` | 5.87:1 | ≥ 4.5 |
| light | danger on tint | `#B03A2E` on `#F6DDD7` | 4.65:1 | ≥ 4.5 |
| light | info on bg | `#2B6485` on `#F7F4ED` | 5.86:1 | ≥ 4.5 |
| light | info on card | `#2B6485` on `#FFFCF6` | 6.28:1 | ≥ 4.5 |
| light | info on tint | `#2B6485` on `#DCE9F1` | 5.20:1 | ≥ 4.5 |
| dark | text on bg | `#F1ECE3` on `#151E1B` | 14.47:1 | ≥ 4.5 |
| dark | muted on bg | `#A3B0A8` on `#151E1B` | 7.57:1 | ≥ 4.5 |
| dark | text on surface | `#F1ECE3` on `#222E29` | 11.97:1 | ≥ 4.5 |
| dark | muted on surface | `#A3B0A8` on `#222E29` | 6.26:1 | ≥ 4.5 |
| dark | text on surface2 | `#F1ECE3` on `#2C3933` | 10.26:1 | ≥ 4.5 |
| dark | muted on surface2 | `#A3B0A8` on `#2C3933` | 5.36:1 | ≥ 4.5 |
| dark | primary on bg | `#8FB7A0` on `#151E1B` | 7.66:1 | ≥ 4.5 |
| dark | clay on bg | `#D99A76` on `#151E1B` | 7.16:1 | ≥ 4.5 |
| dark | primary on surface | `#8FB7A0` on `#222E29` | 6.34:1 | ≥ 4.5 |
| dark | clay on surface | `#D99A76` on `#222E29` | 5.93:1 | ≥ 4.5 |
| dark | on-primary on primary (button) | `#151E1B` on `#8FB7A0` | 7.66:1 | ≥ 4.5 |
| dark | on-clay on clay (accent button) | `#151E1B` on `#D99A76` | 7.16:1 | ≥ 4.5 |
| dark | border-strong on bg (input boundary) | `#6F8278` on `#151E1B` | 4.17:1 | ≥ 3.0 |
| dark | border-strong on surface | `#6F8278` on `#222E29` | 3.45:1 | ≥ 3.0 |
| dark | focus ring (primary) on bg | `#8FB7A0` on `#151E1B` | 7.66:1 | ≥ 3.0 |
| dark | success on bg | `#7CC49A` on `#151E1B` | 8.29:1 | ≥ 4.5 |
| dark | success on surface | `#7CC49A` on `#222E29` | 6.85:1 | ≥ 4.5 |
| dark | success on tint | `#7CC49A` on `#1F3A2C` | 6.01:1 | ≥ 4.5 |
| dark | warning on bg | `#E2B25A` on `#151E1B` | 8.72:1 | ≥ 4.5 |
| dark | warning on surface | `#E2B25A` on `#222E29` | 7.21:1 | ≥ 4.5 |
| dark | warning on tint | `#E2B25A` on `#40331A` | 6.30:1 | ≥ 4.5 |
| dark | danger on bg | `#F08C7C` on `#151E1B` | 7.09:1 | ≥ 4.5 |
| dark | danger on surface | `#F08C7C` on `#222E29` | 5.87:1 | ≥ 4.5 |
| dark | danger on tint | `#F08C7C` on `#44241F` | 5.76:1 | ≥ 4.5 |
| dark | info on bg | `#7DB4D8` on `#151E1B` | 7.61:1 | ≥ 4.5 |
| dark | info on surface | `#7DB4D8` on `#222E29` | 6.30:1 | ≥ 4.5 |
| dark | info on tint | `#7DB4D8` on `#1E3544` | 5.70:1 | ≥ 4.5 |


## 2. Typography · historical Phase 1 scale

Families (open-licensed): **Fraunces** (editorial headings, destination names, day titles), **Manrope** (UI and body), **IBM Plex Mono** (coordinates, dates/times, distances, currency codes, confirmation codes).

| Role | Family / weight | Web size / line | Mobile size / line | Notes |
|---|---|---|---|---|
| Display | Fraunces 600, opsz 144, SOFT 50 | 56/60 (landing 72/76) | 40/44 | Landing and trip covers; tight tracking −1% |
| H1 | Fraunces 600 | 36/42 | 30/36 | Page/trip title |
| H2 | Fraunces 500 | 28/34 | 24/30 | Day titles, sections |
| H3 | Manrope 700 | 20/28 | 18/26 | Card titles |
| Body | Manrope 400 | 16/26 | 16/24 | Default |
| Body-small | Manrope 500 | 14/22 | 14/20 | Secondary text (≥ muted-strong) |
| Label | Manrope 700, caps +6% tracking | 12/16 | 12/16 | Section eyebrows |
| Mono | IBM Plex Mono 500 | 13/20 | 13/18 | Times, coordinates, money codes, tabular figures |
| Button | Manrope 700 | 15/20 | 16/20 | |

Rules: body never below 14 px/pt; support 200% text scaling (layouts reflow, no truncation of essentials; mobile uses `allowFontScaling` with max 2.0); numerals tabular in money/time columns; Fraunces optical-size axis enabled on web (variable font) and static optical cuts on mobile; line length 60–75 characters for prose; localisation-ready (no text in images).

## 3. Spacing, layout, shape

- **4-pt base scale:** 2, 4, 8, 12, 16, 20, 24, 32, 40, 56, 80. Mobile screen padding 16 (20 on large); web content max-width 1440; reading width 720.
- **Grid:** mobile single column; web 12-col with 24 gutters; workspace uses a fixed sidebar (264 → 72 collapsed) + resizable panes (itinerary 420–560, map flexible).
- **Radius:** 6 (inputs, chips), 10 (buttons, small cards), 16 (cards, sheets), 24 (hero/photo cards), full (avatars, FAB).
- **Elevation (paper, not glass):** 0 flat; 1 hairline border + 1 px lift shadow `0 1px 0 rgba(36,44,41,.06)`; 2 popover `0 8px 24px rgba(21,30,27,.12)`; dark mode uses lighter surfaces instead of shadows. Frosted blur (≤ 12 px) only on floating map controls.
- **Borders:** 1 px `border`; dashed `border` for "ideas"/empty drop zones; route dashes `6 4`.
- **Touch targets:** ≥ 44 pt iOS / 48 dp Android; web pointer ≥ 32 px with 44 px hit area on touch.
- **Safe areas:** respect insets; bottom bar height 56 + inset.

## 4. Phase 1 texture and cartographic proposals

| Asset | Spec |
|---|---|
| Paper grain | Tileable 256 px monochrome noise PNG/SVG at 3–4% opacity (light) / 2–3% (dark), `mix-blend-mode: multiply` (light) / `screen` (dark); disabled in data-saver and on low-end devices |
| Contour lines | Procedurally generated at build time (marching squares over seeded simplex noise, `d3-contour`) into SVG sets `topo-01…06` in light/dark strokes (`border` at 60% opacity; accent variant at 25% clay); used on heroes, empty states, section dividers; per-trip generated cover seeded from the trip id + destination coordinates |
| Route line | 2.5 px dashed ink path (`primary`), animated "draw" 700 ms once on first view; solid for completed legs |
| Markers | Numbered "benchmark" discs (24 px), ring in category colour, selected state fills with `primary` and grows 1.15×; clusters show counts |
| Ornament | Compass rose and scale bar on map corners; coordinates in Plex Mono beneath destination names |

## 5. Iconography

Outline set, 24 px grid, 1.5 px stroke, round caps; sizes 16/20/24/32. Proposed: Lucide (open source — verify licence and bundle size at integration). Icons are never the sole label for primary navigation.

## 6. Motion

| Token | Value | Use |
|---|---|---|
| `duration-instant` | 80 ms | Press feedback |
| `duration-fast` | 160 ms | Hover, toggles, chips |
| `duration-base` | 260 ms | Sheets, drawers, list changes |
| `duration-slow` | 420 ms | Page transitions, map camera moves (700 ms for route draw) |
| `ease-standard` | `cubic-bezier(0.2,0,0,1)` | Most transitions |
| `ease-exit` | `cubic-bezier(0.3,0,0.8,0.15)` | Exits |
| `spring-settle` | stiffness 260, damping 24 | Drag-drop settle (reanimated / CSS `linear()` approximation on web) |

Meaningful micro-interactions: marker pulse when an item is selected; checkbox "ink stroke"; contour reveal on empty states; balance bar fill; sync dot morph (pending → check). **Reduced motion:** transitions become 0–120 ms fades, no parallax/auto-play, route lines appear static, skeleton shimmer becomes a static tint.

## 7. Component library (behaviour spec)

| Component | Variants / behaviour | Notes |
|---|---|---|
| **Button** | Primary (forest fill), Accent (clay fill, `on-accent` text), Secondary (outline `border-strong`), Ghost, Destructive (danger text on tint; filled only in confirmation) · sizes S/M/L · loading shows spinner and keeps width | One primary per view; icon-only buttons require accessible names |
| **Text field / Money field** | Label above; helper/error text; Money field has currency selector (code in Plex Mono) and exponent-aware keypad; paste sanitises | Never uses floats; announces parsed value |
| **Select / Combobox / Member picker** | Searchable, keyboard navigable; member picker shows avatar + role | Multi-select with chips |
| **Chip / Tag** | Filter (toggle), Input (removable), Status | Min 32 px tall, 44 px hit area |
| **Day chip rail** | `01 02 …` mono numerals with weekday; today marker; overflow scroll with snapping; shows item-count dot | Mobile sticky below header; web as left date rail (see NavWhale-style rail in Design_References) |
| **Itinerary item** | Rail (category colour) + time (mono) + title (Manrope 700) + place line + travel chip; states: default, selected, dragging (lifted, 2° tilt, shadow 2), pending-sync, conflicted, overlap warning | Reorder handle ≥ 44 px; keyboard: `Space` pick up, arrows move, `Space` drop, `Esc` cancel |
| **Travel-time chip** | Walking/driving icon + `12 min · 0.9 km` mono; dashed connector | "cached" or "estimate" suffix when applicable |
| **Map surface** | MapLibre with Voyage style (muted land `#EFE9DC`, water `#C8DCD8`, parks sage, roads ink 30%; dark variant), numbered markers, route layer, user-location dot, attribution always visible, controls: zoom, recenter, layers, offline-region status | Never the only way to access content (list alternative) |
| **Bottom sheet (mobile)** | Detents 25/60/92%; drag handle 44 px; scroll chaining; backdrop at 60% | Today's stops, place detail, add item |
| **Side drawer / detail pane (web)** | 420 px, pushes map, `Esc` closes, focus trapped when modal | |
| **Tab bar (mobile)** | Trips · Explore · Saved · You (+ contextual trip tabs: Plan, Map, Money, Docs) | Active: filled icon + label + underline |
| **Sidebar (web)** | Trips, current trip sections, Assistant, Settings; collapsible; presence avatars | Persistent navigation |
| **Command palette (web)** | `⌘/Ctrl-K`: jump to day/item/place, quick add | AI actions appear only if enabled |
| **Card / Sheet** | Paper "sheet" (Card colour + hairline); photo card with scrim | Avoid nesting cards; use rules and whitespace |
| **List row** | 56–72 px, leading visual, title, meta (mono), trailing action; swipe actions on mobile with visible alternative | |
| **Expense row** | Title, category icon, payer avatar, amount in original + base currency (mono), split summary chip, pending/conflict markers | |
| **Balance bar** | Centre-zero diverging bar per member (success right / danger left) with numeric labels | Text equivalent for screen readers |
| **Budget progress** | Linear bar with limit tick; state colours + icon; shows spent/planned | |
| **Avatar / presence stack** | Initials on member colour; ring when active; "+3" overflow with popover list | |
| **Toast / Snackbar** | Bottom (mobile) / bottom-left (web); Undo action 10 s; `role=status` | Errors use banner/dialog not toast |
| **Banner** | Offline (neutral), Sync error (warning), Conflict (info with action), Trip archived (neutral), AI unavailable (neutral) | Calm wording; dismissible when informational |
| **Dialog** | Modal with focus trap; destructive confirmations name the object | |
| **Empty state** | Contour illustration + one sentence + one action | |
| **Skeleton** | Shapes mimic final layout; no layout shift | |
| **Conflict diff card** | Two columns "Yours" / "Theirs", changed fields highlighted with marks and text labels; actions Keep mine / Keep theirs / Merge | Text diff for notes |
| **Proposal diff card (AI)** | Per-operation row: + added / ~ changed / − removed with before→after, rationale, grounding chips, checkbox; sticky Approve selected / Reject | Destructive rows flagged |
| **Document tile** | Type icon, name, size, offline-pin toggle, lock icon for sensitive | Biometric gate optional |
| **Sync indicator** | Dot + label in header: Synced ✓ · Syncing… · N pending · Offline · Sync problem | Tapping opens sync details sheet |

## 8. State pattern matrix (applies to every data view)

| State | Pattern |
|---|---|
| Loading | Skeleton of final layout; if cached data exists show it immediately with a subtle "Updating…" |
| Empty | Contour art + explanation + primary action (and "Learn how" link if useful) |
| Error | Inline panel: what failed, retry button, support id (`requestId`), no raw messages |
| Offline | Banner "Offline — changes will sync"; disabled network-only actions explain why; cached badge on map/route data |
| Pending | Per-row clay dot + "Syncing…" |
| Conflict | Row shows info badge "Needs your decision"; opens diff card |
| Partial failure | Dead-letter list in Sync details with reason and Retry/Discard |
| Permission denied | Read-only affordances: controls hidden for Viewers, with "Ask the owner to make you an editor" |

## 9. Original proposed platform mapping

- **Web:** Tailwind v4 theme generated from tokens (`@theme`), shadcn/ui components restyled via CSS variables, `next/font` for the three families, `prefers-color-scheme` + manual override stored in a cookie; dark tokens under `:root[data-theme=dark]`.
- **Mobile:** tokens exported as a TypeScript object consumed by a small styling layer (StyleSheet factories); fonts via `@expo-google-fonts/*`; haptics via `expo-haptics`; theme follows system with override.
- **Parity tests:** unit test imports tokens, recomputes the contrast table and fails if any required pair drops below its threshold.

## 10. Content design

Sentence case; verbs for actions; no exclamation marks except celebratory moments; dates `Mon 13 Apr` (Plex Mono for numerals in dense lists); times 24 h or 12 h by locale; distances by unit preference; currency via `Intl` with code shown when it differs from base.
