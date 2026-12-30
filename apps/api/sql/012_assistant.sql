CREATE TABLE ai_conversations (
 id uuid PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES user_preferences(user_id) ON DELETE CASCADE,
 trip_id uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_history ON ai_conversations(user_id,trip_id,updated_at DESC);
CREATE TABLE ai_proposals (
 id uuid PRIMARY KEY,
 conversation_id uuid NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','applied','partially_applied','stale','expired','rejected')),
 operations jsonb NOT NULL CHECK(jsonb_typeof(operations)='array' AND jsonb_array_length(operations) BETWEEN 1 AND 6),
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL DEFAULT now()+interval '24 hours',
 decided_at timestamptz,
 decision_key text,
 decision_hash text,
 result jsonb
);
CREATE INDEX ai_pending ON ai_proposals(conversation_id,status);
CREATE TABLE ai_messages (
 id uuid PRIMARY KEY,
 conversation_id uuid NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
 client_id uuid,
 request_key text,
 role text NOT NULL CHECK(role IN ('user','assistant')),
 content jsonb NOT NULL,
 proposal_id uuid REFERENCES ai_proposals(id) ON DELETE SET NULL,
 events jsonb,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(conversation_id,request_key,role),
 UNIQUE(conversation_id,client_id,role)
);
CREATE INDEX ai_history_order ON ai_messages(conversation_id,id);
CREATE FUNCTION clear_private_chat() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 DELETE FROM ai_conversations WHERE trip_id=OLD.trip_id AND user_id=OLD.user_id;
 RETURN NEW;
END $$;
CREATE TRIGGER clear_chat_on_removal AFTER UPDATE OF deleted_at ON trip_members
 FOR EACH ROW WHEN (NEW.deleted_at IS NOT NULL) EXECUTE FUNCTION clear_private_chat();
