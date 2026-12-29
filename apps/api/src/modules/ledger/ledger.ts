import { notify } from "../../platform/notify";
import { checkLedgerRange } from "./settlements";
import type { PoolClient } from "pg";
import { v7 } from "uuid";
import { z } from "zod";
import { convert, inputsOf, type Expense, type Split } from "@voyage/money";
import { Problem, invalid, digest } from "../identity/security";
import { read, type Trip } from "../trips/store";
import { filters, encodeCursor, decodeCursor } from "../trips/validation";
import { record } from "../../platform/changes";

const member = z.uuid().toLowerCase();
const fields = {
  title: z.string().trim().min(1).max(160),
  category: z
    .enum([
      "lodging",
      "transport",
      "food",
      "activities",
      "shopping",
      "fees",
      "other",
    ])
    .default("other"),
  amount: z.strictObject({
    amountMinor: z.int().positive(),
    currency: z.string().regex(/^[A-Z]{3}$/),
  }),
  expectedCurrency: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .optional(),
  fxRate: z
    .string()
    .regex(/^[0-9]{1,10}(?:\.[0-9]{1,8})?$/)
    .optional(),
  paidByMemberId: member,
  expenseDate: z.iso.date().refine((s) => !s.startsWith("0000")),
  splitMethod: z.enum(["equal", "exact", "percent", "shares"]),
  splits: z
    .array(
      z.strictObject({
        memberId: member,
        amountMinor: z.int().optional(),
        percentBps: z.int().optional(),
        shares: z.int().optional(),
      }),
    )
    .min(1)
    .max(30),
  notes: z.string().max(5000).optional(),
};
export const createExpense = z.strictObject({
  ...fields,
  id: z.uuidv7().optional(),
  itineraryItemId: z.uuid().optional(),
});
export const editExpense = z
  .strictObject({
    ...fields,
    category: fields.category.removeDefault(),
    notes: fields.notes.nullable(),
  })
  .partial()
  .refine(
    (p) =>
      Object.keys(p).length > 0 &&
      (!(p.amount || p.fxRate || p.splitMethod) || !!p.splits),
  );
export type LedgerCommand = {
  action: "expense";
  id: string;
  entityId?: string;
  operation: "create" | "update" | "delete" | "restore";
  body?: unknown;
  etag?: string;
  key?: string;
};
export type LedgerResult = {
  value?: Expense;
  status: number;
  replay?: boolean;
};

const projection = `SELECT e.id,e.trip_id AS "tripId",title,category,
json_build_object('amountMinor',amount_minor,'currency',currency) AS amount,fx_rate::text AS "fxRate",
json_build_object('amountMinor',base_amount_minor,'currency',base_currency) AS "baseAmount",
paid_by_member_id AS "paidByMemberId", expense_date::text AS "expenseDate",split_method AS "splitMethod",
(SELECT json_agg(json_build_object('memberId',member_id,'shareMinor',share_minor,'baseShareMinor',base_share_minor,'weight',weight) ORDER BY member_id) FROM expense_splits WHERE expense_id=e.id) AS splits,
notes,itinerary_item_id AS "itineraryItemId",version,created_by AS "createdBy",updated_at AS "updatedAt",deleted_at AS "deletedAt"
FROM expenses e WHERE trip_id=$1`;
export async function expenses(db: PoolClient, id: string, ids?: string[]) {
  return (
    await db.query<Expense>(
      projection + (ids ? " AND e.id=ANY($2::uuid[])" : ""),
      ids ? [id, ids] : [id],
    )
  ).rows;
}
export async function getExpense(
  db: PoolClient,
  id: string,
  key: string,
  deleted = false,
) {
  const [row] = await expenses(db, id, [key]);
  if (!row || (!deleted && row.deletedAt)) throw new Problem("NOT_FOUND");
  return row;
}
export async function listExpenses(db: PoolClient, trip: Trip, query: unknown) {
  const { limit, cursor, includeDeleted } = z
    .strictObject({
      limit: filters.shape.limit,
      cursor: filters.shape.cursor,
      includeDeleted: z.enum(["true", "false"]).optional(),
    })
    .parse(query);
  const deleted = includeDeleted === "true";
  if (deleted && trip.myRole === "viewer") throw new Problem("FORBIDDEN");
  const scope = JSON.stringify(["expenses", trip.id, deleted]);
  const last = decodeCursor(cursor, scope);
  const { rows } = await db.query<Expense>(
    projection +
      ` AND ($2 OR deleted_at IS NULL) AND ($3::uuid IS NULL OR (expense_date,e.id)<(SELECT expense_date,id FROM expenses WHERE trip_id=$1 AND id=$3)) ORDER BY expense_date DESC,e.id DESC LIMIT $4`,
    [trip.id, deleted, last, limit + 1],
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
// Caller holds the trip lock. One statement includes both historical parties and the sequence.
export async function ledgerBalances(db: PoolClient, trip: Trip) {
  const { rows } = await db.query(
    `WITH live AS (SELECT * FROM expenses WHERE trip_id=$1 AND deleted_at IS NULL),
 paid AS (SELECT paid_by_member_id id,sum(base_amount_minor) n FROM live GROUP BY 1),
 owed AS (SELECT member_id id,sum(base_share_minor) n FROM live JOIN expense_splits s ON s.expense_id=live.id GROUP BY 1)
, flow AS (SELECT v.id,sum(v.amount) n FROM settlements s CROSS JOIN LATERAL (VALUES (s.from_member_id,s.amount_minor),(s.to_member_id,-s.amount_minor)) v(id,amount) WHERE s.trip_id=$1 AND s.status='confirmed' AND s.deleted_at IS NULL GROUP BY v.id)
 SELECT m.id,coalesce(f.n,0) settled,coalesce(p.n,0) paid,coalesce(o.n,0) owed,t.change_seq FROM trip_members m JOIN trips t ON m.trip_id=t.id
 LEFT JOIN flow f ON f.id=m.id LEFT JOIN paid p ON p.id=m.id LEFT JOIN owed o ON o.id=m.id
 WHERE t.id=$1 AND (m.deleted_at IS NULL OR p.id IS NOT NULL OR o.id IS NOT NULL OR f.id IS NOT NULL) ORDER BY m.id`,
    [trip.id],
  );
  const money = (amountMinor: number) => ({
    amountMinor,
    currency: trip.baseCurrency,
  });
  return {
    baseCurrency: trip.baseCurrency,
    asOfSeq: Number(rows[0].change_seq),
    balances: rows.map((r) => ({
      memberId: r.id,
      paid: money(Number(r.paid)),
      owed: money(Number(r.owed)),
      settled: money(Number(r.settled)),
      net: money(Number(r.paid) - Number(r.owed) + Number(r.settled)),
    })),
  };
}

export async function writeExpense(
  db: PoolClient,
  user: string,
  cmd: LedgerCommand,
): Promise<LedgerResult> {
  const trip = await read(db, user, cmd.id, "expense.write", true);
  if (trip.archivedAt) throw new Problem("TRIP_ARCHIVED");
  const { operation, id } = cmd;
  const input =
    operation === "create" ? createExpense.parse(cmd.body) : undefined;
  const key = input
    ? z.string().min(8).max(128).optional().parse(cmd.key)
    : undefined;
  const path = "/v1/trips/" + id + "/expenses";
  const hash = digest(JSON.stringify(input ?? null)).toString("hex");
  if (key) {
    await db.query(
      "DELETE FROM idempotency_keys WHERE user_id=$1 AND key=$2 AND created_at<=now()-interval '24 hours'",
      [user, key],
    );
    const prior = (
      await db.query(
        "SELECT * FROM idempotency_keys WHERE user_id=$1 AND key=$2",
        [user, key],
      )
    ).rows[0];
    if (prior) {
      if (prior.path !== path || prior.request_hash !== hash)
        throw new Problem("IDEMPOTENCY_KEY_REUSED");
      return { value: prior.response_body, status: 201, replay: true };
    }
  }
  const eid = input ? (input.id ?? v7()) : z.uuid().parse(cmd.entityId);
  if (!input)
    await db.query(
      "SELECT id FROM expenses WHERE trip_id=$1 AND id=$2 FOR UPDATE",
      [id, eid],
    );
  const old = input ? undefined : await getExpense(db, id, eid, true);
  if (old) {
    if (operation === "restore") {
      if (old.baseAmount.currency !== trip.baseCurrency)
        throw new Problem("CURRENCY_UNSUPPORTED");
      if (
        !old.deletedAt ||
        Date.now() - new Date(old.deletedAt).getTime() > 30 * 86400000
      )
        throw new Problem("NOT_FOUND");
    } else {
      if (old.deletedAt) throw new Problem("ENTITY_DELETED");
      if (!cmd.etag) throw new Problem("PRECONDITION_REQUIRED");
    }
    if (cmd.etag && cmd.etag !== '"' + old.version + '"')
      throw new Problem("VERSION_CONFLICT", undefined, old);
  }
  const version = (old?.version ?? 0) + 1;
  if (operation === "delete") {
    await db.query(
      "UPDATE expenses SET deleted_at=now(),updated_at=now(),version=version+1 WHERE trip_id=$1 AND id=$2",
      [id, eid],
    );
  } else {
    const patch =
      operation === "update" || (operation === "restore" && cmd.body)
        ? editExpense.parse(cmd.body)
        : {};
    const e = input ?? { ...old!, splits: inputsOf(old!), ...patch };
    if (
      !Intl.supportedValuesOf("currency").includes(e.amount.currency) ||
      (e.expectedCurrency && e.expectedCurrency !== trip.baseCurrency) ||
      (patch.amount &&
        patch.amount.currency !== old?.amount.currency &&
        !patch.fxRate &&
        !input)
    )
      throw new Problem("CURRENCY_UNSUPPORTED");
    if (e.amount.currency !== trip.baseCurrency && !e.fxRate)
      throw new Problem("FX_RATE_REQUIRED");
    let parts: Split[], baseAmount;
    try {
      ({ splits: parts, baseAmount } = convert(e, trip.baseCurrency));
    } catch {
      throw new Problem("SPLIT_SUM_MISMATCH");
    }
    const refs = new Set([e.paidByMemberId, ...parts.map((s) => s.memberId)]);
    const active = await db.query(
      "SELECT id FROM trip_members WHERE trip_id=$1 AND id=ANY($2::uuid[]) AND deleted_at IS NULL",
      [id, [...refs]],
    );
    if (active.rowCount !== refs.size) throw new Problem("MEMBER_NOT_IN_TRIP");
    if (
      input?.itineraryItemId &&
      !(
        await db.query(
          "SELECT 1 FROM itinerary_items WHERE id=$1 AND trip_id=$2 AND deleted_at IS NULL",
          [input.itineraryItemId, id],
        )
      ).rowCount
    )
      throw invalid();
    const limits = (
      await db.query(
        "SELECT count(*) n,coalesce(sum(base_amount_minor),0) total FROM expenses WHERE trip_id=$1 AND deleted_at IS NULL AND id<>$2",
        [id, eid],
      )
    ).rows[0];
    if (Number(limits.n) >= 5000) {
      const problem = invalid();
      problem.message = "This trip has reached 5,000 expenses.";
      throw problem;
    }
    if (
      BigInt(limits.total) + BigInt(baseAmount.amountMinor) >
      BigInt(Number.MAX_SAFE_INTEGER)
    )
      throw invalid();
    const values = [
      eid,
      id,
      e.title,
      e.category,
      e.amount.amountMinor,
      e.amount.currency,
      e.paidByMemberId,
      e.expenseDate,
      e.splitMethod,
      e.notes,
    ];
    if (input) {
      const added = await db.query(
        `INSERT INTO expenses(id,trip_id,title,category,amount_minor,base_amount_minor,currency,paid_by_member_id,expense_date,split_method,notes,created_by,itinerary_item_id,fx_rate)
 VALUES($1,$2,$3,$4,$5,$13,$6,$7,$8,$9,$10,$11,$12,$14) ON CONFLICT DO NOTHING`,
        [
          ...values,
          user,
          input.itineraryItemId,
          baseAmount.amountMinor,
          e.fxRate ?? "1",
        ],
      );
      if (!added.rowCount) throw invalid();
    } else {
      const clocks = Object.fromEntries(
        Object.keys(patch).map((k) => [k, version]),
      );
      await db.query(
        `UPDATE expenses SET title=$3,category=$4,amount_minor=$5,base_amount_minor=$12,fx_rate=$13,currency=$6,paid_by_member_id=$7,expense_date=$8,split_method=$9,notes=$10,deleted_at=NULL,updated_at=now(),version=version+1,field_clocks=field_clocks||$11::jsonb WHERE id=$1 AND trip_id=$2`,
        [...values, clocks, baseAmount.amountMinor, e.fxRate ?? "1"],
      );
      await db.query("DELETE FROM expense_splits WHERE expense_id=$1", [eid]);
    }
    await db.query(
      `INSERT INTO expense_splits(expense_id,member_id,share_minor,base_share_minor,weight)
 SELECT $1,m,s,b,w FROM unnest($2::uuid[],$3::bigint[],$4::bigint[],$5::bigint[]) AS parts(m,s,w,b)`,
      [
        eid,
        parts.map((p) => p.memberId),
        parts.map((p) => p.shareMinor),
        parts.map((p) => p.weight),
        parts.map((p) => p.baseShareMinor),
      ],
    );
  }
  if (operation !== "delete") await checkLedgerRange(db, id);
  await record(db, id, user, "expense", eid, operation === "delete");
  await db.query(
    "INSERT INTO audit_events(trip_id,actor_user_id,action,entity_type,entity_id,metadata) VALUES($1,$2,$3,'expense',$4,$5)",
    [id, user, "expense." + operation, eid, { version }],
  );
  if (operation === "create") await notify(db, id, user, "expense_added");
  if (operation === "delete") return { status: 204 };
  const value = await getExpense(db, id, eid);
  if (key)
    await db.query(
      "INSERT INTO idempotency_keys(user_id,key,method,path,request_hash,response_status,response_body) VALUES($1,$2,'POST',$3,$4,201,$5)",
      [user, key, path, hash, value],
    );
  return { value, status: input ? 201 : 200 };
}
