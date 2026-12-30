# Sprint 14 · Portfolio evidence register

**30 December 2026 · Local portfolio audit, baseline 721ceeb.** The baseline column comes from the [traceability matrix](../01-requirements/Requirements_Traceability_Matrix.md). Original release assessments remain separate. Review the [sprint plan](../06-project-management/Portfolio_Hardening.md), [original criteria](Acceptance_Criteria.md), [test cases](Test_Cases.md) and [MVP closure](MVP_Closure.md).

41 Verified and 23 Limited. File stems refer to API and mobile test directories or web Playwright specs. Android refers to the [emulator sequence](../portfolio/README.md). Verified requires a repeatable test of the claimed scope. Limited identifies precisely which subset is demonstrated. Blocked prevents the planned walkthrough. Deferred means excluded from portfolio claims. Preserve the original release status separately.

| Sprint | Story | Capability | Baseline | Sprint 14 result | Evidence or issue |
|---|---|---|---|---|---|
| S0 | US-OPS-001 | Health and readiness probes | Local pass | Verified | [QA](QA_Audit_Log.md) · health.test · dependency outage separates readiness from liveness |
| S1 | US-AUTH-001 | Email registration | Local pass | Verified | [QA](QA_Audit_Log.md) · identity.test + account · session issued and verification delivered locally |
| S1 | US-AUTH-002 | Email sign-in with throttling | Partial | Limited | [QA](QA_Audit_Log.md) · identity.test · five failures then 429 with Retry-After. No load assurance |
| S1 | US-AUTH-006 | Email verification | Local pass | Verified | [QA](QA_Audit_Log.md) · identity.test · verify once, replay denied |
| S1 | US-AUTH-007 | Password reset | Local pass | Verified | [QA](QA_Audit_Log.md) · identity.test + account · reset invalidates sessions |
| S1 | US-AUTH-008 | Sessions and token rotation | Local pass | Verified | [QA](QA_Audit_Log.md) · security + identity.test · rotation replay and targeted/global revocation |
| S1 | US-USR-001 | Profile management | Local pass | Verified | [QA](QA_Audit_Log.md) · account · avatar fallback and collaborator name refresh |
| S2 | US-A11Y-001 | Accessibility conformance | Partial | Limited | [QA](QA_Audit_Log.md) · reflow + account · selected axe, motion and narrow layouts. Screen readers open |
| S2 | US-MEM-001 | Role-based access control | Partial | Limited | [QA](QA_Audit_Log.md) · trips.test + payments · deny viewer writes except own receipt. Matrix incomplete |
| S2 | US-MEM-002 | View members | Local pass | Verified | [QA](QA_Audit_Log.md) · trips.test · placeholder has no user, portfolio displays three roles |
| S2 | US-TRP-001 | Create a trip | Local pass | Verified | [QA](QA_Audit_Log.md) · trips.test + account · owner, dates and summary after creation |
| S2 | US-TRP-002 | Trip list and search | Local pass | Verified | [QA](QA_Audit_Log.md) · account + trips.test · search and archive buckets. Zone extremes open |
| S2 | US-TRP-003 | Edit trip details | Local pass | Verified | [QA](QA_Audit_Log.md) · account · shorten, flag six displaced items and undo |
| S2 | US-TRP-004 | Archive and delete trips | Partial | Limited | [QA](QA_Audit_Log.md) · trips.test · archived edit denied, restore and delete. All writer permutations open |
| S3 | US-INV-001 | Email invitations | Local pass | Verified | [QA](QA_Audit_Log.md) · account + trips.test · verified issuer and local mail |
| S3 | US-INV-003 | Preview, accept, decline | Local pass | Verified | [QA](QA_Audit_Log.md) · trips.test · preview, single acceptance under contention and decline |
| S3 | US-INV-004 | Manage invitations | Local pass | Verified | [QA](QA_Audit_Log.md) · trips.test · revoke and expire, inspect pending list |
| S3 | US-INV-005 | Email-bound invitations | Local pass | Verified | [QA](QA_Audit_Log.md) · trips.test · wrong verified email rejected |
| S3 | US-MEM-003 | Change role, remove, leave | Partial | Limited | [QA](QA_Audit_Log.md) · trips.test · leave, role replay and removal. Room evicted, shared socket stays open |
| S3 | US-MEM-004 | Transfer ownership | Local pass | Verified | [QA](QA_Audit_Log.md) · trips.test · transfer and transfer back with one owner |
| S3 | US-MEM-006 | History retention after removal | Partial | Limited | [QA](QA_Audit_Log.md) · ledger · former payer retained. Multiple similar former labels need review |
| S3 | US-RT-001 | Realtime change propagation | Local pass | Verified | [QA](QA_Audit_Log.md) · account · another browser sees a stop and profile edit |
| S3 | US-RT-003 | Realtime authorisation | Local pass | Verified | [QA](QA_Audit_Log.md) · trips.test · protected join and timed eviction on removal |
| S4 | US-ITN-001 | Day-by-day itinerary | Local pass | Verified | [QA](QA_Audit_Log.md) · account · ordered day list and Ideas |
| S4 | US-ITN-002 | Itinerary item CRUD | Partial | Limited | [QA](QA_Audit_Log.md) · trips.test · reject reversed times, edit and delete. Native fields incomplete |
| S4 | US-ITN-003 | Drag-and-drop reordering | Local pass | Limited | [QA](QA_Audit_Log.md) · account + offline.test · browser moves and offline order rebase. Native drag not rerun |
| S4 | US-ITN-004 | Times, durations and overlap warnings | Local pass | Verified | [QA](QA_Audit_Log.md) · plan-data + account · both overlapping stops warned |
| S4 | US-ITN-006 | Undo and restore deletes | Local pass | Verified | [QA](QA_Audit_Log.md) · account · delete and restore with position |
| S4 | US-MAP-001 | Interactive map | Partial | Limited | [QA](QA_Audit_Log.md) · account · six pins and synthetic 300-pin probe. Native frame rate open |
| S4 | US-MAP-002 | Place search | Partial | Limited | [QA](QA_Audit_Log.md) · account · local city search and attribution. No street search or debounce count proof |
| S4 | US-MAP-005 | Linked map and list selection | Partial | Limited | [QA](QA_Audit_Log.md) · account · marker/list selection. Native sheet accessibility open |
| S4 | US-PLC-001 | Save places | Local pass | Verified | [QA](QA_Audit_Log.md) · account · search result and map save, pin and Ideas |
| S5 | US-OFF-001 | Offline reading | Partial | Limited | [QA](QA_Audit_Log.md) · Android · cached itinerary offline. No standalone launch |
| S5 | US-OFF-002 | Offline writing and outbox | Local pass | Verified | [QA](QA_Audit_Log.md) · offline.test + Android · force-stop preserves pending create |
| S5 | US-OFF-007 | Sync status visibility | Local pass | Limited | [QA](QA_Audit_Log.md) · session.test + Android · pending and synced states. Spoken output untested |
| S6 | US-OFF-003 | Automatic synchronisation | Local pass | Limited | [QA](QA_Audit_Log.md) · trips.test + Android · reconnect drained one write. No radio SLA |
| S6 | US-OFF-004 | Idempotent operations | Local pass | Verified | [QA](QA_Audit_Log.md) · sync.test + trips.test · lost replies and duplicate delivery |
| S6 | US-OFF-005 | Conflict policies | Partial | Limited | [QA](QA_Audit_Log.md) · convergence.test + ledger · field rebase and money conflict. Simulator covers subset |
| S6 | US-OFF-006 | Tombstones and delete-vs-edit | Partial | Limited | [QA](QA_Audit_Log.md) · trips.test · stale edit rejected after deletion. Retention soak open |
| S6 | US-OFF-008 | Resync recovery | Partial | Limited | [QA](QA_Audit_Log.md) · sync.test · rebase, rollback and failed import. Native corruption open |
| S6 | US-OFF-009 | Access revocation propagates | Partial | Limited | [QA](QA_Audit_Log.md) · sync.test + trips.test · revoked pull purges local tables. Device storage inspection open |
| S7 | US-EXP-001 | Record an expense | Local pass | Verified | [QA](QA_Audit_Log.md) · ledger + portfolio · atomic splits, paid and owed updates |
| S7 | US-EXP-002 | Split methods | Local pass | Verified | [QA](QA_Audit_Log.md) · money.test + ledger · equal thirds, exact, percent and weights |
| S7 | US-EXP-004 | Edit, delete, restore expenses | Local pass | Verified | [QA](QA_Audit_Log.md) · ledger · version conflict, delete, restore and rebase |
| S7 | US-EXP-005 | Balances | Local pass | Verified | [QA](QA_Audit_Log.md) · ledger + portfolio · zero net and 5,000 distinct rows |
| S8 | US-SET-001 | Settlement suggestions | Local pass | Verified | [QA](QA_Audit_Log.md) · settlement.test · deterministic clearing and transfer bound |
| S8 | US-SET-002 | Record a settlement | Local pass | Verified | [QA](QA_Audit_Log.md) · payments + portfolio · payer pending and recipient recording |
| S8 | US-SET-003 | Confirm, reject, cancel | Partial | Limited | [QA](QA_Audit_Log.md) · payments + account · competing decisions, viewer receipt and live update. Late role cases open |
| S9 | US-AUD-001 | Audit trail | Local pass | Verified | [QA](QA_Audit_Log.md) · trips.test · actor, role target and retention cutoff |
| S9 | US-AUTH-003 | Google sign-in | Partial | Limited | [QA](QA_Audit_Log.md) · google + security · synthetic token and redirect only, no native credential module |
| S9 | US-AUTH-005 | Account linking without takeover | Partial | Limited | [QA](QA_Audit_Log.md) · google · proof required, mismatch and linking. No live issuer |
| S9 | US-USR-004 | Account deletion | Local pass | Verified | [QA](QA_Audit_Log.md) · google · grace, cancellation, blocked owner and anonymisation |
| S10 | US-CHK-001 | Checklists | Local pass | Verified | [QA](QA_Audit_Log.md) · planning · concurrent checked operations converge |
| S10 | US-EXP-003 | Multi-currency expenses | Local pass | Verified | [QA](QA_Audit_Log.md) · ledger · 12,000 JPY at 0.0067 becomes 8,040 USD cents |
| S10 | US-MAP-003 | Day route polyline | Partial | Limited | [QA](QA_Audit_Log.md) · planning · direct segments and estimates only, no road routing |
| S10 | US-NOT-001 | Trip notes | Local pass | Limited | [QA](QA_Audit_Log.md) · planning + account · offline edits and inert script markup. Full Markdown dialect excluded |
| S10 | US-NTF-001 | Notification centre | Local pass | Verified | [QA](QA_Audit_Log.md) · planning · inbox, unread and read receipts. No push |
| S11 | US-AI-001 | AI opt-in and graceful absence | Local pass | Verified | [QA](QA_Audit_Log.md) · ai + assistant · disabled refusal, opt-in, withdrawal and manual continuation |
| S11 | US-AI-011 | Quotas, fallback and kill switch | Local pass | Verified | [QA](QA_Audit_Log.md) · ai + safety.test · quota, circuit, fallback and stop |
| S11 | US-AI-012 | Prompt-injection and data protection | Local pass | Verified | [QA](QA_Audit_Log.md) · safety.test + generation.test · injection and privacy corpus with synthetic replies |
| S12 | US-AI-003 | Trip-aware assistant | Local pass | Verified | [QA](QA_Audit_Log.md) · assistant-evaluation.test + assistant · supported day questions with item citations |
| S12 | US-AI-004 | Natural-language editing | Local pass | Verified | [QA](QA_Audit_Log.md) · assistant-evaluation.test · supported edit grammar and ambiguity handling |
| S12 | US-AI-005 | Proposal approval and staleness | Local pass | Verified | [QA](QA_Audit_Log.md) · assistant + portfolio · private approval, stale skip, duplicate decision and expiry |
| S13 | US-AI-002 | AI itinerary generation | Local pass | Verified | [QA](QA_Audit_Log.md) · generation.test + portfolio · simulated schedule, required saved place and approval |

## Evidence to record

For each run capture date, commit, tool versions, environment, synthetic fixture, test IDs, expected and observed results, retry history, artifact location and remaining limits in the [QA log](QA_Audit_Log.md). Review AC-G1 through AC-G7 independently. Include failed runs and unavailable tools.

## Exit checklist

- [x] 64 stories reviewed with linked dispositions and no Pending rows.
- [x] All completion blockers resolved and regression-tested.
- [x] Clean setup, seed, walkthrough and reset reproduced without development data.
- [x] API, mobile host, web unit, browser, native build/export, money, AI, migration/restore, documentation and OpenAPI results recorded.
- [x] All demonstration claims match measured evidence. Deferred gates remain in the backlog.
- [x] Local verdict recorded separately from pilot and production decisions.
