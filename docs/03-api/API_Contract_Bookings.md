# API Contract — Bookings

> **Status:** Proposed (Phase 1) · **Contract:** `openapi.yaml` · Release indicates earliest use. Apply the SRS §1.4 feature limits on shared operations · **Conventions:** see [API_Standards.md](API_Standards.md).

Base URL: `/v1`. Authentication: `Authorization: Bearer <access token>` unless marked *public*. Errors are `application/problem+json` ([Problem](API_Standards.md#9-error-catalogue)). Minimum access levels: **public** (no token), **user** (authenticated), **viewer / editor / owner** (active trip membership with at least that role).

> This contract covers **Bookings and Documents** (the travel-docs module).

## Operations summary

| operationId | Method | Path | Min access | Release |
|---|---|---|---|---|
| [`listBookings`](#listbookings) | GET | `/v1/trips/{tripId}/bookings` | viewer | R4+ |
| [`createBooking`](#createbooking) | POST | `/v1/trips/{tripId}/bookings` | editor | R4+ |
| [`getBooking`](#getbooking) | GET | `/v1/trips/{tripId}/bookings/{bookingId}` | viewer | R4+ |
| [`updateBooking`](#updatebooking) | PATCH | `/v1/trips/{tripId}/bookings/{bookingId}` | editor | R4+ |
| [`deleteBooking`](#deletebooking) | DELETE | `/v1/trips/{tripId}/bookings/{bookingId}` | editor | R4+ |
| [`requestDocumentUpload`](#requestdocumentupload) | POST | `/v1/trips/{tripId}/documents` | editor | R4+ |
| [`completeDocumentUpload`](#completedocumentupload) | POST | `/v1/trips/{tripId}/documents/{documentId}/complete` | editor | R4+ |
| [`listDocuments`](#listdocuments) | GET | `/v1/trips/{tripId}/documents` | viewer | R4+ |
| [`updateDocument`](#updatedocument) | PATCH | `/v1/trips/{tripId}/documents/{documentId}` | editor | R4+ |
| [`getDocumentDownloadUrl`](#getdocumentdownloadurl) | GET | `/v1/trips/{tripId}/documents/{documentId}/download-url` | viewer | R4+ |
| [`deleteDocument`](#deletedocument) | DELETE | `/v1/trips/{tripId}/documents/{documentId}` | editor | R4+ |

## listBookings

**GET `/v1/trips/{tripId}/bookings`** — List bookings

Access: **viewer** · Success: **200** · Release: R4+

**Parameters**

| Name | Type | Notes |
|---|---|---|
| `type` | enum |  |
| `from` | date |  |
| `to` | date |  |

**Response 200:** [Booking](#schema-booking) list

```json
{
  "data": [
    {
      "id": "018f3c2a-0000-7000-8000-000000000111",
      "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
      "bookingType": "lodging",
      "title": "Hotel Granvia Kyoto",
      "providerName": "Booking.com",
      "confirmationCode": "BK12345",
      "status": "confirmed",
      "startsAt": "2027-04-12T06:00:00Z",
      "startsTz": "Asia/Tokyo",
      "endsAt": "2027-04-19T01:00:00Z",
      "endsTz": "Asia/Tokyo",
      "locationName": "Kyoto Station",
      "lat": 34.9858,
      "lng": 135.7588,
      "details": {
        "roomType": "Twin"
      },
      "cost": {
        "amountMinor": 84000,
        "currency": "USD"
      },
      "notes": null,
      "version": 2,
      "updatedAt": "2027-01-08T08:00:00Z"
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

## createBooking

**POST `/v1/trips/{tripId}/bookings`** — Create a booking

Access: **editor** · Success: **201** · Release: R4+

**Request body:** [BookingCreate](#schema-bookingcreate)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000111",
  "bookingType": "lodging",
  "title": "Hotel Granvia Kyoto",
  "providerName": "Booking.com",
  "confirmationCode": "BK12345",
  "status": "confirmed",
  "startsAt": "2027-04-12T06:00:00Z",
  "startsTz": "Asia/Tokyo",
  "endsAt": "2027-04-19T01:00:00Z",
  "endsTz": "Asia/Tokyo",
  "locationName": "Kyoto Station",
  "lat": 34.9858,
  "lng": 135.7588,
  "details": {
    "roomType": "Twin"
  }
}
```

**Response 201:** [Booking](#schema-booking)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000111",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "bookingType": "lodging",
  "title": "Hotel Granvia Kyoto",
  "providerName": "Booking.com",
  "confirmationCode": "BK12345",
  "status": "confirmed",
  "startsAt": "2027-04-12T06:00:00Z",
  "startsTz": "Asia/Tokyo",
  "endsAt": "2027-04-19T01:00:00Z",
  "endsTz": "Asia/Tokyo",
  "locationName": "Kyoto Station",
  "lat": 34.9858,
  "lng": 135.7588,
  "details": {
    "roomType": "Twin"
  },
  "cost": {
    "amountMinor": 84000,
    "currency": "USD"
  },
  "notes": null,
  "version": 2,
  "updatedAt": "2027-01-08T08:00:00Z"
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

**Validation highlights:** `status`: default planned; `startsTz`: Required with startsAt; `endsAt`: >= startsAt

## getBooking

**GET `/v1/trips/{tripId}/bookings/{bookingId}`** — Get a booking

Access: **viewer** · Success: **200** · Release: R4+

**Response 200:** [Booking](#schema-booking)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000111",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "bookingType": "lodging",
  "title": "Hotel Granvia Kyoto",
  "providerName": "Booking.com",
  "confirmationCode": "BK12345",
  "status": "confirmed",
  "startsAt": "2027-04-12T06:00:00Z",
  "startsTz": "Asia/Tokyo",
  "endsAt": "2027-04-19T01:00:00Z",
  "endsTz": "Asia/Tokyo",
  "locationName": "Kyoto Station",
  "lat": 34.9858,
  "lng": 135.7588,
  "details": {
    "roomType": "Twin"
  },
  "cost": {
    "amountMinor": 84000,
    "currency": "USD"
  },
  "notes": null,
  "version": 2,
  "updatedAt": "2027-01-08T08:00:00Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## updateBooking

**PATCH `/v1/trips/{tripId}/bookings/{bookingId}`** — Update a booking

Access: **editor** · Success: **200** · Release: R4+

**Request body:** [BookingUpdate](#schema-bookingupdate)

```json
{
  "title": "Hotel Granvia Kyoto",
  "status": "confirmed",
  "confirmationCode": "BK12345",
  "startsAt": "2027-04-12T06:00:00Z",
  "endsAt": "2027-04-19T01:00:00Z",
  "details": {
    "roomType": "Twin"
  },
  "notes": null
}
```

**Response 200:** [Booking](#schema-booking)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000111",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "bookingType": "lodging",
  "title": "Hotel Granvia Kyoto",
  "providerName": "Booking.com",
  "confirmationCode": "BK12345",
  "status": "confirmed",
  "startsAt": "2027-04-12T06:00:00Z",
  "startsTz": "Asia/Tokyo",
  "endsAt": "2027-04-19T01:00:00Z",
  "endsTz": "Asia/Tokyo",
  "locationName": "Kyoto Station",
  "lat": 34.9858,
  "lng": 135.7588,
  "details": {
    "roomType": "Twin"
  },
  "cost": {
    "amountMinor": 84000,
    "currency": "USD"
  },
  "notes": null,
  "version": 2,
  "updatedAt": "2027-01-08T08:00:00Z"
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

## deleteBooking

**DELETE `/v1/trips/{tripId}/bookings/{bookingId}`** — Delete a booking

Access: **editor** · Success: **204** · Release: R4+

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

## requestDocumentUpload

**POST `/v1/trips/{tripId}/documents`** — Create document record and presigned upload URL

Access: **editor** · Success: **201** · Release: R4+

**Request body:** [DocumentUploadRequest](#schema-documentuploadrequest)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000121",
  "kind": "ticket",
  "fileName": "ticket.pdf",
  "mimeType": "application/pdf",
  "sizeBytes": 183204,
  "bookingId": "018f3c2a-0000-7000-8000-000000000111"
}
```

**Response 201:** [DocumentUploadResponse](#schema-documentuploadresponse)

```json
{
  "document": {
    "id": "018f3c2a-0000-7000-8000-000000000121",
    "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
    "bookingId": "018f3c2a-0000-7000-8000-000000000111",
    "kind": "ticket",
    "fileName": "ticket.pdf",
    "mimeType": "application/pdf",
    "sizeBytes": 183204,
    "isSensitive": false,
    "aiContextAllowed": false,
    "uploadStatus": "uploaded",
    "extractionStatus": "none",
    "uploadedBy": "018f3c2a-0000-7000-8000-0000000000a1",
    "version": 1,
    "createdAt": "2027-01-08T08:05:00Z"
  },
  "uploadUrl": "https://files.voyage.app/up/...",
  "uploadHeaders": {
    "Content-Type": "application/pdf"
  },
  "expiresAt": "2027-01-08T08:20:00Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UPLOAD_TOO_LARGE` | 413 | Document exceeds 20 MiB. |
| `UNSUPPORTED_MEDIA_TYPE` | 415 | MIME type not allow-listed or magic bytes mismatch. |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `fileName`: <= 200 chars, path separators stripped; `sizeBytes`: 1..20971520; `sha256`: Hex digest for integrity

## completeDocumentUpload

**POST `/v1/trips/{tripId}/documents/{documentId}/complete`** — Confirm the upload finished

Access: **editor** · Success: **200** · Release: R4+

Server verifies size and magic bytes (HEAD + range read) before flipping uploadStatus.

**Response 200:** [Document](#schema-document)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000121",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "bookingId": "018f3c2a-0000-7000-8000-000000000111",
  "kind": "ticket",
  "fileName": "ticket.pdf",
  "mimeType": "application/pdf",
  "sizeBytes": 183204,
  "isSensitive": false,
  "aiContextAllowed": false,
  "uploadStatus": "uploaded",
  "extractionStatus": "none",
  "uploadedBy": "018f3c2a-0000-7000-8000-0000000000a1",
  "version": 1,
  "createdAt": "2027-01-08T08:05:00Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `UNSUPPORTED_MEDIA_TYPE` | 415 | MIME type not allow-listed or magic bytes mismatch. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## listDocuments

**GET `/v1/trips/{tripId}/documents`** — List documents visible to the caller

Access: **viewer** · Success: **200** · Release: R4+

Sensitive documents are returned only to their uploader.

**Response 200:** [Document](#schema-document) list

```json
{
  "data": [
    {
      "id": "018f3c2a-0000-7000-8000-000000000121",
      "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
      "bookingId": "018f3c2a-0000-7000-8000-000000000111",
      "kind": "ticket",
      "fileName": "ticket.pdf",
      "mimeType": "application/pdf",
      "sizeBytes": 183204,
      "isSensitive": false,
      "aiContextAllowed": false,
      "uploadStatus": "uploaded",
      "extractionStatus": "none",
      "uploadedBy": "018f3c2a-0000-7000-8000-0000000000a1",
      "version": 1,
      "createdAt": "2027-01-08T08:05:00Z"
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

## updateDocument

**PATCH `/v1/trips/{tripId}/documents/{documentId}`** — Update document metadata

Access: **editor** · Success: **200** · Release: R4+

**Request body:** [DocumentUpdate](#schema-documentupdate)

```json
{
  "kind": "ticket",
  "fileName": "ticket.pdf",
  "bookingId": null
}
```

**Response 200:** [Document](#schema-document)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000121",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "bookingId": "018f3c2a-0000-7000-8000-000000000111",
  "kind": "ticket",
  "fileName": "ticket.pdf",
  "mimeType": "application/pdf",
  "sizeBytes": 183204,
  "isSensitive": false,
  "aiContextAllowed": false,
  "uploadStatus": "uploaded",
  "extractionStatus": "none",
  "uploadedBy": "018f3c2a-0000-7000-8000-0000000000a1",
  "version": 1,
  "createdAt": "2027-01-08T08:05:00Z"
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

## getDocumentDownloadUrl

**GET `/v1/trips/{tripId}/documents/{documentId}/download-url`** — Get a short-lived signed download URL

Access: **viewer** · Success: **200** · Release: R4+

**Response 200:** [DownloadUrl](#schema-downloadurl)

```json
{
  "url": "https://files.voyage.app/dl/...",
  "expiresAt": "2027-01-08T08:10:00Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## deleteDocument

**DELETE `/v1/trips/{tripId}/documents/{documentId}`** — Delete a document and its blob

Access: **editor** · Success: **204** · Release: R4+

Uploader or owner only.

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

---
## Schemas

<a id="schema-booking"></a>
### Schema: Booking

A reservation (flight, lodging, ...). Times are stored as UTC instant + IANA zone.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ |  |  |
| `tripId` | `uuid` | ✓ |  |  |
| `bookingType` | `enum(flight,lodging,train,car_rental,activity,restaurant,other)` | ✓ |  | `lodging` |
| `title` | `str` | ✓ |  | `Hotel Granvia Kyoto` |
| `providerName` | `str?` |  |  | `Booking.com` |
| `confirmationCode` | `str?` |  |  | `BK12345` |
| `status` | `enum(planned,confirmed,cancelled)` | ✓ |  | `confirmed` |
| `startsAt` | `dt?` |  |  | `2027-04-12T06:00:00Z` |
| `startsTz` | `tz?` |  |  | `Asia/Tokyo` |
| `endsAt` | `dt?` |  |  | `2027-04-19T01:00:00Z` |
| `endsTz` | `tz?` |  |  | `Asia/Tokyo` |
| `locationName` | `str?` |  |  | `Kyoto Station` |
| `lat` | `num?` |  |  | `34.9858` |
| `lng` | `num?` |  |  | `135.7588` |
| `details` | `json` | ✓ | Type-specific, Zod discriminated union by bookingType | `{"roomType":"Twin"}` |
| `cost` | `→ Money?` |  |  |  |
| `notes` | `str?` |  |  |  |
| `version` | `int` | ✓ |  | `2` |
| `updatedAt` | `dt` | ✓ |  | `2027-01-08T08:00:00Z` |

<a id="schema-money"></a>
### Schema: Money

Currency-specific minor-unit money value. amountMinor is a signed integer in the currency's minor unit (JPY exponent 0, USD 2, KWD 3).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `amountMinor` | `int` | ✓ | Integer, | `value` |
| `currency` | `cur` | ✓ | ISO 4217 uppercase; must exist in /meta/config currencies | `USD` |

<a id="schema-bookingcreate"></a>
### Schema: BookingCreate

Create a booking.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` |  | Optional client UUIDv7 |  |
| `bookingType` | `enum(flight,lodging,train,car_rental,activity,restaurant,other)` | ✓ |  | `lodging` |
| `title` | `str` | ✓ |  | `Hotel Granvia Kyoto` |
| `providerName` | `str` |  |  | `Booking.com` |
| `confirmationCode` | `str` |  |  | `BK12345` |
| `status` | `enum(planned,confirmed,cancelled)` |  | default planned | `confirmed` |
| `startsAt` | `dt` |  |  | `2027-04-12T06:00:00Z` |
| `startsTz` | `tz` |  | Required with startsAt | `Asia/Tokyo` |
| `endsAt` | `dt` |  | >= startsAt | `2027-04-19T01:00:00Z` |
| `endsTz` | `tz` |  |  | `Asia/Tokyo` |
| `locationName` | `str` |  |  | `Kyoto Station` |
| `lat` | `num` |  |  | `34.9858` |
| `lng` | `num` |  |  | `135.7588` |
| `details` | `json` |  |  | `{"roomType":"Twin"}` |
| `cost` | `→ Money` |  |  |  |
| `notes` | `str` |  |  |  |

<a id="schema-bookingupdate"></a>
### Schema: BookingUpdate

Partial update; requires If-Match.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `title` | `str` |  |  | `Hotel Granvia Kyoto` |
| `status` | `enum(planned,confirmed,cancelled)` |  |  | `confirmed` |
| `confirmationCode` | `str?` |  |  | `BK12345` |
| `startsAt` | `dt?` |  |  | `2027-04-12T06:00:00Z` |
| `endsAt` | `dt?` |  |  | `2027-04-19T01:00:00Z` |
| `details` | `json` |  |  | `{"roomType":"Twin"}` |
| `notes` | `str?` |  |  |  |

<a id="schema-documentuploadrequest"></a>
### Schema: DocumentUploadRequest

Request a presigned upload.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` |  | Optional client UUIDv7 |  |
| `kind` | `enum(passport,visa,ticket,insurance,receipt,reservation,other)` | ✓ |  | `ticket` |
| `fileName` | `str` | ✓ | <= 200 chars, path separators stripped | `ticket.pdf` |
| `mimeType` | `enum(application/pdf,image/jpeg,image/png,image/webp,image/heic,text/plain)` | ✓ |  | `application/pdf` |
| `sizeBytes` | `int` | ✓ | 1..20971520 | `183204` |
| `sha256` | `str` |  | Hex digest for integrity |  |
| `bookingId` | `uuid` |  |  |  |

<a id="schema-documentuploadresponse"></a>
### Schema: DocumentUploadResponse

Presigned PUT target (15 min).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `document` | `→ Document` | ✓ |  |  |
| `uploadUrl` | `url` | ✓ | Presigned PUT | `https://files.voyage.app/up/...` |
| `uploadHeaders` | `json` | ✓ | Headers the client must send | `{"Content-Type":"application/pdf"}` |
| `expiresAt` | `dt` | ✓ |  | `2027-01-08T08:20:00Z` |

<a id="schema-document"></a>
### Schema: Document

Metadata of an uploaded travel document or receipt.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ |  |  |
| `tripId` | `uuid` | ✓ |  |  |
| `bookingId` | `uuid?` |  |  |  |
| `kind` | `enum(passport,visa,ticket,insurance,receipt,reservation,other)` | ✓ |  | `ticket` |
| `fileName` | `str` | ✓ |  | `ticket.pdf` |
| `mimeType` | `enum(application/pdf,image/jpeg,image/png,image/webp,image/heic,text/plain)` | ✓ |  | `application/pdf` |
| `sizeBytes` | `int` | ✓ | 1..20971520 | `183204` |
| `isSensitive` | `bool` | ✓ | Forced true for passport/visa/insurance; visible to uploader only | `false` |
| `aiContextAllowed` | `bool` | ✓ | Always false for sensitive kinds | `false` |
| `uploadStatus` | `enum(pending,uploaded)` | ✓ |  | `uploaded` |
| `extractionStatus` | `enum(none,queued,processing,review,confirmed,failed)` | ✓ |  | `none` |
| `uploadedBy` | `uuid` | ✓ |  |  |
| `version` | `int` | ✓ |  | `1` |
| `createdAt` | `dt` | ✓ |  | `2027-01-08T08:05:00Z` |

<a id="schema-documentupdate"></a>
### Schema: DocumentUpdate

Edit document metadata.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `kind` | `enum(passport,visa,ticket,insurance,receipt,reservation,other)` |  |  | `ticket` |
| `fileName` | `str` |  |  | `ticket.pdf` |
| `bookingId` | `uuid?` |  |  |  |

<a id="schema-downloadurl"></a>
### Schema: DownloadUrl

Short-lived signed download URL.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `url` | `url` | ✓ | 5 minute validity | `https://files.voyage.app/dl/...` |
| `expiresAt` | `dt` | ✓ |  | `2027-01-08T08:10:00Z` |
