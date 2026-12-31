-- Checks delete_account. Run after access.sql, whose must_fail it uses.
insert into auth.users values
  ('00000000-0000-0000-0000-0000000000d1'), ('00000000-0000-0000-0000-0000000000d2');
insert into auth.flow_state (user_id) values
  ('00000000-0000-0000-0000-0000000000d1'), ('00000000-0000-0000-0000-0000000000d2');
insert into homes (user_id, place, latitude, longitude, timezone, inverter_kw)
  select id, 'Lisbon', 38.72, -9.14, 'Europe/Lisbon', 5 from auth.users where id::text like '%d_';
insert into panel_sections (user_id, name, peak_kw, azimuth, tilt)
  select user_id, 'South roof', 3.21, 180, 15 from homes where user_id::text like '%d_';
insert into daily_production (user_id, day, kwh)
  select user_id, '2026-12-29', 8.4 from homes where user_id::text like '%d_';
insert into daily_forecasts (user_id, day, kwh)
  select user_id, '2026-12-29', 9.0 from homes where user_id::text like '%d_';
insert into last_weather (user_id, responses, fetched_at)
  select user_id, '{}', now() from homes where user_id::text like '%d_';

-- Signed-out visitors can't call it, and without a user it deletes nothing.
set role anon;
set request.jwt.claim.sub = '';
select pg_temp.must_fail('select delete_account()', '42501');
select pg_temp.must_fail('select private.delete_account()', '42501');
set role authenticated;
select pg_temp.must_fail('select delete_account()', '42501');

-- Signed-in people still can't reach the rest of the private schema.
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000d1';
select pg_temp.must_fail('select * from private.job_token', '42501');
select pg_temp.must_fail('select * from private.homes_due(now())', '42501');
select pg_temp.must_fail($$select private.homes_due_forecast('x')$$, '42501');
select pg_temp.must_fail('delete from auth.users', '42501');

select delete_account();
reset role;

-- Everything of the first person is gone, and everything of the second is still there.
create function pg_temp.kept(person uuid) returns bigint[] language sql as $$
  select array[
    (select count(*) from auth.users where id = person),
    (select count(*) from auth.flow_state where user_id = person),
    (select count(*) from homes where user_id = person),
    (select count(*) from panel_sections where user_id = person),
    (select count(*) from daily_production where user_id = person),
    (select count(*) from daily_forecasts where user_id = person),
    (select count(*) from last_weather where user_id = person)]
$$;
do $$ begin
  assert pg_temp.kept('00000000-0000-0000-0000-0000000000d1') = array[0, 0, 0, 0, 0, 0, 0]::bigint[];
  assert pg_temp.kept('00000000-0000-0000-0000-0000000000d2') = array[1, 1, 1, 1, 1, 1, 1]::bigint[];
end $$;
\echo 'Deleting an account OK'
