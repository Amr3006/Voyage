\pset pager off
\set ON_ERROR_STOP off
INSERT INTO users(id,email,display_name) VALUES
 ('00000000-0000-0000-0000-000000000001','amr@example.com','Amr'),
 ('00000000-0000-0000-0000-000000000002','sara@example.com','Sara'),
 ('00000000-0000-0000-0000-000000000003','lee@example.com','Lee');
BEGIN;
INSERT INTO trips(id,title,start_date,end_date,timezone,base_currency,created_by) VALUES
 ('10000000-0000-0000-0000-000000000001','Kyoto','2027-04-12','2027-04-19','Asia/Tokyo','USD','00000000-0000-0000-0000-000000000001');
INSERT INTO trip_members(id,trip_id,user_id,display_name,role) VALUES
 ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','Amr','owner'),
 ('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','Sara','editor');
COMMIT;
\echo 'T01 expect OK   : placeholder member (viewer, no user)'
INSERT INTO trip_members(id,trip_id,kind,display_name,role) VALUES ('20000000-0000-0000-0000-000000000009','10000000-0000-0000-0000-000000000001','placeholder','Dad','viewer');
\echo 'T02 expect FAIL : second active owner'
INSERT INTO trip_members(trip_id,user_id,display_name,role) VALUES ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003','Lee','owner');
\echo 'T03 expect FAIL : duplicate active membership of same user'
INSERT INTO trip_members(trip_id,user_id,display_name,role) VALUES ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','Sara2','viewer');
\echo 'T04 expect FAIL : placeholder with editor role'
INSERT INTO trip_members(trip_id,kind,display_name,role) VALUES ('10000000-0000-0000-0000-000000000001','placeholder','Mum','editor');
\echo 'T05 expect FAIL : trip longer than 180 days'
INSERT INTO trips(title,start_date,end_date,timezone,base_currency,created_by) VALUES ('Long','2027-01-01','2027-09-01','UTC','USD','00000000-0000-0000-0000-000000000001');
\echo 'T06 expect FAIL : lowercase currency code'
INSERT INTO trips(title,start_date,end_date,timezone,base_currency,created_by) VALUES ('Bad','2027-01-01','2027-01-05','UTC','usd','00000000-0000-0000-0000-000000000001');
\echo 'T07 expect OK   : expense 100.00 split 33.34/33.33/33.33 committed atomically'
BEGIN;
INSERT INTO expenses(id,trip_id,title,amount_minor,currency,base_amount_minor,paid_by_member_id,expense_date,split_method,created_by)
 VALUES ('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Dinner',10000,'USD',10000,'20000000-0000-0000-0000-000000000001','2027-04-13','equal','00000000-0000-0000-0000-000000000001');
INSERT INTO expense_splits(expense_id,member_id,share_minor,base_share_minor) VALUES
 ('30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001',3334,3334),
 ('30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000002',3333,3333),
 ('30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000009',3333,3333);
COMMIT;
\echo 'T08 expect FAIL : expense whose splits do not sum to the amount (rejected at COMMIT)'
BEGIN;
INSERT INTO expenses(id,trip_id,title,amount_minor,currency,base_amount_minor,paid_by_member_id,expense_date,split_method,created_by)
 VALUES ('30000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','Taxi',5000,'USD',5000,'20000000-0000-0000-0000-000000000001','2027-04-13','equal','00000000-0000-0000-0000-000000000001');
INSERT INTO expense_splits(expense_id,member_id,share_minor,base_share_minor) VALUES
 ('30000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000001',2500,2500),
 ('30000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000002',2499,2499);
COMMIT;
\echo 'T09 expect FAIL : expense with no splits (rejected at COMMIT)'
BEGIN;
INSERT INTO expenses(id,trip_id,title,amount_minor,currency,base_amount_minor,paid_by_member_id,expense_date,split_method,created_by)
 VALUES ('30000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000001','Snack',500,'USD',500,'20000000-0000-0000-0000-000000000001','2027-04-13','equal','00000000-0000-0000-0000-000000000001');
COMMIT;
\echo 'T10 expect FAIL : changing amount without re-splitting'
UPDATE expenses SET amount_minor = 12000, base_amount_minor = 12000 WHERE id = '30000000-0000-0000-0000-000000000001';
\echo 'T11 expect OK   : JPY 12000 at 0.0067 -> base USD 80.40 = 8040 cents; splits sum in both currencies'
BEGIN;
INSERT INTO expenses(id,trip_id,title,amount_minor,currency,fx_rate,base_amount_minor,paid_by_member_id,expense_date,split_method,created_by)
 VALUES ('30000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000001','Ramen',12000,'JPY',0.0067,8040,'20000000-0000-0000-0000-000000000002','2027-04-14','equal','00000000-0000-0000-0000-000000000001');
INSERT INTO expense_splits(expense_id,member_id,share_minor,base_share_minor) VALUES
 ('30000000-0000-0000-0000-000000000004','20000000-0000-0000-0000-000000000001',6000,4020),
 ('30000000-0000-0000-0000-000000000004','20000000-0000-0000-0000-000000000002',6000,4020);
COMMIT;
\echo 'T12 expect FAIL : settlement to self'
INSERT INTO settlements(trip_id,from_member_id,to_member_id,amount_minor,currency,settled_on,created_by) VALUES ('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001',100,'USD','2027-04-19','00000000-0000-0000-0000-000000000001');
\echo 'T13 expect OK   : pending settlement'
INSERT INTO settlements(trip_id,from_member_id,to_member_id,amount_minor,currency,settled_on,created_by) VALUES ('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000001',3333,'USD','2027-04-19','00000000-0000-0000-0000-000000000002');
\echo 'T14 expect FAIL : confirmed settlement without confirmed_at'
INSERT INTO settlements(trip_id,from_member_id,to_member_id,amount_minor,currency,status,settled_on,created_by) VALUES ('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000001',100,'USD','confirmed','2027-04-19','00000000-0000-0000-0000-000000000002');
\echo 'T15 expect FAIL : passport document not flagged sensitive'
INSERT INTO documents(trip_id,kind,file_name,mime_type,size_bytes,storage_key,uploaded_by) VALUES ('10000000-0000-0000-0000-000000000001','passport','p.pdf','application/pdf',1000,'k1','00000000-0000-0000-0000-000000000001');
\echo 'T16 expect OK   : passport document flagged sensitive, excluded from AI'
INSERT INTO documents(trip_id,kind,file_name,mime_type,size_bytes,storage_key,is_sensitive,uploaded_by) VALUES ('10000000-0000-0000-0000-000000000001','passport','p.pdf','application/pdf',1000,'k2',true,'00000000-0000-0000-0000-000000000001');
\echo 'T17 expect FAIL : document over 20 MiB'
INSERT INTO documents(trip_id,kind,file_name,mime_type,size_bytes,storage_key,uploaded_by) VALUES ('10000000-0000-0000-0000-000000000001','ticket','t.pdf','application/pdf',20971521,'k3','00000000-0000-0000-0000-000000000001');
\echo 'T18 expect FAIL : itinerary item with lat but no lng'
INSERT INTO itinerary_items(trip_id,day_date,position,title,lat,created_by) VALUES ('10000000-0000-0000-0000-000000000001','2027-04-12','a0','Fushimi Inari',34.9671,'00000000-0000-0000-0000-000000000001');
\echo 'T19 expect OK   : itinerary item with fractional position key'
INSERT INTO itinerary_items(trip_id,day_date,position,title,lat,lng,created_by) VALUES ('10000000-0000-0000-0000-000000000001','2027-04-12','a0','Fushimi Inari',34.9671,135.7727,'00000000-0000-0000-0000-000000000001');
\echo 'T20 expect FAIL : unique budget line per category'
INSERT INTO budget_lines(trip_id,category,limit_minor,created_by) VALUES ('10000000-0000-0000-0000-000000000001','food',50000,'00000000-0000-0000-0000-000000000001');
INSERT INTO budget_lines(trip_id,category,limit_minor,created_by) VALUES ('10000000-0000-0000-0000-000000000001','food',60000,'00000000-0000-0000-0000-000000000001');
\echo 'T21 expect OK   : 768-dim embedding insert + cosine query'
INSERT INTO search_embeddings(trip_id,entity_type,entity_id,content_hash,embedding,model)
 SELECT '10000000-0000-0000-0000-000000000001','note',gen_random_uuid(),repeat('a',64),('['||array_to_string(array_fill(0.01::float8,ARRAY[768]),',')||']')::vector,'test-768';
SELECT count(*) AS nearest FROM (SELECT id FROM search_embeddings ORDER BY embedding <=> ('['||array_to_string(array_fill(0.02::float8,ARRAY[768]),',')||']')::vector LIMIT 3) q;
\echo 'T22 expect OK   : derived net balances (base cents): Amr +10000-3334-4020=2646, Sara +8040-3333-4020=687, Dad -3333'
SELECT m.display_name,
  COALESCE((SELECT SUM(base_amount_minor) FROM expenses e WHERE e.paid_by_member_id=m.id AND e.deleted_at IS NULL),0)
  - COALESCE((SELECT SUM(base_share_minor) FROM expense_splits s JOIN expenses e ON e.id=s.expense_id WHERE s.member_id=m.id AND e.deleted_at IS NULL),0) AS net_minor
FROM trip_members m WHERE m.trip_id='10000000-0000-0000-0000-000000000001' ORDER BY m.display_name;
