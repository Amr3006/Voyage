import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { balances } from "@voyage/money";
import { connect, draft } from "./db.mjs";
import { exportQueue, importQueue } from "../src/recovery.ts";
const page = { tripId: "t", newCursor: 1, changes: [] };
const state = {
  trip: { ...draft, id: "t", version: 1, myRole: "editor" },
  seq: 1,
  members: [
    { id: "a", userId: "me", version: 1, role: "editor" },
    { id: "b", userId: "other", version: 1, role: "owner" },
  ],
  entities: {
    saved_place: [],
    itinerary_item: [],
    expense: [],
    settlement: [],
  },
};
const input = {
  fromMemberId: "b",
  toMemberId: "a",
  amountMinor: 1234,
  settledOn: draft.startDate,
};
test("TC-SET-002.1 payment survives restart and account recovery without premature credit", (t) => {
  const dir = mkdtempSync(tmpdir() + "/s8-");
  t.after(() => rmSync(dir, { recursive: true }));
  const file = dir + "/store",
    first = connect(file);
  first.store.apply(page, state);
  const id = first.store.pay("t", input, "EGP");
  const ops = first.store.batch();
  assert.equal(ops[0].patch.expectedCurrency, "EGP");
  first.db.close();
  const second = connect(file);
  assert.deepEqual(second.store.batch(), ops);
  const copy = exportQueue(second.adapter, "me");
  second.db.close();
  const { db, store, adapter } = connect();
  assert.throws(() => importQueue(adapter, "other", copy));
  importQueue(adapter, "me", copy);
  assert.deepEqual(store.batch(), []);
  store.apply(page, state);
  assert.deepEqual(store.batch(), ops);
  const report = () => balances("EGP", ["a", "b"], [], store.settlements("t"));
  assert.equal(report()[0].net.amountMinor, 0);
  store.acknowledge([
    { opId: ops[0].opId, status: "duplicate", entityVersion: 1 },
  ]);
  assert.equal(store.settlements("t")[0].pending, true);
  const row = {
    ...input,
    id,
    version: 1,
    amount: { currency: "EGP", amountMinor: 1234 },
    status: "confirmed",
  };
  store.apply(page, {
    ...state,
    seq: 2,
    entities: { ...state.entities, settlement: [row] },
  });
  assert.equal(report()[0].net.amountMinor, -1234);
  assert.throws(() => store.decide("t", row, "reject"));
  store.apply({ ...page, revoked: true });
  assert.deepEqual(store.settlements("t"), []);
  db.close();
});
test("TC-SET-003.2 queued decision stays pending until sync and role checks fail closed", () => {
  const { db, store } = connect();
  const payment = {
    ...input,
    id: "pay",
    version: 1,
    status: "pending",
    amount: { currency: "EGP", amountMinor: 1234 },
  };
  const snap = {
    ...state,
    entities: { ...state.entities, settlement: [payment] },
  };
  store.apply(page, snap);
  assert.throws(() => store.pay("t", input, "JPY"));
  assert.throws(() => store.pay("t", { ...input, amountMinor: -1 }, "EGP"));
  assert.throws(() =>
    store.pay("t", { ...input, fromMemberId: "gone" }, "EGP"),
  );
  assert.throws(() => store.decide("t", payment, "cancel"));
  store.decide("t", payment, "confirm");
  assert.throws(() => store.decide("t", payment, "reject"));
  store.apply(page, snap);
  assert.equal(store.settlements("t")[0].status, "pending");
  const [op] = store.batch();
  assert.deepEqual(op.patch, { decision: "confirm" });
  assert.equal(op.baseVersion, 1);
  store.apply({ ...page, revoked: true });
  assert.equal(store.queued().length, 0);
  store.apply(page, {
    ...snap,
    members: [{ ...state.members[0], role: "viewer" }, state.members[1]],
  });
  assert.throws(() => store.pay("t", input, "EGP"));
  assert.throws(() => store.decide("t", payment, "cancel"));
  store.decide("t", payment, "confirm");
  assert.equal(store.batch()[0].patch.decision, "confirm");
  db.close();
});
