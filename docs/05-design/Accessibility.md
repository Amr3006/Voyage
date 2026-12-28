# Accessibility

## S8.5 · Alpine White

Review TC-A11Y-001.3 in the web account and reflow suites and mobile contrast suite. A long name must stay inside the profile button. Keep the selected filter readable on hover. Clearing an empty search returns focus to Search trips. Test skip navigation, selected filters, non-map alternatives, focus after dialog close, reduced motion, role changes and sync announcements. Check contrast using current tokens. Historical palette measurements below do not certify the current UI. VoiceOver, TalkBack and physical-device acceptance remain separate.

The following Phase 1 specifications retain feature requirements. Current visual guidance is in [Design System](Design_System.md).

> Target: **WCAG 2.2 Level AA** on web and mobile (NFR-A11Y-001..003, FR-A11Y-001) plus platform guidelines (Apple HIG accessibility, Material accessibility). Accessibility is a definition-of-done item, not a phase. See QA_Audit_Log for checks performed and outstanding manual acceptance.

## 1. Principles

1. Every function works without a mouse, without sight, without precise gestures, with large text and with reduced motion.
2. No information is conveyed by colour, position or animation alone.
3. Complex interactions (drag-and-drop, maps, charts, diffs) always have an equivalent accessible path.
4. State changes (sync, conflicts, errors) are announced, not just displayed.

## 2. Requirements by topic

| Topic | Requirement | Where verified |
|---|---|---|
| Colour contrast | Text ≥ 4.5:1 (≥ 3:1 for large text); UI boundaries, icons and focus indicators ≥ 3:1; all token pairs computed in CI from `@voyage/design-tokens` (57 pairs verified in Phase 1) | Unit test on tokens; axe |
| Colour independence | Status chips, budget states, balances, conflict badges always include icon + text | Design review checklist |
| Typography | Body ≥ 16 (14 secondary); line-height ≥ 1.5 for prose; text resizes to 200% (web zoom 400% reflow at 320 CSS px); mobile honours Dynamic Type/font scale up to 2.0 without clipped controls | Manual + visual regression |
| Touch/pointer targets | ≥ 44×44 pt iOS, ≥ 48×48 dp Android; web ≥ 24×24 CSS px minimum (WCAG 2.5.8) with 44 px hit areas on touch | Design lint, manual |
| Focus | Visible 2 px ring, never removed; logical order; focus returns to the trigger after dialogs/sheets; focus is moved into new panes deliberately | Playwright focus tests |
| Keyboard (web) | Everything operable by keyboard; documented shortcuts are single-modifier or sequence-based and can be disabled (WCAG 2.1.4); skip links; command palette is not the only path | Playwright, manual |
| Drag and drop | Alternative to dragging: item menu "Move to day/position", and keyboard reordering (`Space` pick up, arrows, `Space` drop, `Esc` cancel) with live-region announcements ("Item 3 moved to position 1 on Wednesday 15 April"); single-pointer alternative satisfies WCAG 2.5.7 | E2E + screen reader script |
| Maps | The map is an enhancement: every marker has a list equivalent in order; map controls have names; keyboard pan/zoom documented; marker selection announces name and position; map not a keyboard trap | Manual + axe |
| Charts and bars | Balance/budget visuals have adjacent text/table equivalents and `aria-label`s with values | Manual |
| Forms | Visible labels, programmatic association, helper/error text via `aria-describedby`, error summary focus, `autocomplete` tokens, no placeholder-only labels, money fields announce parsed value and currency | axe, manual |
| Dialogs, sheets, drawers | `role=dialog`/modal semantics, focus trap, `Esc`/back closes, scroll lock; mobile sheets expose detents via accessibility actions | Manual |
| Live regions | Polite announcements for sync status changes, toasts, new notifications, presence joins (throttled); assertive only for errors blocking the current task | Screen reader script |
| Motion | `prefers-reduced-motion` / OS reduce-motion disables parallax, route-draw, shimmer and large transforms; no flashing > 3/s; autoplay never starts for > 5 s without a control | Visual tests |
| Time | No time limits on core tasks; Undo snackbar persists ≥ 10 s and is also reachable from history | Manual |
| Language and i18n | `lang` set; Intl-formatted dates/numbers; RTL-safe logical properties; text expands 40% without clipping (pseudo-locale test) | Pseudo-locale tests |
| Images | Meaningful photos have alt text from destination/place names; decorative contour art `aria-hidden`; user-uploaded covers prompt for alt text | Manual |
| Documents | Viewer exposes text where PDF has it; image documents can be described by the uploader (optional) | Manual |
| AI | Streaming text exposes a polite live region at sentence boundaries (not per token); proposal diffs are real tables/lists with checkbox semantics | Manual |
| Authentication | No cognitive tests; paste allowed in password fields; biometric prompts have a passcode fallback | Manual |

## 3. Component-level patterns

| Component | Pattern |
|---|---|
| Day chip rail | `tablist` on web / `accessibilityRole="tab"` on mobile with `aria-selected`; label "Day 3, Wednesday 15 April, 5 stops" |
| Itinerary item | List item with heading (title), time as `<time>`, category name in text, travel chip described ("12 minutes walking, 0.9 km to next stop"), pending/conflict states in the accessible name |
| Bottom sheet | Accessibility actions: expand, collapse, dismiss |
| Money field | `inputmode=decimal`, currency announced, error "Remaining 2.50 USD unallocated" |
| Presence stack | Visually avatars; accessible list "Sara and 2 others are viewing" (throttled) |
| Sync indicator | `role=status` with text equivalent; details sheet reachable by keyboard |
| Conflict diff | Side-by-side table with row headers "Mine/Theirs", changed fields flagged with text "Changed" |

## 4. Testing plan

| Layer | Method | Cadence |
|---|---|---|
| Static | ESLint `jsx-a11y` (web), `eslint-plugin-react-native-a11y` (mobile), token contrast unit test | Every PR |
| Automated web | `@axe-core/playwright` on every page spec and state (loading, empty, error, offline, conflict) | Every PR (core flows), nightly (all pages) |
| Automated mobile | Maestro flows asserting accessibility labels; React Native Testing Library role/label queries | Every PR |
| Manual | VoiceOver (iOS), TalkBack (Android), NVDA + Firefox/Chrome, VoiceOver + Safari; keyboard-only; 200% text; reduced motion; high-contrast/forced-colors mode | Each release candidate; scripts in `TC-XC-016` |
| Review | Design-review checklist per screen spec; a11y section in PR template | Every UI PR |

Release gate: zero serious/critical axe violations; all manual scripts pass; any exception recorded in the QA audit log with owner and date.

## 5. Known risks

Drag-and-drop on touch with screen readers is platform-quirky → rely on menu alternative as primary assistive path; map libraries' keyboard support varies → list-first design; the Fraunces display face is decorative at large sizes only (never for dense or small text).
