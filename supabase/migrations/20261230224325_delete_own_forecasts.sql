-- People can delete a day from their history, saved forecast included.
-- They still can't add or change a forecast.
grant delete on public.daily_forecasts to authenticated;
create policy "Delete own forecasts" on public.daily_forecasts for delete to authenticated
  using (user_id = (select auth.uid()));
