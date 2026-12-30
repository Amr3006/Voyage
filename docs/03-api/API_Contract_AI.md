# API Contract — AI

### Sprint 13 local contract

An active editor or owner posts a prompt (1–2,000 trimmed characters) to generate-itinerary. Optional dayDates must be unique and in range. Constraints accept pace (relaxed, balanced, fast), budgetLevel (low, moderate, high) and up to six distinct mustIncludeSavedPlaceIds from the trip. The default fill_empty skips occupied days. Append and the compatibility value replace_ideas add suggestions without deleting Ideas or scheduled stops. A request with no room or missing required places fails validation.

A new request returns 202 with a private generating proposal and conversationId. Retry the same body and Idempotency-Key to recover its current state. Read getProposal until pending or failed. Failure summary carries a safe error code. Successful publication creates a private inbox entry and ai.proposal.ready hint unless muted. Polling works without a socket. A generated create can include dayHash, placeVersion and args.savedPlaceId for stale checks. Only approved creates become shared. No prompt is stored in chat or passed to the adapter.

### Sprint 12 local contract

Conversation creation follows UC-20 and permits viewers. Chats and proposals are private to the caller and require current trip membership. Edits and approvals require an editor or owner on a writable trip. Assistant messages stream after the transaction commits. The done event includes citations with item IDs and display labels. A repeated clientMessageId or Idempotency-Key replays the saved events. Reusing a key with different content fails validation.

Approval closes the proposal. The response reports each selected operation, including skipped stale targets. An empty selection rejects all. A repeated decision with the same key and selection returns the stored response. New decisions on closed proposals return 409 and expired proposals return 410.

> **Status:** Proposed (Phase 1) · **Contract:** `openapi.yaml` · Release indicates earliest use. Apply the SRS §1.4 feature limits on shared operations · **Conventions:** see [API_Standards.md](API_Standards.md).

Base URL: `/v1`. Authentication: `Authorization: Bearer <access token>` unless marked *public*. Errors are `application/problem+json` ([Problem](API_Standards.md#9-error-catalogue)). Minimum access levels: **public** (no token), **user** (authenticated), **viewer / editor / owner** (active trip membership with at least that role).

## Operations summary

| operationId | Method | Path | Min access | Release |
|---|---|---|---|---|
| [`checkAiSafety`](#checkaisafety) | POST | `/v1/ai/check` | user | R3 |
| [`getAiStatus`](#getaistatus) | GET | `/v1/ai/status` | user | R3 |
| [`createConversation`](#createconversation) | POST | `/v1/trips/{tripId}/ai/conversations` | viewer | R3 |
| [`listConversations`](#listconversations) | GET | `/v1/trips/{tripId}/ai/conversations` | viewer | R3 |
| [`deleteConversation`](#deleteconversation) | DELETE | `/v1/ai/conversations/{conversationId}` | user | R3 |
| [`listConversationMessages`](#listconversationmessages) | GET | `/v1/ai/conversations/{conversationId}/messages` | user | R3 |
| [`sendAiMessage`](#sendaimessage) | POST | `/v1/ai/conversations/{conversationId}/messages` | user | R3 |
| [`generateItinerary`](#generateitinerary) | POST | `/v1/trips/{tripId}/ai/generate-itinerary` | editor | R3 |
| [`listProposals`](#listproposals) | GET | `/v1/trips/{tripId}/ai/proposals` | viewer | R3 |
| [`getProposal`](#getproposal) | GET | `/v1/ai/proposals/{proposalId}` | user | R3 |
| [`approveProposal`](#approveproposal) | POST | `/v1/ai/proposals/{proposalId}/approve` | editor | R3 |
| [`rejectProposal`](#rejectproposal) | POST | `/v1/ai/proposals/{proposalId}/reject` | user | R3 |
| [`extractFromDocument`](#extractfromdocument) | POST | `/v1/trips/{tripId}/documents/{documentId}/extract` | editor | R4+ |
| [`getRecommendations`](#getrecommendations) | POST | `/v1/trips/{tripId}/ai/recommendations` | viewer | R4+ |

## checkAiSafety

**POST `/v1/ai/check`** — Local fixture diagnostic

Access: **user** · Success: **200** · Release: R3

Send an empty object or a tripId for an accessible trip. A successful response names the primary or secondary fixture. Status advertises assistant, edit and generate support. Roles and trip state determine access. Both this operation and status return AI_DISABLED when either consent or the global flag is off. Each admitted attempt reserves 64 fixture tokens even on failure. Exhaustion returns 429 and provider outage returns 503.

## getAiStatus

**GET `/v1/ai/status`** — AI availability and quota

Access: **user** · Success: **200** · Release: R3

**Response 200:** [AiStatus](#schema-aistatus)

```json
{
  "enabled": true,
  "providerHealthy": true,
  "quotaRemainingTokens": 9936,
  "quotaResetsAt": "2027-04-14T00:00:00Z",
  "capabilities": ["assistant", "edit"]
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `AI_DISABLED` | 403 | User consent or platform enablement missing. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## createConversation

**POST `/v1/trips/{tripId}/ai/conversations`** — Start a conversation

Access: **viewer** · Success: **201** · Release: R3

**Response 201:** [AiConversation](#schema-aiconversation)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000001b1",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "title": "Plan day 3",
  "createdAt": "2027-04-13T02:00:00Z",
  "updatedAt": "2027-04-13T02:05:00Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `AI_DISABLED` | 403 | The user has not enabled AI features or the platform flag is off. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## listConversations

**GET `/v1/trips/{tripId}/ai/conversations`** — List the caller's conversations

Access: **viewer** · Success: **200** · Release: R3

**Response 200:** [AiConversation](#schema-aiconversation) list

```json
{
  "data": [
    {
      "id": "018f3c2a-0000-7000-8000-0000000001b1",
      "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
      "title": "Plan day 3",
      "createdAt": "2027-04-13T02:00:00Z",
      "updatedAt": "2027-04-13T02:05:00Z"
    }
  ]
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `AI_DISABLED` | 403 | The user has not enabled AI features or the platform flag is off. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## deleteConversation

**DELETE `/v1/ai/conversations/{conversationId}`** — Delete private history

Access: **user** · Success: **204** · Release: R3

Requires current membership and conversation ownership. Removes associated proposals. Approved itinerary changes survive.

## listConversationMessages

**GET `/v1/ai/conversations/{conversationId}/messages`** — List messages

Access: **user** · Success: **200** · Release: R3

**Response 200:** [AiMessage](#schema-aimessage) list

```json
{
  "data": [
    {
      "id": "018f3c2a-0000-7000-8000-0000000001c1",
      "role": "assistant",
      "content": [
        {
          "type": "text",
          "text": "I can move it. Review the proposal below."
        }
      ],
      "proposalId": "018f3c2a-0000-7000-8000-0000000001d1",
      "createdAt": "2027-04-13T02:01:00Z"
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
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## sendAiMessage

**POST `/v1/ai/conversations/{conversationId}/messages`** — Send a message (SSE stream)

Access: **user** · Success: **200** · Release: R3

Response is text/event-stream: events `token`, `tool_status`, `proposal`, `done`, `error`. Read tools run with the caller's permissions; write tools only create proposals.

**Request body:** [AiMessageRequest](#schema-aimessagerequest)

```json
{
  "content": "Move the Nishiki Market visit to Tuesday morning.",
  "clientMessageId": "018f3c2a-0000-7000-8000-0000000001c1"
}
```

**Response:** `text/event-stream`

```text
event: token
data: {"text":"I can move it"}

event: tool_status
data: {"tool":"get_day","status":"done"}

event: proposal
data: {"proposalId":"018f3c2a-0000-7000-8000-0000000001d1"}

event: done
data: {"messageId":"018f3c2a-0000-7000-8000-0000000001c1","usage":{"inputTokens":1850,"outputTokens":212}}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `AI_DISABLED` | 403 | The user has not enabled AI features or the platform flag is off. |
| `AI_QUOTA_EXCEEDED` | 429 | Daily token or request budget exhausted. |
| `AI_UNAVAILABLE` | 503 | Provider unavailable; core features unaffected. |
| `AI_OUTPUT_INVALID` | 502 | Model output failed schema or grounding validation after retries. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `content`: 1-4000 chars; `clientMessageId`: Idempotency for retries

## generateItinerary

**POST `/v1/trips/{tripId}/ai/generate-itinerary`** — Generate itinerary proposal (async)

Access: **editor** · Success: **202** · Release: R3

Returns a proposal in status=generating; completion is signalled by WebSocket `ai.proposal.ready` and a notification.

**Request body:** [GenerateItineraryRequest](#schema-generateitineraryrequest)

```json
{
  "prompt": "Relaxed food-focused days with one temple per day.",
  "dayDates": [
    "2027-04-13"
  ],
  "mode": "fill_empty",
  "constraints": {
    "pace": "relaxed"
  }
}
```

**Response 202:** [AiProposal](#schema-aiproposal)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000001d1",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "source": "assistant",
  "status": "pending",
  "summary": "Move 1 item to Tuesday morning",
  "operations": [
    {
      "opId": "018f3c2a-0000-7000-8000-000000000191",
      "command": "item.move",
      "entityId": "018f3c2a-0000-7000-8000-0000000000d1",
      "baseVersion": 3,
      "args": {
        "dayDate": "2027-04-13",
        "afterItemId": null
      },
      "rationale": "Tuesday morning avoids the weekend crowd.",
      "groundedOn": [
        "018f3c2a-0000-7000-8000-0000000000d1"
      ]
    }
  ],
  "expiresAt": "2027-04-14T02:01:00Z",
  "createdAt": "2027-04-13T02:01:00Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `AI_DISABLED` | 403 | The user has not enabled AI features or the platform flag is off. |
| `AI_QUOTA_EXCEEDED` | 429 | Daily token or request budget exhausted. |
| `AI_UNAVAILABLE` | 503 | Provider unavailable; core features unaffected. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `prompt`: 1-2000 chars; `dayDates`: Default: all trip days; `mode`: default fill_empty; never deletes scheduled items; `constraints`: pace, budget level, must-include saved places

## listProposals

**GET `/v1/trips/{tripId}/ai/proposals`** — List proposals

Access: **viewer** · Success: **200** · Release: R3

**Parameters**

| Name | Type | Notes |
|---|---|---|
| `status` | enum |  |

**Response 200:** [AiProposal](#schema-aiproposal) list

```json
{
  "data": [
    {
      "id": "018f3c2a-0000-7000-8000-0000000001d1",
      "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
      "source": "assistant",
      "status": "pending",
      "summary": "Move 1 item to Tuesday morning",
      "operations": [
        {
          "opId": "018f3c2a-0000-7000-8000-000000000191",
          "command": "item.move",
          "entityId": "018f3c2a-0000-7000-8000-0000000000d1",
          "baseVersion": 3,
          "args": {
            "dayDate": "2027-04-13",
            "afterItemId": null
          },
          "rationale": "Tuesday morning avoids the weekend crowd.",
          "groundedOn": [
            "018f3c2a-0000-7000-8000-0000000000d1"
          ]
        }
      ],
      "expiresAt": "2027-04-14T02:01:00Z",
      "createdAt": "2027-04-13T02:01:00Z"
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

## getProposal

**GET `/v1/ai/proposals/{proposalId}`** — Get a proposal

Access: **user** · Success: **200** · Release: R3

**Response 200:** [AiProposal](#schema-aiproposal)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000001d1",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "source": "assistant",
  "status": "pending",
  "summary": "Move 1 item to Tuesday morning",
  "operations": [
    {
      "opId": "018f3c2a-0000-7000-8000-000000000191",
      "command": "item.move",
      "entityId": "018f3c2a-0000-7000-8000-0000000000d1",
      "baseVersion": 3,
      "args": {
        "dayDate": "2027-04-13",
        "afterItemId": null
      },
      "rationale": "Tuesday morning avoids the weekend crowd.",
      "groundedOn": [
        "018f3c2a-0000-7000-8000-0000000000d1"
      ]
    }
  ],
  "expiresAt": "2027-04-14T02:01:00Z",
  "createdAt": "2027-04-13T02:01:00Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## approveProposal

**POST `/v1/ai/proposals/{proposalId}/approve`** — Approve selected operations

Access: **editor** · Success: **200** · Release: R3

Each approved operation is executed through the same domain command as a human edit, with the approver's identity and permissions; stale operations are skipped and reported.

**Request body:** [ProposalDecision](#schema-proposaldecision)

```json
{
  "approvedOpIds": ["018f3c2a-0000-7000-8000-000000000191"]
}
```

**Response 200:** [ProposalApplyResult](#schema-proposalapplyresult)

```json
{
  "proposal": {
    "id": "018f3c2a-0000-7000-8000-0000000001d1",
    "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
    "source": "assistant",
    "status": "pending",
    "summary": "Move 1 item to Tuesday morning",
    "operations": [
      {
        "opId": "018f3c2a-0000-7000-8000-000000000191",
        "command": "item.move",
        "entityId": "018f3c2a-0000-7000-8000-0000000000d1",
        "baseVersion": 3,
        "args": {
          "dayDate": "2027-04-13",
          "afterItemId": null
        },
        "rationale": "Tuesday morning avoids the weekend crowd.",
        "groundedOn": [
          "018f3c2a-0000-7000-8000-0000000000d1"
        ]
      }
    ],
    "expiresAt": "2027-04-14T02:01:00Z",
    "createdAt": "2027-04-13T02:01:00Z"
  },
  "results": [
    {
      "opId": "018f3c2a-0000-7000-8000-000000000191",
      "status": "applied",
      "entityVersion": 4,
      "seq": 130
    }
  ]
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `PROPOSAL_STALE` | 409 | Entities changed since the proposal was created. |
| `PROPOSAL_EXPIRED` | 410 | Proposal is past its expiry. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `approvedOpIds`: Subset of operations to apply; empty = reject all

## rejectProposal

**POST `/v1/ai/proposals/{proposalId}/reject`** — Reject a proposal

Access: **user** · Success: **200** · Release: R3

**Response 200:** [AiProposal](#schema-aiproposal)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000001d1",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "source": "assistant",
  "status": "pending",
  "summary": "Move 1 item to Tuesday morning",
  "operations": [
    {
      "opId": "018f3c2a-0000-7000-8000-000000000191",
      "command": "item.move",
      "entityId": "018f3c2a-0000-7000-8000-0000000000d1",
      "baseVersion": 3,
      "args": {
        "dayDate": "2027-04-13",
        "afterItemId": null
      },
      "rationale": "Tuesday morning avoids the weekend crowd.",
      "groundedOn": [
        "018f3c2a-0000-7000-8000-0000000000d1"
      ]
    }
  ],
  "expiresAt": "2027-04-14T02:01:00Z",
  "createdAt": "2027-04-13T02:01:00Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

## extractFromDocument

**POST `/v1/trips/{tripId}/documents/{documentId}/extract`** — Extract an expense or booking draft

Access: **editor** · Success: **202** · Release: R4+

Sensitive document kinds are refused with FORBIDDEN. The result is a proposal containing a draft expense/booking for human review.

**Request body:** [ExtractionRequest](#schema-extractionrequest)

```json
{
  "target": "expense",
  "hints": {
    "currency": "JPY"
  }
}
```

**Response 202:** [AiProposal](#schema-aiproposal)

```json
{
  "id": "018f3c2a-0000-7000-8000-0000000001d1",
  "tripId": "018f3c2a-0000-7000-8000-0000000000b1",
  "source": "assistant",
  "status": "pending",
  "summary": "Move 1 item to Tuesday morning",
  "operations": [
    {
      "opId": "018f3c2a-0000-7000-8000-000000000191",
      "command": "item.move",
      "entityId": "018f3c2a-0000-7000-8000-0000000000d1",
      "baseVersion": 3,
      "args": {
        "dayDate": "2027-04-13",
        "afterItemId": null
      },
      "rationale": "Tuesday morning avoids the weekend crowd.",
      "groundedOn": [
        "018f3c2a-0000-7000-8000-0000000000d1"
      ]
    }
  ],
  "expiresAt": "2027-04-14T02:01:00Z",
  "createdAt": "2027-04-13T02:01:00Z"
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `AI_DISABLED` | 403 | The user has not enabled AI features or the platform flag is off. |
| `AI_QUOTA_EXCEEDED` | 429 | Daily token or request budget exhausted. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `UNSUPPORTED_MEDIA_TYPE` | 415 | MIME type not allow-listed or magic bytes mismatch. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `hints`: e.g. expected currency

## getRecommendations

**POST `/v1/trips/{tripId}/ai/recommendations`** — Personalised recommendations

Access: **viewer** · Success: **200** · Release: R4+

**Request body:** [RecommendationRequest](#schema-recommendationrequest)

```json
{
  "dayDate": "2027-04-13",
  "categories": [
    "food"
  ],
  "limit": 5
}
```

**Response 200:** [Recommendation](#schema-recommendation) list

```json
{
  "data": [
    {
      "place": {
        "provider": "photon",
        "providerPlaceId": "node/998877",
        "name": "Menya Inoichi",
        "category": "restaurant",
        "address": "Kyoto, Japan",
        "lat": 35.0049,
        "lng": 135.7619,
        "attribution": "© OpenStreetMap contributors"
      },
      "reason": "Matches your saved ramen spots.",
      "confidence": "medium",
      "saveAsPlace": {
        "provider": "photon",
        "providerPlaceId": "node/998877",
        "name": "Menya Inoichi",
        "lat": 35.0049,
        "lng": 135.7619,
        "category": "restaurant"
      }
    }
  ]
}
```

**Errors**

| Code | HTTP | When |
|---|---|---|
| `AI_DISABLED` | 403 | The user has not enabled AI features or the platform flag is off. |
| `AI_QUOTA_EXCEEDED` | 429 | Daily token or request budget exhausted. |
| `AI_UNAVAILABLE` | 503 | Provider unavailable; core features unaffected. |
| `UNAUTHENTICATED` | 401 | Missing, invalid or expired credentials. |
| `FORBIDDEN` | 403 | Authenticated but the caller's role does not permit the action. |
| `NOT_FOUND` | 404 | Resource does not exist or the caller may not know it exists (membership is never leaked). |
| `VALIDATION_FAILED` | 422 | Request body, query or path failed schema or business-rule validation; see errors[]. |
| `RATE_LIMITED` | 429 | Rate limit exceeded; honour Retry-After. |

**Validation highlights:** `near`: Defaults to destination or day centroid; `limit`: 1-10, default 5

---
## Schemas

<a id="schema-aistatus"></a>
### Schema: AiStatus

AI availability for the caller.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `enabled` | `bool` | ✓ | User opted in and platform flag on | `true` |
| `providerHealthy` | `bool` | ✓ |  | `true` |
| `quotaRemainingTokens` | `int` | ✓ | Daily token allowance left | `84000` |
| `quotaResetsAt` | `dt` | ✓ |  | `2027-04-14T00:00:00Z` |
| `capabilities` | `[enum(assistant,generate,edit,extract,recommend,semantic_search)]` | ✓ |  | `assistant` |

<a id="schema-aiconversation"></a>
### Schema: AiConversation

A trip-scoped assistant conversation.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ |  |  |
| `tripId` | `uuid` | ✓ |  |  |
| `title` | `str?` |  |  | `Plan day 3` |
| `createdAt` | `dt` | ✓ |  | `2027-04-13T02:00:00Z` |
| `updatedAt` | `dt` | ✓ |  | `2027-04-13T02:05:00Z` |

<a id="schema-aimessage"></a>
### Schema: AiMessage

Stored message (tool calls summarised).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ |  |  |
| `role` | `enum(user,assistant,tool)` | ✓ |  | `assistant` |
| `content` | `json` | ✓ | Typed parts: text, toolCall(summary), proposalRef | `[{"type":"text","text":"I can move it. Review the proposal below."}]` |
| `proposalId` | `uuid?` |  |  |  |
| `createdAt` | `dt` | ✓ |  | `2027-04-13T02:01:00Z` |

<a id="schema-aimessagerequest"></a>
### Schema: AiMessageRequest

Send a user message; the response is a text/event-stream.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `content` | `str` | ✓ | 1-4000 chars | `Move the Nishiki Market visit to Tuesday morning.` |
| `clientMessageId` | `uuid` |  | Idempotency for retries |  |

<a id="schema-generateitineraryrequest"></a>
### Schema: GenerateItineraryRequest

Ask the AI to draft itinerary items.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `prompt` | `str` | ✓ | 1-2000 chars | `Relaxed food-focused days with one temple per day.` |
| `dayDates` | `[date]` |  | Default: all trip days | `2027-04-13` |
| `mode` | `enum(fill_empty,append,replace_ideas)` |  | default fill_empty; never deletes scheduled items | `fill_empty` |
| `constraints` | `json` |  | pace, budget level, must-include saved places | `{"pace":"relaxed"}` |

<a id="schema-aiproposal"></a>
### Schema: AiProposal

A set of AI-suggested changes awaiting human approval.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` | ✓ |  |  |
| `tripId` | `uuid` | ✓ |  |  |
| `source` | `enum(assistant,generator,extraction,optimizer)` | ✓ |  | `assistant` |
| `status` | `enum(generating,pending,applied,partially_applied,rejected,expired,stale,failed)` | ✓ |  | `pending` |
| `summary` | `str` | ✓ |  | `Move 1 item to Tuesday morning` |
| `operations` | `[→ AiProposalOperation]` | ✓ |  |  |
| `expiresAt` | `dt` | ✓ | 24 h | `2027-04-14T02:01:00Z` |
| `createdAt` | `dt` | ✓ |  | `2027-04-13T02:01:00Z` |

<a id="schema-aiproposaloperation"></a>
### Schema: AiProposalOperation

One reviewable change inside a proposal; applied through normal domain commands.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `opId` | `uuid` | ✓ | Stable id used for partial approval |  |
| `command` | `enum(item.create,item.update,item.move,item.delete,place.create,expense.create,booking.create,checklist.create,checklist_item.create)` | ✓ |  | `item.move` |
| `entityId` | `uuid?` |  | Target entity (null for creates) |  |
| `baseVersion` | `int?` |  | Version the AI saw; used for stale detection | `3` |
| `args` | `json` | ✓ | Validated against the command's Zod schema | `{"dayDate":"2027-04-13"}` |
| `rationale` | `str` | ✓ | Model explanation, shown to the user | `Tuesday morning avoids the weekend crowd.` |
| `groundedOn` | `[str]` | ✓ | Entity ids or provider ids the proposal relies on |  |

<a id="schema-proposaldecision"></a>
### Schema: ProposalDecision

Approve some or all operations.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `approvedOpIds` | `[uuid]` | ✓ | Subset of operations to apply; empty = reject all |  |

<a id="schema-proposalapplyresult"></a>
### Schema: ProposalApplyResult

Outcome of approving a proposal.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `proposal` | `→ AiProposal` | ✓ |  |  |
| `results` | `[→ SyncOpResult]` | ✓ | One entry per approved operation |  |

<a id="schema-syncopresult"></a>
### Schema: SyncOpResult

Outcome of one operation.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `opId` | `uuid` | ✓ |  |  |
| `status` | `enum(applied,merged,duplicate,conflict,rejected,skipped)` | ✓ |  | `applied` |
| `entityVersion` | `int?` |  | New server version when applied/merged | `4` |
| `seq` | `int?` |  | Trip change sequence assigned | `129` |
| `mergedFields` | `[str]` |  | Fields auto-merged from concurrent changes |  |
| `conflictId` | `uuid?` |  | Present when status=conflict |  |
| `serverState` | `json?` |  | Current server entity for conflict/rejected |  |
| `errorCode` | `str?` |  | Present when rejected/skipped | `FORBIDDEN` |

<a id="schema-extractionrequest"></a>
### Schema: ExtractionRequest

Start extraction for an uploaded document.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `target` | `enum(expense,booking)` | ✓ |  | `expense` |
| `hints` | `json` |  | e.g. expected currency | `{"currency":"JPY"}` |

<a id="schema-recommendationrequest"></a>
### Schema: RecommendationRequest

Personalised suggestions grounded in provider candidates.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `dayDate` | `date` |  |  | `2027-04-13` |
| `near` | `→ LatLng` |  | Defaults to destination or day centroid |  |
| `categories` | `[str]` |  |  | `food` |
| `limit` | `int` |  | 1-10, default 5 | `5` |

<a id="schema-latlng"></a>
### Schema: LatLng

Coordinate pair.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `lat` | `num` | ✓ | -90..90 | `34.9671` |
| `lng` | `num` | ✓ | -180..180 | `135.7727` |

<a id="schema-recommendation"></a>
### Schema: Recommendation

A grounded recommendation.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `place` | `→ PlaceSearchResult` | ✓ | Always a real provider candidate |  |
| `reason` | `str` | ✓ | Why it matches (preferences, saved places) | `Matches your saved ramen spots.` |
| `confidence` | `enum(low,medium,high)` | ✓ |  | `medium` |
| `saveAsPlace` | `→ SavedPlaceCreate` | ✓ | Prefilled payload for one-tap save |  |

<a id="schema-placesearchresult"></a>
### Schema: PlaceSearchResult

Geocoder result (not persisted).

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `provider` | `enum(osm,photon,nominatim)` | ✓ |  | `photon` |
| `providerPlaceId` | `str` | ✓ |  | `node/123456` |
| `name` | `str` | ✓ |  | `Fushimi Inari Taisha` |
| `category` | `str?` |  |  | `attraction` |
| `address` | `str?` |  |  | `Kyoto, Japan` |
| `lat` | `num` | ✓ |  | `34.9671` |
| `lng` | `num` | ✓ |  | `135.7727` |
| `attribution` | `str` | ✓ |  | `© OpenStreetMap contributors` |

<a id="schema-savedplacecreate"></a>
### Schema: SavedPlaceCreate

Save a place.

| Field | Type | Req | Rules | Example |
|---|---|:-:|---|---|
| `id` | `uuid` |  | Optional client UUIDv7 |  |
| `provider` | `enum(manual,osm,photon,nominatim)` |  | default manual | `osm` |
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
