-- The demo family is shared by every visitor who taps "Try as a student / parent". So that each new
-- visitor (a judge, say) starts from the same clean family, the demo resets itself when someone starts
-- a demo and nobody has signed in to it for 30 minutes. It only ever touches the demo family.
create or replace function public.demo_refresh() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if coalesce((select max(last_sign_in_at) from auth.users where email like '%@wellfed.test'), '-infinity') < now() - interval '30 minutes' then
    perform private.demo_reset();
  end if;
end $$;
revoke all on function public.demo_refresh() from public;
grant execute on function public.demo_refresh() to anon, authenticated;
