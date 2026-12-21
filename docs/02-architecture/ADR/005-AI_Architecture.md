# ADR-005: AI architecture: provider port, tools, proposals, approval

- **Status:** Proposed (accepted on approval of the Phase 1 blueprint)
- **Date:** 2026-12-19
- **Deciders:** Amr (project owner)
- **Supersedes / related:** see Technology_Stack.md, System_Architecture.md

## Context

AI must enhance but never be required, never bypass authorisation or domain rules, resist prompt injection, avoid hallucinated entities and keep sensitive data out of third-party models. Providers, prices and free tiers change quickly.

## Decision

The `ai` module depends on an application-owned **`AiProvider` port** (structured output, tool-calling stream, embeddings, vision) implemented by an adapter over the Vercel AI SDK; providers are configuration. The assistant runs a **bounded tool loop** (≤ 6 steps). **Read tools** execute immediately under the *caller's* permissions through module facades. **Write tools never write**: they append validated operations (with `baseVersion`) to an **AI proposal**. A human approves operations; each approved operation is executed via the **same mutation kernel** as a manual edit with the approver's identity. Output is validated by Zod and **grounding checks** (ids must exist; places must come from provider candidates). Untrusted text is delimited as data; sensitive documents are excluded. Quotas, kill switch, provider fallback and recorded-fixture evaluations complete the design.

## Alternatives considered

- *Let the model call write APIs directly:* unacceptable blast radius and injection risk.
- *Hard-wire one provider SDK in domain code:* lock-in.
- *RAG over everything including documents:* privacy risk; limited to non-sensitive trip content and provider candidates.
- *Agent frameworks with autonomous planning loops:* harder to bound and evaluate.

## Consequences and trade-offs

(+) Safe by construction (capability = proposals), testable (fixtures), swappable. (−) Extra UI for diff review; approval friction — intentional. Evaluation thresholds are targets until measured from S11.

## Verification

Traceable through the requirements listed in the RTM; tests are defined in Test_Cases.md. Nothing in this ADR has been implemented yet.
