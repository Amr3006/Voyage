const { test } = require("node:test");
const assert = require("node:assert/strict");
const fc = require("fast-check");
const {
  allocate,
  split,
  balances,
  toBase,
  decimal,
  parseAmount,
} = require("@voyage/money");
const vectors = require("../../../docs/04-engineering/reference-vectors/golden_vectors.json");
test("TC-EXP-001.1,002.1 allocation, FX rounding and exponent vectors", () => {
  for (const { amount, weights, ids, expected } of vectors.allocate)
    assert.deepEqual(
      allocate(amount, weights, ids),
      ids.map((id) => expected[id]),
    );
  for (const x of vectors.fx)
    assert.equal(
      toBase(x.amountMinor, x.rateScaled1e8, x.currency, x.baseCurrency),
      x.expectedBaseMinor,
    );
  for (const currency of ["JPY", "KWD", "USD"])
    assert.equal(
      parseAmount(decimal(Number.MAX_SAFE_INTEGER, currency), currency),
      Number.MAX_SAFE_INTEGER,
    );
  assert.throws(() => parseAmount("1.1", "JPY"));
  for (const method of ["percent", "exact", "shares"])
    assert.throws(() => split(100, method, [{ memberId: "a", percentBps: 1 }]));
  assert.throws(() =>
    split(2, "equal", [{ memberId: "a" }, { memberId: "a" }]),
  );
});
test("TC-EXP-002.2,005.1,005.2 deterministic allocation, bounds and zero sum", () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 1, max: Number.MAX_SAFE_INTEGER }),
      fc.array(fc.integer({ min: 1, max: 100000 }), {
        minLength: 1,
        maxLength: 30,
      }),
      (amount, weights) => {
        const ids = weights.map((_, i) => String(i));
        const splits = split(
          amount,
          "shares",
          ids.map((memberId, i) => ({ memberId, shares: weights[i] })),
        );
        const shares = splits.map((s) => s.shareMinor);
        assert.deepEqual(
          shares,
          allocate(
            amount,
            [...weights].reverse(),
            [...ids].reverse(),
          ).reverse(),
        );
        const sum = BigInt(weights.reduce((a, b) => a + b));
        assert.equal(
          shares.reduce((a, b) => a + b),
          amount,
        );
        shares.forEach((v, i) => {
          const diff = BigInt(v) * sum - BigInt(amount) * BigInt(weights[i]);
          assert.ok(diff < sum && diff > -sum);
        });
        const rows = balances("USD", ids, [
          {
            paidByMemberId: ids[0],
            baseAmount: { amountMinor: amount, currency: "USD" },
            splits,
          },
        ]);
        assert.equal(
          rows.reduce((s, r) => s + BigInt(r.net.amountMinor), 0n),
          0n,
        );
      },
    ),
    { seed: 7002, numRuns: 20000 },
  );
});
