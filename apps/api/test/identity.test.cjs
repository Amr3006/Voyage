const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { generateKeyPairSync, randomBytes, randomUUID } = require("node:crypto");
const { Pool } = require("pg");
const { NestFactory } = require("@nestjs/core");
const { AppModule } = require("../dist/app");
const { MailPort, Delivery } = require("../dist/modules/identity/mail");
const { Database } = require("../dist/modules/identity/database");
const { parse } = require("yaml");
const Ajv = require("ajv/dist/2020");
const addFormats = require("ajv-formats");

test(
  "S1 identity contracts and security",
  { skip: !process.env.TEST_DATABASE_URL },
  async (t) => {
    const spec = parse(readFileSync("../../docs/03-api/openapi.yaml", "utf8"));
    const ajv = new Ajv({ strict: false });
    addFormats(ajv);
    const base = new Pool({ connectionString: process.env.TEST_DATABASE_URL });
    const schema = "test_" + randomBytes(8).toString("hex");
    await base.query("CREATE EXTENSION IF NOT EXISTS citext");
    await base.query("CREATE SCHEMA " + schema);
    t.after(async () => {
      await base.query("DROP SCHEMA " + schema + " CASCADE");
      await base.end();
    });
    const url = new URL(process.env.TEST_DATABASE_URL);
    url.searchParams.set("options", "-c search_path=" + schema + ",public");
    process.env.DATABASE_URL = url.href;
    process.env.JWT_PRIVATE_KEY = Buffer.from(
      generateKeyPairSync("ed25519").privateKey.export({
        type: "pkcs8",
        format: "pem",
      }),
    ).toString("base64");
    process.env.MAIL_TOKEN_KEY = randomBytes(32).toString("hex");
    const app = await NestFactory.create(AppModule, { logger: false });
    const pool = app.get(Database).pool;
    await pool.query(readFileSync("sql/001_identity.sql", "utf8"));
    await pool.query(readFileSync("sql/002_trips.sql", "utf8"));
    await pool.query(readFileSync("sql/003_collaboration.sql", "utf8"));
    for (const file of [
      "004_planner",
      "005_sync",
      "006_ledger",
      "007_settlements",
      "008_fx",
      "009_planning",
      "010_expense_base",
      "011_ai",
      "012_assistant",
      "013_generation",
    ])
      await pool.query(readFileSync("sql/" + file + ".sql", "utf8"));
    const messages = [];
    app.get(MailPort).send = async (to, action, token) =>
      messages.push({ to, action, token });
    await app.listen(0, "127.0.0.1");
    const delivery = app.get(Delivery);
    delivery.onModuleDestroy();
    const origin = await app.getUrl();
    const logs = [];
    for (const name of ["info", "error", "warn", "log"])
      t.mock.method(console, name, (...args) =>
        logs.push(JSON.stringify(args)),
      );
    try {
      async function call(
        path,
        status,
        body,
        bearer,
        headers = {},
        method = body ? "POST" : "GET",
      ) {
        const response = await fetch(origin + "/v1/" + path, {
          method,
          headers: {
            "Content-Type": "application/json",
            ...(bearer && { Authorization: "Bearer " + bearer }),
            ...headers,
          },
          body: body && JSON.stringify(body),
        });
        const raw = await response.text();
        assert.equal(
          response.status,
          status,
          path +
            " " +
            response.status +
            " " +
            (status < 400 && response.status >= 400 ? raw : ""),
        );
        const data = raw ? JSON.parse(raw) : {};
        const route =
          "/" +
          path
            .replace(/(oauth|identities)\/google/, "$1/{provider}")
            .replace(/sessions\/.+/, "sessions/{sessionId}");
        const expected =
          spec.paths[route][method.toLowerCase()].responses[status];
        assert.ok(expected, route);
        const shape =
          status >= 400
            ? spec.components.schemas.Problem
            : expected.content?.["application/json"].schema;
        if (shape) {
          const check = ajv.compile({ ...shape, components: spec.components });
          assert.ok(check(data), JSON.stringify(check.errors));
        } else assert.equal(raw, "");
        if (status >= 400)
          assert.match(
            response.headers.get("content-type"),
            /^application\/problem\+json/,
          );
        if (status === 429)
          assert.ok(Number(response.headers.get("retry-after")) > 0);
        return { ...data, cookie: response.headers.get("set-cookie") };
      }
      const config = await call("meta/config", 200);
      const { currencies } = await import("../../mobile/src/currencies.ts");
      for (const code of currencies)
        assert.ok(
          config.currencies.some((c) => c.code === code),
          code,
        );
      for (const [code, exponent] of [
        ["JPY", 0],
        ["USD", 2],
        ["KWD", 3],
      ]) {
        assert.equal(
          config.currencies.find((c) => c.code === code).exponent,
          exponent,
        );
      }
      const creds = {
        email: "Alex@example.test",
        password: "Island tram!",
        platform: "ios",
        deviceId: randomUUID(),
      };
      const reg = { ...creds, displayName: "Alex" };
      const sign = () => call("auth/login", 200, creds);
      const refresh = (refreshToken, status = 200) =>
        call("auth/refresh", status, { refreshToken });
      const me = (a, status = 200) =>
        call("users/me", status, null, a.accessToken);
      await call("auth/register", 422, { ...reg, password: "alex at home" });
      for (const password of ["OceanTrail7", "Ocean    Bay", "z".repeat(129)]) {
        await call("auth/register", 422, { ...reg, password });
      }
      const a = await call("auth/register", 201, reg);
      assert.equal(a.user.email, "alex@example.test");
      assert.equal(a.user.emailVerified, false);
      await call("auth/register", 409, reg);
      assert.match(
        (await pool.query("SELECT password_hash FROM users")).rows[0]
          .password_hash,
        /^\$argon2id/,
      );
      await delivery.deliver();
      const expired = messages.pop().token;
      await pool.query(
        "UPDATE auth_tokens SET expires_at=now()-interval '1 minute'",
      );
      await call("auth/verify-email", 422, { token: expired });
      await call("auth/verify-email/resend", 202, {}, a.accessToken);
      await delivery.deliver();
      const verify = { token: messages.pop().token };
      assert.ok((await call("auth/verify-email", 200, verify)).emailVerified);
      await call("auth/verify-email", 422, verify);
      await require("./google.cjs")(t, call, a, pool, app.get(Database));
      await me({ accessToken: a.accessToken + "bad" }, 401);
      const { createPrivateKey, createPublicKey } = require("node:crypto");
      const { SignJWT, decodeJwt } = require("jose");
      const pem = Buffer.from(process.env.JWT_PRIVATE_KEY, "base64");
      const privateKey = createPrivateKey(pem);
      const claims = decodeJwt(a.accessToken);
      for (const overrides of [{ aud: "other" }, { exp: 1 }]) {
        const accessToken = await new SignJWT({ ...claims, ...overrides })
          .setProtectedHeader({ alg: "EdDSA", kid: "v1" })
          .sign(privateKey);
        await me({ accessToken }, 401);
      }
      process.env.JWT_PREVIOUS_PUBLIC_KEY = Buffer.from(
        createPublicKey(privateKey).export({ type: "spki", format: "pem" }),
      ).toString("base64");
      process.env.JWT_PREVIOUS_KID = "v1";
      process.env.JWT_KID = "v2";
      process.env.JWT_PRIVATE_KEY = Buffer.from(
        generateKeyPairSync("ed25519").privateKey.export({
          type: "pkcs8",
          format: "pem",
        }),
      ).toString("base64");
      process.env.JWT_PREVIOUS_UNTIL = new Date(0).toISOString();
      await me(a, 401);
      process.env.JWT_PREVIOUS_UNTIL = new Date(
        Date.now() + 86400000,
      ).toISOString();
      await me(a);
      const updated = await call(
        "users/me",
        200,
        { displayName: "Ali", timezone: "Africa/Cairo" },
        a.accessToken,
        {},
        "PATCH",
      );
      assert.equal(updated.displayName, "Ali");
      await call(
        "users/me",
        422,
        { email: "change@example.test" },
        a.accessToken,
        {},
        "PATCH",
      );
      const b = await sign();
      const rotated = await refresh(a.refreshToken);
      await refresh(a.refreshToken, 401);
      await refresh(rotated.refreshToken, 401);
      await me(rotated, 401);
      assert.equal(
        (await call("auth/sessions", 200, null, b.accessToken)).data.length,
        1,
      );
      const c = await sign();
      const race = await Promise.all(
        [1, 2].map(() =>
          fetch(origin + "/v1/auth/refresh", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ refreshToken: c.refreshToken }),
          }),
        ),
      );
      assert.deepEqual(race.map((r) => r.status).sort(), [200, 401]);
      await refresh((await race.find((r) => r.ok).json()).refreshToken, 401);
      const web = await call("auth/login", 200, {
        ...creds,
        platform: "web",
        deviceId: undefined,
      });
      assert.equal(web.refreshToken, undefined);
      for (const flag of [
        "HttpOnly",
        "Secure",
        "SameSite=Lax",
        "Path=/api/auth",
      ])
        assert.ok(web.cookie.includes(flag));
      const cookie = web.cookie.split(";")[0];
      await call("auth/refresh", 403, {}, null, { cookie });
      const csrf = { origin: "http://localhost:3001", "X-Voyage-CSRF": "1" };
      const next = await call("auth/refresh", 200, {}, null, {
        cookie,
        ...csrf,
      });
      await call("auth/logout", 204, {}, null, {
        cookie: next.cookie.split(";")[0],
        ...csrf,
      });
      await me(next, 401);
      await call("auth/password/forgot", 202, { email: "absent@example.test" });
      await call("auth/password/forgot", 202, { email: creds.email });
      await delivery.deliver();
      const reset = {
        token: messages.pop().token,
        newPassword: "Winding road 687!",
      };
      await call("auth/password/reset", 422, {
        ...reset,
        newPassword: "OceanTrail7",
      });
      await call("auth/password/reset", 204, reset);
      await call("auth/password/reset", 422, reset);
      await me(b, 401);
      await refresh(b.refreshToken, 401);
      creds.password = reset.newPassword;
      const d = await sign();
      const e = await sign();
      const sessions = await call("auth/sessions", 200, null, d.accessToken);
      await call(
        "auth/sessions/" + sessions.data.find((s) => !s.current).id,
        204,
        null,
        d.accessToken,
        {},
        "DELETE",
      );
      await me(e, 401);
      await call("auth/logout-all", 204, {}, d.accessToken);
      await me(d, 401);
      await pool.query("TRUNCATE identity_limits");
      if (process.env.AUDIT_TIMING === "1") {
        // Compare equivalent first attempts with no enrollment or throttle state changes between pairs.
        const sample = [[], []];
        for (let i = 0; i < 14; i++) {
          for (const kind of [i % 2, 1 - (i % 2)]) {
            const start = performance.now();
            await call("auth/login", 401, {
              ...creds,
              email: kind ? creds.email : "absent@example.test",
              password: "incorrect",
            });
            if (i >= 2) sample[kind].push(performance.now() - start);
          }
          await pool.query("TRUNCATE identity_limits");
        }
        for (const [index, values] of sample.entries()) {
          values.sort((a, b) => a - b);
          t.diagnostic(
            (index ? "Known" : "Unknown") +
              " email first failure, n=12 median ms " +
              ((values[5] + values[6]) / 2).toFixed(1),
          );
        }
      }
      const unknown = await call("auth/login", 401, {
        ...creds,
        email: "absent@example.test",
      });
      for (let i = 0; i < 5; i++) {
        const wrong = await call("auth/login", 401, {
          ...creds,
          password: "incorrect",
        });
        assert.equal(wrong.title, unknown.title);
        assert.equal(wrong.code, unknown.code);
      }
      await call("auth/login", 429, creds);
      await pool.query(
        "UPDATE identity_limits SET until_at=now()-interval '1 minute'",
      );
      const recovered = await sign();
      await pool.query(
        "UPDATE refresh_tokens SET expires_at=now()-interval '1 minute'",
      );
      await me(recovered, 401);
      await refresh(recovered.refreshToken, 401);
      for (const secret of [
        reg.email,
        reg.password,
        a.accessToken,
        a.refreshToken,
        verify.token,
        reset.token,
        reset.newPassword,
        cookie,
      ])
        assert.ok(!logs.join("").toLowerCase().includes(secret.toLowerCase()));
    } finally {
      await app.close();
    }
  },
);
