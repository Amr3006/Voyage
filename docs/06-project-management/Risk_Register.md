# Risk Register

> Scoring: Probability (P) and Impact (I) on 1–5; Score = P × I (≥ 15 high, 8–14 medium, ≤ 7 low). Scores are initial judgement, not data. Review at every sprint planning and release gate.

| ID | Risk | P | I | Score | Mitigation | Trigger / contingency | Owner |
|---|---|:-:|:-:|:-:|---|---|---|
| R-01 | **Scope overload** for a solo developer (3 clients, sync, ledger, AI) | 4 | 5 | 20 | Fixed MVP cut line (end of R2); shared packages; vertical slices; defer AI; scope-change rule | Two consecutive sprints < 60% of commitment → re-estimate remaining slices and delay the next gate | Amr |
| R-02 | **Offline sync complexity/bugs** (convergence, data loss) | 4 | 5 | 20 | Documented protocol, pure shared package, property-based simulator, crash-injection, itinerary-item vertical slice first, feature flag for sync rollout | Simulator failure not fixed in 1 sprint → fall back to online-first mobile with cache (documented degrade) while fixing; or evaluate adopting a sync library (ADR-003 alternative) | Amr |
| R-03 | Free-tier **AI quota/terms** insufficient or unsuitable (privacy, rate limits) | 4 | 3 | 12 | Provider port, fake provider, quotas, kill switch, disclosure, no sensitive data to models | Free tier withdrawn → switch provider/paid budget with explicit cost approval | Amr |
| R-04 | **Expo/RN native module friction** (MapLibre RN requires dev builds; SDK upgrades) | 3 | 3 | 9 | S4 spike; pin SDK 58; compatibility matrix before upgrades | Spike fails → use alternative map component or WebView fallback temporarily | Amr |
| R-05 | **Geo providers**: terms or free-tier limits change; quality gaps in routing | 4 | 3 | 12 | ADR-009 ports, caching, straight-line fallback, S4 spike recording terms reviewed | Vendor denies/changes → swap adapter; self-host PMTiles/Valhalla | Amr |
| R-06 | **Free-tier hosting** cold starts, limits, deprecations (Render/Neon/R2/Vercel) | 4 | 2 | 8 | Offline-first mobile; health ping; documented alternatives; no vendor-specific code | Withdrawal → move to Fly/Koyeb/Railway or a small VPS; re-verify limits at deploy | Amr |
| R-07 | **Toolchain incompatibility** (TypeScript 7, Prisma RC, library peer ranges) | 3 | 3 | 9 | Pin TS 6.0.x, Prisma 7.10.x, exact lockfile; Sprint-0 spike; CI matrix | Upgrade breaks CI → revert pin | Amr |
| R-08 | **Money divergence** across runtimes (BigInt/Hermes, rounding) | 2 | 5 | 10 | Single package, golden vectors, property tests, DB triggers, server authoritative recompute | Conformance failure on a runtime → block release; patch package | Amr |
| R-09 | **Security flaw in custom auth/sessions** | 3 | 5 | 15 | ASVS L2 checklist, abuse-case tests, small surface, dependency vetting, external review before the R2 pilot and R3 public release | Critical finding → disable affected flow, rotate keys, revoke sessions | Amr |
| R-10 | **Authorisation bypass** via a missed channel (sync, socket, AI) | 3 | 5 | 15 | Single policy package, exhaustive matrix test, IDOR tests, deny by default | Any failing matrix test blocks merge | Amr |
| R-11 | **Prompt injection / agency abuse** | 3 | 4 | 12 | Proposal-only writes, validators, injection corpus, no network tools, red-team before R3 | Successful attack → disable write tools via flag | Amr |
| R-12 | **Privacy/regulatory** gaps (GDPR, store privacy labels, provider DPAs) | 3 | 4 | 12 | Data inventory, retention jobs, export/delete, minimal AI context, legal review before launch | Review finding → fix before public release | Amr |
| R-13 | **App Store/Play review** issues (Apple Sign-In rule, account deletion in-app requirement, privacy labels) | 3 | 3 | 9 | In-app deletion (FR-USR-004), Apple sign-in, checklist from current guidelines (verify at submission) | Rejection → remediate, resubmit; ship Android/web first | Amr |
| R-14 | **Paid costs** surprise (Apple $, domain, AI) | 3 | 2 | 6 | Cost register; explicit approval gate for any paid item | — | Amr |
| R-15 | **Accessibility regressions** (drag-and-drop, maps) | 3 | 3 | 9 | Menu/keyboard alternatives, axe in CI, manual SR scripts per release | Failing gate blocks release | Amr |
| R-16 | **Supply-chain compromise** of npm dependencies | 2 | 5 | 10 | Lockfile, pinned versions, 14-day-old release policy, OSV/Dependabot, install-script allow-list, minimal deps | Advisory → patch within 7 days | Amr |
| R-17 | **Time zone/DST bugs** in itineraries and bookings | 3 | 3 | 9 | Instants + IANA zones, local wall-clock for items, dedicated test vectors (DST, date line), library `Temporal`/date-fns-tz decision in S0 | Bug reports → add vector, fix | Amr |
| R-18 | **Local DB performance** with large trips/syncs on low-end devices | 2 | 3 | 6 | Indexes, batched transactions, FlashList, benchmark with 2,000 items | Regression → profile, add indexes/paging | Amr |
| R-19 | **Documentation drift** from code | 4 | 2 | 8 | Docs-first DoD, generated artefacts (OpenAPI, schema), RTM checks in CI, PR checklist | Drift found → fix in the same PR | Amr |
| R-20 | **Design reference licensing** when publishing a case study | 2 | 2 | 4 | Treat as private inspiration; credit/replace before publishing | — | Amr |
| R-21 | **Developer availability/burnout** | 3 | 4 | 12 | Sustainable cadence, WIP limit, buffer in plan, MVP cut line | Re-plan; reduce scope | Amr |
| R-22 | **E-mail/push deliverability** limits on free tiers | 3 | 2 | 6 | Ports, outbox retries, invitation links copyable, in-app notifications authoritative | Provider swap | Amr |
| R-23 | **Single-instance WebSocket/job design** limits growth | 2 | 3 | 6 | Documented scale path (Redis adapter, worker split); load test early | Growth beyond target → implement scale path | Amr |
| R-24 | **Embedding model/dimension change** invalidates vectors | 2 | 2 | 4 | `model` + `content_hash` columns; re-embedding job; dimension migration procedure | — | Amr |

## Heat summary

High (≥ 15): R-01, R-02, R-09, R-10. These get explicit review items at every sprint planning.
