# Product Vision — Voyage

> **Status:** Proposed (Phase 1) · **Owner:** Amr · **Positioning:** a flagship portfolio product that demonstrates production-grade full-stack, offline-first and applied-AI engineering.

## 1. Vision statement

**Voyage is the planning companion that keeps a group's trip coherent — on the plane, on the metro, with no signal — and gets smarter only when you invite it to.**

It combines a premium travel-journal sensibility (Editorial Cartography) with the rigour of a collaborative productivity tool: day-by-day itineraries on a real map, a shared ledger that always balances to the cent, documents at hand offline, and an optional AI layer that proposes — never imposes — changes.

## 2. Problem

| Pain today | Evidence in how groups plan | Voyage response |
|---|---|---|
| Plans scatter across chats, notes, spreadsheets, screenshots | A single trip involves 4–8 tools | One trip workspace: itinerary, map, bookings, documents, notes, checklists, money |
| Connectivity fails exactly when plans matter (flights, roaming, rural) | Most planners are cloud-only and degrade badly offline | Offline-first mobile with a durable outbox and deterministic sync |
| Money gets awkward | Splitting by hand, mixed currencies, rounding disputes | Exact minor-unit ledger, FX captured at entry, minimal settle-up plan |
| Collaboration is lossy | Last-write-wins overwrites; no roles | Roles, invitations, real-time updates, explicit conflict handling |
| AI planners hallucinate and act without consent | Generic chat itineraries ignore the real plan | AI grounded in the actual trip, tool-based, proposal-and-approve, optional |

## 3. Target users (personas)

- **Nour — the group organiser (primary).** Plans a 10-day trip for five friends, owns the trip, chases bookings, fronts costs. Needs control (roles), clarity (one plan) and fairness (money).
- **Karim — the active contributor.** Adds restaurants and activities from his phone, mostly on the move; needs fast capture, offline reliability and a calm UI.
- **Layla — the passive traveller.** Follows the plan; needs a trustworthy "what's next, where, when" and boarding documents offline; read-only (Viewer) is enough.
- **Solo explorer.** Uses Voyage alone for itinerary, map and documents; ignores collaboration and splitting.

## 4. Product principles

1. **Useful with no signal.** Reading and writing never block on the network (mobile).
2. **Correct before clever.** Money and sync are deterministic, tested and explained.
3. **AI proposes, humans decide.** Every AI-generated change is a reviewable diff; AI is optional and can disappear without loss of function.
4. **Collaboration without anxiety.** Roles are explicit; conflicts are rare, visible and recoverable; nothing is silently lost.
5. **Warm, editorial, distinctive.** Voyage should feel like a well-made travel journal, not a SaaS dashboard.
6. **Privacy by design.** Sensitive documents are private by default; the minimum necessary context reaches any third party.
7. **Free to run.** Open-source stack and free tiers; every cost is declared.

## 5. Scope

48 MVP stories (32 in R1 and 16 in R2), 16 flagship additions in R3 and 48 unscheduled improvements in R4+. All 112 stories retain their IDs and acceptance criteria.

R1 delivers a collaborative web planner with email authentication, verified email invitations, role management, itinerary editing, map selection and saved places. R2 adds the offline mobile client, base-currency expenses, balances and settlements. R2 is a controlled pilot. Use test accounts until the privacy review and deletion workflow are ready for public use.

R3 adds Google sign-in and linking, account deletion, audit history, notes, checklists, in-app notifications, routes, FX and opt-in AI generation, chat and approved edits. R4+ retains all other improvements, including Apple login, budgets, bookings, documents, extraction, recommendations, semantic search, offline map regions and web caching.

Release labels indicate the earliest available capability. Shared endpoints and views expose only the fields and actions needed by active stories. Include basic expense and saved-place lists with their creation flows, and verification, reset and invitation emails with identity and invitation flows. Advanced filters, analytics, organisation and digests stay in R4+. All split methods in EXP-002 remain together to preserve the tested allocation rules. Enforce access control, data isolation, accessibility, privacy, idempotency and balance invariants from first use.

Additional ideas without assigned story IDs include collaborative rich text, forwarded booking imports, flight updates, widgets and public sharing. Keep these in discovery.

**Explicitly out of scope:** booking/payment processing, marketplace, social network features, microservices.

## 6. Success measures (targets; not yet measured)

| Goal | Metric | Target |
|---|---|---|
| Offline reliability | Accepted offline writes lost | 0 (crash-injection suite) |
| Convergence | Randomised sync simulations that fail to converge | 0 of ≥10,000 |
| Ledger correctness | Property-test violations (sum, determinism) | 0 |
| Performance | Local screen render, 500 items | ≤ 100 ms |
| Accessibility | Serious/critical axe violations on core flows | 0 |
| Collaboration | Realtime propagation p95 | ≤ 2 s |
| Portfolio value | Documented ADRs, evaluated AI, CI-enforced boundaries | Complete before R3 ships |

## 7. Differentiators (what a reviewer should notice)

- A real **offline-first sync protocol** with per-trip gap-free sequences, field-level clocks, idempotent operations, tombstones and recovery — documented, property tests planned.
- A **ledger with explicit invariants**: integer money, largest-remainder allocation, deferred database triggers, optimal settle-up for small groups.
- **AI engineered like a production system**: provider-independent port, validated tool calls, proposal workflow, injection defences, measurable evaluations.
- A **distinct design language** (Editorial Cartography) with verified contrast in both themes.

## 8. Key assumptions and risks

See [Software_Requirements_Specification.md §2.5](Software_Requirements_Specification.md) and [Risk_Register.md](../06-project-management/Risk_Register.md). The largest risks are scope (offline sync + AI + two clients for a solo developer), third-party provider policies for maps, and free-tier AI quotas.
