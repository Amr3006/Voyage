-- Run after ddl_tests.sql in an isolated database. Every change is rolled back.
\set ON_ERROR_STOP on
BEGIN;
DO $$
DECLARE
  t uuid := '10000000-0000-0000-0000-000000000001';
  u uuid := '00000000-0000-0000-0000-000000000001';
  t2 uuid := gen_random_uuid();
  m uuid := gen_random_uuid();
  e uuid := '30000000-0000-0000-0000-000000000001';
BEGIN
  SET CONSTRAINTS ALL IMMEDIATE;
  BEGIN
    UPDATE trip_members SET role='editor' WHERE trip_id=t AND role='owner';
    RAISE EXCEPTION 'last owner demotion succeeded';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  SET CONSTRAINTS ALL DEFERRED;
  INSERT INTO trips(id,title,start_date,end_date,timezone,base_currency,created_by)
    VALUES(t2,'Isolation','2027-01-01','2027-01-03','UTC','USD',u);
  BEGIN
    SET CONSTRAINTS ALL IMMEDIATE;
    RAISE EXCEPTION 'ownerless trip accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  INSERT INTO trip_members(id,trip_id,user_id,display_name,role) VALUES(m,t2,u,'Owner','owner');
  SET CONSTRAINTS ALL IMMEDIATE;
  BEGIN
    UPDATE expenses SET paid_by_member_id=m WHERE id=e;
    RAISE EXCEPTION 'foreign payer accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO expense_splits VALUES(e,m,0,0,1);
    RAISE EXCEPTION 'foreign split member accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  SET CONSTRAINTS ALL DEFERRED;
  BEGIN
    UPDATE expense_splits SET expense_id='30000000-0000-0000-0000-000000000004'
      WHERE expense_id=e AND member_id='20000000-0000-0000-0000-000000000009';
    RAISE EXCEPTION 'split reassignment accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  INSERT INTO notifications(event_id,user_id,type) VALUES(-1,u,'member_joined');
  INSERT INTO notifications(event_id,user_id,type) VALUES(-1,u,'member_joined')
    ON CONFLICT (event_id,user_id) DO NOTHING;
  IF FOUND THEN RAISE EXCEPTION 'duplicate delivery accepted'; END IF;
  SET CONSTRAINTS ALL IMMEDIATE;
END $$;
ROLLBACK;
