# UML Class Diagrams

> Domain-level class diagrams per module (conceptual, not generated code). Types are simplified; invariants are listed beneath each diagram. See [Clean_Architecture.md](Clean_Architecture.md) for layering and [Database_Schema.md](Database_Schema.md) for persistence.

## 1. Identity

```mermaid
classDiagram
  class User {
    +UUID id
    +Email email
    +String displayName
    +Boolean emailVerified
    +verifyEmail()
    +changePassword(old, new)
    +requestDeletion()
  }
  class Preferences {
    +Currency homeCurrency
    +Boolean aiEnabled
    +Boolean aiPersonalization
  }
  class AuthIdentity {
    +Provider provider
    +String providerUserId
  }
  class Device {
    +UUID id
    +Platform platform
    +String pushToken
  }
  class RefreshTokenFamily {
    +UUID familyId
    +rotate() RefreshToken
    +revoke()
  }
  class RefreshToken {
    +Bytes tokenHash
    +DateTime expiresAt
    +DateTime rotatedAt
  }
  User "1" --> "1" Preferences
  User "1" --> "0..*" AuthIdentity
  User "1" --> "0..*" Device
  User "1" --> "0..*" RefreshTokenFamily
  RefreshTokenFamily "1" --> "1..*" RefreshToken
```

Invariants: a user keeps at least one sign-in method; a rotated refresh token presented again revokes its family.

## 2. Trips and collaboration

```mermaid
classDiagram
  class Trip {
    +UUID id
    +String title
    +Date startDate
    +Date endDate
    +Timezone timezone
    +Currency baseCurrency
    +Int changeSeq
    +Int version
    +addPlaceholder(name) TripMember
    +changeRole(memberId, role)
    +transferOwnership(toMemberId)
    +archive()
    +nextSeq() Int
  }
  class TripMember {
    +UUID id
    +MemberKind kind
    +Role role
    +String displayName
  }
  class Invitation {
    +UUID id
    +InviteKind kind
    +Role role
    +Int maxUses
    +Int useCount
    +accept(user) TripMember
    +revoke()
  }
  class AccessPolicy {
    +can(actor, action, resource) Boolean
  }
  Trip "1" *-- "1..30" TripMember
  Trip "1" *-- "0..*" Invitation
  AccessPolicy ..> Trip : reads membership
  AccessPolicy ..> TripMember : reads role
```

Invariants: exactly one active owner; at most one active membership per user; placeholders are viewers without accounts; invitations never grant owner.

## 3. Itinerary and places

```mermaid
classDiagram
  class ItineraryItem {
    +UUID id
    +Date dayDate
    +String position
    +ItemType itemType
    +String title
    +LocalTime startTime
    +LocalTime endTime
    +LatLng location
    +Int version
    +moveTo(day, between)
    +overlapsWith(other) Boolean
  }
  class SavedPlace {
    +UUID id
    +String name
    +LatLng location
    +String providerPlaceId
    +String[] tags
  }
  class Booking {
    +UUID id
    +BookingType type
    +Instant startsAt
    +Timezone startsTz
    +Json details
  }
  class FractionalIndex {
    +between(a, b) String
    +rebalance(keys) String[]
  }
  class RouteEstimate {
    +Int distanceMeters
    +Int durationSeconds
    +Boolean cached
  }
  ItineraryItem "0..*" --> "0..1" SavedPlace : links
  ItineraryItem "0..*" --> "0..1" Booking : links
  ItineraryItem ..> FractionalIndex : orders with
  ItineraryItem ..> RouteEstimate : travel time to next
```

## 4. Ledger

```mermaid
classDiagram
  class Money {
    +Int amountMinor
    +Currency currency
    +add(other) Money
    +negate() Money
  }
  class Expense {
    +UUID id
    +Money amount
    +Decimal fxRate
    +Money baseAmount
    +UUID paidByMemberId
    +SplitMethod splitMethod
    +Int version
    +resplit(inputs)
    +assertBalanced()
  }
  class ExpenseSplit {
    +UUID memberId
    +Int shareMinor
    +Int baseShareMinor
  }
  class Settlement {
    +UUID id
    +UUID fromMemberId
    +UUID toMemberId
    +Money amount
    +SettlementStatus status
    +confirm(by)
    +reject(by)
    +cancel(by)
  }
  class BudgetLine {
    +Category category
    +Money limit
  }
  class SplitAllocator {
    +allocate(amount, weights, ids) Map
  }
  class FxConverter {
    +toBase(amount, rate, base) Int
  }
  class BalanceCalculator {
    +balances(expenses, settlements) Map
  }
  class SettlementPlanner {
    +suggest(net) Transfer[]
  }
  Expense "1" *-- "1..*" ExpenseSplit
  Expense ..> SplitAllocator
  Expense ..> FxConverter
  BalanceCalculator ..> Expense
  BalanceCalculator ..> Settlement
  SettlementPlanner ..> BalanceCalculator
  Expense --> Money
  Settlement --> Money
  BudgetLine --> Money
```

Invariants: Σ shareMinor = amount.amountMinor and Σ baseShareMinor = baseAmount.amountMinor; settlement never edited; balances derived.

## 5. Planner and documents

```mermaid
classDiagram
  class Note {
    +String title
    +String body
    +Boolean pinned
  }
  class Checklist {
    +String title
    +ChecklistKind kind
    +progress() Progress
  }
  class ChecklistItem {
    +String text
    +Boolean isChecked
    +UUID assigneeMemberId
  }
  class Document {
    +DocumentKind kind
    +String storageKey
    +Boolean isSensitive
    +Boolean aiContextAllowed
    +ExtractionStatus extractionStatus
  }
  Checklist "1" *-- "0..*" ChecklistItem
  Booking "1" o-- "0..*" Document
  Expense "0..1" --> "0..1" Document : receipt
```

## 6. Sync kernel

```mermaid
classDiagram
  class Mutation {
    +UUID opId
    +UUID tripId
    +EntityType entityType
    +UUID entityId
    +Action action
    +Int baseVersion
    +Json patch
    +Actor actor
  }
  class MutationService {
    +apply(mutation) MutationResult
    +applyBatch(mutations) MutationResult[]
  }
  class EntityHandler {
    <<interface>>
    +entityType EntityType
    +validate(mutation, current)
    +mergePolicy() FieldPolicy
    +apply(tx, mutation, merged) Entity
  }
  class MergeEngine {
    +merge(current, fieldClocks, patch, baseVersion, policy) MergeOutcome
  }
  class ChangeLog {
    +append(tx, tripId, seq, entity)
    +since(tripId, seq, limit) Change[]
  }
  class ProcessedOperations {
    +find(opId) MutationResult
    +store(opId, result)
  }
  MutationService --> EntityHandler : dispatches
  MutationService --> MergeEngine
  MutationService --> ChangeLog
  MutationService --> ProcessedOperations
  MutationService ..> AccessPolicy
```

## 7. AI

```mermaid
classDiagram
  class AiProvider {
    <<interface>>
    +generateObject(req) Result
    +streamText(req) Stream
    +embed(texts) Embedding[]
  }
  class AssistantOrchestrator {
    +run(conversation, message) Stream
  }
  class ToolRegistry {
    +readTools(role) Tool[]
    +writeTools(role) Tool[]
  }
  class ContextBuilder {
    +build(trip, scope) Context
    +excludeSensitive()
  }
  class Proposal {
    +Status status
    +Operation[] operations
    +DateTime expiresAt
    +approve(opIds, approver)
    +reject()
  }
  class GroundingValidator {
    +validate(operations, trip) Violations
  }
  class QuotaService {
    +check(user)
    +record(usage)
  }
  AssistantOrchestrator --> AiProvider
  AssistantOrchestrator --> ToolRegistry
  AssistantOrchestrator --> ContextBuilder
  AssistantOrchestrator --> QuotaService
  ToolRegistry ..> Proposal : write tools append to
  Proposal ..> GroundingValidator
  Proposal ..> MutationService : approved ops
```

## 8. Ports and adapters (infrastructure view)

```mermaid
classDiagram
  class GeocodingProvider {
    <<interface>>
  }
  class RoutingProvider {
    <<interface>>
  }
  class ObjectStorage {
    <<interface>>
  }
  class MailPort {
    <<interface>>
  }
  class PushPort {
    <<interface>>
  }
  class PhotonGeocoder
  class HostedRoutingAdapter
  class S3Storage
  class SmtpMailAdapter
  class ExpoPushAdapter
  GeocodingProvider <|.. PhotonGeocoder
  RoutingProvider <|.. HostedRoutingAdapter
  ObjectStorage <|.. S3Storage
  MailPort <|.. SmtpMailAdapter
  PushPort <|.. ExpoPushAdapter
```
