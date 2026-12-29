# API Contract — Checklists

> Sprint 10 local behavior · Items reference a checklist within the same trip. Validate active membership on assignment and use version preconditions for edits.

> **Status:** Proposed (Phase 1) · **Contract:** `openapi.yaml` · Release indicates earliest use. Apply the SRS §1.4 feature limits on shared operations · **Conventions:** see [API_Standards.md](API_Standards.md).

Base URL: `/v1`. Authentication: `Authorization: Bearer <access token>` unless marked *public*. Errors are `application/problem+json` ([Problem](API_Standards.md#9-error-catalogue)). Minimum access levels: **public** (no token), **user** (authenticated), **viewer / editor / owner** (active trip membership with at least that role).

> This contract covers **Checklists, Notes and trip-content Search** (the planner module).

## Operations summary

| operationId | Method | Path | Min access | Release |
|---|---|---|---|---|
| [`listChecklists`](#listchecklists) | GET | `/v1/trips/{tripId}/checklists` | viewer | R3 |
| [`createChecklist`](#createchecklist) | POST | `/v1/trips/{tripId}/checklists` | editor | R3 |
| [`updateChecklist`](#updatechecklist) | PATCH | `/v1/trips/{tripId}/checklists/{checklistId}` | editor | R4+ |
| [`deleteChecklist`](#deletechecklist) | DELETE | `/v1/trips/{tripId}/checklists/{checklistId}` | editor | R3 |
| [`createChecklistItem`](#createchecklistitem) | POST | `/v1/trips/{tripId}/checklists/{checklistId}/items` | editor | R3 |
| [`updateChecklistItem`](#updatechecklistitem) | PATCH | `/v1/trips/{tripId}/checklists/{checklistId}/items/{itemId}` | editor | R3 |
| [`deleteChecklistItem`](#deletechecklistitem) | DELETE | `/v1/trips/{tripId}/checklists/{checklistId}/items/{itemId}` | editor | R3 |
| [`listNotes`](#listnotes) | GET | `/v1/trips/{tripId}/notes` | viewer | R3 |
| [`createNote`](#createnote) | POST | `/v1/trips/{tripId}/notes` | editor | R3 |
| [`updateNote`](#updatenote) | PATCH | `/v1/trips/{tripId}/notes/{noteId}` | editor | R3 |
| [`deleteNote`](#deletenote) | DELETE | `/v1/trips/{tripId}/notes/{noteId}` | editor | R3 |
| [`searchTrip`](#searchtrip) | POST | `/v1/trips/{tripId}/search` | viewer | R4+ |

## listChecklists

**GET `/v1/trips/{tripId}/checklists`** — List checklists with items

Access: **viewer** · Success: **200** · Release: R3

**Response 200:** [Checklist](#schema-checklist) list

```json
{
  "data": [
    {
      "id": "018f3c2a-0000-7000-8000-000000000141",
      "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
      "title": "Packing",
      "kind": "packing",
      "position": "a0",
      "items": [
        {
          "id": "018f3c2a-0000-7000-8000-000000000151",
          "checklistId": "018f3c2a-0000-7000-8000-000000000141",
          "text": "Passport",
          "isChecked": false,
          "checkedByMemberId": null,
          "checkedAt": null,
          "assigneeMemberId": "018f3c2a-0000-7000-8000-0000000000c1",
          "position": "a0",
          "version": 1
        }
      ],
      "progress": {
        "done": 3,
        "total": 12
      },
      "version": 1
    }
  ]
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## createChecklist

**POST `/v1/trips/{tripId}/checklists`** — Create a checklist

Access: **editor** · Success: **201** · Release: R3

**Request body:** [ChecklistCreate](#schema-checklistcreate)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000141",
  "title": "Packing",
  "kind": "packing"
}
```

**Response 201:** [Checklist](#schema-checklist)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000141",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "title": "Packing",
  "kind": "packing",
  "position": "a0",
  "items": [
    {
      "id": "018f3c2a-0000-7000-8000-000000000151",
      "checklistId": "018f3c2a-0000-7000-8000-000000000141",
      "text": "Passport",
      "isChecked": false,
      "checkedByMemberId": null,
      "checkedAt": null,
      "assigneeMemberId": "018f3c2a-0000-7000-8000-0000000000c1",
      "position": "a0",
      "version": 1
    }
  ],
  "progress": {
    "done": 3,
    "total": 12
  },
  "version": 1
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `kind`: default custom

## updateChecklist

**PATCH `/v1/trips/{tripId}/checklists/{checklistId}`** — Update a checklist

Access: **editor** · Success: **200** · Release: R4+

**Request body:** [ChecklistUpdate](#schema-checklistupdate)

```json
{
  "title": "Packing (carry-on)",
  "position": "a1"
}
```

**Response 200:** [Checklist](#schema-checklist)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000141",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "title": "Packing",
  "kind": "packing",
  "position": "a0",
  "items": [
    {
      "id": "018f3c2a-0000-7000-8000-000000000151",
      "checklistId": "018f3c2a-0000-7000-8000-000000000141",
      "text": "Passport",
      "isChecked": false,
      "checkedByMemberId": null,
      "checkedAt": null,
      "assigneeMemberId": "018f3c2a-0000-7000-8000-0000000000c1",
      "position": "a0",
      "version": 1
    }
  ],
  "progress": {
    "done": 3,
    "total": 12
  },
  "version": 1
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VERSION_CONFLICT` | 409 | If-Match version is stale; response carries the current entity. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `PRECONDITION_REQUIRED` | 428 | If-Match header is required for this operation. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `position`: Fractional key

## deleteChecklist

**DELETE `/v1/trips/{tripId}/checklists/{checklistId}`** — Delete a checklist

Access: **editor** · Success: **204** · Release: R3

**Response 204:** no body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VERSION_CONFLICT` | 409 | If-Match version is stale; response carries the current entity. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `PRECONDITION_REQUIRED` | 428 | If-Match header is required for this operation. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## createChecklistItem

**POST `/v1/trips/{tripId}/checklists/{checklistId}/items`** — Add an item

Access: **editor** · Success: **201** · Release: R3

**Request body:** [ChecklistItemCreate](#schema-checklistitemcreate)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000151",
  "text": "Passport",
  "assigneeMemberId": "018f3c2a-0000-7000-8000-0000000000c1"
}
```

**Response 201:** [ChecklistItem](#schema-checklistitem)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000151",
  "checklistId": "018f3c2a-0000-7000-8000-000000000141",
  "text": "Passport",
  "isChecked": false,
  "checkedByMemberId": null,
  "checkedAt": null,
  "assigneeMemberId": "018f3c2a-0000-7000-8000-0000000000c1",
  "position": "a0",
  "version": 1
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `afterItemId`: Default append

## updateChecklistItem

**PATCH `/v1/trips/{tripId}/checklists/{checklistId}/items/{itemId}`** — Update/check an item

Access: **editor** · Success: **200** · Release: R3

isChecked is last-writer-wins by server order; assignee changes merge field-wise.

**Request body:** [ChecklistItemUpdate](#schema-checklistitemupdate)

```json
{
  "text": "Passport + visa printout",
  "isChecked": true,
  "assigneeMemberId": "018f3c2a-0000-7000-8000-0000000000c2",
  "position": "a1"
}
```

**Response 200:** [ChecklistItem](#schema-checklistitem)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000151",
  "checklistId": "018f3c2a-0000-7000-8000-000000000141",
  "text": "Passport",
  "isChecked": false,
  "checkedByMemberId": null,
  "checkedAt": null,
  "assigneeMemberId": "018f3c2a-0000-7000-8000-0000000000c1",
  "position": "a0",
  "version": 1
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VERSION_CONFLICT` | 409 | If-Match version is stale; response carries the current entity. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `PRECONDITION_REQUIRED` | 428 | If-Match header is required for this operation. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## deleteChecklistItem

**DELETE `/v1/trips/{tripId}/checklists/{checklistId}/items/{itemId}`** — Delete an item

Access: **editor** · Success: **204** · Release: R3

**Response 204:** no body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VERSION_CONFLICT` | 409 | If-Match version is stale; response carries the current entity. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `PRECONDITION_REQUIRED` | 428 | If-Match header is required for this operation. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## listNotes

**GET `/v1/trips/{tripId}/notes`** — List notes

Access: **viewer** · Success: **200** · Release: R3

**Response 200:** [Note](#schema-note) list

```json
{
  "data": [
    {
      "id": "018f3c2a-0000-7000-8000-000000000161",
      "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
      "title": "Visa and entry notes",
      "body": "Remember Visit Japan Web.",
      "pinned": false,
      "version": 1,
      "updatedAt": "2027-01-09T09:00:00Z"
    }
  ],
  "page": {
    "nextCursor": null,
    "limit": 25
  }
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## createNote

**POST `/v1/trips/{tripId}/notes`** — Create a note

Access: **editor** · Success: **201** · Release: R3

**Request body:** [NoteCreate](#schema-notecreate)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000161",
  "title": "Visa and entry notes",
  "body": "Remember Visit Japan Web.",
  "pinned": false
}
```

**Response 201:** [Note](#schema-note)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000161",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "title": "Visa and entry notes",
  "body": "Remember Visit Japan Web.",
  "pinned": false,
  "version": 1,
  "updatedAt": "2027-01-09T09:00:00Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## updateNote

**PATCH `/v1/trips/{tripId}/notes/{noteId}`** — Update a note

Access: **editor** · Success: **200** · Release: R3

Concurrent edits to body produce a manual conflict (diff view).

**Request body:** [NoteUpdate](#schema-noteupdate)

```json
{
  "title": "Visa and entry notes",
  "body": "Updated text",
  "pinned": true
}
```

**Response 200:** [Note](#schema-note)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000161",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "title": "Visa and entry notes",
  "body": "Remember Visit Japan Web.",
  "pinned": false,
  "version": 1,
  "updatedAt": "2027-01-09T09:00:00Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VERSION_CONFLICT` | 409 | If-Match version is stale; response carries the current entity. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `PRECONDITION_REQUIRED` | 428 | If-Match header is required for this operation. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## deleteNote

**DELETE `/v1/trips/{tripId}/notes/{noteId}`** — Delete a note

Access: **editor** · Success: **204** · Release: R3

**Response 204:** no body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VERSION_CONFLICT` | 409 | If-Match version is stale; response carries the current entity. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `PRECONDITION_REQUIRED` | 428 | If-Match header is required for this operation. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## searchTrip

**POST `/v1/trips/{tripId}/search`** — Search trip content (keyword; semantic when AI enabled)

Access: **viewer** · Success: **200** · Release: R4+

mode=auto silently falls back to keyword search if AI is disabled or unavailable.

**Request body:** [SearchRequest](#schema-searchrequest)

```json
{
  "q": "ramen",
  "mode": "auto",
  "entityTypes": [
    "saved_place"
  ],
  "limit": 20
}
```

**Response 200:** [SearchResult](#schema-searchresult) list

```json
{
  "data": [
    {
      "entityType": "saved_place",
      "entityId": "018f3c2a-0000-7000-8000-0000000000e1",
      "title": "Ichiran Kyoto",
      "snippet": "...tonkotsu ramen...",
      "score": 0.82,
      "matchedBy": "keyword"
    }
  ]
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `AI_UNAVAILABLE` | 503 | Provider unavailable; core features unaffected. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `q`: 1-200 chars; `mode`: auto = semantic if AI enabled else keyword; `entityTypes`: default all; `limit`: 1-50, default 20

---
## Schemas

<a id="schema-checklist"></a>
### Schema: Checklist

A packing list, to-do list or custom list.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ |  |  |
| `tripId` | `uuid` | ✓ |  |  |
| `title` | `str` | ✓ |  | `Packing` |
| `kind` | `enum(packing,todo,custom)` | ✓ |  | `packing` |
| `position` | `str` | ✓ |  | `a0` |
| `items` | `[→ ChecklistItem]` | ✓ | Active items in position order |  |
| `progress` | `→ Progress` | ✓ |  |  |
| `version` | `int` | ✓ |  | `1` |

<a id="schema-checklistitem"></a>
### Schema: ChecklistItem

One checklist entry.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ |  |  |
| `checklistId` | `uuid` | ✓ |  |  |
| `text` | `str` | ✓ | 1-300 | `Passport` |
| `isChecked` | `bool` | ✓ |  | `false` |
| `checkedByMemberId` | `uuid?` |  |  |  |
| `checkedAt` | `dt?` |  |  |  |
| `assigneeMemberId` | `uuid?` |  |  |  |
| `position` | `str` | ✓ |  | `a0` |
| `version` | `int` | ✓ |  | `1` |

<a id="schema-progress"></a>
### Schema: Progress

Completion counters.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `done` | `int` | ✓ |  | `3` |
| `total` | `int` | ✓ |  | `12` |

<a id="schema-checklistcreate"></a>
### Schema: ChecklistCreate

Create a checklist.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` |  |  |  |
| `title` | `str` | ✓ |  | `Packing` |
| `kind` | `enum(packing,todo,custom)` |  | default custom | `packing` |

<a id="schema-checklistupdate"></a>
### Schema: ChecklistUpdate

Partial update; requires If-Match.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `title` | `str` |  |  | `Packing (carry-on)` |
| `position` | `str` |  | Fractional key | `a1` |

<a id="schema-checklistitemcreate"></a>
### Schema: ChecklistItemCreate

Add an item.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` |  |  |  |
| `text` | `str` | ✓ |  | `Passport` |
| `assigneeMemberId` | `uuid` |  |  |  |
| `afterItemId` | `uuid` |  | Default append |  |

<a id="schema-checklistitemupdate"></a>
### Schema: ChecklistItemUpdate

Partial update; requires If-Match.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `text` | `str` |  |  | `Passport + visa printout` |
| `isChecked` | `bool` |  |  | `true` |
| `assigneeMemberId` | `uuid?` |  |  |  |
| `position` | `str` |  |  | `a1` |

<a id="schema-note"></a>
### Schema: Note

Markdown trip note.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ |  |  |
| `tripId` | `uuid` | ✓ |  |  |
| `title` | `str` | ✓ |  | `Visa and entry notes` |
| `body` | `str` | ✓ | Markdown, <= 50000 chars | `Remember Visit Japan Web.` |
| `pinned` | `bool` | ✓ |  | `false` |
| `version` | `int` | ✓ |  | `1` |
| `updatedAt` | `dt` | ✓ |  | `2027-01-09T09:00:00Z` |

<a id="schema-notecreate"></a>
### Schema: NoteCreate

Create a note.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` |  | Optional client UUIDv7 |  |
| `title` | `str` | ✓ |  | `Visa and entry notes` |
| `body` | `str` |  |  | `Remember Visit Japan Web.` |
| `pinned` | `bool` |  |  | `false` |

<a id="schema-noteupdate"></a>
### Schema: NoteUpdate

Partial update; requires If-Match.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `title` | `str` |  |  | `Visa and entry notes` |
| `body` | `str` |  |  | `Updated text` |
| `pinned` | `bool` |  |  | `true` |

<a id="schema-searchrequest"></a>
### Schema: SearchRequest

Search trip content.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `q` | `str` | ✓ | 1-200 chars | `ramen` |
| `mode` | `enum(keyword,semantic,auto)` |  | auto = semantic if AI enabled else keyword | `auto` |
| `entityTypes` | `[enum(saved_place,itinerary_item,note,booking)]` |  | default all | `saved_place` |
| `limit` | `int` |  | 1-50, default 20 | `20` |

<a id="schema-searchresult"></a>
### Schema: SearchResult

One hit.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `entityType` | `enum(saved_place,itinerary_item,note,booking)` | ✓ |  | `saved_place` |
| `entityId` | `uuid` | ✓ |  |  |
| `title` | `str` | ✓ |  | `Ichiran Kyoto` |
| `snippet` | `str?` |  |  | `...tonkotsu ramen...` |
| `score` | `num` | ✓ | Normalised 0..1; semantic uses cosine similarity | `0.82` |
| `matchedBy` | `enum(keyword,semantic)` | ✓ |  | `keyword` |
