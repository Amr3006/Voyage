# API Contract — Expenses

> Sprint 10 local behavior · Confirm rates in base units per original currency unit with up to eight decimal places. Convert with half-even rounding and allocate base minor units proportionally using largest remainders. Reject restores into a changed base currency. GET /fx/rates reads local quotes. Offer manual entry on a miss.

> **Status:** Proposed (Phase 1) · **Contract:** `openapi.yaml` · Release indicates earliest use. Apply the SRS §1.4 feature limits on shared operations · **Conventions:** see [API_Standards.md](API_Standards.md).

Base URL: `/v1`. Authentication: `Authorization: Bearer <access token>` unless marked *public*. Errors are `application/problem+json` ([Problem](API_Standards.md#9-error-catalogue)). Minimum access levels: **public** (no token), **user** (authenticated), **viewer / editor / owner** (active trip membership with at least that role).

> This contract covers **Expenses, Budget, Balances, Settlement suggestions and FX suggestions** (the ledger module). Settlement records are in [API_Contract_Settlements.md](API_Contract_Settlements.md).

## Local Sprint 7 surface

Migration 006 enables unfiltered cursor paging, expense create, get, patch, delete, restore and balances. Owners and editors may request deleted rows. Use rate one for the trip currency. Migration 008 enables confirmed foreign rates. Send a stable client UUIDv7 and Idempotency-Key on create. Send a quoted version in If-Match on patch and delete. Restore also checks a supplied version. A stale write can return the latest expense in Problem.current. Changing the amount or method requires split inputs. Removed members may remain in historical balances by member ID. Migration 007 adds confirmed settlement effects and advisory suggestions. Later filters, export and budget operations remain roadmap items.

## Operations summary

| operationId | Method | Path | Min access | Release |
|---|---|---|---|---|
| [`listExpenses`](#listexpenses) | GET | `/v1/trips/{tripId}/expenses` | viewer | R2 |
| [`createExpense`](#createexpense) | POST | `/v1/trips/{tripId}/expenses` | editor | R2 |
| [`getExpense`](#getexpense) | GET | `/v1/trips/{tripId}/expenses/{expenseId}` | viewer | R2 |
| [`updateExpense`](#updateexpense) | PATCH | `/v1/trips/{tripId}/expenses/{expenseId}` | editor | R2 |
| [`deleteExpense`](#deleteexpense) | DELETE | `/v1/trips/{tripId}/expenses/{expenseId}` | editor | R2 |
| [`restoreExpense`](#restoreexpense) | POST | `/v1/trips/{tripId}/expenses/{expenseId}/restore` | editor | R2 |
| [`getBalances`](#getbalances) | GET | `/v1/trips/{tripId}/balances` | viewer | R2 |
| [`getSettlementSuggestions`](#getsettlementsuggestions) | GET | `/v1/trips/{tripId}/settlement-suggestions` | viewer | R2 |
| [`getBudget`](#getbudget) | GET | `/v1/trips/{tripId}/budget` | viewer | R4+ |
| [`putBudget`](#putbudget) | PUT | `/v1/trips/{tripId}/budget` | editor | R4+ |
| [`getFxRate`](#getfxrate) | GET | `/v1/fx/rates` | user | R3 |
| [`exportExpensesCsv`](#exportexpensescsv) | GET | `/v1/trips/{tripId}/expenses.csv` | viewer | R4+ |

## listExpenses

**GET `/v1/trips/{tripId}/expenses`** — List expenses

Access: **viewer** · Success: **200** · Release: R2

**Parameters**

| Name | Type | Notes |
|---|---|---|
| `category` | enum |  |
| `paidBy` | uuid |  |
| `from` | date |  |
| `to` | date |  |
| `q` | string |  |
| `includeDeleted` | bool |  |

**Response 200:** [Expense](#schema-expense) list

```json
{
  "data": [
    {
      "id": "018f3c2a-0000-7000-8000-0000000000f1",
      "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
      "title": "Ramen at Ichiran",
      "category": "food",
      "amount": {
        "amountMinor": 12000,
        "currency": "JPY"
      },
      "fxRate": "0.00670000",
      "baseAmount": {
        "amountMinor": 8040,
        "currency": "USD"
      },
      "paidByMemberId": "018f3c2a-0000-7000-8000-0000000000c2",
      "expenseDate": "2027-04-14",
      "splitMethod": "equal",
      "splits": [
        {
          "memberId": "018f3c2a-0000-7000-8000-0000000000c1",
          "shareMinor": 6000,
          "baseShareMinor": 4020,
          "weight": null
        },
        {
          "memberId": "018f3c2a-0000-7000-8000-0000000000c2",
          "shareMinor": 6000,
          "baseShareMinor": 4020,
          "weight": null
        }
      ],
      "notes": null,
      "itineraryItemId": null,
      "receiptDocumentId": null,
      "version": 1,
      "createdBy": "018f3c2a-0000-7000-8000-0000000000a1",
      "updatedAt": "2027-04-14T12:15:00Z",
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

## createExpense

**POST `/v1/trips/{tripId}/expenses`** — Create an expense

Access: **editor** · Success: **201** · Release: R2

Single transaction: expense + splits + change_log. Server recomputes shares with largest-remainder allocation.

**Request body:** [ExpenseCreate](#schema-expensecreate)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000f1",
  "title": "Ramen at Ichiran",
  "category": "food",
  "amount": {
    "amountMinor": 12000,
    "currency": "JPY"
  },
  "fxRate": "0.00670000",
  "paidByMemberId": "018f3c2a-0000-7000-8000-0000000000c2",
  "expenseDate": "2027-04-14",
  "splitMethod": "equal",
  "splits": [
    {
      "memberId": "018f3c2a-0000-7000-8000-0000000000c1"
    },
    {
      "memberId": "018f3c2a-0000-7000-8000-0000000000c2"
    }
  ]
}
```

**Response 201:** [Expense](#schema-expense)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000f1",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "title": "Ramen at Ichiran",
  "category": "food",
  "amount": {
    "amountMinor": 12000,
    "currency": "JPY"
  },
  "fxRate": "0.00670000",
  "baseAmount": {
    "amountMinor": 8040,
    "currency": "USD"
  },
  "paidByMemberId": "018f3c2a-0000-7000-8000-0000000000c2",
  "expenseDate": "2027-04-14",
  "splitMethod": "equal",
  "splits": [
    {
      "memberId": "018f3c2a-0000-7000-8000-0000000000c1",
      "shareMinor": 6000,
      "baseShareMinor": 4020,
      "weight": null
    },
    {
      "memberId": "018f3c2a-0000-7000-8000-0000000000c2",
      "shareMinor": 6000,
      "baseShareMinor": 4020,
      "weight": null
    }
  ],
  "notes": null,
  "itineraryItemId": null,
  "receiptDocumentId": null,
  "version": 1,
  "createdBy": "018f3c2a-0000-7000-8000-0000000000a1",
  "updatedAt": "2027-04-14T12:15:00Z",
  "deletedAt": null
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `SPLIT_SUM_MISMATCH` | 422 | Split inputs do not sum to the amount (exact), 10000 bps (percent) or are invalid (shares). |
| `MEMBER_NOT_IN_TRIP` | 422 | Referenced member is not an active participant of this trip. |
| `CURRENCY_UNSUPPORTED` | 422 | Currency is not in the supported ISO 4217 subset. |
| `FX_RATE_REQUIRED` | 422 | Foreign-currency expense needs an explicit fxRate. |
| `TRIP_ARCHIVED` | 409 | Archived trips are read-only; unarchive first. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `category`: default other; `fxRate`: Required when currency != trip base; decimal string; `splits`: Participants included in the split (>= 1)

## getExpense

**GET `/v1/trips/{tripId}/expenses/{expenseId}`** — Get an expense

Access: **viewer** · Success: **200** · Release: R2

**Response 200:** [Expense](#schema-expense)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000f1",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "title": "Ramen at Ichiran",
  "category": "food",
  "amount": {
    "amountMinor": 12000,
    "currency": "JPY"
  },
  "fxRate": "0.00670000",
  "baseAmount": {
    "amountMinor": 8040,
    "currency": "USD"
  },
  "paidByMemberId": "018f3c2a-0000-7000-8000-0000000000c2",
  "expenseDate": "2027-04-14",
  "splitMethod": "equal",
  "splits": [
    {
      "memberId": "018f3c2a-0000-7000-8000-0000000000c1",
      "shareMinor": 6000,
      "baseShareMinor": 4020,
      "weight": null
    },
    {
      "memberId": "018f3c2a-0000-7000-8000-0000000000c2",
      "shareMinor": 6000,
      "baseShareMinor": 4020,
      "weight": null
    }
  ],
  "notes": null,
  "itineraryItemId": null,
  "receiptDocumentId": null,
  "version": 1,
  "createdBy": "018f3c2a-0000-7000-8000-0000000000a1",
  "updatedAt": "2027-04-14T12:15:00Z",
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

## updateExpense

**PATCH `/v1/trips/{tripId}/expenses/{expenseId}`** — Update an expense

Access: **editor** · Success: **200** · Release: R2

Monetary fields never auto-merge: any concurrent change yields VERSION_CONFLICT (manual resolution).

**Request body:** [ExpenseUpdate](#schema-expenseupdate)

```json
{
  "title": "Ramen dinner",
  "category": "food",
  "amount": {
    "amountMinor": 13000,
    "currency": "JPY"
  },
  "fxRate": "0.00670000",
  "paidByMemberId": "018f3c2a-0000-7000-8000-0000000000c2",
  "expenseDate": "2027-04-14",
  "splitMethod": "equal",
  "splits": [
    {
      "memberId": "018f3c2a-0000-7000-8000-0000000000c1"
    },
    {
      "memberId": "018f3c2a-0000-7000-8000-0000000000c2"
    }
  ],
  "notes": null,
  "receiptDocumentId": null
}
```

**Response 200:** [Expense](#schema-expense)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000f1",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "title": "Ramen at Ichiran",
  "category": "food",
  "amount": {
    "amountMinor": 12000,
    "currency": "JPY"
  },
  "fxRate": "0.00670000",
  "baseAmount": {
    "amountMinor": 8040,
    "currency": "USD"
  },
  "paidByMemberId": "018f3c2a-0000-7000-8000-0000000000c2",
  "expenseDate": "2027-04-14",
  "splitMethod": "equal",
  "splits": [
    {
      "memberId": "018f3c2a-0000-7000-8000-0000000000c1",
      "shareMinor": 6000,
      "baseShareMinor": 4020,
      "weight": null
    },
    {
      "memberId": "018f3c2a-0000-7000-8000-0000000000c2",
      "shareMinor": 6000,
      "baseShareMinor": 4020,
      "weight": null
    }
  ],
  "notes": null,
  "itineraryItemId": null,
  "receiptDocumentId": null,
  "version": 1,
  "createdBy": "018f3c2a-0000-7000-8000-0000000000a1",
  "updatedAt": "2027-04-14T12:15:00Z",
  "deletedAt": null
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `SPLIT_SUM_MISMATCH` | 422 | Split inputs do not sum to the amount (exact), 10000 bps (percent) or are invalid (shares). |
| `VERSION_CONFLICT` | 409 | If-Match version is stale; response carries the current entity. |
| `ENTITY_DELETED` | 409 | Entity was deleted concurrently; use restore or discard. |
| `PRECONDITION_REQUIRED` | 428 | If-Match header is required for this operation. |
| `FX_RATE_REQUIRED` | 422 | Foreign-currency expense needs an explicit fxRate. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `splits`: Required whenever splitMethod/amount/fxRate changes

## deleteExpense

**DELETE `/v1/trips/{tripId}/expenses/{expenseId}`** — Delete (tombstone) an expense

Access: **editor** · Success: **204** · Release: R2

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

## restoreExpense

**POST `/v1/trips/{tripId}/expenses/{expenseId}/restore`** — Restore a deleted expense

Access: **editor** · Success: **200** · Release: R2

**Response 200:** [Expense](#schema-expense)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000000f1",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "title": "Ramen at Ichiran",
  "category": "food",
  "amount": {
    "amountMinor": 12000,
    "currency": "JPY"
  },
  "fxRate": "0.00670000",
  "baseAmount": {
    "amountMinor": 8040,
    "currency": "USD"
  },
  "paidByMemberId": "018f3c2a-0000-7000-8000-0000000000c2",
  "expenseDate": "2027-04-14",
  "splitMethod": "equal",
  "splits": [
    {
      "memberId": "018f3c2a-0000-7000-8000-0000000000c1",
      "shareMinor": 6000,
      "baseShareMinor": 4020,
      "weight": null
    },
    {
      "memberId": "018f3c2a-0000-7000-8000-0000000000c2",
      "shareMinor": 6000,
      "baseShareMinor": 4020,
      "weight": null
    }
  ],
  "notes": null,
  "itineraryItemId": null,
  "receiptDocumentId": null,
  "version": 1,
  "createdBy": "018f3c2a-0000-7000-8000-0000000000a1",
  "updatedAt": "2027-04-14T12:15:00Z",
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

## getBalances

**GET `/v1/trips/{tripId}/balances`** — Per-member balances (derived, deterministic)

Access: **viewer** · Success: **200** · Release: R2

Computed from confirmed ledger rows on read; never stored.

**Response 200:** [BalancesResponse](#schema-balancesresponse)

```json
{
  "baseCurrency": "USD",
  "balances": [
    {
      "memberId": "018f3c2a-0000-7000-8000-0000000000c1",
      "paid": {
        "amountMinor": 10000,
        "currency": "USD"
      },
      "owed": {
        "amountMinor": 7354,
        "currency": "USD"
      },
      "settled": {
        "amountMinor": 0,
        "currency": "USD"
      },
      "net": {
        "amountMinor": 2646,
        "currency": "USD"
      }
    },
    {
      "memberId": "018f3c2a-0000-7000-8000-0000000000c2",
      "paid": {
        "amountMinor": 8040,
        "currency": "USD"
      },
      "owed": {
        "amountMinor": 7353,
        "currency": "USD"
      },
      "settled": {
        "amountMinor": 0,
        "currency": "USD"
      },
      "net": {
        "amountMinor": 687,
        "currency": "USD"
      }
    },
    {
      "memberId": "018f3c2a-0000-7000-8000-0000000000c3",
      "paid": {
        "amountMinor": 0,
        "currency": "USD"
      },
      "owed": {
        "amountMinor": 3333,
        "currency": "USD"
      },
      "settled": {
        "amountMinor": 0,
        "currency": "USD"
      },
      "net": {
        "amountMinor": -3333,
        "currency": "USD"
      }
    }
  ],
  "asOfSeq": 128
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## getSettlementSuggestions

**GET `/v1/trips/{tripId}/settlement-suggestions`** — Minimal-transfer settlement plan

Access: **viewer** · Success: **200** · Release: R2

**Response 200:** [SuggestionsResponse](#schema-suggestionsresponse)

```json
{
  "algorithm": "optimal",
  "transfers": [
    {
      "fromMemberId": "018f3c2a-0000-7000-8000-0000000000c3",
      "toMemberId": "018f3c2a-0000-7000-8000-0000000000c1",
      "amount": {
        "amountMinor": 2646,
        "currency": "USD"
      }
    },
    {
      "fromMemberId": "018f3c2a-0000-7000-8000-0000000000c3",
      "toMemberId": "018f3c2a-0000-7000-8000-0000000000c2",
      "amount": {
        "amountMinor": 687,
        "currency": "USD"
      }
    }
  ],
  "asOfSeq": 128
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## getBudget

**GET `/v1/trips/{tripId}/budget`** — Budget vs spend

Access: **viewer** · Success: **200** · Release: R4+

**Response 200:** [BudgetStatus](#schema-budgetstatus)

```json
{
  "baseCurrency": "USD",
  "lines": [
    {
      "category": "food",
      "limit": {
        "amountMinor": 80000,
        "currency": "USD"
      },
      "spent": {
        "amountMinor": 21400,
        "currency": "USD"
      },
      "planned": {
        "amountMinor": 9000,
        "currency": "USD"
      },
      "state": "ok"
    }
  ],
  "asOfSeq": 128
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## putBudget

**PUT `/v1/trips/{tripId}/budget`** — Replace budget lines

Access: **editor** · Success: **200** · Release: R4+

**Request body:** [BudgetLinesPut](#schema-budgetlinesput)

```json
{
  "lines": [
    {
      "category": "food",
      "limitMinor": 80000
    }
  ]
}
```

**Response 200:** [BudgetStatus](#schema-budgetstatus)

```json
{
  "baseCurrency": "USD",
  "lines": [
    {
      "category": "food",
      "limit": {
        "amountMinor": 80000,
        "currency": "USD"
      },
      "spent": {
        "amountMinor": 21400,
        "currency": "USD"
      },
      "planned": {
        "amountMinor": 9000,
        "currency": "USD"
      },
      "state": "ok"
    }
  ],
  "asOfSeq": 128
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

**Validation highlights:** `lines`: At most one per category (+ one overall)

## getFxRate

**GET `/v1/fx/rates`** — Suggested FX rate

Access: **user** · Success: **200** · Release: R3

Suggestion only. The rate stored on an expense is the one the user confirmed.

**Parameters**

| Name | Type | Notes |
|---|---|---|
| `base` | currency required |  |
| `quote` | currency required |  |
| `date` | date | default today |

**Response 200:** [FxRate](#schema-fxrate)

```json
{
  "base": "JPY",
  "quote": "USD",
  "date": "2027-04-14",
  "rate": "0.00670000",
  "source": "ECB via Frankfurter"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `CURRENCY_UNSUPPORTED` | 422 | Currency is not in the supported ISO 4217 subset. |
| `PROVIDER_UNAVAILABLE` | 503 | Geocoding, routing or FX provider is unavailable. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## exportExpensesCsv

**GET `/v1/trips/{tripId}/expenses.csv`** — Export expenses as CSV

Access: **viewer** · Success: **200** · Release: R4+

**Response:** `text/csv` body.

**Errors**

| Code | HTTP | When |
|---|---|---|
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

---
## Schemas

<a id="schema-expense"></a>
### Schema: Expense

A shared expense with computed splits.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ |  |  |
| `tripId` | `uuid` | ✓ |  |  |
| `title` | `str` | ✓ | 1-160 | `Ramen at Ichiran` |
| `category` | `enum(lodging,transport,food,activities,shopping,fees,other)` | ✓ |  | `food` |
| `amount` | `→ Money` | ✓ | Original currency |  |
| `fxRate` | `str` | ✓ | Decimal string, up to 8 dp, expense currency -> base | `0.00670000` |
| `baseAmount` | `→ Money` | ✓ | Rounded half-even from amount x fxRate |  |
| `paidByMemberId` | `uuid` | ✓ |  |  |
| `expenseDate` | `date` | ✓ |  | `2027-04-14` |
| `splitMethod` | `enum(equal,exact,percent,shares)` | ✓ |  | `equal` |
| `splits` | `[→ Split]` | ✓ |  |  |
| `notes` | `str?` |  |  |  |
| `itineraryItemId` | `uuid?` |  |  |  |
| `receiptDocumentId` | `uuid?` |  |  |  |
| `version` | `int` | ✓ |  | `1` |
| `createdBy` | `uuid` | ✓ |  |  |
| `updatedAt` | `dt` | ✓ |  | `2027-04-14T12:15:00Z` |
| `deletedAt` | `dt?` |  |  |  |

<a id="schema-money"></a>
### Schema: Money

Currency-specific minor-unit money value. amountMinor is a signed integer in the currency's minor unit (JPY exponent 0, USD 2, KWD 3).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `amountMinor` | `int` | ✓ | Integer, | `value` |
| `currency` | `cur` | ✓ | ISO 4217 uppercase; must exist in /meta/config currencies | `USD` |

<a id="schema-split"></a>
### Schema: Split

Computed per-member share (authoritative).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `memberId` | `uuid` | ✓ |  |  |
| `shareMinor` | `int` | ✓ | In expense currency; sums to amount | `6000` |
| `baseShareMinor` | `int` | ✓ | In trip base currency; sums to baseAmount | `4020` |
| `weight` | `int?` |  | Persisted input weight (bps or shares) |  |

<a id="schema-expensecreate"></a>
### Schema: ExpenseCreate

Create an expense. Splits are recomputed server-side; client-provided shareMinor is never trusted.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` |  | Optional client UUIDv7 |  |
| `title` | `str` | ✓ |  | `Ramen at Ichiran` |
| `category` | `enum(lodging,transport,food,activities,shopping,fees,other)` |  | default other | `food` |
| `amount` | `→ Money` | ✓ |  |  |
| `fxRate` | `str` |  | Required when currency != trip base; decimal string | `0.00670000` |
| `paidByMemberId` | `uuid` | ✓ |  |  |
| `expenseDate` | `date` | ✓ |  | `2027-04-14` |
| `splitMethod` | `enum(equal,exact,percent,shares)` | ✓ |  | `equal` |
| `splits` | `[→ SplitInput]` | ✓ | Participants included in the split (>= 1) |  |
| `notes` | `str` |  |  |  |
| `itineraryItemId` | `uuid` |  |  |  |
| `receiptDocumentId` | `uuid` |  |  |  |

<a id="schema-splitinput"></a>
### Schema: SplitInput

Per-member split input; interpretation depends on splitMethod.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `memberId` | `uuid` | ✓ | Active member of the trip |  |
| `amountMinor` | `int` |  | exact: required, in expense currency |  |
| `percentBps` | `int` |  | percent: basis points (10000 = 100%) | `5000` |
| `shares` | `int` |  | shares: positive integer weight | `1` |

<a id="schema-expenseupdate"></a>
### Schema: ExpenseUpdate

Partial update; requires If-Match. Changing amount, currency, fxRate, payer or splits re-runs allocation atomically.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `title` | `str` |  |  | `Ramen dinner` |
| `category` | `enum(lodging,transport,food,activities,shopping,fees,other)` |  |  | `food` |
| `amount` | `→ Money` |  |  |  |
| `fxRate` | `str` |  |  | `0.00670000` |
| `paidByMemberId` | `uuid` |  |  |  |
| `expenseDate` | `date` |  |  | `2027-04-14` |
| `splitMethod` | `enum(equal,exact,percent,shares)` |  |  | `equal` |
| `splits` | `[→ SplitInput]` |  | Required whenever splitMethod/amount/fxRate changes |  |
| `notes` | `str?` |  |  |  |
| `receiptDocumentId` | `uuid?` |  |  |  |

<a id="schema-balancesresponse"></a>
### Schema: BalancesResponse

All balances plus pairwise debts.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `baseCurrency` | `cur` | ✓ |  | `USD` |
| `balances` | `[→ Balance]` | ✓ | Sum of net is exactly 0 |  |
| `asOfSeq` | `int` | ✓ | Trip change_seq the calculation reflects | `128` |

<a id="schema-balance"></a>
### Schema: Balance

Net position of one member in the trip base currency.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `memberId` | `uuid` | ✓ |  |  |
| `paid` | `→ Money` | ✓ | Sum of base amounts paid |  |
| `owed` | `→ Money` | ✓ | Sum of base shares |  |
| `settled` | `→ Money` | ✓ | Net confirmed settlements (+ = paid out) |  |
| `net` | `→ Money` | ✓ | paid - owed + settled; positive = is owed money |  |

<a id="schema-suggestionsresponse"></a>
### Schema: SuggestionsResponse

Minimal-transfer plan.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `algorithm` | `enum(greedy,optimal)` | ✓ | optimal for <= 12 non-zero members | `optimal` |
| `transfers` | `[→ SettlementSuggestion]` | ✓ |  |  |
| `asOfSeq` | `int` | ✓ |  | `128` |

<a id="schema-settlementsuggestion"></a>
### Schema: SettlementSuggestion

A proposed payment that clears balances.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `fromMemberId` | `uuid` | ✓ |  |  |
| `toMemberId` | `uuid` | ✓ |  |  |
| `amount` | `→ Money` | ✓ |  |  |

<a id="schema-budgetstatus"></a>
### Schema: BudgetStatus

Budget versus actual and planned spend.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `baseCurrency` | `cur` | ✓ |  | `USD` |
| `lines` | `[→ BudgetStatusLine]` | ✓ |  |  |
| `asOfSeq` | `int` | ✓ |  | `128` |

<a id="schema-budgetstatusline"></a>
### Schema: BudgetStatusLine

One budget row with progress.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `category` | `enum(lodging,transport,food,activities,shopping,fees,other)?` |  | Null = overall | `food` |
| `limit` | `→ Money?` |  | Null if no limit set |  |
| `spent` | `→ Money` | ✓ | Actual (expenses) |  |
| `planned` | `→ Money` | ✓ | Item estimates + bookings not yet expensed |  |
| `state` | `enum(ok,warning,over)` | ✓ | warning >= 80%, over > 100% of limit | `ok` |

<a id="schema-budgetlinesput"></a>
### Schema: BudgetLinesPut

Replace the trip budget (idempotent PUT).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `lines` | `[→ BudgetLineInput]` | ✓ | At most one per category (+ one overall) |  |

<a id="schema-budgetlineinput"></a>
### Schema: BudgetLineInput

Budget input line.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `category` | `enum(lodging,transport,food,activities,shopping,fees,other)?` |  | Null = overall | `food` |
| `limitMinor` | `int` | ✓ | >= 0, in trip base currency | `80000` |

<a id="schema-fxrate"></a>
### Schema: FxRate

Suggested exchange rate (informational; the user confirms the rate stored on the expense).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `base` | `cur` | ✓ |  | `JPY` |
| `quote` | `cur` | ✓ |  | `USD` |
| `date` | `date` | ✓ |  | `2027-04-14` |
| `rate` | `str` | ✓ | Decimal string, 8 dp | `0.00670000` |
| `source` | `str` | ✓ |  | `ECB via Frankfurter` |
