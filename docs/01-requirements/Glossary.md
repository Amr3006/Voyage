# Glossary

| Term | Definition |
|---|---|
| **Trip** | The aggregate root: dates, timezone, base currency and all planning content. |
| **Member / TripMember** | A participant record on a trip: either a *user* member (has an account and role) or a *placeholder*. |
| **Placeholder** | A named participant without an account, usable in expense splits; may be claimed by an invitee. |
| **Role** | Owner, Editor or Viewer on one trip. |
| **Itinerary item** | A timeline entry (activity, meal, transport, lodging, note, other) on a day or in the Ideas bucket. |
| **Ideas bucket** | Items with `dayDate = null`; unscheduled candidates. |
| **Saved place** | A trip-scoped shortlist place with coordinates and provenance (provider id). |
| **Booking** | A typed reservation (flight, lodging, …) with timezone-aware instants. |
| **Document** | An uploaded file (ticket, receipt, passport…) with metadata; blobs in object storage. |
| **Sensitive document** | Kind passport/visa/insurance: visible only to the uploader, never sent to AI. |
| **Expense / Split** | A shared cost and the per-member shares that sum exactly to it. |
| **Minor unit** | Smallest currency unit (cent, yen, fils); amounts are integers of minor units. |
| **Base currency** | The trip's ledger currency; all balances and settlements are in it. |
| **Balance / Net** | paid − owed + settled for a member; positive = is owed money. |
| **Settlement** | A recorded payment between two members; affects balances once confirmed. |
| **Change sequence (seq)** | Per-trip, gap-free, commit-ordered integer assigned to every accepted mutation. |
| **Cursor** | The last `seq` a client has applied for a trip. |
| **Operation (op)** | One client mutation with a client-generated `opId` (idempotency key) and `baseVersion`. |
| **Outbox** | Persistent local queue of unsent operations on the mobile client. |
| **Version** | Per-entity integer incremented by 1 on each accepted mutation (optimistic concurrency). |
| **Field clock** | Map field → version at which it last changed; basis of field-level merge. |
| **Tombstone** | A soft-deleted row (`deleted_at`) retained so deletions propagate. |
| **Conflict** | Concurrent changes to the same protected field(s) that the policy cannot auto-merge. |
| **Fractional index** | A string key between two neighbours enabling reorder without renumbering. |
| **Proposal** | A set of AI-suggested operations awaiting human approval. |
| **Grounding** | Constraint that AI output may only reference entities/places that exist in context or provider results. |
| **Hint** | A small realtime event telling clients a trip changed; clients pull the authoritative data. |
| **Port / Adapter** | Application-layer interface and its infrastructure implementation (Clean Architecture). |
| **Modular monolith** | One deployable with enforced internal module boundaries. |
| **Editorial Cartography** | Voyage's visual identity: travel-journal editorial typography + cartographic motifs. |
