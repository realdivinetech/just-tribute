-- ---------------------------------------------------------------------------
-- Grant administrator access to one person.
--
-- Run this in the Supabase SQL Editor. Replace the email address first.
--
-- This script is safe to run twice for the same person: the second run simply
-- reports the existing row instead of creating a duplicate.
-- ---------------------------------------------------------------------------

do $$
declare
  v_email text := 'CHANGE_ME@example.com';
  v_user_id uuid;
  v_existing uuid;
begin
  -- Replace the line above with the administrator's email, keeping the quotes:
  --   v_email := 'ada.obi@example.com';

  select id into v_user_id from auth.users where lower(email) = lower(v_email);

  if v_user_id is null then
    raise notice 'No auth user found for % — create the user in Authentication -> Users first, then re-run this script.', v_email;
    return;
  end if;

  select user_id into v_existing from public.admin_users where user_id = v_user_id;

  if v_existing is not null then
    raise notice '% is already an administrator. Nothing to do.', v_email;
    return;
  end if;

  insert into public.admin_users (user_id, display_name)
  values (v_user_id, split_part(v_email, '@', 1));

  raise notice 'Granted administrator access to %.', v_email;
end
$$;

-- Review who currently has access:
-- select u.email, a.display_name, a.created_at
-- from public.admin_users a
-- join auth.users u on u.id = a.user_id
-- order by a.created_at;
