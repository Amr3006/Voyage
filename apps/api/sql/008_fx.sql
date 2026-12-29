-- Replace the base-only guards, retaining the deferred two-sum triggers.
ALTER TABLE expenses DROP CONSTRAINT expenses_check,
 ADD CHECK (amount_minor <= 9007199254740991 AND base_amount_minor <= 9007199254740991 AND fx_rate < 'Infinity'::numeric);
ALTER TABLE expense_splits DROP CONSTRAINT expense_splits_check;
CREATE TABLE fx_rates (
 base char(3) NOT NULL, quote char(3) NOT NULL, rate_date date NOT NULL,
 rate numeric(18,8) NOT NULL CHECK(rate>0 AND rate<'Infinity'::numeric),
 source text NOT NULL, PRIMARY KEY(base,quote,rate_date)
);
