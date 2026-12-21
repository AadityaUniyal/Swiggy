-- Squad Pool schema.
-- Tables are locked down with RLS and no policies: nothing is readable or
-- writable directly with the publishable key. All access goes through the
-- SECURITY DEFINER functions below, which enforce the business rules.

create table public.pools (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  organizer_token_hash text not null,
  organizer_name text not null check (char_length(organizer_name) between 1 and 40),
  occasion text not null check (occasion in ('birthday', 'farewell', 'fest', 'treat', 'other')),
  honoree text not null check (char_length(honoree) between 1 and 40),
  event_at timestamptz not null,
  per_person integer not null check (per_person between 50 and 5000),
  expected_members integer not null check (expected_members between 2 and 40),
  city text not null default 'Dehradun' check (char_length(city) <= 40),
  brief text not null default '' check (char_length(brief) <= 500),
  status text not null default 'collecting' check (status in ('collecting', 'planned', 'ordered')),
  plan jsonb,
  trace jsonb,
  created_at timestamptz not null default now()
);

create table public.contributions (
  id uuid primary key default gen_random_uuid(),
  pool_id uuid not null references public.pools(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  amount integer not null check (amount between 10 and 5000),
  payment_ref text not null,
  created_at timestamptz not null default now()
);
create index contributions_pool_id_idx on public.contributions(pool_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  pool_id uuid not null references public.pools(id) on delete cascade,
  server text not null check (server in ('food', 'instamart', 'dineout', 'scenes')),
  title text not null,
  amount integer not null check (amount >= 0),
  scheduled_for timestamptz,
  external_ref text not null,
  status text not null default 'confirmed',
  created_at timestamptz not null default now()
);
create index orders_pool_id_idx on public.orders(pool_id);

alter table public.pools enable row level security;
alter table public.contributions enable row level security;
alter table public.orders enable row level security;

-- ---------- helpers ----------

create or replace function public._hash_token(token text)
returns text language sql immutable set search_path = ''
as $$ select encode(extensions.digest(token, 'sha256'), 'hex') $$;

create or replace function public._pool_for_organizer(p_slug text, p_token text)
returns public.pools language plpgsql security definer set search_path = ''
as $$
declare p public.pools;
begin
  select * into p from public.pools where slug = p_slug;
  if p.id is null then raise exception 'pool_not_found'; end if;
  if p.organizer_token_hash <> public._hash_token(p_token) then raise exception 'not_organizer'; end if;
  return p;
end $$;

-- ---------- public API ----------

create or replace function public.create_pool(
  p_organizer_name text, p_occasion text, p_honoree text, p_event_at timestamptz,
  p_per_person integer, p_expected_members integer, p_city text, p_brief text
) returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_slug text := lower(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  v_token text := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
begin
  if p_event_at < now() - interval '1 hour' then raise exception 'event_in_past'; end if;
  insert into public.pools (slug, organizer_token_hash, organizer_name, occasion, honoree, event_at,
                            per_person, expected_members, city, brief)
  values (v_slug, public._hash_token(v_token), trim(p_organizer_name), p_occasion, trim(p_honoree), p_event_at,
          p_per_person, p_expected_members, coalesce(nullif(trim(p_city), ''), 'Dehradun'), coalesce(p_brief, ''));
  return jsonb_build_object('slug', v_slug, 'organizer_token', v_token);
end $$;

create or replace function public.get_pool(p_slug text)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'slug', p.slug, 'organizer_name', p.organizer_name, 'occasion', p.occasion, 'honoree', p.honoree,
    'event_at', p.event_at, 'per_person', p.per_person, 'expected_members', p.expected_members,
    'city', p.city, 'brief', p.brief, 'status', p.status, 'plan', p.plan, 'trace', p.trace,
    'created_at', p.created_at,
    'collected', coalesce((select sum(amount) from public.contributions c where c.pool_id = p.id), 0),
    'contributions', coalesce((select jsonb_agg(jsonb_build_object('name', c.name, 'amount', c.amount, 'created_at', c.created_at)
                                order by c.created_at) from public.contributions c where c.pool_id = p.id), '[]'::jsonb),
    'orders', coalesce((select jsonb_agg(jsonb_build_object('server', o.server, 'title', o.title, 'amount', o.amount,
                                'scheduled_for', o.scheduled_for, 'external_ref', o.external_ref, 'status', o.status)
                                order by o.scheduled_for nulls last) from public.orders o where o.pool_id = p.id), '[]'::jsonb)
  )
  from public.pools p where p.slug = p_slug
$$;

create or replace function public.add_contribution(p_slug text, p_name text, p_amount integer)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare p public.pools; v_count integer; v_ref text;
begin
  select * into p from public.pools where slug = p_slug;
  if p.id is null then raise exception 'pool_not_found'; end if;
  if p.status = 'ordered' then raise exception 'pool_closed'; end if;
  select count(*) into v_count from public.contributions where pool_id = p.id;
  if v_count >= 40 then raise exception 'pool_full'; end if;
  -- Payment is simulated for the prototype: a real build would verify a UPI
  -- payment through a payment gateway before inserting this row.
  v_ref := 'DEMO-UPI-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  insert into public.contributions (pool_id, name, amount, payment_ref)
  values (p.id, trim(p_name), p_amount, v_ref);
  return jsonb_build_object('payment_ref', v_ref);
end $$;

create or replace function public.save_plan(p_slug text, p_token text, p_plan jsonb, p_trace jsonb)
returns void language plpgsql security definer set search_path = ''
as $$
declare p public.pools;
begin
  p := public._pool_for_organizer(p_slug, p_token);
  if p.status = 'ordered' then raise exception 'pool_closed'; end if;
  update public.pools set plan = p_plan, trace = p_trace, status = 'planned' where id = p.id;
end $$;

create or replace function public.place_orders(p_slug text, p_token text, p_orders jsonb)
returns void language plpgsql security definer set search_path = ''
as $$
declare p public.pools; o jsonb;
begin
  p := public._pool_for_organizer(p_slug, p_token);
  if p.status <> 'planned' then raise exception 'not_planned'; end if;
  for o in select * from jsonb_array_elements(p_orders) loop
    insert into public.orders (pool_id, server, title, amount, scheduled_for, external_ref)
    values (p.id, o->>'server', o->>'title', (o->>'amount')::integer,
            nullif(o->>'scheduled_for', '')::timestamptz, o->>'external_ref');
  end loop;
  update public.pools set status = 'ordered' where id = p.id;
end $$;

-- Only the API functions are callable from outside; helpers are not.
revoke all on function public._hash_token(text) from public, anon, authenticated;
revoke all on function public._pool_for_organizer(text, text) from public, anon, authenticated;
revoke all on function public.create_pool(text, text, text, timestamptz, integer, integer, text, text) from public;
revoke all on function public.get_pool(text) from public;
revoke all on function public.add_contribution(text, text, integer) from public;
revoke all on function public.save_plan(text, text, jsonb, jsonb) from public;
revoke all on function public.place_orders(text, text, jsonb) from public;
grant execute on function public.create_pool(text, text, text, timestamptz, integer, integer, text, text) to anon, authenticated;
grant execute on function public.get_pool(text) to anon, authenticated;
grant execute on function public.add_contribution(text, text, integer) to anon, authenticated;
grant execute on function public.save_plan(text, text, jsonb, jsonb) to anon, authenticated;
grant execute on function public.place_orders(text, text, jsonb) to anon, authenticated;
