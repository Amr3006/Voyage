# Sprint 14 · Portfolio hardening and finalization

**Reviewed locally · 2026-12-30.** See [results](../07-quality-assurance/QA_Audit_Log.md) and the [portfolio](../portfolio/README.md). Live Gemini remains optional. This is the original execution plan.

The goal is a reviewer who can understand Voyage in two minutes, run a synthetic trip locally and verify the technical claims. The budget is **$0** using existing hardware. The default deliverable is a local application and a shareable portfolio package. Hosting is unnecessary.

## Scope and working rules

- Review the 48 MVP and 16 flagship stories in their original sprints. Preserve acceptance criteria and production gates. Keep all 48 R4+ stories unscheduled.
- Start from the S13 evidence at 721ceeb. Recheck Git status, preserve unrelated changes and leave tools/delete_after_developement.py untouched. Limit work in progress to two tasks. Commit each verified milestone locally.
- Use synthetic accounts and isolated loopback services. Confirm the disposable database target before any migration. Start with numbered SQL 001–013 and SQLite v6. Exclude the role script, persistent development data, Neon, push and deployment. Only the optional D test may use a provider credential and transmit sanitized synthetic inputs to Gemini.
- Preserve Alpine White, offline-first operation and exact integer money. Keep AI off by default and deterministic providers available without downloads. Disabled features must explain how to continue manually.

## Execution order and acceptance

| Task | Work | Evidence required to close |
|---|---|---|
| A1 · Baseline | Rehearse a clean frozen install with trusted local caches. Build, migrate, seed, reset and stop using a documented local command. | Repeat from a clean checkout twice. Verify no dependency on ignored scripts or owner data. Record tool versions and any unavailable caches. |
| A2 · Audit | Review all rows in the [evidence register](../07-quality-assurance/Portfolio_Review.md), including the 16 partial MVP stories. Reproduce each claimed journey against its linked criteria and inspect failures, offline states and misleading placeholders. | Every row has a disposition. Link defects to a reproducible case, severity and parent story in the [backlog](Product_Backlog.md). |
| B1 · Access and privacy | Exercise owner, editor, viewer, removed and unrelated accounts across REST, sync, sockets and AI. Check archived and deleted trips, session revocation, consent withdrawal, deletion, retention and log redaction. | Denied actions leave protected records unchanged. Verify cache purge and private history isolation. Test retries after role changes. |
| B2 · Recovery and money | Interrupt offline trip, stop and expense writes before and after acknowledgement. Reconnect two clients, resolve competing edits and repeat settlement decisions. Restore a disposable backup. | No lost or duplicate accepted changes. Compare versions and cursors. Check JPY, USD and KWD vectors, split sums, confirmed-only settlements and zero net balances before and after restore. |
| B3 · AI safety | Repeat the [fixture evaluation](../../evals/results/s13.md), including outage, malformed input, quota, stale place, concurrent decision and prompt-injection cases. | No external inference or unapproved writes. Record counts and deltas. Retain clear simulation labels. |
| C1 · Usability | Run the browser journeys in Chromium, Firefox and WebKit. Check 320 and 375 px, keyboard focus, axe, 200% text, reduced motion and map alternatives. Exercise Android offline restart on an isolated emulator if available. | Capture results by engine and device, include retries, and record unavailable checks separately. Never substitute a build result for device evidence. |
| C2 · Performance | Measure a 500-item plan, 300 pins and a large ledger on synthetic data. Repeat invitation revocation, reconnect and delayed mail shutdown. | Record machine, fixture size, repetitions, timing distribution and errors against the [performance plan](../07-quality-assurance/Performance_Testing.md). Explain any target misses. |
| E1 · Demonstration | Prepare the walkthrough below, seed/reset instructions, annotated screenshots, a captioned 60–90 second recording and a text alternative. | A reviewer can follow the same trip from the README, repeat it after reset and see which steps require a device. Review captures for secrets, personal data and asset rights. |
| E2 · Case study | Prepare a concise case study, architecture and sync diagrams, schema overview, feature/limitation matrix, CV bullets and interview notes. | Link each metric to dated evidence. Distinguish measured results, simulations and future work. Keep all assets local. |
| G1 · Final review | Repeat the full regression suite after fixes. Reconcile the register, README, planning, backlog, QA log and handoff. | Publish a local verdict with commit IDs, results, unresolved risks and supported demo paths. No production sign-off implied. |

## Suggested walkthrough

Use a fictional Ligurian coast trip with an owner, an editor and a viewer. Start with AI off.

1. Open the itinerary, locate a saved place and show a collaborator's update.
2. On a disposable mobile client, add a stop offline, restart and reconnect. Show one synchronized stop. If unavailable, use clearly labelled host test evidence and omit any device claim.
3. Split a JPY expense on a USD trip using a confirmed fixture rate. Show the remainder allocation and how payee confirmation affects balances.
4. Opt in to the simulation. Generate a draft with a required saved place. Change one target, approve a subset and show the stale skip and the accepted stop. Disable AI and continue manually.

## Optional work outside the completion gate

**D · Gemini free-tier testing.** Use Gemini as the preferred live test adapter behind the existing provider interface. Follow the [key setup procedure](../08-delivery/Setup_Guide.md) only when the adapter needs a live test. Keep billing disabled. Verify consent and redaction, quota and outage handling, grounding and approval on synthetic examples. Record live and simulated results separately. Keep the deterministic fallback available. Local model experiments are deferred.

**F · Interactive showcase.** Prepare an optional local preview using resettable synthetic data, isolated from real accounts and credentials, only if separately selected. A future public version needs a privacy review, explicit publication approval and verified zero-cost terms with no automatic charges. If those conditions cannot be met, retain the local showcase.

## Portfolio completion decision

Tasks A, B, C, E and G form the core scope. An unavailable environment may be recorded as unverified only if the affected capability is excluded from demonstration claims and the remaining demonstration works end to end. A broken clean setup, unauthorized access, sensitive-data exposure, lost edits, incorrect balances, unapproved AI writes or an inaccessible critical demo action blocks completion. Every fix needs a regression test and rerun. Record lesser issues with impact and follow-up.

Production approval still requires the original global and story criteria. Preserve signed distribution, hosted CI, real provider integration, independent human AI ratings, operational monitoring, backup expiry and public release reviews as deferred gates. Do not advertise them as passed.

## Owner involvement

No account, payment, API key or device is needed to begin. For optional Gemini testing, wait for Codex to prepare `apps/api/.env`, then fill in `GEMINI_API_KEY` locally. Optional iPhone verification requires the owner to unlock and trust the device and perform the guided checks. Use synthetic data only. Public links, model downloads, publication and use of personal branding can wait until explicitly requested. Never put credentials into the handoff.
