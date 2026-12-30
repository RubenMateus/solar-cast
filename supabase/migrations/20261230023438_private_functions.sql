-- Moves the evening job's privileged work out of the public API. What stays
-- public has no rights of its own and only passes the token on.
create function private.homes_due_forecast(token text) returns setof jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.check_job_token(token);
  return query
    select to_jsonb(h) || jsonb_build_object('day', d.day, 'panel_sections',
      (select jsonb_agg(to_jsonb(s) order by s.position) from public.panel_sections s where s.user_id = h.user_id))
    from private.homes_due(now()) d
    join public.homes h on h.user_id = d.user_id
    where exists (select from public.panel_sections s where s.user_id = h.user_id);
end $$;

-- Never replaces a forecast that is already saved.
create function private.save_daily_forecast(token text, home uuid, day date, kwh numeric) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.check_job_token(token);
  insert into public.daily_forecasts (user_id, day, kwh)
  values (home, save_daily_forecast.day, save_daily_forecast.kwh)
  on conflict do nothing;
end $$;

create or replace function public.homes_due_forecast(token text) returns setof jsonb
language sql stable security invoker set search_path = ''
as $$ select private.homes_due_forecast(token) $$;

create or replace function public.save_daily_forecast(token text, home uuid, day date, kwh numeric) returns void
language sql security invoker set search_path = ''
as $$ select private.save_daily_forecast(token, home, day, kwh) $$;

-- Of everything private, visitors may only run the two functions that check the token.
revoke execute on all functions in schema private from public;
grant usage on schema private to anon;
grant execute on function private.homes_due_forecast (text) to anon;
grant execute on function private.save_daily_forecast (text, uuid, date, numeric) to anon;
