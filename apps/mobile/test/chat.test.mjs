import test from "node:test";
import assert from "node:assert/strict";
import chat from "../../../packages/ai/chat.js";
test("TC-AI-003.1 SSE handles fragmented UTF-8 and fails closed on truncation", async () => {
  const reply =
    'event: token\ndata: {"text":"Café 🗺"}\n\nevent: done\ndata: {}\n\n';
  const chunks = new ReadableStream({
    start(c) {
      for (const b of new TextEncoder().encode(reply))
        c.enqueue(Uint8Array.of(b));
      c.close();
    },
  });
  let seen = "";
  await chat.stream(new Response(chunks), (s) => (seen = s));
  assert.equal(seen, "Café 🗺");
  await assert.rejects(chat.stream(new Response(reply.slice(0, -3)), () => {}));
});
test("TC-AI-005.3 switching chats drops the previous proposal and selection", async () => {
  let state;
  const c = chat.client(
    "trip",
    async (path) =>
      Response.json(
        path.startsWith("ai/proposals")
          ? { id: "p", status: "pending" }
          : path.includes("messages")
            ? { data: [], page: { nextCursor: null } }
            : { data: [{ id: "a" }, { id: "b" }] },
      ),
    () => "",
    (s) => (state = s),
    () => {},
  );
  await c.open("a");
  await c.review("p");
  c.toggle("op");
  await c.open("b");
  assert.equal(state.proposal, undefined);
  assert.deepEqual(state.selected, []);
  c.close();
  assert.equal(await c.send("hello"), false);
});
test("TC-AI-001.2 outage and quota disable sending but preserve history", async () => {
  for (const status of [
    { providerHealthy: false, quotaRemainingTokens: 500 },
    { providerHealthy: true, quotaRemainingTokens: 0 },
  ]) {
    let latest;
    const paths = [];
    const session = chat.client(
      "t",
      async (path) => {
        paths.push(path);
        return Response.json(path === "ai/status" ? status : { data: [] });
      },
      () => "",
      (state) => (latest = state),
      () => {},
    );
    await session.open();
    assert.ok(latest.ready && latest.paused);
    assert.equal(await session.send("Show Ideas"), false);
    assert.deepEqual(paths, ["ai/status", "trips/t/ai/conversations"]);
  }
});
