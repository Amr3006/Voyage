# Performance Testing

**Sprint 14 · 30 December 2026.** The [local probe results](QA_Audit_Log.md) cover 500-stop SQLite reads, 300 browser pins, 5,000-expense balances and realtime hints. Device, container and sustained-load targets below remain open.

> See [local measurements](QA_Audit_Log.md) for limited probes. Reference budgets remain open. Budgets below are targets from [Non_Functional_Requirements.md](../01-requirements/Non_Functional_Requirements.md). Results will be added only from real runs, with environment details.

## 1. Targets under test

| NFR | Target | Method |
|---|---|---|
| NFR-PERF-001 | API read p95 ≤ 300 ms, write p95 ≤ 500 ms at 50 req/s | k6 mixed workload against staging (reference 0.5 vCPU container) |
| NFR-PERF-002 | Mobile cold start to interactive ≤ 2.5 s (20 cached trips) | Device profiling; Maestro timing |
| NFR-PERF-003 | Local screen render ≤ 100 ms at 500 items | RN profiler benchmark |
| NFR-PERF-004 | Realtime hint ≤ 2 s p95 | Two-client latency test + histogram |
| NFR-PERF-005 | Pull of 1,000 changes ≤ 3 s on simulated 4G | Integration benchmark with network shaping |
| NFR-PERF-006 | LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 (p75) | Lighthouse CI (lab) + RUM later |
| NFR-PERF-007 | Map ≥ 55 fps with 300 markers | Device profiling |
| NFR-PERF-008 | AI first token ≤ 3 s p95 | Live provider sampling |
| NFR-SCL-001 | 500 concurrent sockets, 5k MAU equivalent | k6 WebSocket + Socket.IO soak |

## 2. Workload models (k6)

| Scenario | Mix | Data |
|---|---|---|
| Browse | 70% reads: trips list, trip summary, day items, balances | 200 users, 3 trips each, 300 items/trip |
| Plan | 20% writes: create/move/update items with `If-Match` | Contention on 5% of trips |
| Money | 5%: create expenses (multi-currency), balances | 1,000 expenses/trip max |
| Sync | 5%: push batches (20 ops) + pulls (cursor mid-log) | 50 simulated devices |
| Realtime | 500 sockets in 100 rooms, 1 hint/s/room | |
| Spike | 5× load for 2 min; then recovery | |
| Soak | 1× load for 4 h | Watch memory, connections, GC |

Pass criteria: thresholds above, error rate < 0.5% (excluding intentional 4xx), no growth in memory/connections over soak, DB p95 query < 50 ms for hot paths, no lock timeouts above 0.1%.

## 3. Database performance

`EXPLAIN (ANALYZE, BUFFERS)` baselines for: day view query, change_log pull, balance derivation, search (trigram + pgvector), invitation accept. Index usage verified (no seq scans on > 10k rows). Per-trip lock contention test (parallel writers to one trip) reports throughput and p99 wait. Connection-pool sizing validated against the host's limits.

## 4. Client performance

| Area | Checks |
|---|---|
| Mobile list virtualisation | FlashList with 500+ items: scroll FPS, JS-thread frame drops |
| SQLite | Query plans for day/trip lists; batched transaction timings for pull applying 1,000 changes |
| Drag reorder | Frame time while dragging with 100 items |
| Map | Marker clustering thresholds; style load time; memory |
| Web bundles | Route-level budgets: landing ≤ 150 KB gz JS (target), workspace initial ≤ 300 KB gz; analyser in CI |
| Images | LCP image preloaded; sizes verified; no layout shift |

## 5. AI performance and cost

Measure first-token latency, job latency (generation/extraction), tokens per task and per active user, and cache hit rate; compare tiers (`fast` vs `smart`) on cost/quality; enforce per-user budgets.

## 6. Procedure

1. Freeze commit and environment (container size, DB tier, region, versions).
2. Warm up (2 min), run scenario (10 min), cool down.
3. Capture k6 summary, server metrics (OTel), DB stats, container CPU/mem.
4. Compare against budgets; record in QA_Audit_Log with raw artefacts.
5. Regressions > 10% vs baseline fail the nightly job and open an issue.

## 7. Reporting template

```text
Run: <id>  Date: <ISO>  Commit: <sha>  Env: <container/DB/region>
Scenario | VUs/RPS | p50 | p95 | p99 | Error % | Notes
Budget check: <NFR ids> pass/fail
```

## 8. Known caveats

Free-tier hosts have noisy neighbours and cold starts; lab results must not be presented as production SLOs. Device numbers need real devices (emulators are indicative only).
