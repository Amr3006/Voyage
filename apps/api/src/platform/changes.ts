import type { PoolClient } from "pg";
export async function record(
  db: PoolClient,
  trip: string,
  actor: string,
  type: string,
  entity: string,
  deleted = false,
  profile = false,
  payment?: { recipient: string; status: string },
) {
  const {
    rows: [{ seq }],
  } = await db.query(
    "UPDATE trips SET change_seq=change_seq+1 WHERE id=$1 RETURNING change_seq AS seq",
    [trip],
  );
  const op = deleted ? "delete" : "upsert";
  await db.query(
    "INSERT INTO change_log(trip_id,seq,entity_type,entity_id,op,actor_user_id) VALUES($1,$2,$3,$4,$5,$6)",
    [trip, seq, type, entity, op, actor],
  );
  await db.query(
    "INSERT INTO outbox_events(aggregate_type,aggregate_id,event_type,payload) VALUES('trip',$1,'trip.changed',$2)",
    [trip, { seq, entity, type, op, profile, payment }],
  );
}
