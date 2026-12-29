const assert = require("node:assert/strict");
const { randomUUID, generateKeyPairSync } = require("node:crypto");
const { SignJWT, createLocalJWKSet } = require("jose");

module.exports = async function googleChecks(t, call, account, pool, database) {
  const provider = require("../dist/modules/identity/google");
  const verify = provider.google;
  const { publicKey, privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
  });
  const keys = createLocalJWKSet({
    keys: [publicKey.export({ format: "jwk" })],
  });
  const mock = t.mock.method(provider, "google", (raw) => verify(raw, keys));
  process.env.GOOGLE_IOS_CLIENT_ID = "fixture";
  const nonce = randomUUID();
  async function credential(overrides = {}) {
    const idToken = await new SignJWT({
      sub: "google-1",
      email: account.user.email,
      email_verified: true,
      nonce,
      iss: "https://accounts.google.com",
      aud: "fixture",
      exp: Math.floor(Date.now() / 1000) + 300,
      ...overrides,
    })
      .setIssuedAt()
      .setProtectedHeader({ alg: "RS256" })
      .sign(privateKey);
    return { idToken, platform: "ios", deviceId: randomUUID(), nonce };
  }
  const path = "auth/oauth/google";
  const input = await credential();
  process.env.GOOGLE_WEB_CLIENT_ID = "fixture";
  process.env.GOOGLE_WEB_CLIENT_SECRET = "synthetic";
  const web = {
    platform: "web",
    nonce,
    code: "test-code",
    codeVerifier: "v".repeat(43),
    redirectUri: (process.env.WEB_ORIGIN || "http://localhost:3001") + "/",
  };
  const exchange = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://oauth2.googleapis.com/token");
    assert.equal(options.body.get("code_verifier"), web.codeVerifier);
    return Response.json({ id_token: input.idToken });
  });
  try {
    await assert.rejects(
      verify({ ...web, redirectUri: "https://other.invalid/" }, keys),
      { code: "FORBIDDEN" },
    );
    assert.equal((await verify(web, keys)).subject, "google-1");
    assert.equal(exchange.mock.callCount(), 1);
  } finally {
    exchange.mock.restore();
  }
  for (const bad of [
    { aud: "other" },
    { exp: 1 },
    { nonce: "wrong" },
    { email_verified: false },
    { iss: "other" },
  ])
    await call(path, 401, await credential(bad));
  await call(path, 401, {
    ...input,
    idToken: input.idToken.split(".").slice(0, 2).join(".") + ".AAAA",
  });
  assert.equal((await call(path, 409, input)).code, "LINK_REQUIRED");
  await call(
    path + "/link",
    403,
    await credential({ email: "mismatch@example.test" }),
    account.accessToken,
  );
  await assert.rejects(verify(await credential({ azp: "other" }), keys), {
    code: "UNAUTHENTICATED",
  });
  await assert.rejects(
    verify(await credential({ aud: ["fixture", "other"] }), keys),
    { code: "UNAUTHENTICATED" },
  );
  const linked = await call(path + "/link", 200, input, account.accessToken);
  assert.deepEqual(linked.linkedProviders, ["google"]);
  await call(
    "auth/identities/google",
    204,
    null,
    account.accessToken,
    {},
    "DELETE",
  );
  const fresh = await credential({
    nonce: randomUUID(),
    sub: "google-2",
    email: "new@example.test",
  });
  fresh.nonce = JSON.parse(
    Buffer.from(fresh.idToken.split(".")[1], "base64url"),
  ).nonce;
  const session = await call(path, 200, fresh);
  assert.equal(session.isNewUser, true);
  await call(path, 401, fresh);
  const { Sessions } = require("../dist/modules/identity/sessions");
  const service = new Sessions(database);
  const identity = { ...(await verify(fresh, keys)), nonce: randomUUID() };
  const race = await Promise.allSettled([
    service.provider(identity),
    service.provider(identity),
  ]);
  assert.deepEqual(
    race.map((r) => r.value?.user.id ?? r.reason.code).sort(),
    [session.user.id, "UNAUTHENTICATED"].sort(),
  );
  await call(
    "auth/identities/google",
    403,
    null,
    session.accessToken,
    {},
    "DELETE",
  );
  const solo = randomUUID(),
    shared = randomUUID(),
    departing = randomUUID();
  await database.transaction(async (db) => {
    for (const [trip, owner] of [
      [solo, session.user.id],
      [shared, account.user.id],
    ]) {
      await db.query(
        "INSERT INTO trips(id,title,start_date,end_date,timezone,base_currency,created_by) VALUES($1,'Example',current_date,current_date,'UTC','USD',$2)",
        [trip, owner],
      );
      await db.query(
        "INSERT INTO trip_members(trip_id,user_id,display_name,role) VALUES($1,$2,'Owner','owner')",
        [trip, owner],
      );
    }
    await db.query(
      "INSERT INTO trip_members(id,trip_id,user_id,display_name,role) VALUES($1,$2,$3,'Departing','editor')",
      [departing, shared, session.user.id],
    );
  });
  const deletion = "users/me/deletion";
  const blocked = await call(deletion, 409, {}, account.accessToken);
  assert.deepEqual(blocked.current.blockedByOwnedTrips, [shared]);
  const scheduled = await call(deletion, 202, {}, session.accessToken);
  assert.equal(
    (await call(deletion, 202, {}, session.accessToken)).scheduledFor,
    scheduled.scheduledFor,
  );
  assert.equal(
    (await call(deletion, 200, null, session.accessToken, {}, "DELETE"))
      .deletionScheduledFor,
    null,
  );
  await call(deletion, 202, {}, session.accessToken);
  const { eraseDue } = require("../dist/modules/identity/privacy");
  await database.transaction(eraseDue);
  await call("users/me", 200, null, session.accessToken);
  await pool.query(
    "UPDATE users SET deletion_requested_at=now()-interval '15 days' WHERE id=$1",
    [session.user.id],
  );
  const late = randomUUID();
  await pool.query(
    "INSERT INTO trip_members(id,trip_id,user_id,display_name,role) VALUES($1,$2,$3,'Late','editor')",
    [late, solo, account.user.id],
  );
  await database.transaction(eraseDue);
  assert.equal(
    (
      await pool.query("SELECT 1 FROM devices WHERE user_id=$1", [
        session.user.id,
      ])
    ).rowCount,
    1,
  );
  await pool.query("UPDATE trip_members SET deleted_at=now() WHERE id=$1", [
    late,
  ]);
  await pool.query(
    "INSERT INTO idempotency_keys(user_id,key,method,path,request_hash,response_status,response_body) VALUES($1,'invite-cache','POST',$2,'synthetic',201,$3)",
    [
      account.user.id,
      "/trips/" + shared + "/invitations",
      { email: session.user.email },
    ],
  );
  await call(deletion, 404, null, session.accessToken, {}, "DELETE");
  await database.transaction(eraseDue);
  assert.equal(
    (
      await pool.query(
        "SELECT 1 FROM audit_events WHERE actor_user_id=$1 AND action IN ('account.delete','member.remove','trip.delete')",
        [session.user.id],
      )
    ).rowCount,
    3,
  );
  assert.equal(
    (
      await pool.query(
        "SELECT 1 FROM idempotency_keys WHERE key='invite-cache'",
      )
    ).rowCount,
    0,
  );
  await call("users/me", 401, null, session.accessToken);
  for (const table of [
    "devices",
    "auth_identities",
    "auth_tokens",
    "refresh_tokens",
  ])
    assert.equal(
      (
        await pool.query("SELECT 1 FROM " + table + " WHERE user_id=$1", [
          session.user.id,
        ])
      ).rowCount,
      0,
    );
  assert.equal(
    (await pool.query("SELECT id FROM trips WHERE id=$1", [solo])).rowCount,
    0,
  );
  const former = await pool.query(
    "SELECT display_name,user_id,deleted_at IS NOT NULL AS removed FROM trip_members WHERE id=$1",
    [departing],
  );
  assert.deepEqual(former.rows, [
    { display_name: "Former member", user_id: null, removed: true },
  ]);
  mock.mock.restore();
};
