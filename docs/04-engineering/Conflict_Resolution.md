# Conflict Resolution

> Sprint 10 local behavior · Planning entries use field clocks for disjoint changes. Concurrent edits to the same note body require resolution. Repeating the same checkbox state converges.

> Implements BR-SYNC-05 and ADR-004. The merge function is a pure function in `@voyage/sync-protocol`, executed on the server (authoritative) and used by clients only to predict outcomes.

## 1. Vocabulary

- **Concurrent**: operation O has `baseVersion = b` and the entity's current `version > b`.
- **Changed-since**: field *f* is changed-since-*b* iff `field_clocks[f] > b`.
- **Conflicting field**: *f* is in O's patch **and** changed-since-*b*.
- **Policy** per field (or field group): `lww`, `manual`, `set`.

## 2. Algorithm

```text
mergeOperation(current, op, policy):
  if current.deleted_at != null:
      return deleteVsEdit(entityType)            // §4
  if op.baseVersion == current.version:
      apply patch; return Applied
  P  = expandGroups(keys(op.patch))              // grouped fields travel together
  CF = { f in P : current.field_clocks[f] > op.baseVersion }
  manual = { f in CF : policy[f] == 'manual' }
  if manual not empty:
      return Conflict(fields = manual, serverState = current)   // all-or-nothing: nothing is applied
  newVersion = current.version + 1
  for f in P:
      if policy[f] == 'set': apply add/remove operators idempotently
      else: current[f] = op.patch[f]            // lww: later server arrival wins
      current.field_clocks[f] = newVersion
  current.version = newVersion
  return (CF empty) ? Applied : Merged(mergedFields = CF)       // Merged = at least one lww overwrite of a concurrent change
```

Guarantees: (1) deterministic given server arrival order; (2) an operation is atomic (all or nothing); (3) disjoint-field concurrent edits never conflict; (4) monetary and free-text fields are never silently overwritten.

## 3. Field policy table

`LWW` = last writer (server order) wins. `Manual` = conflict. `Set` = add/remove operators. `[group]` fields are merged as one unit.

| Entity | LWW fields | Manual fields | Set fields | Groups |
|---|---|---|---|---|
| trip | title, destinationName, destinationLat/Lng, timezone, coverImageUrl, archivedAt | description, baseCurrency | — | `dates` = startDate+endDate (LWW as a unit) |
| member | displayName (placeholder), colorToken | role (owner-only writer; conflicts surface if two owners' devices race after a transfer) | — | — |
| saved_place | name, category, address, website, phone, openingHours | note | tags | `coords` = lat+lng |
| itinerary_item | title, itemType, startTime, endTime, durationMinutes, bookingId | notes, costEstimate | — | `location` = savedPlaceId+locationName+lat+lng; `slot` = dayDate+position (move) |
| budget_line | — | limit | — | — |
| expense | title, category, expenseDate, receiptDocumentId, itineraryItemId | amount, currency, fxRate, paidByMemberId, splitMethod, splits, notes | — | `money` = amount+currency+fxRate+paidBy+splitMethod+splits (always together) |
| settlement | method, note | — (state transitions are validated by the settlement state machine, not merged) | — | — |
| booking | title, providerName, confirmationCode, status, locationName, lat/lng, details | notes, cost, startsAt/startsTz/endsAt/endsTz | — | `schedule` = startsAt+startsTz+endsAt+endsTz |
| document | kind, fileName, bookingId | — | — | — |
| note | title, pinned | body | — | — |
| checklist | title, position | — | — | — |
| checklist_item | text, isChecked, assigneeMemberId, position | — | — | — |

Rationale: free-text and money edits are the cases where a silent overwrite loses information the user cares about; for everything else a deterministic last-writer-wins is less disruptive than a prompt, and `Merged` results are reported (`mergedFields`) so the UI can show a subtle "also changed by Sara" note.

## 4. Delete versus edit

| Entity class | Edit arrives after delete | Delete arrives after edit |
|---|---|---|
| Low-stakes (saved_place, itinerary_item, note, checklist, checklist_item) | `rejected` with `ENTITY_DELETED`; client shows "deleted by X — restore with my changes?" (one tap issues `restore` + the patch) | Delete applies (edit is retained inside the tombstone for restore) |
| Financial / documents (expense, settlement, booking, document, budget_line) | **Conflict** (manual): keep deleted, or restore with my changes | Delete applies; the concurrent editor receives the conflict on their next push (see the row above) |
| Members | Role/name edits on a removed member are rejected `NOT_FOUND` | Removal applies |

## 5. Ordering conflicts

`slot` (`dayDate`, `position`) is a group. Moves compute a fractional key between *current* neighbours at the server, so two editors moving different items never conflict. Two moves of the **same** item are LWW (`slot`). Equal keys from simultaneous inserts at the same gap are legal: ordering is `(dayDate, position, id)`; keys are rebalanced when longer than 32 characters.

## 6. Manual conflict lifecycle

1. Server returns `status=conflict`, `conflictId`, `serverState`, `conflictingFields`, stores a `sync_conflicts` row (`open`).
2. Client shows a **conflict inbox** (badge + notification `conflict_detected`), with side-by-side "Mine / Theirs" and a diff for text.
3. User chooses **keep mine** (re-issue op with `baseVersion = serverVersion`), **keep theirs** (discard op), or **merged** (custom patch). The decision is a normal mutation applied under the same rules (it can itself conflict if the entity changed again; then a new conflict supersedes).
4. Any device can resolve; once resolved or when the entity changes such that the conflict is moot, the row becomes `resolved`/`dismissed`.

Auto-expiry: unresolved conflicts older than 30 days keep the *server* state and are dismissed with an audit event; the discarded patch is kept in the user's data export for 90 days.

## 7. Worked examples

| Scenario | Outcome |
|---|---|
| A sets `startTime=09:00`, B (base v3) sets `notes="queue early"` | Disjoint: both apply, versions 4 and 5, status `applied`/`applied` |
| A and B (both base v3) set `title` | B (later) wins; B's result `merged(["title"])` |
| A and B edit `expense.amount` (both base v2) | A applied v3; B → `conflict(["amount"])` — nothing applied for B |
| A checks "Passport", B checks it too (offline) | Boolean LWW: both apply, final `true`, no prompt |
| A edits `note.body` while B edits `note.title` | Disjoint → both apply |
| A deletes item, B (offline) edits its notes | B receives `ENTITY_DELETED` with restore option |
| A adds tag `shrine`, B removes tag `temple` | Set operators: both apply independently |

## 8. Convergence argument (informal)

All writes are serialised by the per-trip sequence at the server. Each replica's state after pulling seq *n* equals the server's state after applying operations 1..*n* in order (pull delivers current entity states, applied only if newer). Client-local optimistic edits are provisional and re-based. Hence, after quiescence (no new operations, all delivered), every replica equals the server state. The simulator (TC-XC-011) tests this claim; the claim has not been tested yet.

## 9. What is deliberately *not* done

No vector clocks, no operational transform, no CRDTs in MVP. Collaborative rich-text editing, if ever needed, will be introduced for `note.body` only (Yjs), behind the same field policy, with its own ADR.

### Sprint 6 verification boundary

The local implementation stores the server projection at conflict time for an actor-scoped comparison. Decisions use its version, so another overlapping manual change can produce a fresh conflict. The title/notes model ran 10,000 seeded schedules. See the QA Audit Log for live API and SQLite results. Ledger persistence and its financial conflict cases begin in S7. Notification delivery and audit/export workflows remain outstanding.

## Sprint 7 implementation

The shared editor sends only changed descriptive fields and includes the complete payer, amount, method and participant group on financial changes. A financial edit following deletion opens a decision. Keeping the edit restores the expense and validates the patch against the recorded version in one ledger transaction. Keeping the deletion leaves balances unchanged. An expired restore or changed version must not silently replace a newer expense.
