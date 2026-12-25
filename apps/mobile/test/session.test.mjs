import test from "node:test";
import assert from "node:assert/strict";
import { session, Unauthorized, statusLabel } from "../src/session.ts";
import { connect, draft } from "./db.mjs";
function setup() {
  const values = new Map();
  const vault = {
    async getItemAsync(k) {
      return values.get(k);
    },
    async setItemAsync(k, v) {
      values.set(k, v);
    },
    async deleteItemAsync(k) {
      values.delete(k);
    },
  };
  const issue = (n) => ({
    user: { id: "me" },
    accessToken: "access" + n,
    refreshToken: "refresh" + n,
  });
  const login = () =>
    session(vault, async () => issue(1)).login(
      "me",
      "pass",
      "device",
      "android",
    );
  return { vault, values, issue, login };
}
test("cold rotation is single-flight, consumes before sending and persists before release", async () => {
  const { vault, values, issue, login } = setup();
  await login();
  let calls = 0;
  const s = session(vault, async (path, body) => {
    calls++;
    assert.equal(path, "auth/refresh");
    assert.deepEqual(body, { deviceId: "device", refreshToken: "refresh1" });
    assert.equal(values.size, 0);
    return issue(2);
  });
  assert.deepEqual(await Promise.all([s.token(), s.token()]), [
    "access2",
    "access2",
  ]);
  assert.equal(calls, 1);
  assert.equal((await s.cached()).refreshToken, "refresh2");
  assert.ok(![...values.values()].join("").includes("access"));
});
test("lost reply, failed secure write, unauthorized and offline logout erase credentials", async () => {
  for (const mode of ["lost", "storage", "401", "logout"]) {
    const { vault, values, issue, login } = setup();
    await login();
    let calls = 0;
    const s = session(vault, async () => {
      calls++;
      if (mode === "401") throw new Unauthorized();
      if (mode === "storage") return issue(2);
      throw Error("offline");
    });
    if (mode === "storage")
      vault.setItemAsync = async () => {
        throw Error("disk");
      };
    if (mode === "logout") assert.equal(await s.logout(), false);
    else await assert.rejects(s.token(), Unauthorized);
    await assert.rejects(s.token(), Unauthorized);
    assert.equal(calls, 1);
    assert.equal(values.size, 0);
  }
});
test("paginated bootstrap resumes incomplete imports without overwriting offline changes", async () => {
  const { vault, issue, login } = setup();
  await login();
  const { store, db } = connect();
  let fail = true;
  const s = session(vault, async (path) => {
    if (path === "auth/refresh") return issue(2);
    if (path.endsWith("members")) return { data: [] };
    if (path.startsWith("trips?"))
      return {
        data: [{ ...draft, version: 1, myRole: "owner", id: "a" }],
        page: {},
      };
    if (path.endsWith("places?limit=100") && fail) throw Error();
    if (path.includes("itinerary-items")) {
      const more = !path.endsWith("cursor=a%2Fb");
      return {
        data: [
          {
            id: more ? "1" : "2",
            version: 3,
            position: "a0",
            dayDate: null,
            title: "Stop",
          },
        ],
        page: { nextCursor: more ? "a/b" : null },
      };
    }
    return { data: [], page: {} };
  });
  await assert.rejects(s.importTrips(store, () => {}));
  assert.equal(store.trips().length, 0);
  fail = false;
  await s.importTrips(store, () => {});
  store.rename("a", "1", "Local");
  await s.importTrips(store, () => {});
  assert.deepEqual(
    store.detail("a").items.map((i) => i.title),
    ["Local", "Stop"],
  );
  db.close();
});
test("TC-OFF-007.1 connectivity and pending states", () => {
  const state = { last: "today", count: 0, errors: 0 };
  assert.equal(statusLabel(true, false, false, state), "Synced");
  assert.equal(statusLabel(true, true, false, state), "Syncing");
  state.count = 3;
  assert.equal(statusLabel(true, false, false, state), "3 pending");
  assert.equal(statusLabel(false, false, false, state), "Offline · 3 pending");
  assert.equal(statusLabel(true, false, true, state), "Sync error · 3 pending");
});

test("minimum version uses numeric ordering and rejects unknown formats", async () => {
  const { compatible } = await import("../src/session.ts");
  assert.ok(compatible("0.1.0", "0.1.0"));
  assert.ok(compatible("0.10.0", "0.9.8"));
  assert.ok(!compatible("0.1.0", "0.2.0"));
  assert.ok(!compatible("0.1.0", ""));
});
