# API Contract — Saved Places

> **Status:** Proposed (Phase 1) · **Contract:** `openapi.yaml` · Release indicates earliest use. Apply the SRS §1.4 feature limits on shared operations · **Conventions:** see [API_Standards.md](API_Standards.md).

Base URL: `/v1`. Authentication: `Authorization: Bearer <access token>` unless marked *public*. Errors are `application/problem+json` ([Problem](API_Standards.md#9-error-catalogue)). Minimum access levels: **public** (no token), **user** (authenticated), **viewer / editor / owner** (active trip membership with at least that role).

> This contract covers **Saved Places** and the **geo proxy** (search, reverse geocoding, routing).

Local R1 serves saved place listing and creation plus search and reverse lookup. The geonames adapter searches populated places and returns the nearest town for reverse lookup. Coordinates are a bias for search. The per-user limit is 60 geo requests per minute. The process caches up to 256 results for one hour. Repeated save of an active provider ID returns the existing place with HTTP 200.

## Operations summary

| operationId | Method | Path | Min access | Release |
|---|---|---|---|---|
| [`listSavedPlaces`](#listsavedplaces) | GET | `/v1/trips/{tripId}/places` | viewer | R1 |
| [`createSavedPlace`](#createsavedplace) | POST | `/v1/trips/{tripId}/places` | editor | R1 |
| [`updateSavedPlace`](#updatesavedplace) | PATCH | `/v1/trips/{tripId}/places/{placeId}` | editor | R4+ |
| [`deleteSavedPlace`](#deletesavedplace) | DELETE | `/v1/trips/{tripId}/places/{placeId}` | editor | R4+ |
| [`searchPlaces`](#searchplaces) | GET | `/v1/geo/places/search` | user | R1 |
| [`reverseGeocode`](#reversegeocode) | GET | `/v1/geo/reverse` | user | R1 |
| [`computeRoute`](#computeroute) | POST | `/v1/geo/routes` | user | R4+ |

## listSavedPlaces

**GET `/v1/trips/{tripId}/places`** — List saved places

Access: **viewer** · Success: **200** · Release: R1

**Parameters**

| Name | Type | Notes |
|---|---|---|
| `tag` | string |  |
| `category` | string |  |

**Response 200:** [SavedPlace](#schema-savedplace) list

```json
{
  "data": [
    {
      "id": "018f3c2a-0000-7000-8000-0000000000e1",
      "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
      "provider": "osm",
      "providerPlaceId": "node/123456",
      "name": "Fushimi Inari Taisha",
      "category": "attraction",
      "address": "68 Fukakusa Yabunouchicho, Kyoto",
      "lat": 34.9671,
      "lng": 135.7727,
      "website": null,
      "phone": null,
      "openingHours": null,
      "note": null,
      "tags": [
        "shrine"
      ],
      "version": 1,
      "updatedAt": "2027-01-06T10:00:00Z"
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

## createSavedPlace

**POST `/v1/trips/{tripId}/places`** — Save a place

Access: **editor** · Success: **201** · Release: R1

Same providerPlaceId in the same trip returns the existing place (200).

**Request body:** [SavedPlaceCreate](#schema-savedplacecreate)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000e1",
  "provider": "osm",
  "providerPlaceId": "node/123456",
  "name": "Fushimi Inari Taisha",
  "category": "attraction",
  "address": "68 Fukakusa Yabunouchicho, Kyoto",
  "lat": 34.9671,
  "lng": 135.7727,
  "tags": [
    "shrine"
  ]
}
```

**Response 201:** [SavedPlace](#schema-savedplace)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000e1",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "provider": "osm",
  "providerPlaceId": "node/123456",
  "name": "Fushimi Inari Taisha",
  "category": "attraction",
  "address": "68 Fukakusa Yabunouchicho, Kyoto",
  "lat": 34.9671,
  "lng": 135.7727,
  "website": null,
  "phone": null,
  "openingHours": null,
  "note": null,
  "tags": [
    "shrine"
  ],
  "version": 1,
  "updatedAt": "2027-01-06T10:00:00Z"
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

**Validation highlights:** `provider`: default manual

## updateSavedPlace

**PATCH `/v1/trips/{tripId}/places/{placeId}`** — Update a saved place

Access: **editor** · Success: **200** · Release: R4+

**Request body:** [SavedPlaceUpdate](#schema-savedplaceupdate)

```json
{
  "name": "Fushimi Inari Taisha",
  "category": "attraction",
  "note": "Sunrise visit",
  "tags": [
    "shrine"
  ]
}
```

**Response 200:** [SavedPlace](#schema-savedplace)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000e1",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "provider": "osm",
  "providerPlaceId": "node/123456",
  "name": "Fushimi Inari Taisha",
  "category": "attraction",
  "address": "68 Fukakusa Yabunouchicho, Kyoto",
  "lat": 34.9671,
  "lng": 135.7727,
  "website": null,
  "phone": null,
  "openingHours": null,
  "note": null,
  "tags": [
    "shrine"
  ],
  "version": 1,
  "updatedAt": "2027-01-06T10:00:00Z"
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

## deleteSavedPlace

**DELETE `/v1/trips/{tripId}/places/{placeId}`** — Delete a saved place

Access: **editor** · Success: **204** · Release: R4+

Items referencing the place keep their snapshot (title, lat/lng) and lose the link.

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

## searchPlaces

**GET `/v1/geo/places/search`** — Geocode / place autocomplete

Access: **user** · Success: **200** · Release: R1

Server-side proxy with caching and per-user throttling to respect provider policies.

**Parameters**

| Name | Type | Notes |
|---|---|---|
| `q` | string required, 2-100 |  |
| `lat` | number | bias |
| `lng` | number | bias |
| `limit` | int | 1-10 |

**Response 200:** [PlaceSearchResult](#schema-placesearchresult) list

```json
{
  "data": [
    {
      "provider": "photon",
      "providerPlaceId": "node/123456",
      "name": "Fushimi Inari Taisha",
      "category": "attraction",
      "address": "Kyoto, Japan",
      "lat": 34.9671,
      "lng": 135.7727,
      "attribution": "© OpenStreetMap contributors"
    }
  ]
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `PROVIDER_UNAVAILABLE` | 503 | Geocoding, routing or FX provider is unavailable. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |

## reverseGeocode

**GET `/v1/geo/reverse`** — Reverse geocode a coordinate

Access: **user** · Success: **200** · Release: R1

**Parameters**

| Name | Type | Notes |
|---|---|---|
| `lat` | number required |  |
| `lng` | number required |  |

**Response 200:** [PlaceSearchResult](#schema-placesearchresult)

```json
{
  "provider": "photon",
  "providerPlaceId": "node/123456",
  "name": "Fushimi Inari Taisha",
  "category": "attraction",
  "address": "Kyoto, Japan",
  "lat": 34.9671,
  "lng": 135.7727,
  "attribution": "© OpenStreetMap contributors"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `PROVIDER_UNAVAILABLE` | 503 | Geocoding, routing or FX provider is unavailable. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## computeRoute

**POST `/v1/geo/routes`** — Compute a route through waypoints

Access: **user** · Success: **200** · Release: R4+

Cached by (mode, rounded waypoints) for 24 h.

**Request body:** [RouteRequest](#schema-routerequest)

```json
{
  "mode": "walking",
  "waypoints": [
    {
      "lat": 34.9858,
      "lng": 135.7588
    },
    {
      "lat": 34.9671,
      "lng": 135.7727
    }
  ]
}
```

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
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `waypoints`: 2-25 points

---
## Schemas

<a id="schema-savedplace"></a>
### Schema: SavedPlace

A place saved to the trip shortlist.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ |  |  |
| `tripId` | `uuid` | ✓ |  |  |
| `provider` | `enum(manual,osm,photon,nominatim,geonames)` | ✓ |  | `osm` |
| `providerPlaceId` | `str?` |  | e.g. osm node/way id | `node/123456` |
| `name` | `str` | ✓ |  | `Fushimi Inari Taisha` |
| `category` | `str?` |  |  | `attraction` |
| `address` | `str?` |  |  | `68 Fukakusa Yabunouchicho, Kyoto` |
| `lat` | `num` | ✓ |  | `34.9671` |
| `lng` | `num` | ✓ |  | `135.7727` |
| `website` | `url?` |  |  |  |
| `phone` | `str?` |  |  |  |
| `openingHours` | `str?` |  | OSM opening_hours syntax; informational |  |
| `note` | `str?` |  |  |  |
| `tags` | `[str]` | ✓ | Max 10 | `shrine` |
| `version` | `int` | ✓ |  | `1` |
| `updatedAt` | `dt` | ✓ |  | `2027-01-06T10:00:00Z` |

<a id="schema-savedplacecreate"></a>
### Schema: SavedPlaceCreate

Save a place.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` |  | Optional client UUIDv7 |  |
| `provider` | `enum(manual,osm,photon,nominatim,geonames)` |  | default manual | `osm` |
| `providerPlaceId` | `str` |  |  | `node/123456` |
| `name` | `str` | ✓ |  | `Fushimi Inari Taisha` |
| `category` | `str` |  |  | `attraction` |
| `address` | `str` |  |  | `68 Fukakusa Yabunouchicho, Kyoto` |
| `lat` | `num` | ✓ |  | `34.9671` |
| `lng` | `num` | ✓ |  | `135.7727` |
| `website` | `url` |  |  |  |
| `phone` | `str` |  |  |  |
| `openingHours` | `str` |  |  |  |
| `note` | `str` |  |  |  |
| `tags` | `[str]` |  |  | `shrine` |

<a id="schema-savedplaceupdate"></a>
### Schema: SavedPlaceUpdate

Partial update; requires If-Match.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `name` | `str` |  |  | `Fushimi Inari Taisha` |
| `category` | `str?` |  |  | `attraction` |
| `note` | `str?` |  |  | `Sunrise visit` |
| `tags` | `[str]` |  |  | `shrine` |

<a id="schema-placesearchresult"></a>
### Schema: PlaceSearchResult

Geocoder result (not persisted).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `provider` | `enum(osm,photon,nominatim,geonames)` | ✓ |  | `photon` |
| `providerPlaceId` | `str` | ✓ |  | `node/123456` |
| `name` | `str` | ✓ |  | `Fushimi Inari Taisha` |
| `category` | `str?` |  |  | `attraction` |
| `address` | `str?` |  |  | `Kyoto, Japan` |
| `lat` | `num` | ✓ |  | `34.9671` |
| `lng` | `num` | ✓ |  | `135.7727` |
| `attribution` | `str` | ✓ |  | `© OpenStreetMap contributors` |

<a id="schema-routerequest"></a>
### Schema: RouteRequest

Compute a route through ordered waypoints.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `mode` | `enum(walking,cycling,driving)` | ✓ |  | `walking` |
| `waypoints` | `[→ LatLng]` | ✓ | 2-25 points |  |

<a id="schema-latlng"></a>
### Schema: LatLng

Coordinate pair.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `lat` | `num` | ✓ | -90..90 | `34.9671` |
| `lng` | `num` | ✓ | -180..180 | `135.7727` |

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
