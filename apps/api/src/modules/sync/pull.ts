import { entries } from "../planner/entries";
import { payments } from "../ledger/settlements";
import type { PoolClient } from "pg";
import { expenses } from "../ledger/ledger";
import { members, read } from "../trips/store";
import { places, projection } from "../itinerary/planner";

export async function snapshot(
  db: PoolClient,
  user: string,
  id: string,
  ids?: string[],
) {
  const trip = await read(db, user, id, "trip.read", true);
  const people = await members(db, user, id);
  const filter = ids ? " AND id=ANY($2::uuid[])" : "";
  const args = ids ? [id, ids] : [id];
  const items = (await db.query(projection + filter, args)).rows.map((row) =>
    row.deletedAt
      ? { id: row.id, version: row.version, deletedAt: row.deletedAt }
      : row,
  );
  const ledger = (await expenses(db, id, ids)).map((e) =>
    e.deletedAt ? { id: e.id, version: e.version, deletedAt: e.deletedAt } : e,
  );
  const saved = (await db.query(places + filter, args)).rows;
  const seq = Number(
    (await db.query("SELECT change_seq FROM trips WHERE id=$1", [id])).rows[0]
      .change_seq,
  );
  return {
    trip,
    members: people.data,
    entities: {
      ...(await entries(db, id, ids)),
      settlement: await payments(db, id, ids),
      expense: ledger,
      itinerary_item: items,
      saved_place: saved,
    },
    seq,
  };
}
export async function pull(
  db: PoolClient,
  user: string,
  cursors: Record<string, number>,
  limit: number,
) {
  const trips = [];
  // Use a stable lock order across cursor maps.
  for (const tripId of Object.keys(cursors).sort()) {
    const cursor = cursors[tripId];
    const page = {
      tripId,
      newCursor: cursor,
      changes: [] as object[],
      hasMore: false,
      resyncRequired: false,
      revoked: false,
    };
    const t = (
      await db.query(
        "SELECT change_seq,compacted_through_seq,deleted_at,version FROM trips WHERE id=$1 FOR UPDATE",
        [tripId],
      )
    ).rows[0];
    if (
      !t ||
      !(
        await db.query(
          "SELECT 1 FROM trip_members WHERE user_id=$1 AND trip_id=$2 AND deleted_at IS NULL",
          [user, tripId],
        )
      ).rowCount
    ) {
      trips.push({ ...page, revoked: true });
      continue;
    }
    const seq = Number(t.change_seq);
    if (t.deleted_at) {
      trips.push({
        ...page,
        newCursor: seq,
        revoked: true,
        revokedReason: "trip_deleted",
        changes: [
          {
            seq,
            entityType: "trip",
            entityId: tripId,
            version: t.version,
            op: "delete",
            data: null,
          },
        ],
      });
      continue;
    }
    if (cursor > seq || cursor < Number(t.compacted_through_seq)) {
      trips.push({ ...page, resyncRequired: true });
      continue;
    }
    trips.push(page);
    if (cursor === seq) continue;
    page.hasMore = true;
    if (!limit) continue;
    const { rows } = await db.query(
      "SELECT seq,entity_type,entity_id FROM change_log WHERE trip_id=$1 AND seq>$2 ORDER BY seq LIMIT $3",
      [tripId, cursor, limit],
    );
    if (!rows.length) {
      page.resyncRequired = true;
      page.hasMore = false;
      continue;
    }
    limit -= rows.length;
    const state = await snapshot(
      db,
      user,
      tripId,
      rows.map((r) => r.entity_id),
    );
    const lookup = new Map<string, { version: number; deletedAt?: unknown }>();
    lookup.set("trip" + tripId, state.trip);
    for (const [kind, entities] of Object.entries({
      ...state.entities,
      member: state.members,
    }))
      for (const entity of entities) lookup.set(kind + entity.id, entity);
    const latest = new Map();
    for (const row of rows) {
      const key = row.entity_type + row.entity_id;
      latest.delete(key);
      latest.set(key, row);
    }
    for (const row of latest.values()) {
      const entityType = row.entity_type,
        entityId = row.entity_id;
      const data = lookup.get(entityType + entityId);
      const active = data && !data.deletedAt;
      page.changes.push({
        entityType,
        entityId,
        seq: Number(row.seq),
        version: data?.version ?? 1,
        op: active ? "upsert" : "delete",
        data: active ? data : null,
      });
    }
    page.newCursor = Number(rows.at(-1).seq);
    page.hasMore = page.newCursor < seq;
  }
  const { rows } = await db.query(
    "SELECT t.id FROM trips t JOIN trip_members m ON t.id=m.trip_id WHERE m.user_id=$1 AND m.deleted_at IS NULL AND t.deleted_at IS NULL AND NOT(t.id=ANY($2::uuid[]))",
    [user, Object.keys(cursors)],
  );
  return { trips, newTripIds: rows.map((r) => r.id), serverTime: new Date() };
}
