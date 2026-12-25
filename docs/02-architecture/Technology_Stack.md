# Technology Stack

> **Verification method.** Versions below were read from the npm registry on **19 Dec 2026** (the project's current date); hosting/provider statements were checked against vendor documentation where noted. *Verified* means the package version exists and its published peer ranges were read — **not** that it was integrated or tested here. Recheck the compiler in S0, Prisma in S2 and Expo compatibility in S4. Verify other dependencies before adoption.

## 1. Evaluation of the proposed stack

| Layer | Proposed | Verdict | Verified version | Reasoning, alternatives, trade-offs |
|---|---|---|---|---|
| Mobile | React Native, Expo, Expo Router, TS | **Keep** | expo 58.1.4, expo-router 58.1.1, react-native 0.89.1, react 19.3.1 | Expo gives managed native builds, OTA updates and a stable module set. MapLibre RN needs a **development build** (not Expo Go) — acceptable. Alternative: Flutter (rejected: shared TS domain code is the key leverage) |
| Web | Next.js, React, TS, Tailwind, shadcn/ui | **Keep** | next 16.5.3, tailwindcss 4.3.5, shadcn CLI 4.24.1 | App Router for the editorial landing page (SSR/SEO) and a client-heavy workspace. Alternative: Vite SPA (loses SSR for landing) |
| Backend | NestJS modular monolith, Clean Architecture | **Keep** | @nestjs/core 12.7.3, @nestjs/swagger 12.1.3 | DI and modules map naturally to boundaries; large ecosystem. Alternative: Fastify+custom DI (less structure), Hono (lighter, less enterprise convention) |
| Database | PostgreSQL + Prisma | **Keep, pin** | @prisma/client **7.10.1** (prisma CLI `latest` tag currently points to 8.0.0-rc.45, a release candidate → **not adopted**) | Relational integrity for ledger/ownership is essential. Prisma for typed client + migrations; raw SQL migrations for CHECKs/triggers/partial indexes (Database_Schema §2). Alternative: Drizzle on the server too (one ORM everywhere, but weaker migration tooling for our trigger-heavy SQL; revisit later) |
| Local persistence | SQLite + Drizzle | **Keep** | expo-sqlite 58.0.19, drizzle-orm 0.45.4, drizzle-kit 0.31.11 | Drizzle has first-class expo-sqlite support and migrations bundled into the app. Alternative: WatermelonDB/PowerSync (adds opinionated sync that conflicts with our own protocol) |
| State | TanStack Query, Zustand | **Keep, clarify roles** | @tanstack/react-query 5.108.9, zustand 5.1.0 | Query = *server/local-data cache* (mobile reads SQLite through query functions; web reads REST). Zustand = *ephemeral UI/session state only*. Server data never lives in Zustand |
| Validation | Zod | **Keep** | zod 4.6.7 | One schema source for DTOs, forms, AI tool arguments, structured outputs; `z.toJSONSchema` for OpenAPI/AI. **Do not use `nestjs-zod`**: its peer range (`@nestjs/common ^10 \|\| ^11`) excludes Nest 12 — use a ~40-line in-house `ZodValidationPipe` |
| Realtime | WebSockets, Socket.IO | **Keep, constrain** | socket.io 4.8.4 (server+client) | Rooms, reconnection, fallbacks. Used for *hints and presence only*; correctness never depends on it (ADR-008). Redis adapter deferred (YAGNI) |
| Maps | MapLibre, OSM-based providers | **Keep, change tile/geo sourcing** | maplibre-gl 6.23.0 (BSD-3-Clause), @maplibre/maplibre-react-native 11.5.2 | MapLibre is right. **Public OSM tile/Nominatim/OSRM servers are not for app production traffic** → provider ports, Protomaps/PMTiles or a free-tier tile vendor, Photon/hosted geocoder, hosted routing (ADR-009) |
| AI | Provider-independent AI SDK | **Keep, wrap in own port** | ai 7.1.15; @ai-sdk/google 4.0.146, @ai-sdk/anthropic 4.0.125, @ai-sdk/openai 4.0.141 | Vercel AI SDK gives structured output, tool calling, streaming across providers. Our application layer depends on an `AiProvider` port so the SDK is replaceable (ADR-005) |
| Monorepo | Turborepo, pnpm | **Keep** | turbo 2.11.17, pnpm 12.30.1 | Cache-aware task graph for 3 apps + shared packages |
| API docs | OpenAPI, Swagger | **Keep, contract-first** | @nestjs/swagger 12.1.3 | `openapi.yaml` is authored first (this blueprint); CI diffs generated spec vs contract |
| Testing | Jest, Supertest, RNTL, Maestro, Playwright | **Keep, add property & eval tooling** | jest 30.5.2, supertest 7.3.2, @testing-library/react-native 14.1.1, @playwright/test 1.66.1, fast-check 5.0.1 | Add fast-check (money/sync properties), Testcontainers (real Postgres), Schemathesis (OpenAPI fuzz), Stryker (mutation; version to verify), custom AI eval harness. Maestro CLI is open source (its cloud is paid — use local runs) |
| Infrastructure | Docker, GitHub Actions, OpenTelemetry | **Keep** | @opentelemetry/sdk-node 0.303.0 | OTel is vendor-neutral; export to a free-tier backend or local Grafana stack |

### Additions recommended

| Need | Choice | Verified version | Why / alternative |
|---|---|---|---|
| Background jobs | **pg-boss** (Postgres queue) | 12.43.0 | Avoids Redis/BullMQ on free tier; transactional enqueue with the outbox. Alternative: BullMQ+Redis (more throughput, extra infra) |
| Password hashing | **@node-rs/argon2** | 2.2.2 | argon2id with prebuilt binaries |
| JWT/JWKS | **jose** | 6.3.1 | Standards-based, edge-safe; EdDSA signing, provider JWKS verification |
| Logging | **pino** | 10.4.0 | Structured, fast, redaction built in |
| Fractional indexing | **fractional-indexing** (or in-house port) | 4.0.0 | Ordering keys; wrap behind `@voyage/sync-protocol` |
| IDs | UUIDv7 (`uuid`) | 14.0.3 | Time-ordered client-generated ids |
| Lists | **@shopify/flash-list** | 2.3.3 | Virtualised mobile lists |
| Gestures/animation | react-native-reanimated, gesture-handler | 4.8.1 / 3.5.1 | Drag reorder, micro-interactions, reduced-motion aware |
| Web DnD | **@dnd-kit/core** | 6.3.1 | Accessible, keyboard-capable drag and drop |
| Dependency boundaries | **dependency-cruiser** | 18.9.1 | CI-enforced module rules |
| Fonts | `@expo-google-fonts/*` (mobile), `next/font` (web) | fraunces 0.4.3 | Fraunces, Manrope, IBM Plex Mono (open-licensed families) |

### Recommended changes (summary)

1. **Pin TypeScript to 6.0.x** across the monorepo (6.0.3 exists). TypeScript's npm `latest` is now **7.1.2** (native compiler); NestJS relies on decorator metadata and Expo/Metro/Prisma tooling must be confirmed against it. *Not verified here* → Sprint 0 spike; upgrade only if the full CI passes.
2. **Prisma 7.10.x, not the 8 RC.** See ADR-001.
3. **No `nestjs-zod`.** In-house Zod pipe + `z.toJSONSchema`.
4. **No public OSM services in production.** ADR-009.
5. **Own AI port** over the AI SDK. ADR-005.
6. **Postgres-backed jobs** (pg-boss) rather than Redis. ADR-002.

## 2. Hosting proposal (free tier first)

| Component | Proposed host | Notes (re-verify at deployment — limits change) |
|---|---|---|
| Web | Vercel Hobby *or* Cloudflare Pages | Vercel Hobby is for non-commercial use — acceptable for a portfolio; otherwise use Cloudflare Pages |
| API + WebSocket | Render free web service (Docker) | Free services spin down when idle (cold start). Render documents that free services stay active while receiving WebSocket messages. Alternatives: Koyeb, Fly.io (check current free allowances) |
| PostgreSQL + pgvector | Neon free plan | Serverless Postgres with pgvector support and a usage-limited free plan; scale-to-zero adds first-query latency |
| Object storage | Cloudflare R2 (S3-compatible) | Free allowance; no egress fees; doubles as PMTiles host |
| Tiles | Protomaps PMTiles on R2 (self-hosted, open) or a free-tier tile vendor | ADR-009; attribution required |
| E-mail | A free-tier transactional provider (e.g. Resend or Brevo) behind `MailPort`; Mailpit locally | Daily caps apply |
| Push | Expo Push Service | Free |
| CI | GitHub Actions | Free minutes for public repositories; private repos have a quota |
| Observability | OTel → Grafana Cloud free tier or local Grafana LGTM | Retention limits apply |
| AI | Provider free tiers (e.g. Gemini API free tier) with provider swap | Free-tier terms may allow provider-side use of prompts — see Data_Privacy_and_Retention; **paid** if quotas are insufficient |

## 3. Cost register

Everything not listed is **$0**. Items needing money or carrying material limits are flagged — none will be adopted silently.

| Item | Cost | When needed | Mitigation |
|---|---|---|---|
| Apple Developer Program | Paid annual membership (price per Apple; verify) | iOS App Store / TestFlight distribution | Development with simulators and free provisioning for personal devices; web + Android first |
| Google Play developer registration | One-time fee (verify) | Android store listing | Distribute APK/internal testing meanwhile |
| Custom domain | Annual registrar fee (verify) | Production URLs, e-mail sender domain, same-site cookies | Use platform subdomains for the demo; note cookie implications (Authentication doc) |
| LLM/embedding usage beyond free quota | Pay-as-you-go | R3 inference, R4+ embeddings | Per-user daily budgets, kill switch, provider swap |
| Transactional e-mail beyond free cap | Paid tier | Growth only | Invitation links can be copied manually |
| Render/Neon/R2 beyond free limits | Paid tiers | Growth only | Documented scaling path |
| Maestro Cloud / Sentry paid tiers | Paid | Not planned | Use local Maestro and OTel |

## 4. Licensing policy

Prefer permissive open-source licences. CI runs a licence report (`license-checker`/OSV) and fails on copyleft-in-distribution surprises. Fonts (Fraunces, Manrope, IBM Plex Mono) are open-licensed families; verify the licence file in each font package at integration time.

## 5. Version policy

Pin exact versions in the lockfile; Renovate/Dependabot weekly PRs; security patches within 7 days; Expo SDK upgrades once per SDK release after the compatibility matrix is green. Any new dependency requires a one-line justification in the PR and, if architectural, an ADR.

## S4 local compatibility check, 2026-12-24

The published versions in the earlier table were candidates. Expo 58.1.4's bundled module manifest pairs React Native 0.88.2 with React 19.3.0 and expo-sqlite ~58.0.19. Use those versions for the first native build. A temporary project with SQLite 58.0.19 and @maplibre/maplibre-react-native 11.5.2 passed Expo prebuild without installing native dependencies and Metro export for both Android and iOS. Its entry point mounted a Map under SQLiteProvider with WAL initialization. Offline version checking used the installed Expo manifest. A native development build, SQLite persistence and map behavior on devices remain to be verified.

Web uses MapLibre GL 6.23.0, dnd-kit and locally served cartography. See ADR-009 and the Setup Guide for coverage and attribution.

### S5 Android build verification

Expo 58.1.4, React Native 0.88.2, React 19.3.0, expo-sqlite 58.0.19 and MapLibre RN 11.5.2 built together as a local arm64-v8a development APK. Pin react-native-worklets 0.13.3 and react-native-reanimated 4.7.1 directly. The auto-selected Worklets 0.15.0 compiled in Metro but failed native C++ compilation in expo-modules-core. Use the Expo manifest versions when updating the lockfile. The Android build used SDK 37.0, Build Tools 36 and 37 and NDK 27.1.12297006. iOS has bundle and prebuild evidence only.
