# ADR-006: Money representation and rounding

- **Status:** Proposed (accepted on approval of the Phase 1 blueprint)
- **Date:** 2026-12-19
- **Deciders:** Amr (project owner)
- **Supersedes / related:** see Technology_Stack.md, System_Architecture.md

## Context

Floating-point money produces drift; currencies differ in minor units (JPY 0, USD 2, KWD 3); group splits create remainders that must be allocated deterministically on server and offline clients.

## Decision

Money is an **integer of minor units** plus an ISO 4217 code (`bigint` in PostgreSQL; JS `number` within the safe-integer range on clients, with `BigInt` used inside `@voyage/money` for intermediate products). FX rates are decimal strings stored as `numeric(18,8)` and converted using integer maths with **round-half-even**. Splits use the **largest-remainder method** with ascending member-id tie-break; base-currency shares are allocated from the base amount proportionally to original shares. Balances are **derived on read**, never stored. The same package runs on server and clients, with golden vectors generated in Phase 1 (verified by a property-test script: 20,000 allocation, 20,000 settlement and 2,000 pipeline cases passed).

## Alternatives considered

- *Decimal strings/`decimal.js` in domain:* flexible but slower and unnecessary; rates are the only decimals.
- *Store computed balances:* risks drift; derived data is cheap at our scale.
- *Round-half-up:* biases totals; half-even is the standard for financial rounding.

## Consequences and trade-offs

(+) Exactness, determinism, portability. (−) Need explicit currency table and exponent handling in UI formatting. Edge: amounts above 2^53−1 minor units are rejected.

## Verification

Traceable through the requirements listed in the RTM; tests are defined in Test_Cases.md. Nothing in this ADR has been implemented yet.
