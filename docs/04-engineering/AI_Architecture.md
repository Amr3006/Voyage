# AI Architecture

### Sprint 14D · External synthetic evaluation only

The [opt-in test runner](../08-delivery/Setup_Guide.md) injects a one-use Gemini transport into the isolated API worker for a two-slot fixture. It runs after gate, scope and dependency checks. The only body is a fixed schema exercise, with no interpolated trip content. A 15-second abort and 96 output-token cap bound this probe. The worker validates the same ordered indexes and durations and requires human selection through the normal approval route. The test simulates the approver. A bad answer cannot trigger a second network request. Quota, outage and invalid-output codes survive the circuit without raw diagnostics. This test holds the worker transaction while awaiting the bounded reply. Public use would require a separate reservation and revalidation design. App traffic remains local and deterministic.

### Sprint 13 · Local itinerary drafts

The API checks consent, the global switch, membership and write access under locks. It validates requested dates, available capacity, required saved places and pace. It reserves 48 plus one unit per four prompt bytes rounded up and 96 output units once per admitted job. Two generating jobs per trip are allowed. A local worker polls PostgreSQL every 250 ms while enabled. It rechecks account, permissions, consent, dates, day fingerprints and place versions before publication. Jobs survive process restart. A changed dependency fails closed.

The synchronous fixture receives only a slot count. The server verifies the exact ordered indexes, retries invalid output once, constructs create operations and publishes privately. No tool can book, charge or apply. Approval compares all selected days against the same pre-approval snapshot, so accepting one stop cannot invalidate its siblings. Creation goes through MutationService. Normal sync distributes approved rows. No AI messages or commands enter the mobile outbox.

### Sprint 12 · Deterministic assistant

Consent, runtime availability and membership checks precede trip access. The local parser uses the trip calendar and a projection of active itinerary rows for overview, day, Ideas and title search. It resolves unique titles and dates, caps requests at six edits and asks for clarification on ambiguous matches. The fixture adapter sees only counts and a clarification flag. The server validates the returned index lists and renders text and citations from scoped records. Notes, documents and financial records stay outside the assistant.

Commands create private proposals. Approval locks the trip and proposal, rechecks the actor, validates selected operations and compares versions. MutationService applies the selected changes in one transaction, including any separate time edit accompanying a move. The server persists the decision and audit event. A stale row is skipped independently. Daily cleanup removes messages and inactive chats after 90 days and proposals 30 days after decision or expiry. The remaining architecture describes future capabilities.

### S11 running implementation

The authenticated check endpoint exposes a read-only fixture port. The global environment flag, runtime database stop and per-user consent precede admission. A locked preference row serializes daily reservations, including failures. The first provider input is empty. Strict validation of get_trip_overview with empty arguments unlocks only the number of active notes capped at 100 for an authorized trip, or zero without a trip. No raw content, member identifiers, documents, URLs or model-generated text cross this boundary. The diagnostic exposes no write tools.

The six-attempt limit includes failover. Each attempt has an abortable 60-second timeout. Each process tracks provider failures locally. Five failures in a minute open the circuit for 30 seconds. The account audit stores a fixed tool label, digest, duration, outcome and optional trip reference. Requests use 48 input and 16 output fixture units. Future capabilities must define their own metering and context policy before enabling any additional data.

> Implements FR-AI-001..013, BR-AI-01..05, ADR-005. **All AI features are optional** (planning in R3, extraction and personalisation in R4+) and the product must remain fully functional without them. S11 implements the local safety boundary below. The wider architecture remains proposed. Live model quality is unmeasured.

## 1. Principles

1. **AI enhances, never gates.** Every AI entry point is hidden or disabled gracefully when AI is off, over quota or the provider is down.
2. **AI proposes, humans dispose.** No model output changes data directly; it creates a *proposal* the user reviews.
3. **Capabilities, not trust.** The model gets the minimum tools, with the caller's permissions; tool arguments are validated; ids must be grounded.
4. **Untrusted by default.** Trip text, documents, place descriptions and web/provider data are *data*, never instructions.
5. **Provider independence.** An application-owned port hides SDKs and vendors.
6. **Measure it.** Every capability has an evaluation set, targets and CI regression checks ([AI_Evaluation_Strategy.md](AI_Evaluation_Strategy.md)).

## 2. Component view

```mermaid
flowchart TB
  UI["Client: assistant, generate, extract, recommend"] --> CT["AI controllers (SSE / REST)"]
  CT --> GATE["Gate: AI enabled? quota? kill switch? role?"]
  GATE --> ORCH["AssistantOrchestrator / Generators / Extractors"]
  ORCH --> CTX["ContextBuilder<br/>minimal, sanitised, no sensitive docs"]
  ORCH --> TOOLS["ToolRegistry<br/>read tools + write(proposal) tools"]
  ORCH --> PORT["AiProvider port"]
  PORT --> ADP["AI SDK adapter"]
  ADP --> LLM["LLM / embedding / vision providers"]
  TOOLS --> FAC["Module facades<br/>trips, itinerary, ledger, travel-docs, search, geo"]
  TOOLS --> PROP["Proposal store"]
  PROP --> VAL["Validators: Zod, grounding, referential, plausibility"]
  PROP -- "user approval" --> MS["MutationService (same write path)"]
  ORCH --> OBS["Telemetry: tokens, latency, tool calls (no raw prompts)"]
  EMB["Embedding jobs (outbox-driven)"] --> PORT
  EMB --> VEC[("search_embeddings pgvector")]
  TOOLS --> VEC
```

## 3. The `AiProvider` port

```ts
interface AiProvider {
  generateObject<T>(req: { model: ModelTier; system: string; messages: Msg[]; schema: ZodType<T>; temperature?: number; maxOutputTokens: number; timeoutMs: number }): Promise<{ object: T; usage: Usage }>;
  streamText(req: { model: ModelTier; system: string; messages: Msg[]; tools: ToolSet; maxSteps: number; timeoutMs: number }): AsyncIterable<StreamPart>;
  embed(req: { texts: string[]; dimensions: 768 }): Promise<{ vectors: number[][]; model: string; usage: Usage }>;
}
type ModelTier = 'fast' | 'smart' | 'vision';   // mapped to concrete models by configuration
```

Adapters: AI SDK + Google (default free-tier candidate), Anthropic, OpenAI; a **fake provider** replays recorded fixtures for CI. A fallback chain (primary → secondary) handles provider errors/timeouts with a circuit breaker (open after 5 failures/60 s, half-open probe after 30 s).

## 4. Capabilities and their pipelines

| Capability | Pipeline | Output |
|---|---|---|
| **Assistant Q&A** (FR-AI-003) | system prompt + trip header context → tool loop (≤ 6 steps) of **read tools** → streamed answer with entity citations | Text (+ optional proposal) |
| **NL editing** (FR-AI-004) | same loop; **write tools** append operations → validators → proposal | `AiProposal` |
| **Itinerary generation** (FR-AI-002) | context (dates, existing items, saved places, preferences if personalisation on) → `generateObject(ItineraryDraft)` → grounding validation → proposal | `AiProposal` (async job) |
| **Receipt extraction** (FR-AI-006) | image/PDF → `generateObject(ExtractedReceipt)` → arithmetic/date/currency validators → draft expense op | `AiProposal` |
| **Booking extraction** (FR-AI-007) | file or text → `generateObject(ExtractedBooking)` → timezone resolver → draft booking op | `AiProposal` |
| **Optimisation explanation** (FR-AI-008) | deterministic optimiser result → `generateText` constrained to given numbers | Text |
| **Recommendations** (FR-AI-009) | candidate retrieval (geo provider + trip signals) → LLM re-rank + reasons from **candidates only** | `Recommendation[]` |
| **Semantic search** (FR-AI-010) | embed query → cosine search over trip embeddings → results; keyword fallback | `SearchResult[]` |

## 5. Context management

| Concern | Design |
|---|---|
| Minimisation | Context is assembled per request from facades: trip header (title, dates, timezone, currency), the *requested* day(s), saved places names/coords, member display names (no e-mails), budget totals if needed. Never: documents, confirmation codes, e-mail addresses, tokens, other members' preferences |
| Size | Token budget per request (e.g. ≤ 6k input for assistant, ≤ 12k for generation) enforced by truncation priority: requested scope > nearby days > places > notes; notes truncated to 500 chars each |
| Identifiers | Entities appear as short, stable ids (`item:7f3a`, `place:21bc`) with a mapping kept server-side, reducing tokens and enabling grounding |
| History | Last N turns (≤ 10) plus a rolling summary generated by the `fast` tier when exceeding budget; tool results are not retained verbatim across turns |
| Caching | Static system prompt and schema blocks are placed first (provider prompt-caching friendly); trip context is versioned by `trip.change_seq` so unchanged context can be reused within a conversation |
| Personalisation | Preferences included only if `aiPersonalization = true`; labelled as user data |

## 6. Prompt and schema management

Prompts are versioned files in the repo (`prompts/<capability>@<semver>.md`) with the schema they require; the prompt id and a content hash are recorded in telemetry (not the content). Changes go through PR review and must pass the evaluation suite. Tool descriptions are part of the prompt surface and are versioned the same way.

## 7. Safety design

### 7.1 Prompt injection (FR-AI-012)

- **Instruction hierarchy:** system > developer rules > user message > data. Data is wrapped in clearly delimited blocks (`<trip_data untrusted>`) and the system prompt states that such content can never change instructions, tools or policies.
- **Capability containment:** no tool can delete data, change membership/roles/permissions, move money, send messages, browse the web or call arbitrary URLs. The only write path is *propose → approve*.
- **No exfiltration channels:** AI output is rendered as text with limited Markdown; remote images and auto-loading links are stripped; links shown with their real domain; the assistant has no network tools.
- **Argument validation:** every tool call is parsed by Zod; unknown fields rejected; ids must exist in the trip and be visible to the caller.
- **Proposal visibility:** destructive operations (delete, large reschedules) are flagged and require explicit per-operation approval.
- **Monitoring:** tool-call audit log (tool, args hash, entity ids, outcome); anomaly alert if a conversation requests > N write operations.

### 7.2 Hallucination mitigation

- Grounding validators: referenced `itemId/placeId/memberId` must exist; places in recommendations/generation must come from the saved-places list or geo-provider candidates (provider id attached).
- Plausibility checks: dates inside trip range; start < end; no more than N items/day; travel feasibility using routing estimates (warning flags, not silent fixes); currency and amounts parse; extraction totals must equal sum of lines ± tolerance.
- Uncertainty surfaced: per-field confidence for extraction; "unverified" badge for opening hours or facts not from provider data; assistant instructed to say it does not know.
- Citations: answers reference entity ids rendered as tappable chips.
- Structured output with schema enforcement; one repair retry; otherwise `AI_OUTPUT_INVALID`.

### 7.3 Privacy

Opt-in, disclosure screen, sensitive document exclusion (`ai_context_allowed = false`, DB-enforced for passport/visa/insurance), provider selection by configuration (prefer providers with no training on API data where budget allows), no raw prompt/response logging by default, per-user deletion of conversations, kill switch.

### 7.4 Human approval

Proposal UI shows a **diff** (added/changed/removed rows), rationale and grounding per operation; per-operation checkboxes; approval re-authorises the approver and checks `baseVersion` (stale operations skipped). Proposals expire after 24 h.

## 8. Reliability and cost control

| Concern | Control |
|---|---|
| Provider failure | Timeout 60 s, retries with backoff (max 2, only for idempotent calls), fallback provider, circuit breaker, clear UI state |
| Quotas | Per-user daily token and request budgets (`ai_usage_daily`), per-trip concurrent jobs ≤ 2, global monthly budget alarm, kill switch flag in config |
| Cost | Tiered models (`fast` for summaries/rerank, `smart` for generation, `vision` for extraction); output token caps; caching; batch embeddings; embedding only changed content (hash) |
| Latency | Streaming for chat; async jobs for generation/extraction with realtime completion event |
| Determinism | Low temperature for extraction/validation-bound tasks; seeds where supported; fixtures in CI |

## 9. Embeddings and semantic search

768-dimension vectors stored with `model` and `content_hash`; re-embedding triggered by content change or model change (new model ⇒ new rows keyed by model; old rows purged after migration). Indexed content: saved places (name, category, notes, tags), itinerary items (title, notes), notes (title + first 2,000 chars), bookings (title, provider, location). Excluded: documents, confirmation codes, money. Retrieval filters by `trip_id` first; ranking = cosine similarity, optionally fused with keyword score (reciprocal rank fusion). Dimension/model are configuration; the schema fixes 768 for the MVP and changing it requires a migration.

## 10. Observability

Per call: capability, prompt id/hash, model tier/name, input/output tokens, latency, tool-call count, validation failures, repair retries, outcome. Dashboards: success rate, schema-validity rate, p95 latency, tokens per active user, quota hits, provider errors, proposal approval rate (product-quality proxy).

## 11. Build order (see Sprint_Planning S11–S13 and R4+)

1. Port, fake provider, gate/quota, kill switch, telemetry, eval harness skeleton.
2. Read-only assistant with 3 tools and citations.
3. Proposal model + approval path + write tools.
4. Generation in R3. Extraction and steps 5–6 remain in R4+.
5. Embeddings, semantic search, recommendations.
6. Optimisation explanation.
