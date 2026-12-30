-- The latest weather for each home, shown when the weather service refuses.
create table public.last_weather (
  user_id uuid primary key references public.homes (user_id) on delete cascade,
  -- Weather service responses by request address, so weather for an old
  -- location or panel angle is never used by mistake.
  responses jsonb not null,
  fetched_at timestamptz not null
);
alter table public.last_weather enable row level security;
revoke all on public.last_weather from anon, authenticated;
grant select, insert, update on public.last_weather to authenticated;
grant select, insert, update, delete on public.last_weather to service_role;
create policy "Own weather" on public.last_weather for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Things the public API can't reach.
create schema private;

-- The evening job proves itself with this random token. It is made here and
-- never leaves the database except in the job's own request to the app.
create table private.job_token (
  token text not null default gen_random_uuid()::text || gen_random_uuid()::text
);
insert into private.job_token default values;

-- Homes still missing the forecast that the evening job should save: from 20:00
-- local time for the next day, retried until 05:00, before the panels start.
create function private.homes_due(at timestamptz) returns table (user_id uuid, day date)
language sql stable set search_path = ''
as $$
  select h.user_id, d.day
  from public.homes h
  cross join lateral (select at at time zone h.timezone as now) l
  cross join lateral (select (l.now + interval '4 hours')::date as day) d
  where (extract(hour from l.now) >= 20 or extract(hour from l.now) < 5)
    and not exists (select from public.daily_forecasts f where f.user_id = h.user_id and f.day = d.day)
$$;

create function private.check_job_token(given text) returns void
language plpgsql stable set search_path = ''
as $$
begin
  if not exists (select from private.job_token t where t.token = given) then
    raise exception 'Wrong token' using errcode = '42501';
  end if;
end $$;

-- These two run with the owner's rights, so they check the token first.
create function public.homes_due_forecast(token text) returns setof jsonb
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
create function public.save_daily_forecast(token text, home uuid, day date, kwh numeric) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.check_job_token(token);
  insert into public.daily_forecasts (user_id, day, kwh)
  values (home, save_daily_forecast.day, save_daily_forecast.kwh)
  on conflict do nothing;
end $$;

revoke execute on function public.homes_due_forecast (text) from public, authenticated;
revoke execute on function public.save_daily_forecast (text, uuid, date, numeric) from public, authenticated;
grant execute on function public.homes_due_forecast (text) to anon;
grant execute on function public.save_daily_forecast (text, uuid, date, numeric) to anon;
