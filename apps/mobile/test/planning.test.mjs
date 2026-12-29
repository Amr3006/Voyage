import test from "node:test";
import assert from "node:assert/strict";
import { connect, draft } from "./db.mjs";
import { exportQueue, importQueue } from "../src/recovery.ts";
import plan from "../../../packages/planning/index.js";
import money from "@voyage/money";
test("TC-NOT-001.1 TC-NOT-001.3 Markdown tokens are inert", () => {
  for (const value of [
    "<script>danger()</script>",
    "<svg onload=alert(1)>",
    "[x](javascript:alert(1))",
    "<img src=x>",
  ])
    assert.ok(!JSON.stringify(plan.markdown(value)).includes("<"));
  assert.equal(plan.markdown("**text**")[0].parts[1].bold, true);
});
test("TC-CHK-001.1 offline entries survive replacement, recovery, replay and revocation", () => {
  const { store, adapter, db } = connect();
  const page = { tripId: "t", changes: [], newCursor: 1 };
  const snap = {
    trip: { ...draft, id: "t", myRole: "owner", version: 1 },
    members: [{ id: "m", role: "owner", version: 1, userId: "me" }],
    entities: { itinerary_item: [], saved_place: [] },
    seq: 1,
  };
  store.apply(page, snap);
  const checklistId = store.saveEntry("t", "checklist", {
    kind: "packing",
    title: "Bag",
  });
  store.saveEntry("t", "checklist_item", {
    text: "Hat",
    checklistId,
    assigneeMemberId: "m",
  });
  const item = store.notebook("t").lists[0].items[0];
  store.saveEntry("t", "checklist_item", { isChecked: true }, item);
  store.saveEntry("t", "note", { title: "Plan", body: "Walk" });
  store.apply(page, snap);
  assert.equal(
    plan.progress(store.notebook("t").lists[0].items),
    "1 of 1 packed or done",
  );
  const second = connect();
  importQueue(second.adapter, "me", exportQueue(adapter, "me"));
  assert.equal(second.store.notebook("t").notes[0].body, "Walk");
  const batch = store.batch();
  assert.equal(batch.length, 3);
  assert.equal(batch[1].patch.isChecked, true);
  store.apply({ ...page, revoked: true });
  assert.deepEqual(store.notebook("t"), { notes: [], lists: [] });
  db.close();
  second.db.close();
});
test("TC-EXP-003.1 and 2 offline half-even, FX shares and stale base", () => {
  const { store, db } = connect();
  const id = store.createTrip({ ...draft, baseCurrency: "USD" }),
    member = store.detail(id).members[0].id;
  const form = {
    ...money.expenseForm([member], "USD", draft.startDate),
    unit: "JPY",
    rate: "0.00670000",
    title: "Train",
    amount: "12000",
  };
  const { draft: yen } = money.preview(form, "USD");
  store.saveExpense(id, yen);
  assert.equal(store.expenses(id)[0].baseAmount.amountMinor, 8040);
  assert.throws(() =>
    store.saveExpense(id, { ...yen, expectedCurrency: "EUR" }),
  );
  const half = money.convert(
    {
      ...yen,
      amount: { currency: "KWD", amountMinor: 25 },
      fxRate: "1",
      splits: [{ memberId: "b" }, { memberId: "a" }],
    },
    "USD",
  );
  assert.equal(half.baseAmount.amountMinor, 2);
  assert.equal(
    half.splits.reduce((n, s) => n + s.baseShareMinor, 0),
    2,
  );
  db.close();
});

test("TC-NTF-001.1 cached reads survive refresh, clear on revocation and never cache payloads", () => {
  const { store, db } = connect();
  const notice = {
    id: "event",
    tripId: "trip",
    type: "expense_added",
    createdAt: new Date().toISOString(),
    readAt: null,
    payload: { secret: "not-for-cache" },
  };
  store.cacheNotices([notice]);
  assert.equal(store.cachedNotices().unreadCount, 1);
  assert.ok(!JSON.stringify(store.cachedNotices()).includes("not-for-cache"));
  store.markNotice("event");
  store.cacheNotices([notice]);
  assert.equal(store.cachedNotices().unreadCount, 0);
  assert.equal(store.pendingNotices()[0].id, "event");
  store.apply({ tripId: "trip", revoked: true });
  assert.equal(store.cachedNotices().data.length, 0);
  assert.equal(store.pendingNotices().length, 0);
  db.close();
});
test("TC-CHK-001.2 equal positions retain server id order after snapshot replacement", () => {
  const { store, db } = connect();
  store.apply(
    { tripId: "t", changes: [], newCursor: 1 },
    {
      trip: { ...draft, id: "t", myRole: "owner", version: 1 },
      members: [{ id: "m", role: "owner", version: 1, userId: "me" }],
      entities: {
        itinerary_item: [],
        saved_place: [],
        checklist: [{ id: "bag", version: 1, title: "Bag", kind: "packing" }],
        checklist_item: ["z", "a"].map((id) => ({
          id,
          version: 1,
          position: "a0",
          checklistId: "bag",
          text: id,
          isChecked: false,
        })),
      },
      seq: 1,
    },
  );
  assert.deepEqual(
    store.notebook("t").lists[0].items.map((i) => i.id),
    ["a", "z"],
  );
  db.close();
});
