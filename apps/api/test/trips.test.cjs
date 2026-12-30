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
    owner: 13,
    editor: 8,
    viewer: 4,
    unknown: 0,
  })) {
    [
      "trip.read",
      "members.list",
      "summary",
      "expense.read",
      "planner.write",
      "expense.write",
      "settlement.write",
      "trip.update",
      "members.manage",
      "invitations.manage",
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
    require("../dist/platform/body").configureBody(app);
    const pool = app.get(Database).pool;
    try {
      for (const file of [
        "001_identity",
        "002_trips",
        "003_collaboration",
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
        if (Array.isArray(status)) {
          assert.ok(
            status.includes(res.status),
            method + " " + path + " returned " + res.status,
          );
          status = res.status;
        }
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
            .replace(/\/$/, "")
            .replace(/sync\/trips\/[a-f0-9-]{36}/, "sync/trips/{tripId}")
            .replace(
              /sync\/conflicts\/[a-f0-9-]{36}/,
              "sync/conflicts/{conflictId}",
            )
            .replace(/^trips\/[0-9a-f-]{36}/, "trips/{tripId}")
            .replace(
              /itinerary-items\/[a-f0-9-]{36}/,
              "itinerary-items/{itemId}",
            )
            .replace(
              /notifications\/[a-f0-9-]{36}/,
              "notifications/{notificationId}",
            )
            .replace(
              /ai\/conversations\/[a-f0-9-]{36}/,
              "ai/conversations/{conversationId}",
            )
            .replace(
              /ai\/proposals\/[a-f0-9-]{36}/,
              "ai/proposals/{proposalId}",
            )
            .replace(/notes\/[a-f0-9-]{36}/, "notes/{noteId}")
            .replace(/checklists\/[a-f0-9-]{36}/, "checklists/{checklistId}")
            .replace(/(?<!-)items\/[a-f0-9-]{36}$/, "items/{itemId}")
            .replace(/days\/[0-9-]{10}/, "days/{date}")
            .replace(/settlements\/[a-f0-9-]{36}/, "settlements/{settlementId}")
            .replace(/expenses\/[a-f0-9-]{36}/, "expenses/{expenseId}")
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
        async (t) => {
          const { io } = require("socket.io-client");
          const { once } = require("node:events");
          const connect = (token) =>
            io(origin + "/realtime", {
              auth: { token, deviceId: v7() },
              transports: ["websocket"],
              reconnection: false,
            });
          const bad = connect("invalid");
          const [failure] = await once(bad, "connect_error", {
            signal: AbortSignal.timeout(2000),
          });
          assert.equal(failure.data.code, "UNAUTHENTICATED");
          bad.close();
          const { SignJWT } = require("jose");
          const expiredAccess = await new SignJWT({ sid: v7() })
            .setProtectedHeader({ alg: "EdDSA", kid: "v1" })
            .setIssuer("voyage")
            .setSubject(other.user.id)
            .setAudience("voyage-api")
            .setIssuedAt()
            .setExpirationTime(Math.floor(Date.now() / 1000) - 1)
            .sign(
              require("node:crypto").createPrivateKey(
                Buffer.from(process.env.JWT_PRIVATE_KEY, "base64"),
              ),
            );
          const stale = connect(expiredAccess);
          const [expiredError] = await once(stale, "connect_error", {
            signal: AbortSignal.timeout(2000),
          });
          assert.equal(expiredError.data.code, "TOKEN_EXPIRED");
          stale.close();
          const socket = connect(other.accessToken);
          t.after(() => socket.close());
          await once(socket, "connect", { signal: AbortSignal.timeout(2000) });
          const join = () =>
            socket.timeout(1500).emitWithAck("trip:join", { tripId: a.id });
          assert.deepEqual(await join(), { ok: false, code: "NOT_FOUND" });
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
          const expired = await issue();
          await pool.query(
            "UPDATE invitations SET expires_at=now() WHERE status='pending'",
          );
          await request(null, expired, 410);
          await request(null, "invitations/invalid", 404);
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
          // TC-AUD-001.1–2. Failed writes and invitation retries add no records.
          const audit = await pool.query(
            "SELECT action,actor_user_id,entity_id,metadata FROM audit_events WHERE trip_id=$1 AND entity_id IN ($2,$3) ORDER BY created_at",
            [a.id, invite.id, member.id],
          );
          assert.deepEqual(audit.rows, [
            {
              action: "invitation.create",
              actor_user_id: owner.user.id,
              entity_id: invite.id,
              metadata: {},
            },
            {
              action: "member.role",
              actor_user_id: owner.user.id,
              entity_id: member.id,
              metadata: { role: "editor" },
            },
          ]);
          await request(owner, path + "/leave", 409, "POST");
          const transfer = path + "/transfer-ownership";
          await request(owner, transfer, 200, "POST", {
            newOwnerMemberId: member.id,
          });
          await request(owner, invites, 403);
          await request(other, transfer, 200, "POST", {
            newOwnerMemberId: people.data[0].id,
          });
          assert.ok((await join()).ok);
          assert.ok(
            (
              await socket
                .timeout(1000)
                .emitWithAck("auth:refresh", { token: other.accessToken })
            ).ok,
          );
          // Redeliver an old role event after the latest authorized join.
          // The subsequent removal must still reach this socket.
          const rejoined = await socket
            .timeout(1500)
            .emitWithAck("trip:join", { tripId: a.id.toUpperCase() });
          assert.ok(rejoined.ok);
          const hint = once(socket, "trip.changed", {
            signal: AbortSignal.timeout(2000),
          });
          await pool.query(
            "INSERT INTO outbox_events(aggregate_type,aggregate_id,event_type,payload) VALUES('trip',$1,'trip.changed',$2)",
            [
              a.id,
              {
                type: "member",
                entity: member.id,
                seq: rejoined.seq,
                op: "upsert",
              },
            ],
          );
          assert.equal((await hint)[0].tripId, a.id);
          const revoked = once(socket, "access.revoked", {
            signal: AbortSignal.timeout(1000),
          });
          await request(owner, route, 204, "DELETE");
          assert.deepEqual(await revoked, [{ tripId: a.id }]);
          assert.equal((await join()).ok, false);
          const limited = new Promise((resolve) =>
            socket.once("error", resolve),
          );
          for (let i = 0; i < 35; i++)
            socket.emit("trip:leave", { tripId: a.id });
          assert.equal((await limited).code, "RATE_LIMITED");
          socket.close();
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
          const retry = (await issue()) + "/accept";
          const retryHeaders = { "Idempotency-Key": v7() };
          const joined = await request(
            other,
            retry,
            200,
            "POST",
            null,
            retryHeaders,
          );
          assert.deepEqual(
            await request(other, retry, 200, "POST", null, retryHeaders),
            joined,
          );
          await request(other, path + "/leave", 204, "POST");
          await request(other, path, 404);
        },
      );
      await t.test(
        "TC-RT-001.1 TC-RT-001.3 committed edits reach a second member",
        async () => {
          const { io } = require("socket.io-client");
          const { once } = require("node:events");
          const socket = io(origin + "/realtime", {
            auth: { token: viewer.accessToken, deviceId: v7() },
            transports: ["websocket"],
            reconnection: false,
          });
          try {
            await once(socket, "connect", {
              signal: AbortSignal.timeout(2000),
            });
            const joined = await socket
              .timeout(1500)
              .emitWithAck("trip:join", { tripId: a.id });
            assert.ok(joined.ok);
            let seq = joined.seq;
            let current = await request(owner, path, 200);
            const samples = [];
            for (let i = 0; i < 20; i++) {
              const start = performance.now();
              const hint = new Promise((resolve, reject) => {
                const timer = setTimeout(
                  () => reject(Error("Missing change hint")),
                  3000,
                );
                function receive(event) {
                  if (event.seq <= seq) return;
                  clearTimeout(timer);
                  socket.off("trip.changed", receive);
                  resolve(event);
                }
                socket.on("trip.changed", receive);
              });
              current = await request(
                owner,
                path,
                200,
                "PATCH",
                { description: "Route " + i },
                match(current.version),
              );
              assert.deepEqual(await hint, { tripId: a.id, seq: ++seq });
              samples.push(performance.now() - start);
            }
            const p95 = samples.sort((x, y) => x - y)[18];
            t.diagnostic(
              "20 local REST-to-socket samples, p95 " + Math.round(p95) + " ms",
            );
            assert.ok(p95 < 2000);
          } finally {
            socket.close();
          }
        },
      );
      await t.test(
        "TC-ITN-001.2 TC-ITN-002.2 TC-ITN-003.2 TC-ITN-006.1 TC-PLC-001.1 TC-MAP-002.1",
        async (plannerTest) => {
          const items = path + "/itinerary-items",
            places = path + "/places";
          const dayDate = (await request(owner, path, 200)).startDate;
          const geo = "geo/places/search?q=Kyoto&lat=35&lng=135";
          const results = await request(editor, geo, 200);
          assert.equal(results.data[0].name, "Kyoto");
          assert.deepEqual(await request(editor, geo, 200), results);
          await request(editor, "geo/places/search?q=X", 422);
          await request(null, geo, 401);
          await request(owner, "geo/reverse?lat=35&lng=135", 200);
          const { attribution, ...city } = results.data[0];
          assert.ok(attribution.includes("GeoNames"));
          await request(viewer, places, 403, "POST", city);
          await request(owner, places, 422, "POST", { ...city, lat: 91 });
          const place = await request(editor, places, 201, "POST", city);
          assert.deepEqual(
            await request(owner, places, 200, "POST", city),
            place,
          );
          assert.equal((await request(viewer, places, 200)).data.length, 1);
          const body = {
            dayDate,
            title: "Hike",
            startTime: "08:20",
            endTime: "09:00",
            savedPlaceId: place.id,
          };
          await request(editor, items, 422, "POST", {
            ...body,
            endTime: "07:00",
          });
          await request(editor, items, 422, "POST", {
            ...body,
            dayDate: "2024-01-01",
          });
          await request(editor, items, 422, "POST", {
            ...body,
            savedPlaceId: v7(),
          });
          await request(viewer, items, 403, "POST", body);
          await request(other, items, 404);
          const headers = { "Idempotency-Key": v7() };
          const first = await request(
            editor,
            items,
            201,
            "POST",
            body,
            headers,
          );
          assert.equal(first.durationMinutes, 40);
          assert.equal(first.lat, city.lat);
          await plannerTest.test(
            "TC-OFF-001 cursor bootstrap and OFF-002 wire shapes",
            async () => {
              const { connect, draft } =
                await import("../../mobile/test/db.mjs");
              const { session } = await import("../../mobile/src/session.ts");
              const { store, db } = connect(":memory:", editor.user.id, v7());
              try {
                const client = session(
                  { setItemAsync: async () => {} },
                  async (route, body, token) => {
                    if (route === "auth/login") return editor;
                    const res = await fetch(origin + "/v1/" + route, {
                      method: body ? "POST" : "GET",
                      body: body && JSON.stringify(body),
                      headers: {
                        Authorization: "Bearer " + token,
                        "Content-Type": "application/json",
                      },
                    });
                    assert.equal(res.status, 200);
                    return res.json();
                  },
                );
                await client.login("", "", "", "android");
                await client.sync(store, () => {});
                const detail = store.detail(trip.id);
                assert.equal(
                  detail.items.find((i) => i.id === first.id).title,
                  body.title,
                );
                assert.ok(detail.places.some((p) => p.id === place.id));
                assert.ok(
                  detail.members.some((m) => m.userId === editor.user.id),
                );
                store.rename(trip.id, first.id, "Local hike");
                const offline = store.createTrip(draft);
                store.addStop(offline, "Market", null);
                store.savePlace(offline, { name: "Market", lat: 24, lng: 32 });
                const valid = ajv.compile({
                  ...spec.components.schemas.SyncOperation,
                  components: spec.components,
                });
                assert.equal(store.queued().length, 4);
                for (const op of store.queued())
                  assert.ok(valid(op), JSON.stringify(valid.errors));
              } finally {
                db.close();
              }
            },
          );
          assert.deepEqual(
            await request(editor, items, 201, "POST", body, headers),
            first,
          );
          await request(
            editor,
            items,
            422,
            "POST",
            { ...body, title: "Changed" },
            headers,
          );
          const url = items + "/" + first.id;
          await request(viewer, url, 200);
          await request(editor, url, 428, "PATCH", { title: "Walk" });
          await request(editor, url, 409, "PATCH", { title: "Walk" }, match(2));
          await request(
            editor,
            url,
            200,
            "PATCH",
            {
              title: "Walk",
              costEstimate: { amountMinor: 1250, currency: "JPY" },
            },
            match(1),
          );
          const second = await request(owner, items, 201, "POST", {
            title: "Tea",
          });
          const third = await request(editor, items, 201, "POST", {
            title: "Lunch",
          });
          const moved = await Promise.all(
            [second, third].map((m, i) =>
              request(
                i ? owner : editor,
                items + "/" + m.id + "/move",
                200,
                "POST",
                { dayDate, beforeItemId: first.id },
                match(1),
              ),
            ),
          );
          assert.notEqual(moved[0].position, moved[1].position);
          assert.ok(moved.every((m) => m.position < first.position));
          const list = items + "?dayDate=" + dayDate + "&limit=1";
          const page = await request(viewer, list, 200);
          assert.ok(page.page.nextCursor);
          await request(viewer, list + "&cursor=" + page.page.nextCursor, 200);
          await request(viewer, items + "?includeDeleted=true", 403);
          await request(owner, url, 204, "DELETE", null, match(2));
          await request(editor, url, 404);
          await request(editor, url, 409, "PATCH", { title: "Lost" }, match(2));
          assert.ok(
            (
              await request(editor, items + "?includeDeleted=true", 200)
            ).data.some((i) => i.id === first.id && i.deletedAt),
          );
          assert.equal(
            (
              await pool.query(
                "SELECT 1 FROM audit_events WHERE entity_id=$1 AND action='itinerary_item.delete'",
                [first.id],
              )
            ).rowCount,
            1,
          );
          const restored = await request(editor, url + "/restore", 200, "POST");
          assert.equal(restored.position, first.position);
          await request(
            editor,
            url,
            204,
            "DELETE",
            null,
            match(restored.version),
          );
          await pool.query(
            "UPDATE itinerary_items SET deleted_at=now()-interval '31 days' WHERE id=$1",
            [first.id],
          );
          await request(editor, url + "/restore", 404, "POST");
        },
      );
      await t.test(
        "TC-ITN-003.1 normalize tied keys under the trip lock",
        async () => {
          const route = path + "/itinerary-items";
          const dayDate = "2090-03-21";
          const { rows } = await pool.query(
            "INSERT INTO itinerary_items(trip_id,day_date,position,title,created_by) SELECT $1,$2,'a0','Tied',$3 FROM generate_series(1,2) RETURNING id",
            [a.id, dayDate, owner.user.id],
          );
          const ids = rows.map((r) => r.id).sort();
          await request(owner, route, 201, "POST", {
            title: "Between",
            dayDate,
            beforeItemId: ids[1],
          });
          const list = (
            await request(owner, route + "?dayDate=" + dayDate, 200)
          ).data;
          assert.equal(list[1].title, "Between");
          assert.ok(
            list[0].position < list[1].position &&
              list[1].position < list[2].position,
          );
          assert.equal(list[2].version, 2);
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
      await request(editor, path + "/itinerary-items", 409, "POST", {
        title: "Locked",
      });
      await request(owner, path + "/places", 409, "POST", {
        name: "Locked",
        lat: 0,
        lng: 0,
      });
      const restored = await request(owner, path + "/unarchive", 200, "POST");
      await request(owner, path, 204, "DELETE", null, match(restored.version));
      await request(owner, path, 404);
      await pool.query(
        "UPDATE audit_events SET created_at=now()-interval '13 months' WHERE trip_id=$1 AND action='invitation.create'",
        [a.id],
      );
      await app.get(Retention).purge();
      assert.equal(
        (
          await pool.query(
            "SELECT 1 FROM audit_events WHERE trip_id=$1 AND action='invitation.create'",
            [a.id],
          )
        ).rowCount,
        0,
      );
      assert.equal(
        (
          await pool.query(
            "SELECT 1 FROM audit_events WHERE trip_id=$1 AND action='trip.delete'",
            [a.id],
          )
        ).rowCount,
        1,
      );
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
      await t.test(
        "TC-OFF-004.1,005.2,006.1,008.1,009.2 replay, conflict and horizon",
        async () => {
          const deviceId = v7(),
            tripId = v7().slice(0, -1) + "a",
            entityId = v7();
          const op = (action, patch, baseVersion) => ({
            opId: v7(),
            tripId,
            entityId,
            entityType: "itinerary_item",
            action,
            patch,
            baseVersion,
            clientCreatedAt: new Date().toISOString(),
          });
          const root = {
            ...op("create", { ...trip, id: tripId }),
            entityId: tripId,
            entityType: "trip",
          };
          const push = async (operations, actor = owner) =>
            (
              await request(actor, "sync/push", 200, "POST", {
                deviceId,
                operations,
              })
            ).results;
          const pull = async (cursor, actor = owner) =>
            (
              await request(actor, "sync/pull", 200, "POST", {
                deviceId,
                cursors: { [tripId]: cursor },
                limit: 1,
              })
            ).trips[0];
          await request(owner, "sync/push", 422, "POST", {
            deviceId,
            operations: [root, op("update", {})],
          });
          await request(owner, "sync/push", 422, "POST", {
            deviceId,
            operations: [root, op("update", { notes: 123 }, 1)],
          });
          await request(owner, "sync/push", 413, "POST", {
            deviceId,
            operations: Array(101).fill(root),
          });
          assert.equal(
            (
              await request(owner, "sync/push", 413, "POST", {
                deviceId,
                operations: [root],
                pad: "x".repeat(1048576),
              })
            ).code,
            "BATCH_TOO_LARGE",
          );
          await request(null, "sync/push", 401, "POST", {
            deviceId,
            operations: [root],
          });
          assert.deepEqual(
            (await Promise.all([push([root]), push([root])]))
              .flat()
              .map((r) => r.status)
              .sort(),
            ["applied", "duplicate"],
          );
          const upper = tripId.toUpperCase();
          const mixed = await request(owner, "sync/pull", 200, "POST", {
            deviceId,
            cursors: { [upper]: 0 },
          });
          assert.equal(mixed.trips[0].tripId, tripId);
          assert.equal(
            mixed.trips[0].changes.find((c) => c.entityType === "trip").op,
            "upsert",
          );
          await request(owner, "sync/pull", 422, "POST", {
            deviceId,
            cursors: { [upper]: 0, [tripId]: 1 },
          });
          assert.equal((await push([root], other))[0].errorCode, "NOT_FOUND");
          assert.equal(
            (
              await push([
                { ...root, patch: { ...root.patch, title: "collision" } },
              ])
            )[0].status,
            "rejected",
          );
          const create = op("create", { title: "Tea", itemType: "activity" });
          const bad = v7();
          const rejected = {
            ...root,
            opId: v7(),
            entityId: bad,
            tripId: bad,
            patch: { ...root.patch, id: bad, endDate: "2089-01-01" },
          };
          assert.deepEqual(
            (
              await push([
                rejected,
                { ...create, tripId: bad, opId: v7() },
                op("update", { title: "Missing" }, 1),
              ])
            ).map((r) => r.status),
            ["rejected", "skipped", "rejected"],
          );
          const notes = op("update", { notes: "one" }, 1);
          const edits = await push([
            create,
            notes,
            op("update", { title: "New" }, 1),
            op("update", { title: "Later" }, 1),
            op("update", { notes: "two", title: "atomic" }, 1),
          ]);
          assert.deepEqual(
            edits.map((r) => r.status),
            ["applied", "applied", "applied", "merged", "conflict"],
          );
          assert.equal(edits[4].serverState.title, "Later");
          assert.equal((await push([notes]))[0].entityVersion, 2);
          assert.equal(
            (await request(other, "sync/conflicts", 200)).data.length,
            0,
          );
          const [c] = (await request(owner, "sync/conflicts", 200)).data;
          assert.equal(c.clientPatch.notes, "two");
          const resolve = "sync/conflicts/" + c.id + "/resolve";
          await request(other, resolve, 404, "POST", {
            resolution: "keep_mine",
          });
          await request(owner, resolve, 200, "POST", {
            resolution: "merged",
            mergedPatch: { notes: "both" },
          });
          const snap = await request(
            owner,
            "sync/trips/" + tripId + "/snapshot",
            200,
          );
          assert.equal(snap.members.length, 1);
          assert.equal(snap.entities.itinerary_item[0].notes, "both");
          assert.equal(snap.seq, 7);
          assert.equal((await pull(0)).hasMore, true);
          assert.equal((await pull(99)).resyncRequired, true);
          assert.equal((await pull(0, other)).revoked, true);
          const [, deleted] = await push([
            op("delete", undefined, 1),
            op("update", { notes: "gone" }, 5),
          ]);
          assert.equal(deleted.errorCode, "ENTITY_DELETED");
          assert.equal((await pull(7)).changes[0].op, "delete");
          assert.equal(
            (await push([op("restore", undefined, 6)]))[0].entityVersion,
            7,
          );
          await pool.query(
            "UPDATE change_log SET created_at=now()-interval '91 days' WHERE trip_id=$1 AND seq<=2",
            [tripId],
          );
          await app.get(Retention).purge();
          assert.equal((await pull(1)).resyncRequired, true);
          assert.equal((await pull(2)).resyncRequired, false);
          // TC-OFF-006.2: restore eligibility ends before the tombstone horizon.
          await push([op("delete", undefined, 7)]);
          await pool.query(
            "UPDATE itinerary_items SET deleted_at=now()-interval '89 days' WHERE id=$1",
            [entityId],
          );
          await app.get(Retention).purge();
          assert.equal(
            (
              await pool.query("SELECT 1 FROM itinerary_items WHERE id=$1", [
                entityId,
              ])
            ).rowCount,
            1,
          );
          assert.equal(
            (await push([op("restore", undefined, 8)]))[0].errorCode,
            "NOT_FOUND",
          );
          await pool.query(
            "UPDATE itinerary_items SET deleted_at=now()-interval '91 days' WHERE id=$1",
            [entityId],
          );
          await pool.query(
            "UPDATE processed_operations SET created_at=now()-interval '31 days' WHERE op_id=$1",
            [notes.opId],
          );
          await app.get(Retention).purge();
          assert.equal(
            (
              await pool.query("SELECT 1 FROM itinerary_items WHERE id=$1", [
                entityId,
              ])
            ).rowCount,
            0,
          );
          assert.equal(
            (
              await pool.query(
                "SELECT 1 FROM processed_operations WHERE op_id=$1",
                [notes.opId],
              )
            ).rowCount,
            0,
          );
          await request(
            owner,
            "trips/" + tripId,
            204,
            "DELETE",
            null,
            match(1),
          );
          assert.equal((await pull(0)).revokedReason, "trip_deleted");
          assert.equal((await push([root]))[0].status, "rejected");
          await pool.query(
            "UPDATE trips SET deleted_at=now()-interval '31 days' WHERE id=$1",
            [tripId],
          );
          await app.get(Retention).purge();
          assert.deepEqual(await pull(0), await pull(0, other));
        },
      );
      await t.test(
        "TC-OFF-003.2,004.1,009.3 SQLite + HTTP lost root response, missed hints and removal",
        async () => {
          const { connect, draft } = await import("../../mobile/test/db.mjs");
          const { synchronize } = await import("../../mobile/src/sync.ts");
          const { store, db } = connect(":memory:", owner.user.id, v7());
          try {
            const id = store.createTrip(draft),
              stop = store.addStop(id, "Old", null);
            store.savePlace(id, { name: "Island", lat: 1, lng: 2 });
            const payer = store.detail(id).members[0].id;
            const expense = store.saveExpense(id, {
              title: "Ride",
              category: "transport",
              amount: { currency: "EGP", amountMinor: 1234 },
              paidByMemberId: payer,
              expenseDate: draft.startDate,
              splitMethod: "equal",
              splits: [{ memberId: payer }],
            });
            let lost = true,
              expenseAttempts = 0,
              firstExpense;
            const transmit = async (url, body) => {
              const response = await request(
                owner,
                url,
                200,
                body ? "POST" : "GET",
                body,
              );
              if (lost && url === "sync/push") {
                lost = false;
                assert.equal(body.operations.length, 1);
                throw Error("lost reply");
              }
              const purchase = body?.operations?.find(
                (o) => o.entityId === expense && o.action === "create",
              );
              if (purchase) {
                assert.notEqual(purchase.patch.paidByMemberId, payer);
                assert.notEqual(purchase.patch.paidByMemberId, "local-owner");
                if (!firstExpense) firstExpense = structuredClone(purchase);
                assert.deepEqual(purchase, firstExpense);
                if (++expenseAttempts <= 2) throw Error("lost expense reply");
              }
              return response;
            };
            const sync = () => synchronize(store, transmit, () => {}, true);
            await assert.rejects(sync(), /lost reply/);
            assert.equal(store.status().count, 4);
            assert.equal(store.detail(id).members[0].version, 0);
            await assert.rejects(sync(), /lost expense reply/);
            await assert.rejects(sync(), /lost expense reply/);
            await sync();
            assert.equal(expenseAttempts, 3);
            assert.equal(store.expenses(id)[0].pending, false);
            assert.equal(store.status().count, 0);
            assert.equal(store.cursors()[id], 5);
            const confirmed = store.detail(id).members[0].id;
            const [ride] = store.expenses(id);
            assert.equal(ride.paidByMemberId, confirmed);
            assert.equal(ride.splits[0].memberId, confirmed);
            assert.equal(ride.version, 1);
            assert.deepEqual(
              (await request(owner, "trips/" + id + "/expenses", 200)).data.map(
                (e) => e.id,
              ),
              [expense],
            );
            assert.equal(
              (await request(owner, "trips/" + id + "/balances", 200))
                .balances[0].paid.amountMinor,
              1234,
            );
            store.changeExpense(id, expense);
            await sync();
            assert.ok(store.expenses(id)[0].deletedAt);
            store.changeExpense(id, expense, true);
            await sync();
            assert.equal(store.expenses(id)[0].version, 3);
            assert.equal(store.detail(id).members.length, 1);
            assert.equal(store.detail(id).members[0].version, 1);
            assert.equal(store.detail(id).items.length, 1);
            const url = "trips/" + id + "/itinerary-items/" + stop;
            store.rename(id, stop, "Local", "my note");
            await request(
              owner,
              url,
              200,
              "PATCH",
              { notes: "remote" },
              match(1),
            );
            await sync();
            assert.equal(store.conflicts().length, 1);
            const c = store.conflicts()[0];
            await request(
              owner,
              "sync/conflicts/" + c.id + "/resolve",
              200,
              "POST",
              { resolution: "keep_theirs" },
            );
            await sync();
            assert.equal(store.status().count, 0);
            assert.equal(store.detail(id).items[0].notes, "remote");
            await request(owner, url, 204, "DELETE", null, match(2));
            store.rename(id, stop, "Rescued");
            await sync();
            assert.equal(store.detail(id).items.length, 0);
            store.discard(store.failures()[0].op_id, true);
            await sync();
            assert.equal(store.detail(id).items[0].title, "Rescued");
            const second = store.addStop(id, "Second", null);
            store.moveStop(id, second, null, stop);
            await sync();
            assert.deepEqual(
              store.detail(id).items.map((i) => i.id),
              [second, stop],
            );
            store.moveStop(id, second, draft.endDate);
            await sync();
            assert.equal(store.detail(id).items[0].dayDate, draft.endDate);
            assert.equal(store.status().count, 0);
            const member = v7();
            await pool.query(
              "INSERT INTO trip_members(id,trip_id,user_id,display_name,role) VALUES($1,$2,$3,'Guest','editor')",
              [member, id, editor.user.id],
            );
            const guest = connect(":memory:", editor.user.id, v7());
            const refresh = () =>
              synchronize(
                guest.store,
                (url, body) =>
                  request(editor, url, 200, body ? "POST" : "GET", body),
                () => {},
              );
            await refresh();
            assert.equal(guest.store.expenses(id).length, 1);
            const checklistId = store.saveEntry(id, "checklist", {
              title: "Gear",
              kind: "packing",
            });
            store.saveEntry(id, "checklist_item", {
              checklistId,
              text: "Boots",
            });
            store.saveEntry(id, "note", { title: "Route", body: "North" });
            await sync();
            await refresh();
            for (const local of [store, guest.store]) {
              const item = local.notebook(id).lists[0].items[0];
              local.saveEntry(id, "checklist_item", { isChecked: true }, item);
            }
            await Promise.all([sync(), refresh()]);
            await refresh();
            await sync();
            for (const local of [store, guest.store]) {
              assert.equal(
                local.notebook(id).lists[0].items[0].isChecked,
                true,
              );
              assert.equal(local.conflicts().length, 0);
              assert.equal(local.status().count, 0);
            }
            guest.store.rename(id, stop, "No access");
            await pool.query(
              "UPDATE trip_members SET role='viewer' WHERE id=$1",
              [member],
            );
            await refresh();
            assert.equal(guest.store.failures()[0].error_code, "FORBIDDEN");
            assert.equal(guest.store.detail(id).trip.myRole, "viewer");
            await pool.query(
              "UPDATE trip_members SET deleted_at=now() WHERE id=$1",
              [member],
            );
            await refresh();
            for (const name of [
              "trip",
              "member",
              "itinerary_item",
              "saved_place",
              "expense",
              "conflict",
              "outbox",
              "sync_cursor",
              "note",
              "checklist",
              "checklist_item",
            ])
              assert.equal(
                guest.db
                  .prepare(
                    "SELECT count(*) n FROM " + name + " WHERE trip_id=?",
                  )
                  .get(id).n,
                0,
              );
            guest.db.close();
            await sync();
            assert.equal(
              store.detail(id).items.find((i) => i.id === stop).title,
              "Rescued",
            );
          } finally {
            db.close();
          }
        },
      );
      await t.test(
        "TC-EXP-001.2,002.3,004.1–3,005.3–4 TC-MEM-006 ledger lifecycle, conflicts and removal",
        () =>
          require("./ledger.cjs")({
            request,
            owner,
            editor,
            viewer,
            other,
            pool,
            trip,
            match,
          }),
      );
      await t.test("TC-NOT-001.2 TC-CHK-001.2 TC-MAP-003.1 TC-NTF-001.1", () =>
        require("./planning.cjs")({
          request,
          owner,
          editor,
          viewer,
          other,
          pool,
          trip,
          match,
        }),
      );
      await t.test("TC-AI-001.1,3 TC-AI-011.1,2 TC-AI-012.3", () =>
        require("./ai.cjs")({ request, owner, other, pool, trip }),
      );
      await t.test("TC-AI-003.1–3 TC-AI-004.1–3 TC-AI-005.1–3 assistant", () =>
        require("./assistant.cjs")({
          worker: app.get(
            require("../dist/modules/ai/generation").GenerationWorker,
          ),
          origin,
          request,
          owner,
          viewer,
          editor,
          pool,
          trip,
          match,
        }),
      );
      await t.test("TC-SET-002.1,003.2 payments and offline decisions", () =>
        require("./payments.cjs")({
          request,
          owner,
          editor,
          viewer,
          other,
          pool,
          trip,
          match,
        }),
      );
    } finally {
      await app.close();
    }
  },
);
