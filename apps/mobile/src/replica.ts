import { projectedMove } from "./order.ts";
import { inputsOf } from "@voyage/money";
import { bindOwner, localOwner, projectExpense } from "./expenses.ts";
import { sql } from "drizzle-orm";
import type {
  Database,
  Kind,
  Row,
  Trip,
  Member,
  Stop,
  Place,
} from "./store.ts";
export type Remote = {
  trip: Trip;
  members: Member[];
  entities: {
    settlement?: Row[];
    expense?: Row[];
    note?: Row[];
    checklist?: Row[];
    checklist_item?: Row[];
    itinerary_item: Stop[];
    saved_place: Place[];
  };
  seq: number;
};
export type Page = {
  tripId: string;
  revoked: boolean;
  resyncRequired: boolean;
  hasMore: boolean;
  newCursor: number;
  changes: {
    entityType: Kind;
    entityId: string;
    data: Row | null;
    version: number;
    op: string;
  }[];
};
export type Conflict = {
  id: string;
  tripId: string;
  entityId: string;
  conflictingFields: string[];
  clientPatch: Record<string, unknown>;
  serverState: Record<string, unknown>;
};
export type Result = {
  opId: string;
  status: string;
  entityVersion?: number;
  conflictId?: string;
  errorCode?: string;
};
type Entry = {
  op_id: string;
  trip_id: string;
  entity_type: Kind;
  entity_id: string;
  action: string;
  patch: string | null;
  base_version: number | null;
  status: string;
  attempts: number;
  next_attempt_at: string | null;
  error_code: string | null;
  client_created_at: string;
  conflict_id: string | null;
  remote_version: number | null;
};
export function delay(attempts: number, random = Math.random()) {
  return Math.min(60000, 1000 * 2 ** Math.min(attempts, 6)) * (0.5 + random);
}
export function replica(
  db: Database,
  atomic: <T>(fn: () => T) => T,
  put: (kind: Kind, id: string, row: Row) => void,
  uuid: () => string,
  user: string,
) {
  const tableFor = (kind: Kind) => {
    if (
      ![
        "trip",
        "member",
        "saved_place",
        "settlement",
        "expense",
        "note",
        "checklist",
        "checklist_item",
        "itinerary_item",
      ].includes(kind)
    )
      throw Error("Unknown local entity");
    return sql.raw(kind);
  };
  const entries = () =>
    db.all<Entry>(sql`SELECT * FROM outbox ORDER BY created_seq`);
  const cursors = () =>
    Object.fromEntries(
      db
        .all<{ id: string; seq: number }>(
          sql`SELECT trip_id id,seq FROM sync_cursor`,
        )
        .map((r) => [r.id, r.seq]),
    );
  const roots = () =>
    new Set(
      entries()
        .filter((e) => e.entity_type === "trip" && e.action === "create")
        .map((e) => e.trip_id),
    );
  function clear(id: string, all: boolean) {
    for (const name of [
      "trip",
      "member",
      "itinerary_item",
      "saved_place",
      "expense",
      "settlement",
      "sync_cursor",
      "note",
      "checklist",
      "checklist_item",
      ...(all ? ["outbox", "conflict", "notification"] : []),
    ])
      db.run(sql`DELETE FROM ${sql.raw(name)} WHERE trip_id=${id}`);
  }
  function apply(page: Page, snap?: Remote) {
    const id = page.tripId;
    atomic(() => {
      if (page.revoked) {
        clear(id, true);
        return;
      }
      if (!snap && page.newCursor < (cursors()[id] ?? 0)) return;
      if (snap) {
        if (snap.trip.id !== id) throw Error("Snapshot mismatch");
        const local = db.all<{ kind: Kind; body: string }>(
          sql`SELECT 'itinerary_item' kind,body FROM itinerary_item WHERE trip_id=${id} AND version=0 UNION ALL SELECT 'saved_place',body FROM saved_place WHERE trip_id=${id} AND version=0`,
        );
        clear(id, false);
        const me = snap.members.find((m) => m.userId === user);
        for (const e of entries()) {
          if (
            e.trip_id !== id ||
            e.entity_type !== "expense" ||
            !["queued", "inflight"].includes(e.status) ||
            e.action !== "create" ||
            !e.patch
          )
            continue;
          const draft = JSON.parse(e.patch);
          if (
            (draft.expectedCurrency ?? draft.amount.currency) !==
            snap.trip.baseCurrency
          )
            continue;
          if (
            draft.paidByMemberId === localOwner ||
            draft.splits.some(
              (s: { memberId: string }) => s.memberId === localOwner,
            )
          ) {
            if (!me || e.attempts) throw Error("Missing confirmed membership");
            const bound = bindOwner(draft, localOwner, me.id);
            db.run(
              sql`UPDATE outbox SET patch=${JSON.stringify(bound)} WHERE op_id=${e.op_id}`,
            );
            put("expense", id, projectExpense(id, e.entity_id, 0, bound));
          } else put("expense", id, projectExpense(id, e.entity_id, 0, draft));
        }
        for (const entry of entries()) {
          if (
            entry.trip_id !== id ||
            entry.entity_type !== "settlement" ||
            entry.action !== "create" ||
            !entry.patch ||
            !["queued", "inflight"].includes(entry.status)
          )
            continue;
          const patch = JSON.parse(entry.patch);
          put("settlement", id, {
            ...patch,
            id: entry.entity_id,
            tripId: id,
            status: "pending",
            version: 0,
            amount: {
              currency: patch.expectedCurrency ?? snap.trip.baseCurrency,
              amountMinor: patch.amountMinor,
            },
          });
        }
        for (const row of snap.entities.settlement ?? [])
          put("settlement", id, row);
        for (const e of snap.entities.expense ?? []) put("expense", id, e);
        for (const r of local) put(r.kind, id, JSON.parse(r.body));
        for (const kind of ["note", "checklist", "checklist_item"] as const) {
          for (const e of entries())
            if (
              e.entity_type === kind &&
              e.trip_id === id &&
              e.action === "create" &&
              ["queued", "inflight"].includes(e.status) &&
              e.patch
            )
              put(kind, id, {
                ...JSON.parse(e.patch),
                id: e.entity_id,
                version: 0,
              });
          for (const row of snap.entities[kind] ?? []) put(kind, id, row);
        }
        put("trip", id, snap.trip);
        for (const m of snap.members) put("member", id, m);
        for (const item of snap.entities.itinerary_item)
          put("itinerary_item", id, item);
        for (const place of snap.entities.saved_place)
          put("saved_place", id, place);
      } else {
        for (const c of page.changes) {
          if (c.op === "delete")
            put(c.entityType, id, {
              id: c.entityId,
              version: c.version,
              deletedAt: new Date().toISOString(),
            });
          else if (c.data) put(c.entityType, id, c.data);
          else throw Error("Missing projection");
        }
      }
      // Never mix currencies if a remote change raced an offline create.
      // Keep the outbox payload intact for server rejection and review.
      db.run(
        sql`DELETE FROM expense WHERE trip_id=${id} AND version=0 AND json_extract(body,'$.baseAmount.currency')<>(SELECT json_extract(body,'$.baseCurrency') FROM trip WHERE trip_id=${id})`,
      );
      // Refresh the derived role even when only the membership changed.
      db.run(
        sql`UPDATE trip SET body=json_set(body,'$.myRole',coalesce((SELECT json_extract(body,'$.role') FROM member WHERE trip_id=${id} AND deleted_at IS NULL AND json_extract(body,'$.userId')=(SELECT user_id FROM sync_state)),'viewer'),'$.memberCount',(SELECT count(*) FROM member WHERE trip_id=${id} AND deleted_at IS NULL)) WHERE trip_id=${id}`,
      );
      for (const e of entries()) {
        if (
          e.trip_id === id &&
          e.status === "queued" &&
          e.action === "delete" &&
          ["note", "checklist", "checklist_item"].includes(e.entity_type)
        ) {
          db.run(
            sql`UPDATE ${tableFor(e.entity_type)} SET deleted_at=${e.client_created_at} WHERE trip_id=${id} AND id=${e.entity_id}`,
          );
          continue;
        }
        if (e.entity_type === "settlement") continue;
        if (
          e.trip_id === id &&
          e.entity_type === "itinerary_item" &&
          e.action === "move" &&
          e.status === "queued" &&
          e.patch
        ) {
          const all = db
            .all<{ body: string }>(
              sql`SELECT body FROM itinerary_item WHERE trip_id=${id} AND deleted_at IS NULL`,
            )
            .map((r) => JSON.parse(r.body));
          const next = projectedMove(all, e.entity_id, JSON.parse(e.patch));
          if (next) {
            for (const stop of next.rekeyed) put("itinerary_item", id, stop);
            put("itinerary_item", id, next.moved);
          }
          continue;
        }
        if (
          e.entity_type === "expense" &&
          e.trip_id === id &&
          e.status === "queued"
        ) {
          const [existing] = db.all<{ body: string }>(
            sql`SELECT body FROM expense WHERE trip_id=${id} AND id=${e.entity_id} AND deleted_at IS NULL`,
          );
          if (existing) {
            const current = JSON.parse(existing.body);
            if (e.action === "update" && e.patch)
              put(
                "expense",
                id,
                projectExpense(id, e.entity_id, current.version, {
                  ...current,
                  splits: inputsOf(current),
                  ...JSON.parse(e.patch),
                }),
              );
            if (e.action === "delete")
              put("expense", id, {
                ...current,
                deletedAt: new Date().toISOString(),
              });
          }
          continue;
        }
        if (
          e.trip_id !== id ||
          e.status !== "queued" ||
          e.action !== "update" ||
          !e.patch
        )
          continue;
        const table = tableFor(e.entity_type);
        const [row] = db.all<{ body: string }>(
          sql`SELECT body FROM ${table} WHERE trip_id=${id} AND id=${e.entity_id} AND deleted_at IS NULL`,
        );
        if (row)
          put(e.entity_type, id, {
            ...JSON.parse(row.body),
            ...JSON.parse(e.patch),
          });
        else if (!e.attempts) {
          const [deleted] = db.all<{ version: number }>(
            sql`SELECT version FROM ${table} WHERE trip_id=${id} AND id=${e.entity_id} AND deleted_at IS NOT NULL`,
          );
          if (
            deleted &&
            !db.all(
              sql`SELECT 1 FROM outbox WHERE trip_id=${id} AND entity_id=${e.entity_id} AND action='restore'`,
            ).length
          )
            db.run(
              sql`UPDATE outbox SET status='deadletter',error_code='ENTITY_DELETED',remote_version=${deleted.version} WHERE op_id=${e.op_id}`,
            );
        }
      }
      db.run(
        sql`INSERT OR REPLACE INTO sync_cursor VALUES(${id},${snap?.seq ?? page.newCursor})`,
      );
    });
    if (page.revoked) db.all(sql`PRAGMA wal_checkpoint(TRUNCATE)`);
  }
  function batch(force = false) {
    return atomic(() => {
      const now = new Date().toISOString();
      db.run(
        sql`UPDATE outbox SET status='deadletter',error_code='EXPIRED' WHERE status='queued' AND julianday(${now})-julianday(client_created_at)>=30`,
      );
      // Fold only edits never dispatched against the same confirmed version.
      const pending = new Map<string, Entry>();
      for (const row of entries()) {
        const key = row.trip_id + row.entity_type + row.entity_id;
        const prev = pending.get(key);
        if (
          row.status !== "queued" ||
          row.action !== "update" ||
          row.attempts ||
          !row.patch
        ) {
          pending.delete(key);
          continue;
        }
        if (!prev || prev.base_version !== row.base_version) {
          pending.set(key, row);
          continue;
        }
        prev.patch = JSON.stringify({
          ...JSON.parse(prev.patch!),
          ...JSON.parse(row.patch),
        });
        db.run(
          sql`UPDATE outbox SET patch=${prev.patch} WHERE op_id=${prev.op_id}`,
        );
        db.run(sql`DELETE FROM outbox WHERE op_id=${row.op_id}`);
      }
      const known = cursors(),
        blocked = roots();
      const selected: Entry[] = [];
      const seen = new Set<string>();
      // Do not send a later move ahead of a queued anchor creation or move.
      const moving = new Set<string>();
      const creating = new Set(
        entries()
          .filter(
            (e) => e.entity_type === "itinerary_item" && e.action === "create",
          )
          .map((e) => e.entity_id),
      );
      let size = 0;
      for (const e of entries()) {
        const id = e.trip_id,
          root = e.entity_type === "trip" && e.action === "create";
        if (root && e.status === "deadletter")
          db.run(
            sql`UPDATE outbox SET status='skipped',error_code=${e.error_code} WHERE trip_id=${id} AND op_id<>${e.op_id} AND status='queued'`,
          );
        if (!root && (blocked.has(id) || known[id] === undefined)) continue;
        const key = id + e.entity_type + e.entity_id;
        if (e.action === "move" && e.status === "queued") {
          const anchor = JSON.parse(e.patch ?? "{}");
          const blockedMove =
            moving.has(id) ||
            creating.has(e.entity_id) ||
            creating.has(anchor.beforeItemId ?? anchor.afterItemId);
          moving.add(id);
          if (blockedMove) {
            seen.add(key);
            continue;
          }
        }
        if (seen.has(key)) continue;
        seen.add(key);
        if (
          e.status !== "queued" ||
          (!force && e.next_attempt_at && e.next_attempt_at > now)
        )
          continue;
        if (e.entity_type === "expense" && e.action === "create" && e.patch) {
          const draft = JSON.parse(e.patch);
          if (
            draft.paidByMemberId === localOwner ||
            draft.splits.some(
              (s: { memberId: string }) => s.memberId === localOwner,
            )
          )
            continue;
        }
        size += JSON.stringify(e).length * 4;
        if (size > 1000000 || selected.length === 100) break;
        selected.push(e);
        db.run(
          sql`UPDATE outbox SET status='inflight',attempts=attempts+1 WHERE op_id=${e.op_id}`,
        );
      }
      return selected.map((e) => ({
        opId: e.op_id,
        tripId: e.trip_id,
        entityType: e.entity_type,
        entityId: e.entity_id,
        action: e.action,
        ...(e.patch ? { patch: JSON.parse(e.patch) } : {}),
        ...(e.base_version ? { baseVersion: e.base_version } : {}),
        clientCreatedAt: e.client_created_at,
      }));
    });
  }
  function retry() {
    atomic(() => {
      for (const e of entries())
        if (e.status === "inflight")
          db.run(
            sql`UPDATE outbox SET status='queued',next_attempt_at=${new Date(Date.now() + delay(e.attempts)).toISOString()} WHERE op_id=${e.op_id}`,
          );
    });
  }
  function acknowledge(results: Result[]) {
    atomic(() => {
      const sent = entries().filter((e) => e.status === "inflight");
      if (sent.length !== results.length) throw Error("Incomplete batch");
      results.forEach((r, i) => {
        const e = sent[i];
        if (e.op_id !== r.opId) throw Error("Unexpected acknowledgement");
        if (r.errorCode || r.conflictId) {
          db.run(
            sql`UPDATE outbox SET status=${r.conflictId ? "conflicted" : r.status === "skipped" ? "skipped" : "deadletter"},error_code=${r.errorCode ?? null},conflict_id=${r.conflictId ?? null},remote_version=${r.entityVersion ?? null} WHERE op_id=${e.op_id}`,
          );
          if (e.entity_type === "trip" && e.action === "create")
            db.run(
              sql`UPDATE outbox SET status='skipped',error_code=${r.errorCode ?? null} WHERE trip_id=${e.trip_id} AND status='queued'`,
            );
          else db.run(sql`DELETE FROM sync_cursor WHERE trip_id=${e.trip_id}`);
        } else {
          if (
            !["duplicate", "applied", "merged"].includes(r.status) ||
            !r.entityVersion
          )
            throw Error("Invalid result");
          db.run(sql`DELETE FROM outbox WHERE op_id=${e.op_id}`);
          // An acknowledgement has no projection. Keep the row read-only
          // across restarts until pull supplies the confirmed version.
          if (["note", "checklist", "checklist_item"].includes(e.entity_type))
            db.run(
              sql`UPDATE ${tableFor(e.entity_type)} SET body=json_set(body,'$.awaitingPull',1) WHERE trip_id=${e.trip_id} AND id=${e.entity_id}`,
            );
          if (e.entity_type === "settlement")
            db.run(
              sql`UPDATE settlement SET body=json_set(body,'$.awaitingPull',1) WHERE trip_id=${e.trip_id} AND id=${e.entity_id}`,
            );
          if (e.entity_type === "expense")
            db.run(
              sql`UPDATE expense SET body=json_set(body,'$.awaitingPull',1) WHERE trip_id=${e.trip_id} AND id=${e.entity_id}`,
            );
          // A pull after a lost reply may have advanced past this operation
          // while its optimistic patch was still covering a newer remote edit.
          if (r.status === "duplicate")
            db.run(sql`DELETE FROM sync_cursor WHERE trip_id=${e.trip_id}`);
          if (e.action === "restore") {
            db.run(
              sql`UPDATE outbox SET base_version=${r.entityVersion} WHERE trip_id=${e.trip_id} AND entity_id=${e.entity_id} AND status='queued' AND attempts=0`,
            );
          }
        }
      });
    });
  }
  const conflicts = () =>
    db
      .all<{ body: string }>(sql`SELECT body FROM conflict`)
      .map((r) => JSON.parse(r.body) as Conflict);
  function inbox(data: Conflict[]) {
    atomic(() => {
      db.run(sql`DELETE FROM conflict`);
      for (const c of data)
        db.run(
          sql`INSERT INTO conflict VALUES(${c.id},${c.tripId},${JSON.stringify(c)})`,
        );
      db.run(
        sql`DELETE FROM outbox WHERE status='conflicted' AND conflict_id NOT IN (SELECT id FROM conflict)`,
      );
    });
  }
  function discard(opId: string, restore = false) {
    atomic(() => {
      const e = entries().find(
        (r) => r.op_id === opId && r.status === "deadletter",
      );
      if (!e) return;
      if (e.entity_type === "trip" && e.action === "create") {
        clear(e.trip_id, true);
        return;
      }
      db.run(sql`DELETE FROM outbox WHERE op_id=${opId}`);
      if (
        restore &&
        e.error_code === "ENTITY_DELETED" &&
        e.remote_version &&
        e.patch
      ) {
        for (const action of [
          "restore",
          e.action === "move" ? "move" : "update",
        ])
          db.run(
            sql`INSERT INTO outbox(op_id,trip_id,entity_type,entity_id,action,base_version,patch,client_created_at) VALUES(${uuid()},${e.trip_id},${e.entity_type},${e.entity_id},${action},${e.remote_version},${action === "restore" ? null : e.patch},${new Date().toISOString()})`,
          );
      }
      if (e.action === "create")
        db.run(
          sql`DELETE FROM ${tableFor(e.entity_type)} WHERE trip_id=${e.trip_id} AND id=${e.entity_id} AND version=0`,
        );
      db.run(sql`DELETE FROM sync_cursor WHERE trip_id=${e.trip_id}`);
    });
  }
  return {
    batch,
    nextDelay: () => {
      const [row] = db.all<{ due: string | null }>(
        sql`SELECT min(coalesce(next_attempt_at,'')) due FROM outbox o WHERE status='queued' AND NOT EXISTS (SELECT 1 FROM outbox earlier WHERE earlier.trip_id=o.trip_id AND earlier.entity_id=o.entity_id AND earlier.entity_type=o.entity_type AND earlier.created_seq<o.created_seq)`,
      );
      return row.due === null
        ? 60000
        : row.due
          ? Math.max(500, Date.parse(row.due) - Date.now())
          : 500;
    },
    retry,
    acknowledge,
    apply,
    roots,
    cursors,
    conflicts,
    inbox,
    discard,
    failures: () => entries().filter((e) => e.status === "deadletter"),
    invalidate: (id: string) =>
      db.run(sql`DELETE FROM sync_cursor WHERE trip_id=${id}`),
  };
}
