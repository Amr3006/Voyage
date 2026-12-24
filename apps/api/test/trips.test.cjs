const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomBytes, generateKeyPairSync } = require("node:crypto");
const { readFileSync } = require("node:fs");
const { NestFactory } = require("@nestjs/core");
const { Pool } = require("pg");
const { v7 } = require("uuid");
const { can } = require("@voyage/permissions");
const { AppModule } = require("../dist/app");
const { Delivery } = require("../dist/modules/identity/mail");
const { Database } = require("../dist/modules/identity/database");
const { Retention } = require("../dist/modules/trips/mutations");
const { validateRange } = require("../dist/modules/trips/validation");
const { parse } = require("yaml");
const Ajv = require("ajv/dist/2020");
const addFormats = require("ajv-formats");

test("TC-MEM-001.1: shared policy defaults to deny", () => {
  for (const [role, count] of Object.entries({
    owner: 7,
    editor: 4,
    viewer: 3,
    unknown: 0,
  })) {
    [
      "trip.read",
      "members.list",
      "summary",
      "trip.update",
      "trip.delete",
      "trip.archive",
      "trip.unarchive",
      "unknown",
    ].forEach((action, i) => assert.equal(can(role, action), i < count));
  }
});
test("TC-TRP-001.1: leap day and span limit", () => {
  validateRange({ startDate: "2024-02-29", endDate: "2024-08-27" });
  assert.throws(() =>
    validateRange({ startDate: "2024-02-29", endDate: "2024-08-28" }),
  );
});
test(
  "S2 trip lifecycle, permissions and concurrency",
  { skip: !process.env.TEST_DATABASE_URL },
  async (t) => {
    const spec = parse(readFileSync("../../docs/03-api/openapi.yaml", "utf8"));
    const ajv = new Ajv({ strict: false });
    addFormats(ajv);
    const base = new Pool({ connectionString: process.env.TEST_DATABASE_URL });
    const schema = "trips_" + randomBytes(8).toString("hex");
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
    try {
      for (const file of ["001_identity", "002_trips", "003_collaboration"])
        await pool.query(readFileSync("sql/" + file + ".sql", "utf8"));
      await app.listen(0, "127.0.0.1");
      app.get(Delivery).onModuleDestroy();
      const origin = await app.getUrl();
      t.mock.method(console, "info", () => {});
      async function request(
        actor,
        path,
        status,
        method = "GET",
        body,
        headers = {},
      ) {
        const res = await fetch(origin + "/v1/" + path, {
          method,
          headers: {
            ...(actor && { Authorization: "Bearer " + actor.accessToken }),
            "Content-Type": "application/json",
            ...headers,
          },
          body: body && JSON.stringify(body),
        });
        assert.equal(
          res.status,
          status,
          method + " " + path + " returned " + res.status,
        );
        if (status === 204) return;
        const value = await res.json();
        const route =
          "/" +
          path
            .split("?")[0]
            .replace(/^trips\/[0-9a-f-]{36}/, "trips/{tripId}")
            .replace(/members\/[a-f0-9-]{36}/, "members/{memberId}")
            .replace(/^invitations\/[^/]+/, "invitations/{token}");
        const shape =
          status >= 400
            ? spec.components.schemas.Problem
            : spec.paths[route][method.toLowerCase()].responses[status]
                ?.content?.["application/json"].schema;
        assert.ok(shape, route);
        if (shape) {
          const check = ajv.compile({ ...shape, components: spec.components });
          assert.ok(check(value), JSON.stringify(check.errors));
        }
        if (value.myRole)
          assert.equal(res.headers.get("etag"), '"' + value.version + '"');
        return value;
      }
      const signup = (name) =>
        request(null, "auth/register", 201, "POST", {
          email: name + "@example.test",
          password: "On a cold winter day!",
          displayName: name,
          platform: "web",
        });
      const owner = await signup("Mira"),
        editor = await signup("Sam"),
        viewer = await signup("Ivy"),
        other = await signup("Lee");
      const trip = {
        id: v7(),
        title: "Spring in Kyoto",
        destinationName: "Kyoto, Japan",
        startDate: "2090-03-20",
        endDate: "2090-03-29",
        timezone: "Asia/Tokyo",
        baseCurrency: "JPY",
      };
      const path = "trips/" + trip.id;
      const create = (body, code = 201, h) =>
        request(owner, "trips", code, "POST", body, h);
      const match = (n) => ({ "If-Match": '"' + n + '"' });
      await request(null, "trips", 401);
      for (const bad of [
        { startDate: "2090-02-29" },
        { baseCurrency: "ZZZ" },
        { timezone: "Unknown/City" },
        { destinationLat: 1 },
        { title: " " },
      ])
        await create({ ...trip, ...bad }, 422);
      const key = { "Idempotency-Key": v7() };
      const a = await create(trip, 201, key);
      assert.equal(a.myRole, "owner");
      assert.equal(a.memberCount, 1);
      assert.deepEqual(await create(trip, 201, key), a);
      assert.equal(
        (await create({ ...trip, title: "Reused" }, 422, key)).code,
        "IDEMPOTENCY_KEY_REUSED",
      );
      assert.deepEqual(await create(trip, 200), a);
      const { trip: detail } = await request(owner, path + "/summary", 200);
      assert.deepEqual(detail, a);
      const people = await request(owner, path + "/members", 200);
      assert.equal(people.data.length, 1);
      assert.equal(people.data[0].role, "owner");
      await assert.rejects(
        pool.query("UPDATE trip_members SET role='viewer' WHERE trip_id=$1", [
          a.id,
        ]),
        { code: "23514" },
      );
      for (const [who, role] of [
        [viewer, "viewer"],
        [editor, "editor"],
      ])
        await pool.query(
          "INSERT INTO trip_members(trip_id,user_id,display_name,role) VALUES ($1,$2,$3,$4)",
          [a.id, who.user.id, "Old", role],
        );
      await pool.query(
        "INSERT INTO trip_members(trip_id,kind,display_name,role) VALUES ($1,'placeholder','Guest','viewer')",
        [a.id],
      );
      const members = (await request(viewer, path + "/members", 200)).data;
      assert.ok(members.some((m) => m.kind === "placeholder" && !m.userId));
      assert.ok(members.some((m) => m.displayName === "Sam" && !m.email));
      for (const actor of [other, viewer, editor]) {
        const visible = actor !== other;
        for (const suffix of ["", "/members", "/summary"])
          await request(actor, path + suffix, visible ? 200 : 404);
        for (const suffix of ["/archive", "/unarchive"])
          await request(actor, path + suffix, visible ? 403 : 404, "POST");
        await request(
          actor,
          path,
          visible ? 403 : 404,
          "DELETE",
          null,
          match(1),
        );
        if (actor !== editor)
          await request(
            actor,
            path,
            visible ? 403 : 404,
            "PATCH",
            { title: "Unauthorized" },
            match(1),
          );
      }
      assert.equal((await request(other, "trips", 200)).data.length, 0);
      await request(owner, path, 428, "PATCH", { title: "Missing tag" });
      await pool.query(
        "INSERT INTO itinerary_items(trip_id,day_date,position,title,created_by) VALUES ($1,'2090-03-28','a','Temple',$2)",
        [a.id, owner.user.id],
      );
      await request(
        editor,
        path,
        200,
        "PATCH",
        { endDate: "2090-03-22" },
        match(1),
      );
      assert.equal(
        (await request(owner, path + "/summary", 200)).unscheduledCount,
        1,
      );
      const stale = await request(
        owner,
        path,
        409,
        "PATCH",
        { title: "Stale" },
        match(1),
      );
      assert.equal(stale.code, "VERSION_CONFLICT");
      assert.equal(stale.current.version, 2);
      await request(
        owner,
        path,
        200,
        "PATCH",
        { startDate: trip.startDate, endDate: trip.endDate },
        { ...match(2), "X-Voyage-Undo-Dates": "1" },
      );
      assert.equal(
        (await request(owner, path + "/summary", 200)).unscheduledCount,
        0,
      );
      const today = new Date().toISOString().slice(0, 10);
      for (const [title, date] of [
        ["Past", "2000-01-01"],
        ["Today", today],
      ])
        await create({
          ...trip,
          id: v7(),
          title,
          timezone: "UTC",
          startDate: date,
          endDate: date,
        });
      for (const bucket of ["past", "ongoing", "upcoming"])
        assert.equal(
          (await request(owner, "trips?bucket=" + bucket, 200)).data.length,
          1,
        );
      const first = await request(owner, "trips?q=japan&limit=2", 200);
      assert.equal(first.data.length, 2);
      const next = "trips?q=japan&cursor=" + first.page.nextCursor;
      assert.equal((await request(owner, next, 200)).data.length, 1);
      await request(owner, next + "x", 422);
      await request(other, next, 422);
      assert.equal(
        (await request(owner, "trips?q=SPRING", 200)).data.length,
        1,
      );
      await t.test(
        "TC-INV-001.1 TC-INV-003.1 TC-INV-004.1 TC-INV-005.1 verified single-use invitations",
        async () => {
          const invites = path + "/invitations";
          const input = {
            kind: "email",
            email: "LEE@example.test",
            role: "viewer",
          };
          await request(editor, invites, 403, "POST", input);
          const headers = { "Idempotency-Key": v7() };
          const invite = await request(
            owner,
            invites,
            201,
            "POST",
            input,
            headers,
          );
          assert.deepEqual(
            await request(owner, invites, 201, "POST", input, headers),
            invite,
          );
          assert.equal((await request(owner, invites, 200)).data.length, 1);
          const link = (id) =>
            "invitations/" +
            require("../dist/modules/identity/security").mailToken(
              "invite:" + id,
            );
          assert.equal(
            (await request(null, link(invite.id), 200)).requiresEmail,
            "l***@example.test",
          );
          await request(other, link(invite.id) + "/accept", 403, "POST");
          await pool.query("UPDATE users SET email_verified_at=now()");
          assert.equal(
            (await request(other, "users/me/invitations", 200)).data.length,
            1,
          );
          assert.equal(
            (await request(editor, link(invite.id) + "/accept", 403, "POST"))
              .code,
            "INVITATION_EMAIL_MISMATCH",
          );
          await request(owner, invites + "/" + invite.id, 204, "DELETE");
          await request(other, link(invite.id) + "/accept", 410, "POST");
          const issue = async () =>
            link((await request(owner, invites, 201, "POST", input)).id);
          const declined = await issue();
          await request(other, declined + "/decline", 204, "POST");
          await request(null, declined, 410);
          const accept = (await issue()) + "/accept";
          const results = await Promise.all(
            [1, 2].map(() =>
              fetch(origin + "/v1/" + accept, {
                method: "POST",
                headers: { authorization: "Bearer " + other.accessToken },
              }),
            ),
          );
          assert.deepEqual(results.map((r) => r.status).sort(), [200, 410]);
          const { member } = await results.find((r) => r.ok).json();
          const route = path + "/members/" + member.id;
          await request(
            owner,
            route,
            409,
            "PATCH",
            { role: "editor" },
            match(2),
          );
          await request(
            owner,
            route,
            200,
            "PATCH",
            { role: "editor" },
            match(1),
          );
          await request(owner, path + "/leave", 409, "POST");
          const transfer = path + "/transfer-ownership";
          await request(owner, transfer, 200, "POST", {
            newOwnerMemberId: member.id,
          });
          await request(owner, invites, 403);
          await request(other, transfer, 200, "POST", {
            newOwnerMemberId: people.data[0].id,
          });
          await request(owner, route, 204, "DELETE");
          await request(other, path, 404);
          assert.equal(
            (
              await pool.query(
                "SELECT id FROM trip_members WHERE id=$1 AND deleted_at IS NOT NULL",
                [member.id],
              )
            ).rowCount,
            1,
          );
          await request(other, (await issue()) + "/accept", 200, "POST");
          await request(other, path + "/leave", 204, "POST");
          await request(other, path, 404);
        },
      );
      const archived = await request(owner, path + "/archive", 200, "POST");
      assert.equal(
        (await request(owner, "trips?bucket=archived", 200)).data.length,
        1,
      );
      assert.equal(
        (
          await request(
            editor,
            path,
            409,
            "PATCH",
            { title: "Locked" },
            match(archived.version),
          )
        ).code,
        "TRIP_ARCHIVED",
      );
      const restored = await request(owner, path + "/unarchive", 200, "POST");
      await request(owner, path, 204, "DELETE", null, match(restored.version));
      await request(owner, path, 404);
      await app.get(Retention).purge();
      const log = await pool.query(
        "SELECT seq::int FROM change_log WHERE trip_id=$1 ORDER BY seq",
        [a.id],
      );
      assert.ok(log.rowCount > 6);
      log.rows.forEach(({ seq }, i) => assert.equal(seq, i + 1));
      await pool.query(
        "UPDATE trips SET deleted_at=now()-interval '31 days' WHERE id=$1",
        [a.id],
      );
      await app.get(Retention).purge();
      assert.equal(
        (await pool.query("SELECT * FROM trips WHERE id=$1", [a.id])).rowCount,
        0,
      );
    } finally {
      await app.close();
    }
  },
);
