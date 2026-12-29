import { writeEntry, type EntryCommand, type Entry } from "../planner/entries";
import {
  writePayment,
  type PaymentCommand,
  type PaymentResult,
} from "../ledger/settlements";
import {
  writeExpense,
  type LedgerCommand,
  type LedgerResult,
} from "../ledger/ledger";
import { record } from "../../platform/changes";
import { Injectable } from "@nestjs/common";
import type { PoolClient } from "pg";
import { v7 } from "uuid";
import { z } from "zod";
import { Problem, invalid, digest } from "../identity/security";
import { Database } from "../identity/database";
import { read, type Trip } from "./store";
import { create, update, fingerprint, validateRange } from "./validation";

import { writeItem, savePlace, type PlanCommand } from "../itinerary/planner";
type Plan = {
  action: "plan";
  id: string;
  operation: PlanCommand["action"] | "place";
  key?: string;
  itemId?: string;
  body: unknown;
  etag?: string;
};
type PlanResult = {
  value?: { version: number };
  status: number;
  replay?: boolean;
};
async function plan(
  db: PoolClient,
  user: string,
  cmd: Plan,
): Promise<PlanResult> {
  const trip = await read(db, user, cmd.id, "planner.write", true);
  if (trip.archivedAt) throw new Problem("TRIP_ARCHIVED");
  const { operation, body } = cmd;
  const key = ["place", "add"].includes(operation)
    ? z.string().min(8).max(128).optional().parse(cmd.key)
    : undefined;
  const path =
    "/v1/trips/" +
    trip.id +
    (operation === "place" ? "/places" : "/itinerary-items");
  const hash = digest(JSON.stringify(body ?? null)).toString("hex");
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
      return {
        value: prior.response_body,
        status: prior.response_status,
        replay: true,
      };
    }
  }
  const result =
    operation === "place"
      ? await savePlace(db, user, trip, body)
      : await writeItem(db, user, trip, {
          action: operation,
          key: cmd.itemId,
          body,
          etag: cmd.etag,
        });
  if (key)
    await db.query(
      "INSERT INTO idempotency_keys(user_id,key,method,path,request_hash,response_status,response_body) VALUES($1,$2,'POST',$3,$4,$5,$6)",
      [user, key, path, hash, result.status, result.value],
    );
  return result;
}
type Command =
  | { action: "create"; body: unknown; key?: string }
  | {
      action: "archive" | "unarchive" | "delete" | "update";
      id: string;
      etag?: string;
      body?: unknown;
      undo?: boolean;
    };
type Result = { trip?: Trip; status: number; replay?: boolean; moved?: number };
async function createTrip(
  db: PoolClient,
  user: string,
  body: unknown,
  key?: string,
): Promise<Result> {
  const t = create.parse(body);
  validateRange(t);
  const hash = fingerprint(t);
  if (key !== undefined) {
    z.string().min(8).max(128).parse(key);
    await db.query(
      "DELETE FROM idempotency_keys WHERE user_id=$1 AND key=$2 AND created_at<=now()-interval '24 hours'",
      [user, key],
    );
    const {
      rows: [prior],
    } = await db.query(
      "SELECT * FROM idempotency_keys WHERE user_id=$1 AND key=$2",
      [user, key],
    );
    if (prior) {
      if (prior.request_hash !== hash || prior.path !== "/v1/trips")
        throw new Problem("IDEMPOTENCY_KEY_REUSED");
      await read(db, user, prior.response_body.id);
      return {
        trip: prior.response_body,
        status: prior.response_status,
        replay: true,
      };
    }
  }
  const id = t.id ?? v7();
  const result = await db.query(
    `INSERT INTO trips(id,title,description,destination_name,destination_lat,destination_lng,start_date,end_date,timezone,base_currency,created_by,creation_hash)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT(id) DO NOTHING`,
    [
      id,
      t.title,
      t.description,
      t.destinationName,
      t.destinationLat,
      t.destinationLng,
      t.startDate,
      t.endDate,
      t.timezone,
      t.baseCurrency,
      user,
      hash,
    ],
  );
  if (result.rowCount) {
    const member = v7();
    await db.query(
      "INSERT INTO trip_members(id,trip_id,user_id,display_name,role) SELECT $1,$2,id,display_name,'owner' FROM users WHERE id=$3",
      [member, id, user],
    );
    await record(db, id, user, "trip", id);
    await record(db, id, user, "member", member);
  } else {
    const found = await db.query(
      "SELECT 1 FROM trips WHERE id=$1 AND created_by=$2 AND creation_hash=$3 AND deleted_at IS NULL",
      [id, user, hash],
    );
    if (!found.rowCount) throw invalid();
  }
  const trip = await read(db, user, id);
  const status = result.rowCount ? 201 : 200;
  if (key)
    await db.query(
      `INSERT INTO idempotency_keys(user_id,key,method,path,request_hash,response_status,response_body)
 VALUES($1,$2,'POST','/v1/trips',$3,$4,$5)`,
      [user, key, hash, status, trip],
    );
  return { trip, status, replay: status === 200 };
}

@Injectable()
export class MutationService {
  async apply(db: PoolClient, user: string, cmd: EntryCommand): Promise<Entry>;
  async apply(
    db: PoolClient,
    user: string,
    cmd: PaymentCommand,
  ): Promise<PaymentResult>;
  async apply(
    db: PoolClient,
    user: string,
    cmd: LedgerCommand,
  ): Promise<LedgerResult>;
  async apply(db: PoolClient, user: string, cmd: Plan): Promise<PlanResult>;
  async apply(db: PoolClient, user: string, cmd: Command): Promise<Result>;
  async apply(
    db: PoolClient,
    user: string,
    cmd: EntryCommand | Command | Plan | LedgerCommand | PaymentCommand,
  ): Promise<Entry | Result | PlanResult | PaymentResult> {
    if (cmd.action === "entry") return writeEntry(db, user, cmd);
    if (cmd.action === "settlement") return writePayment(db, user, cmd);
    if (cmd.action === "expense") return writeExpense(db, user, cmd);
    if (cmd.action === "plan") return plan(db, user, cmd);
    if (cmd.action === "create") return createTrip(db, user, cmd.body, cmd.key);
    const id = z.uuid().parse(cmd.id);
    const trip = await read(db, user, id, `trip.${cmd.action}`, true);
    if (cmd.action === "update" && trip.archivedAt)
      throw new Problem("TRIP_ARCHIVED");
    if (cmd.action === "update" || cmd.action === "delete") {
      if (!cmd.etag) throw new Problem("PRECONDITION_REQUIRED");
      if (cmd.etag !== '"' + trip.version + '"')
        throw new Problem("VERSION_CONFLICT", undefined, trip);
    }
    let moved = 0;
    if (cmd.action === "update") {
      const patch = update.parse(cmd.body);
      const next = { ...trip, ...patch };
      validateRange(next);
      if (
        next.baseCurrency !== trip.baseCurrency &&
        (
          await db.query(
            "SELECT 1 FROM expenses WHERE trip_id=$1 AND deleted_at IS NULL UNION ALL SELECT 1 FROM settlements WHERE trip_id=$1 AND deleted_at IS NULL LIMIT 1",
            [id],
          )
        ).rowCount
      )
        throw new Problem("BASE_CURRENCY_LOCKED");
      if (cmd.undo && (!patch.startDate || !patch.endDate)) throw invalid();
      const clocks = Object.fromEntries(
        Object.keys(patch).map((k) => [k, trip.version + 1]),
      );
      await db.query(
        `UPDATE trips SET title=$2,description=$3,destination_name=$4,destination_lat=$5,destination_lng=$6,start_date=$7,end_date=$8,timezone=$9,base_currency=$10,field_clocks=field_clocks||$11::jsonb WHERE id=$1`,
        [
          id,
          next.title,
          next.description,
          next.destinationName,
          next.destinationLat,
          next.destinationLng,
          next.startDate,
          next.endDate,
          next.timezone,
          next.baseCurrency,
          clocks,
        ],
      );
      if (next.startDate !== trip.startDate || next.endDate !== trip.endDate) {
        const { rows } = await db.query(
          `UPDATE itinerary_items SET
 day_date=CASE WHEN day_date IS NULL THEN outside_day END,
 outside_day=day_date, outside_version=CASE WHEN day_date IS NOT NULL THEN $4::int+1 END,
 updated_at=now(),version=version+1,field_clocks=field_clocks||jsonb_build_object('dayDate',version+1)
 WHERE trip_id=$1 AND deleted_at IS NULL AND
 (day_date NOT BETWEEN $2 AND $3 OR ($5 AND day_date IS NULL AND outside_version=$4 AND outside_day BETWEEN $2 AND $3))
 RETURNING id,outside_day`,
          [id, next.startDate, next.endDate, trip.version, !!cmd.undo],
        );
        for (const item of rows) {
          if (item.outside_day) moved++;
          await record(db, id, user, "itinerary_item", item.id);
        }
      }
    } else if (cmd.action === "delete") {
      await db.query("DELETE FROM notifications WHERE trip_id=$1", [id]);
      await db.query("UPDATE trips SET deleted_at=now() WHERE id=$1", [id]);
      await db.query(
        "INSERT INTO audit_events(trip_id,actor_user_id,action,entity_type,entity_id) VALUES($1,$2,'trip.delete','trip',$1)",
        [id, user],
      );
    } else {
      const archive = cmd.action === "archive";
      if (archive === !!trip.archivedAt) return { trip, status: 200 };
      await db.query(
        "UPDATE trips SET archived_at=CASE WHEN $2 THEN now() END WHERE id=$1",
        [id, archive],
      );
    }
    await db.query(
      "UPDATE trips SET version=version+1,updated_at=now() WHERE id=$1",
      [id],
    );
    await record(db, id, user, "trip", id, cmd.action === "delete");
    return cmd.action === "delete"
      ? { status: 204 }
      : { trip: await read(db, user, id), status: 200, moved };
  }
}

@Injectable()
export class Retention {
  constructor(private readonly database: Database) {}
  private timer?: NodeJS.Timeout;
  onModuleInit() {
    if (!process.env.DATABASE_URL) return;
    const run = () =>
      this.purge().catch(() => console.error("Trip retention unavailable"));
    void run();
    this.timer = setInterval(run, 86400000).unref();
  }
  onModuleDestroy() {
    clearInterval(this.timer);
  }
  async purge() {
    await this.database.transaction(async (db) => {
      await db.query(
        "DELETE FROM ai_messages WHERE created_at <= now()-interval '90 days'",
      );
      await db.query(
        "DELETE FROM ai_conversations WHERE updated_at <= now()-interval '90 days'",
      );
      await db.query(
        "DELETE FROM ai_proposals WHERE coalesce(decided_at,expires_at) <= now()-interval '30 days'",
      );
      await db.query(
        "DELETE FROM notifications WHERE created_at<=now()-interval '180 days' OR read_at<=now()-interval '90 days'",
      );
      await db.query(
        "DELETE FROM audit_events WHERE created_at <= now()-interval '12 months'",
      );
      await db.query(`WITH removed AS (DELETE FROM change_log WHERE created_at <= now()-interval '90 days' RETURNING trip_id,seq)
 UPDATE trips t SET compacted_through_seq=greatest(t.compacted_through_seq,r.seq)
 FROM (SELECT trip_id,max(seq) seq FROM removed GROUP BY trip_id) r WHERE t.id=r.trip_id`);
      await db.query(
        "DELETE FROM processed_operations WHERE created_at<=now()-interval '30 days'",
      );
      await db.query(
        "UPDATE sync_conflicts SET status='dismissed',resolved_at=now() WHERE status='open' AND created_at<=now()-interval '30 days'",
      );
      await db.query(
        "DELETE FROM sync_conflicts WHERE resolved_at<=now()-interval '90 days'",
      );
      await db.query(
        "DELETE FROM planning_entries WHERE deleted_at<=now()-interval '90 days'",
      );
      await db.query(
        "DELETE FROM outbox_events WHERE event_type='notification.new' AND processed_at<=now()-interval '1 day'",
      );
      await db.query(
        "DELETE FROM expenses WHERE deleted_at<=now()-interval '90 days'",
      );
      await db.query(
        "DELETE FROM itinerary_items WHERE deleted_at<=now()-interval '90 days'",
      );
      await db.query(
        "DELETE FROM idempotency_keys WHERE created_at<=now()-interval '24 hours'",
      );
      await db.query(
        "DELETE FROM outbox_events WHERE aggregate_type='trip' AND aggregate_id IN(SELECT id FROM trips WHERE deleted_at<=now()-interval '30 days')",
      );
      await db.query(
        "DELETE FROM trips WHERE deleted_at<=now()-interval '30 days'",
      );
    });
  }
}
