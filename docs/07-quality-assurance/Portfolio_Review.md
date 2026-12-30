# Sprint 14 · Portfolio evidence register

**Planning snapshot at 721ceeb.** The baseline column comes from the [traceability matrix](../01-requirements/Requirements_Traceability_Matrix.md). No Sprint 14 test has run. Review the [sprint plan](../06-project-management/Portfolio_Hardening.md), [original criteria](Acceptance_Criteria.md), [test cases](Test_Cases.md) and [MVP closure](MVP_Closure.md).

For each row replace Pending with Verified, Limited, Blocked or Deferred. Link the dated QA entry or backlog issue. Verified requires a repeatable test of the claimed scope. Limited identifies precisely which subset is demonstrated. Blocked prevents the planned walkthrough. Deferred means excluded from portfolio claims. Preserve the original release status separately.

| Sprint | Story | Capability | Baseline | Sprint 14 result | Evidence or issue |
|---|---|---|---|---|---|
| S0 | US-OPS-001 | Health and readiness probes | Local pass | Pending | — |
| S1 | US-AUTH-001 | Email registration | Local pass | Pending | — |
| S1 | US-AUTH-002 | Email sign-in with throttling | Partial | Pending | — |
| S1 | US-AUTH-006 | Email verification | Local pass | Pending | — |
| S1 | US-AUTH-007 | Password reset | Local pass | Pending | — |
| S1 | US-AUTH-008 | Sessions and token rotation | Local pass | Pending | — |
| S1 | US-USR-001 | Profile management | Local pass | Pending | — |
| S2 | US-A11Y-001 | Accessibility conformance | Partial | Pending | — |
| S2 | US-MEM-001 | Role-based access control | Partial | Pending | — |
| S2 | US-MEM-002 | View members | Local pass | Pending | — |
| S2 | US-TRP-001 | Create a trip | Local pass | Pending | — |
| S2 | US-TRP-002 | Trip list and search | Local pass | Pending | — |
| S2 | US-TRP-003 | Edit trip details | Local pass | Pending | — |
| S2 | US-TRP-004 | Archive and delete trips | Partial | Pending | — |
| S3 | US-INV-001 | Email invitations | Local pass | Pending | — |
| S3 | US-INV-003 | Preview, accept, decline | Local pass | Pending | — |
| S3 | US-INV-004 | Manage invitations | Local pass | Pending | — |
| S3 | US-INV-005 | Email-bound invitations | Local pass | Pending | — |
| S3 | US-MEM-003 | Change role, remove, leave | Partial | Pending | — |
| S3 | US-MEM-004 | Transfer ownership | Local pass | Pending | — |
| S3 | US-MEM-006 | History retention after removal | Partial | Pending | — |
| S3 | US-RT-001 | Realtime change propagation | Local pass | Pending | — |
| S3 | US-RT-003 | Realtime authorisation | Local pass | Pending | — |
| S4 | US-ITN-001 | Day-by-day itinerary | Local pass | Pending | — |
| S4 | US-ITN-002 | Itinerary item CRUD | Partial | Pending | — |
| S4 | US-ITN-003 | Drag-and-drop reordering | Local pass | Pending | — |
| S4 | US-ITN-004 | Times, durations and overlap warnings | Local pass | Pending | — |
| S4 | US-ITN-006 | Undo and restore deletes | Local pass | Pending | — |
| S4 | US-MAP-001 | Interactive map | Partial | Pending | — |
| S4 | US-MAP-002 | Place search | Partial | Pending | — |
| S4 | US-MAP-005 | Linked map and list selection | Partial | Pending | — |
| S4 | US-PLC-001 | Save places | Local pass | Pending | — |
| S5 | US-OFF-001 | Offline reading | Partial | Pending | — |
| S5 | US-OFF-002 | Offline writing and outbox | Local pass | Pending | — |
| S5 | US-OFF-007 | Sync status visibility | Local pass | Pending | — |
| S6 | US-OFF-003 | Automatic synchronisation | Local pass | Pending | — |
| S6 | US-OFF-004 | Idempotent operations | Local pass | Pending | — |
| S6 | US-OFF-005 | Conflict policies | Partial | Pending | — |
| S6 | US-OFF-006 | Tombstones and delete-vs-edit | Partial | Pending | — |
| S6 | US-OFF-008 | Resync recovery | Partial | Pending | — |
| S6 | US-OFF-009 | Access revocation propagates | Partial | Pending | — |
| S7 | US-EXP-001 | Record an expense | Local pass | Pending | — |
| S7 | US-EXP-002 | Split methods | Local pass | Pending | — |
| S7 | US-EXP-004 | Edit, delete, restore expenses | Local pass | Pending | — |
| S7 | US-EXP-005 | Balances | Local pass | Pending | — |
| S8 | US-SET-001 | Settlement suggestions | Local pass | Pending | — |
| S8 | US-SET-002 | Record a settlement | Local pass | Pending | — |
| S8 | US-SET-003 | Confirm, reject, cancel | Partial | Pending | — |
| S9 | US-AUD-001 | Audit trail | Local pass | Pending | — |
| S9 | US-AUTH-003 | Google sign-in | Partial | Pending | — |
| S9 | US-AUTH-005 | Account linking without takeover | Partial | Pending | — |
| S9 | US-USR-004 | Account deletion | Local pass | Pending | — |
| S10 | US-CHK-001 | Checklists | Local pass | Pending | — |
| S10 | US-EXP-003 | Multi-currency expenses | Local pass | Pending | — |
| S10 | US-MAP-003 | Day route polyline | Partial | Pending | — |
| S10 | US-NOT-001 | Trip notes | Local pass | Pending | — |
| S10 | US-NTF-001 | Notification centre | Local pass | Pending | — |
| S11 | US-AI-001 | AI opt-in and graceful absence | Local pass | Pending | — |
| S11 | US-AI-011 | Quotas, fallback and kill switch | Local pass | Pending | — |
| S11 | US-AI-012 | Prompt-injection and data protection | Local pass | Pending | — |
| S12 | US-AI-003 | Trip-aware assistant | Local pass | Pending | — |
| S12 | US-AI-004 | Natural-language editing | Local pass | Pending | — |
| S12 | US-AI-005 | Proposal approval and staleness | Local pass | Pending | — |
| S13 | US-AI-002 | AI itinerary generation | Local pass | Pending | — |

## Evidence to record

For each run capture date, commit, tool versions, environment, synthetic fixture, test IDs, expected and observed results, retry history, artifact location and remaining limits in the [QA log](QA_Audit_Log.md). Review AC-G1 through AC-G7 independently. Include failed runs and unavailable tools.

## Exit checklist

- [ ] 64 stories reviewed with linked dispositions and no Pending rows.
- [ ] All completion blockers resolved and regression-tested.
- [ ] Clean setup, seed, walkthrough and reset reproduced without development data.
- [ ] API, mobile host, web unit, browser, native build/export, money, AI, migration/restore, documentation and OpenAPI results recorded.
- [ ] All demonstration claims match measured evidence. Deferred gates remain in the backlog.
- [ ] Local verdict recorded separately from pilot and production decisions.
