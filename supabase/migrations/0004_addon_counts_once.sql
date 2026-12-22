-- A mess meal fixed with a small Swiggy add-on is ONE meal. The add-on row is
-- charged (it is real spend) but is not counted as an extra meal or order.
create or replace function public._week_stats(p_family uuid) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'meals', count(*) filter (where not coalesce((details->>'addon_to_mess')::boolean, false)),
    'healthy', count(*) filter (where healthy),
    'mess', count(*) filter (where kind = 'mess'),
    'ordered', count(*) filter (where kind = 'meal' and not coalesce((details->>'addon_to_mess')::boolean, false)),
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
    'ordered', count(*) filter (where kind = 'meal' and not coalesce((details->>'addon_to_mess')::boolean, false))
  )
  from public.ledger
  where family_id = p_family
    and created_at >= date_trunc('month', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'
$$;

revoke all on function public._week_stats(uuid) from public, anon, authenticated;
revoke all on function public._month_stats(uuid) from public, anon, authenticated;
