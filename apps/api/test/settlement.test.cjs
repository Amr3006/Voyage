const { test } = require("node:test");
const assert = require("node:assert/strict");
const fc = require("fast-check");
const { suggestions } = require("@voyage/money");
const { paymentActions } = require("@voyage/permissions");
const vectors = require("../../../docs/04-engineering/reference-vectors/golden_vectors.json");
const rows = (net) =>
  Object.entries(net).map(([memberId, amountMinor]) => ({
    memberId,
    net: { amountMinor, currency: "USD" },
  }));
test("TC-SET-001.2 golden settlement plans", () => {
  for (const { net, optimal, greedy } of vectors.settle)
    for (const [limit, expected] of [
      [0, greedy],
      [12, optimal],
    ])
      assert.deepEqual(
        suggestions(rows(net), limit).transfers.map((t) => [
          t.fromMemberId,
          t.toMemberId,
          t.amount.amountMinor,
        ]),
        expected,
      );
});
test("TC-SET-001.1 determinism, optimal bound and clearing", () => {
  fc.assert(
    fc.property(
      fc.array(fc.integer({ min: -10000, max: 10000 }), {
        minLength: 1,
        maxLength: 29,
      }),
      (values) => {
        const net = Object.fromEntries(
          [...values, -values.reduce((a, b) => a + b, 0)].map((n, i) => [
            String(i),
            n,
          ]),
        );
        const input = rows(net),
          plan = suggestions(input);
        assert.deepEqual(plan, suggestions([...input].reverse()));
        assert.equal(
          plan.algorithm,
          input.filter((r) => r.net.amountMinor).length > 12
            ? "greedy"
            : "optimal",
        );
        assert.ok(
          plan.transfers.length <= suggestions(input, 0).transfers.length &&
            plan.transfers.length < input.length,
        );
        for (const t of plan.transfers) {
          assert.ok(t.amount.amountMinor > 0);
          net[t.fromMemberId] += t.amount.amountMinor;
          net[t.toMemberId] -= t.amount.amountMinor;
        }
        assert.ok(Object.values(net).every((n) => n === 0));
      },
    ),
    { numRuns: 20000, seed: 8001 },
  );
});
test("TC-SET-002.2,003.1 terminal and actor matrix", () => {
  for (const role of ["owner", "viewer", "editor"])
    for (const id of ["a", "b", "c"])
      for (const status of ["confirmed", "pending", "rejected", "cancelled"]) {
        const expected = [];
        if (status === "pending") {
          if (id === "b") expected.push("confirm", "reject");
          if ((id === "a" && role !== "viewer") || role === "owner")
            expected.push("cancel");
        }
        assert.deepEqual(
          paymentActions(role, id, {
            fromMemberId: "a",
            toMemberId: "b",
            status,
          }),
          expected,
        );
      }
});
