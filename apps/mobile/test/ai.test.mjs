import test from "node:test";
import assert from "node:assert/strict";
import ai from "../../../packages/ai/index.js";
test("TC-AI-001.2 account controls never queue AI requests or call providers while off", async () => {
  assert.match(ai.disclosure, /saved place names/);
  assert.match(ai.disclosure, /private until you approve/);
  let enabled = false,
    healthy = true,
    quota = 128;
  const calls = [];
  const send = async (path, body, method) => {
    calls.push(path);
    if (path === "users/me/preferences") {
      if (method === "PATCH") enabled = body.aiEnabled;
      return { aiEnabled: enabled };
    }
    if (path === "ai/check") {
      quota -= 64;
      return { provider: "primary" };
    }
    return { providerHealthy: healthy, quotaRemainingTokens: quota };
  };
  assert.equal((await ai.settings(send)).ready, false);
  assert.deepEqual(calls, ["users/me/preferences"]);
  assert.equal((await ai.settings(send, true)).ready, true);
  assert.match((await ai.settings(send, "check")).message, /64 tokens/);
  healthy = false;
  assert.equal((await ai.settings(send)).ready, false);
  healthy = true;
  quota = 0;
  assert.match((await ai.settings(send)).message, /midnight/);
  assert.equal((await ai.settings(send, false)).enabled, false);
  await ai.settings(send, "check");
  assert.equal(calls.at(-1), "users/me/preferences");
  await assert.rejects(
    ai.settings(async () => {
      throw Error("offline");
    }, true),
  );
});
