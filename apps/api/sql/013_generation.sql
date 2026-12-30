ALTER TABLE ai_proposals
 DROP CONSTRAINT ai_proposals_status_check,
 DROP CONSTRAINT ai_proposals_operations_check,
 ADD COLUMN source text NOT NULL DEFAULT 'assistant' CHECK(source IN ('assistant','generator')),
 ADD COLUMN generation_key text UNIQUE,
 ADD COLUMN request_hash text,
 ADD COLUMN job jsonb,
 ADD COLUMN failure text,
 ADD CHECK(status IN ('generating','pending','failed','applied','partially_applied','stale','expired','rejected')),
 ADD CHECK(jsonb_typeof(operations)='array' AND
   CASE WHEN status IN ('generating','failed') THEN source='generator' AND operations='[]'
   ELSE jsonb_array_length(operations) BETWEEN 1 AND 6 END),
 ADD CHECK((status='generating')=(job IS NOT NULL));
CREATE INDEX ai_generation_queue ON ai_proposals(id) WHERE status='generating';

-- A private conversation deletion must also erase its inbox references.
CREATE INDEX ai_notice_proposal ON notifications ((payload->>'proposalId'))
 WHERE type='ai_proposal_ready';
CREATE FUNCTION clear_generation_notice() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 DELETE FROM notifications WHERE type='ai_proposal_ready' AND payload->>'proposalId'=OLD.id::text;
 RETURN OLD;
END $$;
CREATE TRIGGER clear_generation_notice AFTER DELETE ON ai_proposals
 FOR EACH ROW WHEN (OLD.source='generator') EXECUTE FUNCTION clear_generation_notice();
