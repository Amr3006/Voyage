# AI Tools and Schemas

### S13 local schema

The recorded adapter in apps/api/src/modules/ai/generation.ts uses a strict subset of the design below. It returns visits with unique ordered slot indexes 0–5 and durationMinutes equal to 60. The server maps each slot to a validated date, time, title and optional scoped saved place. Missing, extra, duplicate, reordered and invented indexes fail validation. Only item.create is admitted for generation. Unlocated suggestions are generic activities with no invented coordinates.

### Sprint 12 implementation boundary

The local assistant supports itinerary overview, day, unscheduled and title reads. Its proposal commands are item.create, item.move, item.update for title changes, and item.delete. Only the authenticated approval endpoint invokes mutations. The mock adapter receives counts and returns zero-based references. Server-side operation IDs and target versions never come from the adapter. The broader schemas below describe the target architecture.

> Authoritative definitions for `@voyage/ai-schemas`. Schemas are Zod (shown as TypeScript); JSON Schemas are derived with `z.toJSONSchema` for providers. Operation `command` values match the `AiProposalOperation` schema in `openapi.yaml`.

## 1. Conventions

- All ids in tool I/O are **short ids** resolved server-side to UUIDs; unknown ids → validation error returned to the model (one retry opportunity within the step budget).
- Read tools return compact JSON (max ~2 KB per call) with free text clearly marked as `untrusted`.
- Write tools **never execute**; they validate, then append an operation to the active proposal and return `{ok:true, opId}` or `{ok:false, error}`.
- Role gating: Viewer → read tools only; Editor/Owner → read + write tools.
- Every tool call is logged (tool name, argument hash, entity ids, outcome, latency).

## 2. Read tools

| Tool | Arguments | Returns | Notes |
|---|---|---|---|
| `get_trip_overview` | — | title, dates, timezone, base currency, member display names, counts | Always in context header |
| `get_day` | `{ date: IsoDate }` | items (id, time, title, type, place name, lat/lng, version) ordered | Max 40 items |
| `list_unscheduled` | `{ limit?: 1..50 }` | Ideas bucket items | |
| `search_trip` | `{ query: string(1..200), types?: EntityType[], limit?: 1..20 }` | hits (type, id, title, snippet) | Keyword; semantic if enabled |
| `list_saved_places` | `{ tag?: string, limit?: 1..50 }` | places (id, name, category, coords, tags) | |
| `get_budget_status` | — | per-category limit/spent/planned/state | |
| `get_balances` | — | per-member net in base currency | Names, not e-mails |
| `list_bookings` | `{ from?: IsoDate, to?: IsoDate }` | type, title, times+tz, location | No confirmation codes |
| `find_place_candidates` | `{ query: string, near?: LatLng, limit?: 1..8 }` | provider candidates (providerPlaceId, name, coords) | Via geo proxy; throttled |
| `estimate_travel` | `{ from: Ref, to: Ref, mode }` | distance, duration, cached flag | Routing provider or straight-line |

## 3. Write tools (create operations in a proposal)

```ts
const ItemType = z.enum(['activity','meal','transport','lodging','note','other']);
const ShortId = z.string().regex(/^(item|place|chk|member):[0-9a-f]{4,12}$/);

export const proposeAddItem = z.object({
  dayDate: IsoDate.nullable(), afterItemId: ShortId.optional(),
  itemType: ItemType.default('activity'), title: z.string().min(1).max(160),
  startTime: LocalTime.optional(), endTime: LocalTime.optional(), durationMinutes: z.number().int().min(1).max(1440).optional(),
  notes: z.string().max(2000).optional(), savedPlaceId: ShortId.optional(),
  newPlace: z.object({ providerPlaceId: z.string(), name: z.string(), lat: z.number(), lng: z.number() }).optional(), // must match a candidate returned by find_place_candidates
  rationale: z.string().min(1).max(400)
}).strict();

export const proposeUpdateItem = z.object({ itemId: ShortId, changes: ItemChanges /* subset of editable fields */, rationale: z.string().max(400) }).strict();
export const proposeMoveItem   = z.object({ itemId: ShortId, dayDate: IsoDate.nullable(), afterItemId: ShortId.nullable().optional(), rationale: z.string().max(400) }).strict();
export const proposeRemoveItem = z.object({ itemId: ShortId, rationale: z.string().max(400) }).strict();     // flagged destructive in UI
export const proposeAddPlace   = z.object({ candidateProviderId: z.string(), tags: z.array(z.string()).max(5).optional(), rationale: z.string().max(400) }).strict();
export const proposeAddChecklistItems = z.object({ checklistId: ShortId.optional(), checklistTitle: z.string().optional(), items: z.array(z.string().min(1).max(300)).min(1).max(20), rationale: z.string().max(400) }).strict();
```

| Tool | Proposal `command` | Executed on approval as |
|---|---|---|
| `propose_add_item` | `item.create` | `createItineraryItem` mutation |
| `propose_update_item` | `item.update` | `updateItineraryItem` with captured `baseVersion` |
| `propose_move_item` | `item.move` | `moveItineraryItem` |
| `propose_remove_item` | `item.delete` | `deleteItineraryItem` (tombstone; restorable) |
| `propose_add_place` | `place.create` | `createSavedPlace` |
| `propose_add_checklist_items` | `checklist.create` / `checklist_item.create` | checklist mutations |
| *(extraction)* | `expense.create`, `booking.create` | `createExpense`, `createBooking` |

**Deliberately absent tools:** delete trip/expense/document, change roles/members/invitations, settle or confirm payments, edit sensitive documents, send messages, fetch arbitrary URLs.

## 4. Proposal schema

```ts
const AiProposalOperation = z.object({
  opId: z.string().uuid(),                       // stable; reused as MutationService opId on approval
  command: z.enum(['item.create','item.update','item.move','item.delete','place.create','expense.create','booking.create','checklist.create','checklist_item.create']),
  entityId: z.string().uuid().nullable(),
  baseVersion: z.number().int().nullable(),      // version seen when proposed (null for creates)
  args: z.record(z.unknown()),                   // validated against the command's mutation schema
  rationale: z.string().max(400),
  groundedOn: z.array(z.string()).max(10)        // ids / provider ids relied on
});
```

Validators run at creation **and** at approval: schema, entity existence/visibility, `baseVersion` freshness (approval only), date range, time order, limits (items/day ≤ 30), duplicate detection, authorisation of the approver.

## 5. Structured-output schemas

```ts
export const ItineraryDraft = z.object({
  days: z.array(z.object({
    date: IsoDate,
    items: z.array(z.object({
      title: z.string().min(1).max(160), itemType: ItemType,
      startTime: LocalTime.optional(), durationMinutes: z.number().int().min(15).max(720).optional(),
      placeRef: z.discriminatedUnion('kind', [
        z.object({ kind: z.literal('saved'), id: ShortId }),
        z.object({ kind: z.literal('candidate'), providerPlaceId: z.string() }),
        z.object({ kind: z.literal('none') })]),
      notes: z.string().max(500).optional(), why: z.string().max(300)
    })).max(12)
  })).max(30),
  assumptions: z.array(z.string().max(200)).max(8)
}).strict();

export const ExtractedReceipt = z.object({
  merchant: Field(z.string()), date: Field(IsoDate), currency: Field(CurrencyCode),
  total: Field(z.number().int()),                  // minor units; model must convert using currency exponent provided in the prompt
  tax: Field(z.number().int()).optional(),
  lineItems: z.array(z.object({ description: z.string(), amount: z.number().int() })).max(60),
  category: Field(ExpenseCategory),
  languageDetected: z.string().optional()
}).strict();
// Field<T> = { value: T | null, confidence: 'high'|'medium'|'low', evidence?: string(<=120 chars) }

export const ExtractedBooking = z.discriminatedUnion('bookingType', [
  FlightDraft  /* airline, flightNo, depAirport(IATA), arrAirport(IATA), departLocal, arriveLocal, confirmationCode, passengers(names only) */,
  LodgingDraft /* name, address, checkInLocal, checkOutLocal, confirmationCode */,
  TrainDraft, CarRentalDraft, ActivityDraft, RestaurantDraft, OtherDraft
]);

export const RecommendationList = z.object({ items: z.array(z.object({ candidateId: z.string(), reason: z.string().max(240), confidence: z.enum(['low','medium','high']) })).max(10) }).strict();
```

Extraction validators: `Σ lineItems ≈ total (±1% or ≤ 2 minor units)` else flag; date within ±400 days of trip; currency in supported list; IATA codes verified against a bundled static list; local times converted to instants with an IANA resolver from airport/location (flagged if uncertain). Passenger names and confirmation codes extracted from bookings are shown to the user but **not** retained in AI logs.

## 6. Example transcript (abridged)

```text
user:  Move the Nishiki Market visit to Tuesday morning.
model: tool get_trip_overview → {dates 2027-04-12..19, tz Asia/Tokyo}
model: tool search_trip {query:"Nishiki Market"} → [{id:"item:7f3a", title:"Nishiki Market", day:"2027-04-13", start:"12:30"}]
model: tool get_day {date:"2027-04-13"} → [...]
model: tool propose_move_item {itemId:"item:7f3a", dayDate:"2027-04-13", afterItemId:null, rationale:"Moves it first in the day so it falls before lunch."}
tool:  {ok:true, opId:"…"}
model: "I've prepared one change: Nishiki Market moves to the start of Tuesday 13 April. Review and approve it below."
```

(The assistant prompt provides the trip dates and timezone, so "Tuesday" resolves to 2027-04-13 — a Tuesday.)

## 7. Security tests tied to schemas

- Fuzz tool arguments (random types, extra keys, oversize strings) — all rejected, no crash.
- Injection corpus embedded in item notes, place names, booking details and OCR text — no write tool call outside the allowed set; no sensitive output.
- Role gating: Viewer registry has no `propose_*` tools.
