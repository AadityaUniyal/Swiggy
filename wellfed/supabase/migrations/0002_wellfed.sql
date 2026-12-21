-- WellFed schema: a parent-funded food allowance for a hostel student.
--
-- Security model (same as before): RLS on, no table policies, all access via
-- SECURITY DEFINER functions. The student and the parent each hold a secret
-- token (httpOnly cookie); only SHA-256 hashes are stored.
--
-- Privacy model: what a meal was (dish, restaurant) lives in ledger.details and
-- is ONLY ever returned by student_view(). parent_view() returns aggregates,
-- and only the ones the student has chosen to share.

-- Replace the Squad Pool prototype (test data only).
drop function if exists public.place_orders(text, text, jsonb);
drop function if exists public.save_plan(text, text, jsonb, jsonb);
drop function if exists public.add_contribution(text, text, integer);
drop function if exists public.get_pool(text);
drop function if exists public.create_pool(text, text, text, timestamptz, integer, integer, text, text);
drop function if exists public._pool_for_organizer(text, text);
drop table if exists public.orders, public.contributions, public.pools;

create table public.families (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  student_name text not null check (char_length(student_name) between 1 and 40),
  college text not null check (char_length(college) between 1 and 80),
  city text not null default 'Dehradun' check (char_length(city) <= 40),
  monthly_need integer not null check (monthly_need between 500 and 30000),
  student_token_hash text not null,
  invite_code_hash text,               -- one-time parent invite; null once claimed
  parent_name text check (char_length(parent_name) between 1 and 40),
  parent_token_hash text,
  monthly_allowance integer check (monthly_allowance between 500 and 30000),
  share_meals boolean not null default true,
  share_healthy boolean not null default true,
  share_balance boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.ledger (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete cascade,
  kind text not null check (kind in ('allowance', 'topup', 'treat', 'meal')),
  amount integer not null,             -- credits positive, meals negative
  healthy boolean,                     -- meals only
  details jsonb,                       -- meals only: PRIVATE to the student
  note text check (char_length(note) <= 120),
  payment_ref text,
  created_at timestamptz not null default now(),
  check ((kind = 'meal' and amount < 0) or (kind <> 'meal' and amount > 0))
);
create index ledger_family_idx on public.ledger(family_id, created_at);

alter table public.families enable row level security;
alter table public.ledger enable row level security;

-- ---------- helpers (not callable from outside) ----------

create or replace function public._family_as(p_slug text, p_token text, p_role text)
returns public.families language plpgsql stable security definer set search_path = ''
as $$
declare f public.families; h text := public._hash_token(p_token);
begin
  select * into f from public.families where slug = p_slug;
  if f.id is null then raise exception 'family_not_found'; end if;
  if p_role = 'student' and f.student_token_hash = h then return f; end if;
  if p_role = 'parent' and f.parent_token_hash = h then return f; end if;
  raise exception 'not_allowed';
end $$;

create or replace function public._balance(p_family uuid)
returns integer language sql stable security definer set search_path = ''
as $$ select coalesce(sum(amount), 0)::integer from public.ledger where family_id = p_family $$;

create or replace function public._new_secret()
returns text language sql volatile set search_path = ''
as $$ select replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '') $$;

-- ---------- student ----------

create or replace function public.create_family(p_student_name text, p_college text, p_city text, p_monthly_need integer)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_slug text := lower(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  v_student text := public._new_secret();
  v_invite text := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
begin
  insert into public.families (slug, student_name, college, city, monthly_need, student_token_hash, invite_code_hash)
  values (v_slug, trim(p_student_name), trim(p_college), coalesce(nullif(trim(p_city), ''), 'Dehradun'), p_monthly_need,
          public._hash_token(v_student), public._hash_token(v_invite));
  return jsonb_build_object('slug', v_slug, 'student_token', v_student, 'invite_code', v_invite);
end $$;

create or replace function public.student_view(p_slug text, p_token text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare f public.families;
begin
  f := public._family_as(p_slug, p_token, 'student');
  return jsonb_build_object(
    'role', 'student', 'slug', f.slug, 'student_name', f.student_name, 'college', f.college, 'city', f.city,
    'monthly_need', f.monthly_need, 'monthly_allowance', f.monthly_allowance, 'parent_name', f.parent_name,
    'parent_joined', f.parent_token_hash is not null,
    'sharing', jsonb_build_object('meals', f.share_meals, 'healthy', f.share_healthy, 'balance', f.share_balance),
    'balance', public._balance(f.id),
    'ledger', coalesce((select jsonb_agg(jsonb_build_object('kind', l.kind, 'amount', l.amount, 'healthy', l.healthy,
                         'details', l.details, 'note', l.note, 'created_at', l.created_at) order by l.created_at desc)
                        from public.ledger l where l.family_id = f.id), '[]'::jsonb)
  );
end $$;

create or replace function public.update_sharing(p_slug text, p_token text, p_meals boolean, p_healthy boolean, p_balance boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare f public.families;
begin
  f := public._family_as(p_slug, p_token, 'student');
  update public.families set share_meals = p_meals, share_healthy = p_healthy, share_balance = p_balance where id = f.id;
end $$;

create or replace function public.new_invite(p_slug text, p_token text)
returns text language plpgsql security definer set search_path = ''
as $$
declare f public.families; v_invite text := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
begin
  f := public._family_as(p_slug, p_token, 'student');
  if f.parent_token_hash is not null then raise exception 'parent_already_joined'; end if;
  update public.families set invite_code_hash = public._hash_token(v_invite) where id = f.id;
  return v_invite;
end $$;

-- A meal bought with the allowance. The order itself is placed through
-- Swiggy (simulated); this records it and enforces the balance.
create or replace function public.record_meal(p_slug text, p_token text, p_amount integer, p_healthy boolean, p_details jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare f public.families; v_bal integer;
begin
  f := public._family_as(p_slug, p_token, 'student');
  if p_amount < 1 or p_amount > 3000 then raise exception 'bad_amount'; end if;
  perform 1 from public.families where id = f.id for update;   -- serialise spends per family
  v_bal := public._balance(f.id);
  if v_bal < p_amount then raise exception 'insufficient_balance'; end if;
  insert into public.ledger (family_id, kind, amount, healthy, details)
  values (f.id, 'meal', -p_amount, p_healthy, p_details);
  return jsonb_build_object('balance', v_bal - p_amount);
end $$;

-- ---------- parent ----------

create or replace function public.claim_parent(p_slug text, p_invite text, p_parent_name text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare f public.families; v_token text := public._new_secret();
begin
  select * into f from public.families where slug = p_slug for update;
  if f.id is null then raise exception 'family_not_found'; end if;
  if f.invite_code_hash is null or f.invite_code_hash <> public._hash_token(upper(trim(p_invite))) then raise exception 'bad_invite'; end if;
  update public.families
     set parent_name = trim(p_parent_name), parent_token_hash = public._hash_token(v_token), invite_code_hash = null
   where id = f.id;
  return jsonb_build_object('parent_token', v_token);
end $$;

create or replace function public.fund(p_slug text, p_token text, p_kind text, p_amount integer, p_note text)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare f public.families; v_ref text := 'DEMO-UPI-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
begin
  f := public._family_as(p_slug, p_token, 'parent');
  if p_kind not in ('allowance', 'topup', 'treat') then raise exception 'bad_kind'; end if;
  if p_amount < 50 or p_amount > 30000 then raise exception 'bad_amount'; end if;
  if p_kind = 'allowance' then update public.families set monthly_allowance = p_amount where id = f.id; end if;
  -- Payment is simulated: production would confirm a UPI payment via a gateway webhook first.
  insert into public.ledger (family_id, kind, amount, note, payment_ref)
  values (f.id, p_kind, p_amount, nullif(trim(coalesce(p_note, '')), ''), v_ref);
  return jsonb_build_object('payment_ref', v_ref, 'balance', public._balance(f.id));
end $$;

-- The parent's view. Never includes ledger.details, and each aggregate is
-- returned only if the student shares it.
create or replace function public.parent_view(p_slug text, p_token text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare f public.families; v_meals integer; v_healthy integer;
begin
  f := public._family_as(p_slug, p_token, 'parent');
  select count(*), count(*) filter (where healthy) into v_meals, v_healthy
    from public.ledger where family_id = f.id and kind = 'meal' and created_at > now() - interval '7 days';
  return jsonb_build_object(
    'role', 'parent', 'slug', f.slug, 'student_name', f.student_name, 'college', f.college, 'city', f.city,
    'parent_name', f.parent_name, 'monthly_allowance', f.monthly_allowance, 'monthly_need', f.monthly_need,
    'sharing', jsonb_build_object('meals', f.share_meals, 'healthy', f.share_healthy, 'balance', f.share_balance),
    'week_meals', case when f.share_meals then v_meals end,
    'week_healthy_pct', case when f.share_healthy and v_meals > 0 then round(100.0 * v_healthy / v_meals) end,
    'balance', case when f.share_balance then public._balance(f.id) end,
    'funding', coalesce((select jsonb_agg(jsonb_build_object('kind', l.kind, 'amount', l.amount, 'note', l.note,
                          'created_at', l.created_at) order by l.created_at desc)
                         from public.ledger l where l.family_id = f.id and l.kind <> 'meal'), '[]'::jsonb)
  );
end $$;

-- Public: just enough to render the invite page (no money, no meals).
create or replace function public.invite_preview(p_slug text)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('student_name', f.student_name, 'college', f.college, 'monthly_need', f.monthly_need,
                            'parent_joined', f.parent_token_hash is not null)
  from public.families f where f.slug = p_slug
$$;

-- ---------- grants ----------
revoke all on function public._family_as(text, text, text) from public, anon, authenticated;
revoke all on function public._balance(uuid) from public, anon, authenticated;
revoke all on function public._new_secret() from public, anon, authenticated;
do $$
declare fn text;
begin
  foreach fn in array array[
    'public.create_family(text, text, text, integer)',
    'public.student_view(text, text)',
    'public.update_sharing(text, text, boolean, boolean, boolean)',
    'public.new_invite(text, text)',
    'public.record_meal(text, text, integer, boolean, jsonb)',
    'public.claim_parent(text, text, text)',
    'public.fund(text, text, text, integer, text)',
    'public.parent_view(text, text)',
    'public.invite_preview(text)'
  ] loop
    execute format('revoke all on function %s from public', fn);
    execute format('grant execute on function %s to anon, authenticated', fn);
  end loop;
end $$;
