-- The shared demo family (emails ending in @wellfed.test) is open to anyone through one-tap demo sign-in.
-- Lock its email and password so a visitor can't take the accounts over or lock others out.
create or replace function private.lock_demo_accounts() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.email like '%@wellfed.test'
     and (new.email is distinct from old.email
          or new.encrypted_password is distinct from old.encrypted_password
          or new.email_change is distinct from old.email_change) then
    raise exception 'Demo accounts are locked';
  end if;
  return new;
end $$;

drop trigger if exists lock_demo_accounts on auth.users;
create trigger lock_demo_accounts before update on auth.users
  for each row execute function private.lock_demo_accounts();
