# Expense Splitting and Settlement Algorithm

> Sprint 10 · Confirm rates in base units per original currency unit with up to eight decimal places. Convert with half-even rounding and allocate base minor units proportionally using largest remainders. Reject restores into a changed base currency.

> **Normative** for `@voyage/money` (BR-EXP-01..07, BR-SET-01..04, ADR-006). The algorithms below were **executed and property-checked in Phase 1** by [reference-vectors/verify_money_algorithms.py](reference-vectors/verify_money_algorithms.py) (a design-verification script, not product code): 20,000 allocation cases, 20,000 settlement cases and 2,000 end-to-end expense pipelines passed; its golden vectors (`golden_vectors.json`) are the conformance suite the TypeScript implementation must reproduce bit-for-bit on server, iOS, Android and web.

## 1. Money model

- `Money = { amountMinor: integer, currency: ISO 4217 }`. Exponent from the currency table (e.g. JPY 0, USD 2, KWD 3).
- Server type `bigint`; clients use JS numbers within `Number.MAX_SAFE_INTEGER`, using `BigInt` for intermediate products (`amount × weight`, `amount × rate`). Amounts above 2^53−1 are rejected.
- Rates are decimal strings with ≤ 8 decimals, converted to an integer `rateScaled = rate × 10^8`.
- Display formatting is the UI's job (`Intl.NumberFormat`); the domain never formats.

## 2. Allocation: largest remainder

`allocate(amount, weights[], ids[]) → shares[]` distributes `amount` proportionally to non-negative integer weights.

```text
W        = Σ weights                       (W > 0)
base_i   = floor(amount × w_i / W)
rem_i    = (amount × w_i) mod W
left     = amount − Σ base_i                (0 ≤ left < n)
sort indices by (rem_i DESC, id_i ASC)
give +1 to the first `left` indices
```

Properties (verified): Σ shares = amount; each share within 1 minor unit of the exact proportion; result independent of input order (ids define order); equal weights ⇒ the lowest ids receive the extra units.

| Method | Weights | Constraint |
|---|---|---|
| Equal | 1 per participant | — |
| Shares | positive integers | — |
| Percent | basis points | Σ = 10,000 |
| Exact | n/a (given) | Σ = amount |

### Golden vectors (from the verified run)

| amount (minor) | weights | ids | shares |
|---|---|---|---|
| 10000 | 1,1,1 | a,b,c | a=3334, b=3333, c=3333 |
| 10001 | 1,1,1 | a,b,c | 3334, 3334, 3333 |
| 100 | 1,1,1 | a,b,c | 34, 33, 33 |
| 10000 | 3333,3333,3334 | a,b,c | 3333, 3333, 3334 |
| 1 | 1,1 | a,b | 1, 0 |
| 10000 | 1,2,3 | a,b,c | 1667, 3333, 5000 |
| 999 | 1,1,1,1 | a,b,c,d | 250, 250, 250, 249 |

## 3. Currency conversion (round half even)

```text
base = roundHalfEven( amount × rateScaled × 10^max(0, baseExp−exp) / ( 10^8 × 10^max(0, exp−baseExp) ) )
```

`roundHalfEven(n/d)`: `q = n div d`, `r = n mod d`; round up if `2r > d` or (`2r = d` and `q` odd).

| Amount | Rate | Result | Note |
|---|---|---|---|
| JPY 12,000 (12000) | 0.0067 → USD | **8040** minor = USD 80.40 | exponent 0→2 |
| USD 10.05 (1005) | 0.5 | 502 | 502.5 → even 502 |
| USD 10.07 (1007) | 0.5 | 504 | 503.5 → even 504 |
| USD 10.00 (1000) | 155 → JPY | 1550 | exponent 2→0 |
| KWD 10.000 (10000) | 3.25 → USD | 3250 | exponent 3→2 |

After conversion, **base shares** are allocated from `baseAmount` using the original `shareMinor` values as weights (BR-EXP-07), so Σ baseShare = baseAmount exactly. The stored `fxRate` is never recomputed or revised.

## 4. Expense pipeline

```text
createExpense(input):
  validate members (active in trip), amount > 0, currency supported
  if currency != base: require fxRate (user-confirmed) else rate = 1
  shares      = split(method, input.splits, amount)             // §2
  baseAmount  = toBase(amount, rate)                            // §3
  baseShares  = allocate(baseAmount, shares as weights, ids)    // §3
  assert Σ shares = amount ∧ Σ baseShares = baseAmount
  persist expense + splits atomically (DB deferred triggers re-check at COMMIT)
```

Clients run the same pipeline to *preview* and for optimistic display; the server recomputes and its result is authoritative (client-provided shares are ignored).

## 5. Balances

For member *m* over non-deleted expenses and **confirmed** settlements, in base currency:

```text
paid(m)    = Σ baseAmount of expenses paid by m
owed(m)    = Σ baseShare of m
settled(m) = Σ settlements where m is payer − Σ settlements where m is payee
net(m)     = paid(m) − owed(m) + settled(m)         positive ⇒ m is owed money
```

Invariant: Σ net(m) = 0 (verified in property tests and by DB test T22). Balances are derived on every read (`REPEATABLE READ` snapshot), never stored.

### Worked example (matches the API contract examples and DB test T07/T11/T22)

Members: Amr (m1), Sara (m2), Lee (m3). Expense 1: USD 100.00 paid by Amr, split equally among all three → 33.34 / 33.33 / 33.33 (tie-break gives the extra cent to the lowest id, m1). Expense 2: JPY 12,000 paid by Sara, split equally between Amr and Sara → 6,000 JPY each; at 0.0067 → base USD 80.40, base shares 40.20 each.

| Member | paid | owed | net |
|---|---|---|---|
| Amr | 100.00 | 33.34 + 40.20 = 73.54 | **+26.46** |
| Sara | 80.40 | 33.33 + 40.20 = 73.53 | **+6.87** |
| Lee | 0.00 | 33.33 | **−33.33** |

Σ net = 26.46 + 6.87 − 33.33 = 0.00. Suggested plan: Lee → Amr 26.46 and Lee → Sara 6.87 (2 transfers = n−1). After Lee records paying Amr 26.46 and Amr confirms receipt, nets are Amr 0, Sara +6.87, Lee −6.87 (verified).

## 6. Settlement suggestion

Goal: a set of transfers that brings every net to 0 with the **fewest transfers**. The exact problem is NP-hard (it reduces to partitioning into the maximum number of zero-sum groups), so:

1. **Optimal (n ≤ 12 non-zero members):** compute `sum[mask]`; `f[mask]` = maximum number of zero-sum groups partitioning `mask` (DP over submasks containing the lowest set bit, 3ⁿ ≈ 531k steps for n=12); reconstruct groups; within each zero-sum group of size *k* apply greedy, producing *k−1* transfers. Total transfers = (non-zero members) − (number of zero-sum groups).
2. **Greedy (n > 12 or fallback):** repeatedly match the largest debtor with the largest creditor, transferring `min(debt, credit)`; ≤ n−1 transfers.

Determinism: members are ordered by id; ties on amounts broken by ascending id; the DP iterates submasks in a fixed order and prefers the first maximal choice. Output is independent of input order (verified by shuffled-input property tests).

| Net balances | Greedy | Optimal |
|---|---|---|
| a=+500, b=−500 | b→a 500 | same |
| a=+100, b=−30, c=−70, d=+60, e=−60 | c→a 70; e→d 60; b→a 30 (3) | same count (3) — here the zero-sum groups are {a,b,c} and {d,e} |
| a=+300, b=+200, c=−250, d=−250 | c→a 250; d→b 200; d→a 50 (3) | 3 (no zero-sum proper subgroup) |

Suggestions are advisory and never create records (BR-SET-04).

## 7. Settlements

Recorded in the trip base currency (BR-SET-03). A confirmed settlement from *f* to *t* adds `amount` to `settled(f)` and subtracts it from `settled(t)`. Over- and under-payments are allowed (balances show the remainder). Lifecycle: see [State_Machine_Diagrams.md §2](../02-architecture/State_Machine_Diagrams.md).

## 8. Edge cases and decisions

| Case | Decision |
|---|---|
| Participant included with weight 0 | Rejected for shares/percent (use exclusion instead) |
| Single participant | Allowed (expense assigned to one person) |
| Payer not a participant | Allowed |
| Zero-amount expense | Rejected |
| Rate changes later | Ignored for stored expenses; editing an expense requires re-confirming the rate |
| Rounding "drift" across many expenses | None: every expense individually sums exactly; no cumulative rounding remains |
| Currency with exponent > 3 | Not in the supported subset |
| Member removed | Ledger rows kept; member listed as "(left)" |
| Very large groups | Greedy fallback; UI shows a note |

## 9. Test requirements (TC-XC-013 and FR-EXP-002/003/005, FR-SET-001)

1. Conformance: reproduce `golden_vectors.json` exactly on all four runtimes (CI matrix includes Hermes via the mobile test runner).
2. Properties (fast-check): sum invariants, order independence, ≤1-unit proportionality error, settlement clears all nets, `optimal ≤ greedy ≤ n−1`.
3. Mutation testing (Stryker) on the package: target ≥ 90% mutation score.
4. DB parity: SQL-derived balances equal domain balances on random ledgers (extends DB test T22).
5. Lint rule forbidding floating-point arithmetic and `Number` division in the package.
