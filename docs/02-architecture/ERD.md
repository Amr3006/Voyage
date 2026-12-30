# Entity-Relationship Diagrams

### Local migration 013

Each generator request owns one private conversation with one draft message and a linked ai_proposals row. Legacy proposals default to assistant. A unique scoped generation key and request digest protect retries. A partial index orders generating jobs. The job holds candidate slots until success or failure. Generating and failed rows have zero operations. Reviewable proposals retain one to six operations. Deleting a generated proposal clears the corresponding private notification via its payload reference. The approved itinerary rows have independent lifetimes. Mobile SQLite remains v6.

### Local migration 012

Each private ai_conversations row belongs to a trip and a user_preferences row. It owns ai_messages and ai_proposals through cascading foreign keys. Message replay uses conversation, role and client ID or request key. Proposal rows store the operations, deadline and decision result. Removing membership deletes that member’s private chats for the trip. Deleting a conversation leaves approved itinerary mutations intact.

### Local migration 011

The singleton ai_control row stops new admissions. Each user_preferences record owns zero or more ai_usage_daily rows (one per UTC date) and ai_checks rows (one per admitted diagnostic). Both cascade on preference deletion. Deleting a trip clears its optional audit reference. Disabling consent clears personalization and preserves quota history. The historical schema below remains a design reference.

> Running schema · See apps/api/sql migrations 001–012. Migration 008 adds FX rates, 009 stores notes, lists and items in planning_entries with trip-scoped parent references and adds notifications, and 010 preserves the expense base currency during restore. The Phase 1 design below is historical.

> **Generated from the live PostgreSQL 16 catalog after executing `schema.sql`** (see [ddl-verification/](ddl-verification/)), covering the original catalogue. The revised DDL adds composite constraints and a notification event key. See Database_Schema for the revised constraints verified on PostgreSQL 18.7. Mermaid syntax rechecked with `mermaid.parse` (see [QA_Audit_Log](../07-quality-assurance/QA_Audit_Log.md)). Column-level documentation, constraints and indexes are in [Database_Schema.md](Database_Schema.md).

Reading guide: `||--o{` is a mandatory one-to-many, `|o--o{` an optional one-to-many (nullable foreign key), `||--o|` a one-to-one. Entity names are table names.

Migration 004 implements the optional saved place relationship with a composite key on trip and place. Multiple itinerary entries can reference a single saved place in the same trip.

## 1. Overview (all entities, relationships only)

```mermaid
erDiagram
  trips ||--o{ ai_conversations : "trip_id"
  users ||--o{ ai_conversations : "user_id"
  ai_conversations ||--o{ ai_messages : "conversation_id"
  ai_conversations |o--o{ ai_proposals : "conversation_id"
  users ||--o{ ai_proposals : "created_for_user_id"
  trips ||--o{ ai_proposals : "trip_id"
  users ||--o{ ai_usage_daily : "user_id"
  users |o--o{ audit_events : "actor_user_id"
  trips |o--o{ audit_events : "trip_id"
  users ||--o{ auth_identities : "user_id"
  users ||--o{ auth_tokens : "user_id"
  users ||--o{ bookings : "created_by"
  trips ||--o{ bookings : "trip_id"
  users ||--o{ budget_lines : "created_by"
  trips ||--o{ budget_lines : "trip_id"
  users |o--o{ change_log : "actor_user_id"
  trips ||--o{ change_log : "trip_id"
  trip_members |o--o{ checklist_items : "assignee_member_id"
  trip_members |o--o{ checklist_items : "checked_by_member_id"
  checklists ||--o{ checklist_items : "checklist_id"
  users ||--o{ checklist_items : "created_by"
  trips ||--o{ checklist_items : "trip_id"
  users ||--o{ checklists : "created_by"
  trips ||--o{ checklists : "trip_id"
  users ||--o{ devices : "user_id"
  bookings |o--o{ documents : "booking_id"
  trips ||--o{ documents : "trip_id"
  users ||--o{ documents : "uploaded_by"
  expenses ||--o{ expense_splits : "expense_id"
  trip_members ||--o{ expense_splits : "member_id"
  users ||--o{ expenses : "created_by"
  itinerary_items |o--o{ expenses : "itinerary_item_id"
  trip_members ||--o{ expenses : "paid_by_member_id"
  documents |o--o{ expenses : "receipt_document_id"
  trips ||--o{ expenses : "trip_id"
  users ||--o{ idempotency_keys : "user_id"
  users |o--o{ invitations : "accepted_by"
  trip_members |o--o{ invitations : "claim_member_id"
  users ||--o{ invitations : "invited_by"
  trips ||--o{ invitations : "trip_id"
  bookings |o--o{ itinerary_items : "booking_id"
  users ||--o{ itinerary_items : "created_by"
  saved_places |o--o{ itinerary_items : "saved_place_id"
  trips ||--o{ itinerary_items : "trip_id"
  users ||--o{ notes : "created_by"
  trips ||--o{ notes : "trip_id"
  trips |o--o{ notifications : "trip_id"
  users ||--o{ notifications : "user_id"
  trips |o--o{ processed_operations : "trip_id"
  users ||--o{ processed_operations : "user_id"
  devices |o--o{ refresh_tokens : "device_id"
  refresh_tokens |o--o{ refresh_tokens : "replaced_by"
  users ||--o{ refresh_tokens : "user_id"
  users ||--o{ saved_places : "added_by"
  trips ||--o{ saved_places : "trip_id"
  trips ||--o{ search_embeddings : "trip_id"
  users |o--o{ settlements : "confirmed_by"
  users ||--o{ settlements : "created_by"
  trip_members ||--o{ settlements : "from_member_id"
  trip_members ||--o{ settlements : "to_member_id"
  trips ||--o{ settlements : "trip_id"
  trips ||--o{ sync_conflicts : "trip_id"
  users ||--o{ sync_conflicts : "user_id"
  trips ||--o{ trip_members : "trip_id"
  users |o--o{ trip_members : "user_id"
  users ||--o{ trips : "created_by"
  users ||--o| user_preferences : "user_id"
```

## 2. Identity

```mermaid
erDiagram
  users ||--o{ auth_identities : "user_id"
  users ||--o{ auth_tokens : "user_id"
  users ||--o{ devices : "user_id"
  devices |o--o{ refresh_tokens : "device_id"
  refresh_tokens |o--o{ refresh_tokens : "replaced_by"
  users ||--o{ refresh_tokens : "user_id"
  users ||--o| user_preferences : "user_id"
  users {
    uuid id PK
    citext email UK
    timestamptz email_verified_at
    text password_hash
    text display_name
    text avatar_url
    text locale
    text timezone
    text status
    timestamptz deletion_requested_at
    timestamptz created_at
    timestamptz updated_at
  }
  user_preferences {
    uuid user_id PK,FK
    char(3) home_currency
    text unit_system
    text theme
    text[] travel_styles
    text pace
    text budget_level
    text[] food_preferences
    boolean ai_enabled
    boolean ai_personalization
    jsonb notification_prefs
    timestamptz updated_at
  }
  auth_identities {
    uuid id PK
    uuid user_id FK
    text provider
    text provider_user_id
    citext email
    timestamptz created_at
  }
  devices {
    uuid id PK
    uuid user_id FK
    text platform
    text push_token
    text app_version
    timestamptz last_seen_at
    timestamptz last_sync_at
    timestamptz created_at
  }
  refresh_tokens {
    uuid id PK
    uuid user_id FK
    uuid family_id
    bytea token_hash UK
    uuid device_id FK
    timestamptz issued_at
    timestamptz expires_at
    timestamptz rotated_at
    timestamptz revoked_at
    uuid replaced_by FK
    text user_agent
  }
  auth_tokens {
    uuid id PK
    uuid user_id FK
    text purpose
    bytea token_hash UK
    timestamptz expires_at
    timestamptz consumed_at
    timestamptz created_at
  }
```

## 3. Trips and collaboration

```mermaid
erDiagram
  users |o--o{ audit_events : "actor_user_id"
  trips |o--o{ audit_events : "trip_id"
  users |o--o{ invitations : "accepted_by"
  trip_members |o--o{ invitations : "claim_member_id"
  users ||--o{ invitations : "invited_by"
  trips ||--o{ invitations : "trip_id"
  trips ||--o{ trip_members : "trip_id"
  users |o--o{ trip_members : "user_id"
  users ||--o{ trips : "created_by"
  users {
    uuid id PK
    citext email UK
  }
  trips {
    uuid id PK
    text title
    text description
    text destination_name
    float8 destination_lat
    float8 destination_lng
    text cover_image_url
    date start_date
    date end_date
    text timezone
    char(3) base_currency
    timestamptz archived_at
    bigint change_seq
    bigint compacted_through_seq
    integer version
    jsonb field_clocks
    uuid created_by FK
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at
  }
  trip_members {
    uuid id PK
    uuid trip_id FK
    text kind
    uuid user_id FK
    text display_name
    text role
    text color_token
    timestamptz joined_at
    integer version
    jsonb field_clocks
    timestamptz updated_at
    timestamptz deleted_at
  }
  invitations {
    uuid id PK
    uuid trip_id FK
    text kind
    citext email
    text role
    bytea token_hash UK
    text status
    integer max_uses
    integer use_count
    timestamptz expires_at
    uuid invited_by FK
    uuid accepted_by FK
    timestamptz accepted_at
    uuid claim_member_id FK
    timestamptz created_at
  }
  audit_events {
    uuid id PK
    uuid trip_id FK
    uuid actor_user_id FK
    text action
    text entity_type
    uuid entity_id
    jsonb metadata
    text ip_hash
    timestamptz created_at
  }
```

## 4. Itinerary and places

```mermaid
erDiagram
  trips ||--o{ bookings : "trip_id"
  bookings |o--o{ itinerary_items : "booking_id"
  saved_places |o--o{ itinerary_items : "saved_place_id"
  trips ||--o{ itinerary_items : "trip_id"
  trips ||--o{ saved_places : "trip_id"
  trips ||--o{ trip_members : "trip_id"
  trips {
    uuid id PK
    uuid created_by FK
  }
  trip_members {
    uuid id PK
    uuid trip_id FK
    uuid user_id FK
  }
  saved_places {
    uuid id PK
    uuid trip_id FK
    text provider
    text provider_place_id
    text name
    text category
    text address
    float8 lat
    float8 lng
    text website
    text phone
    text opening_hours
    text note
    text[] tags
    uuid added_by FK
    integer version
    jsonb field_clocks
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at
  }
  itinerary_items {
    uuid id PK
    uuid trip_id FK
    date day_date
    text position
    text item_type
    text title
    text notes
    time_without_time_zone start_time
    time_without_time_zone end_time
    integer duration_minutes
    uuid saved_place_id FK
    text location_name
    float8 lat
    float8 lng
    uuid booking_id FK
    bigint cost_estimate_minor
    char(3) cost_currency
    integer version
    jsonb field_clocks
    uuid created_by FK
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at
  }
  bookings {
    uuid id PK
    uuid trip_id FK
    text booking_type
    text title
    text provider_name
    text confirmation_code
    text status
    timestamptz starts_at
    text starts_tz
    timestamptz ends_at
    text ends_tz
    text location_name
    float8 lat
    float8 lng
    jsonb details
    bigint cost_minor
    char(3) cost_currency
    text notes
    integer version
    jsonb field_clocks
    uuid created_by FK
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at
  }
```

## 5. Ledger

```mermaid
erDiagram
  trips ||--o{ budget_lines : "trip_id"
  trips ||--o{ documents : "trip_id"
  expenses ||--o{ expense_splits : "expense_id"
  trip_members ||--o{ expense_splits : "member_id"
  itinerary_items |o--o{ expenses : "itinerary_item_id"
  trip_members ||--o{ expenses : "paid_by_member_id"
  documents |o--o{ expenses : "receipt_document_id"
  trips ||--o{ expenses : "trip_id"
  trips ||--o{ itinerary_items : "trip_id"
  trip_members ||--o{ settlements : "from_member_id"
  trip_members ||--o{ settlements : "to_member_id"
  trips ||--o{ settlements : "trip_id"
  trips ||--o{ trip_members : "trip_id"
  trips {
    uuid id PK
    uuid created_by FK
  }
  trip_members {
    uuid id PK
    uuid trip_id FK
    uuid user_id FK
  }
  itinerary_items {
    uuid id PK
    uuid trip_id FK
    date day_date
    text position
    text item_type
    text title
    text notes
    time_without_time_zone start_time
    time_without_time_zone end_time
    integer duration_minutes
    uuid saved_place_id FK
    text location_name
    float8 lat
    float8 lng
    uuid booking_id FK
    bigint cost_estimate_minor
    char(3) cost_currency
    integer version
    jsonb field_clocks
    uuid created_by FK
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at
  }
  documents {
    uuid id PK
    uuid trip_id FK
    uuid booking_id FK
    text kind
    text file_name
    text mime_type
    bigint size_bytes
    text storage_key UK
    char(64) sha256
    text upload_status
    boolean is_sensitive
    boolean ai_context_allowed
    text extraction_status
    uuid uploaded_by FK
    integer version
    jsonb field_clocks
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at
  }
  budget_lines {
    uuid id PK
    uuid trip_id FK
    text category
    bigint limit_minor
    integer version
    jsonb field_clocks
    uuid created_by FK
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at
  }
  expenses {
    uuid id PK
    uuid trip_id FK
    text title
    text category
    bigint amount_minor
    char(3) currency
    numeric fx_rate
    bigint base_amount_minor
    uuid paid_by_member_id FK
    date expense_date
    text split_method
    text notes
    uuid itinerary_item_id FK
    uuid receipt_document_id FK
    integer version
    jsonb field_clocks
    uuid created_by FK
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at
  }
  expense_splits {
    uuid expense_id PK,FK
    uuid member_id PK,FK
    bigint share_minor
    bigint base_share_minor
    bigint weight
  }
  settlements {
    uuid id PK
    uuid trip_id FK
    uuid from_member_id FK
    uuid to_member_id FK
    bigint amount_minor
    char(3) currency
    text status
    text method
    text note
    date settled_on
    uuid confirmed_by FK
    timestamptz confirmed_at
    integer version
    jsonb field_clocks
    uuid created_by FK
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at
  }
```

## 6. Travel documents and planner

```mermaid
erDiagram
  trips ||--o{ bookings : "trip_id"
  trip_members |o--o{ checklist_items : "assignee_member_id"
  trip_members |o--o{ checklist_items : "checked_by_member_id"
  checklists ||--o{ checklist_items : "checklist_id"
  trips ||--o{ checklist_items : "trip_id"
  trips ||--o{ checklists : "trip_id"
  bookings |o--o{ documents : "booking_id"
  trips ||--o{ documents : "trip_id"
  trips ||--o{ notes : "trip_id"
  trips ||--o{ trip_members : "trip_id"
  trips {
    uuid id PK
    uuid created_by FK
  }
  bookings {
    uuid id PK
    uuid trip_id FK
    text booking_type
    text title
    text provider_name
    text confirmation_code
    text status
    timestamptz starts_at
    text starts_tz
    timestamptz ends_at
    text ends_tz
    text location_name
    float8 lat
    float8 lng
    jsonb details
    bigint cost_minor
    char(3) cost_currency
    text notes
    integer version
    jsonb field_clocks
    uuid created_by FK
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at
  }
  documents {
    uuid id PK
    uuid trip_id FK
    uuid booking_id FK
    text kind
    text file_name
    text mime_type
    bigint size_bytes
    text storage_key UK
    char(64) sha256
    text upload_status
    boolean is_sensitive
    boolean ai_context_allowed
    text extraction_status
    uuid uploaded_by FK
    integer version
    jsonb field_clocks
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at
  }
  notes {
    uuid id PK
    uuid trip_id FK
    text title
    text body
    boolean pinned
    integer version
    jsonb field_clocks
    uuid created_by FK
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at
  }
  checklists {
    uuid id PK
    uuid trip_id FK
    text title
    text kind
    text position
    integer version
    jsonb field_clocks
    uuid created_by FK
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at
  }
  checklist_items {
    uuid id PK
    uuid checklist_id FK
    uuid trip_id FK
    text text
    boolean is_checked
    uuid checked_by_member_id FK
    timestamptz checked_at
    uuid assignee_member_id FK
    text position
    integer version
    jsonb field_clocks
    uuid created_by FK
    timestamptz created_at
    timestamptz updated_at
    timestamptz deleted_at
  }
  trip_members {
    uuid id PK
    uuid trip_id FK
    uuid user_id FK
  }
```

## 7. Synchronisation and platform

```mermaid
erDiagram
  users |o--o{ change_log : "actor_user_id"
  trips ||--o{ change_log : "trip_id"
  users ||--o{ idempotency_keys : "user_id"
  trips |o--o{ notifications : "trip_id"
  users ||--o{ notifications : "user_id"
  trips |o--o{ processed_operations : "trip_id"
  users ||--o{ processed_operations : "user_id"
  trips ||--o{ sync_conflicts : "trip_id"
  users ||--o{ sync_conflicts : "user_id"
  users ||--o{ trips : "created_by"
  trips {
    uuid id PK
    uuid created_by FK
  }
  users {
    uuid id PK
    citext email UK
  }
  change_log {
    uuid trip_id PK,FK
    bigint seq PK
    text entity_type
    uuid entity_id
    text op
    uuid actor_user_id FK
    uuid device_id
    timestamptz created_at
  }
  processed_operations {
    uuid op_id PK
    uuid user_id FK
    uuid device_id
    uuid trip_id FK
    text status
    jsonb result
    timestamptz created_at
  }
  sync_conflicts {
    uuid id PK
    uuid trip_id FK
    text entity_type
    uuid entity_id
    uuid op_id
    uuid user_id FK
    integer base_version
    integer server_version
    jsonb client_patch
    text[] conflicting_fields
    text status
    text resolution
    timestamptz created_at
    timestamptz resolved_at
  }
  notifications {
    uuid id PK
    uuid user_id FK
    uuid trip_id FK
    text type
    jsonb payload
    timestamptz read_at
    timestamptz push_sent_at
    timestamptz created_at
  }
  outbox_events {
    bigint id PK
    text aggregate_type
    uuid aggregate_id
    text event_type
    jsonb payload
    timestamptz created_at
    timestamptz processed_at
    integer attempts
  }
  idempotency_keys {
    uuid user_id PK,FK
    text key PK
    text method
    text path
    char(64) request_hash
    integer response_status
    jsonb response_body
    timestamptz created_at
  }
```

## 8. AI

```mermaid
erDiagram
  trips ||--o{ ai_conversations : "trip_id"
  users ||--o{ ai_conversations : "user_id"
  ai_conversations ||--o{ ai_messages : "conversation_id"
  ai_conversations |o--o{ ai_proposals : "conversation_id"
  users ||--o{ ai_proposals : "created_for_user_id"
  trips ||--o{ ai_proposals : "trip_id"
  users ||--o{ ai_usage_daily : "user_id"
  trips ||--o{ search_embeddings : "trip_id"
  users ||--o{ trips : "created_by"
  users {
    uuid id PK
    citext email UK
  }
  trips {
    uuid id PK
    uuid created_by FK
  }
  ai_conversations {
    uuid id PK
    uuid user_id FK
    uuid trip_id FK
    text title
    timestamptz created_at
    timestamptz updated_at
    timestamptz archived_at
  }
  ai_messages {
    uuid id PK
    uuid conversation_id FK
    text role
    jsonb content
    text model
    integer input_tokens
    integer output_tokens
    timestamptz created_at
  }
  ai_proposals {
    uuid id PK
    uuid trip_id FK
    uuid conversation_id FK
    uuid created_for_user_id FK
    text source
    text summary
    jsonb operations
    text status
    timestamptz expires_at
    timestamptz decided_at
    jsonb applied_result
    timestamptz created_at
  }
  ai_usage_daily {
    uuid user_id PK,FK
    date usage_date PK
    integer requests
    bigint input_tokens
    bigint output_tokens
  }
  search_embeddings {
    uuid id PK
    uuid trip_id FK
    text entity_type
    uuid entity_id
    char(64) content_hash
    vector(768) embedding
    text model
    timestamptz created_at
  }
```

## Notes

- **Aggregates** (consistency boundaries): *Trip* (trips, members, invitations); *Itinerary item*; *Expense* (expenses + expense_splits, one transaction, enforced by deferred triggers); *Checklist* (checklists + items); *Booking*; *Document*; *AI proposal*.
- **Cross-aggregate references** are by id only (no cascading business logic); `trip_id` is denormalised onto syncable children (e.g. `checklist_items`) so authorisation and sync filtering never need joins.
- **Soft deletes** (`deleted_at`) mark sync tombstones; partial indexes keep hot paths free of tombstones.
- **Derived data** (balances, budget status, itinerary ordering) is computed on read, never stored.
