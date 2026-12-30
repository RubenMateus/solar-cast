-- Stands in for the parts of Supabase the migration relies on, so it can be
-- tested on plain Postgres. Never run this on a real Supabase project.
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable
  as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
create table auth.flow_state (id uuid primary key default gen_random_uuid(), user_id uuid);
