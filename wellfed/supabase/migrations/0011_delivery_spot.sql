-- Where food actually reaches a hostel student: riders can't come in, so it's a gate, and after the
-- hostel's gate time nothing gets through at all. Saved once, used to warn about late picks, to tell
-- the rider where to come, and to find hostel-mates ordering from the same place (pools).
alter table public.profiles add column if not exists hostel text check (char_length(hostel) <= 60);
alter table public.profiles add column if not exists gate text check (char_length(gate) <= 40);
alter table public.profiles add column if not exists curfew time;

create or replace function public.save_delivery_spot(p_hostel text, p_gate text, p_curfew time) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles
     set hostel = nullif(trim(coalesce(p_hostel, '')), ''), gate = nullif(trim(coalesce(p_gate, '')), ''), curfew = p_curfew
   where id = public._uid() and role = 'student';
  if not found then raise exception 'not_student'; end if;
end $$;
revoke all on function public.save_delivery_spot(text, text, time) from public, anon;
grant execute on function public.save_delivery_spot(text, text, time) to authenticated;

-- The demo student lives in a real-sounding but generic hostel.
update public.profiles set hostel = 'Boys Hostel B', gate = 'Gate 2', curfew = '22:30'
 where id = '347d7882-470f-4eef-89b6-1f5b6b84c3fa';
