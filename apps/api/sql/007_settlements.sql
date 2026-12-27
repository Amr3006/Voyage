CREATE TABLE settlements (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id          uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  from_member_id   uuid NOT NULL REFERENCES trip_members(id),
  to_member_id     uuid NOT NULL REFERENCES trip_members(id),
  amount_minor     bigint NOT NULL CHECK (amount_minor > 0),
  currency         char(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  status           text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','rejected','cancelled')),
  method           text,
  note             text,
  settled_on       date NOT NULL,
  confirmed_by     uuid REFERENCES users(id),
  confirmed_at     timestamptz,
  version          integer NOT NULL DEFAULT 1,
  field_clocks     jsonb NOT NULL DEFAULT '{}',
  created_by       uuid NOT NULL REFERENCES users(id),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  deleted_at       timestamptz,
  CHECK (from_member_id <> to_member_id),
  CHECK ((status = 'confirmed') = (confirmed_at IS NOT NULL))
);
CREATE INDEX settlements_trip_idx ON settlements (trip_id, status) WHERE deleted_at IS NULL;
CREATE TRIGGER fixed_trip BEFORE UPDATE OF trip_id ON settlements FOR EACH ROW EXECUTE FUNCTION keep_membership_trip();
ALTER TABLE settlements ADD FOREIGN KEY (trip_id, from_member_id) REFERENCES trip_members(trip_id, id) DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE settlements ADD FOREIGN KEY (trip_id, to_member_id) REFERENCES trip_members(trip_id, id) DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE settlements ADD CHECK (amount_minor <= 9007199254740991);
CREATE INDEX settlement_page ON settlements(trip_id,id DESC);
CREATE FUNCTION guard_payment() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.status <> 'pending' OR NEW.status='pending' OR NEW.version<>OLD.version+1
 OR (to_jsonb(OLD)-ARRAY['status','confirmed_by','confirmed_at','updated_at','version'])
 IS DISTINCT FROM (to_jsonb(NEW)-ARRAY['status','confirmed_by','confirmed_at','updated_at','version'])
 THEN RAISE EXCEPTION 'Invalid settlement change' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER immutable_payment BEFORE UPDATE ON settlements FOR EACH ROW EXECUTE FUNCTION guard_payment();
