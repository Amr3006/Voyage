import test from "node:test";
import assert from "node:assert/strict";
import { connect, draft } from "./db.mjs";
import { exportQueue, importQueue } from "../src/recovery.ts";
import { expenseForm, preview, balances } from "@voyage/money";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
function ride(id) {
  const form = expenseForm([id], "EGP", draft.startDate);
  return preview({ ...form, title: "Taxi", amount: "1.23" }, "EGP").draft;
}
test("TC-EXP-001.3 durable trip dependency, backup, owner binding and removal", (t) => {
  const dir = mkdtempSync(tmpdir() + "/expenses-");
  t.after(() => rmSync(dir, { recursive: true }));
  const file = dir + "/db",
    first = connect(file);
  const id = first.store.createTrip(draft),
    member = first.store.detail(id).members[0];
  const eid = first.store.saveExpense(id, ride(member.id));
  first.db.close();
  const reopened = connect(file);
  assert.equal(reopened.store.expenses(id)[0].amount.amountMinor, 123);
  const copy = exportQueue(reopened.adapter, "me");
  reopened.db.close();
  const { db, store, adapter } = connect();
  assert.throws(() => importQueue(adapter, "other", copy));
  importQueue(adapter, "me", copy);
  const batch = store.batch();
  assert.equal(batch.length, 1);
  store.acknowledge([
    { opId: batch[0].opId, status: "duplicate", entityVersion: 1 },
  ]);
  assert.deepEqual(store.batch(), []);
  store.apply(
    { tripId: id, newCursor: 2, changes: [] },
    {
      trip: { ...draft, id, version: 1, myRole: "owner" },
      members: [{ ...member, id: "confirmed", version: 1, userId: "me" }],
      entities: { saved_place: [], itinerary_item: [], expense: [] },
      seq: 2,
    },
  );
  const [child] = store.batch();
  assert.equal(child.entityId, eid);
  assert.deepEqual(child.patch.splits, [{ memberId: "confirmed" }]);
  assert.equal(child.patch.paidByMemberId, "confirmed");
  store.apply({ tripId: id, revoked: true });
  assert.deepEqual(store.expenses(id), []);
  assert.equal(store.status().count, 0);
  db.close();
});
test("TC-EXP-004.3 queue rollback, disjoint edit rebase and role loss", () => {
  const { store, db } = connect();
  const trip = { ...draft, id: "t", version: 1, myRole: "owner" };
  const member = { id: "m", userId: "me", role: "owner", version: 1 };
  const input = ride("m");
  const row = {
    ...input,
    baseAmount: input.amount,
    id: "e",
    version: 1,
    splits: preview(
      { ...expenseForm(["m"], "EGP", draft.startDate), amount: "1.23" },
      "EGP",
    ).parts,
  };
  const state = {
    trip,
    members: [member],
    entities: { itinerary_item: [], saved_place: [], expense: [row] },
    seq: 1,
  };
  const page = { tripId: "t", changes: [], newCursor: 1 };
  store.apply(page, state);
  db.exec(
    "CREATE TRIGGER fail BEFORE INSERT ON outbox BEGIN SELECT RAISE(ABORT,'failed'); END",
  );
  assert.throws(() => store.saveExpense("t", input), /failed/);
  assert.equal(store.expenses("t").length, 1);
  db.exec("DROP TRIGGER fail");
  store.saveExpense("t", { ...input, title: "Car" }, row);
  store.apply({
    ...page,
    newCursor: 2,
    changes: [
      {
        entityType: "expense",
        entityId: "e",
        op: "update",
        data: { ...row, notes: "server", version: 2 },
      },
    ],
  });
  assert.equal(store.expenses("t")[0].notes, "server");
  assert.deepEqual(store.batch()[0].patch, { title: "Car" });
  store.apply(page, { ...state, members: [{ ...member, role: "viewer" }] });
  assert.throws(() => store.saveExpense("t", input));
  db.close();
});
test("TC-EXP-002.1 preview validates fractional weights, exact totals and integer shares", () => {
  for (const [splitMethod, values] of [
    ["equal", ["", ""]],
    ["percent", ["50.01", "49.99"]],
    ["exact", ["1.23", "0"]],
    ["shares", ["2", "1"]],
  ]) {
    const f = {
      ...expenseForm(["a", "b"], "EGP", draft.startDate),
      amount: "1.23",
      splitMethod,
      values: { a: values[0], b: values[1] },
    };
    const { draft: entry, parts } = preview(f, "EGP");
    const rows = balances(
      "EGP",
      [],
      [{ ...entry, baseAmount: entry.amount, splits: parts }],
    );
    assert.equal(
      rows.reduce((s, r) => s + r.net.amountMinor, 0),
      0,
    );
    if (splitMethod !== "equal")
      assert.ok(preview({ ...f, values: { a: "0", b: "0" } }, "EGP").error);
  }
});
test("Remote currency change and rejected create leave no phantom spend", () => {
  const { store, db } = connect();
  const trip = { ...draft, id: "t", version: 1, myRole: "owner" };
  const state = {
    trip,
    members: [{ id: "m", userId: "me", role: "owner", version: 1 }],
    entities: { itinerary_item: [], saved_place: [], expense: [] },
    seq: 1,
  };
  const page = { tripId: "t", changes: [], newCursor: 1 };
  store.apply(page, state);
  store.saveExpense("t", ride("m"));
  store.apply({
    ...page,
    newCursor: 2,
    changes: [
      {
        entityType: "trip",
        entityId: "t",
        op: "upsert",
        data: { ...trip, baseCurrency: "JPY", version: 2 },
      },
    ],
  });
  assert.deepEqual(store.expenses("t"), []);
  const [op] = store.batch();
  assert.equal(op.patch.amount.currency, "EGP");
  store.acknowledge([
    { opId: op.opId, status: "rejected", errorCode: "CURRENCY_UNSUPPORTED" },
  ]);
  store.apply(page, state);
  assert.deepEqual(store.expenses("t"), []);
  assert.equal(store.failures().length, 1);
  db.close();
});
test("Expense SIGKILL at every acknowledgement step waits for confirmed projection", async (t) => {
  const { spawnSync } = await import("node:child_process");
  const dir = mkdtempSync(tmpdir() + "/expense-ack-");
  t.after(() => rmSync(dir, { recursive: true }));
  for (let step = 1; step <= 5; step++) {
    const file = dir + "/" + step;
    const child = spawnSync(process.execPath, ["test/db.mjs", file], {
      env: { ...process.env, EXPENSE_ACK: "1", CRASH: String(step) },
    });
    assert.equal(child.signal, "SIGKILL", child.stderr.toString());
    const { store, db } = connect(file);
    const [row] = store.expenses("t");
    assert.equal(row.pending, true);
    assert.throws(() =>
      store.saveExpense("t", { ...ride("m"), title: "Edit" }, row),
    );
    assert.equal(store.queued().length, step === 5 ? 0 : 1);
    if (step < 5) {
      const [op] = store.batch();
      assert.equal(op.entityId, row.id);
      store.acknowledge([
        { opId: op.opId, status: "duplicate", entityVersion: 1 },
      ]);
    }
    const { awaitingPull, pending, ...server } = row;
    assert.equal(pending, true);
    assert.equal(!!awaitingPull, step === 5);
    store.apply({
      tripId: "t",
      changes: [
        {
          entityType: "expense",
          entityId: row.id,
          op: "upsert",
          data: { ...server, version: 1 },
        },
      ],
      newCursor: 2,
    });
    const [confirmed] = store.expenses("t");
    assert.equal(confirmed.pending, false);
    store.saveExpense("t", { ...ride("m"), title: "Edit" }, confirmed);
    assert.equal(store.batch()[0].baseVersion, 1);
    db.close();
  }
});
test("Reassign a removed payer and review former shares without silently reallocating", () => {
  const form = {
    ...expenseForm(["former", "active"], "EGP", draft.startDate),
    amount: "6.75",
  };
  const first = preview(form, "EGP", ["active"]);
  assert.equal(first.draft, undefined);
  assert.deepEqual(first.activeValues, { active: "1" });
  const reviewed = { ...form, values: first.activeValues };
  assert.match(preview(reviewed, "EGP", ["active"]).error, /payer/);
  const corrected = { ...reviewed, paidByMemberId: "active" };
  assert.deepEqual(preview(corrected, "EGP", ["active"]).draft.splits, [
    { memberId: "active" },
  ]);
  assert.match(preview(corrected, "JPY", ["active"]).error, /currency changed/);
});
