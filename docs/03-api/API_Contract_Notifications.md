# API Contract — Notifications

> Sprint 10 local behavior · Inbox reads are recipient-scoped. Individual and bulk acknowledgements are idempotent. Retain read records for 90 days and unread records for 180 days.

> **Status:** Proposed (Phase 1) · **Contract:** `openapi.yaml` · Release indicates earliest use. Apply the SRS §1.4 feature limits on shared operations · **Conventions:** see [API_Standards.md](API_Standards.md).

Base URL: `/v1`. Authentication: `Authorization: Bearer <access token>` unless marked *public*. Errors are `application/problem+json` ([Problem](API_Standards.md#9-error-catalogue)). Minimum access levels: **public** (no token), **user** (authenticated), **viewer / editor / owner** (active trip membership with at least that role).

## Operations summary

| operationId | Method | Path | Min access | Release |
|---|---|---|---|---|
| [`listNotifications`](#listnotifications) | GET | `/v1/notifications` | user | R3 |
| [`markNotificationRead`](#marknotificationread) | PATCH | `/v1/notifications/{notificationId}` | user | R3 |
| [`markAllNotificationsRead`](#markallnotificationsread) | POST | `/v1/notifications/read-all` | user | R3 |

## listNotifications

**GET `/v1/notifications`** — List notifications

Access: **user** · Success: **200** · Release: R3

**Parameters**

| Name | Type | Notes |
|---|---|---|
| `unread` | bool |  |

**Response 200:** [Notification](#schema-notification) list

```json
{
  "data": [
    {
      "id": "018f3c2a-0000-7000-8000-000000000171",
      "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
      "type": "expense_added",
      "payload": {
        "expenseId": "...",
        "actorName": "Sara"
      },
      "readAt": null,
      "createdAt": "2027-04-14T12:15:01Z"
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

## markNotificationRead

**PATCH `/v1/notifications/{notificationId}`** — Mark one as read

Access: **user** · Success: **200** · Release: R3

**Response 200:** [Notification](#schema-notification)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000171",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "type": "expense_added",
  "payload": {
    "expenseId": "...",
    "actorName": "Sara"
  },
  "readAt": null,
  "createdAt": "2027-04-14T12:15:01Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## markAllNotificationsRead

**POST `/v1/notifications/read-all`** — Mark all as read

Access: **user** · Success: **204** · Release: R3

**Response 204:** no body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

---
## Schemas

<a id="schema-notification"></a>
### Schema: Notification

In-app notification.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ |  |  |
| `tripId` | `uuid?` |  |  |  |
| `type` | `enum(invitation_received,member_joined,member_removed,role_changed,expense_added,settlement_requested,settlement_confirmed,conflict_detected,ai_proposal_ready,extraction_ready,trip_reminder)` | ✓ |  | `expense_added` |
| `payload` | `json` | ✓ | Type-specific, stable keys | `{"expenseId":"...","actorName":"Sara"}` |
| `readAt` | `dt?` |  |  |  |
| `createdAt` | `dt` | ✓ |  | `2027-04-14T12:15:01Z` |
