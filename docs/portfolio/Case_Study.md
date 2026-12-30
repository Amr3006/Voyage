# Keeping a shared trip consistent when connections fail

[Watch the trip](README.md) · [30 December 2026 measurements](../07-quality-assurance/QA_Audit_Log.md) · [Story-by-story scope](../07-quality-assurance/Portfolio_Review.md)

**The design problem.** A traveller saves a stop offline. Another edits the schedule. The first phone reconnects, the server commits its change and the reply disappears. Retrying must preserve both travellers’ work. The same failure during settlement must never credit someone twice.

**My approach.** Keep the local edit and its delivery record in one SQLite transaction. Give the operation a stable identity before sending. Let a single PostgreSQL transaction decide whether it can still apply. A push acknowledgement and a pull cursor answer different questions. Advancing the cursor on acknowledgement could skip a collaborator’s change.

## System boundaries

```mermaid
flowchart LR
  W[Next.js workspace] -->|Same-origin proxy| A[NestJS API]
  M[Expo companion] <--> S[(Account-scoped SQLite)]
  S <--> Q[Outbox and sync client]
  Q <-->|Push and pull| A
  A --> R[Membership and version checks]
  P[Private proposal] -->|Human selection| R
  R --> C[Domain commands]
  C --> D[(PostgreSQL)]
  D --> H[Change log and relay]
  H -. Refresh hint .-> W
  H -. Refresh hint .-> M
  A --> G[Planner and local simulation]
  G --> P
```

One modular backend keeps role checks, mutations, ledger constraints and the change sequence inside the same database boundary. A single-process relay is cheap to run locally. Scaling it to several instances would require coordinated delivery and revocation. The phone can recover a missed hint by pulling authoritative state.

## One lost reply

```mermaid
sequenceDiagram
  participant T as Traveller
  participant L as Mobile SQLite
  participant A as API
  participant D as PostgreSQL
  T->>L: Save Harbour offline
  L->>L: Commit projection and queued operation together
  L->>A: Reconnect and push operation
  A->>D: Check access and commit change with replay result
  A--xL: Reply lost
  L->>A: Retry same operation ID
  A-->>L: Duplicate acknowledged
  L->>A: Pull from previous cursor
  A-->>L: Current changes and next cursor
  L->>L: Rebase outstanding work and persist cursor
  L-->>T: Synced
```

A competing monetary edit requires review. Removing a member blocks subsequent access and causes local trip data to be purged on discovery. A device with no connection cannot learn that access changed until it reconnects. The [offline strategy](../04-engineering/Offline_Sync_Strategy.md) and [conflict rules](../04-engineering/Conflict_Resolution.md) describe the intended policies.

## Schema at a glance

| Relationship | Invariant |
|---|---|
| users → trip_members ← trips | Active owner and role determine allowed actions. A former payer’s membership can still anchor historical amounts. |
| trips → itinerary_items → saved_places | Local day and position order the plan. Versions identify stale edits. |
| expenses → expense_splits → trip_members | Deferred checks enforce both original and converted totals at commit. |
| settlements → two trip_members | Only confirmed transfers contribute to net balances. |
| user_preferences → ai_conversations → ai_proposals | Private review is separate from shared itinerary changes. |
| Mobile projection + outbox + sync_cursor | A queued edit survives process death. Snapshot recovery preserves unsent changes. |

See [numbered migrations](../../apps/api/sql) and the [mobile store](../../apps/mobile/src/store.ts) for implemented structures.

## Two decisions that mattered

**Convert once, then allocate.** In the [demo](pending.png), 10,000 yen at 0.0067 becomes exactly 6,700 US cents. Rounding three equal dollar amounts independently would lose a cent. The [money package](../../packages/money/index.js) uses BigInt intermediate values, half-even conversion and largest remainders with stable membership ordering. A pending payment changes no net. Confirmation moves credit between two people and preserves zero total net.

**Give generated drafts a narrow contract.** The planner determines dates, capacity and saved places. The provider can return only validated visit indexes and durations. The simulation cannot invent a location or spend money. Rechecking the day at approval allows the May 3 visit while protecting the May 4 picnic. Testing with PostgreSQL-shaped times exposed a parser that accepted a conflicting morning slot. [The regression](../../apps/api/test/generation.test.cjs) covers both an explicit end and a duration.

## What the evidence supports

| Demonstrable locally | Boundary |
|---|---|
| Three browser engines, responsive layouts and selected keyboard and axe checks | No comprehensive WCAG or native screen-reader certification |
| Android emulator offline restart and host crash injection | Metro stayed available. Physical iOS and Android acceptance is open |
| Local city search, pins and direct route estimates | No road network, directions or live exchange feed |
| Exact balances on a 5,000-entry test ledger | Local API measurements exclude device rendering and sustained production load |
| Opt-in assistant, grounded edits and selective approval | Deterministic corpus results measure supported grammar. External quality and human usefulness remain unmeasured |
| Local email and simulated Google identity | External delivery, native credentials, hosted security and operational readiness remain open |

The [dated audit](../07-quality-assurance/QA_Audit_Log.md) gives fixtures, repetitions, failures and limits. The portfolio requires no hosting or paid service.
