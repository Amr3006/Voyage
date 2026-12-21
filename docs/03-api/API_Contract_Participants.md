# API Contract — Participants

> **Status:** Proposed (Phase 1) · **Contract:** `openapi.yaml` · Release indicates earliest use. Apply the SRS §1.4 feature limits on shared operations · **Conventions:** see [API_Standards.md](API_Standards.md).

Base URL: `/v1`. Authentication: `Authorization: Bearer <access token>` unless marked *public*. Errors are `application/problem+json` ([Problem](API_Standards.md#9-error-catalogue)). Minimum access levels: **public** (no token), **user** (authenticated), **viewer / editor / owner** (active trip membership with at least that role).

## Operations summary

| operationId | Method | Path | Min access | Release |
|---|---|---|---|---|
| [`listMembers`](#listmembers) | GET | `/v1/trips/{tripId}/members` | viewer | R1 |
| [`addPlaceholderMember`](#addplaceholdermember) | POST | `/v1/trips/{tripId}/members` | editor | R4+ |
| [`updateMember`](#updatemember) | PATCH | `/v1/trips/{tripId}/members/{memberId}` | owner | R1 |
| [`removeMember`](#removemember) | DELETE | `/v1/trips/{tripId}/members/{memberId}` | owner | R1 |
| [`leaveTrip`](#leavetrip) | POST | `/v1/trips/{tripId}/leave` | viewer | R1 |
| [`transferOwnership`](#transferownership) | POST | `/v1/trips/{tripId}/transfer-ownership` | owner | R1 |

## listMembers

**GET `/v1/trips/{tripId}/members`** — List members

Access: **viewer** · Success: **200** · Release: R1

**Response 200:** [Member](#schema-member) list

```json
{
  "data": [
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

## addPlaceholderMember

**POST `/v1/trips/{tripId}/members`** — Add a placeholder participant

Access: **editor** · Success: **201** · Release: R4+

**Request body:** [PlaceholderCreate](#schema-placeholdercreate)

```json
{
  "displayName": "Dad"
}
```

**Response 201:** [Member](#schema-member)

```json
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

**Validation highlights:** `displayName`: 1-80; unique among active members

## updateMember

**PATCH `/v1/trips/{tripId}/members/{memberId}`** — Change role or placeholder name

Access: **owner** · Success: **200** · Release: R1

**Request body:** [MemberUpdate](#schema-memberupdate)

```json
{
  "role": "editor",
  "displayName": "Dad"
}
```

**Response 200:** [Member](#schema-member)

```json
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
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `OWNER_REQUIRED` | 409 | A trip must always have exactly one owner; transfer ownership first. |
| `VERSION_CONFLICT` | 409 | If-Match version is stale; response carries the current entity. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `PRECONDITION_REQUIRED` | 428 | If-Match header is required for this operation. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `role`: Owner role changes only via transfer-ownership; `displayName`: Placeholders only

## removeMember

**DELETE `/v1/trips/{tripId}/members/{memberId}`** — Remove a member

Access: **owner** · Success: **204** · Release: R1

Access is revoked immediately (realtime rooms closed, sync reports revoked). Expense history and attributions are retained.

**Response 204:** no body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `OWNER_REQUIRED` | 409 | A trip must always have exactly one owner; transfer ownership first. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## leaveTrip

**POST `/v1/trips/{tripId}/leave`** — Leave a trip

Access: **viewer** · Success: **204** · Release: R1

Owner must transfer ownership first.

**Response 204:** no body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `OWNER_REQUIRED` | 409 | A trip must always have exactly one owner; transfer ownership first. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## transferOwnership

**POST `/v1/trips/{tripId}/transfer-ownership`** — Transfer ownership

Access: **owner** · Success: **200** · Release: R1

**Request body:** [TransferOwnership](#schema-transferownership)

```json
{
  "newOwnerMemberId": "018f3c2a-0000-7000-8000-0000000000c2"
}
```

**Response 200:** [Member](#schema-member)

```json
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
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `MEMBER_NOT_IN_TRIP` | 422 | Referenced member is not an active participant of this trip. |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `newOwnerMemberId`: Must be an active user-member

---
## Schemas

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

<a id="schema-placeholdercreate"></a>
### Schema: PlaceholderCreate

Add a participant without an account (for expense splitting).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `displayName` | `str` | ✓ | 1-80; unique among active members | `Dad` |

<a id="schema-memberupdate"></a>
### Schema: MemberUpdate

Change role or display name (placeholders only for name).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `role` | `enum(editor,viewer)` |  | Owner role changes only via transfer-ownership | `editor` |
| `displayName` | `str` |  | Placeholders only | `Dad` |

<a id="schema-transferownership"></a>
### Schema: TransferOwnership

Make another user-member the owner; caller becomes editor.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `newOwnerMemberId` | `uuid` | ✓ | Must be an active user-member |  |
