import type { PoolClient } from "pg";
import { record } from "../../platform/changes";
import { Problem } from "./security";

async function owned(db: PoolClient, id: string) {
  // Lock every joined trip before checking ownership. A transfer may have
  // committed while we waited, so read the role in a fresh statement.
  await db.query(
    "SELECT t.id FROM trips t JOIN trip_members m ON m.trip_id=t.id WHERE m.user_id=$1 AND m.deleted_at IS NULL ORDER BY t.id FOR UPDATE OF t",
    [id],
  );
  const { rows } = await db.query(
    "SELECT trip_id AS id FROM trip_members WHERE user_id=$1 AND role='owner' AND deleted_at IS NULL",
    [id],
  );
  const ids = rows.map((row) => row.id);
  const blockers = await db.query(
    "SELECT DISTINCT trip_id FROM trip_members WHERE trip_id=ANY($1::uuid[]) AND user_id<>$2 AND deleted_at IS NULL",
    [ids, id],
  );
  return { ids, blocked: blockers.rows.map((row) => row.trip_id) };
}

export async function schedule(db: PoolClient, id: string) {
  const { blocked } = await owned(db, id);
  if (blocked.length)
    throw new Problem("ACCOUNT_DELETION_BLOCKED", undefined, {
      blockedByOwnedTrips: blocked,
    });
  const result = await db.query(
    `UPDATE users SET status='pending_deletion',deletion_requested_at=coalesce(deletion_requested_at,now())
     WHERE id=$1 RETURNING status,deletion_requested_at+interval '14 days' AS "scheduledFor"`,
    [id],
  );
  return { ...result.rows[0], blockedByOwnedTrips: [] };
}

export async function eraseDue(db: PoolClient) {
  const due = await db.query(
    "SELECT id,email FROM users WHERE status='pending_deletion' AND deletion_requested_at<=now()-interval '14 days' ORDER BY id FOR NO KEY UPDATE SKIP LOCKED",
  );
  for (const { id, email } of due.rows) {
    const { ids, blocked } = await owned(db, id);
    if (blocked.length) continue;
    await db.query(
      "DELETE FROM outbox_events WHERE aggregate_type='trip' AND aggregate_id=ANY($1::uuid[])",
      [ids],
    );
    await db.query(
      "INSERT INTO audit_events(trip_id,actor_user_id,action,entity_type,entity_id) SELECT id,$2,'trip.delete','trip',id FROM trips WHERE id=ANY($1::uuid[]) AND deleted_at IS NULL",
      [ids, id],
    );
    await db.query("DELETE FROM trips WHERE id=ANY($1::uuid[])", [ids]);
    // An inviter may have a cached create response containing this email.
    await db.query(
      "DELETE FROM idempotency_keys WHERE path LIKE '/trips/%/invitations' AND lower(response_body->>'email')=lower($1::text)",
      [email],
    );
    await db.query(
      "DELETE FROM invitations WHERE email=$1 OR invited_by=$2 OR accepted_by=$2",
      [email, id],
    );
    const active = await db.query(
      "SELECT id,trip_id FROM trip_members WHERE user_id=$1 AND deleted_at IS NULL ORDER BY trip_id FOR UPDATE",
      [id],
    );
    await db.query(
      "UPDATE trip_members SET display_name='Former member',user_id=NULL,deleted_at=coalesce(deleted_at,now()),version=version+1,updated_at=now() WHERE user_id=$1",
      [id],
    );
    await db.query(
      "INSERT INTO audit_events(trip_id,actor_user_id,action,entity_type,entity_id) SELECT trip_id,$1,'member.remove','member',id FROM trip_members WHERE id=ANY($2::uuid[])",
      [id, active.rows.map((m) => m.id)],
    );
    for (const member of active.rows)
      await record(db, member.trip_id, id, "member", member.id, true);
    await db.query(
      "DELETE FROM outbox_events WHERE aggregate_type='user' AND aggregate_id=$1",
      [id],
    );
    for (const table of [
      "auth_tokens",
      "notifications",
      "auth_identities",
      "refresh_tokens",
      "devices",
      "ai_usage_daily",
      "user_preferences",
      "processed_operations",
      "sync_conflicts",
      "idempotency_keys",
    ])
      await db.query("DELETE FROM " + table + " WHERE user_id=$1", [id]);
    // Authored ledger and planner rows require a stable foreign key.
    await db.query(
      "UPDATE users SET status='disabled',email=gen_random_uuid()::text||'@deleted.invalid',password_hash=NULL,email_verified_at=NULL,avatar_url=NULL,timezone=NULL,locale='en',display_name='Former member',deletion_requested_at=NULL WHERE id=$1",
      [id],
    );
    await db.query(
      "INSERT INTO audit_events(actor_user_id,action,entity_type,entity_id) VALUES($1,'account.delete','user',$1)",
      [id],
    );
  }
}
