# Observability

> **Status:** Proposed design (NFR-OBS-001/002). Nothing is instrumented yet.

## 1. Signals

| Signal | Standard / tool | Notes |
|---|---|---|
| Traces | OpenTelemetry (Node SDK, auto-instrumentation for HTTP, pg, Socket.IO), W3C `traceparent` | Propagated from web/mobile clients; AI calls, provider calls and jobs are spans |
| Metrics | OpenTelemetry metrics → OTLP → Prometheus-compatible backend | RED per module, plus domain metrics below |
| Logs | pino JSON to stdout, collected by the host; correlated by `traceId`/`requestId` | Redaction list: `authorization`, `cookie`, `password`, `token`, `email` (masked), request bodies of auth/AI/documents |
| Client telemetry | Optional, privacy-safe batched events (sync health, performance marks); opt-out in settings | No content, no ids of other users |
| Errors | Structured error logs + (optional) free-tier error tracker | No PII in payloads |

Backends: local Grafana LGTM stack in Docker; production on a free-tier Grafana Cloud (or similar) with retention limits (verify). All instrumentation is vendor-neutral OTLP.

## 2. Key metrics

| Area | Metrics |
|---|---|
| HTTP | `http_server_duration{route,method,status}` histograms, request rate, error rate by `code` |
| Auth | login success/failure, throttled, refresh reuse detections, token revocations |
| Sync | `sync_ops_total{status,entity}`, `sync_push_duration`, `sync_pull_changes`, `resync_required_total`, `conflicts_open`, outbox lag (client-reported), dead-letter rate |
| Realtime | connections, rooms, hints/s, auth failures, ack latency |
| Ledger | expenses created/s, trigger violations (should be 0), balance computation time |
| Documents | uploads started/completed/rejected by reason, signed-URL issues |
| Jobs | queue depth, job duration, failures, retries by type (purge, export, embeddings, push, backup) |
| Providers | calls, latency, errors, cache hit rate for geo/FX/AI; circuit-breaker state |
| AI | requests by capability, tokens in/out, first-token latency, schema-valid rate, tool-call count, proposals created/approved/rejected/stale, quota hits, estimated cost |
| DB | pool usage, slow queries, lock waits on `trips` counter, deadlocks, replication/backup status |
| Runtime | event-loop lag, heap, GC, CPU, restarts |

## 3. Tracing conventions

Span names: `HTTP <method> <route>`, `mutation.apply <entityType>.<action>`, `sync.push`, `sync.pull`, `db.tx`, `ai.<capability>`, `provider.<name>.<op>`, `job.<type>`. Attributes: `tripId` (hashed), `userId` (hashed), `opId`, `seq`, `status`, `role`. Sampling: 100% errors, 10% baseline (tunable), tail-based sampling at the collector for slow traces.

## 4. SLOs and alerts

| SLO | Target | Alert (burn-rate based) |
|---|---|---|
| API availability (non-5xx on `/v1`, excluding provider-dependent routes) | 99.5% / 30 days | Fast burn (2% budget in 1 h) page-level; slow burn ticket |
| API latency | p95 read ≤ 300 ms, write ≤ 500 ms | Sustained 15 min over threshold |
| Sync success | ≥ 99% of operations `applied/merged/duplicate` (excluding user-attributable rejections) | Drop below 98% for 30 min |
| Realtime propagation | p95 ≤ 2 s | Over for 15 min |
| Job freshness | Outbox lag p95 ≤ 5 s | > 60 s for 10 min |
| AI | Schema-valid rate ≥ 95% (first attempt) | Drop below 90% |
| Backup freshness | Last successful backup < 26 h | Missed |

## 5. Dashboards

1. Service overview (traffic, errors, latency, saturation).
2. Sync health (statuses, conflicts, resyncs, dead letters, push/pull latency by client version).
3. Collaboration (sockets, hints, presence, ack latency).
4. Ledger & documents.
5. Providers & AI (latency, errors, cost, quotas, approval rate).
6. Database (queries, locks, pool, size).
7. Security (auth failures, throttling, token reuse, 401/403/404 anomalies on trip routes).

## 6. Privacy in telemetry

Identifiers are hashed with a rotating salt in traces; emails are never logged; document names and notes are never logged; AI prompts/responses are not stored (counts only); client telemetry is opt-out and contains no content.

## 7. Runbook integration

Each alert links to the runbook skeleton in Deployment_Guide §7 and to the relevant dashboard; post-incident reviews are logged in the Agile Logbook with the added regression test or alert.
