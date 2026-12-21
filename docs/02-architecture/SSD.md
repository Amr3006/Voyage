# System Sequence Diagrams (SSD)

> Black-box view: the actor and **the system as one participant**. Internal collaboration is in [Sequence_Diagrams.md](Sequence_Diagrams.md). Each SSD lists the operations of the system boundary (they map to API operationIds).

## SSD-1 Create a trip (UC-04)

```mermaid
sequenceDiagram
  actor User
  participant System as Voyage
  User->>System: createTrip(title, destination, dates, timezone, baseCurrency)
  alt invalid dates or currency
    System-->>User: 422 VALIDATION_FAILED(errors)
  else valid
    System-->>User: 201 Trip(myRole=owner)
    User->>System: getTripSummary(tripId)
    System-->>User: TripSummary
  end
```

## SSD-2 Invite and join (UC-05)

```mermaid
sequenceDiagram
  actor Owner
  actor Invitee
  participant System as Voyage
  Owner->>System: createInvitation(tripId, kind, role, expiry)
  System-->>Owner: Invitation(inviteUrl)
  Owner-->>Invitee: shares link (out of band)
  Invitee->>System: previewInvitation(token)
  System-->>Invitee: InvitationPreview
  Invitee->>System: acceptInvitation(token)
  alt expired, revoked or mismatched email
    System-->>Invitee: 410 or 403 problem
  else accepted
    System-->>Invitee: Trip and Member
    System-->>Owner: notification member_joined
  end
```

## SSD-3 Plan an itinerary item (UC-07)

```mermaid
sequenceDiagram
  actor Editor
  participant System as Voyage
  Editor->>System: createItineraryItem(tripId, dayDate, title, times)
  System-->>Editor: 201 ItineraryItem(position, version)
  Editor->>System: moveItineraryItem(itemId, dayDate, afterItemId) with If-Match
  alt stale version
    System-->>Editor: 409 VERSION_CONFLICT(current item)
  else ok
    System-->>Editor: 200 ItineraryItem(version+1)
  end
  Editor->>System: deleteItineraryItem(itemId) with If-Match
  System-->>Editor: 204
  Editor->>System: restoreItineraryItem(itemId)
  System-->>Editor: 200 ItineraryItem
```

## SSD-4 Record an expense and settle up (UC-10, UC-11)

```mermaid
sequenceDiagram
  actor Editor
  actor Payee
  participant System as Voyage
  Editor->>System: getFxRate(JPY, USD, date)
  System-->>Editor: FxRate (suggestion)
  Editor->>System: createExpense(amount, currency, fxRate, payer, splitMethod, splits)
  alt split sum mismatch
    System-->>Editor: 422 SPLIT_SUM_MISMATCH
  else ok
    System-->>Editor: 201 Expense(splits, baseAmount)
  end
  Editor->>System: getBalances(tripId)
  System-->>Editor: BalancesResponse(sum of nets = 0)
  Editor->>System: getSettlementSuggestions(tripId)
  System-->>Editor: transfers
  Editor->>System: createSettlement(from, to, amount)
  System-->>Editor: Settlement(status=pending)
  System-->>Payee: notification settlement_requested
  Payee->>System: confirmSettlement(settlementId) with If-Match
  System-->>Payee: Settlement(status=confirmed)
```

## SSD-5 Offline edit and sync (UC-15, UC-16)

```mermaid
sequenceDiagram
  actor Member
  participant App as Mobile app (local)
  participant System as Voyage server
  Member->>App: edit while offline
  App-->>Member: instant UI with pending marker
  Note over App,System: connectivity returns
  App->>System: syncPush(operations)
  System-->>App: results(applied, merged, conflict, rejected, duplicate)
  App->>System: syncPull(cursors)
  System-->>App: changes per trip, newCursor, flags
  opt conflict
    Member->>App: open conflict inbox
    App->>System: resolveConflict(conflictId, resolution)
    System-->>App: SyncOpResult
  end
```

## SSD-6 AI natural-language edit (UC-21)

```mermaid
sequenceDiagram
  actor Editor
  participant System as Voyage
  Editor->>System: sendAiMessage(conversationId, "Move the museum to Tuesday morning")
  System-->>Editor: stream: tokens, tool_status, proposal(proposalId)
  Editor->>System: getProposal(proposalId)
  System-->>Editor: AiProposal(operations with rationale)
  Editor->>System: approveProposal(proposalId, approvedOpIds)
  alt target changed or proposal expired
    System-->>Editor: results with stale or 410 PROPOSAL_EXPIRED
  else ok
    System-->>Editor: ProposalApplyResult(applied operations)
  end
```

## SSD-7 Upload a document and extract a receipt (UC-13, UC-22)

```mermaid
sequenceDiagram
  actor Editor
  participant System as Voyage
  participant Store as Object storage
  Editor->>System: requestDocumentUpload(kind, fileName, mimeType, size)
  System-->>Editor: uploadUrl, headers
  Editor->>Store: PUT file
  Editor->>System: completeDocumentUpload(documentId)
  System-->>Editor: Document(uploaded)
  Editor->>System: extractFromDocument(documentId, target=expense)
  System-->>Editor: 202 AiProposal(generating)
  System-->>Editor: realtime ai.proposal.ready
  Editor->>System: approveProposal(proposalId, opIds)
  System-->>Editor: Expense created
```
