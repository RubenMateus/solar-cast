-- Checks who can see and change what. Any failure stops the script.
create function pg_temp.must_fail(statement text, expected text) returns void language plpgsql as $$
begin
  execute statement;
  raise exception 'Should have been refused: %', statement;
exception when others then
  if sqlstate <> expected then raise; end if;
end $$;

insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b');

-- Ana sets up a home; the server saves a forecast for it.
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
insert into homes (user_id, place, latitude, longitude, timezone, inverter_kw)
  values (auth.uid(), 'Lisbon', 38.72, -9.14, 'Europe/Lisbon', 5);
insert into panel_sections (name, peak_kw, azimuth, tilt) values ('South roof', 3.21, 180, 15);
insert into daily_production (day, kwh) values ('2026-12-29', 8.4);
set role service_role;
insert into daily_forecasts (user_id, day, kwh)
  values ('00000000-0000-0000-0000-00000000000a', '2026-12-29', 9.0);

-- Ana sees everything, but can't change the saved forecast.
set role authenticated;
do $$ begin
  assert (select count(*) from homes) = 1;
  assert (select count(*) from panel_sections) = 1;
  assert (select kwh from daily_production) = 8.4;
  assert (select kwh from daily_forecasts) = 9.0;
end $$;
select pg_temp.must_fail('update daily_forecasts set kwh = 8.4', '42501');
-- She can mark her notifications as read.
update homes set notifications_read_at = now();
do $$ begin assert (select notifications_read_at from homes) is not null; end $$;
select pg_temp.must_fail($$insert into daily_forecasts (user_id, day, kwh) values (auth.uid(), '2026-12-30', 1)$$, '42501');

-- Bruno sees and changes nothing of Ana's.
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
do $$ declare changed int; begin
  assert (select count(*) from homes) = 0;
  assert (select count(*) from panel_sections) = 0;
  assert (select count(*) from daily_production) = 0;
  assert (select count(*) from daily_forecasts) = 0;
  update homes set place = 'x', notifications_read_at = now(); get diagnostics changed = row_count; assert changed = 0;
  delete from daily_production; get diagnostics changed = row_count; assert changed = 0;
  delete from daily_forecasts; get diagnostics changed = row_count; assert changed = 0;
end $$;
select pg_temp.must_fail($$insert into daily_production (user_id, day, kwh)
  values ('00000000-0000-0000-0000-00000000000a', '2026-12-30', 1)$$, '42501');

-- Ana can delete her own forecast.
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';
do $$ declare changed int; begin
  delete from daily_forecasts; get diagnostics changed = row_count; assert changed = 1;
end $$;

-- Signed-out visitors can't read any table.
set role anon;
set request.jwt.claim.sub = '';
select pg_temp.must_fail('select * from homes', '42501');
select pg_temp.must_fail('select * from panel_sections', '42501');
select pg_temp.must_fail('select * from daily_production', '42501');
select pg_temp.must_fail('select * from daily_forecasts', '42501');

-- Deleting an account removes its data.
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
do $$ begin
  assert (select count(*) from homes) + (select count(*) from panel_sections)
    + (select count(*) from daily_production) + (select count(*) from daily_forecasts) = 0;
end $$;
\echo 'Access rules OK'
