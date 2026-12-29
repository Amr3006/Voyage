# MVP closure audit · 29 December 2026 · S8.6

**Decision — hold R2 pilot acceptance and release.** Local development and synthetic demonstrations can continue. S8.5 remains in review. The owner subsequently authorized S9 development after the mobile repair and re-audit. S8.6 implemented the two missing workflows. Native sign-off and the release gates below remain open. Public use also depends on privacy and account deletion work outside this scope.

## How to read the results

At S8.5 the counts were 30 local passes, 16 partial and two gaps. After S8.6, 32 principal scenarios pass locally, 16 remain partial and there are no known missing workflows from that pair. The 48 stories (32 R1, 16 R2) have 131 linked case definitions. All story criteria match the acceptance catalogue. Case definitions, suite counts and story decisions are different measures. No story receives blanket Definition of Done approval. S8.5 applies to existing stories.

Use the [matrix](../01-requirements/Requirements_Traceability_Matrix.md) for requirement, use case, endpoint and individual test IDs, [criteria](Acceptance_Criteria.md) for expected behavior and [audit log](QA_Audit_Log.md) for test context. The review checked the document inventory and machine-readable links, compared MVP requirements with tests and selected source paths, and sampled rendered UI. Diagram renders, the archived PDF and every test permutation did not receive independent manual validation.

| Sprint | Story | Result | Evidence and remaining work |
|---|---|---|---|
| S0 | US-OPS-001 | Pass | Outage and recovery tests distinguish liveness and readiness. Hosted smoke and intentional CI failure deferred. |
| S1 | US-AUTH-001 | Pass | Identity and account journey cover creation, session and local mail. External delivery stays open. |
| S1 | US-AUTH-002 | Partial | Correct credentials throttled after failures. Constant-time behavior under load remains unmeasured. |
| S1 | US-AUTH-006 | Pass | Verification, reuse denial and browser mail flow. Repeat native deep links. |
| S1 | US-AUTH-007 | Pass | Reset, token reuse denial and session invalidation. Hosted redaction is unverified. |
| S1 | US-AUTH-008 | Pass | Rotation and reuse checks plus web session list, targeted revocation and global logout in three browser engines. Other contexts checked after reload. |
| S1 | US-USR-001 | Pass | Profile edits, avatar replacement, reload and shared name propagation. No live external avatar host. |
| S2 | US-A11Y-001 | Partial | Selected axe, keyboard, reflow, token and motion checks passed. WCAG 2.2 AA, 200% text, VoiceOver and TalkBack remain open. |
| S2 | US-MEM-001 | Partial | Default deny, viewer, cross-user and replay checks. Complete endpoint by role and state matrix outstanding. |
| S2 | US-MEM-002 | Pass | Placeholder without account verified in API. Workspace shows role, marker, colour and join date. Placeholder UI fixture pending. |
| S2 | US-TRP-001 | Pass | Owner and summary checks plus Android offline replay produced one trip with one owner. |
| S2 | US-TRP-002 | Pass | API buckets and dashboard search, archive and restore. Exhaustive timezone boundary coverage open. |
| S2 | US-TRP-003 | Pass | Version checks and six displaced stops flagged in Ideas. Undo restored the day and first two positions. |
| S2 | US-TRP-004 | Partial | Archive, blocked edit, restore and deletion exercised. All writer paths and timed retention remain open. |
| S3 | US-INV-001 | Pass | Verified invite and mail flow with token digest in collaboration storage. Hosted email remains out of scope. |
| S3 | US-INV-003 | Pass | Concurrent acceptance produced one success and one expired response. Retry and decline exercised. Native link routing open. |
| S3 | US-INV-004 | Pass | Listing, revocation and expired token checks. Continue tracking earlier intermittent timing. |
| S3 | US-INV-005 | Pass | Verified-email binding and mismatch rejection covered in invitation integration. |
| S3 | US-MEM-003 | Partial | Removal denied access and evicted the room. Acceptance wording says socket closure while the implementation preserves other rooms. Resolve scope and verify devices. |
| S3 | US-MEM-004 | Pass | Transfer and transfer back exercised under unique and deferred owner constraints. Broader concurrent transfer stress open. |
| S3 | US-MEM-006 | Partial | Former payer totals retained. Web and mobile use the last eight membership ID characters for absent names. Check multiple former members visually and review suffix collisions. |
| S3 | US-RT-001 | Pass | Two browser contexts and 20 local hint timings. Single-process relay only. |
| S3 | US-RT-003 | Pass | Denied joins, token expiry and removal within one second checked. Includes stale role replay after rejoin. Sustained backlog timing open. |
| S4 | US-ITN-001 | Pass | Seven days plus Ideas and ordered numbered stops in planner. |
| S4 | US-ITN-002 | Partial | CRUD and invalid time checks in API and planner. Full native field parity unverified. |
| S4 | US-ITN-003 | Pass | Web drag and keyboard controls, concurrent moves, Android offline drag, tap alternative, force-stop and replay passed. Host coverage includes dates and Ideas. Physical devices and iOS gestures open. |
| S4 | US-ITN-004 | Pass | Both overlapping stops warned. Unit cases include nesting, midnight and touching times. |
| S4 | US-ITN-006 | Pass | Delete, undo and restore paths exercised. Device expiry boundary remains open. |
| S4 | US-MAP-001 | Partial | Six web pins and fit control checked. Reference-device 300-marker rendering unknown. |
| S4 | US-MAP-002 | Partial | Local search, attribution and selection exercised. Timer is 300 ms in source. Exact request count under rapid input unverified. |
| S4 | US-MAP-005 | Partial | Web marker and card focus and selection exercised. Native sheet behavior and screen reader navigation open. |
| S4 | US-PLC-001 | Pass | Search save, map save, list, pin layer and add to Ideas exercised. Native gestures need final sign-off. |
| S5 | US-OFF-001 | Partial | Android reopened a cached trip offline. Every screen, standalone startup and real device budgets remain open. |
| S5 | US-OFF-002 | Pass | SQLite rollback, kill boundaries and emulator force-stop retained queued changes. Native kill during acknowledgement open. |
| S5 | US-OFF-007 | Pass | Android displayed offline, three pending, per-item marker and synced. Spoken announcements unverified. |
| S6 | US-OFF-003 | Pass | Three Android operations drained on reconnect within the local ten-second target. Repeat with real radios and larger queues. |
| S6 | US-OFF-004 | Pass | Duplicate root, lost replies and duplicate payment checked. Long retention soak open. |
| S6 | US-OFF-005 | Partial | Disjoint rebase, competing notes and financial conflict verified on host. Simulator covers a subset of fields. |
| S6 | US-OFF-006 | Partial | Deleted stop rejects stale edit and financial deletion conflicts. Full retention horizon and native restore failure paths open. |
| S6 | US-OFF-008 | Partial | Host migration, corrupt-copy refusal and import rollback passed. Verify real native storage faults, backup failure and cleanup. |
| S6 | US-OFF-009 | Partial | Revoked, deleted and purged trips covered in API and host table cleanup. Inspect device storage after revocation. |
| S7 | US-EXP-001 | Pass | Ledger transaction, expense list, split and balance checks plus offline parent binding. |
| S7 | US-EXP-002 | Pass | Golden vectors and generated allocations cover rounding and exact totals. Full Hermes parity open. |
| S7 | US-EXP-004 | Pass | Edit, restore, conflict and rebase covered in API and host tests. Restore at capacity under contention remains open. |
| S7 | US-EXP-005 | Pass | Zero-sum properties, API comparisons, former payer and 5,000-entry paging. Device rendering budget unknown. |
| S8 | US-SET-001 | Pass | Golden plans and generated clearing, determinism and transfer bound. No exhaustive optimality proof. |
| S8 | US-SET-002 | Pass | Pending has no credit, recipient recording and duplicate replay exercised. Real funds never move. |
| S8 | US-SET-003 | Partial | Viewer payee rejection on web and confirmation through sync passed. Actor checks, competing decisions and live notices covered. Offline delivery unverified. |

## Release gates

1. Verify the session and ordering flows on reference hardware, review former-member labels and resolve whether MEM-003 requires full connection shutdown. Viewer receipt decisions are restricted to the active payee.
2. Complete AC-G1–G3 across REST, sync and sockets. Exercise archived and cross-trip access, late role changes and duplicate requests with no unauthorized state change. Confirm validation paths, proxy identity, rate limits, authentication timing and redaction at real service boundaries.
3. For AC-G4–G5, walk empty, loading, error, pending, conflict, offline and revoked states with keyboard, 200% text, VoiceOver and TalkBack on reference devices. Complete native deep links, map alternatives and large ledger inspection. Obtain S8.5 review.
4. Repeat on physical Android and iOS without Metro. Verify secure credential failures, account switching, logout, migration, interruption at acknowledgement, corrupt database recovery, backup failure and removal including local storage. Run long convergence and reconnect tests, real engine money vectors, restore races, mixed load and reference hardware performance.
5. Close AC-G6–G7 and operational evidence. Verify request correlation and PII-safe spans, module and overall coverage thresholds, CI failure behavior, scheduled encrypted restore and later authorized deployment checks. Keep the proposed schema separate from numbered migrations. Hosted work requires separate authorization.

## Architecture and evidence boundaries

The tested API is a Nest modular monolith using PostgreSQL migrations 001–007. Shared permissions, money rules and the SQLite replica are exercised by API and host tests. Trip, planner and financial replay reuse mutation handlers. Collaboration also has direct transactional handlers, so the ADR-010 single-write goal needs separate review for those paths. Room hints are transient and the relay is single-process. The server checks active membership and sessions on delivery. A live notice cannot establish durable notification delivery.

The restore sample checked one owner and deferred expense invariants. The ledger regression independently checked removed payers, concurrent capacity at 4,999 entries, paging 5,000, split totals, confirmation and duplicate handling. The local sample supports correctness under those conditions only. It does not establish sustained performance or a production recovery objective.
