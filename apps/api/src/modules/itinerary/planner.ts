import { generateKeyBetween, generateNKeysBetween } from "fractional-indexing";
import type { PoolClient } from "pg";
import { v7 } from "uuid";
import { z } from "zod";
import { Problem, invalid } from "../identity/security";
import type { Trip } from "../trips/store";
import { record } from "../../platform/changes";

import { encodeCursor, decodeCursor, filters } from "../trips/validation";
const pagination = { limit: filters.shape.limit, cursor: filters.shape.cursor };
function page(
  rows: { id: string }[],
  trip: Trip,
  kind: string,
  q: { cursor?: string; limit: number },
) {
  const { cursor, limit, ...rest } = q;
  const scope = JSON.stringify([trip.id, kind, rest]);
  const last = decodeCursor(cursor, scope);
  const start = last ? rows.findIndex((r) => r.id === last) + 1 : 0;
  if (last && !start) throw invalid();
  const data = rows.slice(start, start + limit);
  return {
    data,
    page: {
      limit,
      nextCursor:
        start + limit < rows.length
          ? encodeCursor(data[data.length - 1].id, scope)
          : null,
    },
  };
}
export const lat = z.number().min(-90).max(90),
  lng = z.number().min(-180).max(180);
const text = z.string().trim().min(1).max(160);
const id = z.uuidv7().optional();
const time = z.iso.time({ precision: -1 });
const details = z
  .strictObject({
    title: text,
    itemType: z.enum([
      "activity",
      "meal",
      "transport",
      "lodging",
      "note",
      "other",
    ]),
    notes: z.string().max(5000).nullable(),
    startTime: time.nullable(),
    endTime: time.nullable(),
    durationMinutes: z.int().min(1).max(1440).nullable(),
    savedPlaceId: z.uuid().nullable(),
    locationName: z.string().trim().max(300).nullable(),
    lat: lat.nullable(),
    lng: lng.nullable(),
    costEstimate: z
      .strictObject({
        amountMinor: z.int().nonnegative(),
        currency: z.enum(Intl.supportedValuesOf("currency")),
      })
      .nullable(),
  })
  .partial();
const slot = z.strictObject({
  dayDate: z.iso.date().nullable().optional(),
  afterItemId: z.uuid().nullish(),
  beforeItemId: z.uuid().nullish(),
});
const create = details.extend({
  ...slot.shape,
  id,
  title: text,
  itemType: details.shape.itemType.default("activity"),
});
const label = z.string().trim().max(300).optional();
const save = z.strictObject({
  id,
  name: text,
  lat,
  lng,
  provider: z
    .enum(["manual", "osm", "photon", "nominatim", "geonames"])
    .default("manual"),
  providerPlaceId: label,
  category: label,
  address: label,
  website: z.httpUrl().max(2000).optional(),
  phone: label,
  openingHours: label,
  note: z.string().max(5000).optional(),
  tags: z.array(z.string().trim().min(1).max(60)).max(10).default([]),
});
export const plannerInputs = { create, update: details, move: slot, save };
export const projection = `SELECT id,trip_id AS "tripId",day_date::text AS "dayDate",outside_day IS NOT NULL AS "outsideDates",position,item_type AS "itemType",title,notes,
to_char(start_time,'HH24:MI') AS "startTime",to_char(end_time,'HH24:MI') AS "endTime",duration_minutes AS "durationMinutes",
saved_place_id AS "savedPlaceId",location_name AS "locationName",lat,lng,
CASE WHEN cost_currency IS NOT NULL THEN json_build_object('currency',cost_currency,'amountMinor',cost_estimate_minor) END AS "costEstimate",
version,updated_at AS "updatedAt",deleted_at AS "deletedAt" FROM itinerary_items WHERE trip_id=$1`;
export const places = `SELECT id,trip_id AS "tripId",provider,provider_place_id AS "providerPlaceId",name,category,address,lat,lng,website,phone,opening_hours AS "openingHours",note,tags,version,updated_at AS "updatedAt" FROM saved_places WHERE trip_id=$1 AND deleted_at IS NULL`;

export async function listPlaces(db: PoolClient, trip: Trip, query: unknown) {
  const q = z
    .strictObject({ ...pagination, category: label, tag: label })
    .parse(query);
  return page(
    (
      await db.query(
        places +
          " AND ($2::text IS NULL OR category=$2) AND ($3::text IS NULL OR $3=ANY(tags)) ORDER BY created_at,id",
        [trip.id, q.category, q.tag],
      )
    ).rows,
    trip,
    "places",
    q,
  );
}
export async function savePlace(
  db: PoolClient,
  user: string,
  trip: Trip,
  body: unknown,
) {
  const p = save.parse(body);
  const rows = (await db.query(places, [trip.id])).rows;
  const existing = rows.find(
    (r) =>
      p.providerPlaceId &&
      r.provider === p.provider &&
      r.providerPlaceId === p.providerPlaceId,
  );
  if (existing) return { value: existing, status: 200 };
  if (rows.length >= 1000) throw invalid();
  const key = p.id ?? v7();
  const inserted = await db.query(
    `INSERT INTO saved_places(id,trip_id,added_by,name,provider,provider_place_id,lat,lng,category,address,website,phone,opening_hours,note,tags)
VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) ON CONFLICT DO NOTHING`,
    [
      key,
      trip.id,
      user,
      p.name,
      p.provider,
      p.providerPlaceId,
      p.lat,
      p.lng,
      p.category,
      p.address,
      p.website,
      p.phone,
      p.openingHours,
      p.note,
      p.tags,
    ],
  );
  if (!inserted.rowCount) throw invalid();
  await record(db, trip.id, user, "saved_place", key);
  return {
    value: (await db.query(places + " AND id=$2", [trip.id, key])).rows[0],
    status: 201,
  };
}
export async function listItems(db: PoolClient, trip: Trip, query: unknown) {
  const bool = z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true");
  const q = z
    .strictObject({
      ...pagination,
      dayDate: z.iso.date().optional(),
      unscheduled: bool,
      includeDeleted: bool,
    })
    .parse(query);
  if (q.includeDeleted && trip.myRole === "viewer")
    throw new Problem("FORBIDDEN");
  if (q.dayDate && q.unscheduled) throw invalid();
  return page(
    (
      await db.query(
        projection +
          ` AND ($2::date IS NULL OR day_date=$2) AND (NOT $3 OR day_date IS NULL) AND ($4 OR deleted_at IS NULL)
ORDER BY day_date,position,id`,
        [trip.id, q.dayDate, q.unscheduled, q.includeDeleted],
      )
    ).rows,
    trip,
    "items",
    q,
  );
}
export async function getItem(
  db: PoolClient,
  trip: string,
  key: string,
  deleted = false,
) {
  const row = (await db.query(projection + " AND id=$2", [trip, key])).rows[0];
  if (!row || (!deleted && row.deletedAt)) throw new Problem("NOT_FOUND");
  return row;
}
function minutes(s: string) {
  return Number(s.slice(0, 2)) * 60 + Number(s.slice(3));
}
export function duration(
  start?: string | null,
  end?: string | null,
  length?: number | null,
) {
  if (!end || !start) return length;
  const delta = minutes(end) - minutes(start);
  if (delta < 0) throw invalid();
  return delta || null;
}
async function position(
  db: PoolClient,
  user: string,
  trip: string,
  key: string,
  day: string | null,
  move: z.infer<typeof slot>,
  append: boolean,
) {
  const { rows } = await db.query<{ id: string; position: string }>(
    "SELECT id,position FROM itinerary_items WHERE trip_id=$1 AND id<>$2 AND day_date IS NOT DISTINCT FROM $3::date AND deleted_at IS NULL ORDER BY position,id",
    [trip, key, day],
  );
  const { beforeItemId: before, afterItemId: after } = move;
  const a = rows.findIndex((r) => r.id === after),
    b = rows.findIndex((r) => r.id === before);
  if ((before && b < 0) || (after && a < 0) || (after && before && a >= b))
    throw invalid();
  const i = before ? b : after ? a + 1 : append ? rows.length : 0;
  const left = rows[i - 1]?.position,
    right = rows[i]?.position;
  if (!left || left !== right) {
    try {
      const next = generateKeyBetween(left, right);
      if (next.length <= 32) return next;
    } catch {
      // Earlier trip fixtures used plain strings. Normalize those keys under the same lock.
    }
  }
  const keys = generateNKeysBetween(null, null, rows.length + 1);
  for (const [n, row] of rows.entries()) {
    const value = keys[n < i ? n : n + 1];
    if (row.position === value) continue;
    await db.query(
      "UPDATE itinerary_items SET position=$2,version=version+1,updated_at=now(),field_clocks=field_clocks||jsonb_build_object('position',version+1) WHERE id=$1",
      [row.id, value],
    );
    await record(db, trip, user, "itinerary_item", row.id);
  }
  return keys[i];
}
type Action = "add" | "edit" | "move" | "remove" | "restore";
export type PlanCommand = {
  action: Action;
  key?: string;
  etag?: string;
  body?: unknown;
};
export async function writeItem(
  db: PoolClient,
  user: string,
  trip: Trip,
  cmd: PlanCommand,
) {
  const { action, body } = cmd;
  const input = action === "add" ? create.parse(body) : undefined;
  if (
    input &&
    Object.entries(input).some(([k, v]) => v === null && k !== "dayDate")
  )
    throw invalid();
  const key = input?.id ?? (input ? v7() : z.uuid().parse(cmd.key));
  const old = input ? null : await getItem(db, trip.id, key, true);
  if (old) {
    if (action === "restore") {
      if (
        !old.deletedAt ||
        Date.now() - old.deletedAt.getTime() > 30 * 86400000
      )
        throw new Problem("NOT_FOUND");
    } else {
      if (old.deletedAt) throw new Problem("ENTITY_DELETED");
      if (!cmd.etag) throw new Problem("PRECONDITION_REQUIRED");
      if (cmd.etag !== '"' + old.version + '"')
        throw new Problem("VERSION_CONFLICT", undefined, old);
    }
  }
  if (action === "add" || action === "restore") {
    if (
      (
        await db.query(
          "SELECT 1 FROM itinerary_items WHERE trip_id=$1 AND deleted_at IS NULL LIMIT 1 OFFSET 1999",
          [trip.id],
        )
      ).rowCount
    )
      throw invalid();
  }
  const change =
    input ??
    (action === "move"
      ? slot.parse(body)
      : action === "edit"
        ? details.parse(body)
        : { deletedAt: action === "remove" ? new Date() : null });
  if (!Object.keys(change).length) throw invalid();
  const item = { ...old, ...change };
  const move = action === "move" || action === "add";
  if (move && !item.dayDate) item.dayDate = null;
  let outside = old?.outsideDates && !move;
  if (
    item.dayDate &&
    (item.dayDate < trip.startDate || item.dayDate > trip.endDate)
  ) {
    if (action !== "restore") throw invalid();
    outside = true;
    item.dayDate = null;
  }
  if (move)
    item.position = await position(
      db,
      user,
      trip.id,
      key,
      item.dayDate,
      input ?? slot.parse(body),
      !!input,
    );
  if (item.savedPlaceId && item.savedPlaceId !== old?.savedPlaceId) {
    const place = (
      await db.query(places + " AND id=$2", [trip.id, item.savedPlaceId])
    ).rows[0];
    if (!place) throw invalid();
    item.locationName = place.name;
    item.lat = place.lat;
    item.lng = place.lng;
  }
  if ((item.lat == null) !== (item.lng == null)) throw invalid();
  item.durationMinutes = duration(
    item.startTime,
    item.endTime,
    item.durationMinutes,
  );
  const values = [
    key,
    trip.id,
    item.dayDate,
    item.position,
    item.itemType,
    item.title,
    item.notes,
    item.startTime,
    item.endTime,
    item.durationMinutes,
    item.savedPlaceId,
    item.locationName,
    item.lat,
    item.lng,
    item.costEstimate?.amountMinor,
    item.costEstimate?.currency,
  ];
  if (input) {
    const result = await db.query(
      `INSERT INTO itinerary_items(id,trip_id,day_date,position,item_type,title,notes,start_time,end_time,duration_minutes,saved_place_id,location_name,lat,lng,cost_estimate_minor,cost_currency,created_by)
VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) ON CONFLICT DO NOTHING`,
      [...values, user],
    );
    if (!result.rowCount) throw invalid();
  } else {
    const clocks = Object.fromEntries(
      Object.keys(item)
        .filter(
          (k) =>
            !["beforeItemId", "afterItemId"].includes(k) && item[k] !== old[k],
        )
        .map((k) => [k, old.version + 1]),
    );
    await db.query(
      `UPDATE itinerary_items SET day_date=$3,position=$4,item_type=$5,title=$6,notes=$7,start_time=$8,end_time=$9,duration_minutes=$10,saved_place_id=$11,location_name=$12,lat=$13,lng=$14,cost_estimate_minor=$15,cost_currency=$16,deleted_at=$17,version=version+1,updated_at=now(),field_clocks=field_clocks||$18::jsonb,
outside_day=CASE WHEN $19 THEN coalesce(outside_day,day_date) END,outside_version=CASE WHEN $19 THEN outside_version END
WHERE id=$1 AND trip_id=$2`,
      [...values, item.deletedAt, clocks, outside],
    );
  }
  if (action === "remove")
    await db.query(
      "INSERT INTO audit_events(trip_id,actor_user_id,action,entity_type,entity_id) VALUES($1,$2,'itinerary_item.delete','itinerary_item',$3)",
      [trip.id, user, key],
    );
  await record(db, trip.id, user, "itinerary_item", key, action === "remove");
  return {
    status: input ? 201 : action === "remove" ? 204 : 200,
    value: action === "remove" ? undefined : await getItem(db, trip.id, key),
  };
}
