# API Contract — Settlements

> **Status:** Proposed (Phase 1) · **Contract:** `openapi.yaml` · Release indicates earliest use. Apply the SRS §1.4 feature limits on shared operations · **Conventions:** see [API_Standards.md](API_Standards.md).

Base URL: `/v1`. Authentication: `Authorization: Bearer <access token>` unless marked *public*. Errors are `application/problem+json` ([Problem](API_Standards.md#9-error-catalogue)). Minimum access levels: **public** (no token), **user** (authenticated), **viewer / editor / owner** (active trip membership with at least that role).

## Operations summary

| operationId | Method | Path | Min access | Release |
|---|---|---|---|---|
| [`listSettlements`](#listsettlements) | GET | `/v1/trips/{tripId}/settlements` | viewer | R2 |
| [`createSettlement`](#createsettlement) | POST | `/v1/trips/{tripId}/settlements` | editor | R2 |
| [`confirmSettlement`](#confirmsettlement) | POST | `/v1/trips/{tripId}/settlements/{settlementId}/confirm` | viewer | R2 |
| [`rejectSettlement`](#rejectsettlement) | POST | `/v1/trips/{tripId}/settlements/{settlementId}/reject` | viewer | R2 |
| [`cancelSettlement`](#cancelsettlement) | POST | `/v1/trips/{tripId}/settlements/{settlementId}/cancel` | editor | R2 |

## listSettlements

**GET `/v1/trips/{tripId}/settlements`** — List settlements

Access: **viewer** · Success: **200** · Release: R2

**Response 200:** [Settlement](#schema-settlement) list

```json
{
  "data": [
    {
      "id": "018f3c2a-0000-7000-8000-000000000101",
      "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
      "fromMemberId": "018f3c2a-0000-7000-8000-0000000000c3",
      "toMemberId": "018f3c2a-0000-7000-8000-0000000000c1",
      "amount": {
        "amountMinor": 3333,
        "currency": "USD"
      },
      "status": "pending",
      "method": "cash",
      "note": null,
      "settledOn": "2027-04-19",
      "confirmedAt": null,
      "version": 1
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

## createSettlement

**POST `/v1/trips/{tripId}/settlements`** — Record a payment

Access: **editor** · Success: **201** · Release: R2

The caller must be a payment party with editor or owner access. The payee records a confirmed receipt and the payer records a pending payment. Both members must belong to this trip and be active. Send a stable Idempotency-Key on retries. The optional expectedCurrency protects against a change of trip currency before dispatch.

Send a quoted If-Match version for a decision on a pending record. Only the payee can confirm or reject. The payer or owner can cancel. A stale version returns the current payment in Problem.current. Terminal records are immutable. Record a counter-payment for a correction.

**Request body:** [SettlementCreate](#schema-settlementcreate)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000101",
  "fromMemberId": "018f3c2a-0000-7000-8000-0000000000c3",
  "toMemberId": "018f3c2a-0000-7000-8000-0000000000c1",
  "amountMinor": 3333,
  "method": "cash",
  "settledOn": "2027-04-19"
}
```

**Response 201:** [Settlement](#schema-settlement)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000101",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "fromMemberId": "018f3c2a-0000-7000-8000-0000000000c3",
  "toMemberId": "018f3c2a-0000-7000-8000-0000000000c1",
  "amount": {
    "amountMinor": 3333,
    "currency": "USD"
  },
  "status": "pending",
  "method": "cash",
  "note": null,
  "settledOn": "2027-04-19",
  "confirmedAt": null,
  "version": 1
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `MEMBER_NOT_IN_TRIP` | 422 | Referenced member is not an active participant of this trip. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `amountMinor`: > 0, trip base currency

## confirmSettlement

**POST `/v1/trips/{tripId}/settlements/{settlementId}/confirm`** — Confirm receipt (payee)

Access: **viewer** · Success: **200** · Release: R2

Only the active payee may make this decision on a pending receipt in an unarchived trip. The same rule applies to queued sync decisions.

**Response 200:** [Settlement](#schema-settlement)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000101",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "fromMemberId": "018f3c2a-0000-7000-8000-0000000000c3",
  "toMemberId": "018f3c2a-0000-7000-8000-0000000000c1",
  "amount": {
    "amountMinor": 3333,
    "currency": "USD"
  },
  "status": "pending",
  "method": "cash",
  "note": null,
  "settledOn": "2027-04-19",
  "confirmedAt": null,
  "version": 1
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `SETTLEMENT_INVALID_STATE` | 409 | Transition not allowed from the current status or by this actor. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `PRECONDITION_REQUIRED` | 428 | If-Match header is required for this operation. |
| `VERSION_CONFLICT` | 409 | If-Match version is stale; response carries the current entity. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## rejectSettlement

**POST `/v1/trips/{tripId}/settlements/{settlementId}/reject`** — Reject (payee)

Access: **viewer** · Success: **200** · Release: R2

Only the active payee may make this decision on a pending receipt in an unarchived trip. The same rule applies to queued sync decisions.

**Response 200:** [Settlement](#schema-settlement)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000101",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "fromMemberId": "018f3c2a-0000-7000-8000-0000000000c3",
  "toMemberId": "018f3c2a-0000-7000-8000-0000000000c1",
  "amount": {
    "amountMinor": 3333,
    "currency": "USD"
  },
  "status": "pending",
  "method": "cash",
  "note": null,
  "settledOn": "2027-04-19",
  "confirmedAt": null,
  "version": 1
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `SETTLEMENT_INVALID_STATE` | 409 | Transition not allowed from the current status or by this actor. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `PRECONDITION_REQUIRED` | 428 | If-Match header is required for this operation. |
| `VERSION_CONFLICT` | 409 | If-Match version is stale; response carries the current entity. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## cancelSettlement

**POST `/v1/trips/{tripId}/settlements/{settlementId}/cancel`** — Cancel a pending settlement (payer or owner)

Access: **editor** · Success: **200** · Release: R2

**Response 200:** [Settlement](#schema-settlement)

```json
{
  "id": "018f3c2a-0000-7000-8000-000000000101",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "fromMemberId": "018f3c2a-0000-7000-8000-0000000000c3",
  "toMemberId": "018f3c2a-0000-7000-8000-0000000000c1",
  "amount": {
    "amountMinor": 3333,
    "currency": "USD"
  },
  "status": "pending",
  "method": "cash",
  "note": null,
  "settledOn": "2027-04-19",
  "confirmedAt": null,
  "version": 1
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `SETTLEMENT_INVALID_STATE` | 409 | Transition not allowed from the current status or by this actor. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `PRECONDITION_REQUIRED` | 428 | If-Match header is required for this operation. |
| `VERSION_CONFLICT` | 409 | If-Match version is stale; response carries the current entity. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

---
## Schemas

<a id="schema-settlement"></a>
### Schema: Settlement

A payment between two members in the trip base currency.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ |  |  |
| `tripId` | `uuid` | ✓ |  |  |
| `fromMemberId` | `uuid` | ✓ | Payer |  |
| `toMemberId` | `uuid` | ✓ | Payee |  |
| `amount` | `→ Money` | ✓ | Trip base currency |  |
| `status` | `enum(pending,confirmed,rejected,cancelled)` | ✓ |  | `pending` |
| `method` | `str?` |  | e.g. cash, bank transfer | `cash` |
| `note` | `str?` |  |  |  |
| `settledOn` | `date` | ✓ |  | `2027-04-19` |
| `confirmedAt` | `dt?` |  |  |  |
| `version` | `int` | ✓ |  | `1` |

<a id="schema-money"></a>
### Schema: Money

Currency-specific minor-unit money value. amountMinor is a signed integer in the currency's minor unit (JPY exponent 0, USD 2, KWD 3).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `amountMinor` | `int` | ✓ | Integer, | `value` |
| `currency` | `cur` | ✓ | ISO 4217 uppercase; must exist in /meta/config currencies | `USD` |

<a id="schema-settlementcreate"></a>
### Schema: SettlementCreate

Record a payment.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` |  | Optional client UUIDv7 |  |
| `fromMemberId` | `uuid` | ✓ |  |  |
| `toMemberId` | `uuid` | ✓ |  |  |
| `amountMinor` | `int` | ✓ | > 0, trip base currency | `3333` |
| `expectedCurrency` | `cur` | | Must match the current trip currency if supplied | `USD` |
| `method` | `str` |  |  | `cash` |
| `note` | `str` |  |  |  |
| `settledOn` | `date` | ✓ |  | `2027-04-19` |
