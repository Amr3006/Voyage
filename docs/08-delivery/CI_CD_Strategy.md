# CI/CD Strategy

> Enable the pipeline in stages. Begin with lint, types and smoke checks in S0. Add database and contract jobs with persistence, browser tests with web planning, device and convergence tests before R2, AI gates before R3 and extraction tests when selected from R4+.

> **Status:** The S1 workflow runs lint, boundary checks, type checks, build, PostgreSQL integration tests, Chromium identity flows with a local SMTP test inbox, accessibility checks and documentation checks on pushes and pull requests. Later gates remain proposed. The pipeline diagram is in [Deployment_Diagram.md §3](../02-architecture/Deployment_Diagram.md).

## 1. Principles

Fast feedback (PR pipeline ≤ 15 min target), reproducible builds (pinned toolchain, lockfile, containers), shift-left security, docs-as-code gates, small reversible releases, no manual steps except approvals.

## 2. Branching and versioning

- **Trunk-based:** short-lived branches → PR → squash merge to `main`; feature flags for incomplete work (sync rollout, AI).
- **Conventional Commits**; changelog generated from them.
- **Versions:** API `v1` in the path plus a build version (`1.0.0-<sha>`) exposed at `/meta/config`; mobile semver with Expo build numbers; web = API compatible range checked via `minSupportedAppVersion`.
- **Migrations** are forward-only, backwards-compatible with the previous app version (expand → migrate → contract across two releases).

## 3. Pipelines (GitHub Actions)

| Workflow | Trigger | Jobs (in order / parallel) | Gate |
|---|---|---|---|
| `pr` | Pull request | install (cached pnpm) → lint + typecheck + boundaries (parallel) → unit + property → integration (Testcontainers PG+pgvector) → contract (OpenAPI lint/diff, Schemathesis short, Zod parity) → web build + Playwright smoke → mobile typecheck/tests → security (gitleaks, OSV, licences, Semgrep) → docs checks (links, Mermaid render, OpenAPI valid, RTM traceability) | All required checks green |
| `main` | Push to main | `pr` jobs + build Docker image (tagged sha) → migrate staging DB → deploy **staging** (API, web) → smoke tests → EAS internal build | Staging smoke green |
| `nightly` | Schedule | Full Playwright, Maestro (iOS sim + Android emu), sync simulator ≥ 10,000 seeds, k6 baseline, ZAP baseline, mutation tests (weekly), AI evals (live, budgeted) | Report; regressions open issues |
| `release` | Tag `v*` + manual approval | Re-run checks on tag → build immutable images/bundles → deploy **production** (DB migration first, then API, then web) → verify SLO dashboards → EAS production build/submit (manual store submission) | Approval + post-deploy smoke |
| `dependency` | Weekly | Renovate/Dependabot PRs, OSV report | Reviewed |

## 4. Quality gates (enforced as required checks)

Lint/format clean; typecheck strict; coverage gates (domain ≥ 90, application ≥ 80, overall ≥ 75); zero dependency-cruiser violations; OpenAPI valid + JSON examples checked against operation schemas + no breaking diff without a major version; DDL/migration drift check; no high/critical vulnerabilities; axe zero serious/critical; bundle budgets; all Mermaid diagrams render; every changed requirement id has tests (traceability script).

## 5. Build artefacts

| Artefact | Build | Storage |
|---|---|---|
| API image | Multi-stage Dockerfile (pnpm deploy, non-root, read-only FS, healthcheck) | Container registry (GitHub Container Registry) |
| Web | Next.js build via host integration (or Docker for self-host) | Host |
| Mobile | EAS Build (development, preview, production profiles) | EAS (free tier limits apply — verify) |
| OpenAPI + types | Generated/validated in CI | Attached to release |
| SBOM | CycloneDX from lockfile | Attached to release |

## 6. Environments and promotion

Preview (per PR, web only) → Staging (every main merge) → Production (tagged). Config differences only via environment variables; same image across environments. Secrets per environment in the host secret store and GitHub environments with required reviewers for production.

## 7. Database migrations

`prisma migrate deploy` + hand-written SQL migrations run by a dedicated migration job with a privileged role before the new API version starts; rehearsed on a staging copy; destructive changes split across releases; every migration has a rollback plan or is explicitly irreversible (noted). Drift check in CI compares migrations to `schema.sql`-derived expectations and the Prisma schema.

## 8. Mobile delivery

- Development builds for engineers (MapLibre requires native code).
- Internal distribution via EAS internal/TestFlight/Play internal testing.
- **OTA updates** (EAS Update) only for JS/asset changes compatible with the installed native runtime (`runtimeVersion` policy); protocol/schema-breaking changes require a store release and `minSupportedAppVersion` bump.
- Store submissions are manual after the R3 public release gate; checklist in Deployment_Guide.

## 9. Rollback

API/web: redeploy previous immutable image (migrations are backwards compatible, so rollback is safe within one release). Mobile OTA: republish previous update. Feature flags/kill switches disable sync rollout or AI instantly. Data rollback = restore drill (see Deployment_Guide), last resort.

## 10. Pipeline security

Least-privilege `GITHUB_TOKEN`; actions pinned by commit SHA; no secrets in PR workflows from forks; OIDC to cloud providers where available; provenance/SBOM; protected `main`; required reviews (self-review checklist in solo mode, plus automated checks).
