-- Student-first privacy. The parent funds the allowance; the student decides what the parent sees.
--
-- * Parents get a weekly check-in (the last full Monday-Sunday in India), not a live feed. Meal and
--   mess logs no longer ping the parent's screen, so an order at 2 am can't be seen at 2 am.
-- * Money is shared as a status (on track / getting tight / needs a top-up). The exact balance, which
--   gives away each order's price as it drops, is shared only if the student turns it on.
-- * Meal counts and healthy meals are opt-in. Nothing is shared by default except the money status.
-- * The parent's view no longer lists what the student keeps private.
-- * A top-up request no longer needs a reason.

-- ---------- opt-in defaults ----------
alter table public.families alter column share_meals set default false;
alter table public.families alter column share_healthy set default false;
alter table public.families alter column share_balance set default false;
-- Everyone so far had the old all-on defaults; move them to the new ones.
update public.families set share_meals = false, share_healthy = false, share_balance = false;

-- ---------- the last full week, Monday to Sunday in India ----------
create or replace function public._last_week(p_family uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with w as (
    select (date_trunc('week', now() at time zone 'Asia/Kolkata') - interval '7 days') as s,
           date_trunc('week', now() at time zone 'Asia/Kolkata') as e
  )
  select jsonb_build_object(
    'start', (w.s)::date, 'end', (w.e - interval '1 day')::date,
    'meals', count(l.id) filter (where not coalesce((l.details->>'addon_to_mess')::boolean, false)),
    'mess', count(l.id) filter (where l.kind = 'mess'),
    'healthy', count(l.id) filter (where l.healthy)
  )
  from w left join public.ledger l
    on l.family_id = p_family and l.kind in ('meal', 'mess')
   and l.created_at >= (w.s at time zone 'Asia/Kolkata') and l.created_at < (w.e at time zone 'Asia/Kolkata')
  group by w.s, w.e
$$;

-- ---------- money status: the same "will it last the month?" test as the student's home screen ----------
create or replace function public._money_status(p_family uuid) returns text
language sql stable security definer set search_path = '' as $$
  with t as (select (now() at time zone 'Asia/Kolkata')::date as today),
  v as (
    select public._balance(p_family) as bal,
      (public._month_stats(p_family)->>'funded')::int as funded,
      coalesce((select -sum(amount) from public.ledger
                where family_id = p_family and kind = 'meal' and created_at >= now() - interval '7 days'), 0) / 7.0 as pace,
      ((date_trunc('month', t.today) + interval '1 month')::date - t.today) as days_left
    from t
  )
  select case
    when bal <= 0 and funded = 0 then 'waiting'
    when bal < greatest(100, pace * 2) then 'low'
    when pace > 0 and bal < pace * (days_left - 0.5) then 'tight'
    else 'on_track'
  end from v
$$;

revoke all on function public._last_week(uuid) from public, anon, authenticated;
revoke all on function public._money_status(uuid) from public, anon, authenticated;

-- ---------- what a parent sees ----------
create or replace function public._parent_view(f public.families) returns jsonb
language sql stable security definer set search_path = '' as $$
  with w as (select public._last_week(f.id) as j)
  select jsonb_build_object(
    'id', f.id, 'monthly_need', f.monthly_need, 'monthly_allowance', f.monthly_allowance, 'healthy_bonus', f.healthy_bonus,
    'student', (select jsonb_build_object('full_name', p.full_name, 'avatar', p.avatar, 'college', p.college, 'city', p.city)
                from public.profiles p where p.id = f.student_id),
    'money_status', public._money_status(f.id),
    'balance', case when f.share_balance then public._balance(f.id) end,
    'week', jsonb_build_object('start', w.j->'start', 'end', w.j->'end',
      'meals', case when f.share_meals then w.j->'meals' end,
      'mess', case when f.share_meals then w.j->'mess' end,
      'healthy', case when f.share_healthy then w.j->'healthy' end),
    'month_funded', (public._month_stats(f.id)->>'funded')::int,
    'funding', coalesce((select jsonb_agg(jsonb_build_object('kind', l.kind, 'amount', l.amount, 'note', l.note, 'created_at', l.created_at)
                  order by l.created_at desc)
                from (select * from public.ledger where family_id = f.id and kind not in ('meal', 'mess') order by created_at desc limit 30) l), '[]'::jsonb),
    'requests', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'amount', r.amount, 'reason', r.reason, 'status', r.status,
                  'created_at', r.created_at) order by r.created_at desc)
                from (select * from public.requests where family_id = f.id order by created_at desc limit 20) r), '[]'::jsonb)
  ) from w
$$;

-- ---------- what the student sees: everything, plus an exact preview of the parent's screen ----------
create or replace function public._student_view(f public.families) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', f.id, 'monthly_need', f.monthly_need, 'monthly_allowance', f.monthly_allowance, 'healthy_bonus', f.healthy_bonus,
    'parent', case when f.parent_id is null then null else
      (select jsonb_build_object('full_name', p.full_name, 'avatar', p.avatar) from public.profiles p where p.id = f.parent_id) end,
    'invite_active', f.invite_code_hash is not null and f.invite_expires_at > now(),
    'sharing', jsonb_build_object('meals', f.share_meals, 'healthy', f.share_healthy, 'balance', f.share_balance),
    'money_status', public._money_status(f.id),
    'last_week', public._last_week(f.id),
    'balance', public._balance(f.id), 'streak', public._streak(f.id),
    'week', public._week_stats(f.id), 'month', public._month_stats(f.id),
    'ledger', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'kind', l.kind, 'amount', l.amount, 'healthy', l.healthy,
                 'details', l.details, 'note', l.note, 'created_at', l.created_at) order by l.created_at desc)
               from (select * from public.ledger where family_id = f.id order by created_at desc limit 120) l), '[]'::jsonb),
    'requests', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'amount', r.amount, 'reason', r.reason, 'status', r.status,
                 'created_at', r.created_at) order by r.created_at desc)
               from (select * from public.requests where family_id = f.id order by created_at desc limit 10) r), '[]'::jsonb)
  )
$$;

-- ---------- live updates: meals and mess logs reach only the student ----------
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
  elsif tg_table_name = 'ledger' and coalesce(n->>'kind', o->>'kind') in ('meal', 'mess', 'bonus') then
    -- What and when the student eats is theirs, and a streak bonus lands the moment a healthy meal is
    -- logged, so it would give the time away too. The parent sees these on their next visit.
    select array[f.student_id] into ids
    from public.families f where f.id = coalesce(n->>'family_id', o->>'family_id')::uuid;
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

-- ---------- a reason is optional ----------
alter table public.requests alter column reason drop not null;

create or replace function public.request_topup(p_amount integer, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare f public.families := public._my_family();
begin
  if f.parent_id is null then raise exception 'no_parent'; end if;
  if (select count(*) from public.requests where family_id = f.id and status = 'pending') >= 3 then raise exception 'too_many_requests'; end if;
  insert into public.requests (family_id, amount, reason) values (f.id, p_amount, nullif(trim(coalesce(p_reason, '')), ''));
end $$;

-- ---------- demo family: the student shares only their healthy wins ----------
create or replace function private.demo_reset() returns text
language plpgsql security definer set search_path = 'public', 'private' as $$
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
    update public.families set healthy_bonus = 100, share_meals = false, share_healthy = true, share_balance = false where id = f;
    delete from public.requests where family_id = f and status = 'pending';
  end loop;
  return format('Reset %s ledger rows', total);
end $$;
