import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { connect, draft } from "./db.mjs";
function temp(t) {
  const dir = mkdtempSync(tmpdir() + "/voyage-");
  t.after(() => rmSync(dir, { recursive: true }));
  return dir + "/offline.db";
}
test("TC-OFF-002.2 SIGKILL after BEGIN, owner, trip, outbox and COMMIT", (t) => {
  for (let i = 1; i <= 5; i++) {
    const file = temp(t);
    const result = spawnSync(process.execPath, ["test/db.mjs", file], {
      env: { ...process.env, CRASH: String(i) },
    });
    assert.equal(result.signal, "SIGKILL", result.stderr.toString());
    const { db, store } = connect(file);
    assert.equal(db.prepare("pragma journal_mode").get().journal_mode, "wal");
    for (const table of ["member", "trip", "outbox"])
      assert.equal(
        db.prepare("select count(*) n from " + table).get().n,
        Number(i === 5),
      );
    assert.equal(store.status().count, Number(i === 5));
    db.close();
  }
});
test("TC-OFF-002.1 rollback and TC-OFF-007.1 durable 3 pending", (t) => {
  const file = temp(t);
  const { db, store } = connect(file);
  assert.throws(() => store.createTrip({ ...draft, endDate: "2026-01-01" }));
  const id = store.createTrip(draft);
  db.exec(
    "CREATE TRIGGER fail BEFORE INSERT ON outbox BEGIN SELECT RAISE(ABORT,'disk full'); END",
  );
  assert.throws(() => store.addStop(id, "Museum", null), /disk full/);
  assert.equal(store.detail(id).items.length, 0);
  db.exec("DROP TRIGGER fail");
  const item = store.addStop(id, "Museum", null);
  store.rename(id, item, "Nubian Museum");
  store.savePlace(id, { name: "Island", lat: 24, lng: 32 });
  const ops = db.prepare("select * from outbox order by created_seq").all();
  assert.deepEqual(
    ops.map((o) => o.entity_type),
    ["trip", "itinerary_item", "saved_place"],
  );
  assert.equal(ops[0].entity_id, id);
  assert.equal(JSON.parse(ops[1].patch).title, "Nubian Museum");
  assert.ok(
    ops.every(
      (o) => o.op_id[14] === "7" && o.base_version === null && o.trip_id === id,
    ),
  );
  db.close();
  const reopened = connect(file);
  assert.deepEqual(
    reopened.db.prepare("select * from outbox order by created_seq").all(),
    ops,
  );
  assert.equal(reopened.store.status().count, 3);
  const view = reopened.store.detail(id);
  assert.equal(view.members.length, 1);
  assert.equal(view.members[0].userId, "me");
  assert.equal(view.items[0].title, "Nubian Museum");
  assert.ok(
    view.trip.pending && view.items[0].pending && view.places[0].pending,
  );
  reopened.db.close();
  assert.throws(() => connect(file, "other"), /Account mismatch/);
});
test("TC-OFF-001.2 local 500 item read, seed isolation, permission checks and base versions", (t) => {
  const { store, db } = connect();
  for (const myRole of ["viewer", "editor", "owner"]) {
    const trip = {
      ...draft,
      id: myRole,
      myRole,
      version: 4,
      archivedAt: myRole === "owner" ? "today" : null,
    };
    const snapshot = {
      trip,
      members: [],
      places: [],
      items: Array.from({ length: 500 }, (_, id) => ({
        id: String(id),
        version: 3,
        title: "Stop",
        position: String(id),
        dayDate: null,
      })),
    };
    store.seed(snapshot);
    const start = performance.now();
    assert.equal(store.detail(myRole).items.length, 500);
    t.diagnostic("SQLite read + sort ms " + (performance.now() - start));
    if (myRole !== "editor") {
      assert.throws(() => store.rename(myRole, "1", "Changed"), /Read only/);
      continue;
    }
    store.rename(myRole, "1", "Changed");
    store.rename(myRole, "1", "Again");
    store.seed(snapshot);
    assert.equal(
      store.detail(myRole).items.find((i) => i.id === "1").title,
      "Again",
    );
    assert.deepEqual(
      db
        .prepare("SELECT base_version FROM outbox")
        .all()
        .map((o) => o.base_version),
      [3, 3],
    );
  }
  db.close();
});

test("TC-OFF-002.2 SIGKILL during an edit leaves either the old version or the matching queue entry", (t) => {
  for (let i = 1; i <= 6; i++) {
    const file = temp(t);
    const result = spawnSync(process.execPath, ["test/db.mjs", file], {
      env: { ...process.env, CRASH: String(i), EDIT: "1" },
    });
    assert.equal(result.signal, "SIGKILL", result.stderr.toString());
    const { db, store } = connect(file);
    const [row] = store.detail("trip").items;
    assert.equal(row.title, i === 6 ? "Changed" : "Original");
    assert.equal(row.version, 8);
    assert.equal(row.pending, i === 6);
    assert.equal(store.queued().length, Number(i === 6));
    if (i === 6) {
      const [op] = store.queued();
      assert.equal(op.baseVersion, 8);
      assert.equal(op.patch.title, row.title);
    }
    db.close();
  }
});

test("TC-OFF-007.1 operations grouped by trip and visible failure state", () => {
  const { db, store } = connect();
  const a = store.createTrip(draft),
    b = store.createTrip(draft);
  store.addStop(a, "Afternoon", null);
  db.exec("UPDATE outbox SET status='conflicted' WHERE created_seq=1");
  assert.equal(store.status().errors, 1);
  assert.deepEqual(
    store.pendingByTrip().map((r) => ({ ...r })),
    [
      { id: a, count: 2 },
      { id: b, count: 1 },
    ],
  );
  assert.equal(store.queued().length, 2);
  assert.equal(store.detail(a).trip.pending, true);
  db.close();
});

test("TC-ITN-003.3 offline moves survive restart, snapshot and rollback", (t) => {
  const file = temp(t);
  const { db, store } = connect(file);
  const trip = { ...draft, id: "trip", myRole: "editor", version: 1 };
  const items = ["A", "B", "C"].map((id, i) => ({
    id,
    title: id,
    dayDate: null,
    version: 2,
    position: "a" + i,
  }));
  const snap = {
    trip,
    members: [{ id: "actor", role: "editor", userId: "me", version: 1 }],
    entities: {
      itinerary_item: items,
      saved_place: [],
      expense: [],
      settlement: [],
    },
    seq: 1,
  };
  const page = { tripId: "trip", newCursor: 1, changes: [] };
  store.apply(page, snap);
  store.moveStop("trip", "C", null, "A");
  store.moveStop("trip", "B", draft.startDate);
  assert.throws(() => store.moveStop("trip", "A", "1999-01-01"));
  assert.throws(() => store.moveStop("trip", "A", null, "B"));
  db.close();
  const reopened = connect(file);
  for (const rebase of [false, true]) {
    if (rebase) reopened.store.apply(page, snap);
    assert.deepEqual(
      reopened.store.detail("trip").items.map((i) => i.id),
      ["B", "C", "A"],
    );
  }
  assert.equal(reopened.store.queued().length, 2);
  assert.equal(reopened.store.queued()[0].baseVersion, 2);
  reopened.db.exec(
    "CREATE TRIGGER nope BEFORE INSERT ON outbox BEGIN SELECT RAISE(ABORT,'full'); END",
  );
  assert.throws(() => reopened.store.moveStop("trip", "A", null, "C"), /full/);
  assert.equal(reopened.store.detail("trip").items[1].id, "C");
  reopened.store.apply(page, {
    ...snap,
    members: [{ ...snap.members[0], role: "viewer" }],
  });
  assert.throws(
    () => reopened.store.moveStop("trip", "A", null, "C"),
    /Read only/,
  );
  reopened.db.close();
});

test("TC-ITN-003.3 moves and snapshot rebase accept legacy and tied positions", () => {
  for (const positions of [
    ["0", "1", "2"],
    ["a0", "a0", "a1"],
  ]) {
    const { db, store } = connect();
    const trip = { ...draft, id: "trip", myRole: "editor", version: 1 };
    const snapshot = (keys, seq) => ({
      trip,
      members: [{ id: "actor", role: "editor", userId: "me", version: 1 }],
      entities: {
        itinerary_item: ["A", "B", "C"].map((id, i) => ({
          id,
          title: id,
          dayDate: null,
          version: 2,
          position: keys[i],
        })),
        saved_place: [],
        expense: [],
        settlement: [],
      },
      seq,
    });
    const apply = (keys, seq) =>
      store.apply(
        { tripId: trip.id, newCursor: seq, changes: [] },
        snapshot(keys, seq),
      );
    const order = () => store.detail(trip.id).items.map((item) => item.id);

    apply(positions, 1);
    store.moveStop(trip.id, "C", null, "B");
    assert.deepEqual(order(), ["A", "C", "B"]);
    assert.equal(store.status().count, 1);

    apply(["a0", "a1", "a2"], 2);
    assert.deepEqual(order(), ["A", "C", "B"]);
    apply(positions, 3);
    assert.deepEqual(order(), ["A", "C", "B"]);
    assert.equal(store.cursors()[trip.id], 3);
    assert.equal(store.status().count, 1);
    db.close();
  }
});
