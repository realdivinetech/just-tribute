-- ---------------------------------------------------------------------------
-- Migration 0001: Core schema
-- Private family memorial & tribute collection for Mama Lydia Aderonke Abike Ojo (Née Ariyibi).
--
-- This migration only creates structure and seed rows. It does NOT grant
-- access to anonymous visitors; that is handled in 0002_rls.sql.
-- ---------------------------------------------------------------------------

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_type where typname = 'tribute_status') then
    create type public.tribute_status as enum (
      'pending',
      'approved',
      'rejected',
      'archived'
    );
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- Tributes
-- ---------------------------------------------------------------------------

create table if not exists public.tributes (
  id uuid primary key default gen_random_uuid(),

  reference_no text not null unique,

  full_name text not null,
  relationship text,
  organisation text,
  tribute_title text not null,
  tribute_text text not null,
  original_text text not null,
  internal_notes text,

  photo_path text,
  consent boolean not null default false,

  status public.tribute_status not null default 'pending',
  included_in_programme boolean not null default false,
  programme_order integer,

  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid
);

create index if not exists tributes_status_idx on public.tributes (status);
create index if not exists tributes_programme_order_idx
  on public.tributes (programme_order)
  where programme_order is not null;
create index if not exists tributes_submitted_at_idx on public.tributes (submitted_at desc);
create index if not exists tributes_full_name_idx on public.tributes (full_name);

-- Preserve the originally submitted text whenever the tribute body is edited.
create or replace function public.tributes_preserve_original()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' and new.tribute_text is distinct from old.tribute_text then
    new.original_text := old.original_text;
  end if;
  return new;
end;
$$;

drop trigger if exists tributes_preserve_original_trg on public.tributes;
create trigger tributes_preserve_original_trg
  before update on public.tributes
  for each row
  execute function public.tributes_preserve_original();

-- Stamp review metadata when a tribute leaves 'pending'.
create or replace function public.tributes_stamp_review()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    new.reviewed_at := now();
    new.reviewed_by := auth.uid();
  end if;
  return new;
end;
$$;

drop trigger if exists tributes_stamp_review_trg on public.tributes;
create trigger tributes_stamp_review_trg
  before update on public.tributes
  for each row
  execute function public.tributes_stamp_review();

-- ---------------------------------------------------------------------------
-- Programme configuration (single row, id = 1)
-- ---------------------------------------------------------------------------

create table if not exists public.programme_config (
  id integer primary key default 1 check (id = 1),

  cover_heading text not null default 'TRIBUTES IN LOVING MEMORY OF',
  cover_subject text not null default 'MAMA LYDIA ADERONKE ABIKE OJO (NÉE ARIYIBI)',
  cover_subtitle text not null default '17 – 18 December 2026',
  portrait_path text,

  family_announcement text,
  updated_at timestamptz not null default now()
);

create or replace function public.programme_config_touch()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists programme_config_touch_trg on public.programme_config;
create trigger programme_config_touch_trg
  before update on public.programme_config
  for each row
  execute function public.programme_config_touch();

insert into public.programme_config (id)
values (1)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Export log
-- ---------------------------------------------------------------------------

create table if not exists public.export_logs (
  id uuid primary key default gen_random_uuid(),
  exported_at timestamptz not null default now(),
  exported_by uuid,
  format text not null,
  tribute_count integer not null default 0,
  detail jsonb
);

create index if not exists export_logs_exported_at_idx
  on public.export_logs (exported_at desc);

-- ---------------------------------------------------------------------------
-- Administrators
-- Only explicitly provisioned users are treated as family administrators.
-- ---------------------------------------------------------------------------

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);
