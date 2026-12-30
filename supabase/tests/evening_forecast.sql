-- Checks the evening job's database side. Run after access.sql, whose must_fail it uses.
insert into auth.users values
  ('00000000-0000-0000-0000-00000000000d'), ('00000000-0000-0000-0000-00000000000e');
insert into homes (user_id, place, latitude, longitude, timezone, inverter_kw) values
  ('00000000-0000-0000-0000-00000000000d', 'Lisbon', 38.72, -9.14, 'Europe/Lisbon', 5),
  ('00000000-0000-0000-0000-00000000000e', 'Tokyo', 35.68, 139.69, 'Asia/Tokyo', 5);
insert into panel_sections (user_id, position, name, peak_kw, azimuth, tilt)
  select user_id, p, 'Roof ' || p, p, 180, 15 from homes, unnest(array[2, 1]) p
  where user_id::text like '%d' or user_id::text like '%e';

-- Lisbon is due from 20:00 for the next day, and until 05:00 for the same day.
create function pg_temp.due(at timestamptz, home text) returns date language sql as
  $$ select day from private.homes_due(at) where user_id::text like '%' || home $$;
do $$ begin
  assert pg_temp.due('2026-12-30 19:59Z', 'd') is null;
  assert pg_temp.due('2026-12-30 20:00Z', 'd') = '2026-12-31';
  assert pg_temp.due('2026-12-30 23:59Z', 'd') = '2026-12-31';
  assert pg_temp.due('2026-12-31 04:59Z', 'd') = '2026-12-31';
  assert pg_temp.due('2026-12-31 05:00Z', 'd') is null;
  assert pg_temp.due('2026-07-01 19:00Z', 'd') = '2026-07-02', 'summer time';
  assert pg_temp.due('2026-12-30 11:00Z', 'e') = '2026-12-31', 'Tokyo evening';
end $$;

-- A wrong or missing token gets nothing, whoever asks.
set role anon;
select pg_temp.must_fail($$select homes_due_forecast('wrong')$$, '42501');
select pg_temp.must_fail($$select homes_due_forecast(null)$$, '42501');
select pg_temp.must_fail($$select save_daily_forecast('wrong', '00000000-0000-0000-0000-00000000000d', '2026-12-31', 5)$$, '42501');
select pg_temp.must_fail('select * from private.job_token', '42501');
select pg_temp.must_fail('select * from last_weather', '42501');
select pg_temp.must_fail('select private.homes_due(now())', '42501');
select pg_temp.must_fail($$select private.check_job_token('guess')$$, '42501');
select pg_temp.must_fail($$select private.homes_due_forecast('wrong')$$, '42501');
set role authenticated;
select pg_temp.must_fail($$select homes_due_forecast('wrong')$$, '42501');
select pg_temp.must_fail('select * from private.job_token', '42501');

-- With the token, the first saved forecast stays and the home is no longer due.
reset role;
select token as job_token from private.job_token \gset
set role anon;
select save_daily_forecast(:'job_token', '00000000-0000-0000-0000-00000000000d', '2026-12-31', 5.5, 11::smallint, 14::smallint);
select save_daily_forecast(:'job_token', '00000000-0000-0000-0000-00000000000d', '2026-12-31', 9);
select count(*) from homes_due_forecast(:'job_token');
reset role;
do $$ begin
  assert (select kwh from daily_forecasts where user_id::text like '%d') = 5.5;
  assert (select (best_from, best_to) = (11, 14) from daily_forecasts where user_id::text like '%d');
  assert pg_temp.due('2026-12-30 20:00Z', 'd') is null;
end $$;

-- The best hours can be left out.
set role anon;
select save_daily_forecast(:'job_token', '00000000-0000-0000-0000-00000000000d', '2027-01-01', 4);
reset role;
do $$ begin
  assert (select best_from is null and best_to is null from daily_forecasts where day = '2027-01-01');
end $$;

-- At any moment some time zone is in its evening, so test the full answer there.
update homes set timezone = (
  select name from pg_timezone_names
  where name like 'Etc/GMT%' and extract(hour from now() at time zone name) = 21 limit 1
) where user_id::text like '%e';
do $$ declare home jsonb; begin
  select h into home from homes_due_forecast((select token from private.job_token)) h where h ->> 'place' = 'Tokyo';
  assert home ->> 'day' is not null;
  assert home #>> '{panel_sections,0,name}' = 'Roof 1';
end $$;

-- Weather is private to each user.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000d';
insert into last_weather values (auth.uid(), '{}', now());
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000e';
do $$ begin assert (select count(*) from last_weather) = 0; end $$;
select pg_temp.must_fail($$insert into last_weather values ('00000000-0000-0000-0000-00000000000d', '{}', now())$$, '42501');
reset role;
-- Nothing in the public API runs with more rights than its caller.
do $$ begin
  assert not exists (select from pg_proc where pronamespace = 'public'::regnamespace and prosecdef);
  assert not has_function_privilege('anon', 'private.check_job_token(text)', 'execute');
end $$;
\echo 'Evening forecast OK'
