-- Hostel pools: hostel-mates ordering from the same place in the same 15 minutes share one rider
-- trip to their gate. The first order pays the normal delivery; everyone who joins pays a smaller
-- delivery share and no small-order fee, because their items ride in one combined drop.
-- Nobody sees who else is in a pool: only how many orders and when it leaves.

create table if not exists public.pools (
  id uuid primary key default gen_random_uuid(),
  college text not null default '',
  hostel text not null,
  gate text,
  vendor text not null check (char_length(vendor) <= 120),
  server text not null check (server in ('food', 'instamart')),
  closes_at timestamptz not null,
  created_by uuid references public.profiles(id) on delete set null,
  demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists pools_open_idx on public.pools (lower(hostel), lower(vendor), closes_at);

create table if not exists public.pool_members (
  id bigint generated always as identity primary key,
  pool_id uuid not null references public.pools(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade, -- null: a simulated member of a demo pool
  joined_at timestamptz not null default now(),
  unique (pool_id, user_id)
);

-- Only the functions below touch these tables.
alter table public.pools enable row level security;
alter table public.pool_members enable row level security;
revoke all on public.pools, public.pool_members from anon, authenticated;

create or replace function private.is_demo(p_uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users where id = p_uid and email like '%@wellfed.test');
$$;

-- The caller's hostel, as a student. Raises no_hostel when it isn't set.
create or replace function private.my_spot(out college text, out hostel text, out gate text)
language plpgsql stable security definer set search_path = '' as $$
begin
  select lower(trim(coalesce(p.college, ''))), p.hostel, p.gate into college, hostel, gate
    from public.profiles p where p.id = public._uid() and p.role = 'student';
  if not found then raise exception 'not_student'; end if;
  if hostel is null then raise exception 'no_hostel'; end if;
end $$;

create or replace function private.pool_json(p public.pools, p_uid uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id, 'vendor', p.vendor, 'gate', p.gate, 'hostel', p.hostel, 'closes_at', p.closes_at, 'demo', p.demo,
    'orders', (select count(*) from public.pool_members m where m.pool_id = p.id),
    'joined', exists (select 1 from public.pool_members m where m.pool_id = p.id and m.user_id = p_uid));
$$;

-- The open pool from this vendor to the caller's hostel, or null. The demo student always finds one
-- (marked demo), so the flow can be shown without a second real student.
create or replace function public.pool_find(p_vendor text, p_server text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public._uid();
  s record;
  p public.pools;
begin
  if p_server not in ('food', 'instamart') then raise exception 'bad_server'; end if;
  begin
    select * into s from private.my_spot();
  exception when others then
    return null; -- no hostel set: nothing to pool with
  end;
  select * into p from public.pools x
   where x.college = s.college and lower(x.hostel) = lower(s.hostel) and lower(x.vendor) = lower(trim(p_vendor))
     and x.closes_at > now() + interval '2 minutes'
   order by x.closes_at limit 1;
  if not found and private.is_demo(uid) then
    delete from public.pools where demo and closes_at < now();
    insert into public.pools (college, hostel, gate, vendor, server, closes_at, demo)
    values (s.college, s.hostel, s.gate, trim(p_vendor), p_server, now() + interval '12 minutes', true)
    returning * into p;
    insert into public.pool_members (pool_id, user_id) values (p.id, null), (p.id, null);
  end if;
  if p.id is null then return null; end if;
  return private.pool_json(p, uid);
end $$;

-- Join before paying. The order API charges the pooled price only after this succeeds,
-- and calls pool_leave if the charge then fails.
create or replace function public.pool_join(p_pool uuid, p_vendor text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public._uid();
  s record;
  p public.pools;
begin
  select * into s from private.my_spot();
  select * into p from public.pools where id = p_pool;
  if not found or p.closes_at <= now() then raise exception 'pool_closed'; end if;
  if p.college <> s.college or lower(p.hostel) <> lower(s.hostel) or lower(p.vendor) <> lower(trim(p_vendor)) then
    raise exception 'pool_not_yours';
  end if;
  begin
    insert into public.pool_members (pool_id, user_id) values (p.id, uid);
  exception when unique_violation then
    raise exception 'pool_already_in';
  end;
  return private.pool_json(p, uid);
end $$;

create or replace function public.pool_leave(p_pool uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.pool_members where pool_id = p_pool and user_id = public._uid();
$$;

-- Start a pool with the caller's order in it. Hostel-mates can join for the next 15 minutes.
create or replace function public.pool_open(p_vendor text, p_server text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public._uid();
  s record;
  p public.pools;
begin
  if p_server not in ('food', 'instamart') then raise exception 'bad_server'; end if;
  select * into s from private.my_spot();
  insert into public.pools (college, hostel, gate, vendor, server, closes_at, created_by, demo)
  values (s.college, s.hostel, s.gate, trim(p_vendor), p_server, now() + interval '15 minutes', uid, private.is_demo(uid))
  returning * into p;
  insert into public.pool_members (pool_id, user_id) values (p.id, uid);
  return private.pool_json(p, uid);
end $$;

revoke all on function private.is_demo(uuid), private.my_spot(), private.pool_json(public.pools, uuid) from public, anon, authenticated;
revoke all on function public.pool_find(text, text), public.pool_join(uuid, text), public.pool_leave(uuid), public.pool_open(text, text) from public, anon;
grant execute on function public.pool_find(text, text), public.pool_join(uuid, text), public.pool_leave(uuid), public.pool_open(text, text) to authenticated;
