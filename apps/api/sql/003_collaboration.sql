CREATE TABLE invitations (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id          uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  kind             text NOT NULL CHECK (kind IN ('email','link')),
  email            citext,
  role             text NOT NULL CHECK (role IN ('editor','viewer')),
  token_hash       bytea NOT NULL UNIQUE,
  status           text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined','revoked','expired')),
  max_uses         integer NOT NULL DEFAULT 1 CHECK (max_uses BETWEEN 1 AND 50),
  use_count        integer NOT NULL DEFAULT 0 CHECK (use_count >= 0),
  expires_at       timestamptz NOT NULL,
  invited_by       uuid NOT NULL REFERENCES users(id),
  accepted_by      uuid REFERENCES users(id),
  accepted_at      timestamptz,
  claim_member_id  uuid REFERENCES trip_members(id) ON DELETE SET NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  CHECK (kind <> 'email' OR email IS NOT NULL),
  CHECK (use_count <= max_uses)
);
CREATE INDEX invitations_trip_idx ON invitations (trip_id, status);
CREATE INDEX invitations_email_idx ON invitations (email) WHERE status = 'pending';

-- Retry the same keyed invitation without persisting a bearer link.
ALTER TABLE invitations ADD COLUMN sent_at timestamptz,
 ADD COLUMN retry_at timestamptz NOT NULL DEFAULT now(),
 ADD COLUMN inviter_member_id uuid NOT NULL REFERENCES trip_members(id) ON DELETE CASCADE,
 ADD CHECK (kind='email' AND max_uses=1 AND claim_member_id IS NULL);
CREATE INDEX invitations_delivery ON invitations(retry_at) WHERE status='pending' AND sent_at IS NULL;
