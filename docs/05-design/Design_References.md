# Design References

## S8.5 · Alpine White

Reviewed DESIGN_DIRECTION.txt and all 37 images in the local Alpine White and Mountain Expedition Editorial gallery. The wide snowfield layout informed the web cover. The cool gray mobile sequence informed the native photo crop and information hierarchy. The journal grid informed spacing and captions. No gallery pixels ship in the app.

The two decorative landscape illustrations in apps/mobile/assets, summit.jpg and ridge.jpg, were generated from original text prompts with OpenAI image generation for this project, then compressed locally as JPEGs. They evoke the Pennine Alps and Dolomites. They are illustrative and carry no claim of geographic accuracy. Web imports these files statically. Expo includes them in the app bundle. No external gallery or image CDN is required.

The following Phase 1 specifications retain feature requirements. Current visual guidance is in [Design System](Design_System.md).

> The 27 supplied images (12 mobile, 15 web) are packaged **unchanged** (byte-identical to the upload, verified by SHA-256 in Phase 1) in the repository root folder `design reference/` — see [mobile](<../../design reference/mobile/>) and [web](<../../design reference/web/>). They are **inspiration, not templates**: this document records what each teaches, what Voyage adopts in its own form, and what it deliberately avoids. No reference layout, illustration, logo or copy is reproduced.

## 1. Synthesis — what the set tells us

| Pattern across references | Voyage adoption |
|---|---|
| Itineraries as vertical timelines with time stamps, dots and connecting lines (mobile 2, 3, 8, 9; web 15) | Day timeline with mono times, category rail and dashed connector; travel chips between stops |
| Day selector chips/rails (mobile 3, 8, 12; web 15) | Mono-numeral day chip rail (mobile top, web left date rail with item counts and daily spend) |
| Map + list coupling with numbered stops and a bottom sheet (mobile 1, 2) and floating place cards on a map (web 4, 9) | Linked map/itinerary selection; mobile "Today's stops" sheet; web split view with popover cards |
| Editorial serif display + clean sans (mobile 8, 10; web 8, 15) | Fraunces + Manrope + Plex Mono (the Voyage trio) |
| Cream / forest / clay palettes (mobile 2, 8; web 15) | The specified Voyage palette, with corrected accessible tokens |
| Photography-led trip cards (mobile 2, 6, 10, 11; web 8, 10, 11, 12) | Photo cover cards with scrim; generated topographic cover as fallback |
| Hand-drawn / contour-like illustration (web 6, 7, 11, 12) | Procedural contour lines and route dashes as the *only* illustration language |
| Spend panels: category bars, budget vs total (web 1, 2, 15) | Budget progress and diverging balance bars with text equivalents |
| Dark mode with a warm accent (mobile 9, 11; web 2) | Voyage dark palette (forest-ink + sage + clay) |
| Packing/to-do with progress (mobile 9; web 2) | Checklist progress ring/bar, assignee chips |
| Boarding-pass / ticket cards (mobile 11, 12; web 3) | Booking card with mono confirmation codes, offline-available |
| Presence avatars, plan A/B, AI prompt box (web 2) | Presence stack (R4+), AI side panel (R3) with suggestion chips and proposal diffs |
| Heavy glass/blur, neon gradients, stock 3D (web 3, 10, 13; mobile 4, 5) | **Avoided** (see anti-patterns) |

## 2. Mobile references

Paths are relative to this file. Image numbers follow alphabetical file order.

| # | File | What it shows | Take | Avoid / change |
|---|---|---|---|---|
| M1 | [15949702352645556b7c02e78cd8e6d6.png](<../../design reference/mobile/15949702352645556b7c02e78cd8e6d6.png>) | Two phones: a trips list with photo thumbnails and a central "+" tab action; a trip detail with a compact map header over a dated timeline | Map-over-timeline detail structure; clear primary "add" affordance | Tiny type and small thumbnails; central FAB overlapping tabs — Voyage uses a contextual add button above the tab bar |
| M2 | [185e5a1b110d27bb6e9ab6b2c50fe3f7.png](<../../design reference/mobile/185e5a1b110d27bb6e9ab6b2c50fe3f7.png>) | Cream-and-forest phones: map with numbered stops and dashed route plus "Today's Stops" sheet; trip cards with large photo and progress dots; day view with times and small thumbnails | **Closest tonal match**: cream paper, forest accent, numbered markers, dashed route, bottom sheet, timeline with times | Pure imitation of its card styling; Voyage adds contour texture, Fraunces titles, mono times and offline/sync states |
| M3 | [5d99004d6d607a61441870528584cbcc.png](<../../design reference/mobile/5d99004d6d607a61441870528584cbcc.png>) | Presentation board (teal/sand/coral): Discover, trip detail, day itinerary with coloured dots; "offline note saved for this day" | Colour-coded timeline dots (→ category rail), explicit offline note per day, large tap targets | Flat teal palette and generic category pills |
| M4 | [IMG_3099.JPG](<../../design reference/mobile/IMG_3099.JPG>) | Wellness app: illustrated day/night scenes, greeting header, glass cards | The idea that a greeting + "what's next" card can set mood; day/night theming | Illustrated landscapes, glass cards, neon accents; unrelated domain |
| M5 | [IMG_3100.JPG](<../../design reference/mobile/IMG_3100.JPG>) | Same app, alternate colourway; icon tab bar with active dot | Simple 4-icon tab bar with an active indicator | Stylised illustration; low text contrast on gradients |
| M6 | [IMG_3101.JPG](<../../design reference/mobile/IMG_3101.JPG>) | Large board of photo-heavy destination, booking and payment screens on teal | Full-bleed destination detail with a floating action card; step-wise booking-style forms → our add-booking flow | Commerce/booking funnel (Voyage doesn't sell trips); dense unlabeled icons |
| M7 | [IMG_3102.JPG](<../../design reference/mobile/IMG_3102.JPG>) | The same screens in a dark-teal variant | Evidence that photo-led layouts survive dark mode with scrims | Low-contrast secondary text; use Voyage dark tokens |
| M8 | [PNG image.png](<../../design reference/mobile/PNG image.png>) | A "voyage." wordmark concept in cream and dark: serif wordmark, destination hero with mountain shapes, day chips 01–05, simplified route map, timeline with dotted line, tabs Trips/Explore/Saved/You | **Strongest conceptual alignment** with the brief: serif identity, mono-style day chips, route + timeline, sage/clay palette | It is a rough concept: add real hierarchy, accessible contrast (its muted greys), photography/cartographic texture and complete states; do not reuse the wordmark artwork — Voyage's logo is designed separately |
| M9 | [ad9f94f4b2e0277f67706ea91427cd39.png](<../../design reference/mobile/ad9f94f4b2e0277f67706ea91427cd39.png>) | Dark UI with orange accent: trips, itinerary with flight card, explore carousel, packing list with progress ring | Packing progress, flight card anatomy, status chips (Confirmed), tab structure Trips/Itinerary/Explore/Pack | Orange-on-black intensity; very small type; dense chip clusters |
| M10 | [cde9f1828196aa77b3e43047e0e12398.png](<../../design reference/mobile/cde9f1828196aa77b3e43047e0e12398.png>) | Beige background; bold hand-lettered headline over a film-strip photo collage; "Exploring Ireland" editorial card | Editorial voice: oversized expressive type for onboarding, photo strips as "journal contact sheets" | Novelty lettering (not in our type system) — use Fraunces display; film-strip motif only on onboarding |
| M11 | [original-99b3b6c51cb00a9671d171a7672e8cf0.png](<../../design reference/mobile/original-99b3b6c51cb00a9671d171a7672e8cf0.png>) | Dark green gradient: planner with a boarding-pass style card, weather/docs/passport tiles, activities list; second phone with editorial photo story | Ticket-style itinerary header (dates, route, times), quick tiles (Docs, Passport → document wallet), editorial caption styling | Heavy gradient glow; "Passport" shortcut must respect sensitive-document rules (biometric gate) |
| M12 | [original-f844eb3f98822074ac11c945c9b8aaa7.png](<../../design reference/mobile/original-f844eb3f98822074ac11c945c9b8aaa7.png>) | Light mint "Dubai Trip": big date chips with an active green circle, time-slot pills, "Boarding on plane" flight card | Large legible date chips, time-pill pattern, friendly flight card | Neutral fintech feel; pastel mint; floating "Need a help?" bubble |

## 3. Web references

| # | File | What it shows | Take | Avoid / change |
|---|---|---|---|---|
| W1 | [-PeXxlNb…KkTg90…dy.jpeg](<../../design reference/web/-PeXxlNbnNkq93Gy247c6bT7aePAnSP1Pg58lsgtmWwee8xyBfp3IcfqU4RoILshc0WuurkTg90-1qaMggEyM0qiG1Jguwop1bmcP1TfmqMWmT5JH4HuLkzEyhE5_fnQyDBDHK8_z1iauiGFRPhQBYLiD8q7Vxu_s02qU0y2zyOxkWexF9xgHyE4UmimhGdy.jpeg>) | "Travo" dashboard: satellite map with route, budget chart, destination picker, upcoming list | Multi-panel workspace with a dominant map; budget panel beside map | Lime gradient, satellite imagery default, tile soup of equal-weight cards |
| W2 | [0b9f85b7b940bdbd3ea2661952772384.png](<../../design reference/web/0b9f85b7b940bdbd3ea2661952772384.png>) | Dark "Edge" canvas: bento tiles — trip hero, budget breakdown bars, weather, packing list, presence avatars, Plan A/B tabs, AI prompt box with suggested actions | AI panel pattern (prompt + suggestion chips), presence avatars, budget bars, packing essentials | Free-form canvas and black background; Voyage uses structured panes; AI actions become reviewable proposals |
| W3 | [2301497a9045d705bf3b5f55a2df5ba2.png](<../../design reference/web/2301497a9045d705bf3b5f55a2df5ba2.png>) | Pastel glossy mobile composites: "Plan Trips With AI", destination card, flight ticket over a plane photo | Ticket card hierarchy (times, airports, status) | Glass/gloss, AI branding as headline gimmick, stock aeroplane imagery |
| W4 | [8f32587dc915806a6e4a7a9d59c824f1.png](<../../design reference/web/8f32587dc915806a6e4a7a9d59c824f1.png>) | "OrbitTrip": left navigation, trip title bar with invite/create actions, full-bleed map with floating place cards | **Web workspace skeleton**: persistent sidebar, header actions, map with popover cards | Chat-first navigation; Voyage puts itinerary beside the map, not only on it |
| W5 | [IMG_3096.JPG](<../../design reference/web/IMG_3096.JPG>) | Landing: layered mountain silhouettes, castle, serif headline, warm gradient | Layered-depth hero (parallax of contour layers), serif headline on warm ground | Literal illustration; gradient intensity |
| W6 | [IMG_3097.JPG](<../../design reference/web/IMG_3097.JPG>) | Cream landing with hand-drawn winding paths and trees | Line-work illustration language → contour/route drawing; cream paper | Whimsical foliage; generic "time for you" copy |
| W7 | [IMG_3098.JPG](<../../design reference/web/IMG_3098.JPG>) | Sign-in over an organic leaf illustration with a white blob panel | Auth page can be a calm editorial composition with a cartographic backdrop | Botanical illustration, blob panel |
| W8 | [IMG_3103.JPG](<../../design reference/web/IMG_3103.JPG>) | "Wander" travel-site landing: huge "Explore. Dream. Wander." with a script word, stats strip, destination cards, steps | Typographic hero with one expressive word; proof strip; clear sections | Script font, marketplace/package selling, generic stat icons |
| W9 | [IMG_3104.JPG](<../../design reference/web/IMG_3104.JPG>) | "Quiraing": dark-green side panel with distance/time/group facts over a full-bleed landscape with dotted route and annotated waypoint | **Route-on-photo storytelling** for the landing page and destination detail; facts as mono metadata | Frosted panel over busy photo (contrast); booking CTA |
| W10 | [IMG_3105.JPG](<../../design reference/web/IMG_3105.JPG>) | "Seoul Explorer": glass panel over a night photo; big city name; list of must-see destinations with thumbnails and quick actions | Large destination name typography; list with thumbnail + action pattern for saved places | Glassmorphism throughout; busy photographic background behind text |
| W11 | [IMG_3106.JPG](<../../design reference/web/IMG_3106.JPG>) | "epic" Portugal long page: aerial coast photo with an inked/torn edge flowing into a cream region map | **Photo-to-map transition** with an organic ink edge; region map as section illustration | Thin blue type on photo; extremely long scroll |
| W12 | [IMG_3107.JPG](<../../design reference/web/IMG_3107.JPG>) | "The Islands": same pattern, teal watercolour edge and an islands map | Reinforces W11; watercolour edge → paper/ink edge in Voyage palette | Teal-only palette |
| W13 | [d66a4242c32025659b55244604ede120.png](<../../design reference/web/d66a4242c32025659b55244604ede120.png>) | "Roomly" dashboard: frosted tiles over an ocean photo — calendar timeline, highlighted-countries map, stacked previous-trip cards, profile card | Stacked "past trips" cards, countries-visited map (future stats), calendar strip | Full-page photo with frosted tiles (legibility, performance); pastel pink highlights |
| W14 | [original-b10161a21909eb20bf01fabc2ea4cc04.png](<../../design reference/web/original-b10161a21909eb20bf01fabc2ea4cc04.png>) | "TripKit": calendar, hero trip card, housing and transport tables with status chips, KPI tiles, world map | Bookings table with status chips (Booked/Paid), summary tiles, density suitable for desktop | Corporate SaaS look; floating overlapped panels |
| W15 | [zyQOC27k2_tJDJ0b1ANPlzhWSX8lbWNsr_9rGu2iH-YTQPET1BwghwimeerlW1d__1ediBoB1Ft_MduabnuDqeR0l-2SIAh73m8HUbyfwhHTgMEXmQnPv3Y054TrBdwH0dMoUo-dU1fzGVdrn0mEY1MPs_BV7-_WFeLR_B-sNqBfnMYdn4r944VXz8AgyVBo.jpeg](<../../design reference/web/zyQOC27k2_tJDJ0b1ANPlzhWSX8lbWNsr_9rGu2iH-YTQPET1BwghwimeerlW1d__1ediBoB1Ft_MduabnuDqeR0l-2SIAh73m8HUbyfwhHTgMEXmQnPv3Y054TrBdwH0dMoUo-dU1fzGVdrn0mEY1MPs_BV7-_WFeLR_B-sNqBfnMYdn4r944VXz8AgyVBo.jpeg>) | "NavWhale": cream editorial planner — left date rail with item counts and daily cost, centre day column with serif italic summary and rich entries (lodging, rental car) with costs and notes, right spend panel with category bars and a regional map with chips; monospace labels | **Best model for the web workspace**: date rail, editorial day header, rich entry cards with cost, spend-by-category sidebar, map with region chips, mono metadata | Text-dense entries (add progressive disclosure), small type, thin contrast on tan; keep our collaboration, sync and permission states |

## 4. Elements that should influence Voyage (summary)

**Layout:** web three-pane workspace (date rail | day itinerary | map + spend) from W15/W4; mobile map-over-sheet from M1/M2; ticket-style booking cards from M11/M12/W3; photo-to-map editorial transitions on the landing page from W11/W12/W9.
**Components:** numbered benchmark markers and dashed routes (M2, W9); day chips (M8, M12); status chips (W14, M9); budget bars (W1, W2, W15); packing progress (M9, W2); presence stack and AI prompt panel (W2).
**Interactions:** drag handles on timeline entries, sheet detents, selection linking, route draw-in, offline notes per day (M3), proposal diff review for AI actions (reinterpreting W2's suggestion chips).
**Mood:** cream paper and forest ink with clay (M2, M8, W15), editorial serif display (M8, W8, W15), line-work cartography (W6, W11).

## 5. What is not borrowed

Brand marks, wordmarks, copy, exact layouts, illustrations, photographs and iconography from any reference. Heavy glassmorphism and neon gradients (M4, M5, W3, W10, W13), generic card grids, stock 3D, and commerce funnels are intentionally excluded. Where the references fall short of the contrast and accessibility targets, Voyage's tokens correct them (see [Design_System.md §1.2](Design_System.md)).

## 6. Process notes and limitations

- The images were reviewed visually in Phase 1; descriptions above are interpretations and may contain small misreadings of fine text in low-resolution areas.
- Several references are third-party design shots; they are used solely as private inspiration for this portfolio project. Confirm licensing/credit expectations before showing them publicly (e.g. in a case study).
