# System Architecture

> The diagrams include the full target architecture. Deploy only the modules used by the current release. R1 serves the web planner, R2 adds offline mobile and expenses, R3 enables AI planning by consent and R4+ introduces file processing and semantic retrieval.

> **Status:** Proposed (Phase 1). Decisions are justified in the [ADRs](ADR/). All 72 Mermaid blocks in the set passed syntax validation. All 72 SVGs rendered successfully (see [QA_Audit_Log](../07-quality-assurance/QA_Audit_Log.md)).

## 1. Architectural drivers

| Driver | Consequence |
|---|---|
| Offline-first mobile | Local SQLite is the mobile source of truth; durable outbox; deterministic server-ordered sync (ADR-003/004) |
| Collaboration with roles | One authorisation policy reused by REST, sync, WebSocket and AI tools |
| Financial correctness | Integer money, database-enforced ledger invariants, derived balances (ADR-006) |
| Optional, safe AI | AI behind a port; read tools + proposals; never a dependency for core flows (ADR-005) |
| Solo developer, free tiers | Modular monolith, no Redis/queue broker in MVP, Postgres-backed jobs (ADR-002) |
| Three clients, one domain | Shared TypeScript packages for contracts, money, sync protocol, permissions |

## 2. System context

```mermaid
flowchart LR
  subgraph People
    U["Traveller<br/>(Owner / Editor / Viewer)"]
    G["Guest / Invitee"]
    OP["Platform operator"]
  end
  V["Voyage platform<br/>mobile + web + API"]
  subgraph External
    OA["Google / Apple<br/>OIDC"]
    MP["Map tiles, geocoding,<br/>routing providers"]
    FX["FX rate provider"]
    ML["E-mail service"]
    PS["Expo Push / APNs / FCM"]
    OS["S3-compatible<br/>object storage"]
    LLM["LLM and embedding<br/>providers"]
  end
  U --> V
  G --> V
  OP --> V
  V --> OA
  V --> MP
  V --> FX
  V --> ML
  V --> PS
  V --> OS
  V --> LLM
```

## 3. Containers

```mermaid
flowchart TB
  subgraph Mobile["Mobile app (Expo / React Native)"]
    UIm["Screens (Expo Router)"]
    QM["TanStack Query<br/>local-first adapter"]
    ZM["Zustand<br/>UI + session state"]
    DB["SQLite + Drizzle<br/>source of truth"]
    OBX["Outbox + Sync engine"]
    MAPm["MapLibre RN"]
  end
  subgraph Web["Web app (Next.js)"]
    UIw["Pages and components<br/>Tailwind + shadcn/ui"]
    QW["TanStack Query<br/>server cache"]
    MAPw["MapLibre GL JS"]
  end
  subgraph API["API (NestJS modular monolith)"]
    REST["REST controllers<br/>OpenAPI /v1"]
    WS["Socket.IO gateway<br/>/realtime"]
    APP["Modules: identity, trips, itinerary,<br/>ledger, travel-docs, planner,<br/>geo, sync, notifications, ai, search"]
    JOBS["Job runner<br/>pg-boss in-process worker"]
  end
  PG[("PostgreSQL 16<br/>+ pgvector")]
  OBJ[("Object storage")]
  EXT["External providers<br/>via ports"]
  UIm --> QM --> DB
  QM --> ZM
  DB <--> OBX
  OBX -- "push / pull (HTTPS)" --> REST
  OBX -. "hints" .- WS
  UIw --> QW -- "REST (same-site proxy)" --> REST
  QW -. "hints" .- WS
  MAPm --> EXT
  MAPw --> EXT
  REST --> APP
  WS --> APP
  JOBS --> APP
  APP --> PG
  APP --> OBJ
  APP --> EXT
```

**Why a monolith:** one deployable keeps transactions local (ledger, sync sequence), makes the free tier viable and keeps operational surface minimal. Internal boundaries are enforced by lint (ADR-002), preserving an extraction path.

## 4. Backend module map

```mermaid
flowchart TB
  PLAT["platform kernel<br/>config, db, uow, events/outbox, errors,<br/>telemetry, mutation registry, storage, mail, push"]
  ID["identity"]
  TR["trips<br/>members, invitations, access policy"]
  IT["itinerary<br/>items, saved places"]
  LG["ledger<br/>expenses, budget, settlements"]
  TD["travel-docs<br/>bookings, documents"]
  PL["planner<br/>notes, checklists"]
  GEO["geo<br/>search, routing, fx ports"]
  SY["sync"]
  RT["realtime"]
  NT["notifications"]
  SR["search"]
  AI["ai"]
  ID --> PLAT
  TR --> PLAT
  IT --> TR
  LG --> TR
  TD --> TR
  PL --> TR
  IT --> GEO
  LG --> GEO
  SY --> PLAT
  SY --> TR
  RT --> TR
  NT --> PLAT
  SR --> TR
  AI --> TR
  AI --> IT
  AI --> LG
  AI --> TD
  AI --> SR
  AI --> GEO
  IT --> PLAT
  LG --> PLAT
  TD --> PLAT
  PL --> PLAT
```

Rules (enforced by dependency-cruiser): modules depend only on `platform`, on `trips` (membership/policy facade) and on explicitly listed peers; **no module imports `sync`** — entity modules *register* mutation handlers into the platform kernel and `sync`/REST/AI call the kernel (ADR-010). No module imports another module's `infrastructure` or `domain` internals; only its published facade (`index.ts`).

## 5. Layering inside each module

`presentation` (controllers, gateways, Zod DTOs) → `application` (use cases, ports) → `domain` (entities, value objects, policies). `infrastructure` (Prisma repositories, provider adapters) implements application ports. Details and folder layout: [Clean_Architecture.md](Clean_Architecture.md).

## 6. Core runtime flows (overview)

**Single write path (ADR-010).** Every mutation — REST `PATCH`, sync operation, approved AI proposal operation — becomes a *Mutation* `{opId, tripId, entityType, entityId, action, baseVersion, patch, actor}` handled by one `MutationService`:

```mermaid
flowchart LR
  A["REST controller"] --> M["MutationService.apply"]
  B["Sync push"] --> M
  C["AI proposal approval"] --> M
  M --> P["Authorise via AccessPolicy"]
  P --> I{"opId already processed?"}
  I -- yes --> R1["Return stored result: duplicate"]
  I -- no --> H["EntityHandler: validate, 3-way merge,<br/>domain rules"]
  H --> T["Transaction: lock trip seq, write entity,<br/>change_log, outbox, processed_operations"]
  T --> R2["Result: applied / merged / conflict / rejected"]
  T --> O["Outbox relay: realtime hint,<br/>notifications, embeddings"]
```

**Read path.** Web: REST queries with TanStack Query cache and Socket.IO hints triggering invalidation. Mobile: all reads from SQLite via the local-first Query adapter; the sync engine pulls into SQLite.

**Realtime.** After COMMIT the outbox relay emits `trip.changed {tripId, seq}` hints to room `trip:{id}`. Clients pull authoritative data; payloads are never trusted over the pull (ADR-008).

## 7. Cross-cutting concerns

| Concern | Approach |
|---|---|
| AuthN | Short-lived JWT access token (EdDSA via `jose`) + rotating opaque refresh tokens (ADR-007) |
| AuthZ | `AccessPolicy.can(actor, action, resource)` in `@voyage/permissions`, enforced in application layer, never only at controllers |
| Validation | Zod schemas from `@voyage/contracts` shared by API, web and mobile; in-house Nest pipe (ADR-001) |
| Errors | Domain errors → problem+json with stable codes ([Error_Handling.md](../04-engineering/Error_Handling.md)) |
| Idempotency | `opId` for sync, `Idempotency-Key` for other POSTs ([Concurrency_and_Idempotency.md](../04-engineering/Concurrency_and_Idempotency.md)) |
| Observability | OpenTelemetry traces/metrics, pino JSON logs with redaction, request id propagation ([Observability.md](../08-delivery/Observability.md)) |
| Config & secrets | Typed env config validated at boot (Zod); secrets only via env/secret manager |
| Jobs | pg-boss on PostgreSQL: purge, export, embeddings, push batching, backups trigger |
| Rate limiting | `@nestjs/throttler` with per-route policies; in-memory for single instance |

## 8. Quality-attribute tactics

| Attribute | Tactics |
|---|---|
| Availability | Stateless API behind health probes; mobile unaffected by outages; provider ports degrade features independently |
| Consistency | Per-trip serialisation via row-locked counter; deferred ledger triggers; derived balances |
| Performance | Partial indexes, keyset pagination, local-first reads, coalesced pulls, route/geocode caches |
| Security | Deny-by-default policy, hashed tokens, signed URLs, CSP, SSRF allow-lists, injection-hardened AI |
| Evolvability | Shared contracts package, OpenAPI diffing, module lint, ADRs |
| Testability | Pure domain packages (`money`, `sync-protocol`, `permissions`), ports with fakes, Testcontainers |

## 9. Scaling path (documented, not built)

1. Vertical: bigger container, connection pooling (PgBouncer/Neon pooler).
2. Add Redis + `@socket.io/redis-adapter` when >1 API instance is needed; sticky sessions not required because hints are stateless.
3. Move job workers to a second process with the same codebase (`WORKER=1`).
4. Read replicas for search/analytics queries (all writes remain single-primary).
5. Extract `ai` or `geo` as services only if independent scaling is demonstrated; their ports already define the seam.

## 10. Limits and honest caveats

- Single-primary PostgreSQL; per-trip write serialisation caps one trip at hundreds of writes/second (far above expected).
- Free-tier hosts may cold-start; the design assumes this and keeps mobile usable offline.
- Offline-first applies to mobile; web caches reads only (R4+).
