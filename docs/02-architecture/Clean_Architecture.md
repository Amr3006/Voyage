# Clean Architecture (pragmatic) — Voyage Backend and Shared Packages

> **Status:** Proposed. "Pragmatic" means: the dependency rule is strict; ceremony is not. A simple CRUD use case may have a thin handler; money, sync and permissions get the full treatment.

## 1. Layers and the dependency rule

```mermaid
flowchart LR
  PRES["Presentation<br/>controllers, gateways, DTO schemas, SSE"] --> APPL["Application<br/>use cases, ports, unit of work"]
  INFRA["Infrastructure<br/>Prisma repos, provider adapters, mail, push, storage"] --> APPL
  APPL --> DOM["Domain<br/>entities, value objects, policies, domain services"]
  INFRA -. "implements ports" .-> APPL
```

Source-code dependencies point **inward only**. The domain imports nothing from NestJS, Prisma, Zod-for-HTTP or any SDK. Application code depends on interfaces (ports) it owns. Infrastructure and presentation depend on application.

| Layer | Contains | May import | Must not import |
|---|---|---|---|
| Domain | `Trip`, `Expense`, `Money`, `SplitAllocator`, `ItineraryOrder`, `AccessPolicy` rules, domain errors | Other domain code, `@voyage/money`, `@voyage/permissions` | Nest, Prisma, HTTP, SDKs |
| Application | Commands/queries, `MutationService` handlers, ports (`TripRepository`, `MailPort`, `AiProvider`…), `UnitOfWork` | Domain | Prisma client, Nest decorators (except DI tokens), Express |
| Infrastructure | `PrismaTripRepository`, `PhotonGeocoder`, `ExpoPushAdapter`, `S3Storage`, `AiSdkProvider` | Application, Domain, libraries | Presentation |
| Presentation | Controllers, DTO Zod schemas (from `@voyage/contracts`), Socket.IO gateways, SSE | Application | Infrastructure, Prisma |

## 2. Module folder layout

```text
apps/api/src/modules/ledger/
├── domain/
│   ├── expense.ts                # aggregate: invariants (sum of splits), behaviours
│   ├── split-allocator.ts        # pure; delegates to @voyage/money
│   └── ledger.errors.ts
├── application/
│   ├── ports/expense.repository.ts
│   ├── commands/create-expense.handler.ts
│   ├── queries/get-balances.handler.ts
│   └── ledger.facade.ts          # the ONLY thing other modules may import
├── infrastructure/
│   ├── prisma-expense.repository.ts
│   └── ledger.mutation-handlers.ts   # registers entity handlers into the platform kernel
├── presentation/
│   ├── expenses.controller.ts
│   └── expenses.dto.ts           # re-exports schemas from @voyage/contracts
└── ledger.module.ts
```

## 3. Shared packages (the pure core)

| Package | Responsibility | Runs on |
|---|---|---|
| `@voyage/contracts` | Zod schemas, inferred types, error codes, OpenAPI helpers | API, web, mobile |
| `@voyage/money` | Currency table, allocation, FX rounding, balances, settlement algorithms | API, web, mobile (identical bytes of logic) |
| `@voyage/sync-protocol` | Operation/response types, field-clock merge, fractional index, outbox compaction | API, mobile (and web for predicted merges) |
| `@voyage/permissions` | Role × action matrix and `can()` | API, web, mobile (UI gating only; server authoritative) |
| `@voyage/ai-schemas` | Tool argument schemas, proposal schema, extraction schemas | API (and UI for rendering proposals) |
| `@voyage/design-tokens` | Colour/type/spacing/motion tokens + contrast tests | web, mobile |

## 4. Ports and adapters

```ts
// application/ports — owned by the application layer
export interface UnitOfWork { run<T>(fn: (tx: TxContext) => Promise<T>): Promise<T>; }
export interface TripRepository {
  findById(tx: TxContext, id: TripId): Promise<Trip | null>;
  bumpChangeSeq(tx: TxContext, id: TripId): Promise<number>;   // UPDATE … RETURNING (row lock)
}
export interface AiProvider {
  generateObject<T>(req: StructuredRequest<T>): Promise<StructuredResult<T>>;
  streamText(req: ChatRequest): AsyncIterable<ChatChunk>;
  embed(texts: string[]): Promise<Embedding[]>;
}
export interface GeocodingProvider { search(q: string, bias?: LatLng, limit?: number): Promise<PlaceCandidate[]>; }
export interface RoutingProvider   { route(req: RouteRequest): Promise<RouteResult>; matrix(points: LatLng[], mode: Mode): Promise<number[][]>; }
export interface FxProvider        { rate(base: Currency, quote: Currency, date: IsoDate): Promise<FxRate>; }
export interface MailPort          { send(msg: MailMessage): Promise<void>; }
export interface PushPort          { send(batch: PushMessage[]): Promise<PushReceipt[]>; }
export interface ObjectStorage     { presignPut(key: string, c: PutConstraints): Promise<Presigned>; presignGet(key: string, ttlSec: number): Promise<string>; head(key: string): Promise<ObjectInfo>; delete(key: string): Promise<void>; }
```

Every port has an in-memory fake used by unit/integration tests and a contract test that real adapters must pass.

## 5. Transactions, events and the outbox

- The application layer opens the transaction (`UnitOfWork.run`); repositories receive the `TxContext`. Controllers never open transactions.
- Domain events (e.g. `ExpenseCreated`, `MemberRemoved`) are collected on aggregates, written to `outbox_events` **in the same transaction**, and relayed after commit to realtime, notifications and embedding jobs. This gives atomicity without distributed transactions.

## 6. Dependency injection and configuration

Nest providers bind ports to adapters by tokens in each `*.module.ts`; tests override tokens. Configuration is a single Zod-validated object loaded at boot; adapters receive typed config slices — no `process.env` outside the config module.

## 7. SOLID mapping (how it shows up concretely)

| Principle | Application in Voyage |
|---|---|
| **S**ingle responsibility | One handler per command; `SplitAllocator` only allocates; `AccessPolicy` only decides |
| **O**pen/closed | New entity types register an `EntityHandler` with the mutation kernel — no edits to sync or REST plumbing; new AI providers = new adapter |
| **L**iskov | All `AiProvider`/`GeocodingProvider` adapters pass the same contract test suite and are interchangeable |
| **I**nterface segregation | Narrow ports (`MailPort`, `PushPort`) instead of a "NotificationService" god-interface; read-only `…QueryPort` for AI tools |
| **D**ependency inversion | Application owns ports; infrastructure implements; modules expose facades, not tables |

DRY is applied to **rules** (shared packages), not to coincidentally similar code; KISS/YAGNI shape what is *not* built (no CQRS bus, no event sourcing, no Redis in MVP).

## 8. Where business rules live

| Rule type | Location | Also enforced at |
|---|---|---|
| Invariants of one aggregate (split sums, one owner) | Domain | Database constraints/triggers |
| Authorisation | `@voyage/permissions` called from application | Controllers declare required action only |
| Cross-aggregate workflow (accept invitation) | Application use case in a transaction | DB row locks |
| Input shape/format | Zod in `@voyage/contracts` | DB CHECKs |
| Presentation formatting | UI layers | — |

## 9. Mapping persistence ↔ domain

Prisma models are *persistence models*. Repositories map them to domain entities (`toDomain`/`toPersistence`); Prisma types never leave `infrastructure`. For read-heavy queries (e.g. day view) a query handler may return a DTO straight from SQL/Prisma — reads bypass aggregates by design.

## 10. Enforcing the architecture

`dependency-cruiser` rules (CI, fail on violation):

1. `domain` ↛ anything except `domain` and shared pure packages.
2. `application` ↛ `infrastructure`, `presentation`, `@prisma/client`, `@nestjs/*` (DI tokens file excepted).
3. `presentation` ↛ `infrastructure`.
4. `modules/A` ↛ `modules/B/(domain|infrastructure|presentation|application/(commands|queries))`; only `modules/B/application/*.facade.ts`.
5. No module → `sync`; no cycles.
6. Apps import packages only through their `index.ts`.

Violations are test case TC-XC-020.

## 11. Testing by layer

| Layer | Test style | Doubles |
|---|---|---|
| Domain & shared packages | Pure unit + property tests (fast-check) + golden vectors | None |
| Application | Unit tests with in-memory fakes of ports | Fakes |
| Infrastructure | Integration with Testcontainers PostgreSQL; adapter contract tests with recorded provider fixtures | Real DB |
| Presentation | Supertest against Nest app with real DB; contract tests vs `openapi.yaml` | Fakes for providers |
| System | Playwright/Maestro against a composed environment | Provider fakes |
