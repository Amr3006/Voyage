import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { connect, draft } from "./db.mjs";
import { delay } from "../src/replica.ts";
import { exportQueue, importQueue } from "../src/recovery.ts";
import { synchronize } from "../src/sync.ts";
const page = { tripId: "t", newCursor: 3, changes: [] };
const state = {
  trip: { id: "t", version: 1, ...draft, myRole: "editor" },
  members: [{ id: "m", version: 1, userId: "me", role: "editor" }],
  entities: {
    saved_place: [],
    itinerary_item: [
      { id: "s", version: 3, title: "Original", position: "a0", dayDate: null },
    ],
  },
  seq: 3,
};
test("TC-OFF-003.1 jitter and cap", () => {
  assert.equal(delay(1, 0), 1000);
  assert.equal(delay(2, 0.5), 4000);
  assert.equal(delay(80, 1), 90000);
});
test("TC-OFF-003.2 restart after dispatch preserves immutable root, delay and dependency gate", (t) => {
  const dir = mkdtempSync(tmpdir() + "/sync-");
  t.after(() => rmSync(dir, { recursive: true }));
  const file = dir + "/db";
  const first = connect(file);
  const id = first.store.createTrip(draft);
  first.store.addStop(id, "Child", null);
  const batch = first.store.batch();
  assert.equal(batch.length, 1);
  first.db.close();
  const { db, store } = connect(file);
  assert.deepEqual(store.batch(), batch);
  store.retry();
  assert.equal(store.batch().length, 0);
  assert.deepEqual(store.batch(true), batch);
  assert.throws(() => store.acknowledge([]));
  store.acknowledge([
    { opId: batch[0].opId, status: "duplicate", entityVersion: 1 },
  ]);
  assert.equal(store.batch().length, 0);
  assert.deepEqual(store.cursors(), {});
  db.close();
});
test("TC-OFF-004.2 rejected and expired roots never release children", () => {
  for (const expired of [true, false]) {
    const { store, db } = connect();
    const id = store.createTrip(draft);
    store.addStop(id, "Child", null);
    if (expired)
      db.exec(
        "UPDATE outbox SET client_created_at='2001-01-01' WHERE action='create' AND entity_type='trip'",
      );
    else
      store.acknowledge([
        {
          opId: store.batch()[0].opId,
          status: "rejected",
          errorCode: "FORBIDDEN",
        },
      ]);
    assert.deepEqual(store.batch(), []);
    assert.equal(store.status().errors, 2);
    assert.equal(
      store.failures()[0].error_code,
      expired ? "EXPIRED" : "FORBIDDEN",
    );
    store.discard(store.failures()[0].op_id);
    assert.equal(store.status().count, 0);
    assert.equal(store.trips().length, 0);
    db.close();
  }
});
test("TC-OFF-008.1 interrupted resync rolls back, rebase retains original base and provisional creates", async () => {
  const { db, store } = connect();
  store.apply(page, state);
  store.rename("t", "s", "Mine");
  store.addStop("t", "New", null);
  const next = structuredClone(state);
  next.seq = 9;
  Object.assign(next.entities.itinerary_item[0], {
    version: 8,
    title: "Other",
    notes: "remote",
  });
  db.exec(
    "CREATE TRIGGER fault BEFORE INSERT ON sync_cursor BEGIN SELECT RAISE(ABORT,'crash');END",
  );
  assert.throws(() => store.apply(page, next));
  assert.equal(store.cursors().t, 3);
  db.exec("DROP TRIGGER fault");
  const [one, two] = store.batch();
  store.retry();
  await synchronize(
    store,
    async (path) => {
      if (path === "sync/pull")
        return { trips: [{ ...page, resyncRequired: true }], newTripIds: [] };
      if (path === "sync/conflicts") return { data: [] };
      assert.equal(path, "sync/trips/t/snapshot");
      return next;
    },
    () => {},
  );
  assert.equal(store.cursors().t, 9);
  assert.deepEqual(store.queued(), [one, two]);
  assert.equal(store.detail("t").items.length, 2);
  const item = store.detail("t").items.find((i) => i.id === "s");
  assert.equal(item.notes, "remote");
  assert.equal(item.title, "Mine");
  assert.equal(item.version, 8);
  assert.equal(one.baseVersion, 3);
  db.close();
});
test("TC-OFF-008.2 migration and recovery preserve account queue", (t) => {
  const dir = mkdtempSync(tmpdir() + "/migration-");
  t.after(() => rmSync(dir, { recursive: true }));
  const file = dir + "/db";
  const source = connect(file);
  const id = source.store.createTrip(draft);
  source.store.addStop(id, "Child", null);
  const expected = source.store.queued();
  source.db.exec(
    "ALTER TABLE outbox DROP COLUMN remote_version;ALTER TABLE outbox DROP COLUMN conflict_id;PRAGMA user_version=1",
  );
  const bundle = exportQueue(source.adapter, "me");
  source.db.close();
  const migrated = connect(file);
  assert.deepEqual(migrated.store.queued(), expected);
  migrated.db.close();
  const target = connect();
  assert.throws(() => importQueue(target.adapter, "someone", bundle));
  importQueue(target.adapter, "me", bundle);
  assert.deepEqual(target.store.queued(), expected);
  assert.equal(target.store.detail(id).items[0].title, "Child");
  target.db.close();
});
test("TC-OFF-009.3 clear every trip table without removing unrelated work", () => {
  const { store, db } = connect();
  store.apply(page, state);
  store.rename("t", "s", "Private");
  store.savePlace("t", { name: "Hotel", lat: 1, lng: 2 });
  store.inbox([{ tripId: "t", id: "conflict" }]);
  const id = store.createTrip(draft);
  store.apply({ ...page, revoked: true });
  for (const name of [
    "trip",
    "member",
    "itinerary_item",
    "saved_place",
    "conflict",
    "outbox",
    "sync_cursor",
  ])
    assert.equal(
      db.prepare("select count(*) n from " + name + " where trip_id='t'").get()
        .n,
      0,
    );
  assert.equal(store.trips()[0].id, id);
  assert.equal(store.status().count, 1);
  db.close();
});
test("TC-OFF-005.2 notes-only edits never overwrite a concurrently renamed title", () => {
  const { store, db } = connect();
  store.apply(page, state);
  store.rename("t", "s", "Original", "new notes", 3, "Original");
  assert.deepEqual(store.batch()[0].patch, { notes: "new notes" });
  db.close();
});
test("TC-OFF-003.2 malformed edits cannot poison independent operations", async () => {
  const { InvalidBatch } = await import("../src/sync.ts");
  const { store, db } = connect();
  const bad = store.createTrip(draft),
    good = store.createTrip(draft);
  await synchronize(
    store,
    async (path, body) => {
      if (path === "sync/push") {
        if (body.operations.some((op) => op.tripId === bad))
          throw new InvalidBatch("VALIDATION_FAILED");
        return {
          results: [
            {
              opId: body.operations[0].opId,
              status: "applied",
              entityVersion: 1,
            },
          ],
        };
      }
      if (path === "sync/pull")
        return { trips: [{ ...page, tripId: good }], newTripIds: [] };
      if (path === "sync/conflicts") return { data: [] };
      return { ...state, trip: { ...state.trip, id: good } };
    },
    () => {},
  );
  assert.equal(store.failures()[0].trip_id, bad);
  assert.equal(store.status().count, 1);
  assert.equal(store.cursors()[good], 3);
  db.close();
});
test("TC-OFF-003.2 SIGKILL before and after acknowledgement commit", async (t) => {
  const { spawnSync } = await import("node:child_process");
  const dir = mkdtempSync(tmpdir() + "/ack-");
  t.after(() => rmSync(dir, { recursive: true }));
  for (let step = 1; step <= 4; step++) {
    const file = dir + "/" + step;
    const child = spawnSync(process.execPath, ["test/db.mjs", file], {
      env: { ...process.env, ACK: "1", CRASH: String(step) },
    });
    assert.equal(child.signal, "SIGKILL", child.stderr.toString());
    const { store, db } = connect(file);
    assert.equal(store.trips().length, 1);
    assert.equal(store.queued().length, step === 4 ? 0 : 1);
    assert.equal(store.roots().size, step === 4 ? 0 : 1);
    db.close();
  }
});
test("TC-OFF-004.1 duplicate after a lost reply reveals newer remote changes", async () => {
  const { store, db } = connect();
  store.apply(page, state);
  store.rename("t", "s", "Mine");
  const [op] = store.batch();
  store.retry();
  const remote = {
    ...state.entities.itinerary_item[0],
    version: 5,
    title: "Later",
  };
  store.apply({
    ...page,
    newCursor: 5,
    changes: [
      {
        entityType: "itinerary_item",
        entityId: "s",
        op: "upsert",
        data: remote,
        version: 5,
      },
    ],
  });
  assert.equal(store.detail("t").items[0].title, "Mine");
  await synchronize(
    store,
    async (path, body) => {
      if (path === "sync/push")
        return {
          results: [{ opId: op.opId, status: "duplicate", entityVersion: 4 }],
        };
      if (path === "sync/pull") {
        assert.equal(body.cursors.t, 0);
        return { trips: [page], newTripIds: [] };
      }
      if (path === "sync/conflicts") return { data: [] };
      return {
        ...state,
        seq: 5,
        entities: { saved_place: [], itinerary_item: [remote] },
      };
    },
    () => {},
    true,
  );
  assert.equal(store.detail("t").items[0].title, "Later");
  db.close();
});

test("TC-OFF-008.2 corrupt copy fails closed and a failed queue import rolls back", async (t) => {
  const { writeFileSync, readFileSync } = await import("node:fs");
  const dir = mkdtempSync(tmpdir() + "/voyage-recovery-");
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const source = connect(dir + "/valid");
  const trip = source.store.createTrip(draft);
  const first = source.store.addStop(trip, "First", null);
  const second = source.store.addStop(trip, "Second", null);
  source.store.moveStop(trip, second, null, first);
  const original = source.store.queued();
  const bundle = exportQueue(source.adapter, "me");
  source.db.close();
  const bad = readFileSync(dir + "/valid");
  bad.fill(0, 0, 16);
  writeFileSync(dir + "/damaged", bad);
  assert.throws(() => connect(dir + "/damaged"), /not a database/i);
  assert.deepEqual(readFileSync(dir + "/damaged"), bad);
  const target = connect();
  target.db.exec(
    "CREATE TRIGGER full BEFORE INSERT ON outbox WHEN NEW.action='move' BEGIN SELECT RAISE(ABORT,'storage full'); END",
  );
  assert.throws(
    () => importQueue(target.adapter, "me", bundle),
    /storage full/,
  );
  assert.deepEqual(target.store.queued(), []);
  assert.deepEqual(target.store.trips(), []);
  target.db.exec("DROP TRIGGER full");
  importQueue(target.adapter, "me", bundle);
  assert.deepEqual(target.store.queued(), original);
  target.db.close();
});
