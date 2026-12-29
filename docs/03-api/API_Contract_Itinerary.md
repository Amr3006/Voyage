# API Contract — Itinerary

> Sprint 10 local behavior · GET /trips/{tripId}/itinerary/days/{date}/route returns a precision-six polyline through located stops and estimated totals. Geometry is direct for all three modes.

> **Status:** Proposed (Phase 1) · **Contract:** `openapi.yaml` · Release indicates earliest use. Apply the SRS §1.4 feature limits on shared operations · **Conventions:** see [API_Standards.md](API_Standards.md).

Base URL: `/v1`. Authentication: `Authorization: Bearer <access token>` unless marked *public*. Errors are `application/problem+json` ([Problem](API_Standards.md#9-error-catalogue)). Minimum access levels: **public** (no token), **user** (authenticated), **viewer / editor / owner** (active trip membership with at least that role).

The local R1 implementation supports the seven item operations. Use If-Match on edits, moves and deletes. The server assigns fractional keys under the trip lock. Lists accept cursor and limit. Only editors and owners can include tombstones. Restore retains position and sends an entry to Ideas if the original date is now outside the trip. Bookings stay deferred.

## Operations summary

| operationId | Method | Path | Min access | Release |
|---|---|---|---|---|
| [`listItineraryItems`](#listitineraryitems) | GET | `/v1/trips/{tripId}/itinerary-items` | viewer | R1 |
| [`createItineraryItem`](#createitineraryitem) | POST | `/v1/trips/{tripId}/itinerary-items` | editor | R1 |
| [`getItineraryItem`](#getitineraryitem) | GET | `/v1/trips/{tripId}/itinerary-items/{itemId}` | viewer | R1 |
| [`updateItineraryItem`](#updateitineraryitem) | PATCH | `/v1/trips/{tripId}/itinerary-items/{itemId}` | editor | R1 |
| [`moveItineraryItem`](#moveitineraryitem) | POST | `/v1/trips/{tripId}/itinerary-items/{itemId}/move` | editor | R1 |
| [`deleteItineraryItem`](#deleteitineraryitem) | DELETE | `/v1/trips/{tripId}/itinerary-items/{itemId}` | editor | R1 |
| [`restoreItineraryItem`](#restoreitineraryitem) | POST | `/v1/trips/{tripId}/itinerary-items/{itemId}/restore` | editor | R1 |
| [`applyDayOrder`](#applydayorder) | PUT | `/v1/trips/{tripId}/itinerary/days/{date}/order` | editor | R4+ |
| [`optimizeDay`](#optimizeday) | POST | `/v1/trips/{tripId}/itinerary/optimize` | editor | R4+ |
| [`getDayRoute`](#getdayroute) | GET | `/v1/trips/{tripId}/itinerary/days/{date}/route` | viewer | R3 |
| [`exportCalendar`](#exportcalendar) | GET | `/v1/trips/{tripId}/calendar.ics` | viewer | R4+ |

## listItineraryItems

**GET `/v1/trips/{tripId}/itinerary-items`** — List items

Access: **viewer** · Success: **200** · Release: R1

**Parameters**

| Name | Type | Notes |
|---|---|---|
| `dayDate` | date | filter to a day |
| `unscheduled` | bool | only Ideas bucket |
| `includeDeleted` | bool | tombstones (editors) |

**Response 200:** [ItineraryItem](#schema-itineraryitem) list

```json
{
  "data": [
    {
      "id": "018f3c2a-0000-7000-8000-0000000000d1",
      "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
      "dayDate": "2027-04-13",
      "position": "a0",
      "itemType": "activity",
      "title": "Fushimi Inari Taisha",
      "notes": "Go early to avoid crowds.",
      "startTime": "08:30",
      "endTime": "10:30",
      "durationMinutes": 120,
      "savedPlaceId": "018f3c2a-0000-7000-8000-0000000000e1",
      "locationName": "Fushimi Inari Taisha",
      "lat": 34.9671,
      "lng": 135.7727,
      "bookingId": null,
      "costEstimate": null,
      "version": 3,
      "updatedAt": "2027-01-06T10:00:00Z",
      "deletedAt": null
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

## createItineraryItem

**POST `/v1/trips/{tripId}/itinerary-items`** — Create an item

Access: **editor** · Success: **201** · Release: R1

**Request body:** [ItineraryItemCreate](#schema-itineraryitemcreate)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000d1",
  "dayDate": "2027-04-13",
  "itemType": "activity",
  "title": "Fushimi Inari Taisha",
  "notes": "Go early.",
  "startTime": "08:30",
  "endTime": "10:30",
  "durationMinutes": 120,
  "savedPlaceId": "018f3c2a-0000-7000-8000-0000000000e1",
  "locationName": "Fushimi Inari Taisha",
  "lat": 34.9671,
  "lng": 135.7727
}
```

**Response 201:** [ItineraryItem](#schema-itineraryitem)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000d1",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "dayDate": "2027-04-13",
  "position": "a0",
  "itemType": "activity",
  "title": "Fushimi Inari Taisha",
  "notes": "Go early to avoid crowds.",
  "startTime": "08:30",
  "endTime": "10:30",
  "durationMinutes": 120,
  "savedPlaceId": "018f3c2a-0000-7000-8000-0000000000e1",
  "locationName": "Fushimi Inari Taisha",
  "lat": 34.9671,
  "lng": 135.7727,
  "bookingId": null,
  "costEstimate": null,
  "version": 3,
  "updatedAt": "2027-01-06T10:00:00Z",
  "deletedAt": null
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `TRIP_ARCHIVED` | 409 | Archived trips are read-only; unarchive first. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `beforeItemId`: Insert before this item (same day); `afterItemId`: Insert after this item (same day); default append; `itemType`: default activity

## getItineraryItem

**GET `/v1/trips/{tripId}/itinerary-items/{itemId}`** — Get an item

Access: **viewer** · Success: **200** · Release: R1

**Response 200:** [ItineraryItem](#schema-itineraryitem)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000d1",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "dayDate": "2027-04-13",
  "position": "a0",
  "itemType": "activity",
  "title": "Fushimi Inari Taisha",
  "notes": "Go early to avoid crowds.",
  "startTime": "08:30",
  "endTime": "10:30",
  "durationMinutes": 120,
  "savedPlaceId": "018f3c2a-0000-7000-8000-0000000000e1",
  "locationName": "Fushimi Inari Taisha",
  "lat": 34.9671,
  "lng": 135.7727,
  "bookingId": null,
  "costEstimate": null,
  "version": 3,
  "updatedAt": "2027-01-06T10:00:00Z",
  "deletedAt": null
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## updateItineraryItem

**PATCH `/v1/trips/{tripId}/itinerary-items/{itemId}`** — Update an item

Access: **editor** · Success: **200** · Release: R1

Disjoint-field concurrent edits are auto-merged server-side (see Conflict_Resolution).

**Request body:** [ItineraryItemUpdate](#schema-itineraryitemupdate)

```json
{
  "title": "Fushimi Inari (sunrise)",
  "notes": null,
  "itemType": "activity",
  "startTime": "06:30",
  "endTime": "09:00",
  "durationMinutes": 150,
  "savedPlaceId": "018f3c2a-0000-7000-8000-0000000000e1",
  "locationName": null,
  "lat": null,
  "lng": null,
  "bookingId": null,
  "costEstimate": null
}
```

**Response 200:** [ItineraryItem](#schema-itineraryitem)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000d1",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "dayDate": "2027-04-13",
  "position": "a0",
  "itemType": "activity",
  "title": "Fushimi Inari Taisha",
  "notes": "Go early to avoid crowds.",
  "startTime": "08:30",
  "endTime": "10:30",
  "durationMinutes": 120,
  "savedPlaceId": "018f3c2a-0000-7000-8000-0000000000e1",
  "locationName": "Fushimi Inari Taisha",
  "lat": 34.9671,
  "lng": 135.7727,
  "bookingId": null,
  "costEstimate": null,
  "version": 3,
  "updatedAt": "2027-01-06T10:00:00Z",
  "deletedAt": null
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `VERSION_CONFLICT` | 409 | If-Match version is stale; response carries the current entity. |
| `ENTITY_DELETED` | 409 | Entity was deleted concurrently; use restore or discard. |
| `PRECONDITION_REQUIRED` | 428 | If-Match header is required for this operation. |
| `TRIP_ARCHIVED` | 409 | Archived trips are read-only; unarchive first. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## moveItineraryItem

**POST `/v1/trips/{tripId}/itinerary-items/{itemId}/move`** — Move/reorder an item

Access: **editor** · Success: **200** · Release: R1

Server derives the fractional-index key between neighbours; concurrent moves never collide.

**Request body:** [ItemMove](#schema-itemmove)

```json
{
  "dayDate": "2027-04-13",
  "afterItemId": "018f3c2a-0000-7000-8000-0000000000d2",
  "beforeItemId": null
}
```

**Response 200:** [ItineraryItem](#schema-itineraryitem)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000d1",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "dayDate": "2027-04-13",
  "position": "a0",
  "itemType": "activity",
  "title": "Fushimi Inari Taisha",
  "notes": "Go early to avoid crowds.",
  "startTime": "08:30",
  "endTime": "10:30",
  "durationMinutes": 120,
  "savedPlaceId": "018f3c2a-0000-7000-8000-0000000000e1",
  "locationName": "Fushimi Inari Taisha",
  "lat": 34.9671,
  "lng": 135.7727,
  "bookingId": null,
  "costEstimate": null,
  "version": 3,
  "updatedAt": "2027-01-06T10:00:00Z",
  "deletedAt": null
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `VERSION_CONFLICT` | 409 | If-Match version is stale; response carries the current entity. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `PRECONDITION_REQUIRED` | 428 | If-Match header is required for this operation. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `dayDate`: Target day; null = Ideas bucket; `afterItemId`: Place after this item; null with beforeItemId null = first; `beforeItemId`: Place before this item

## deleteItineraryItem

**DELETE `/v1/trips/{tripId}/itinerary-items/{itemId}`** — Delete (tombstone) an item

Access: **editor** · Success: **204** · Release: R1

**Response 204:** no body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VERSION_CONFLICT` | 409 | If-Match version is stale; response carries the current entity. |
| `PRECONDITION_REQUIRED` | 428 | If-Match header is required for this operation. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## restoreItineraryItem

**POST `/v1/trips/{tripId}/itinerary-items/{itemId}/restore`** — Restore a deleted item (30 days)

Access: **editor** · Success: **200** · Release: R1

**Response 200:** [ItineraryItem](#schema-itineraryitem)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000d1",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "dayDate": "2027-04-13",
  "position": "a0",
  "itemType": "activity",
  "title": "Fushimi Inari Taisha",
  "notes": "Go early to avoid crowds.",
  "startTime": "08:30",
  "endTime": "10:30",
  "durationMinutes": 120,
  "savedPlaceId": "018f3c2a-0000-7000-8000-0000000000e1",
  "locationName": "Fushimi Inari Taisha",
  "lat": 34.9671,
  "lng": 135.7727,
  "bookingId": null,
  "costEstimate": null,
  "version": 3,
  "updatedAt": "2027-01-06T10:00:00Z",
  "deletedAt": null
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## applyDayOrder

**PUT `/v1/trips/{tripId}/itinerary/days/{date}/order`** — Apply a full ordering to a day

Access: **editor** · Success: **200** · Release: R4+

Fails with VERSION_CONFLICT if the day's item set changed since the client read it.

**Request body:** [DayOrder](#schema-dayorder)

```json
{
  "orderedItemIds": ["018f3c2a-0000-7000-8000-0000000000d1"]
}
```

**Response 200:** [ItineraryItem](#schema-itineraryitem) list

```json
{
  "data": [
    {
      "id": "018f3c2a-0000-7000-8000-0000000000d1",
      "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
      "dayDate": "2027-04-13",
      "position": "a0",
      "itemType": "activity",
      "title": "Fushimi Inari Taisha",
      "notes": "Go early to avoid crowds.",
      "startTime": "08:30",
      "endTime": "10:30",
      "durationMinutes": 120,
      "savedPlaceId": "018f3c2a-0000-7000-8000-0000000000e1",
      "locationName": "Fushimi Inari Taisha",
      "lat": 34.9671,
      "lng": 135.7727,
      "bookingId": null,
      "costEstimate": null,
      "version": 3,
      "updatedAt": "2027-01-06T10:00:00Z",
      "deletedAt": null
    }
  ]
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `VERSION_CONFLICT` | 409 | If-Match version is stale; response carries the current entity. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `orderedItemIds`: Must be exactly the active items of that day

## optimizeDay

**POST `/v1/trips/{tripId}/itinerary/optimize`** — Suggest a shorter day route (deterministic, non-AI)

Access: **editor** · Success: **200** · Release: R4+

Nearest-neighbour + 2-opt over a routing duration matrix. Never mutates data.

**Request body:** [OptimizeRequest](#schema-optimizerequest)

```json
{
  "dayDate": "2027-04-13",
  "mode": "walking",
  "startFrom": "first_item"
}
```

**Response 200:** [OptimizeResult](#schema-optimizeresult)

```json
{
  "dayDate": "2027-04-13",
  "orderedItemIds": ["018f3c2a-0000-7000-8000-0000000000d1"],
  "before": {
    "distanceMeters": 9800,
    "durationSeconds": 7400
  },
  "after": {
    "distanceMeters": 8400,
    "durationSeconds": 6300
  },
  "warnings": []
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `PROVIDER_UNAVAILABLE` | 503 | Geocoding, routing or FX provider is unavailable. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `fixedItemIds`: Items with fixed times keep their relative order; `startFrom`: default first_item

## getDayRoute

**GET `/v1/trips/{tripId}/itinerary/days/{date}/route`** — Route through a day's located items

Access: **viewer** · Success: **200** · Release: R3

**Parameters**

| Name | Type | Notes |
|---|---|---|
| `mode` | enum(walking,cycling,driving) | default walking |

**Response 200:** [RouteResult](#schema-routeresult)

```json
{
  "mode": "walking",
  "distanceMeters": 8400,
  "durationSeconds": 6300,
  "legs": [
    {
      "distanceMeters": 3200,
      "durationSeconds": 2400
    }
  ],
  "geometry": "_p~iF~ps",
  "attribution": "Routing by OpenRouteService / OSM contributors"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `PROVIDER_UNAVAILABLE` | 503 | Geocoding, routing or FX provider is unavailable. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## exportCalendar

**GET `/v1/trips/{tripId}/calendar.ics`** — Export itinerary as iCalendar

Access: **viewer** · Success: **200** · Release: R4+

**Response:** `text/calendar` body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

---
## Schemas

<a id="schema-itineraryitem"></a>
### Schema: ItineraryItem

One entry on the itinerary timeline.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ |  |  |
| `tripId` | `uuid` | ✓ |  |  |
| `dayDate` | `date?` |  | Null = unscheduled "Ideas" bucket; must lie within trip dates | `2027-04-13` |
| `position` | `str` | ✓ | Fractional-index key, compared bytewise (C collation) | `a0` |
| `itemType` | `enum(activity,meal,transport,lodging,note,other)` | ✓ |  | `activity` |
| `title` | `str` | ✓ | 1-160 | `Fushimi Inari Taisha` |
| `notes` | `str?` |  | <= 5000 | `Go early to avoid crowds.` |
| `startTime` | `time?` |  | Local time in trip timezone, HH:mm | `08:30` |
| `endTime` | `time?` |  | >= startTime | `10:30` |
| `durationMinutes` | `int?` |  | 1-1440 | `120` |
| `savedPlaceId` | `uuid?` |  |  |  |
| `locationName` | `str?` |  |  | `Fushimi Inari Taisha` |
| `lat` | `num?` |  | Both or neither | `34.9671` |
| `lng` | `num?` |  |  | `135.7727` |
| `bookingId` | `uuid?` |  |  |  |
| `costEstimate` | `→ Money?` |  | Planning estimate (not an expense) |  |
| `version` | `int` | ✓ |  | `3` |
| `updatedAt` | `dt` | ✓ |  | `2027-01-06T10:00:00Z` |
| `outsideDates` | `bool` | | Moved to Ideas after dates changed | `false` |
| `deletedAt` | `dt?` |  | Tombstone (sync/restore only) |  |

<a id="schema-money"></a>
### Schema: Money

Currency-specific minor-unit money value. amountMinor is a signed integer in the currency's minor unit (JPY exponent 0, USD 2, KWD 3).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `amountMinor` | `int` | ✓ | Integer, | `value` |
| `currency` | `cur` | ✓ | ISO 4217 uppercase; must exist in /meta/config currencies | `USD` |

<a id="schema-itineraryitemcreate"></a>
### Schema: ItineraryItemCreate

Create an item.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` |  | Optional client UUIDv7 |  |
| `dayDate` | `date?` |  |  | `2027-04-13` |
| `beforeItemId` | `uuid` |  | Insert before this item (same day) |  |
| `afterItemId` | `uuid` |  | Insert after this item (same day); default append |  |
| `itemType` | `enum(activity,meal,transport,lodging,note,other)` |  | default activity | `activity` |
| `title` | `str` | ✓ |  | `Fushimi Inari Taisha` |
| `notes` | `str` |  |  | `Go early.` |
| `startTime` | `time` |  |  | `08:30` |
| `endTime` | `time` |  |  | `10:30` |
| `durationMinutes` | `int` |  |  | `120` |
| `savedPlaceId` | `uuid` |  |  |  |
| `locationName` | `str` |  |  | `Fushimi Inari Taisha` |
| `lat` | `num` |  |  | `34.9671` |
| `lng` | `num` |  |  | `135.7727` |
| `bookingId` | `uuid` |  |  |  |
| `costEstimate` | `→ Money` |  |  |  |

<a id="schema-itineraryitemupdate"></a>
### Schema: ItineraryItemUpdate

Partial update; requires If-Match. Position changes use the move endpoint.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `title` | `str` |  |  | `Fushimi Inari (sunrise)` |
| `notes` | `str?` |  |  |  |
| `itemType` | `enum(activity,meal,transport,lodging,note,other)` |  |  | `activity` |
| `startTime` | `time?` |  |  | `06:30` |
| `endTime` | `time?` |  |  | `09:00` |
| `durationMinutes` | `int?` |  |  | `150` |
| `savedPlaceId` | `uuid?` |  |  |  |
| `locationName` | `str?` |  |  |  |
| `lat` | `num?` |  |  |  |
| `lng` | `num?` |  |  |  |
| `bookingId` | `uuid?` |  |  |  |
| `costEstimate` | `→ Money?` |  |  |  |

<a id="schema-itemmove"></a>
### Schema: ItemMove

Move an item to a day/position. The server computes the fractional key.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `dayDate` | `date?` |  | Target day; null = Ideas bucket | `2027-04-13` |
| `afterItemId` | `uuid?` |  | Place after this item; null with beforeItemId null = first |  |
| `beforeItemId` | `uuid?` |  | Place before this item |  |

<a id="schema-dayorder"></a>
### Schema: DayOrder

Apply a full ordering for one day (used to apply an optimizer result).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `orderedItemIds` | `[uuid]` | ✓ | Must be exactly the active items of that day |  |

<a id="schema-optimizerequest"></a>
### Schema: OptimizeRequest

Deterministic (non-AI) day-route optimization.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `dayDate` | `date` | ✓ |  | `2027-04-13` |
| `mode` | `enum(walking,cycling,driving)` | ✓ |  | `walking` |
| `fixedItemIds` | `[uuid]` |  | Items with fixed times keep their relative order |  |
| `startFrom` | `enum(first_item,lodging)` |  | default first_item | `first_item` |

<a id="schema-optimizeresult"></a>
### Schema: OptimizeResult

Suggested ordering; nothing is changed until applied.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `dayDate` | `date` | ✓ |  | `2027-04-13` |
| `orderedItemIds` | `[uuid]` | ✓ |  |  |
| `before` | `→ RouteSummary` | ✓ |  |  |
| `after` | `→ RouteSummary` | ✓ |  |  |
| `warnings` | `[str]` | ✓ | e.g. fixed-time conflicts |  |

<a id="schema-routesummary"></a>
### Schema: RouteSummary

Total distance and duration of an ordered route.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `distanceMeters` | `int` | ✓ |  | `8400` |
| `durationSeconds` | `int` | ✓ |  | `6300` |

<a id="schema-routeresult"></a>
### Schema: RouteResult

Routing provider result (cached server-side by waypoint hash).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `mode` | `enum(walking,cycling,driving)` | ✓ |  | `walking` |
| `distanceMeters` | `int` | ✓ |  | `8400` |
| `durationSeconds` | `int` | ✓ |  | `6300` |
| `legs` | `[→ RouteLeg]` | ✓ |  |  |
| `geometry` | `str` | ✓ | Encoded polyline (precision 6) | `_p~iF~ps` |
| `attribution` | `str` | ✓ | Provider attribution text | `Routing by OpenRouteService / OSM contributors` |

<a id="schema-routeleg"></a>
### Schema: RouteLeg

One leg between consecutive waypoints.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `distanceMeters` | `int` | ✓ |  | `1200` |
| `durationSeconds` | `int` | ✓ |  | `900` |
