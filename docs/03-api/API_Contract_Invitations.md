# API Contract — Invitations

> **Status:** Proposed (Phase 1) · **Contract:** `openapi.yaml` · Release indicates earliest use. Apply the SRS §1.4 feature limits on shared operations · **Conventions:** see [API_Standards.md](API_Standards.md).

Base URL: `/v1`. Authentication: `Authorization: Bearer <access token>` unless marked *public*. Errors are `application/problem+json` ([Problem](API_Standards.md#9-error-catalogue)). Minimum access levels: **public** (no token), **user** (authenticated), **viewer / editor / owner** (active trip membership with at least that role).

## Operations summary

| operationId | Method | Path | Min access | Release |
|---|---|---|---|---|
| [`createInvitation`](#createinvitation) | POST | `/v1/trips/{tripId}/invitations` | owner | R1 |
| [`listInvitations`](#listinvitations) | GET | `/v1/trips/{tripId}/invitations` | owner | R1 |
| [`revokeInvitation`](#revokeinvitation) | DELETE | `/v1/trips/{tripId}/invitations/{invitationId}` | owner | R1 |
| [`previewInvitation`](#previewinvitation) | GET | `/v1/invitations/{token}` | public | R1 |
| [`acceptInvitation`](#acceptinvitation) | POST | `/v1/invitations/{token}/accept` | user | R1 |
| [`declineInvitation`](#declineinvitation) | POST | `/v1/invitations/{token}/decline` | user | R1 |
| [`listMyInvitations`](#listmyinvitations) | GET | `/v1/users/me/invitations` | user | R1 |

## createInvitation

**POST `/v1/trips/{tripId}/invitations`** — Create an invitation

Access: **owner** · Success: **201** · Release: R1

Owner only (editors may not widen access). Max 50 pending invitations per trip.

**Request body:** [InvitationCreate](#schema-invitationcreate)

```json
{
  "kind": "email",
  "email": "sara@example.com",
  "role": "editor",
  "expiresInDays": 7,
  "maxUses": 10
}
```

**Response 201:** [Invitation](#schema-invitation)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000131",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "kind": "email",
  "email": "sara@example.com",
  "role": "editor",
  "status": "pending",
  "maxUses": 1,
  "useCount": 0,
  "expiresAt": "2027-01-12T09:30:00Z",
  "inviteUrl": "https://app.voyage.app/join/it_8f2a...",
  "claimMemberId": null,
  "invitedBy": {
    "id": "018f3c2a-0000-7000-8000-0000000000c1",
    "kind": "user",
    "userId": "018f3c2a-0000-7000-8000-0000000000a1",
    "displayName": "Amr",
    "role": "owner",
    "colorToken": "member-1",
    "avatarUrl": null,
    "joinedAt": "2027-01-05T09:30:00Z",
    "version": 1
  },
  "createdAt": "2027-01-05T09:35:00Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |

**Validation highlights:** `email`: Required for kind=email; `role`: owner cannot be invited; `expiresInDays`: 1-30, default 7; `maxUses`: link only, 1-50, default 10; `claimMemberId`: Optional placeholder to claim

## listInvitations

**GET `/v1/trips/{tripId}/invitations`** — List invitations

Access: **owner** · Success: **200** · Release: R1

**Response 200:** [Invitation](#schema-invitation) list

```json
{
  "data": [
    {
      "id": "018f3c2a-0000-7000-8000-000000000131",
      "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
      "kind": "email",
      "email": "sara@example.com",
      "role": "editor",
      "status": "pending",
      "maxUses": 1,
      "useCount": 0,
      "expiresAt": "2027-01-12T09:30:00Z",
      "inviteUrl": "https://app.voyage.app/join/it_8f2a...",
      "claimMemberId": null,
      "invitedBy": {
        "id": "018f3c2a-0000-7000-8000-0000000000c1",
        "kind": "user",
        "userId": "018f3c2a-0000-7000-8000-0000000000a1",
        "displayName": "Amr",
        "role": "owner",
        "colorToken": "member-1",
        "avatarUrl": null,
        "joinedAt": "2027-01-05T09:30:00Z",
        "version": 1
      },
      "createdAt": "2027-01-05T09:35:00Z"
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

## revokeInvitation

**DELETE `/v1/trips/{tripId}/invitations/{invitationId}`** — Revoke an invitation

Access: **owner** · Success: **204** · Release: R1

**Response 204:** no body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## previewInvitation

**GET `/v1/invitations/{token}`** — Preview an invitation

Access: **public** · Success: **200** · Release: R1

Public, aggressively rate limited, constant-shape responses.

**Response 200:** [InvitationPreview](#schema-invitationpreview)

```json
{
  "tripTitle": "Kyoto in Spring",
  "destinationName": "Kyoto, Japan",
  "startDate": "2027-04-12",
  "endDate": "2027-04-19",
  "inviterName": "Amr",
  "role": "editor",
  "memberCount": 3,
  "status": "pending",
  "requiresEmail": "s***@example.com"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `INVITATION_INVALID` | 404 | Token unknown. |
| `INVITATION_EXPIRED` | 410 | Invitation expired, was revoked, or reached its max uses. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## acceptInvitation

**POST `/v1/invitations/{token}/accept`** — Accept an invitation

Access: **user** · Success: **200** · Release: R1

**Response 200:** [InvitationAccepted](#schema-invitationaccepted)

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
  "member": {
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
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `INVITATION_INVALID` | 404 | Token unknown. |
| `INVITATION_EXPIRED` | 410 | Invitation expired, was revoked, or reached its max uses. |
| `INVITATION_EMAIL_MISMATCH` | 403 | Invitation is bound to a different verified email. |
| `EMAIL_NOT_VERIFIED` | 403 | Action requires a verified email address. |
| `ALREADY_MEMBER` | 409 | Caller is already an active member of the trip. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## declineInvitation

**POST `/v1/invitations/{token}/decline`** — Decline an invitation

Access: **user** · Success: **204** · Release: R1

**Response 204:** no body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `INVITATION_INVALID` | 404 | Token unknown. |
| `INVITATION_EXPIRED` | 410 | Invitation expired, was revoked, or reached its max uses. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## listMyInvitations

**GET `/v1/users/me/invitations`** — Pending email invitations for the caller's verified email

Access: **user** · Success: **200** · Release: R1

**Response 200:** [InvitationPreview](#schema-invitationpreview) list

```json
{
  "data": [
    {
      "tripTitle": "Kyoto in Spring",
      "destinationName": "Kyoto, Japan",
      "startDate": "2027-04-12",
      "endDate": "2027-04-19",
      "inviterName": "Amr",
      "role": "editor",
      "memberCount": 3,
      "status": "pending",
      "requiresEmail": "s***@example.com"
    }
  ]
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

---
## Schemas

<a id="schema-invitationcreate"></a>
### Schema: InvitationCreate

Create an email or link invitation.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `kind` | `enum(email,link)` | ✓ |  | `email` |
| `email` | `email` |  | Required for kind=email | `sara@example.com` |
| `role` | `enum(editor,viewer)` | ✓ | owner cannot be invited | `editor` |
| `expiresInDays` | `int` |  | 1-30, default 7 | `7` |
| `maxUses` | `int` |  | link only, 1-50, default 10 | `10` |
| `claimMemberId` | `uuid` |  | Optional placeholder to claim |  |

<a id="schema-invitation"></a>
### Schema: Invitation

An invitation to join a trip.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ |  |  |
| `tripId` | `uuid` | ✓ |  |  |
| `kind` | `enum(email,link)` | ✓ |  | `email` |
| `email` | `email?` |  | Present for kind=email | `sara@example.com` |
| `role` | `enum(editor,viewer)` | ✓ |  | `editor` |
| `status` | `enum(pending,accepted,declined,revoked,expired)` | ✓ |  | `pending` |
| `maxUses` | `int` | ✓ | 1 for email | `1` |
| `useCount` | `int` | ✓ |  | `0` |
| `expiresAt` | `dt` | ✓ | Default +7 days | `2027-01-12T09:30:00Z` |
| `inviteUrl` | `url?` |  | Returned once on creation for link invites | `https://app.voyage.app/join/it_8f2a...` |
| `claimMemberId` | `uuid?` |  | Placeholder the invitee will take over |  |
| `invitedBy` | `→ Member` | ✓ |  |  |
| `createdAt` | `dt` | ✓ |  | `2027-01-05T09:35:00Z` |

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

<a id="schema-invitationpreview"></a>
### Schema: InvitationPreview

Limited public preview of an invitation (rate limited, no PII beyond names).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `tripTitle` | `str` | ✓ |  | `Kyoto in Spring` |
| `destinationName` | `str?` |  |  | `Kyoto, Japan` |
| `startDate` | `date` | ✓ |  | `2027-04-12` |
| `endDate` | `date` | ✓ |  | `2027-04-19` |
| `inviterName` | `str` | ✓ |  | `Amr` |
| `role` | `enum(editor,viewer)` | ✓ |  | `editor` |
| `memberCount` | `int` | ✓ |  | `3` |
| `status` | `enum(pending,accepted,declined,revoked,expired)` | ✓ |  | `pending` |
| `requiresEmail` | `email?` |  | Masked address the account must verify, if email-bound | `s***@example.com` |

<a id="schema-invitationaccepted"></a>
### Schema: InvitationAccepted

Result of accepting an invitation.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `trip` | `→ Trip` | ✓ |  |  |
| `member` | `→ Member` | ✓ |  |  |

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
