CREATE TABLE planning_entries(
 id uuid PRIMARY KEY,
 trip_id uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
 entity_type text NOT NULL CHECK(entity_type IN ('note','checklist','checklist_item')),
 parent_id uuid,
 parent_type text GENERATED ALWAYS AS ('checklist'::text) STORED,
 assignee uuid,
 data jsonb NOT NULL,
 version integer NOT NULL DEFAULT 1,
 field_clocks jsonb NOT NULL DEFAULT '{}',
 deleted_at timestamptz,
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(trip_id,id,entity_type),
 FOREIGN KEY(trip_id,parent_id,parent_type) REFERENCES planning_entries(trip_id,id,entity_type) ON DELETE CASCADE,
 FOREIGN KEY(trip_id,assignee) REFERENCES trip_members(trip_id,id),
 CHECK((entity_type='checklist_item')=(parent_id IS NOT NULL)),
 CHECK(entity_type='checklist_item' OR assignee IS NULL)
);
CREATE INDEX planning_trip ON planning_entries(trip_id,entity_type,parent_id);
CREATE TABLE notifications (
  event_id      bigint NOT NULL, -- stable outbox_events.id, survives outbox pruning
  UNIQUE (event_id, user_id),
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trip_id       uuid REFERENCES trips(id) ON DELETE CASCADE,
  type          text NOT NULL CHECK (type IN ('invitation_received','member_joined','member_removed','role_changed','expense_added','settlement_requested','settlement_confirmed','conflict_detected','ai_proposal_ready','extraction_ready','trip_reminder')),
  payload       jsonb NOT NULL DEFAULT '{}',
  read_at       timestamptz,
  push_sent_at  timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_idx ON notifications (user_id, created_at DESC);
CREATE INDEX notifications_unread_idx ON notifications (user_id) WHERE read_at IS NULL;
