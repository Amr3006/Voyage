# API Contract — Users

> **Status:** Proposed (Phase 1) · **Contract:** `openapi.yaml` · Release indicates earliest use. Apply the SRS §1.4 feature limits on shared operations · **Conventions:** see [API_Standards.md](API_Standards.md).

Base URL: `/v1`. Authentication: `Authorization: Bearer <access token>` unless marked *public*. Errors are `application/problem+json` ([Problem](API_Standards.md#9-error-catalogue)). Minimum access levels: **public** (no token), **user** (authenticated), **viewer / editor / owner** (active trip membership with at least that role).

All S1 operations return `503 SERVICE_UNAVAILABLE` with `Retry-After` when identity storage is unreachable.

## Operations summary

| operationId | Method | Path | Min access | Release |
|---|---|---|---|---|
| [`getMe`](#getme) | GET | `/v1/users/me` | user | R1 |
| [`updateMe`](#updateme) | PATCH | `/v1/users/me` | user | R1 |
| [`getMyPreferences`](#getmypreferences) | GET | `/v1/users/me/preferences` | user | R3 |
| [`updateMyPreferences`](#updatemypreferences) | PATCH | `/v1/users/me/preferences` | user | R3 |
| [`registerDevice`](#registerdevice) | PUT | `/v1/users/me/devices/{deviceId}` | user | R4+ |
| [`unregisterDevice`](#unregisterdevice) | DELETE | `/v1/users/me/devices/{deviceId}` | user | R4+ |
| [`requestAccountDeletion`](#requestaccountdeletion) | POST | `/v1/users/me/deletion` | user | R3 |
| [`cancelAccountDeletion`](#cancelaccountdeletion) | DELETE | `/v1/users/me/deletion` | user | R3 |
| [`requestDataExport`](#requestdataexport) | POST | `/v1/users/me/exports` | user | R4+ |
| [`getDataExport`](#getdataexport) | GET | `/v1/users/me/exports/{exportId}` | user | R4+ |

## getMe

**GET `/v1/users/me`** — Get current user

Access: **user** · Success: **200** · Release: R1

**Response 200:** [User](#schema-user)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000a1",
  "email": "amr@example.com",
  "emailVerified": true,
  "displayName": "Amr",
  "avatarUrl": null,
  "locale": "en",
  "timezone": "Africa/Cairo",
  "linkedProviders": [
    "google"
  ],
  "hasPassword": true,
  "createdAt": "2027-01-05T09:12:44Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## updateMe

**PATCH `/v1/users/me`** — Update profile

Access: **user** · Success: **200** · Release: R1

**Request body:** [UserUpdate](#schema-userupdate)

```json
{
  "displayName": "Amr",
  "avatarUrl": null,
  "locale": "en",
  "timezone": "Africa/Cairo"
}
```

**Response 200:** [User](#schema-user)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000a1",
  "email": "amr@example.com",
  "emailVerified": true,
  "displayName": "Amr",
  "avatarUrl": null,
  "locale": "en",
  "timezone": "Africa/Cairo",
  "linkedProviders": [
    "google"
  ],
  "hasPassword": true,
  "createdAt": "2027-01-05T09:12:44Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `displayName`: 1-80; `avatarUrl`: HTTPS; `locale`: BCP 47; `timezone`: IANA

## getMyPreferences

**GET `/v1/users/me/preferences`** — Get preferences

Access: **user** · Success: **200** · Release: R3

**Response 200:** [Preferences](#schema-preferences)

```json
{
  "homeCurrency": "USD",
  "unitSystem": "metric",
  "theme": "system",
  "travelStyles": [
    "culture"
  ],
  "pace": "balanced",
  "budgetLevel": "mid",
  "foodPreferences": [
    "vegetarian"
  ],
  "aiEnabled": false,
  "aiPersonalization": false,
  "notificationPrefs": {
    "push": true,
    "email": true,
    "emailDigest": false,
    "mutedTripIds": []
  },
  "updatedAt": "2027-01-05T09:20:00Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## updateMyPreferences

**PATCH `/v1/users/me/preferences`** — Update preferences

Access: **user** · Success: **200** · Release: R3

Request is a partial of Preferences (all fields optional). Setting aiEnabled=false also sets aiPersonalization=false and cancels queued AI jobs.

**Request body:** [Preferences](#schema-preferences)

```json
{
  "homeCurrency": "USD",
  "unitSystem": "metric",
  "theme": "system",
  "travelStyles": [
    "culture"
  ],
  "pace": "balanced",
  "budgetLevel": "mid",
  "foodPreferences": [
    "vegetarian"
  ],
  "aiEnabled": false,
  "aiPersonalization": false,
  "notificationPrefs": {
    "push": true,
    "email": true,
    "emailDigest": false,
    "mutedTripIds": []
  },
  "updatedAt": "2027-01-05T09:20:00Z"
}
```

**Response 200:** [Preferences](#schema-preferences)

```json
{
  "homeCurrency": "USD",
  "unitSystem": "metric",
  "theme": "system",
  "travelStyles": [
    "culture"
  ],
  "pace": "balanced",
  "budgetLevel": "mid",
  "foodPreferences": [
    "vegetarian"
  ],
  "aiEnabled": false,
  "aiPersonalization": false,
  "notificationPrefs": {
    "push": true,
    "email": true,
    "emailDigest": false,
    "mutedTripIds": []
  },
  "updatedAt": "2027-01-05T09:20:00Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `travelStyles`: Max 8 from curated list; `foodPreferences`: Max 10; `aiEnabled`: Default false (opt-in); `aiPersonalization`: Requires aiEnabled

## registerDevice

**PUT `/v1/users/me/devices/{deviceId}`** — Register or refresh a device

Access: **user** · Success: **204** · Release: R4+

**Request body:** [DeviceRegistration](#schema-deviceregistration)

```json
{
  "platform": "ios",
  "pushToken": "ExponentPushToken[xxxxxxxx]",
  "appVersion": "1.0.0"
}
```

**Response 204:** no body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `pushToken`: Expo push token; `appVersion`: semver

## unregisterDevice

**DELETE `/v1/users/me/devices/{deviceId}`** — Remove a device and its push token

Access: **user** · Success: **204** · Release: R4+

**Response 204:** no body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## requestAccountDeletion

**POST `/v1/users/me/deletion`** — Request account deletion (14-day grace)

Access: **user** · Success: **202** · Release: R3

Sessions stay valid during the grace period; any sign-in offers cancellation.

**Response 202:** [AccountDeletion](#schema-accountdeletion)

```json
{
  "status": "pending_deletion",
  "scheduledFor": "2027-02-15T10:00:00Z",
  "blockedByOwnedTrips": []
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `ACCOUNT_DELETION_BLOCKED` | 409 | User still owns trips with other members. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## cancelAccountDeletion

**DELETE `/v1/users/me/deletion`** — Cancel pending deletion

Access: **user** · Success: **200** · Release: R3

**Response 200:** [User](#schema-user)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000a1",
  "email": "amr@example.com",
  "emailVerified": true,
  "displayName": "Amr",
  "avatarUrl": null,
  "locale": "en",
  "timezone": "Africa/Cairo",
  "linkedProviders": [
    "google"
  ],
  "hasPassword": true,
  "createdAt": "2027-01-05T09:12:44Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## requestDataExport

**POST `/v1/users/me/exports`** — Request a data export (JSON + files)

Access: **user** · Success: **202** · Release: R4+

**Response 202:** [DataExport](#schema-dataexport)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000211",
  "status": "ready",
  "requestedAt": "2027-02-01T10:00:00Z",
  "downloadUrl": "https://files.voyage.app/exports/...",
  "expiresAt": "2027-02-02T10:05:00Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |

## getDataExport

**GET `/v1/users/me/exports/{exportId}`** — Get export status/URL

Access: **user** · Success: **200** · Release: R4+

**Response 200:** [DataExport](#schema-dataexport)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000211",
  "status": "ready",
  "requestedAt": "2027-02-01T10:00:00Z",
  "downloadUrl": "https://files.voyage.app/exports/...",
  "expiresAt": "2027-02-02T10:05:00Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

---
## Schemas

<a id="schema-user"></a>
### Schema: User

Authenticated user profile.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ | UUIDv7 |  |
| `email` | `email` | ✓ | Lower-cased, unique | `amr@example.com` |
| `emailVerified` | `bool` | ✓ |  | `true` |
| `displayName` | `str` | ✓ | 1-80 chars | `Amr` |
| `avatarUrl` | `url?` |  | HTTPS only |  |
| `locale` | `str` | ✓ | BCP 47 | `en` |
| `timezone` | `tz?` |  | IANA zone | `Africa/Cairo` |
| `linkedProviders` | `[enum(google,apple)]` | ✓ |  | `google` |
| `hasPassword` | `bool` | ✓ | false for OAuth-only accounts | `true` |
| `createdAt` | `dt` | ✓ |  | `2027-01-05T09:12:44Z` |

<a id="schema-userupdate"></a>
### Schema: UserUpdate

Partial profile update.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `displayName` | `str` |  | 1-80 | `Amr` |
| `avatarUrl` | `url?` |  | HTTPS |  |
| `locale` | `str` |  | BCP 47 | `en` |
| `timezone` | `tz?` |  | IANA | `Africa/Cairo` |

<a id="schema-preferences"></a>
### Schema: Preferences

User travel and app preferences.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `homeCurrency` | `cur` | ✓ |  | `USD` |
| `unitSystem` | `enum(metric,imperial)` | ✓ |  | `metric` |
| `theme` | `enum(system,light,dark)` | ✓ |  | `system` |
| `travelStyles` | `[str]` | ✓ | Max 8 from curated list | `culture` |
| `pace` | `enum(relaxed,balanced,packed)` | ✓ |  | `balanced` |
| `budgetLevel` | `enum(budget,mid,premium)` | ✓ |  | `mid` |
| `foodPreferences` | `[str]` | ✓ | Max 10 | `vegetarian` |
| `aiEnabled` | `bool` | ✓ | Default false (opt-in) | `false` |
| `aiPersonalization` | `bool` | ✓ | Requires aiEnabled | `false` |
| `notificationPrefs` | `→ NotificationPrefs` | ✓ |  |  |
| `updatedAt` | `dt` | ✓ |  | `2027-01-05T09:20:00Z` |

<a id="schema-notificationprefs"></a>
### Schema: NotificationPrefs

Per-type channel toggles.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `push` | `bool` | ✓ |  | `true` |
| `email` | `bool` | ✓ |  | `true` |
| `emailDigest` | `bool` | ✓ |  | `false` |
| `mutedTripIds` | `[uuid]` | ✓ |  |  |

<a id="schema-deviceregistration"></a>
### Schema: DeviceRegistration

Register or refresh a device for push notifications.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `platform` | `enum(ios,android,web)` | ✓ |  | `ios` |
| `pushToken` | `str?` |  | Expo push token | `ExponentPushToken[xxxxxxxx]` |
| `appVersion` | `str` | ✓ | semver | `1.0.0` |

<a id="schema-accountdeletion"></a>
### Schema: AccountDeletion

Pending account deletion.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `status` | `enum(pending_deletion)` | ✓ |  | `pending_deletion` |
| `scheduledFor` | `dt` | ✓ | 14 days after request | `2027-02-15T10:00:00Z` |
| `blockedByOwnedTrips` | `[uuid]` | ✓ | Trips needing ownership transfer or deletion first |  |

<a id="schema-dataexport"></a>
### Schema: DataExport

Asynchronous export of all data the user owns or authored.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ |  |  |
| `status` | `enum(queued,processing,ready,expired,failed)` | ✓ |  | `ready` |
| `requestedAt` | `dt` | ✓ |  | `2027-02-01T10:00:00Z` |
| `downloadUrl` | `url?` |  | Signed, 24 h, present when ready | `https://files.voyage.app/exports/...` |
| `expiresAt` | `dt?` |  |  | `2027-02-02T10:05:00Z` |
