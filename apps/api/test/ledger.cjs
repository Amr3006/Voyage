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
  // Isolate the synthetic IP window from the preceding multi-client sync journeys.
  await pool.query("TRUNCATE identity_limits");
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
  assert.equal(
    audit.rows.filter((row) => row.action === "member.remove").length,
    1,
  );
  assert.equal(audit.rowCount, 8);
  // A former payer cannot receive new charges. Explicit reassignment is required.
  await request(owner, url, 422, "PATCH", { notes: "Former payer" }, match(7));
  const reassigned = await request(
    owner,
    url,
    200,
    "PATCH",
    {
      paidByMemberId: a,
      splitMethod: "exact",
      splits: [
        { memberId: a, amountMinor: 4000 },
        { memberId: c, amountMinor: 6000 },
      ],
    },
    match(7),
  );
  assert.deepEqual(await report(), balances("USD", [a, c], [reassigned]));
  await request(owner, url, 204, "DELETE", null, match(8));
  await request(owner, url + "/restore", 409, "POST", undefined, match(8));
  await pool.query(
    "UPDATE expenses SET deleted_at=now()-interval '31 days' WHERE id=$1",
    [saved.id],
  );
  await request(owner, url + "/restore", 404, "POST", undefined, match(9));
  assert.ok((await report()).every((r) => r.paid.amountMinor === 0));
  // Start the load case with a fresh IP window in the isolated test schema.
  await pool.query("TRUNCATE identity_limits");
  // Independent users race for one remaining slot on a new trip.
  const full = v7(),
    base = "trips/" + full;
  await request(owner, "trips", 201, "POST", {
    ...trip,
    id: full,
    baseCurrency: "USD",
  });
  const [payer] = (await request(owner, base + "/members", 200)).data;
  await pool.query(
    "INSERT INTO trip_members(id,trip_id,user_id,display_name,role) VALUES($1,$2,$3,'Other editor','editor')",
    [v7(), full, editor.user.id],
  );
  await pool.query(
    `WITH seeded AS (
    INSERT INTO expenses(trip_id,title,amount_minor,base_amount_minor,currency,paid_by_member_id,expense_date,split_method,created_by)
    SELECT $1,'Seed',1,1,'USD',$2,'2090-03-19','equal',$3 FROM generate_series(1,4999) RETURNING id)
    INSERT INTO expense_splits(expense_id,member_id,share_minor,base_share_minor) SELECT id,$2,1,1 FROM seeded`,
    [full, payer.id, owner.user.id],
  );
  const race = await Promise.all(
    [owner, editor].map((actor) =>
      request(actor, base + "/expenses", [201, 422], "POST", {
        ...input,
        id: v7(),
        paidByMemberId: payer.id,
        splitMethod: "shares",
        splits: [{ memberId: payer.id, shares: 3 }],
      }),
    ),
  );
  assert.equal(race.filter((r) => r.version === 1).length, 1);
  assert.equal(race.filter((r) => r.code === "VALIDATION_FAILED").length, 1);
  assert.match(
    race.find((r) => r.code === "VALIDATION_FAILED").title,
    /5,000 expenses/,
  );
  const timings = [];
  let totals;
  for (let i = 0; i < 5; i++) {
    const start = performance.now();
    totals = await request(owner, base + "/balances", 200);
    timings.push(Math.round(performance.now() - start));
    assert.equal(
      totals.balances.reduce((n, b) => n + b.net.amountMinor, 0),
      0,
    );
  }
  console.log("5000 expense balance reads ms", timings);
  assert.equal(
    totals.balances.find((r) => r.memberId === payer.id).paid.amountMinor,
    14999,
  );
  assert.equal(
    (
      await pool.query(
        "SELECT count(*)::int n FROM audit_events WHERE trip_id=$1",
        [full],
      )
    ).rows[0].n,
    1,
  );
  const idsSeen = new Set();
  let cursor = null;
  do {
    const page = await request(
      owner,
      base +
        "/expenses?limit=100" +
        (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""),
      200,
    );
    page.data.forEach((e) => idsSeen.add(e.id));
    cursor = page.page.nextCursor;
  } while (cursor && idsSeen.size < 5000);
  assert.equal(cursor, null);
  assert.equal(idsSeen.size, 5000);
  const fxTrip = v7();
  await request(owner, "trips", 201, "POST", {
    ...trip,
    id: fxTrip,
    baseCurrency: "USD",
  });
  const fxPayer = (await request(owner, "trips/" + fxTrip + "/members", 200))
    .data[0].id;
  await request(owner, "fx/rates?base=JPY&quote=USD", 503);
  const foreign = {
    ...input,
    id: v7(),
    paidByMemberId: fxPayer,
    splits: [{ memberId: fxPayer }],
    amount: { currency: "JPY", amountMinor: 12000 },
    fxRate: "0.00670000",
    expectedCurrency: "USD",
  };
  const path = "trips/" + fxTrip + "/expenses";
  await request(owner, path, 422, "POST", {
    ...foreign,
    expectedCurrency: "EUR",
  });
  const yen = await request(owner, path, 201, "POST", foreign);
  assert.deepEqual(yen.baseAmount, { currency: "USD", amountMinor: 8040 });
  assert.equal(yen.splits[0].baseShareMinor, 8040);
  assert.equal(yen.fxRate, foreign.fxRate);
  assert.equal(
    (
      await request(
        owner,
        path + "/" + yen.id,
        200,
        "PATCH",
        { fxRate: "0.007", splits: foreign.splits },
        match(1),
      )
    ).baseAmount.amountMinor,
    8400,
  );
  await request(owner, path + "/" + yen.id, 204, "DELETE", null, match(2));
  await request(
    owner,
    "trips/" + fxTrip,
    200,
    "PATCH",
    { baseCurrency: "EUR" },
    match(1),
  );
  await request(
    owner,
    path + "/" + yen.id + "/restore",
    422,
    "POST",
    undefined,
    match(3),
  );
  await pool.query(
    "INSERT INTO fx_rates VALUES('JPY','USD','2090-03-20',0.0067,'synthetic')",
  );
  const quote = await request(
    owner,
    "fx/rates?base=JPY&quote=USD&date=2090-03-20",
    200,
  );
  assert.equal(quote.rate, "0.00670000");
};
