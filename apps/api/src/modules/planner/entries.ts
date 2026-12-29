import { generateKeyBetween, generateNKeysBetween } from "fractional-indexing";
import type { PoolClient } from "pg";
import { z } from "zod";
import { v7 } from "uuid";
import { Problem, invalid, digest } from "../identity/security";
import { read } from "../trips/store";
import { record } from "../../platform/changes";
const title = z.string().trim().min(1).max(160),
  text = title.max(300),
  id = z.uuid().toLowerCase(),
  assigned = id.nullable();
const note = z.strictObject({
  title,
  body: z.string().max(50000),
  pinned: z.boolean(),
});
const item = z.strictObject({
  text,
  assigneeMemberId: assigned,
  isChecked: z.boolean(),
  position: z.string().max(128),
});
const list = z.strictObject({
  title,
  kind: z.enum(["packing", "todo", "custom"]).default("custom"),
});
export const planningTypes = ["note", "checklist", "checklist_item"] as const;
type Kind = (typeof planningTypes)[number];
export function isEntry(kind: string): kind is Kind {
  return planningTypes.some((k) => k === kind);
}
export type EntryCommand = {
  action: "entry";
  kind: Kind;
  trip: string;
  operation: string;
  body?: unknown;
  entity?: string;
  parent?: string;
  etag?: string;
  key?: string;
};
export type Entry = {
  pinned?: boolean;
  id: string;
  version: number;
  updatedAt: Date;
  deletedAt?: Date;
  checklistId?: string;
  position?: string;
  isChecked?: boolean;
};
const select = `SELECT id,entity_type,version,data,updated_at,parent_id,deleted_at FROM planning_entries WHERE trip_id=$1`;
function dto(r: Run, trip: string): Entry {
  const base = { id: r.id, version: r.version };
  if (r.deleted_at) return { ...base, deletedAt: r.deleted_at } as Entry;
  return {
    ...base,
    ...r.data,
    ...(r.parent_id ? { checklistId: r.parent_id } : { tripId: trip }),
    ...(r.entity_type === "note" ? { updatedAt: r.updated_at } : {}),
  } as Entry;
}
type Run = {
  id: string;
  entity_type: Kind;
  version: number;
  data: Record<string, unknown>;
  updated_at: Date;
  deleted_at?: Date;
  parent_id?: string;
};
export async function entries(db: PoolClient, trip: string, ids?: string[]) {
  const result: Record<Kind, Entry[]> = {
    note: [],
    checklist: [],
    checklist_item: [],
  };
  const rows = await db.query<Run>(
    select +
      (ids ? " AND id=ANY($2::uuid[])" : "") +
      ` ORDER BY data->>'position' COLLATE "C",id`,
    ids ? [trip, ids] : [trip],
  );
  for (const row of rows.rows) result[row.entity_type].push(dto(row, trip));
  return result;
}
export async function entry(
  db: PoolClient,
  trip: string,
  kind: Kind,
  key: string,
) {
  const row = (await entries(db, trip, [key]))[kind][0];
  if (!row) throw new Problem("NOT_FOUND");
  return row;
}
export async function writeEntry(
  db: PoolClient,
  user: string,
  c: EntryCommand,
) {
  const { trip, kind, operation } = c;
  const t = await read(db, user, trip, "planner.write", true);
  if (t.archivedAt) throw new Problem("TRIP_ARCHIVED");
  const create = operation === "create",
    remove = operation === "delete";
  const path = [trip, kind, c.parent].join("/");
  const hash = digest(JSON.stringify(c.body ?? {})).toString("hex");
  if (create && c.key) {
    z.string().min(8).max(128).parse(c.key);
    await db.query(
      "DELETE FROM idempotency_keys WHERE user_id=$1 AND key=$2 AND created_at<=now()-interval '24 hours'",
      [user, c.key],
    );
    const prior = (
      await db.query(
        "SELECT * FROM idempotency_keys WHERE user_id=$1 AND key=$2",
        [user, c.key],
      )
    ).rows[0];
    if (prior) {
      if (prior.path !== path || prior.request_hash !== hash)
        throw new Problem("IDEMPOTENCY_KEY_REUSED");
      return prior.response_body as Entry;
    }
  }
  const raw = z.record(z.string(), z.unknown()).parse(c.body ?? {});
  const key = create
    ? (z.uuidv7().optional().parse(raw.id) ?? v7())
    : id.parse(c.entity);
  const old = create ? undefined : await entry(db, trip, kind, key);
  if (old?.deletedAt && operation !== "restore") throw new Problem("NOT_FOUND");
  if (operation === "restore") {
    if (!old?.deletedAt || kind === "checklist") throw new Problem("NOT_FOUND");
    if (c.etag !== '"' + old.version + '"')
      throw new Problem("VERSION_CONFLICT");
    const revived = await db.query(
      "UPDATE planning_entries e SET deleted_at=NULL,updated_at=now(),version=version+1 WHERE trip_id=$1 AND id=$2 AND deleted_at>now()-interval '30 days' AND (parent_id IS NULL OR EXISTS(SELECT 1 FROM planning_entries p WHERE p.id=e.parent_id AND p.deleted_at IS NULL)) RETURNING id",
      [trip, key],
    );
    if (!revived.rowCount) throw new Problem("NOT_FOUND");
    await record(db, trip, user, kind, key);
    return entry(db, trip, kind, key);
  }
  if (old && !c.etag) throw new Problem("PRECONDITION_REQUIRED");
  if (old && c.etag !== '"' + old.version + '"')
    throw new Problem(
      "VERSION_CONFLICT",
      undefined,
      kind === "checklist" ? undefined : old,
    );
  const parent =
    c.parent ??
    old?.checklistId ??
    (kind === "checklist_item" ? id.parse(raw.checklistId) : undefined);
  if (parent) {
    if (old && old.checklistId !== parent) throw new Problem("NOT_FOUND");
    if ((await entry(db, trip, "checklist", parent)).deletedAt)
      throw new Problem("NOT_FOUND");
  }
  const version = (old?.version ?? 0) + 1;
  if (remove) {
    const deleted = await db.query(
      "UPDATE planning_entries SET deleted_at=now(),version=version+1,updated_at=now() WHERE trip_id=$1 AND (id=$2 OR parent_id=$2) AND deleted_at IS NULL RETURNING id,entity_type",
      [trip, key],
    );
    for (const row of deleted.rows) {
      await record(db, trip, user, row.entity_type, row.id, true);
      await db.query(
        "INSERT INTO audit_events(trip_id,actor_user_id,action,entity_type,entity_id) VALUES($1,$2,$3,$4,$5)",
        [trip, user, row.entity_type + ".delete", row.entity_type, row.id],
      );
    }
    return { id: key, version } as Entry;
  }
  if (create) delete raw.id;
  const patch: Record<string, unknown> = {};
  if (kind === "note")
    Object.assign(
      patch,
      create
        ? note.parse({ body: "", pinned: false, ...raw })
        : note.partial().parse(raw),
    );
  else if (kind === "checklist") {
    if (!create) throw invalid();
    Object.assign(patch, list.parse(raw));
  } else {
    if (create && raw.checklistId === parent) delete raw.checklistId;
    Object.assign(
      patch,
      create
        ? item
            .pick({ text: true, assigneeMemberId: true })
            .extend({ isChecked: z.boolean().optional() })
            .extend({
              assigneeMemberId: assigned.default(null),
              afterItemId: id.optional(),
            })
            .parse(raw)
        : item.partial().parse(raw),
    );
    if (create) patch.isChecked ??= false;
    if (
      patch.assigneeMemberId &&
      !(
        await db.query(
          "SELECT 1 FROM trip_members WHERE trip_id=$1 AND id=$2 AND deleted_at IS NULL",
          [trip, patch.assigneeMemberId],
        )
      ).rowCount
    )
      throw new Problem("MEMBER_NOT_IN_TRIP");
    if (patch.isChecked !== undefined) {
      patch.checkedAt = patch.isChecked ? new Date() : null;
      patch.checkedByMemberId = patch.isChecked
        ? (
            await db.query(
              "SELECT id FROM trip_members WHERE trip_id=$1 AND user_id=$2 AND deleted_at IS NULL",
              [trip, user],
            )
          ).rows[0].id
        : null;
    }
  }
  if (!Object.keys(patch).length) throw invalid();
  if (create && kind !== "note") {
    const siblings = (await entries(db, trip))[kind].filter(
      (e) => !e.deletedAt && e.checklistId === parent,
    );
    const i = patch.afterItemId
      ? siblings.findIndex((e) => e.id === patch.afterItemId) + 1
      : siblings.length;
    if (patch.afterItemId && !i) throw invalid();
    delete patch.afterItemId;
    // A concurrent move may leave equal keys. Split the tied run under
    // the trip lock, preserving id order and publishing every new version.
    if (
      i &&
      i < siblings.length &&
      siblings[i - 1].position === siblings[i].position
    ) {
      let end = i;
      while (
        end < siblings.length &&
        siblings[end].position === siblings[i - 1].position
      )
        end++;
      const keys = generateNKeysBetween(
        siblings[i - 1].position!,
        siblings[end]?.position ?? null,
        end - i,
      );
      for (let j = i; j < end; j++) {
        const row = siblings[j];
        row.position = keys[j - i];
        await db.query(
          "UPDATE planning_entries SET data=jsonb_set(data,'{position}',to_jsonb($3::text)),version=version+1,updated_at=now(),field_clocks=field_clocks||jsonb_build_object('position',version+1) WHERE trip_id=$1 AND id=$2",
          [trip, row.id, row.position],
        );
        await record(db, trip, user, kind, row.id);
      }
    }
    patch.position = generateKeyBetween(
      siblings[i - 1]?.position ?? null,
      siblings[i]?.position ?? null,
    );
  }
  if (typeof patch.position === "string") {
    try {
      generateKeyBetween(patch.position, null);
    } catch {
      throw invalid();
    }
  }
  if (create) {
    const added = await db.query(
      "INSERT INTO planning_entries(id,trip_id,entity_type,parent_id,data,assignee) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING",
      [key, trip, kind, parent, patch, patch.assigneeMemberId],
    );
    if (!added.rowCount) throw invalid();
  } else {
    const clocks = Object.fromEntries(
      Object.keys(patch).map((k) => [k, version]),
    );
    await db.query(
      "UPDATE planning_entries SET data=data||$3::jsonb,assignee=CASE WHEN $3::jsonb?'assigneeMemberId' THEN $4 ELSE assignee END,version=version+1,field_clocks=field_clocks||$5::jsonb,updated_at=now() WHERE trip_id=$1 AND id=$2",
      [trip, key, patch, patch.assigneeMemberId, clocks],
    );
  }
  await record(db, trip, user, kind, key);
  const value = await entry(db, trip, kind, key);
  if (kind === "checklist")
    Object.assign(value, { items: [], progress: { done: 0, total: 0 } });
  if (create && c.key)
    await db.query(
      "INSERT INTO idempotency_keys(user_id,key,method,path,request_hash,response_status,response_body) VALUES($1,$2,'POST',$3,$4,201,$5)",
      [user, c.key, path, hash, value],
    );
  return value;
}
