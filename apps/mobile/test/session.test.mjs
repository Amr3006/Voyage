import test from "node:test";
import assert from "node:assert/strict";
import { session, Unauthorized, statusLabel } from "../src/session.ts";
import { connect } from "./db.mjs";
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
test("TC-OFF-003.2 sync refreshes once on 401 and retries with the new bearer", async () => {
  const { vault, login, issue } = setup();
  await login();
  const { store, db } = connect();
  let n = 1;
  const s = session(vault, async (path, body, bearer) => {
    if (path === "auth/refresh") return issue(++n);
    if (bearer === "access2") throw new Unauthorized();
    assert.equal(bearer, "access3");
    return path === "sync/pull" ? { trips: [], newTripIds: [] } : { data: [] };
  });
  await s.sync(store, () => {});
  assert.equal(n, 3);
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

test("Google exchange uses the vault and privacy operations use the active bearer", async () => {
  const { vault, issue, values } = setup();
  const calls = [];
  const client = session(vault, async (...args) => {
    calls.push(args);
    return issue(1);
  });
  const input = {
    deviceId: "device",
    platform: "ios",
    nonce: "nonce",
    idToken: "fixture-secret",
  };
  await client.google(input);
  await client.google({ ...input, nonce: "new" }, true);
  await client.authenticated("users/me/deletion", undefined, "DELETE");
  assert.equal(calls[1][2], "access1");
  assert.deepEqual(calls[2], [
    "users/me/deletion",
    undefined,
    "access1",
    "DELETE",
  ]);
  assert.ok(!JSON.stringify([...values]).includes("fixture-secret"));
});
test("native Google picker cancellation and nonce binding", async () => {
  const { googleCredential } = await import("../src/google.ts");
  const bytes = new Uint8Array(32).fill(171);
  const cancelled = { getIdToken: async () => null };
  assert.equal(await googleCredential(cancelled, "ios", "device", bytes), null);
  const picker = {
    getIdToken: async (nonce) => {
      assert.equal(nonce, "ab".repeat(32));
      return "fixture";
    },
  };
  const credential = await googleCredential(picker, "android", "device", bytes);
  assert.equal(credential.nonce, "ab".repeat(32));
  assert.equal(credential.platform, "android");
  await assert.rejects(googleCredential(picker, "web", "device", bytes));
  await assert.rejects(
    googleCredential({ getIdToken: async () => "" }, "ios", "device", bytes),
  );
});
