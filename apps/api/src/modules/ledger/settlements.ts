import type { PoolClient } from "pg";
import { notify } from "../../platform/notify";
import { z } from "zod";
import { v7 } from "uuid";
import { paymentActions } from "@voyage/permissions";
import type { Settlement, Decision } from "@voyage/money";
import { Problem, invalid, digest } from "../identity/security";
import { read } from "../trips/store";
import { record } from "../../platform/changes";
import { filters, encodeCursor, decodeCursor } from "../trips/validation";

const member = z.uuid().toLowerCase();
export const payment = z
  .strictObject({
    id: z.uuidv7().optional(),
    expectedCurrency: z
      .string()
      .regex(/^[A-Z]{3}$/)
      .optional(),
    fromMemberId: member,
    toMemberId: member,
    amountMinor: z.int().positive(),
    method: z.string().trim().max(100).optional(),
    note: z.string().max(5000).optional(),
    settledOn: z.iso.date().refine((s) => !s.startsWith("0000")),
  })
  .refine((p) => p.fromMemberId !== p.toMemberId);
export const transition = z.strictObject({
  decision: z.enum(["confirm", "reject", "cancel"]),
});
export type PaymentCommand = {
  action: "settlement";
  id: string;
  entityId?: string;
  decision?: Decision;
  etag?: string;
  body?: unknown;
  key?: string;
};
export type PaymentResult = {
  value: Settlement;
  replay?: boolean;
  status: number;
};
const projection = `SELECT id,trip_id AS "tripId",from_member_id AS "fromMemberId",to_member_id AS "toMemberId",json_build_object('amountMinor',amount_minor,'currency',currency) amount,status,method,note,settled_on::text AS "settledOn",confirmed_at AS "confirmedAt",version FROM settlements WHERE trip_id=$1 AND deleted_at IS NULL`;
export async function payments(db: PoolClient, id: string, ids?: string[]) {
  return (
    await db.query<Settlement>(
      projection + (ids ? " AND id=ANY($2::uuid[])" : ""),
      ids ? [id, ids] : [id],
    )
  ).rows;
}
export async function listPayments(db: PoolClient, id: string, query: unknown) {
  const { limit, cursor } = z
    .strictObject({ limit: filters.shape.limit, cursor: filters.shape.cursor })
    .parse(query);
  const scope = "payments/" + id;
  const { rows } = await db.query<Settlement>(
    projection + " AND ($2::uuid IS NULL OR id<$2) ORDER BY id DESC LIMIT $3",
    [id, decodeCursor(cursor, scope), limit + 1],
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
export async function writePayment(
  db: PoolClient,
  user: string,
  cmd: PaymentCommand,
): Promise<PaymentResult> {
  const { id, decision } = cmd;
  const trip = await read(
    db,
    user,
    id,
    decision && decision !== "cancel" ? "trip.read" : "settlement.write",
    true,
  );
  if (trip.archivedAt) throw new Problem("TRIP_ARCHIVED");
  const people = (
    await db.query(
      "SELECT id,user_id FROM trip_members WHERE trip_id=$1 AND deleted_at IS NULL",
      [id],
    )
  ).rows;
  const me = people.find((p) => p.user_id === user)?.id;
  const input = decision ? undefined : payment.parse(cmd.body);
  const eid = input ? (input.id ?? v7()) : z.uuid().parse(cmd.entityId);
  const key = input
    ? z.string().min(8).max(128).optional().parse(cmd.key)
    : undefined;
  const path = "/v1/trips/" + id + "/settlements",
    hash = digest(JSON.stringify(input ?? null)).toString("hex");
  if (key) {
    await db.query(
      "DELETE FROM idempotency_keys WHERE user_id=$1 AND key=$2 AND created_at<=now()-interval '24 hours'",
      [user, key],
    );
    const [prior] = (
      await db.query(
        "SELECT * FROM idempotency_keys WHERE user_id=$1 AND key=$2",
        [user, key],
      )
    ).rows;
    if (prior) {
      if (prior.path !== path || prior.request_hash !== hash)
        throw new Problem("IDEMPOTENCY_KEY_REUSED");
      return { status: 201, value: prior.response_body, replay: true };
    }
  }
  if (input) {
    if (input.expectedCurrency && input.expectedCurrency !== trip.baseCurrency)
      throw new Problem("CURRENCY_UNSUPPORTED");
    if (
      ![input.fromMemberId, input.toMemberId].every((m) =>
        people.some((p) => p.id === m),
      )
    )
      throw new Problem("MEMBER_NOT_IN_TRIP");
    if (me !== input.fromMemberId && me !== input.toMemberId)
      throw new Problem("FORBIDDEN");
    const confirmed = me === input.toMemberId;
    const added = await db.query(
      `INSERT INTO settlements(id,trip_id,from_member_id,to_member_id,amount_minor,currency,status,method,note,settled_on,created_by,confirmed_by,confirmed_at)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,CASE WHEN $7='confirmed' THEN now() END) ON CONFLICT DO NOTHING`,
      [
        eid,
        id,
        input.fromMemberId,
        input.toMemberId,
        input.amountMinor,
        trip.baseCurrency,
        confirmed ? "confirmed" : "pending",
        input.method,
        input.note,
        input.settledOn,
        user,
        confirmed ? user : null,
      ],
    );
    if (!added.rowCount) throw invalid();
  } else if (decision) {
    const [old] = await payments(db, id, [eid]);
    if (!old) throw new Problem("NOT_FOUND");
    if (trip.myRole === "viewer" && old.toMemberId !== me)
      throw new Problem("FORBIDDEN");
    if (!cmd.etag) throw new Problem("PRECONDITION_REQUIRED");
    if (cmd.etag !== '"' + old.version + '"')
      throw new Problem("VERSION_CONFLICT", undefined, old);
    if (!paymentActions(trip.myRole, me, old).includes(decision))
      throw new Problem("SETTLEMENT_INVALID_STATE");
    const status = {
      confirm: "confirmed",
      reject: "rejected",
      cancel: "cancelled",
    }[decision];
    await db.query(
      "UPDATE settlements SET status=$3,confirmed_at=CASE WHEN $3='confirmed' THEN now() END,confirmed_by=$4,version=version+1,updated_at=now() WHERE trip_id=$1 AND id=$2",
      [id, eid, status, decision === "confirm" ? user : null],
    );
  }
  const [value] = await payments(db, id, [eid]);
  if (value.status === "confirmed") await checkLedgerRange(db, id);
  const target =
    value.status === "confirmed" || value.status === "rejected"
      ? value.fromMemberId
      : value.toMemberId;
  if (value.status === "confirmed" || value.status === "pending")
    await notify(
      db,
      id,
      user,
      value.status === "confirmed"
        ? "settlement_confirmed"
        : "settlement_requested",
      target,
    );
  await record(db, id, user, "settlement", eid, false, false, {
    recipient: target,
    status: value.status,
  });
  await db.query(
    "INSERT INTO audit_events(trip_id,actor_user_id,action,entity_type,entity_id,metadata) VALUES($1,$2,$3,'settlement',$4,$5)",
    [id, user, "settlement." + value.status, eid, { version: value.version }],
  );
  if (key)
    await db.query(
      "INSERT INTO idempotency_keys(user_id,key,method,path,request_hash,response_status,response_body) VALUES($1,$2,'POST',$3,$4,201,$5)",
      [user, key, path, hash, value],
    );
  return { value, status: input ? 201 : 200 };
}
export async function checkLedgerRange(db: PoolClient, id: string) {
  const { rows } = await db.query(
    `SELECT (SELECT coalesce(sum(base_amount_minor),0) FROM expenses WHERE trip_id=$1 AND deleted_at IS NULL)+(SELECT coalesce(sum(amount_minor),0) FROM settlements WHERE trip_id=$1 AND status='confirmed' AND deleted_at IS NULL) AS total`,
    [id],
  );
  if (BigInt(rows[0].total) > BigInt(Number.MAX_SAFE_INTEGER)) throw invalid();
}
