CREATE TABLE processed_operations (
  op_id       uuid PRIMARY KEY,
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id   uuid,
  trip_id     uuid REFERENCES trips(id) ON DELETE CASCADE,
  status      text NOT NULL CHECK (status IN ('applied','merged','conflict','rejected')),
  result      jsonb NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX processed_operations_created_idx ON processed_operations (created_at);

CREATE TABLE sync_conflicts (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id             uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  entity_type         text NOT NULL,
  entity_id           uuid NOT NULL,
  op_id               uuid NOT NULL,
  user_id             uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  base_version        integer NOT NULL,
  server_state        jsonb NOT NULL,
  server_version      integer NOT NULL,
  client_patch        jsonb NOT NULL,
  conflicting_fields  text[] NOT NULL,
  status              text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved','dismissed')),
  resolution          text CHECK (resolution IN ('keep_mine','keep_theirs','merged')),
  created_at          timestamptz NOT NULL DEFAULT now(),
  resolved_at         timestamptz,
  CHECK ((status = 'open') = (resolution IS NULL AND resolved_at IS NULL) OR status = 'dismissed')
);
CREATE INDEX sync_conflicts_user_open_idx ON sync_conflicts (user_id, status) WHERE status = 'open';

CREATE INDEX change_log_age ON change_log(created_at);
