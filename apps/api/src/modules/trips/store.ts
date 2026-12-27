import { can, type Action, type Role } from "@voyage/permissions";
import type { PoolClient } from "pg";
import { Problem } from "../identity/security";
import { filters, encodeCursor, decodeCursor } from "./validation";

export interface Trip {
  id: string;
  title: string;
  description: string | null;
  destinationName: string;
  destinationLat: number | null;
  destinationLng: number | null;
  startDate: string;
  endDate: string;
  timezone: string;
  baseCurrency: string;
  archivedAt: Date | null;
  myRole: Role;
  memberCount: number;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}
const projection = `SELECT t.id,t.title,t.description,t.destination_name AS "destinationName",
t.destination_lat AS "destinationLat",t.destination_lng AS "destinationLng",
t.start_date::text AS "startDate",t.end_date::text AS "endDate",
t.timezone,t.base_currency AS "baseCurrency",t.archived_at AS "archivedAt",
m.role AS "myRole",t.version,t.created_at AS "createdAt",t.updated_at AS "updatedAt",
(SELECT count(*)::int FROM trip_members WHERE trip_id=t.id AND deleted_at IS NULL) AS "memberCount"
FROM trips t JOIN trip_members m ON t.id=m.trip_id
WHERE m.user_id=$1 AND m.deleted_at IS NULL AND t.deleted_at IS NULL`;

export async function read(
  db: PoolClient,
  user: string,
  id: string,
  action: Action = "trip.read",
  lock = false,
) {
  if (lock) await db.query("SELECT id FROM trips WHERE id=$1 FOR UPDATE", [id]);
  const {
    rows: [trip],
  } = await db.query<Trip>(projection + " AND t.id=$2", [user, id]);
  if (!trip) throw new Problem("NOT_FOUND");
  if (!can(trip.myRole, action)) throw new Problem("FORBIDDEN");
  return trip;
}
export async function list(db: PoolClient, user: string, query: unknown) {
  const { bucket, q, limit, cursor } = filters.parse(query);
  const scope = JSON.stringify([user, bucket, q]);
  const after = decodeCursor(cursor, scope);
  const { rows } = await db.query<Trip>(
    projection +
      `
 AND ($2='all' OR $2=CASE WHEN t.archived_at IS NOT NULL THEN 'archived'
 WHEN t.start_date>(now() AT TIME ZONE t.timezone)::date THEN 'upcoming'
 WHEN t.end_date<(now() AT TIME ZONE t.timezone)::date THEN 'past' ELSE 'ongoing' END)
 AND (strpos(lower(t.title),lower($3))>0 OR strpos(lower(t.destination_name),lower($3))>0)
 AND ($4::uuid IS NULL OR t.id<$4) ORDER BY t.id DESC LIMIT $5`,
    [user, bucket, q, after, limit + 1],
  );
  return {
    data: rows.slice(0, limit),
    page: {
      limit,
      nextCursor:
        rows.length > limit ? encodeCursor(rows[limit - 1].id, scope) : null,
    },
  };
}
export async function members(db: PoolClient, user: string, id: string) {
  await read(db, user, id, "members.list", true);
  const { rows } = await db.query(
    `SELECT m.id,m.kind,m.user_id AS "userId",coalesce(u.display_name,m.display_name) AS "displayName",
 m.role,m.color_token AS "colorToken",u.avatar_url AS "avatarUrl",m.joined_at AS "joinedAt",m.version
 FROM trip_members m LEFT JOIN users u ON u.id=m.user_id
 WHERE m.trip_id=$1 AND m.deleted_at IS NULL ORDER BY (m.role='owner') DESC,m.joined_at,m.id`,
    [id],
  );
  return { data: rows };
}
export async function summary(db: PoolClient, user: string, id: string) {
  const trip = await read(db, user, id, "summary", true);
  const {
    rows: [counts],
  } = await db.query(
    `SELECT count(*)::int AS "itemCount",
 (count(*) FILTER(WHERE day_date IS NULL))::int AS "unscheduledCount",
 $2::date-(now() AT TIME ZONE $3)::date AS "daysUntilStart"
 FROM itinerary_items WHERE trip_id=$1 AND deleted_at IS NULL`,
    [id, trip.startDate, trip.timezone],
  );
  const totals = (
    await db.query(
      `WITH ledger AS (SELECT id,paid_by_member_id,base_amount_minor FROM expenses WHERE trip_id=$1 AND deleted_at IS NULL)
 SELECT coalesce(sum(base_amount_minor),0) spent,coalesce(sum(base_amount_minor) FILTER(WHERE paid_by_member_id=m.id),0)-coalesce((SELECT sum(base_share_minor) FROM expense_splits JOIN ledger ON ledger.id=expense_id WHERE member_id=m.id),0)+coalesce((SELECT sum(CASE WHEN from_member_id=m.id THEN amount_minor ELSE -amount_minor END) FROM settlements WHERE trip_id=$1 AND status='confirmed' AND deleted_at IS NULL AND m.id IN(from_member_id,to_member_id)),0) net,
 (SELECT count(*)::int FROM settlements WHERE trip_id=$1 AND status='pending' AND deleted_at IS NULL) pending,
 (SELECT count(*)::int FROM sync_conflicts WHERE user_id=$2 AND trip_id=$1 AND status='open') conflicts FROM trip_members m LEFT JOIN ledger ON true WHERE m.trip_id=$1 AND m.user_id=$2 AND m.deleted_at IS NULL GROUP BY m.id`,
      [id, user],
    )
  ).rows[0];
  const money = (n: string) => ({
    amountMinor: Number(n),
    currency: trip.baseCurrency,
  });
  return {
    trip,
    ...counts,
    spent: money(totals.spent),
    openBalance: money(totals.net),
    pendingSettlements: totals.pending,
    openConflicts: totals.conflicts,
  };
}
