-- Populated pre-generation schema, run immediately before 013 in the API suite.
BEGIN;
INSERT INTO users(email,display_name) VALUES ('upgrade@example.test','Fixture');
INSERT INTO user_preferences(user_id,home_currency,ai_enabled) SELECT id,'KWD',true FROM users;
INSERT INTO trips(title,start_date,end_date,timezone,base_currency,created_by) SELECT 'Fixture',current_date,current_date,'UTC','JPY',id FROM users;
INSERT INTO trip_members(trip_id,user_id,display_name,role) SELECT id,created_by,'Fixture','owner' FROM trips;
INSERT INTO ai_conversations(id,user_id,trip_id) SELECT gen_random_uuid(),created_by,id FROM trips;
INSERT INTO ai_proposals(id,conversation_id,operations) SELECT gen_random_uuid(),id,'[{"command":"item.create"}]' FROM ai_conversations;
COMMIT;
