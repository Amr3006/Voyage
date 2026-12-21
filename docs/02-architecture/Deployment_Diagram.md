# Deployment Diagram

> **Proposed** topology on free tiers (see cost register in [Technology_Stack.md](Technology_Stack.md)). Nothing is deployed in Phase 1. For both staging and production, run backward-compatible migrations before starting the new API, then deploy the web client. Provider names are candidates; ports isolate them.

## 1. Runtime topology

```mermaid
flowchart TB
  subgraph Devices["User devices"]
    IOS["iOS app<br/>Expo build"]
    AND["Android app<br/>Expo build"]
    BRW["Browser<br/>web app"]
  end
  subgraph Edge["Web hosting (Vercel Hobby or Cloudflare Pages)"]
    NX["Next.js app<br/>rewrite /api/* to API"]
  end
  subgraph Compute["API hosting (Render free web service, Docker)"]
    NEST["NestJS container<br/>REST, Socket.IO, SSE, pg-boss worker"]
  end
  subgraph Data["Data services"]
    PG[("Neon PostgreSQL 16<br/>+ pgvector")]
    R2[("Cloudflare R2<br/>documents, exports, PMTiles")]
  end
  subgraph Providers["Third-party services"]
    GO["Google / Apple OIDC"]
    MAIL["E-mail provider"]
    PUSH["Expo Push"]
    LLM["LLM / embedding provider"]
    GEO["Geocoding and routing provider"]
    FXP["FX provider"]
  end
  IOS -- "HTTPS, WSS" --> NEST
  AND -- "HTTPS, WSS" --> NEST
  BRW --> NX
  NX -- "HTTPS" --> NEST
  BRW -. "WSS direct" .-> NEST
  IOS -- "tiles" --> R2
  BRW -- "tiles" --> R2
  NEST --> PG
  NEST --> R2
  NEST --> GO
  NEST --> MAIL
  NEST --> PUSH
  NEST --> LLM
  NEST --> GEO
  NEST --> FXP
```

## 2. Environments

| Environment | Purpose | Hosting | Data |
|---|---|---|---|
| Local | Development | Docker Compose: API, PostgreSQL+pgvector, MinIO, Mailpit, Grafana LGTM | Seed/demo generator |
| CI | Automated tests | GitHub Actions runners + Testcontainers | Ephemeral |
| Preview | PR previews of web | Vercel/Cloudflare previews against a staging API | Staging DB branch |
| Staging | Pre-release verification, Maestro/Playwright smoke | Same topology as production, separate DB/bucket | Synthetic |
| Production | Users | As above | Real |

## 3. CI/CD pipeline

```mermaid
flowchart LR
  PR["Pull request"] --> L["Lint, typecheck, boundaries"]
  L --> U["Unit + property tests"]
  U --> I["Integration: Testcontainers PG"]
  I --> C["OpenAPI diff + Schemathesis"]
  C --> S["Security: gitleaks, OSV, licences"]
  S --> B["Build images and apps"]
  B --> E["Playwright smoke"]
  E --> M["Merge to main"]
  M --> STG["Deploy staging"]
  STG --> SM["Smoke + Maestro on build"]
  SM --> REL["Manual approval: tag release"]
  REL --> PROD["Deploy production, run migrations"]
  PROD --> OBS["Verify SLO dashboards"]
```

## 4. Network and trust boundaries

- Browser ↔ Next.js ↔ API over TLS; `/api/*` is proxied so refresh cookies are first-party.
- WebSocket and mobile traffic go directly to the API (bearer token).
- API ↔ PostgreSQL over TLS with a least-privilege role (no superuser, no DDL at runtime; migrations use a separate role).
- API ↔ object storage with a scoped key (bucket-limited); clients receive only short-lived presigned URLs.
- Provider egress is restricted to an allow-list (SSRF defence).
- Secrets are injected as environment variables from the host's secret store; none in images or the repository.

## 5. Scaling and failure notes

- The free API instance may sleep; clients treat the first request after idle as slow, the mobile app remains usable offline, and a scheduled uptime ping may keep it warm (consider provider terms).
- Database scale-to-zero adds first-query latency; connection pooling endpoint is used by the API.
- A second API instance requires the Socket.IO Redis adapter and worker separation (see System_Architecture §9).
