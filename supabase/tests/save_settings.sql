-- Checks save_settings. Run after access.sql, whose must_fail it uses.
insert into auth.users values ('00000000-0000-0000-0000-00000000000c');
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000c';

select save_settings(
  '{"place":"Lisbon","latitude":38.72,"longitude":-9.14,"timezone":"Europe/Lisbon","inverter_kw":5,"battery_kwh":null}',
  '[{"name":"South","peak_kw":3.21,"azimuth":180,"tilt":15,"efficiency":0.85},
    {"name":"East","peak_kw":1,"azimuth":90,"tilt":20,"efficiency":0.9}]');
insert into daily_production (day, kwh) values ('2026-12-29', 8.4);

-- Saving again replaces the sections and keeps the history.
select save_settings(
  '{"place":"Porto","latitude":41.15,"longitude":-8.61,"timezone":"Europe/Lisbon","inverter_kw":5,"battery_kwh":10,"import_price":0.16}',
  '[{"name":"West","peak_kw":2,"azimuth":270,"tilt":10,"efficiency":0.85},
    {"name":"East","peak_kw":1,"azimuth":90,"tilt":20,"efficiency":0.9}]');
do $$ begin
  assert (select place || battery_kwh || import_price from homes) = 'Porto10.0000.16000';
  assert (select string_agg(name, ',' order by position) from panel_sections) = 'West,East';
  assert (select count(*) from daily_production) = 1;
end $$;

-- A bad section leaves everything as it was.
select pg_temp.must_fail($$select save_settings(
  '{"place":"Faro","latitude":37,"longitude":-8,"timezone":"Europe/Lisbon","inverter_kw":5}',
  '[{"name":"Bad","peak_kw":-1,"azimuth":0,"tilt":0,"efficiency":1}]')$$, '23514');
select pg_temp.must_fail($$select save_settings('{}', '[]')$$, '22023');
select pg_temp.must_fail($$select save_settings('{}', null)$$, '22023');
do $$ begin
  assert (select place from homes) = 'Porto';
  assert (select count(*) from panel_sections) = 2;
end $$;

-- Signed-out visitors can't call it.
set role anon;
select pg_temp.must_fail($$select save_settings('{}', '[]')$$, '42501');
reset role;
\echo 'Saving settings OK'
