const { test } = require("node:test");
const assert = require("node:assert/strict");
const { mergeFields } = require("@voyage/sync-protocol");
test("TC-OFF-005.1 manual values, location, dates, slot and money groups", () => {
  for (const field of [
    "notes",
    "baseCurrency",
    "amount",
    "costEstimate",
    "description",
  ])
    assert.deepEqual(mergeFields(2, { [field]: 3 }, [field]).conflicts, [
      field,
    ]);
  for (const [left, right] of [
    ["lat", "lng"],
    ["position", "dayDate"],
    ["endDate", "startDate"],
  ])
    assert.deepEqual(mergeFields(2, { [left]: 3 }, [right]).merged, [left]);
  assert.deepEqual(mergeFields(2, { splits: 3 }, ["amount"]).conflicts, [
    "splits",
  ]);
  assert.deepEqual(mergeFields(2, { notes: 3 }, ["title"]), {
    merged: [],
    conflicts: [],
  });
});
test("TC-XC-011 TC-OFF-005.3 10000 seeded schedules with partitions, retries, lost replies and restarts", () => {
  for (let seed = 1; seed <= 10000; seed++) {
    let state = seed;
    const random = (n) =>
      ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) >>> 8) % n;
    const server = { title: 0, notes: 0, version: 1 };
    const clocks = {},
      seen = new Set(),
      conflicts = new Set();
    const replicas = Array.from({ length: 3 + random(3) }, () => ({
      row: { ...server },
      queue: [],
    }));
    const deliver = (r, i, lost) => {
      const op = r.queue[i];
      if (!seen.has(op.id)) {
        seen.add(op.id);
        if (mergeFields(op.base, clocks, [op.field]).conflicts.length)
          conflicts.add(op.id);
        else {
          server[op.field] = op.id;
          clocks[op.field] = ++server.version;
        }
      }
      if (!lost) r.queue.splice(i, 1);
    };
    let created = 0;
    for (let step = 0; step < 40; step++) {
      const r = replicas[random(replicas.length)];
      switch (random(6)) {
        case 0:
          r.row = { ...server };
          break;
        case 1:
          Object.assign(r, JSON.parse(JSON.stringify(r)));
          break;
        case 2:
        case 3:
          if (r.queue.length) deliver(r, random(r.queue.length), !!random(2));
          break;
        default:
          r.queue.push({
            id: ++created,
            base: r.row.version,
            field: random(2) ? "title" : "notes",
          });
      }
    }
    for (const r of replicas) while (r.queue.length) deliver(r, 0, false);
    assert.equal(server.version - 1 + conflicts.size, created, "seed " + seed);
    for (const r of replicas) {
      for (const field of ["title", "notes"])
        if (clocks[field] > r.row.version) r.row[field] = server[field];
      r.row.version = server.version;
      assert.deepEqual(r.row, server, "seed " + seed);
    }
  }
});
