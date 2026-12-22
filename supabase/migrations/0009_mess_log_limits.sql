-- A mess meal costs nothing from the allowance, but a healthy one counts towards the parent-funded
-- streak bonus. Without a limit, five taps in a minute would pay out the bonus. A mess serves at most
-- breakfast, lunch and dinner, so: at most 3 mess meals a day (India time), at least 2 hours apart.

create or replace function public._check_mess(p_family uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if (select max(created_at) from public.ledger where family_id = p_family and kind = 'mess') > now() - interval '2 hours' then
    raise exception 'mess_too_soon';
  end if;
  if (select count(*) from public.ledger where family_id = p_family and kind = 'mess'
        and (created_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date) >= 3 then
    raise exception 'mess_daily_limit';
  end if;
end $$;
revoke all on function public._check_mess(uuid) from public, anon, authenticated;

-- Lets the app check before charging a mess add-on, so a refused log never leaves an add-on paid for.
create or replace function public.can_log_mess() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public._check_mess((public._my_family()).id);
end $$;
revoke all on function public.can_log_mess() from public, anon;
grant execute on function public.can_log_mess() to authenticated;

create or replace function public.record_signed(p_payload text, p_sig text) returns jsonb
language plpgsql security definer set search_path = '' as $$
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
  perform 1 from public.families where id = f.id for update;
  v_bal := public._balance(f.id);
  if v_kind = 'meal' then
    if v_amount < 1 or v_amount > 3000 then raise exception 'bad_amount'; end if;
    if v_bal < v_amount then raise exception 'insufficient_balance'; end if;
  else
    v_amount := 0;
    perform public._check_mess(f.id);
  end if;
  insert into public.ledger (family_id, kind, amount, healthy, details, nonce)
  values (f.id, v_kind, -v_amount, (j->>'healthy')::boolean, j->'details', j->>'nonce');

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
