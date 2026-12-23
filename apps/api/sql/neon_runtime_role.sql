-- Run once as the migration owner, after 001_identity.sql.
-- Stop on an existing role rather than granting privileges to an unknown login.
DO $role$
BEGIN
  EXECUTE format(
    'CREATE ROLE voyage_app NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD %L',
    gen_random_uuid()::text || gen_random_uuid()::text
  );
  GRANT USAGE ON SCHEMA public TO voyage_app;
  GRANT SELECT, INSERT, UPDATE, DELETE ON
    public.users, public.devices, public.refresh_tokens,
    public.auth_tokens, public.identity_limits TO voyage_app;
END
$role$;

-- In Neon, reset the voyage_app password before enabling LOGIN.
