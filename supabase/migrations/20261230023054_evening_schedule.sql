-- Every 15 minutes, asks the app to save forecasts if any home still needs one.
-- Needs Supabase's scheduler, so the tests on plain Postgres leave this file out.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

select cron.schedule('save-evening-forecasts', '*/15 * * * *', $$
  select net.http_post(
    url := 'https://solar-cast-delta.vercel.app/api/save-forecasts',
    headers := jsonb_build_object('Authorization', 'Bearer ' || token),
    timeout_milliseconds := 60000
  )
  from private.job_token
  where exists (select from private.homes_due(now()))
$$);
