-- Keeps sections in the order the user entered them.
alter table public.panel_sections add column position smallint not null default 1;

-- Saves a home and its panel sections together, so a failure can't leave half
-- of them saved. Runs as the caller, so the access rules still apply.
create function public.save_settings(home jsonb, sections jsonb) returns void
language plpgsql security invoker set search_path = ''
as $$
begin
  if jsonb_typeof(sections) is distinct from 'array' or jsonb_array_length(sections) not between 1 and 10 then
    raise exception 'Between 1 and 10 panel sections are needed' using errcode = '22023';
  end if;

  insert into public.homes as h
    (user_id, place, latitude, longitude, timezone, inverter_kw, battery_kwh, import_price, export_price)
  select auth.uid(), n.place, n.latitude, n.longitude, n.timezone, n.inverter_kw, n.battery_kwh, n.import_price, n.export_price
  from jsonb_to_record(home) as n (
    place text, latitude double precision, longitude double precision, timezone text,
    inverter_kw numeric, battery_kwh numeric, import_price numeric, export_price numeric)
  on conflict (user_id) do update set
    place = excluded.place, latitude = excluded.latitude, longitude = excluded.longitude,
    timezone = excluded.timezone, inverter_kw = excluded.inverter_kw, battery_kwh = excluded.battery_kwh,
    import_price = excluded.import_price, export_price = excluded.export_price;

  delete from public.panel_sections where user_id = auth.uid();
  insert into public.panel_sections (user_id, position, name, peak_kw, azimuth, tilt, efficiency)
  select auth.uid(), s.position, s.section ->> 'name', (s.section ->> 'peak_kw')::numeric,
    (s.section ->> 'azimuth')::numeric, (s.section ->> 'tilt')::numeric, (s.section ->> 'efficiency')::numeric
  from jsonb_array_elements(sections) with ordinality as s (section, position);
end $$;

revoke execute on function public.save_settings (jsonb, jsonb) from public, anon;
grant execute on function public.save_settings (jsonb, jsonb) to authenticated;
