import { localOwner, projectExpense } from "./expenses.ts";
import { sql } from "drizzle-orm";
import type { Database } from "./store.ts";

// Only recover a readable account queue of a known schema. Never copy credentials.
export function exportQueue(db: Database, user: string) {
  const [{ user_version: v }] = db.all<{ user_version: number }>(
    sql`PRAGMA user_version`,
  );
  if (
    ![1, 2, 3, 4, 5, 6].includes(v) ||
    !db.all(sql`SELECT 1 FROM sync_state WHERE user_id=${user}`).length
  )
    throw Error("Cannot verify local account");
  const entries = db.all<Record<string, string | number | null>>(
    sql`SELECT * FROM outbox ORDER BY created_seq`,
  );
  return { user, entries };
}
export function importQueue(
  db: Database,
  user: string,
  bundle: ReturnType<typeof exportQueue>,
) {
  if (
    user !== bundle.user ||
    !db.all(sql`SELECT 1 FROM sync_state WHERE user_id=${user}`).length
  )
    throw Error("Account mismatch");
  db.run(sql`BEGIN IMMEDIATE`);
  try {
    for (const row of bundle.entries) {
      if (
        ![
          "trip",
          "saved_place",
          "settlement",
          "expense",
          "note",
          "checklist",
          "checklist_item",
          "itinerary_item",
        ].includes(String(row.entity_type))
      )
        throw Error("Unsupported pending edit");
      const patch = row.patch ? JSON.parse(String(row.patch)) : null;
      db.run(
        sql`INSERT INTO outbox(created_seq,op_id,trip_id,entity_type,entity_id,action,base_version,patch,status,attempts,next_attempt_at,error_code,client_created_at,conflict_id,remote_version) VALUES(${row.created_seq},${row.op_id},${row.trip_id},${row.entity_type},${row.entity_id},${row.action},${row.base_version},${row.patch},${row.status === "inflight" ? "queued" : row.status},${row.attempts},${row.next_attempt_at},${row.error_code},${row.client_created_at},${row.conflict_id ?? null},${row.remote_version ?? null})`,
      );
      if (row.entity_type === "settlement") continue; // Rebuild after the authoritative trip currency arrives.
      if (row.action === "create") {
        if (row.entity_type === "trip")
          db.run(
            sql`INSERT INTO member VALUES(${row.trip_id},${localOwner},0,NULL,${JSON.stringify({ id: localOwner, version: 0, userId: user, displayName: "You", role: "owner" })})`,
          );
        if (row.entity_type === "expense") {
          const body = projectExpense(
            String(row.trip_id),
            String(row.entity_id),
            0,
            patch,
          );
          db.run(
            sql`INSERT INTO expense VALUES(${row.trip_id},${row.entity_id},0,NULL,${JSON.stringify(body)})`,
          );
          continue;
        }
        const table =
          row.entity_type === "trip"
            ? sql.raw("trip")
            : row.entity_type === "saved_place"
              ? sql.raw("saved_place")
              : sql.raw(String(row.entity_type));
        const body = {
          ...patch,
          id: row.entity_id,
          version: 0,
          ...(row.entity_type === "trip"
            ? { myRole: "owner" }
            : { position: "a0" }),
        };
        db.run(
          sql`INSERT INTO ${table} VALUES(${row.trip_id},${row.entity_id},0,NULL,${JSON.stringify(body)})`,
        );
      }
    }
    db.run(sql`COMMIT`);
  } catch (error) {
    db.run(sql`ROLLBACK`);
    throw error;
  }
}
