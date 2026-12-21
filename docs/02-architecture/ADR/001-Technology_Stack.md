# ADR-001: Technology stack and deviations from the proposal

- **Status:** Proposed (accepted on approval of the Phase 1 blueprint)
- **Date:** 2026-12-19
- **Deciders:** Amr (project owner)
- **Supersedes / related:** see Technology_Stack.md, System_Architecture.md

## Context

The brief proposes React Native/Expo, Next.js, NestJS, PostgreSQL/Prisma, SQLite/Drizzle, TanStack Query/Zustand, Zod, Socket.IO, MapLibre, an AI SDK, Turborepo/pnpm and a standard test/infra toolchain. Versions on the npm registry on 2026-12-19 reveal five facts that change details (not the shape) of the stack: (1) `prisma`'s `latest` dist-tag points to a release candidate (8.0.0-rc.45) while `@prisma/client` stable is 7.10.1; (2) `nestjs-zod@5.6.0` declares peer `@nestjs/common ^10 || ^11`, excluding NestJS 12.7.x; (3) TypeScript's `latest` is 7.1.2 (native compiler) while 6.0.3 is available; NestJS decorator metadata and the Expo/Metro/Prisma toolchain are unverified against it; (4) public OSM tile/Nominatim/OSRM services prohibit or discourage production app traffic; (5) `@maplibre/maplibre-react-native` requires a development build, not Expo Go.

## Decision

Adopt the proposed stack with these refinements: **Prisma 7.10.x** (not the RC); **in-house Zod validation pipe** instead of `nestjs-zod`; **TypeScript pinned to 6.0.x** until a Sprint-0 spike proves 7.x across API/web/mobile; **provider ports for geo** (ADR-009); **own AI port** over the AI SDK (ADR-005); **pg-boss** for jobs; **Drizzle only on the client**, Prisma on the server; TanStack Query is the *data cache* and Zustand holds *ephemeral UI/session state only*.

## Alternatives considered

- *Drizzle on the server too:* one ORM everywhere, but migrations with triggers/partial indexes and relational tooling are stronger with SQL migrations + Prisma client; revisit if Prisma 8 stabilises or friction appears.
- *Wait for Prisma 8:* RC is not production-grade; reconsider after GA.
- *`nestjs-zod` with `--legacy-peer-deps`:* hides an unsupported combination; rejected.
- *TypeScript 7 now:* attractive speed, unverified ecosystem fit; rejected until spiked.
- *Flutter/Kotlin Multiplatform:* loses shared TypeScript domain packages that give the offline/money consistency guarantees.

## Consequences and trade-offs

(+) Stable, supported combinations; shared domain code across three clients. (−) Two ORMs (server/client) with different schema sources — mitigated by contract tests that compare Zod entity schemas with both schemas. (−) Manual SQL migrations for DB-level invariants — mitigated by CI drift check and DDL tests. Re-verify the compiler in S0 and each integration before its first use.

## Verification

Traceable through the requirements listed in the RTM; tests are defined in Test_Cases.md. Nothing in this ADR has been implemented yet.
