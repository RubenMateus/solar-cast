-- Each saved forecast is also that evening's notification, so it keeps the
-- best hours for appliances too. Null on a day without production, and on
-- forecasts saved before this.
alter table public.daily_forecasts
  -- From the start of hour best_from up to the start of hour best_to.
  add column best_from smallint check (best_from between 0 and 23),
  add column best_to smallint check (best_to between 1 and 24);

-- Notifications saved up to this moment have been seen. Null means none.
alter table public.homes add column notifications_read_at timestamptz;

-- The best hours are optional, so the app's previous version can still save.
drop function public.save_daily_forecast (text, uuid, date, numeric);
drop function private.save_daily_forecast (text, uuid, date, numeric);

-- Never replaces a forecast that is already saved.
create function private.save_daily_forecast(
  token text, home uuid, day date, kwh numeric, best_from smallint, best_to smallint) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.check_job_token(token);
  insert into public.daily_forecasts (user_id, day, kwh, best_from, best_to)
  values (home, save_daily_forecast.day, save_daily_forecast.kwh, save_daily_forecast.best_from, save_daily_forecast.best_to)
  on conflict do nothing;
end $$;

create function public.save_daily_forecast(
  token text, home uuid, day date, kwh numeric, best_from smallint default null, best_to smallint default null) returns void
language sql security invoker set search_path = ''
as $$ select private.save_daily_forecast(token, home, day, kwh, best_from, best_to) $$;

revoke execute on function private.save_daily_forecast (text, uuid, date, numeric, smallint, smallint) from public;
revoke execute on function public.save_daily_forecast (text, uuid, date, numeric, smallint, smallint) from public, authenticated;
grant execute on function private.save_daily_forecast (text, uuid, date, numeric, smallint, smallint) to anon;
grant execute on function public.save_daily_forecast (text, uuid, date, numeric, smallint, smallint) to anon;
