const assert = require("node:assert/strict");
const { v7 } = require("uuid");
const { balances } = require("@voyage/money");
module.exports = async ({
  request,
  owner,
  editor,
  viewer,
  other,
  pool,
  trip,
  match,
}) => {
  await pool.query("TRUNCATE identity_limits");
  const id = v7(),
    root = "trips/" + id,
    base = root + "/settlements";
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
  const report = async () =>
    (await request(viewer, root + "/balances", 200)).balances;
  const plan = () => request(viewer, root + "/settlement-suggestions", 200);
  const payment = {
    fromMemberId: b,
    toMemberId: a,
    settledOn: "2027-04-01",
    amountMinor: 500,
    method: "cash",
  };
  const add = (actor, status = 201, body = payment, headers) =>
    request(actor, base, status, "POST", body, headers);
  await add(editor, 422, { ...payment, expectedCurrency: "JPY" });
  await add(other, 404);
  await add(viewer, 403);
  await add(owner, 422, { ...payment, amountMinor: 0 });
  await add(owner, 422, { ...payment, toMemberId: b });
  await add(owner, 422, { ...payment, fromMemberId: v7() });
  const key = { "Idempotency-Key": v7() },
    pending = await add(editor, 201, payment, key);
  assert.deepEqual(await add(editor, 201, payment, key), pending);
  await add(editor, 422, { ...payment, amountMinor: 1 }, key);
  assert.equal(pending.status, "pending");
  assert.equal(
    (await request(owner, root + "/summary", 200)).pendingSettlements,
    1,
  );
  assert.deepEqual(await report(), balances("USD", [a, b, c], []));
  const decide = (actor, row, action, status = 200, version = 1) =>
    request(
      actor,
      base + "/" + row.id + "/" + action,
      status,
      "POST",
      undefined,
      version ? match(version) : {},
    );
  await decide(owner, pending, "confirm", 428, 0);
  await decide(editor, pending, "confirm", 409);
  await decide(viewer, pending, "confirm", 403);
  const receipt = await add(editor, 201, { ...payment, toMemberId: c });
  await decide(viewer, receipt, "cancel", 403);
  assert.equal((await decide(viewer, receipt, "reject")).status, "rejected");
  const confirmed = await decide(owner, pending, "confirm");
  assert.equal(confirmed.status, "confirmed");
  assert.ok(confirmed.confirmedAt);
  await decide(owner, pending, "reject", 409);
  await decide(editor, pending, "cancel", 409, 2);
  assert.deepEqual(await report(), balances("USD", [a, b, c], [], [confirmed]));
  assert.equal(
    (await request(owner, root + "/summary", 200)).openBalance.amountMinor,
    -500,
  );
  assert.deepEqual((await plan()).transfers, [
    {
      fromMemberId: a,
      toMemberId: b,
      amount: { amountMinor: 500, currency: "USD" },
    },
  ]);
  const reverse = await add(editor, 201, {
    ...payment,
    fromMemberId: a,
    toMemberId: b,
  });
  assert.equal(reverse.status, "confirmed");
  assert.deepEqual((await plan()).transfers, []);
  await decide(owner, await add(editor), "reject");
  await decide(editor, await add(editor), "cancel");
  const toViewer = await add(editor, 201, { ...payment, toMemberId: c });
  await decide(owner, toViewer, "confirm", 409);
  await decide(owner, toViewer, "cancel");
  assert.deepEqual((await plan()).transfers, []);
  await assert.rejects(
    pool.query("UPDATE settlements SET amount_minor=1 WHERE id=$1", [
      confirmed.id,
    ]),
    { code: "23514" },
  );
  const { connect } = await import("../../mobile/test/db.mjs");
  const { synchronize } = await import("../../mobile/src/sync.ts");
  const local = connect(":memory:", editor.user.id, v7());
  let lost = true;
  const sync = () =>
    synchronize(
      local.store,
      async (path, body) => {
        const reply = await request(
          editor,
          path,
          200,
          body ? "POST" : "GET",
          body,
        );
        if (lost && path === "sync/push") {
          lost = false;
          throw Error("dropped");
        }
        return reply;
      },
      () => {},
      true,
    );
  await sync();
  const queued = local.store.pay(id, payment, "USD");
  await assert.rejects(sync(), /dropped/);
  await sync();
  const saved = local.store.settlements(id).find((p) => p.id === queued);
  assert.equal(saved.pending, false);
  assert.equal(saved.status, "pending");
  local.store.decide(id, saved, "cancel");
  await decide(owner, saved, "confirm");
  await sync();
  assert.equal(
    local.store.settlements(id).find((p) => p.id === queued).status,
    "confirmed",
  );
  assert.equal(local.store.failures()[0].error_code, "VERSION_CONFLICT");
  assert.deepEqual(
    await report(),
    balances("USD", [a, b, c], [], local.store.settlements(id)),
  );
  assert.equal((await request(owner, base, 200)).data.length, 7);
  const contested = await add(editor);
  const outcomes = await Promise.all([
    decide(owner, contested, "confirm", [200, 409]),
    decide(editor, contested, "cancel", [200, 409]),
  ]);
  assert.equal(outcomes.filter((r) => r.version === 2).length, 1);
  assert.equal(outcomes.filter((r) => r.code === "VERSION_CONFLICT").length, 1);
  const history = [];
  let cursor = null;
  do {
    const page = await request(
      owner,
      base +
        "?limit=2" +
        (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""),
      200,
    );
    history.push(...page.data);
    cursor = page.page.nextCursor;
  } while (cursor && history.length < 8);
  assert.equal(new Set(history.map((p) => p.id)).size, 8);
  assert.deepEqual(await report(), balances("USD", [a, b, c], [], history));
  assert.equal(
    (
      await pool.query(
        "SELECT count(*)::int n FROM audit_events WHERE entity_id=$1",
        [contested.id],
      )
    ).rows[0].n,
    2,
  );
  await request(owner, root, 409, "PATCH", { baseCurrency: "EUR" }, match(1));
  await request(owner, root + "/archive", 200, "POST");
  await add(editor, 409);
  await decide(viewer, receipt, "confirm", 409);
  await request(owner, root + "/unarchive", 200, "POST");
  const direct = await add(editor, 201, { ...payment, toMemberId: c });
  const op = {
    opId: v7(),
    entityType: "settlement",
    entityId: direct.id,
    tripId: id,
    action: "update",
    baseVersion: 1,
    patch: { decision: "confirm" },
    clientCreatedAt: new Date().toISOString(),
  };
  const push = async () =>
    (
      await request(viewer, "sync/push", 200, "POST", {
        deviceId: v7(),
        operations: [op],
      })
    ).results[0];
  assert.equal((await push()).status, "applied");
  assert.equal((await push()).status, "duplicate");
  assert.equal(
    (await request(owner, base, 200)).data.find((p) => p.id === direct.id)
      .status,
    "confirmed",
  );
  await pool.query("UPDATE trip_members SET deleted_at=now() WHERE id=$1", [b]);
  await sync();
  assert.deepEqual(local.store.settlements(id), []);
  await request(editor, base, 404);
  await request(editor, root + "/settlement-suggestions", 404);
  local.db.close();
};
