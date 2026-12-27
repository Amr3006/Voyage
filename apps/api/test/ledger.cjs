const assert = require("node:assert/strict");
const { v7 } = require("uuid");
const { balances } = require("@voyage/money");
module.exports = async function ledger({
  request,
  owner,
  editor,
  viewer,
  other,
  pool,
  trip,
  match,
}) {
  const id = v7(),
    root = "trips/" + id,
    collection = root + "/expenses";
  await request(owner, "trips", 201, "POST", {
    ...trip,
    id,
    baseCurrency: "USD",
  });
  const a = (await request(owner, root + "/members", 200)).data[0].id,
    b = v7(),
    c = v7();
  await pool.query(
    "INSERT INTO trip_members(id,trip_id,user_id,display_name,role) VALUES($1,$2,$3,'Payer','editor'),($4,$2,$5,'Guest','viewer')",
    [b, id, editor.user.id, c, viewer.user.id],
  );
  const ids = [a, b, c].sort();
  const input = {
    id: v7(),
    title: "Train",
    category: "transport",
    expenseDate: "2090-03-20",
    amount: { amountMinor: 10000, currency: "USD" },
    paidByMemberId: b,
    splitMethod: "equal",
    splits: ids.map((memberId) => ({ memberId })),
  };
  const url = collection + "/" + input.id;
  const create = (actor, code, body = input) =>
    request(actor, collection, code, "POST", body, {
      "Idempotency-Key": input.id,
    });
  await create(other, 404);
  await create(viewer, 403);
  for (const patch of [
    { amount: { currency: "JPY", amountMinor: 10 } },
    { paidByMemberId: v7() },
    { splits: [{ memberId: b }, { memberId: b }] },
    { amount: { amountMinor: 0, currency: "USD" } },
    { splitMethod: "percent" },
    { splitMethod: "exact" },
    { splitMethod: "shares" },
  ])
    await create(editor, 422, { ...input, ...patch });
  const saved = await create(editor, 201);
  assert.deepEqual(
    saved.splits.map((r) => r.shareMinor),
    [3334, 3333, 3333],
  );
  assert.deepEqual(await create(editor, 201), saved);
  assert.deepEqual((await request(viewer, collection, 200)).data, [saved]);
  const report = async () =>
    (await request(viewer, root + "/balances", 200)).balances;
  assert.deepEqual(await report(), balances("USD", ids, [saved]));
  assert.equal(
    (await request(owner, root + "/summary", 200)).spent.amountMinor,
    10000,
  );
  assert.equal(
    (
      await request(
        owner,
        root,
        409,
        "PATCH",
        { baseCurrency: "EGP" },
        match(1),
      )
    ).code,
    "BASE_CURRENCY_LOCKED",
  );
  await assert.rejects(
    pool.query("DELETE FROM expense_splits WHERE expense_id=$1", [saved.id]),
    { code: "23514" },
  );
  assert.deepEqual(await request(owner, url, 200), saved);
  await request(editor, url, 428, "PATCH", { title: "No match" });
  await request(editor, url, 422, "PATCH", { amount: input.amount }, match(1));
  await request(viewer, url, 403, "DELETE", null, match(1));
  const change = {
    splitMethod: "percent",
    splits: [
      { memberId: b, percentBps: 7500 },
      { memberId: c, percentBps: 2500 },
    ],
  };
  const edited = await request(owner, url, 200, "PATCH", change, match(1));
  assert.deepEqual(await report(), balances("USD", ids, [edited]));
  await request(editor, url, 409, "PATCH", change, match(1));
  const push = async (patch, baseVersion = 1) =>
    (
      await request(editor, "sync/push", 200, "POST", {
        deviceId: v7(),
        operations: [
          {
            opId: v7(),
            entityType: "expense",
            tripId: id,
            entityId: saved.id,
            action: "update",
            patch,
            baseVersion,
            clientCreatedAt: new Date().toISOString(),
          },
        ],
      })
    ).results[0];
  const conflict = await push({ paidByMemberId: c });
  assert.equal(conflict.status, "conflict");
  await request(
    editor,
    "sync/conflicts/" + conflict.conflictId + "/resolve",
    200,
    "POST",
    { resolution: "keep_theirs" },
  );
  assert.equal((await push({ title: "Rail" })).status, "applied");
  await request(owner, url, 204, "DELETE", null, match(3));
  assert.ok((await report()).every((r) => r.net.amountMinor === 0));
  const gone = await push({ notes: "Undo" }, 3);
  assert.equal(gone.status, "conflict");
  await request(
    editor,
    "sync/conflicts/" + gone.conflictId + "/resolve",
    200,
    "POST",
    { resolution: "keep_mine" },
  );
  assert.equal((await request(owner, url, 200)).notes, "Undo");
  await request(owner, url, 204, "DELETE", null, match(5));
  await request(owner, url, 404);
  const restored = await request(owner, url + "/restore", 200, "POST");
  assert.equal(restored.version, 7);
  const before = await report();
  await request(owner, root + "/members/" + b, 204, "DELETE", null, match(1));
  assert.deepEqual(await report(), before);
  assert.equal((await request(viewer, url, 200)).paidByMemberId, b);
  await request(editor, collection, 404);
  await request(editor, root + "/balances", 404);
  const audit = await pool.query(
    "SELECT action FROM audit_events WHERE trip_id=$1",
    [id],
  );
  assert.equal(audit.rowCount, 7);
};
