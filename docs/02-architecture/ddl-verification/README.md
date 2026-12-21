# DDL verification (executed in Phase 1)

Environment: PostgreSQL 16.16 (Ubuntu), pgvector 0.6.0, citext, pgcrypto.

The following commands describe the original baseline, prior to the revised owner, scope, split and notification constraints.

1. `psql -f ../schema.sql` against an empty database — completed without error (32 tables).
2. `psql -f ddl_tests.sql` — 22 scenarios (T01–T22); expected outcomes: success for T01, T07, T11, T13, T16, T19, T21, T22 and rejection for the others. `ddl_test_output.txt` is the captured output. A first run exposed a defect (a shared trigger function referenced a column absent on one table); it was fixed in `schema.sql` and all tests were re-run.

## Revised schema — 22 December 2026

PostgreSQL 18.7 (Homebrew, arm64), pgvector 1.0.0. The full transcript in `database-results-18.txt` records the nine commands, their SQL inputs, combined output and exit codes. All nine returned 0. The three captured SQL inputs match the files in this revision. The original PostgreSQL 16 evidence remains in `ddl_test_output.txt`. The revised DDL has not been rerun on PostgreSQL 16.

To reproduce, point psql at a fresh disposable database with pgvector available, then run from this directory.

```sh
psql -X -v ON_ERROR_STOP=1 -f ../schema.sql
psql -X -Atc "SELECT count(*) FROM pg_tables WHERE schemaname='public'"
psql -X -qAt -f ddl_tests.sql
psql -X -v ON_ERROR_STOP=1 -f integrity_checks.sql
```

Expect 32 tables. The fixture now creates the trip and owner in one transaction. The scenario script deliberately continues after errors. Compare individual results against the list above. All eight success cases and fourteen expected rejections matched, including the exact rejection messages. The nearest-neighbour query returned one row. Net balances were Amr +2646, Sara +687 and Dad −3333 in minor units, summing to zero.

The final script uses the same fixture and rolls back. Six additional assertions passed covering last-owner demotion, ownerless creation, a cross-trip payer, a cross-trip split member, split reassignment and duplicate notification delivery. These supplement T01–T22 without changing the catalogue count. They do not exercise concurrent requests or the application.
