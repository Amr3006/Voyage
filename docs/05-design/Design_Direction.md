# Design Direction — Alpine White

## S8.5 · Current direction for Voyage

The travel journal opens with a mountain landscape, a distinct title and the next action. Authentication pages use one landscape beside the form on desktop and a short photo above the form on narrow screens. The signed-in profile uses a panoramic cover, overlapping avatar and the trip workspace navigation. In the trip workspace, give the itinerary, map and balances the available space. Keep role, date, currency and sync information close to the decisions they affect.

Use Manrope for titles and controls, IBM Plex Mono for route metadata and Fraunces for occasional editorial moments. Use the [light tokens](design-tokens.json). Warm rust marks a detail or draws attention to a decision. Use the darker text accent for small labels. The bright accent is decorative. Place white text over a darkened portion of a photograph only after reviewing the crop. Always communicate selection and pending state through accessible controls or words.

Future work inherits [Design System](Design_System.md) and the state requirements in the screen specifications. The S8.5 sections take precedence over older visual advice throughout this directory. Keep feature-specific usability checks with each story.

## Historical Phase 1 rationale · Superseded visual direction

## 1. Concept

**Editorial Cartography** fuses four worlds:

1. **Premium travel journals** — confident serif headlines, generous margins, captions and metadata set like field notes.
2. **Traditional cartography** — topographic contour lines, graticules, compass and scale details, hand-inked route lines, tiny survey marks.
3. **Immersive destination photography** — full-bleed, quietly graded imagery used sparingly where it earns attention.
4. **Modern productivity software** — dense, legible, fast, keyboard- and thumb-friendly interfaces.

Voyage should feel **warm, sophisticated, adventurous, distinctive and functional**: a well-made atlas that happens to run your trip.

## 2. Personality and voice

| Trait | Expression in UI | Expression in copy |
|---|---|---|
| Warm | Ivory paper, clay accents, rounded-but-restrained corners | Friendly, second-person, no jargon ("Day 3 starts at 9:00") |
| Sophisticated | Fraunces display type, quiet motion, fine rules | Precise nouns, no exclamation spam |
| Adventurous | Contour/route motifs, photography, map-first layouts | "Where to next?" invitations, not commands |
| Functional | Clear hierarchy, big targets, predictable patterns | Specific errors with next steps |

## 3. Visual pillars

1. **Paper first.** Backgrounds are warm ivory (light) or deep forest-ink (dark) with a barely-there grain (3–4% opacity). Cards are slightly lighter "sheets" with hairline borders instead of heavy shadows.
2. **Typographic contrast.** Fraunces for destinations, day titles and moments of delight; Manrope for everything functional; IBM Plex Mono for coordinates, dates, times, distances and currency codes — the "survey label" voice.
3. **Cartographic ornament, used with restraint.** Contour lines appear as hero/background texture, empty states and section dividers; route lines are dashed "ink" paths; numbered markers echo survey benchmarks. Ornament never competes with data and is removable (`prefers-reduced-motion`/data-saver set it static or off).
4. **Photography as place, not decoration.** Destination covers use full-bleed images with a forest-ink gradient *only where text sits*; when no photo exists a generated topographic cover is used.
5. **Map and plan are one.** Selecting a stop highlights it everywhere; the map is a first-class surface on both platforms.
6. **Calm density.** Information-rich screens use whitespace, rules and type scale rather than boxes inside boxes — avoiding "every item is a card" repetition.

## 4. Platform personalities

| | **Mobile — personal travel companion** | **Web — collaborative planning workspace** | **Landing — expressive editorial** |
|---|---|---|---|
| Posture | Glanceable, thumb-first, offline-aware | Powerful, multi-pane, keyboard-friendly | Immersive storytelling |
| Layout | Bottom tabs, big day chips, sheets, FAB for quick add | Persistent sidebar, split itinerary + map, detail drawer, command palette | Full-bleed hero, scroll-driven map reveal, magazine sections |
| Key moments | "What's next" card, one-handed reorder, document wallet, offline badge | Simultaneous map/itinerary, presence avatars, expense tables, AI side panel | Contour-line animation, destination vignettes, product proof sections |
| Density | Low–medium | Medium–high | Low |

## 5. Anti-patterns (what Voyage must not become)

- Generic SaaS dashboards: identical white cards in a grid with purple gradients.
- Glassmorphism as a default surface; frosted overlays are limited to the floating map controls and are never used behind body text.
- Excess gradients; the only gradient is the photo-legibility scrim and a subtle paper vignette.
- Decorative-only motion; stock illustration; emoji as iconography.
- Hiding state (offline, pending, conflict) — state is always visible and calm.

## 6. Motion principles

Purposeful, short and physical: 120–200 ms for feedback, 240–360 ms for layout/sheet transitions, 600–900 ms for rare "delight" moments (route drawing, contour reveal). Easing: standard `cubic-bezier(0.2, 0, 0, 1)`; emphasised exits `cubic-bezier(0.3, 0, 0.8, 0.15)`. Reorder drags use spring settle. Everything honours reduced motion (fade/instant replacements). Specified in [Design_System.md](Design_System.md#6-motion).

## 7. Imagery and illustration

Photography: warm-graded, natural light, people small in frame; ≥ 2:1 contrast scrim where text overlays. Illustration: only cartographic line work (contours, compass roses, route dashes, benchmark symbols) in the palette; no characters. Icons: one consistent outline set (stroke 1.5 px, rounded caps) — Lucide is the proposed open-source set (verify licence and Expo/web availability at integration).

## 8. Design principles for decisions

1. Show the next useful thing first. 2. Make state visible, never alarming. 3. One-handed on mobile, keyboard-complete on web. 4. Words and numbers beat ornament. 5. If it needs a tooltip to be understood, redesign it. 6. Offline is normal.
