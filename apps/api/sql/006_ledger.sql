CREATE TABLE expenses (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id              uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  title                text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  category             text NOT NULL DEFAULT 'other' CHECK (category IN ('lodging','transport','food','activities','shopping','fees','other')),
  amount_minor         bigint NOT NULL CHECK (amount_minor > 0),
  currency             char(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  fx_rate              numeric(18,8) NOT NULL DEFAULT 1 CHECK (fx_rate > 0),
  base_amount_minor    bigint NOT NULL CHECK (base_amount_minor > 0),
  paid_by_member_id    uuid NOT NULL REFERENCES trip_members(id),
  expense_date         date NOT NULL,
  split_method         text NOT NULL CHECK (split_method IN ('equal','exact','percent','shares')),
  notes                text,
  itinerary_item_id    uuid,

  version              integer NOT NULL DEFAULT 1,
  field_clocks         jsonb NOT NULL DEFAULT '{}',
  created_by           uuid NOT NULL REFERENCES users(id),
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  deleted_at           timestamptz
);
CREATE INDEX expenses_trip_date_idx ON expenses (trip_id, expense_date DESC, id) WHERE deleted_at IS NULL;
CREATE INDEX expenses_payer_idx ON expenses (paid_by_member_id) WHERE deleted_at IS NULL;

CREATE TABLE expense_splits (
  expense_id        uuid NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
  member_id         uuid NOT NULL REFERENCES trip_members(id),
  share_minor       bigint NOT NULL CHECK (share_minor >= 0),
  base_share_minor  bigint NOT NULL CHECK (base_share_minor >= 0),
  weight            bigint CHECK (weight >= 0),
  PRIMARY KEY (expense_id, member_id)
);
CREATE INDEX expense_splits_member_idx ON expense_splits (member_id);

-- Ledger invariants enforced in the database (deferred so a multi-row write may be transiently inconsistent).
CREATE FUNCTION check_expense_ledger(eid uuid) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  e expenses%ROWTYPE;
  s_share bigint; s_base bigint; n int;
BEGIN
  SELECT * INTO e FROM expenses WHERE id = eid;
  IF NOT FOUND OR e.deleted_at IS NOT NULL THEN RETURN; END IF;
  SELECT COALESCE(SUM(share_minor),0), COALESCE(SUM(base_share_minor),0), COUNT(*) INTO s_share, s_base, n
    FROM expense_splits WHERE expense_id = eid;
  IF n = 0 THEN RAISE EXCEPTION 'expense % has no splits', eid USING ERRCODE = '23514'; END IF;
  IF s_share <> e.amount_minor THEN
    RAISE EXCEPTION 'expense % split sum % <> amount %', eid, s_share, e.amount_minor USING ERRCODE = '23514';
  END IF;
  IF s_base <> e.base_amount_minor THEN
    RAISE EXCEPTION 'expense % base split sum % <> base amount %', eid, s_base, e.base_amount_minor USING ERRCODE = '23514';
  END IF;
END $$;
CREATE FUNCTION expense_splits_ledger_trg() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN IF TG_OP = 'UPDATE' AND OLD.expense_id <> NEW.expense_id THEN PERFORM check_expense_ledger(OLD.expense_id); END IF; PERFORM check_expense_ledger(COALESCE(NEW.expense_id, OLD.expense_id)); RETURN NULL; END $$;
CREATE FUNCTION expenses_ledger_trg() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN PERFORM check_expense_ledger(NEW.id); RETURN NULL; END $$;
CREATE CONSTRAINT TRIGGER expense_splits_sum_trg AFTER INSERT OR UPDATE OR DELETE ON expense_splits
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION expense_splits_ledger_trg();
CREATE CONSTRAINT TRIGGER expenses_sum_trg AFTER INSERT OR UPDATE OF amount_minor, base_amount_minor, deleted_at ON expenses
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION expenses_ledger_trg();

CREATE TABLE audit_events (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id        uuid REFERENCES trips(id) ON DELETE SET NULL,
  actor_user_id  uuid REFERENCES users(id) ON DELETE SET NULL,
  action         text NOT NULL,
  entity_type    text,
  entity_id      uuid,
  metadata       jsonb NOT NULL DEFAULT '{}',
  ip_hash        text,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_events_trip_idx ON audit_events (trip_id, created_at DESC);
CREATE INDEX audit_events_actor_idx ON audit_events (actor_user_id, created_at DESC);


ALTER TABLE trip_members ADD UNIQUE(trip_id,id);
ALTER TABLE itinerary_items ADD UNIQUE(trip_id,id);
ALTER TABLE expenses
  ADD CONSTRAINT expense_payer_scope FOREIGN KEY(trip_id,paid_by_member_id) REFERENCES trip_members(trip_id,id),
  ADD CONSTRAINT expense_item_scope FOREIGN KEY(trip_id,itinerary_item_id) REFERENCES itinerary_items(trip_id,id) ON DELETE SET NULL (itinerary_item_id),
  ADD CHECK (amount_minor <= 9007199254740991 AND fx_rate=1 AND base_amount_minor=amount_minor);
ALTER TABLE expense_splits ADD CHECK (share_minor=base_share_minor);
CREATE TRIGGER immutable_expense_trip BEFORE UPDATE OF trip_id ON expenses
 FOR EACH ROW EXECUTE FUNCTION keep_membership_trip();
CREATE FUNCTION split_scope() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM expenses e JOIN trip_members m ON m.trip_id=e.trip_id WHERE e.id=NEW.expense_id AND m.id=NEW.member_id)
 THEN RAISE EXCEPTION 'Invalid split participant' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER split_scope BEFORE INSERT OR UPDATE ON expense_splits FOR EACH ROW EXECUTE FUNCTION split_scope();
