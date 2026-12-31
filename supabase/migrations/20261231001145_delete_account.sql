-- People can delete their own account. Deleting the user also deletes their
-- home, panels, forecasts, production, weather and sign-ins, because those
-- all point to it with "on delete cascade".
create function private.delete_account() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  -- Sign-in records carry the user's id, but don't disappear with the user.
  delete from auth.flow_state where user_id = auth.uid();
  delete from auth.users where id = auth.uid();
end $$;

create function public.delete_account() returns void
language sql security invoker set search_path = ''
as $$ select private.delete_account() $$;

-- The private schema's other functions and its table stay closed to signed-in people.
grant usage on schema private to authenticated;
revoke execute on function private.delete_account () from public;
revoke execute on function public.delete_account () from public, anon;
grant execute on function private.delete_account () to authenticated;
grant execute on function public.delete_account () to authenticated;
