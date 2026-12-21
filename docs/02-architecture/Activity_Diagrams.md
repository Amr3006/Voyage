# Activity Diagrams

> Mermaid flowcharts with swimlane-style subgraphs. Decision diamonds are labelled with the branch condition.

## 1. Sign-in with token refresh and reuse detection (FR-AUTH-002, FR-AUTH-008)

```mermaid
flowchart TD
  subgraph Client
    A["User submits credentials"] --> B["Store tokens: SecureStore or cookie"]
    B --> C["Call API with access token"]
    C --> D{"401 TOKEN_EXPIRED?"}
    D -- no --> Z["Continue"]
    D -- yes --> E["POST /auth/refresh once"]
  end
  subgraph Server
    A --> S1{"Throttle ok?"}
    S1 -- no --> S2["429 Retry-After"]
    S1 -- yes --> S3{"Password valid?"}
    S3 -- no --> S4["401 INVALID_CREDENTIALS"]
    S3 -- yes --> S5["Issue access JWT and refresh token"]
    E --> R1{"Token hash known?"}
    R1 -- no --> R2["401"]
    R1 -- yes --> R3{"Already rotated?"}
    R3 -- yes --> R4["Revoke whole family and 401"]
    R3 -- no --> R5["Rotate and issue new pair"]
  end
  S5 --> B
  R5 --> C
  R4 --> X["Client signs user out"]
```

## 2. Accept an invitation (FR-INV-003, FR-INV-005)

```mermaid
flowchart TD
  A["Open invite link"] --> B["GET preview"]
  B --> C{"Valid and not expired?"}
  C -- no --> D["Show expired or invalid"]
  C -- yes --> E{"Signed in?"}
  E -- no --> F["Sign in or register, return to link"]
  E -- yes --> G["POST accept"]
  F --> G
  G --> H["Lock invitation row"]
  H --> I{"Email-bound?"}
  I -- yes --> J{"Verified email equals invited email?"}
  J -- no --> K["403 INVITATION_EMAIL_MISMATCH"]
  J -- yes --> L{"Already a member?"}
  I -- no --> L
  L -- yes --> M["409 ALREADY_MEMBER"]
  L -- no --> N{"Uses left?"}
  N -- no --> D
  N -- yes --> O["Create membership, use_count plus 1, audit, outbox"]
  O --> P["Notify owner, open trip"]
```

## 3. Offline write and synchronisation cycle (FR-OFF-002, FR-OFF-003)

```mermaid
flowchart TD
  A["User edits item"] --> B["BEGIN SQLite transaction"]
  B --> C["Apply change to local row, bump local version"]
  C --> D["Insert outbox op with opId and baseVersion"]
  D --> E["COMMIT"]
  E --> F["UI updates instantly with pending marker"]
  F --> G{"Online and token valid?"}
  G -- no --> H["Wait: connectivity, foreground, timer, hint"]
  H --> G
  G -- yes --> I["Coalesce outbox, send batch up to 100 ops"]
  I --> J{"HTTP result"}
  J -- "network error" --> K["Backoff with jitter"]
  K --> G
  J -- "200" --> L["Process per-op results"]
  L --> M{"Status"}
  M -- "applied or merged or duplicate" --> N["Mark done, store server version and seq"]
  M -- conflict --> O["Move to conflict inbox"]
  M -- rejected --> P["Move to dead letter with reason"]
  N --> Q["Pull since per-trip cursors"]
  O --> Q
  P --> Q
  Q --> R{"resyncRequired or revoked?"}
  R -- resync --> S["Fetch snapshot, rebuild, replay outbox"]
  R -- revoked --> T["Purge local trip data"]
  R -- no --> U["Apply changes in one transaction, advance cursor"]
  U --> V["Status: synced"]
```

## 4. Create an expense with splits (FR-EXP-001..003)

```mermaid
flowchart TD
  A["Enter title, amount, currency, payer, date"] --> B{"Currency equals base?"}
  B -- no --> C["Suggest FX rate, user confirms or edits"]
  B -- yes --> D["Rate = 1"]
  C --> E["Choose participants and method"]
  D --> E
  E --> F{"Method"}
  F -- equal --> G["Weights = 1 each"]
  F -- shares --> H["Weights = integers"]
  F -- percent --> I["Weights = basis points, sum 10000"]
  F -- exact --> J["Amounts must sum to total"]
  G --> K["Preview shares: largest remainder"]
  H --> K
  I --> K
  J --> K
  K --> L["Save locally and queue op"]
  L --> M["Server recomputes authoritative shares"]
  M --> N{"Invariants hold?"}
  N -- no --> O["422 and dead letter with reason"]
  N -- yes --> P["Transaction: expense, splits, seq, outbox"]
  P --> Q["Deferred triggers verify sums at COMMIT"]
  Q --> R["Notify members, balances recomputed on read"]
```

## 5. Settle up (FR-SET-001..003)

```mermaid
flowchart TD
  A["Open Settle up"] --> B["Load balances and suggestions"]
  B --> C{"All nets zero?"}
  C -- yes --> D["Show All settled"]
  C -- no --> E["Pick a suggested transfer"]
  E --> F{"Who records?"}
  F -- payee --> G["Settlement created confirmed"]
  F -- payer --> H["Settlement pending, notify payee"]
  H --> I{"Payee decision"}
  I -- confirm --> G
  I -- reject --> J["Status rejected, no balance change"]
  I -- "payer or owner cancels" --> K["Status cancelled"]
  G --> L["Balances recomputed, notify both"]
```

## 6. AI proposal review and approval (FR-AI-004, FR-AI-005)

```mermaid
flowchart TD
  A["User asks for an edit"] --> B["Assistant runs bounded tool loop"]
  B --> C["Write tools append operations to proposal"]
  C --> D["Validate args with Zod and grounding checks"]
  D --> E{"Valid?"}
  E -- no --> F["Drop invalid operations, tell user"]
  E -- yes --> G["Store proposal pending, expires in 24 h"]
  F --> G
  G --> H["User reviews diff per operation"]
  H --> I{"Decision"}
  I -- reject --> J["Proposal rejected"]
  I -- approve --> K["For each approved op: authorise approver, check baseVersion"]
  K --> L{"Target unchanged?"}
  L -- no --> M["Operation stale, skipped, reported"]
  L -- yes --> N["Apply via MutationService"]
  N --> O["Proposal applied or partially applied"]
  M --> O
```

## 7. Receipt extraction (FR-AI-006)

```mermaid
flowchart TD
  A["Upload receipt image"] --> B{"Kind sensitive?"}
  B -- yes --> C["Refuse extraction"]
  B -- no --> D{"AI enabled and quota ok?"}
  D -- no --> E["Manual entry form"]
  D -- yes --> F["Queue job, status processing"]
  F --> G["Multimodal model with extraction schema"]
  G --> H["Validate schema, currency, date range, total consistency"]
  H --> I{"Valid?"}
  I -- no --> J["One repair retry, then failed"]
  J --> E
  I -- yes --> K["Draft expense proposal with confidence per field"]
  K --> L["User edits and confirms"]
  L --> M["Create expense through normal command"]
```

## 8. Drag-and-drop reorder (FR-ITN-003)

```mermaid
flowchart TD
  A["Drag item between neighbours L and R"] --> B["Compute key = between(L.position, R.position)"]
  B --> C["Optimistic local reorder"]
  C --> D["Queue move op with baseVersion"]
  D --> E["Server: lock trip seq, load neighbours by ids"]
  E --> F{"Neighbours still adjacent?"}
  F -- yes --> G["Use client key"]
  F -- no --> H["Recompute key between current neighbours"]
  G --> I{"Key length over 32?"}
  H --> I
  I -- yes --> J["Rebalance day keys as versioned updates"]
  I -- no --> K["Persist, bump version, change_log"]
  J --> K
  K --> L["Hint to other members"]
```
