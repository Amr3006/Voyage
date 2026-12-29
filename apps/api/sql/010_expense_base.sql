-- Preserve the denomination of tombstones even after the trip is redenominated.
ALTER TABLE expenses ADD COLUMN base_currency char(3);
UPDATE expenses e SET base_currency=CASE WHEN e.deleted_at IS NOT NULL AND e.fx_rate=1 AND e.amount_minor=e.base_amount_minor THEN e.currency ELSE t.base_currency END
 FROM trips t WHERE t.id=e.trip_id;
ALTER TABLE expenses ALTER COLUMN base_currency SET NOT NULL;
CREATE FUNCTION guard_expense_base() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE unit char(3);
BEGIN
 SELECT base_currency INTO STRICT unit FROM trips WHERE id=NEW.trip_id FOR SHARE;
 IF TG_OP='INSERT' THEN NEW.base_currency:=unit; END IF;
 IF NEW.base_currency<>unit OR (TG_OP='UPDATE' AND OLD.base_currency<>NEW.base_currency)
    OR (NEW.currency=unit AND (NEW.fx_rate<>1 OR NEW.amount_minor<>NEW.base_amount_minor))
 THEN RAISE EXCEPTION 'Invalid expense denomination' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER expense_base BEFORE INSERT OR UPDATE OF base_currency,currency,amount_minor,base_amount_minor,fx_rate,deleted_at ON expenses
 FOR EACH ROW EXECUTE FUNCTION guard_expense_base();
