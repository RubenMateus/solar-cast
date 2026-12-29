-- One home per user, with its panels, saved forecasts and real production.

create table public.homes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  place text not null check (length(place) between 1 and 100),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  -- IANA name. Decides when "evening" is and which day production belongs to.
  timezone text not null,
  inverter_kw numeric(7, 3) not null check (inverter_kw > 0),
  -- Null means no battery.
  battery_kwh numeric(7, 3) check (battery_kwh > 0),
  -- Euros per kWh. Null means not entered.
  import_price numeric(7, 5) check (import_price >= 0),
  export_price numeric(7, 5) check (export_price >= 0)
);

-- A group of panels facing the same way.
create table public.panel_sections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.homes (user_id) on delete cascade,
  name text not null check (length(name) between 1 and 100),
  peak_kw numeric(7, 3) not null check (peak_kw > 0),
  -- Compass direction: 0 north, 90 east, 180 south, 270 west.
  azimuth numeric(5, 2) not null check (azimuth >= 0 and azimuth < 360),
  tilt numeric(4, 2) not null check (tilt between 0 and 90),
  efficiency numeric(4, 3) not null default 0.85 check (efficiency > 0 and efficiency <= 1)
);
create index on public.panel_sections (user_id);

-- What the app predicted the evening before. Only the server writes here, so
-- the comparison with real production can't be changed afterwards.
create table public.daily_forecasts (
  user_id uuid not null references public.homes (user_id) on delete cascade,
  day date not null,
  kwh numeric(8, 3) not null check (kwh >= 0),
  saved_at timestamptz not null default now(),
  primary key (user_id, day)
);

-- What the panels really produced, typed in by the user.
create table public.daily_production (
  user_id uuid not null default auth.uid() references public.homes (user_id) on delete cascade,
  day date not null,
  kwh numeric(8, 3) not null check (kwh >= 0),
  primary key (user_id, day)
);

alter table public.homes enable row level security;
alter table public.panel_sections enable row level security;
alter table public.daily_forecasts enable row level security;
alter table public.daily_production enable row level security;

-- Supabase can grant broad table access by default, so start from nothing.
revoke all on public.homes, public.panel_sections, public.daily_forecasts, public.daily_production
  from anon, authenticated;
grant select, insert, update, delete on public.homes, public.panel_sections, public.daily_production
  to authenticated;
grant select on public.daily_forecasts to authenticated;
grant select, insert, update, delete
  on public.homes, public.panel_sections, public.daily_forecasts, public.daily_production
  to service_role;

create policy "Own home" on public.homes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Own panels" on public.panel_sections for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Own production" on public.daily_production for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Read own forecasts" on public.daily_forecasts for select to authenticated
  using (user_id = (select auth.uid()));
