ALTER TABLE user_preferences ADD CHECK (ai_enabled OR NOT ai_personalization);
CREATE TABLE ai_usage_daily (
 user_id uuid NOT NULL REFERENCES user_preferences(user_id) ON DELETE CASCADE,
 usage_date date NOT NULL,
 requests integer NOT NULL CHECK (requests>=0),
 input_tokens bigint NOT NULL CHECK (input_tokens>=0),
 output_tokens bigint NOT NULL CHECK (output_tokens>=0),
 PRIMARY KEY(user_id,usage_date)
);
CREATE TABLE ai_checks (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES user_preferences(user_id) ON DELETE CASCADE,
 trip_id uuid REFERENCES trips(id) ON DELETE SET NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 provider text CHECK(provider IN ('primary','secondary')),
 outcome text NOT NULL CHECK(outcome IN ('ok','AI_OUTPUT_INVALID','AI_UNAVAILABLE')),
 duration_ms integer NOT NULL,
 calls jsonb NOT NULL
);
-- Operators can stop admissions across processes without restarting the API.
CREATE TABLE ai_control (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 stopped boolean NOT NULL DEFAULT false
);
INSERT INTO ai_control DEFAULT VALUES;
