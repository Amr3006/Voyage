# API Contract — Trips

> **Status:** Proposed (Phase 1) · **Contract:** `openapi.yaml` · Release indicates earliest use. Apply the SRS §1.4 feature limits on shared operations · **Conventions:** see [API_Standards.md](API_Standards.md).

Base URL: `/v1`. Authentication: `Authorization: Bearer <access token>` unless marked *public*. Errors are `application/problem+json` ([Problem](API_Standards.md#9-error-catalogue)). Minimum access levels: **public** (no token), **user** (authenticated), **viewer / editor / owner** (active trip membership with at least that role).

## Operations summary

| operationId | Method | Path | Min access | Release |
|---|---|---|---|---|
| [`listTrips`](#listtrips) | GET | `/v1/trips` | user | R1 |
| [`createTrip`](#createtrip) | POST | `/v1/trips` | user | R1 |
| [`getTrip`](#gettrip) | GET | `/v1/trips/{tripId}` | viewer | R1 |
| [`updateTrip`](#updatetrip) | PATCH | `/v1/trips/{tripId}` | editor | R1 |
| [`deleteTrip`](#deletetrip) | DELETE | `/v1/trips/{tripId}` | owner | R1 |
| [`archiveTrip`](#archivetrip) | POST | `/v1/trips/{tripId}/archive` | owner | R1 |
| [`unarchiveTrip`](#unarchivetrip) | POST | `/v1/trips/{tripId}/unarchive` | owner | R1 |
| [`duplicateTrip`](#duplicatetrip) | POST | `/v1/trips/{tripId}/duplicate` | editor | R4+ |
| [`getTripSummary`](#gettripsummary) | GET | `/v1/trips/{tripId}/summary` | viewer | R1 |

## listTrips

**GET `/v1/trips`** — List the caller's trips

Access: **user** · Success: **200** · Release: R1

**Parameters**

| Name | Type | Notes |
|---|---|---|
| `bucket` | enum(upcoming,ongoing,past,archived,all) | default all |
| `q` | string | title/destination filter |

**Response 200:** [Trip](#schema-trip) list

```json
{
  "data": [
    {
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
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## createTrip

**POST `/v1/trips`** — Create a trip

Access: **user** · Success: **201** · Release: R1

Creating with a client-supplied id is idempotent: replay returns 200 with the existing trip.

**Request body:** [TripCreate](#schema-tripcreate)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000b1",
  "title": "Kyoto in Spring",
  "description": "Temples, food and hanami.",
  "destinationName": "Kyoto, Japan",
  "destinationLat": 35.0116,
  "destinationLng": 135.7681,
  "startDate": "2027-04-12",
  "endDate": "2027-04-19",
  "timezone": "Asia/Tokyo",
  "baseCurrency": "USD"
}
```

**Response 201:** [Trip](#schema-trip)

```json
{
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
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `CURRENCY_UNSUPPORTED` | 422 | Currency is not in the supported ISO 4217 subset. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `title`: 1-120; `description`: <= 2000; `endDate`: >= startDate; <= 180 days span

## getTrip

**GET `/v1/trips/{tripId}`** — Get a trip

Access: **viewer** · Success: **200** · Release: R1

ETag header carries the entity version.

**Response 200:** [Trip](#schema-trip)

```json
{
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
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## updateTrip

**PATCH `/v1/trips/{tripId}`** — Update a trip

Access: **editor** · Success: **200** · Release: R1

Changing dates flags out-of-range items as `outsideTripDates` in the response header `Voyage-Warnings`; items are never auto-deleted.

**Request body:** [TripUpdate](#schema-tripupdate)

```json
{
  "title": "Kyoto in Spring",
  "description": null,
  "destinationName": "Kyoto, Japan",
  "destinationLat": 35.0116,
  "destinationLng": 135.7681,
  "startDate": "2027-04-12",
  "endDate": "2027-04-20",
  "timezone": "Asia/Tokyo",
  "baseCurrency": "USD"
}
```

**Response 200:** [Trip](#schema-trip)

```json
{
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
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `VERSION_CONFLICT` | 409 | If-Match version is stale; response carries the current entity. |
| `BASE_CURRENCY_LOCKED` | 409 | Base currency cannot change once expenses exist. |
| `TRIP_ARCHIVED` | 409 | Archived trips are read-only; unarchive first. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `PRECONDITION_REQUIRED` | 428 | If-Match header is required for this operation. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `baseCurrency`: Rejected with BASE_CURRENCY_LOCKED if expenses exist

## deleteTrip

**DELETE `/v1/trips/{tripId}`** — Soft-delete a trip (30-day retention)

Access: **owner** · Success: **204** · Release: R1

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

## archiveTrip

**POST `/v1/trips/{tripId}/archive`** — Archive a trip (read-only)

Access: **owner** · Success: **200** · Release: R1

**Response 200:** [Trip](#schema-trip)

```json
{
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
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## unarchiveTrip

**POST `/v1/trips/{tripId}/unarchive`** — Unarchive a trip

Access: **owner** · Success: **200** · Release: R1

**Response 200:** [Trip](#schema-trip)

```json
{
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
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## duplicateTrip

**POST `/v1/trips/{tripId}/duplicate`** — Duplicate as a template (no expenses/documents)

Access: **editor** · Success: **201** · Release: R4+

**Request body:** [TripCreate](#schema-tripcreate)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000b1",
  "title": "Kyoto in Spring",
  "description": "Temples, food and hanami.",
  "destinationName": "Kyoto, Japan",
  "destinationLat": 35.0116,
  "destinationLng": 135.7681,
  "startDate": "2027-04-12",
  "endDate": "2027-04-19",
  "timezone": "Asia/Tokyo",
  "baseCurrency": "USD"
}
```

**Response 201:** [Trip](#schema-trip)

```json
{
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

**Validation highlights:** `title`: 1-120; `description`: <= 2000; `endDate`: >= startDate; <= 180 days span

## getTripSummary

**GET `/v1/trips/{tripId}/summary`** — Dashboard summary

Access: **viewer** · Success: **200** · Release: R1

**Response 200:** [TripSummary](#schema-tripsummary) · R1 immediately after creation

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
    "memberCount": 1,
    "version": 1,
    "createdAt": "2027-01-05T09:30:00Z",
    "updatedAt": "2027-01-05T09:30:00Z"
  },
  "itemCount": 0,
  "unscheduledCount": 0
}
```

**Response 200:** [TripSummary](#schema-tripsummary) · R4+ with a budget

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
  "daysUntilStart": 96,
  "itemCount": 18,
  "unscheduledCount": 4,
  "nextItem": null,
  "spent": {
    "amountMinor": 18060,
    "currency": "USD"
  },
  "budget": {
    "amountMinor": 300000,
    "currency": "USD"
  },
  "openBalance": {
    "amountMinor": 2646,
    "currency": "USD"
  },
  "pendingSettlements": 1,
  "openConflicts": 0
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

---
## Schemas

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

<a id="schema-tripcreate"></a>
### Schema: TripCreate

Create a trip. The caller becomes owner.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` |  | Optional client-generated UUIDv7 (offline create) |  |
| `title` | `str` | ✓ | 1-120 | `Kyoto in Spring` |
| `description` | `str` |  | <= 2000 | `Temples, food and hanami.` |
| `destinationName` | `str` | ✓ | Nonblank | `Kyoto, Japan` |
| `destinationLat` | `num` |  |  | `35.0116` |
| `destinationLng` | `num` |  |  | `135.7681` |
| `startDate` | `date` | ✓ |  | `2027-04-12` |
| `endDate` | `date` | ✓ | >= startDate; <= 180 days span | `2027-04-19` |
| `timezone` | `tz` | ✓ |  | `Asia/Tokyo` |
| `baseCurrency` | `cur` | ✓ |  | `USD` |

<a id="schema-tripupdate"></a>
### Schema: TripUpdate

Partial update; requires If-Match.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `title` | `str` |  |  | `Kyoto in Spring` |
| `description` | `str?` |  |  |  |
| `destinationName` | `str` |  | Nonblank if supplied | `Kyoto, Japan` |
| `destinationLat` | `num?` |  |  | `35.0116` |
| `destinationLng` | `num?` |  |  | `135.7681` |
| `startDate` | `date` |  |  | `2027-04-12` |
| `endDate` | `date` |  |  | `2027-04-20` |
| `timezone` | `tz` |  |  | `Asia/Tokyo` |
| `baseCurrency` | `cur` |  | Rejected with BASE_CURRENCY_LOCKED if expenses exist | `USD` |

<a id="schema-tripsummary"></a>
### Schema: TripSummary

Dashboard aggregate for a trip.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `trip` | `→ Trip` | ✓ |  |  |
| `daysUntilStart` | `int?` |  | Negative when ongoing; null when ended | `96` |
| `itemCount` | `int` | ✓ |  | `18` |
| `unscheduledCount` | `int` | ✓ |  | `4` |
| `nextItem` | `→ ItineraryItem?` |  | Next upcoming scheduled item |  |
| `spent` | `→ Money` |  | Sum of base amounts. Omit in R1. Required from R2 onward. |  |
| `budget` | `→ Money?` |  | Overall budget if set |  |
| `openBalance` | `→ Money?` |  | Caller's net balance (positive = owed to caller) |  |
| `pendingSettlements` | `int` |  | Omit in R1. Required from R2 onward. | `1` |
| `openConflicts` | `int` |  | Omit in R1. Required from R2 onward. | `0` |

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
| `deletedAt` | `dt?` |  | Tombstone (sync/restore only) |  |

<a id="schema-money"></a>
### Schema: Money

Currency-specific minor-unit money value. amountMinor is a signed integer in the currency's minor unit (JPY exponent 0, USD 2, KWD 3).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `amountMinor` | `int` | ✓ | Integer, | `value` |
| `currency` | `cur` | ✓ | ISO 4217 uppercase; must exist in /meta/config currencies | `USD` |
