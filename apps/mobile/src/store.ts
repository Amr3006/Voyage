import type {
  Entry,
  EntryKind,
  Inbox,
  Notice,
} from "../../../packages/planning";
import { byPosition, projectedMove } from "./order.ts";
import { paymentActions } from "@voyage/permissions";
import type { Settlement, Decision } from "@voyage/money";
import { expenseActions } from "./expenses.ts";
import { replica } from "./replica.ts";
import { sql, type SQL } from "drizzle-orm";
import { can, type Role } from "@voyage/permissions";
import { generateKeyBetween } from "fractional-indexing";
import { currencies } from "./currencies.ts";
import { z } from "zod";

export type Database = { run(query: SQL): unknown; all<T>(query: SQL): T[] };
export type Row = {
  id: string;
  version: number;
  pending?: boolean;
  deletedAt?: string | null;
};
export type Trip = Row & {
  title: string;
  destinationName: string;
  timezone: string;
  baseCurrency: string;
  startDate: string;
  endDate: string;
  myRole: Role;
  archivedAt?: string | null;
  description?: string;
};
export type Stop = Row & {
  title: string;
  position: string;
  dayDate: string | null;
  notes?: string;
  startTime?: string;
  endTime?: string;
  itemType?: string;
  locationName?: string;
  durationMinutes?: number;
  outsideDates?: boolean;
  lat?: number;
  lng?: number;
};
export type Place = Row & {
  name: string;
  lat: number;
  lng: number;
  address?: string;
  note?: string;
  category?: string;
  tags?: string[];
  openingHours?: string;
  phone?: string;
  website?: string;
};
export type Member = Row & { displayName: string; role: Role; userId?: string };
export type Snapshot = {
  trip: Trip;
  members: Member[];
  items: Stop[];
  places: Place[];
};
const tables = {
  note: sql.raw("note"),
  checklist: sql.raw("checklist"),
  checklist_item: sql.raw("checklist_item"),
  settlement: sql.raw("settlement"),
  expense: sql.raw("expense"),
  trip: sql.raw("trip"),
  member: sql.raw("member"),
  itinerary_item: sql.raw("itinerary_item"),
  saved_place: sql.raw("saved_place"),
};
export type Kind = keyof typeof tables;
const title = z.string().trim().min(1).max(160);
const date = z.iso.date().refine((v) => !v.startsWith("0000"));
const draft = z
  .strictObject({
    title: title.max(120),
    destinationName: z.string().trim().min(1).max(200),
    timezone: z
      .string()
      .min(1)
      .max(100)
      .refine((v) => {
        try {
          return (
            !/^[+-]/.test(v) && !!new Intl.DateTimeFormat("en", { timeZone: v })
          );
        } catch {
          return false;
        }
      }),
    baseCurrency: z.string().refine((v) => currencies.has(v)),
    startDate: date,
    endDate: date,
  })
  .refine(
    (v) =>
      v.startDate <= v.endDate &&
      Date.parse(v.endDate) - Date.parse(v.startDate) <= 180 * 86400000,
  );
export function openStore(
  db: Database,
  user: string,
  device: string,
  uuid: () => string,
) {
  function atomic<T>(fn: () => T) {
    db.run(sql`BEGIN IMMEDIATE`);
    try {
      const value = fn();
      db.run(sql`COMMIT`);
      return value;
    } catch (error) {
      db.run(sql`ROLLBACK`);
      throw error;
    }
  }
  db.all(sql`PRAGMA journal_mode=WAL`);
  db.run(sql`PRAGMA synchronous=FULL`);
  db.run(sql`PRAGMA secure_delete=ON`);
  atomic(() => {
    const [{ user_version: v }] = db.all<{ user_version: number }>(
      sql`PRAGMA user_version`,
    );
    if (v > 6) throw Error("Newer local database");
    if (!v) {
      for (const table of Object.values(tables))
        db.run(
          sql`CREATE TABLE ${table}(trip_id TEXT NOT NULL,id TEXT NOT NULL,version INTEGER NOT NULL,deleted_at TEXT,body TEXT NOT NULL,PRIMARY KEY(trip_id,id))`,
        );
      db.run(
        sql`CREATE TABLE sync_state(user_id TEXT PRIMARY KEY,device_id TEXT NOT NULL,last_pull_at TEXT,last_error TEXT)`,
      );
      db.run(
        sql`INSERT INTO sync_state(user_id,device_id) VALUES(${user},${device})`,
      );
      db.run(
        sql`CREATE TABLE sync_cursor(trip_id TEXT PRIMARY KEY,seq INTEGER NOT NULL)`,
      );
      db.run(
        sql`CREATE TABLE conflict(id TEXT PRIMARY KEY,trip_id TEXT NOT NULL,body TEXT NOT NULL)`,
      );
      db.run(
        sql`CREATE TABLE outbox(created_seq INTEGER PRIMARY KEY AUTOINCREMENT,op_id TEXT NOT NULL UNIQUE,trip_id TEXT NOT NULL,entity_type TEXT NOT NULL,entity_id TEXT NOT NULL,action TEXT NOT NULL,base_version INTEGER,patch TEXT,status TEXT NOT NULL DEFAULT 'queued',attempts INTEGER NOT NULL DEFAULT 0,next_attempt_at TEXT,error_code TEXT,client_created_at TEXT NOT NULL)`,
      );
      db.run(
        sql`CREATE INDEX pending ON outbox(trip_id,entity_type,entity_id,status)`,
      );
      db.run(sql`PRAGMA user_version=1`);
    }
    if (v < 2) {
      db.run(sql`ALTER TABLE outbox ADD COLUMN conflict_id TEXT`);
      db.run(sql`ALTER TABLE outbox ADD COLUMN remote_version INTEGER`);
      db.run(sql`PRAGMA user_version=2`);
    }
    if (v < 3) {
      db.run(
        sql`CREATE TABLE IF NOT EXISTS expense(trip_id TEXT NOT NULL,id TEXT NOT NULL,version INTEGER NOT NULL,deleted_at TEXT,body TEXT NOT NULL,PRIMARY KEY(trip_id,id))`,
      );
      // Earlier installs never downloaded the ledger.
      db.run(sql`DELETE FROM sync_cursor`);
      db.run(sql`PRAGMA user_version=3`);
    }
    if (v < 4) {
      db.run(
        sql`CREATE TABLE IF NOT EXISTS settlement(trip_id TEXT NOT NULL,id TEXT NOT NULL,version INTEGER NOT NULL,deleted_at TEXT,body TEXT NOT NULL,PRIMARY KEY(trip_id,id))`,
      );
      db.run(sql`DELETE FROM sync_cursor`);
      db.run(sql`PRAGMA user_version=4`);
    }
    if (v < 5) {
      for (const table of [
        tables.note,
        tables.checklist,
        tables.checklist_item,
      ])
        db.run(
          sql`CREATE TABLE IF NOT EXISTS ${table}(trip_id TEXT NOT NULL,id TEXT NOT NULL,version INTEGER NOT NULL,deleted_at TEXT,body TEXT NOT NULL,PRIMARY KEY(trip_id,id))`,
        );
      db.run(sql`DELETE FROM sync_cursor`);
      db.run(sql`PRAGMA user_version=5`);
    }
    if (v < 6) {
      db.run(
        sql`CREATE TABLE IF NOT EXISTS notification(id TEXT PRIMARY KEY,trip_id TEXT,type TEXT NOT NULL,created_at TEXT NOT NULL,read_at TEXT,pending INTEGER NOT NULL DEFAULT 0)`,
      );
      db.run(sql`PRAGMA user_version=6`);
    }
    db.run(
      sql`DELETE FROM notification WHERE created_at<=${new Date(Date.now() - 180 * 86400000).toISOString()} OR read_at<=${new Date(Date.now() - 90 * 86400000).toISOString()}`,
    );
    db.run(sql`UPDATE outbox SET status='queued' WHERE status='inflight'`);
    if (!db.all(sql`SELECT 1 FROM sync_state WHERE user_id=${user}`).length)
      throw Error("Account mismatch");
    db.run(sql`UPDATE sync_state SET device_id=${device}`);
  });
  function put(kind: Kind, trip: string, row: Row) {
    db.run(
      sql`INSERT OR REPLACE INTO ${tables[kind]} VALUES(${trip},${row.id},${row.version},${row.deletedAt ?? null},${JSON.stringify({ ...row, pending: undefined })})`,
    );
  }
  function rows<T extends Row>(kind: Kind, trip?: string, id?: string): T[] {
    return db
      .all<{ body: string; dirty: number }>(
        sql`SELECT body,EXISTS(SELECT 1 FROM outbox o WHERE o.trip_id=r.trip_id AND entity_type=${kind} AND entity_id=r.id AND status!='done') dirty FROM ${tables[kind]} r WHERE deleted_at IS NULL ${trip ? sql`AND r.trip_id=${trip}` : sql.empty()} ${id ? sql`AND r.id=${id}` : sql.empty()} ORDER BY r.id DESC`,
      )
      .map((r) => ({ ...JSON.parse(r.body), pending: !!r.dirty }));
  }
  function writable(id: string) {
    const [trip] = rows<Trip>("trip", id);
    if (!trip || trip.archivedAt || !can(trip.myRole, "planner.write"))
      throw Error("Read only");
    return trip;
  }
  function enqueue(
    trip: string,
    kind: Kind,
    row: Row,
    patch: object,
    action = "create",
    base = row.version,
  ) {
    put(kind, trip, row);
    db.run(
      sql`INSERT INTO outbox(op_id,trip_id,entity_type,entity_id,action,base_version,patch,client_created_at) VALUES(${uuid()},${trip},${kind},${row.id},${action},${action === "create" ? null : base},${JSON.stringify(patch)},${new Date().toISOString()})`,
    );
  }
  const settlements = (trip: string) =>
    rows<Settlement & { awaitingPull?: number }>("settlement", trip).map(
      (p) => ({ ...p, pending: !!(p.pending || p.awaitingPull || !p.version) }),
    );
  function pay(
    trip: string,
    input: {
      fromMemberId: string;
      toMemberId: string;
      amountMinor: number;
      settledOn: string;
      method?: string;
      note?: string;
    },
    currency: string,
  ) {
    return atomic(() => {
      const t = writable(trip),
        people = rows<Member>("member", trip);
      const {
        fromMemberId: from,
        toMemberId: to,
        amountMinor,
        settledOn,
      } = input;
      if (
        t.baseCurrency !== currency ||
        !Number.isSafeInteger(amountMinor) ||
        amountMinor <= 0 ||
        !z.iso.date().safeParse(settledOn).success ||
        settledOn.startsWith("0000") ||
        (input.note?.length ?? 0) > 5000 ||
        (input.method?.length ?? 0) > 100
      )
        throw Error("Check the amount, currency and date.");
      if (
        from === to ||
        ![from, to].every((id) =>
          people.some((p) => p.id === id && p.version),
        ) ||
        !people.some((p) => p.userId === user && [from, to].includes(p.id))
      )
        throw Error("Select yourself and another active participant.");
      const id = uuid();
      const row: Settlement = {
        ...input,
        id,
        tripId: trip,
        amount: { amountMinor, currency },
        status: "pending",
        version: 0,
      };
      enqueue(trip, "settlement", row, {
        ...input,
        id,
        expectedCurrency: currency,
      });
      return id;
    });
  }
  function decide(trip: string, payment: Settlement, decision: Decision) {
    atomic(() => {
      const [t] = rows<Trip>("trip", trip);
      if (!t || t.archivedAt) throw Error("Read only");
      const current = settlements(trip).find((p) => p.id === payment.id);
      const me = rows<Member>("member", trip).find((p) => p.userId === user);
      if (
        !current ||
        current.pending ||
        current.version !== payment.version ||
        !paymentActions(t.myRole, me?.id, current).includes(decision)
      )
        throw Error("Payment changed. Review the latest status.");
      enqueue(trip, "settlement", current, { decision }, "update");
    });
  }
  function status() {
    return db.all<{ count: number; errors: number; last: string | null }>(
      sql`SELECT count(*) count,count(CASE WHEN status IN ('deadletter','conflicted','skipped') THEN 1 END) errors,(SELECT last_pull_at FROM sync_state) last FROM outbox WHERE status!='done'`,
    )[0];
  }
  return {
    cachedNotices(): Inbox {
      const data = db.all<Notice>(
        sql`SELECT id,trip_id AS tripId,type,created_at AS createdAt,read_at AS readAt,pending FROM notification ORDER BY created_at DESC,id DESC`,
      );
      return {
        data,
        unreadCount: data.filter((n) => !n.readAt).length,
        page: { nextCursor: null },
      };
    },
    cacheNotices(data: Notice[], append = false) {
      atomic(() => {
        if (!append) db.run(sql`DELETE FROM notification WHERE pending=0`);
        for (const n of data)
          db.run(
            sql`INSERT INTO notification(id,trip_id,type,created_at,read_at) VALUES(${n.id},${n.tripId ?? null},${n.type},${n.createdAt},${n.readAt}) ON CONFLICT(id) DO NOTHING`,
          );
      });
    },
    markNotice(id: string) {
      db.run(
        sql`UPDATE notification SET read_at=${new Date().toISOString()},pending=1 WHERE id=${id} AND read_at IS NULL`,
      );
    },
    pendingNotices() {
      return db.all<{ id: string }>(
        sql`SELECT id FROM notification WHERE pending=1 ORDER BY created_at`,
      );
    },
    confirmNotice(id: string) {
      db.run(sql`UPDATE notification SET pending=0 WHERE id=${id}`);
    },
    notebook(trip: string) {
      const sorted = (a: Entry, b: Entry) => {
        const left = a.position ?? a.id,
          right = b.position ?? b.id;
        if (left !== right) return left < right ? -1 : 1;
        return a.id === b.id ? 0 : a.id < b.id ? -1 : 1;
      };
      const items = rows<Entry>("checklist_item", trip).sort(sorted);
      return {
        notes: rows<Entry>("note", trip).sort(
          (a, b) => Number(!!b.pinned) - Number(!!a.pinned),
        ),
        lists: rows<Entry>("checklist", trip)
          .sort(sorted)
          .map((l) => ({
            ...l,
            items: items.filter((i) => i.checklistId === l.id),
          })),
      };
    },
    saveEntry(
      trip: string,
      kind: EntryKind,
      patch: Partial<Entry> | null,
      old?: Entry,
    ) {
      return atomic(() => {
        writable(trip);
        if (
          (patch?.title !== undefined &&
            (!patch.title.trim() || patch.title.length > 160)) ||
          (patch?.text !== undefined &&
            (!patch.text.trim() || patch.text.length > 300)) ||
          (patch?.body?.length ?? 0) > 50000
        )
          throw Error("Check the title, item or note length.");
        if (
          patch?.assigneeMemberId &&
          !rows<Member>("member", trip, patch.assigneeMemberId)[0]?.version
        )
          throw Error("Choose a synced member.");
        if (
          kind === "checklist_item" &&
          !old &&
          !rows("checklist", trip, patch?.checklistId).length
        )
          throw Error("List unavailable.");
        const id = old?.id ?? uuid();
        const current = rows<Entry>(kind, trip, id)[0];
        if (old && (!current || current.version !== old.version))
          throw Error("Changed remotely. Reopen the entry.");
        const row = {
          ...current,
          ...patch,
          id,
          version: current?.version ?? 0,
          deletedAt: patch ? null : new Date().toISOString(),
        };
        if (old && current?.pending) {
          const prior = db.all<{ patch: string; op_id: string }>(
            sql`SELECT patch,op_id FROM outbox WHERE trip_id=${trip} AND entity_id=${id} AND entity_type=${kind} AND status='queued' AND attempts=0 AND action IN ('create','update')`,
          )[0];
          if (!prior || !patch)
            throw Error("Sync pending changes before continuing.");
          db.run(
            sql`UPDATE outbox SET patch=${JSON.stringify({ ...JSON.parse(prior.patch), ...patch })} WHERE op_id=${prior.op_id}`,
          );
          put(kind, trip, row);
        } else {
          if (old && (!current?.version || "awaitingPull" in current))
            throw Error("Sync before editing.");
          enqueue(
            trip,
            kind,
            row,
            patch ?? {},
            !old ? "create" : patch ? "update" : "delete",
          );
          if (!patch)
            db.run(
              sql`UPDATE outbox SET patch=NULL WHERE trip_id=${trip} AND entity_id=${id} AND entity_type=${kind} AND action='delete'`,
            );
        }
        return id;
      });
    },
    settlements,
    pay,
    decide,
    ...replica(db, atomic, put, uuid, user),
    ...expenseActions(
      db,
      atomic,
      uuid,
      writable,
      (id) => rows<Member>("member", id),
      (id, e) => put("expense", id, e),
    ),
    device,
    user,
    status,
    pendingByTrip: () =>
      db.all<{ id: string; count: number }>(
        sql`SELECT trip_id AS id,count(*) AS count FROM outbox WHERE status!='done' GROUP BY trip_id ORDER BY min(created_seq)`,
      ),
    // Ordered inspection only. Dispatch uses batch().
    queued: () =>
      db
        .all<{
          opId: string;
          tripId: string;
          entityType: Kind;
          entityId: string;
          action: string;
          baseVersion: number | null;
          patch: string;
          clientCreatedAt: string;
        }>(
          sql`SELECT op_id AS opId,trip_id AS tripId,entity_type AS entityType,
      entity_id AS entityId,action,base_version AS baseVersion,patch,
      client_created_at AS clientCreatedAt FROM outbox
      WHERE status='queued' ORDER BY created_seq`,
        )
        .map(({ baseVersion, patch, ...op }) => ({
          ...op,
          ...(baseVersion === null ? {} : { baseVersion }),
          ...(patch ? { patch: JSON.parse(patch) } : {}),
        })),
    trips: () => rows<Trip>("trip"),
    detail: (id: string): Snapshot => ({
      trip: rows<Trip>("trip", id)[0],
      members: rows<Member>("member", id),
      items: rows<Stop>("itinerary_item", id).sort(byPosition),
      places: rows<Place>("saved_place", id),
    }),
    // S4 REST has no cursor watermark. Seed only missing trips, never overwrite local edits.
    seed: ({ trip, members, items, places }: Snapshot) =>
      atomic(() => {
        if (rows("trip", trip.id).length) return;
        put("trip", trip.id, trip);
        for (const m of members) put("member", trip.id, m);
        for (const i of items) put("itinerary_item", trip.id, i);
        for (const p of places) put("saved_place", trip.id, p);
      }),
    completeImport: () =>
      db.run(
        sql`UPDATE sync_state SET last_pull_at=${new Date().toISOString()}`,
      ),
    createTrip: (input: z.input<typeof draft>) =>
      atomic(() => {
        const id = uuid(),
          patch = { ...draft.parse(input), id };
        const trip: Trip = { ...patch, version: 0, myRole: "owner" };
        const owner: Member = {
          id: uuid(),
          userId: user,
          role: "owner",
          displayName: "You",
          version: 0,
        };
        put("member", id, owner);
        enqueue(id, "trip", trip, patch);
        return id;
      }),
    addStop: (trip: string, name: string, dayDate: string | null) =>
      atomic(() => {
        const t = writable(trip);
        if (
          dayDate !== null &&
          (date.parse(dayDate) < t.startDate || dayDate > t.endDate)
        )
          throw Error("Outside dates");
        const items = rows<Stop>("itinerary_item", trip);
        if (items.length >= 2000) throw Error("Trip full");
        const last = items
          .filter((i) => i.dayDate === dayDate)
          .map((i) => i.position)
          .sort()
          .pop();
        const patch = {
          id: uuid(),
          title: title.parse(name),
          itemType: "activity",
          dayDate,
        };
        const item = {
          ...patch,
          tripId: trip,
          position: generateKeyBetween(last ?? null, null),
          version: 0,
        };
        enqueue(trip, "itinerary_item", item, patch);
        return item.id;
      }),
    moveStop: (
      trip: string,
      id: string,
      dayDate: string | null,
      target?: string,
      after = false,
    ) =>
      atomic(() => {
        const t = writable(trip);
        if (
          dayDate !== null &&
          (date.parse(dayDate) < t.startDate || dayDate > t.endDate)
        )
          throw Error("Outside dates");
        const items = rows<Stop>("itinerary_item", trip);
        const patch = {
          dayDate,
          ...(target
            ? after
              ? { afterItemId: target }
              : { beforeItemId: target }
            : {}),
        };
        const next = projectedMove(items, id, patch);
        if (!next) throw Error("Order changed");
        for (const stop of next.rekeyed) put("itinerary_item", trip, stop);
        // A local create is dispatched first. Its initial server version is 1.
        enqueue(
          trip,
          "itinerary_item",
          next.moved,
          patch,
          "move",
          next.moved.version || 1,
        );
      }),
    rename: (
      trip: string,
      id: string,
      name: string,
      notes?: string,
      base?: number,
      originalTitle?: string,
    ) =>
      atomic(() => {
        writable(trip);
        const [item] = rows<Stop>("itinerary_item", trip, id);
        const patch = {
          ...(originalTitle === name ? {} : { title: title.parse(name) }),
          ...(notes !== undefined
            ? { notes: z.string().max(5000).parse(notes) }
            : {}),
        };
        if (!Object.keys(patch).length) return;
        if (item.version)
          enqueue(
            trip,
            "itinerary_item",
            { ...item, ...patch },
            patch,
            "update",
            base || item.version,
          );
        else {
          // An unsent create has no legal baseVersion. Fold the edit into its original payload.
          const where = sql`trip_id=${trip} AND entity_type='itinerary_item' AND entity_id=${id} AND action='create' AND status='queued' AND attempts=0`;
          const [op] = db.all<{ patch: string }>(
            sql`SELECT patch FROM outbox WHERE ${where}`,
          );
          if (!op) throw Error("Awaiting acknowledgement");
          put("itinerary_item", trip, { ...item, ...patch });
          db.run(
            sql`UPDATE outbox SET patch=${JSON.stringify({ ...JSON.parse(op.patch), ...patch })} WHERE ${where}`,
          );
        }
      }),
    savePlace: (trip: string, input: Pick<Place, "name" | "lat" | "lng">) =>
      atomic(() => {
        writable(trip);
        if (rows("saved_place", trip).length >= 1000) throw Error("Trip full");
        const patch = {
          ...z
            .strictObject({
              name: title,
              lat: z.number().min(-90).max(90),
              lng: z.number().min(-180).max(180),
            })
            .parse(input),
          id: uuid(),
          provider: "manual",
        };
        const place = { ...patch, tripId: trip, version: 0 };
        enqueue(trip, "saved_place", place, patch);
      }),
  };
}
export type Store = ReturnType<typeof openStore>;
