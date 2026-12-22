-- Live updates. Any change to a family's data (from the app, an RPC or the
-- Supabase table editor) sends a tiny "changed" ping to each member's private
-- Realtime topic `user:<id>`. The ping carries no data: the app reloads through
-- public.me(), so the privacy rules there (what a parent may see) still apply.

create or replace function private.notify_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  n jsonb := to_jsonb(new);
  o jsonb := to_jsonb(old);
  who uuid := coalesce(n->>'id', o->>'id')::uuid;
  ids uuid[];
  u uuid;
begin
  if tg_table_name = 'families' then
    ids := array[(n->>'student_id')::uuid, (n->>'parent_id')::uuid, (o->>'student_id')::uuid, (o->>'parent_id')::uuid];
  elsif tg_table_name = 'profiles' then
    select array_agg(x) into ids from (
      select who as x
      union select f.parent_id from public.families f where f.student_id = who
      union select f.student_id from public.families f where f.parent_id = who
    ) s;
  else
    select array[f.student_id, f.parent_id] into ids
    from public.families f where f.id = coalesce(n->>'family_id', o->>'family_id')::uuid;
  end if;

  for u in select distinct x from unnest(ids) x where x is not null loop
    perform realtime.send(jsonb_build_object('table', tg_table_name), 'changed', 'user:' || u::text, true);
  end loop;
  return null;
end $$;

revoke all on function private.notify_change() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['profiles', 'families', 'ledger', 'requests'] loop
    execute format('drop trigger if exists live_%1$s on public.%1$I', t);
    execute format('create trigger live_%1$s after insert or update or delete on public.%1$I for each row execute function private.notify_change()', t);
  end loop;
end $$;

-- A signed-in user may listen only on their own topic.
drop policy if exists "listen on own topic" on realtime.messages;
create policy "listen on own topic" on realtime.messages
  for select to authenticated
  using (realtime.messages.extension = 'broadcast' and (select realtime.topic()) = 'user:' || (select auth.uid())::text);
