# API Contract — Sync

> **Status:** Proposed (Phase 1) · **Contract:** `openapi.yaml` · Release indicates earliest use. Apply the SRS §1.4 feature limits on shared operations · **Conventions:** see [API_Standards.md](API_Standards.md).

Base URL: `/v1`. Authentication: `Authorization: Bearer <access token>` unless marked *public*. Errors are `application/problem+json` ([Problem](API_Standards.md#9-error-catalogue)). Minimum access levels: **public** (no token), **user** (authenticated), **viewer / editor / owner** (active trip membership with at least that role).

## Operations summary

| operationId | Method | Path | Min access | Release |
|---|---|---|---|---|
| [`syncPush`](#syncpush) | POST | `/v1/sync/push` | user | R2 |
| [`syncPull`](#syncpull) | POST | `/v1/sync/pull` | user | R2 |
| [`getTripSnapshot`](#gettripsnapshot) | GET | `/v1/sync/trips/{tripId}/snapshot` | viewer | R2 |
| [`listConflicts`](#listconflicts) | GET | `/v1/sync/conflicts` | user | R2 |
| [`resolveConflict`](#resolveconflict) | POST | `/v1/sync/conflicts/{conflictId}/resolve` | user | R2 |

## syncPush

**POST `/v1/sync/push`** — Push queued operations

Access: **user** · Success: **200** · Release: R2

Each operation is authorised independently; the HTTP status is 200 even when individual operations are rejected or in conflict.

**Request body:** [SyncPushRequest](#schema-syncpushrequest)

```json
{
  "deviceId": "018f3c2a-0000-7000-8000-000000000181",
  "operations": [
    {
      "opId": "018f3c2a-0000-7000-8000-000000000191",
      "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
      "entityType": "itinerary_item",
      "entityId": "018f3c2a-0000-7000-8000-0000000000d1",
      "action": "update",
      "baseVersion": 3,
      "patch": {
        "startTime": "09:00"
      },
      "clientCreatedAt": "2027-04-13T02:11:09Z"
    }
  ]
}
```

**Response 200:** [SyncPushResponse](#schema-syncpushresponse)

```json
{
  "results": [
    {
      "opId": "018f3c2a-0000-7000-8000-000000000191",
      "status": "applied",
      "entityVersion": 4,
      "seq": 129
    }
  ],
  "serverTime": "2027-04-13T02:11:10Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `BATCH_TOO_LARGE` | 413 | More than 100 operations or more than 1 MiB. |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `operations`: 1–100 in dependency order across entities

## syncPull

**POST `/v1/sync/pull`** — Pull changes since cursors

Access: **user** · Success: **200** · Release: R2

Cursor keys identify trips by UUID. The API normalizes case before ordering row locks and matching change records. Two keys naming the same UUID with different case return 422 VALIDATION_FAILED. Use one nonnegative integer sequence per trip.

POST because the cursor map can be large.

**Request body:** [SyncPullRequest](#schema-syncpullrequest)

```json
{
  "deviceId": "018f3c2a-0000-7000-8000-000000000181",
  "cursors": {
    "018f3c2a-0000-7000-8000-0000000000b1": 128
  },
  "limit": 200
}
```

**Response 200:** [SyncPullResponse](#schema-syncpullresponse)

```json
{
  "trips": [
    {
      "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
      "changes": [
        {
          "seq": 129,
          "entityType": "itinerary_item",
          "entityId": "018f3c2a-0000-7000-8000-0000000000d1",
          "op": "upsert",
          "data": {
            "id": "018f3c2a-0000-7000-8000-0000000000d1",
            "title": "Fushimi Inari Taisha",
            "startTime": "09:00",
            "version": 4
          },
          "version": 4
        }
      ],
      "newCursor": 129,
      "hasMore": false,
      "resyncRequired": false,
      "revoked": false
    }
  ],
  "newTripIds": [],
  "serverTime": "2027-04-13T02:11:12Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `cursors`: Map tripId -> last applied seq (0 for a newly joined trip); `limit`: 1-500, default 200 changes total

## getTripSnapshot

**GET `/v1/sync/trips/{tripId}/snapshot`** — Full trip snapshot

Access: **viewer** · Success: **200** · Release: R2

**Response 200:** [TripSnapshot](#schema-tripsnapshot)

```json
{
  "trip": {
    "id": "018f3c2a-0000-7000-8000-0000000000b1",
    "title": "Kyoto in Spring",
    "description": "Temples, food and hanami.",
    "destinationName": "Kyoto, Japan",
    "destinationLat": 35.0116,
    "destinationLng": 135.7681,
    "coverImageUrl": null,
    "startDate": "2027-04-12",
    "endDate": "2027-04-19",
    "timezone": "Asia/Tokyo",
    "baseCurrency": "USD",
    "archivedAt": null,
    "myRole": "owner",
    "memberCount": 3,
    "version": 4,
    "createdAt": "2027-01-05T09:30:00Z",
    "updatedAt": "2027-01-06T11:00:00Z"
  },
  "members": [
    {
      "id": "018f3c2a-0000-7000-8000-0000000000c1",
      "kind": "user",
      "userId": "018f3c2a-0000-7000-8000-0000000000a1",
      "displayName": "Amr",
      "role": "owner",
      "colorToken": "member-1",
      "avatarUrl": null,
      "joinedAt": "2027-01-05T09:30:00Z",
      "version": 1
    }
  ],
  "entities": {
    "itinerary_item": [],
    "expense": []
  },
  "seq": 129
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## listConflicts

**GET `/v1/sync/conflicts`** — List the caller's open conflicts

Access: **user** · Success: **200** · Release: R2

**Response 200:** [SyncConflict](#schema-syncconflict) list

```json
{
  "data": [
    {
      "id": "018f3c2a-0000-7000-8000-0000000001a1",
      "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
      "entityType": "note",
      "entityId": "018f3c2a-0000-7000-8000-000000000161",
      "baseVersion": 2,
      "serverVersion": 4,
      "conflictingFields": [
        "body"
      ],
      "clientPatch": {
        "body": "My version"
      },
      "serverState": {
        "id": "018f3c2a-0000-7000-8000-000000000161",
        "body": "Their version",
        "version": 4
      },
      "status": "open",
      "createdAt": "2027-04-13T02:11:10Z"
    }
  ]
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## resolveConflict

**POST `/v1/sync/conflicts/{conflictId}/resolve`** — Resolve a conflict

Access: **user** · Success: **200** · Release: R2

**Request body:** [ConflictResolution](#schema-conflictresolution)

```json
{
  "resolution": "merged",
  "mergedPatch": {
    "body": "Merged text"
  }
}
```

**Response 200:** [SyncOpResult](#schema-syncopresult)

```json
{
  "opId": "018f3c2a-0000-7000-8000-000000000191",
  "status": "applied",
  "entityVersion": 4,
  "seq": 129,
  "conflictId": "018f3c2a-0000-7000-8000-0000000001a1",
  "serverState": null,
  "errorCode": "FORBIDDEN"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VERSION_CONFLICT` | 409 | If-Match version is stale; response carries the current entity. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `mergedPatch`: Required for merged: final field values

---
## Schemas

<a id="schema-syncpushrequest"></a>
### Schema: SyncPushRequest

Ordered batch of operations (max 100, max 1 MiB).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `deviceId` | `uuid` | ✓ |  |  |
| `operations` | `[→ SyncOperation]` | ✓ | 1–100 in dependency order across entities |  |

<a id="schema-syncoperation"></a>
### Schema: SyncOperation

One client mutation. opId is the idempotency key; baseVersion is the entity version the client last saw.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `opId` | `uuid` | ✓ | UUIDv7 generated when the op is enqueued |  |
| `tripId` | `uuid` | ✓ |  |  |
| `entityType` | `enum(trip,member,saved_place,itinerary_item,budget_line,expense,settlement,booking,document,note,checklist,checklist_item)` | ✓ |  | `itinerary_item` |
| `entityId` | `uuid` | ✓ | Client-generated for creates |  |
| `action` | `enum(create,update,delete,restore,move)` | ✓ |  | `update` |
| `baseVersion` | `int` |  | Required for update/delete/restore/move; absent on create | `3` |
| `parentId` | `uuid` | | Required only for checklist item creation, forbidden otherwise | |
| `patch` | `json` |  | Nonempty for create, update and move. Omit on delete and restore. See command table below. | `{"startTime":"09:00"}` |
| `clientCreatedAt` | `dt` | ✓ | Advisory only; never used for ordering | `2027-04-13T02:11:09Z` |

#### Allowed commands

OpenAPI SyncOperation uses mutually exclusive entity and action branches. A create forbids baseVersion. All other actions require a positive baseVersion. The table lists command bodies, with bodyless delete and restore shown by name. A settlement update accepts only `{ "decision": "confirm" }`, reject or cancel under BR-SET-02. Never edit amounts through a transition. BudgetLineInput serves both create and update. PlaceholderCreate is the only member create. Bind a checklist item to its parent using the envelope parentId.

| Entity | Allowed commands in order of applicability |
|---|---|
| trip | TripCreate, TripUpdate, delete |
| member | PlaceholderCreate, MemberUpdate, delete |
| saved_place | SavedPlaceCreate, SavedPlaceUpdate, delete |
| itinerary_item | ItineraryItemCreate, ItineraryItemUpdate, ItemMove, delete, restore |
| budget_line | BudgetLineInput, BudgetLineInput, delete |
| expense | ExpenseCreate, ExpenseUpdate, delete, restore |
| settlement | SettlementCreate, SettlementTransition |
| booking | BookingCreate, BookingUpdate, delete |
| document | DocumentUpdate, delete |
| note | NoteCreate, NoteUpdate, delete |
| checklist | ChecklistCreate, ChecklistUpdate, delete |
| checklist_item | ChecklistItemCreate, ChecklistItemUpdate, delete |

Validate the envelope before dispatch. Reject oversized batches with 413 first, then other malformed batches with 422 before writes. For well-formed batches return one result per operation in input order. Enforce the release allowlist and authorisation server-side even for valid schemas. Administrative operations need current online access. For a new trip require tripId = entityId and matching optional patch.id. Submit its create first, outside the pull cursor map until acknowledged. See Offline_Sync_Strategy §5 for replay and dependent writes.

<a id="schema-syncpushresponse"></a>
### Schema: SyncPushResponse

Per-operation results in request order.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `results` | `[→ SyncOpResult]` | ✓ |  |  |
| `serverTime` | `dt` | ✓ |  | `2027-04-13T02:11:10Z` |

<a id="schema-syncopresult"></a>
### Schema: SyncOpResult

Outcome of one operation.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `opId` | `uuid` | ✓ |  |  |
| `status` | `enum(applied,merged,duplicate,conflict,rejected,skipped)` | ✓ |  | `applied` |
| `entityVersion` | `int?` |  | New server version when applied/merged | `4` |
| `seq` | `int?` |  | Trip change sequence assigned | `129` |
| `mergedFields` | `[str]` |  | Fields auto-merged from concurrent changes |  |
| `conflictId` | `uuid?` |  | Present when status=conflict |  |
| `serverState` | `json?` |  | Current server entity for conflict/rejected |  |
| `errorCode` | `str?` |  | Present when rejected/skipped | `FORBIDDEN` |

<a id="schema-syncpullrequest"></a>
### Schema: SyncPullRequest

Pull changes since per-trip cursors.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `deviceId` | `uuid` | ✓ |  |  |
| `cursors` | `json` | ✓ | Map tripId -> last applied seq (0 for a newly joined trip) | `{"018f3c2a-0000-7000-8000-0000000000b1":128}` |
| `limit` | `int` |  | 1-500, default 200 changes total | `200` |

<a id="schema-syncpullresponse"></a>
### Schema: SyncPullResponse

Changes grouped by trip.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `trips` | `[→ SyncTripChanges]` | ✓ |  |  |
| `newTripIds` | `[uuid]` | ✓ | Trips the caller joined since last pull (cursor 0 needed) |  |
| `serverTime` | `dt` | ✓ |  | `2027-04-13T02:11:12Z` |

<a id="schema-synctripchanges"></a>
### Schema: SyncTripChanges

Changes for one trip.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `tripId` | `uuid` | ✓ |  |  |
| `changes` | `[→ SyncChange]` | ✓ | Ordered by seq |  |
| `newCursor` | `int` | ✓ | Persist after applying | `129` |
| `hasMore` | `bool` | ✓ |  | `false` |
| `resyncRequired` | `bool` | ✓ | True when cursor is older than the compaction horizon | `false` |
| `revoked` | `bool` | ✓ | True when the caller lost access, the trip was soft-deleted, or the trip no longer exists: purge local data | `false` |
| `revokedReason` | `enum(trip_deleted)?` |  | Present only while the trip is soft-deleted (30 days); omitted after purge or removal so existence is never leaked |  |

<a id="schema-syncchange"></a>
### Schema: SyncChange

One coalesced entity change (latest state at pull time).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `seq` | `int` | ✓ | Highest seq affecting this entity in the window | `129` |
| `entityType` | `enum(trip,member,saved_place,itinerary_item,budget_line,expense,settlement,booking,document,note,checklist,checklist_item)` | ✓ |  | `itinerary_item` |
| `entityId` | `uuid` | ✓ |  |  |
| `op` | `enum(upsert,delete)` | ✓ |  | `upsert` |
| `data` | `json?` |  | Full entity snapshot for upsert (null for delete) |  |
| `version` | `int` | ✓ |  | `4` |

<a id="schema-tripsnapshot"></a>
### Schema: TripSnapshot

Complete current state of a trip for (re)initialisation.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `trip` | `→ Trip` | ✓ |  |  |
| `members` | `[→ Member]` | ✓ |  |  |
| `entities` | `json` | ✓ | Map entityType -> [entity] (active rows and tombstones newer than horizon) |  |
| `seq` | `int` | ✓ | Cursor to continue pulling from | `129` |

<a id="schema-trip"></a>
### Schema: Trip

A trip aggregate root.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ |  |  |
| `title` | `str` | ✓ | 1-120 | `Kyoto in Spring` |
| `description` | `str?` |  | <= 2000 | `Temples, food and hanami.` |
| `destinationName` | `str` | ✓ | Nonblank | `Kyoto, Japan` |
| `destinationLat` | `num?` |  | -90..90 | `35.0116` |
| `destinationLng` | `num?` |  | -180..180 | `135.7681` |
| `coverImageUrl` | `url?` |  |  |  |
| `startDate` | `date` | ✓ |  | `2027-04-12` |
| `endDate` | `date` | ✓ | >= startDate, span <= 180 days | `2027-04-19` |
| `timezone` | `tz` | ✓ | IANA; destination zone used for item times | `Asia/Tokyo` |
| `baseCurrency` | `cur` | ✓ | Ledger and budget currency; immutable once an expense exists | `USD` |
| `archivedAt` | `dt?` |  |  |  |
| `myRole` | `enum(owner,editor,viewer)` | ✓ | Caller's role | `owner` |
| `memberCount` | `int` | ✓ |  | `3` |
| `version` | `int` | ✓ | Optimistic-concurrency version | `4` |
| `createdAt` | `dt` | ✓ |  | `2027-01-05T09:30:00Z` |
| `updatedAt` | `dt` | ✓ |  | `2027-01-06T11:00:00Z` |

<a id="schema-member"></a>
### Schema: Member

A trip participant (real user or placeholder).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ | Member id (not user id) |  |
| `kind` | `enum(user,placeholder)` | ✓ |  | `user` |
| `userId` | `uuid?` |  | Null for placeholders |  |
| `displayName` | `str` | ✓ |  | `Amr` |
| `role` | `enum(owner,editor,viewer)` | ✓ |  | `owner` |
| `colorToken` | `str` | ✓ | Design-system member colour token | `member-1` |
| `avatarUrl` | `url?` |  |  |  |
| `joinedAt` | `dt` | ✓ |  | `2027-01-05T09:30:00Z` |
| `version` | `int` | ✓ |  | `1` |

<a id="schema-syncconflict"></a>
### Schema: SyncConflict

A conflict requiring a decision.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ |  |  |
| `tripId` | `uuid` | ✓ |  |  |
| `entityType` | `enum(trip,member,saved_place,itinerary_item,budget_line,expense,settlement,booking,document,note,checklist,checklist_item)` | ✓ |  | `note` |
| `entityId` | `uuid` | ✓ |  |  |
| `baseVersion` | `int` | ✓ |  | `2` |
| `serverVersion` | `int` | ✓ |  | `4` |
| `conflictingFields` | `[str]` | ✓ |  | `body` |
| `clientPatch` | `json` | ✓ |  | `{"body":"My version"}` |
| `serverState` | `json` | ✓ |  |  |
| `status` | `enum(open,resolved,dismissed)` | ✓ |  | `open` |
| `createdAt` | `dt` | ✓ |  | `2027-04-13T02:11:10Z` |

<a id="schema-conflictresolution"></a>
### Schema: ConflictResolution

Decision for an open conflict.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `resolution` | `enum(keep_mine,keep_theirs,merged)` | ✓ |  | `merged` |
| `mergedPatch` | `json` |  | Required for merged: final field values | `{"body":"Merged text"}` |

### Local Sprint 6 release boundary

The five routes are implemented for trips and planner data. Push supports trip create, update and delete, itinerary create, update, move, delete and restore, and saved-place create. Other domain writes remain gated. A duplicate can carry the original conflictId or errorCode. Inspect these before treating a duplicate as accepted. An ENTITY_DELETED rejection includes the tombstone version for restore. Read conflictingFields from the caller's open conflict list. A successful resolution may itself return a new conflict. A snapshot exposes only id, deletedAt and version for deleted stops.

## Local Sprint 7 extension

The expense entity uses create, update, delete and restore through the ledger mutation service. Snapshots include entities.expense. Deleted entries in sync carry only id, version and deletedAt. A provisional payer or split ID is never valid on the wire. Use the confirmed trip member UUID. Money conflicts return the server expense and original client patch for review.

## Sprint 8 payments

Settlement creates carry SettlementCreate with a client ID and expectedCurrency. A transition is an update with a base version and a decision of confirm, reject or cancel. The same trip lock, permissions and version check apply to REST and replay. Conflicting decisions are rejected and the client pulls authoritative status. Payment records are never field-merged. Snapshot entities.settlement contains the history.
