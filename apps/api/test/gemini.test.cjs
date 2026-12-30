const { test } = require("node:test");
const assert = require("node:assert/strict");
const { geminiFixture } = require("../dist/modules/ai/gemini");
const { plan, input, generate } = require("../dist/modules/ai/generation");
test("TC-AI-002.3 Gemini transport confines data and validates grounded references", async () => {
  const slots = plan(
    { startDate: "2090-01-01", endDate: "2090-01-01" },
    input.parse({ prompt: "private@example.test" }),
    [],
    [
      {
        id: "018f10a7-31ea-7012-8000-000000000001",
        name: "Private garden",
        version: 1,
      },
    ],
  );
  const mock = (reply) =>
    geminiFixture("synthetic-key", async (url, opts) => {
      assert.equal(
        new URL(url).origin,
        "https://generativelanguage.googleapis.com",
      );
      assert.doesNotMatch(url + opts.body, /synthetic-key|private|018f10/i);
      assert.equal(opts.redirect, "error");
      assert.equal(opts.headers["x-goog-api-key"], "synthetic-key");
      return Response.json({
        candidates: [
          {
            finishReason: "STOP",
            content: { parts: [{ text: JSON.stringify(reply) }] },
          },
        ],
      });
    });
  const visits = [0, 1].map((slot) => ({ slot, durationMinutes: 60 }));
  const run = mock({ visits });
  await assert.rejects(run(1));
  const response = await run(2);
  assert.equal(generate(slots, () => response)[0].args.title, "Private garden");
  await assert.rejects(run(2));
  const bad = await mock({ visits, command: "delete" })(2);
  assert.throws(() => generate(slots, () => bad), {
    code: "AI_OUTPUT_INVALID",
  });
});
test("TC-AI-011.2 Gemini quota, blocked output and outage never leak raw diagnostics", async () => {
  for (const [transport, code] of [
    [async () => new Response("", { status: 429 }), "AI_QUOTA_EXCEEDED"],
    [async () => Response.json({}), "AI_OUTPUT_INVALID"],
    [
      async () => {
        throw Error("sensitive");
      },
      "AI_UNAVAILABLE",
    ],
  ]) {
    await assert.rejects(
      geminiFixture("fixture", transport)(2),
      (e) => e.code === code && !e.message.includes("sensitive"),
    );
  }
});
test("TC-AI-011.2 circuit preserves safe quota code and strips arbitrary provider errors", async () => {
  const { Circuit } = require("../dist/modules/ai/safety");
  const circuit = new Circuit();
  const quota = geminiFixture(
    "fixture",
    async () => new Response("", { status: 429 }),
  );
  await assert.rejects(
    circuit.invoke(() => quota(2)),
    { code: "AI_QUOTA_EXCEEDED" },
  );
  await assert.rejects(
    circuit.invoke(async () => {
      throw Error("sensitive");
    }),
    (e) => !e.message.includes("sensitive"),
  );
});
