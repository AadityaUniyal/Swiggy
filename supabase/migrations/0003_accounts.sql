-- WellFed v3: real accounts (Supabase Auth), parent requests, healthy-streak bonus,
-- mess logging, and server-signed spending.
--
-- Security model
--   * RLS on, no table policies: every read/write goes through SECURITY DEFINER
--     functions that check auth.uid().
--   * Meals and mess logs can only be written by the WellFed server: the payload
--     is HMAC-signed with a secret held in private.app_secret and in the server's
--     env. A student cannot fake a cheap "healthy" meal from the browser to farm
--     the parent's healthy bonus. Each payload is single-use (nonce) and expires
--     after 2 minutes.
--   * Parents see aggregates only, and only those the student shares.

drop function if exists public.invite_preview(text);
drop function if exists public.parent_view(text, text);
drop function if exists public.fund(text, text, text, integer, text);
drop function if exists public.claim_parent(text, text, text);
drop function if exists public.record_meal(text, text, integer, boolean, jsonb);
drop function if exists public.new_invite(text, text);
drop function if exists public.update_sharing(text, text, boolean, boolean, boolean);
drop function if exists public.student_view(text, text);
drop function if exists public.create_family(text, text, text, integer);
drop function if exists public._new_secret();
drop function if exists public._balance(uuid);
drop function if exists public._family_as(text, text, text);
drop table if exists public.ledger, public.families;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.app_secret (id int primary key default 1 check (id = 1), secret text not null);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('student', 'parent')),
  full_name text not null check (char_length(full_name) between 1 and 40),
  college text check (char_length(college) <= 80),
  city text not null default 'Dehradun' check (char_length(city) <= 40),
  veg boolean not null default false,
  dislikes text not null default '' check (char_length(dislikes) <= 120),
  avatar text not null default '🙂' check (char_length(avatar) <= 8),
  created_at timestamptz not null default now()
);

create table public.families (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null unique references public.profiles(id) on delete cascade,
  parent_id uuid references public.profiles(id) on delete set null,
  monthly_need integer not null check (monthly_need between 500 and 30000),
  monthly_allowance integer check (monthly_allowance between 500 and 30000),
  healthy_bonus integer not null default 0 check (healthy_bonus between 0 and 1000),
  invite_code_hash text,
  invite_expires_at timestamptz,
  share_meals boolean not null default true,
  share_healthy boolean not null default true,
  share_balance boolean not null default true,
  created_at timestamptz not null default now()
);
create index families_parent_idx on public.families(parent_id);

create table public.ledger (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  kind text not null check (kind in ('allowance', 'topup', 'treat', 'bonus', 'meal', 'mess')),
  amount integer not null,
  healthy boolean,
  details jsonb,               -- meals/mess only: PRIVATE to the student
  note text check (char_length(note) <= 160),
  payment_ref text,
  nonce text unique,           -- single-use server signature nonce
  created_at timestamptz not null default now(),
  check ((kind = 'meal' and amount < 0) or (kind = 'mess' and amount = 0) or (kind in ('allowance', 'topup', 'treat', 'bonus') and amount > 0))
);
create index ledger_family_idx on public.ledger(family_id, created_at desc);

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  amount integer not null check (amount between 50 and 5000),
  reason text not null check (char_length(reason) between 1 and 120),
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index requests_family_idx on public.requests(family_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.families enable row level security;
alter table public.ledger enable row level security;
alter table public.requests enable row level security;

-- ---------------- helpers (internal) ----------------

create or replace function public._uid() returns uuid language plpgsql stable set search_path = ''
as $$ begin if auth.uid() is null then raise exception 'not_signed_in'; end if; return auth.uid(); end $$;

create or replace function public._my_family() returns public.families
language plpgsql stable security definer set search_path = ''
as $$
declare f public.families;
begin
  select * into f from public.families where student_id = public._uid();
  if f.id is null then raise exception 'no_family'; end if;
  return f;
end $$;

create or replace function public._parent_family(p_family uuid) returns public.families
language plpgsql stable security definer set search_path = ''
as $$
declare f public.families;
begin
  select * into f from public.families where id = p_family and parent_id = public._uid();
  if f.id is null then raise exception 'not_allowed'; end if;
  return f;
end $$;

create or replace function public._balance(p_family uuid) returns integer
language sql stable security definer set search_path = ''
as $$ select coalesce(sum(amount), 0)::integer from public.ledger where family_id = p_family $$;

-- Consecutive healthy meals (ordered or mess), newest first.
create or replace function public._streak(p_family uuid) returns integer
language sql stable security definer set search_path = ''
as $$
  with m as (
    select healthy, row_number() over (order by created_at desc) as rn
    from public.ledger where family_id = p_family and kind in ('meal', 'mess')
  )
  select coalesce((select min(rn) - 1 from m where not coalesce(healthy, false)), (select count(*) from m))::integer
$$;

create or replace function public._week_stats(p_family uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'meals', count(*),
    'healthy', count(*) filter (where healthy),
    'mess', count(*) filter (where kind = 'mess'),
    'ordered', count(*) filter (where kind = 'meal'),
    'spent', coalesce(-sum(amount) filter (where kind = 'meal'), 0)
  )
  from public.ledger where family_id = p_family and kind in ('meal', 'mess') and created_at > now() - interval '7 days'
$$;

create or replace function public._month_stats(p_family uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'funded', coalesce(sum(amount) filter (where amount > 0), 0),
    'spent', coalesce(-sum(amount) filter (where kind = 'meal'), 0),
    'mess', count(*) filter (where kind = 'mess'),
    'ordered', count(*) filter (where kind = 'meal')
  )
  from public.ledger
  where family_id = p_family
    and created_at >= date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'
$$;

create or replace function public._profile_json(p uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$ select to_jsonb(x) - 'created_at' from public.profiles x where x.id = p $$;

create or replace function public._student_view(f public.families) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', f.id, 'monthly_need', f.monthly_need, 'monthly_allowance', f.monthly_allowance, 'healthy_bonus', f.healthy_bonus,
    'parent', case when f.parent_id is null then null else
      (select jsonb_build_object('full_name', p.full_name, 'avatar', p.avatar) from public.profiles p where p.id = f.parent_id) end,
    'invite_active', f.invite_code_hash is not null and f.invite_expires_at > now(),
    'sharing', jsonb_build_object('meals', f.share_meals, 'healthy', f.share_healthy, 'balance', f.share_balance),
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

-- What a parent may see: never ledger.details, never meal names; each number only if shared.
create or replace function public._parent_view(f public.families) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', f.id, 'monthly_need', f.monthly_need, 'monthly_allowance', f.monthly_allowance, 'healthy_bonus', f.healthy_bonus,
    'student', (select jsonb_build_object('full_name', p.full_name, 'avatar', p.avatar, 'college', p.college, 'city', p.city)
                from public.profiles p where p.id = f.student_id),
    'sharing', jsonb_build_object('meals', f.share_meals, 'healthy', f.share_healthy, 'balance', f.share_balance),
    'week_meals', case when f.share_meals then (public._week_stats(f.id)->>'meals')::int end,
    'week_mess', case when f.share_meals then (public._week_stats(f.id)->>'mess')::int end,
    'week_healthy_pct', case when f.share_healthy and (public._week_stats(f.id)->>'meals')::int > 0
      then round(100.0 * (public._week_stats(f.id)->>'healthy')::int / (public._week_stats(f.id)->>'meals')::int)::int end,
    'streak', case when f.share_healthy then public._streak(f.id) end,
    'balance', case when f.share_balance then public._balance(f.id) end,
    'month_funded', (public._month_stats(f.id)->>'funded')::int,
    'funding', coalesce((select jsonb_agg(jsonb_build_object('kind', l.kind, 'amount', l.amount, 'note', l.note, 'created_at', l.created_at)
                  order by l.created_at desc)
                from (select * from public.ledger where family_id = f.id and kind not in ('meal', 'mess') order by created_at desc limit 30) l), '[]'::jsonb),
    'requests', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'amount', r.amount, 'reason', r.reason, 'status', r.status,
                  'created_at', r.created_at) order by r.created_at desc)
                from (select * from public.requests where family_id = f.id order by created_at desc limit 20) r), '[]'::jsonb)
  )
$$;

-- ---------------- account ----------------

create or replace function public.me() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare uid uuid := public._uid(); p public.profiles; f public.families;
begin
  select * into p from public.profiles where id = uid;
  if p.id is null then return jsonb_build_object('profile', null); end if;
  if p.role = 'student' then
    select * into f from public.families where student_id = uid;
    return jsonb_build_object('profile', public._profile_json(uid), 'family', case when f.id is null then null else public._student_view(f) end);
  end if;
  return jsonb_build_object('profile', public._profile_json(uid),
    'families', coalesce((select jsonb_agg(public._parent_view(x) order by x.created_at) from public.families x where x.parent_id = uid), '[]'::jsonb));
end $$;

create or replace function public.save_profile(p_role text, p_full_name text, p_college text, p_city text, p_veg boolean, p_dislikes text, p_avatar text)
returns void language plpgsql security definer set search_path = ''
as $$
declare uid uuid := public._uid(); cur text;
begin
  select role into cur from public.profiles where id = uid;
  if cur is not null and cur <> p_role then raise exception 'role_locked'; end if;
  insert into public.profiles (id, role, full_name, college, city, veg, dislikes, avatar)
  values (uid, p_role, trim(p_full_name), nullif(trim(coalesce(p_college, '')), ''), coalesce(nullif(trim(p_city), ''), 'Dehradun'),
          coalesce(p_veg, false), coalesce(trim(p_dislikes), ''), coalesce(nullif(p_avatar, ''), '🙂'))
  on conflict (id) do update set full_name = excluded.full_name, college = excluded.college, city = excluded.city,
    veg = excluded.veg, dislikes = excluded.dislikes, avatar = excluded.avatar;
end $$;

create or replace function public.start_family(p_monthly_need integer) returns void
language plpgsql security definer set search_path = ''
as $$
declare uid uuid := public._uid();
begin
  if not exists (select 1 from public.profiles where id = uid and role = 'student') then raise exception 'students_only'; end if;
  insert into public.families (student_id, monthly_need) values (uid, p_monthly_need)
  on conflict (student_id) do update set monthly_need = excluded.monthly_need;
end $$;

-- ---------------- student ----------------

create or replace function public.new_invite() returns text
language plpgsql security definer set search_path = ''
as $$
declare f public.families := public._my_family(); v text := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
begin
  if f.parent_id is not null then raise exception 'parent_already_joined'; end if;
  update public.families set invite_code_hash = public._hash_token(v), invite_expires_at = now() + interval '7 days' where id = f.id;
  return v;
end $$;

create or replace function public.update_sharing(p_meals boolean, p_healthy boolean, p_balance boolean) returns void
language plpgsql security definer set search_path = ''
as $$
declare f public.families := public._my_family();
begin
  update public.families set share_meals = p_meals, share_healthy = p_healthy, share_balance = p_balance where id = f.id;
end $$;

create or replace function public.request_topup(p_amount integer, p_reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare f public.families := public._my_family();
begin
  if f.parent_id is null then raise exception 'no_parent'; end if;
  if (select count(*) from public.requests where family_id = f.id and status = 'pending') >= 3 then raise exception 'too_many_requests'; end if;
  insert into public.requests (family_id, amount, reason) values (f.id, p_amount, trim(p_reason));
end $$;

-- Meals and mess logs, written only by the WellFed server (signed payload).
create or replace function public.record_signed(p_payload text, p_sig text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  secret text := (select s.secret from private.app_secret s where s.id = 1);
  j jsonb; f public.families; v_bal integer; v_amount integer; v_kind text; v_bonus integer := 0; since_bonus integer;
begin
  if secret is null or p_sig is null or encode(extensions.hmac(p_payload, secret, 'sha256'), 'hex') <> p_sig then raise exception 'bad_signature'; end if;
  j := p_payload::jsonb;
  if (j->>'uid')::uuid is distinct from public._uid() then raise exception 'bad_signature'; end if;
  if abs(extract(epoch from now()) - (j->>'ts')::numeric) > 120 then raise exception 'expired'; end if;
  f := public._my_family();
  v_kind := j->>'kind';
  v_amount := (j->>'amount')::int;
  if v_kind not in ('meal', 'mess') then raise exception 'bad_kind'; end if;
  perform 1 from public.families where id = f.id for update;   -- serialise spends per family
  v_bal := public._balance(f.id);
  if v_kind = 'meal' then
    if v_amount < 1 or v_amount > 3000 then raise exception 'bad_amount'; end if;
    if v_bal < v_amount then raise exception 'insufficient_balance'; end if;
  else
    v_amount := 0;
  end if;
  insert into public.ledger (family_id, kind, amount, healthy, details, nonce)
  values (f.id, v_kind, -v_amount, (j->>'healthy')::boolean, j->'details', j->>'nonce');

  -- Healthy bonus: every 5 healthy meals in a row since the last bonus.
  if f.healthy_bonus > 0 and (j->>'healthy')::boolean then
    select count(*) into since_bonus from public.ledger
     where family_id = f.id and kind in ('meal', 'mess')
       and created_at > coalesce((select max(created_at) from public.ledger where family_id = f.id and kind = 'bonus'), '-infinity');
    if public._streak(f.id) >= 5 and since_bonus >= 5 then
      insert into public.ledger (family_id, kind, amount, note) values (f.id, 'bonus', f.healthy_bonus, '5 healthy meals in a row 🎉');
      v_bonus := f.healthy_bonus;
    end if;
  end if;
  return jsonb_build_object('balance', v_bal - v_amount + v_bonus, 'bonus', v_bonus, 'streak', public._streak(f.id));
end $$;

-- ---------------- parent ----------------

create or replace function public.invite_preview(p_code text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('student', split_part(p.full_name, ' ', 1), 'avatar', p.avatar, 'college', p.college,
                            'monthly_need', f.monthly_need, 'taken', f.parent_id is not null)
  from public.families f join public.profiles p on p.id = f.student_id
  where f.invite_code_hash = public._hash_token(upper(trim(p_code))) and f.invite_expires_at > now()
$$;

create or replace function public.claim_invite(p_code text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare uid uuid := public._uid(); f public.families;
begin
  if not exists (select 1 from public.profiles where id = uid and role = 'parent') then raise exception 'parents_only'; end if;
  select * into f from public.families
   where invite_code_hash = public._hash_token(upper(trim(p_code))) and invite_expires_at > now() for update;
  if f.id is null then raise exception 'bad_invite'; end if;
  if f.parent_id is not null then raise exception 'parent_already_joined'; end if;
  update public.families set parent_id = uid, invite_code_hash = null, invite_expires_at = null where id = f.id;
  return f.id;
end $$;

create or replace function public.fund(p_family uuid, p_kind text, p_amount integer, p_note text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare f public.families := public._parent_family(p_family);
  v_ref text := 'DEMO-UPI-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
begin
  if p_kind not in ('allowance', 'topup', 'treat') then raise exception 'bad_kind'; end if;
  if p_amount < 50 or p_amount > 30000 then raise exception 'bad_amount'; end if;
  if p_kind = 'allowance' then update public.families set monthly_allowance = p_amount where id = f.id; end if;
  -- Simulated payment. Production: credit only after the UPI gateway's webhook confirms.
  insert into public.ledger (family_id, kind, amount, note, payment_ref)
  values (f.id, p_kind, p_amount, nullif(trim(coalesce(p_note, '')), ''), v_ref);
  return jsonb_build_object('payment_ref', v_ref);
end $$;

create or replace function public.set_bonus(p_family uuid, p_amount integer) returns void
language plpgsql security definer set search_path = ''
as $$
declare f public.families := public._parent_family(p_family);
begin
  update public.families set healthy_bonus = p_amount where id = f.id;
end $$;

create or replace function public.decide_request(p_request uuid, p_approve boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare r public.requests; f public.families; ref jsonb := null;
begin
  select * into r from public.requests where id = p_request for update;
  if r.id is null then raise exception 'not_found'; end if;
  f := public._parent_family(r.family_id);
  if r.status <> 'pending' then raise exception 'already_decided'; end if;
  update public.requests set status = case when p_approve then 'approved' else 'declined' end, decided_at = now() where id = r.id;
  if p_approve then ref := public.fund(f.id, 'topup', r.amount, 'For: ' || r.reason); end if;
  return jsonb_build_object('status', case when p_approve then 'approved' else 'declined' end, 'payment', ref);
end $$;

-- ---------------- grants ----------------
do $$
declare fn text;
begin
  foreach fn in array array[
    'public._uid()', 'public._my_family()', 'public._parent_family(uuid)', 'public._balance(uuid)', 'public._streak(uuid)',
    'public._week_stats(uuid)', 'public._month_stats(uuid)', 'public._profile_json(uuid)',
    'public._student_view(public.families)', 'public._parent_view(public.families)'
  ] loop
    execute format('revoke all on function %s from public, anon, authenticated', fn);
  end loop;
  foreach fn in array array[
    'public.me()', 'public.save_profile(text, text, text, text, boolean, text, text)', 'public.start_family(integer)',
    'public.new_invite()', 'public.update_sharing(boolean, boolean, boolean)', 'public.request_topup(integer, text)',
    'public.record_signed(text, text)', 'public.claim_invite(text)', 'public.fund(uuid, text, integer, text)',
    'public.set_bonus(uuid, integer)', 'public.decide_request(uuid, boolean)'
  ] loop
    execute format('revoke all on function %s from public, anon', fn);
    execute format('grant execute on function %s to authenticated', fn);
  end loop;
  execute 'revoke all on function public.invite_preview(text) from public';
  execute 'grant execute on function public.invite_preview(text) to anon, authenticated';
end $$;

-- 0003b: meals with unknown healthiness (quick mess log) neither extend nor break a streak.
create or replace function public._streak(p_family uuid) returns integer
language sql stable security definer set search_path = ''
as $$
  with m as (
    select healthy, row_number() over (order by created_at desc) as rn
    from public.ledger where family_id = p_family and kind in ('meal', 'mess') and healthy is not null
  )
  select coalesce((select min(rn) - 1 from m where not healthy), (select count(*) from m))::integer
$$;
revoke all on function public._streak(uuid) from public, anon, authenticated;
