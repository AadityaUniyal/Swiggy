-- Demo reset: puts demo families back to a known month of history so a demo
-- video can be recorded again and again. Rows live in private.demo_seed as
-- offsets from the start of the month; private.demo_reset() replays them into
-- the current month (rows still in the future are skipped).
-- Private schema only: not reachable through the API. Run from the SQL editor:
--   select private.demo_reset();

create table if not exists private.demo_seed (
  family_id uuid not null references public.families(id) on delete cascade,
  kind text not null,
  amount integer not null,
  healthy boolean,
  details jsonb,
  note text,
  at interval not null            -- offset from the 1st of the month, 00:00 IST
);

create or replace function private.demo_reset() returns text
language plpgsql security definer set search_path = public, private as $$
declare
  f uuid;
  m timestamptz := date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata';
  n integer := 0;
  total integer := 0;
begin
  for f in select distinct family_id from private.demo_seed loop
    delete from public.ledger where family_id = f;
    insert into public.ledger (family_id, kind, amount, healthy, details, note, created_at)
    select family_id, kind, amount, healthy, details,
           replace(note, '{month}', to_char(m at time zone 'Asia/Kolkata', 'FMMonth')), m + at
    from private.demo_seed
    where family_id = f and m + at <= now();
    get diagnostics n = row_count;
    total := total + n;
    update public.families set healthy_bonus = 100 where id = f;
    delete from public.requests where family_id = f and status = 'pending';
  end loop;
  return format('Reset %s ledger rows', total);
end $$;

revoke all on function private.demo_reset() from public, anon, authenticated;
