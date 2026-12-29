const assert = require("node:assert/strict");
const { v7 } = require("uuid");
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
  const id = v7(),
    path = "trips/" + id;
  await request(owner, "trips", 201, "POST", { ...trip, id });
  const member = v7();
  await pool.query(
    "INSERT INTO trip_members(id,trip_id,user_id,role,display_name) VALUES($1,$2,$3,'editor','Editor'),($4,$2,$5,'viewer','Viewer')",
    [member, id, editor.user.id, v7(), viewer.user.id],
  );
  const notes = path + "/notes",
    lists = path + "/checklists";
  await request(other, notes, 404);
  await request(viewer, notes, 403, "POST", { title: "No" });
  const draft = {
      title: "Guide",
      body: "**bold** <script>danger()</script>",
      pinned: true,
    },
    key = { "Idempotency-Key": v7() };
  const note = await request(editor, notes, 201, "POST", draft, key);
  assert.deepEqual(await request(editor, notes, 201, "POST", draft, key), note);
  assert.equal((await request(viewer, notes, 200)).data[0].pinned, true);
  await request(
    editor,
    notes + "/" + note.id,
    200,
    "PATCH",
    { body: "new" },
    match(1),
  );
  assert.equal((await request(viewer, notes + "/", 200)).data[0].id, note.id);
  const push = async (
    actor,
    entityType,
    entityId,
    patch,
    baseVersion = 1,
    action = "update",
  ) =>
    (
      await request(actor, "sync/push", 200, "POST", {
        deviceId: v7(),
        operations: [
          {
            opId: v7(),
            tripId: id,
            entityType,
            entityId,
            baseVersion,
            patch,
            action,
            clientCreatedAt: new Date().toISOString(),
          },
        ],
      })
    ).results[0];
  assert.equal(
    (await push(owner, "note", note.id, { body: "offline" })).status,
    "conflict",
  );
  assert.equal(
    (await push(owner, "note", note.id, { pinned: false })).status,
    "applied",
  );
  await request(
    owner,
    notes + "/" + note.id,
    409,
    "PATCH",
    { body: "stale" },
    match(1),
  );
  const list = await request(owner, lists, 201, "POST", {
    kind: "packing",
    title: "Clothing",
  });
  const items = lists + "/" + list.id + "/items";
  await request(owner, items, 422, "POST", {
    text: "Coat",
    assigneeMemberId: v7(),
  });
  const item = await request(owner, items, 201, "POST", {
    text: "Hat",
    assigneeMemberId: member,
  });
  const race = await Promise.all(
    [owner, editor].map((a) =>
      push(a, "checklist_item", item.id, { isChecked: true }),
    ),
  );
  assert.deepEqual(race.map((r) => r.status).sort(), ["applied", "merged"]);
  assert.deepEqual((await request(viewer, lists, 200)).data[0].progress, {
    done: 1,
    total: 1,
  });
  const second = await request(owner, items, 201, "POST", { text: "Boots" });
  await request(
    owner,
    items + "/" + second.id,
    200,
    "PATCH",
    { position: item.position },
    match(1),
  );
  await request(owner, items, 201, "POST", {
    text: "Scarf",
    afterItemId: item.id,
  });
  assert.deepEqual(
    (await request(owner, lists, 200)).data[0].items.map((row) => row.text),
    ["Hat", "Scarf", "Boots"],
  );
  await request(owner, lists + "/" + list.id, 204, "DELETE", null, match(1));
  assert.equal((await request(viewer, lists, 200)).data.length, 0);
  await request(owner, notes + "/" + note.id, 204, "DELETE", null, match(3));
  assert.equal(
    (await push(owner, "note", note.id, { body: "offline" }, 3)).errorCode,
    "ENTITY_DELETED",
  );
  assert.equal(
    (await push(owner, "note", note.id, undefined, 4, "restore")).entityVersion,
    5,
  );
  assert.equal(
    (await push(owner, "note", note.id, { body: "recovered" }, 5)).status,
    "applied",
  );
  await pool.query(
    "INSERT INTO user_preferences(user_id,notification_prefs) VALUES($1,$2) ON CONFLICT(user_id) DO UPDATE SET notification_prefs=excluded.notification_prefs",
    [editor.user.id, { mutedTripIds: [id] }],
  );
  await request(
    owner,
    path + "/members/" + member,
    200,
    "PATCH",
    { role: "viewer" },
    match(1),
  );
  assert.equal(
    (
      await pool.query(
        "SELECT 1 FROM notifications WHERE user_id=$1 AND trip_id=$2",
        [editor.user.id, id],
      )
    ).rowCount,
    0,
  );
  const inbox = await request(owner, "notifications?unread=true", 200);
  const event = inbox.data.find(
    (e) => e.tripId === id && e.type === "conflict_detected",
  );
  assert.ok(event && inbox.unreadCount > 0);
  await request(editor, "notifications/" + event.id, 404, "PATCH", {});
  await request(owner, "notifications/" + event.id, 200, "PATCH", {});
  await request(owner, "notifications/read-all", 204, "POST", {});
  assert.equal((await request(owner, "notifications", 200)).unreadCount, 0);
  for (const lng of [0, 1])
    await request(owner, path + "/itinerary-items", 201, "POST", {
      title: "Stop",
      dayDate: trip.startDate,
      itemType: "activity",
      lat: 0,
      lng,
    });
  const route = await request(
    viewer,
    path + "/itinerary/days/" + trip.startDate + "/route",
    200,
  );
  assert.equal(route.legs.length, 1);
  assert.equal(route.distanceMeters, 111195);
};
