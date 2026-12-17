-- The main worldcup_db is created by POSTGRES_DB.
-- Create the separate database used by wc-user-profiles.
SELECT
  'CREATE DATABASE "world-cup-profiles" OWNER ' || quote_ident(current_user)
WHERE NOT EXISTS (
  SELECT 1 FROM pg_database WHERE datname = 'world-cup-profiles'
)\gexec
