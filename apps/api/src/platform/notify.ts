import type { PoolClient } from "pg";
// Persist the inbox and the delivery hint in the caller's transaction.
export async function notify(
  db: PoolClient,
  trip: string,
  actor: string,
  type:
    | "expense_added"
    | "member_joined"
    | "member_removed"
    | "role_changed"
    | "settlement_requested"
    | "settlement_confirmed"
    | "invitation_received"
    | "ai_proposal_ready"
    | "conflict_detected",
  member?: string,
  email?: string,
  proposalId?: string,
) {
  await db.query(
    `WITH recipients AS (
 SELECT DISTINCT u.id FROM users u LEFT JOIN user_preferences p ON p.user_id=u.id
 WHERE u.status<>'disabled' AND NOT coalesce((p.notification_prefs->'mutedTripIds') ? $1::text,false)
 AND CASE WHEN $3='invitation_received' THEN u.email=$5 AND u.email_verified_at IS NOT NULL
 WHEN $3 IN ('conflict_detected','ai_proposal_ready') THEN u.id=$2
 ELSE u.id<>$2 AND EXISTS(SELECT FROM trip_members m WHERE m.user_id=u.id AND m.trip_id=$1::uuid AND m.deleted_at IS NULL AND ($4::uuid IS NULL OR m.id=$4)) END
 ), hints AS (
 INSERT INTO outbox_events(aggregate_type,aggregate_id,event_type,payload)
 SELECT 'user',id,'notification.new','{}'::jsonb FROM recipients RETURNING id,aggregate_id)
 INSERT INTO notifications(user_id,trip_id,type,event_id,payload) SELECT aggregate_id,$1::uuid,$3,id,CASE WHEN $6::uuid IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('proposalId',$6::uuid) END FROM hints`,
    [trip, actor, type, member, email, proposalId],
  );
}
