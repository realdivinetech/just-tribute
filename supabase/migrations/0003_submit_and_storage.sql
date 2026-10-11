-- ---------------------------------------------------------------------------
-- Migration 0003: Public submission RPC + storage buckets
-- Anonymous visitors submit ONLY through this SECURITY DEFINER function.
-- They have no direct read/write access to the tributes table.
-- ---------------------------------------------------------------------------

create or replace function public.submit_tribute(
  p_full_name text,
  p_relationship text,
  p_organisation text,
  p_tribute_title text,
  p_tribute_text text,
  p_photo_path text,
  p_consent boolean,
  p_website text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_reference text;
  v_result jsonb;
  v_name text;
  v_title text;
  v_body text;
  v_relationship text;
  v_organisation text;
  v_photo text;
  v_duplicate_count integer;
  v_attempt integer := 0;
begin
  -- Honeypot: real people never fill this hidden field.
  if coalesce(trim(coalesce(p_website, '')), '') <> '' then
    return jsonb_build_object(
      'status', 'ok',
      'reference_no', 'TRB-PENDING',
      'message', 'Tribute received. Thank you.'
    );
  end if;

  if coalesce(p_consent, false) <> true then
    raise exception 'CONSENT_REQUIRED' using errcode = 'P0001';
  end if;

  -- Normalise + validate -----------------------------------------------------
  v_name := trim(coalesce(p_full_name, ''));
  if char_length(v_name) < 2 or char_length(v_name) > 120 then
    raise exception 'INVALID_NAME' using errcode = 'P0001';
  end if;

  v_title := trim(coalesce(p_tribute_title, ''));
  if char_length(v_title) < 3 or char_length(v_title) > 200 then
    raise exception 'INVALID_TITLE' using errcode = 'P0001';
  end if;

  v_body := trim(coalesce(p_tribute_text, ''));
  if char_length(v_body) < 40 or char_length(v_body) > 12000 then
    raise exception 'INVALID_TEXT' using errcode = 'P0001';
  end if;

  v_relationship := nullif(trim(coalesce(p_relationship, '')), '');
  if v_relationship is not null and char_length(v_relationship) > 200 then
    raise exception 'INVALID_RELATIONSHIP' using errcode = 'P0001';
  end if;

  v_organisation := nullif(trim(coalesce(p_organisation, '')), '');
  if v_organisation is not null and char_length(v_organisation) > 200 then
    raise exception 'INVALID_ORGANISATION' using errcode = 'P0001';
  end if;

  v_photo := nullif(trim(coalesce(p_photo_path, '')), '');
  if v_photo is not null then
    if char_length(v_photo) > 300
      or v_photo not like 'pending/%'
      or lower(substring(v_photo from '\.[^.]+$')) not in ('.jpg', '.jpeg', '.png', '.webp') then
      raise exception 'INVALID_PHOTO' using errcode = 'P0001';
    end if;
  end if;

  -- Basic anti-spam: identical tribute from same name in the last 10 minutes.
  select count(*)
    into v_duplicate_count
    from public.tributes
   where lower(full_name) = lower(v_name)
     and md5(tribute_text) = md5(v_body)
     and submitted_at > now() - interval '10 minutes';

  if v_duplicate_count > 0 then
    raise exception 'DUPLICATE_SUBMISSION' using errcode = 'P0001';
  end if;

  -- Unique reference number --------------------------------------------------
  loop
    v_attempt := v_attempt + 1;
    v_reference := 'TRB-'
      || to_char(now(), 'YYMMDD')
      || '-'
      || upper(substr(md5(gen_random_uuid()::text || v_attempt::text), 1, 5));

    exit when not exists (
      select 1 from public.tributes where reference_no = v_reference
    );

    if v_attempt > 10 then
      raise exception 'REFERENCE_GENERATION_FAILED' using errcode = 'P0001';
    end if;
  end loop;

  insert into public.tributes (
    reference_no,
    full_name,
    relationship,
    organisation,
    tribute_title,
    tribute_text,
    original_text,
    photo_path,
    consent,
    status
  ) values (
    v_reference,
    v_name,
    v_relationship,
    v_organisation,
    v_title,
    v_body,
    v_body,
    v_photo,
    true,
    'pending'
  );

  select jsonb_build_object(
    'status', 'ok',
    'reference_no', v_reference,
    'submitted_at', submitted_at
  )
    into v_result
    from public.tributes
   where reference_no = v_reference;

  return v_result;
end;
$$;

revoke all on function public.submit_tribute(text, text, text, text, text, text, boolean, text)
  from public, anon, authenticated;
grant execute on function public.submit_tribute(text, text, text, text, text, text, boolean, text)
  to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Storage buckets
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'tribute-photos',
  'tribute-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'memorial-assets',
  'memorial-assets',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- Private bucket: anonymous upload only, no anonymous read.
drop policy if exists "Anon can upload tribute photos" on storage.objects;
create policy "Anon can upload tribute photos"
  on storage.objects for insert
  to anon
  with check (
    bucket_id = 'tribute-photos'
    and (storage.foldername(name))[1] = 'pending'
    and storage.extension(name) in ('jpg', 'jpeg', 'png', 'webp')
  );

drop policy if exists "Admins can read tribute photos" on storage.objects;
create policy "Admins can read tribute photos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'tribute-photos'
    and public.is_admin()
  );

drop policy if exists "Admins can insert tribute photos" on storage.objects;
create policy "Admins can insert tribute photos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'tribute-photos'
    and public.is_admin()
  );

drop policy if exists "Admins can update tribute photos" on storage.objects;
create policy "Admins can update tribute photos"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'tribute-photos' and public.is_admin())
  with check (bucket_id = 'tribute-photos' and public.is_admin());

drop policy if exists "Admins can delete tribute photos" on storage.objects;
create policy "Admins can delete tribute photos"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'tribute-photos' and public.is_admin());

-- Public memorial assets (family-approved portrait only).
drop policy if exists "Anyone can read memorial assets" on storage.objects;
create policy "Anyone can read memorial assets"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'memorial-assets');

drop policy if exists "Admins can write memorial assets" on storage.objects;
create policy "Admins can write memorial assets"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'memorial-assets' and public.is_admin());

drop policy if exists "Admins can delete memorial assets" on storage.objects;
create policy "Admins can delete memorial assets"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'memorial-assets' and public.is_admin());
