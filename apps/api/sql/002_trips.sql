-- Incremental S2 subset. Attach saved_place and booking FKs when their tables ship.
CREATE TABLE trips (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title                text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  description          text,
  destination_name     text,
  destination_lat      double precision CHECK (destination_lat BETWEEN -90 AND 90),
  destination_lng      double precision CHECK (destination_lng BETWEEN -180 AND 180),
  cover_image_url      text,
  start_date           date NOT NULL,
  end_date             date NOT NULL,
  timezone             text NOT NULL,
  base_currency        char(3) NOT NULL CHECK (base_currency ~ '^[A-Z]{3}$'),
  archived_at          timestamptz,
  change_seq           bigint NOT NULL DEFAULT 0,
  compacted_through_seq bigint NOT NULL DEFAULT 0,
  version              integer NOT NULL DEFAULT 1,
  field_clocks         jsonb NOT NULL DEFAULT '{}',
  created_by           uuid NOT NULL REFERENCES users(id),
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  deleted_at           timestamptz,
  CHECK (end_date >= start_date),
  CHECK (end_date - start_date <= 180)
);
CREATE INDEX trips_created_by_idx ON trips (created_by) WHERE deleted_at IS NULL;

CREATE TABLE trip_members (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id       uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  kind          text NOT NULL DEFAULT 'user' CHECK (kind IN ('user','placeholder')),
  user_id       uuid REFERENCES users(id) ON DELETE SET NULL,
  display_name  text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 80),
  role          text NOT NULL CHECK (role IN ('owner','editor','viewer')),
  color_token   text NOT NULL DEFAULT 'member-1',
  joined_at     timestamptz NOT NULL DEFAULT now(),
  version       integer NOT NULL DEFAULT 1,
  field_clocks  jsonb NOT NULL DEFAULT '{}',
  updated_at    timestamptz NOT NULL DEFAULT now(),
  deleted_at    timestamptz,
  CHECK ((kind = 'user' AND (user_id IS NOT NULL OR deleted_at IS NOT NULL)) OR (kind = 'placeholder' AND user_id IS NULL)),
  CHECK (kind = 'user' OR role = 'viewer')
);
CREATE UNIQUE INDEX trip_members_one_user_uq ON trip_members (trip_id, user_id) WHERE user_id IS NOT NULL AND deleted_at IS NULL;
CREATE UNIQUE INDEX trip_members_one_owner_uq ON trip_members (trip_id) WHERE role = 'owner' AND deleted_at IS NULL;
CREATE INDEX trip_members_user_idx ON trip_members (user_id) WHERE deleted_at IS NULL;

CREATE TABLE itinerary_items (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id             uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  day_date            date,
  position            text NOT NULL COLLATE "C",
  item_type           text NOT NULL DEFAULT 'activity' CHECK (item_type IN ('activity','meal','transport','lodging','note','other')),
  title               text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  notes               text,
  start_time          time,
  end_time            time,
  duration_minutes    integer CHECK (duration_minutes BETWEEN 1 AND 1440),
  saved_place_id      uuid,
  location_name       text,
  lat                 double precision CHECK (lat BETWEEN -90 AND 90),
  lng                 double precision CHECK (lng BETWEEN -180 AND 180),
  booking_id          uuid,
  cost_estimate_minor bigint CHECK (cost_estimate_minor >= 0),
  cost_currency       char(3) CHECK (cost_currency ~ '^[A-Z]{3}$'),
  version             integer NOT NULL DEFAULT 1,
  field_clocks        jsonb NOT NULL DEFAULT '{}',
  created_by          uuid NOT NULL REFERENCES users(id),
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  deleted_at          timestamptz,
  CHECK (end_time IS NULL OR start_time IS NULL OR end_time >= start_time),
  CHECK ((lat IS NULL) = (lng IS NULL)),
  CHECK ((cost_estimate_minor IS NULL) = (cost_currency IS NULL))
);
CREATE INDEX itinerary_items_order_idx ON itinerary_items (trip_id, day_date, position, id) WHERE deleted_at IS NULL;
CREATE INDEX itinerary_items_place_idx ON itinerary_items (saved_place_id) WHERE saved_place_id IS NOT NULL;

CREATE TABLE change_log (
  trip_id        uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  seq            bigint NOT NULL,
  entity_type    text NOT NULL CHECK (entity_type IN ('trip','member','saved_place','itinerary_item','budget_line','expense','settlement','booking','document','note','checklist','checklist_item')),
  entity_id      uuid NOT NULL,
  op             text NOT NULL CHECK (op IN ('upsert','delete')),
  actor_user_id  uuid REFERENCES users(id) ON DELETE SET NULL,
  device_id      uuid,
  created_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (trip_id, seq)
);
CREATE INDEX change_log_entity_idx ON change_log (trip_id, entity_type, entity_id);
CREATE INDEX change_log_created_idx ON change_log (created_at);

CREATE TABLE outbox_events (
  id              bigserial PRIMARY KEY,
  aggregate_type  text NOT NULL,
  aggregate_id    uuid NOT NULL,
  event_type      text NOT NULL,
  payload         jsonb NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  processed_at    timestamptz,
  attempts        integer NOT NULL DEFAULT 0
);
CREATE INDEX outbox_unprocessed_idx ON outbox_events (id) WHERE processed_at IS NULL;

CREATE TABLE idempotency_keys (
  user_id          uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key              text NOT NULL CHECK (char_length(key) BETWEEN 8 AND 128),
  method           text NOT NULL,
  path             text NOT NULL,
  request_hash     char(64) NOT NULL,
  response_status  integer NOT NULL,
  response_body    jsonb,
  created_at       timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);
CREATE INDEX idempotency_keys_created_idx ON idempotency_keys (created_at);


-- Proposed integrity addendum. Lock the trip row before membership changes.
CREATE FUNCTION require_trip_owner() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE tid uuid;
BEGIN
  IF TG_TABLE_NAME = 'trips' THEN tid := NEW.id;
  ELSIF TG_OP = 'DELETE' THEN tid := OLD.trip_id;
  ELSE tid := NEW.trip_id;
  END IF;
  PERFORM 1 FROM trips WHERE id = tid FOR UPDATE;
  IF FOUND AND NOT EXISTS (
    SELECT 1 FROM trip_members
    WHERE trip_id = tid AND role = 'owner' AND deleted_at IS NULL
  ) THEN
    RAISE EXCEPTION 'trip requires an active owner' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER owner_on_create AFTER INSERT ON trips
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION require_trip_owner();
CREATE CONSTRAINT TRIGGER owner_on_membership AFTER INSERT OR UPDATE OR DELETE ON trip_members
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION require_trip_owner();

ALTER TABLE itinerary_items ADD COLUMN outside_day date;
ALTER TABLE trips ADD COLUMN creation_hash char(64);
ALTER TABLE trips ADD CHECK ((destination_lat IS NULL) = (destination_lng IS NULL));
CREATE INDEX trips_purge_idx ON trips(deleted_at) WHERE deleted_at IS NOT NULL;
-- Membership identity is stable. Transferring ownership changes roles in one trip.
CREATE FUNCTION keep_membership_trip() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.trip_id <> OLD.trip_id THEN
    RAISE EXCEPTION 'membership cannot move trips' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER immutable_member_trip BEFORE UPDATE OF trip_id ON trip_members
  FOR EACH ROW EXECUTE FUNCTION keep_membership_trip();
ALTER TABLE itinerary_items ADD COLUMN outside_version integer;
