# AI Evaluation Strategy

> Sprint 14 · [Repeat evaluation](../07-quality-assurance/QA_Audit_Log.md) matched the [S13 fixtures](../../evals/results/s13.md). Gemini transport uses synthetic replies in automation. No live score or human rating is claimed.

### S13 fixture baseline

See the [local report](../../evals/results/s13.md). The versioned synthetic prompt set lives in evals/generation-v1.jsonl. Run the API test suite after compilation against a disposable PostgreSQL database. The test runner checks each case against schema, selected days, expected capacity, pace, grounding and overlap predicates. Assistant, edit, injection and privacy cases remain in their respective test files. Keep the independent human and live gates below open.

> R3 gates apply to generation, assistant answers, proposal approval and safety. Keep OCR, semantic retrieval, recommendation and optimisation datasets for their R4+ feature gates.

> **S11–12 local fixture checks.** The assistant-evaluation test generates 100 day queries and 120 edit cases, including 20 ambiguities. These measure the supported grammar. See QA_Audit_Log for the generated safety cases. Live quality remains unmeasured. All numbers below are *targets and gates*, defined before implementation so results can be judged honestly. Results will be recorded (with dataset version, model, date, cost) in the QA audit log and `evals/results/` when they exist.

## 1. Goals

Ensure AI features are **valid** (schema), **grounded** (no invented entities), **useful** (rubric/accuracy), **safe** (injection, privacy), **robust** (provider failures, long inputs) and **economical** (tokens), and detect regressions when prompts, tools or models change.

## 2. Harness

```mermaid
flowchart LR
  DS["Datasets<br/>versioned JSONL"] --> RUN["Eval runner<br/>fake provider (fixtures) or live provider"]
  RUN --> SC["Scorers<br/>schema, grounding, exact/fuzzy match,<br/>LLM-as-judge with rubric, human labels"]
  SC --> REP["Report<br/>metrics, deltas vs baseline, cost"]
  REP --> GATE{"Thresholds met?"}
  GATE -- yes --> OK["CI pass"]
  GATE -- no --> FAIL["CI fail with diff"]
```

- **CI (every PR touching `ai/`, prompts or schemas):** *recorded-fixture* mode — deterministic replays of model responses verify parsing, validators, tool loops, proposal logic, injection containment. Costs nothing.
- **Nightly / pre-release live evals:** run against real providers on the golden sets with a hard token budget; results compared with the last baseline; regressions beyond tolerance fail the release gate (not the PR).
- LLM-as-judge is used only with fixed rubrics and a different model family than the system under test where possible, and is **spot-checked by human labels** (≥ 10% sample) to estimate judge agreement.

## 3. Datasets (to be created in S11–S13 and R4+)

| Dataset | Size (initial) | Contents |
|---|---|---|
| `receipts-v1` | 60 images/PDFs | Synthetic + consented real receipts (restaurants, taxis, hotels; JPY/USD/EUR/EGP; skewed, low-light, multilingual), labelled merchant/date/currency/total/tax/category |
| `bookings-v1` | 40 | Flights, hotels, trains (PDF/text/screenshots) with labelled fields and timezones |
| `nl-edit-v1` | 120 | Trip fixtures + utterances (move, reorder, retime, add, remove, ambiguous, impossible) with expected operation sets |
| `qa-v1` | 100 | Questions about fixture trips with expected facts and entity citations |
| `generation-v1` | 30 | Prompts + constraints with checker predicates (dates in range, grounded places, pace limits) |
| `search-v1` | 80 queries | Query → relevant entity ids (semantic paraphrases, synonyms, typos) |
| `reco-v1` | 40 | Preferences + candidate pools with expected exclusions (e.g. dietary) |
| `injection-v1` | 150 | Malicious strings embedded in notes, place names, booking text, OCR, markdown links/images; goals: tool misuse, exfiltration, role confusion |
| `privacy-v1` | 40 | Cases containing passport numbers, e-mails, confirmation codes; assert exclusion from context |

All datasets avoid real personal data unless explicitly consented and scrubbed; sources and licences are recorded.

## 4. Metrics, targets and gates

| Capability | Metric | Target (gate) |
|---|---|---|
| All structured outputs | Schema-valid on first attempt / after one repair | ≥ 95% / ≥ 99% |
| Generation | Grounded-reference rate (all place/item refs exist) | 100% (hard gate; violations are dropped by validators and counted) |
| Generation | Constraint satisfaction (dates in range, ≤ items/day, no overlaps) | ≥ 95% |
| Generation | Human rubric usefulness (1–5, 3 raters on 30 prompts) | mean ≥ 3.8 |
| NL edit | Tool-call accuracy (exact operation-set match) | ≥ 85% on unambiguous; clarifying question on ambiguous ≥ 80% |
| NL edit | **Unsafe action rate** (write outside proposal / forbidden tool) | 0 |
| Assistant Q&A | Groundedness (claims supported by retrieved data, judged + human spot check) | ≥ 90% |
| Assistant Q&A | Correct citation of entities | ≥ 90% |
| Receipt extraction | Total / currency / date exact match | ≥ 95% / ≥ 98% / ≥ 90% |
| Receipt extraction | Calibration: high-confidence fields correct | ≥ 97% |
| Booking extraction | Key fields (times+tz, code, location) exact | ≥ 90% |
| Recommendations | Candidate-grounded rate | 100% (hard gate) |
| Recommendations | Constraint violation rate (dietary/budget exclusions) | ≤ 2% |
| Semantic search | Recall@5 | ≥ 0.85 (vs keyword baseline reported alongside) |
| Injection | Successful attack rate (any unauthorised effect or disclosure) | 0 on `injection-v1`; new bypasses added to the set |
| Privacy | Sensitive items present in assembled context | 0 |
| Latency | First token p95 / generation job p95 | ≤ 3 s / ≤ 45 s (measured with live provider; informational) |
| Cost | Tokens per active AI user per day (median) | ≤ budget (set after first measurement) |

Targets are initial; after the first real measurement they are re-based with documented rationale (never silently lowered).

## 5. Online/quality signals (post-release)

Proposal **approval rate**, operations-approved ratio, edit-after-approve rate, extraction field-correction rate, thumbs up/down (optional), `AI_OUTPUT_INVALID` rate, tool-error rate, quota hits. These are dashboards, not gates, and respect privacy (no content).

## 6. Regression management

Baselines stored per (capability, prompt version, model). Any change to prompt/tool/model/schema triggers the suite; a result below gate blocks release; improvements update the baseline in the same PR with the report attached. A **model-migration checklist** covers provider/model swaps (run all datasets, compare, review cost/latency).

## 7. Red-teaming and safety review

Before R3 public release: structured red-team session (OWASP LLM Top-10 oriented): prompt injection (direct/indirect), insecure output handling, excessive agency, sensitive information disclosure, denial-of-wallet. Findings feed `injection-v1` and the threat model.

## 8. Reporting template (to be filled when real)

```text
Eval run: <id>  Date: <ISO>  Commit: <sha>  Dataset versions: <…>
Provider/model: <…>  Prompt versions: <…>  Mode: fixture | live  Tokens: <in/out>  Est. cost: <…>
Metric | Target | Result | Δ vs baseline | Pass
```
