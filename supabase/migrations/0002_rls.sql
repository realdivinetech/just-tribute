-- ---------------------------------------------------------------------------
-- Migration 0002: Row Level Security
-- Anonymous visitors must NOT be able to read, edit or delete tributes.
-- Public submission happens only through the validated RPC in 0003.
-- ---------------------------------------------------------------------------

-- Helper used by policies. SECURITY DEFINER avoids recursion on admin_users.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public, anon, authenticated;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- tributes
-- ---------------------------------------------------------------------------

alter table public.tributes enable row level security;
alter table public.tributes force row level security;

drop policy if exists "Admins can read tributes" on public.tributes;
create policy "Admins can read tributes"
  on public.tributes for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins can insert tributes" on public.tributes;
create policy "Admins can insert tributes"
  on public.tributes for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update tributes" on public.tributes;
create policy "Admins can update tributes"
  on public.tributes for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete tributes" on public.tributes;
create policy "Admins can delete tributes"
  on public.tributes for delete
  to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- programme_config (public announcement + programme cover settings)
-- ---------------------------------------------------------------------------

alter table public.programme_config enable row level security;
alter table public.programme_config force row level security;

drop policy if exists "Anyone can read programme config" on public.programme_config;
create policy "Anyone can read programme config"
  on public.programme_config for select
  to anon, authenticated
  using (id = 1);

drop policy if exists "Admins can update programme config" on public.programme_config;
create policy "Admins can update programme config"
  on public.programme_config for update
  to authenticated
  using (public.is_admin() and id = 1)
  with check (public.is_admin() and id = 1);

drop policy if exists "Admins can insert programme config" on public.programme_config;
create policy "Admins can insert programme config"
  on public.programme_config for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can delete programme config" on public.programme_config;
create policy "Admins can delete programme config"
  on public.programme_config for delete
  to authenticated
  using (public.is_admin() and id = 1);

-- ---------------------------------------------------------------------------
-- export_logs
-- ---------------------------------------------------------------------------

alter table public.export_logs enable row level security;
alter table public.export_logs force row level security;

drop policy if exists "Admins can read export logs" on public.export_logs;
create policy "Admins can read export logs"
  on public.export_logs for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins can write export logs" on public.export_logs;
create policy "Admins can write export logs"
  on public.export_logs for insert
  to authenticated
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- admin_users: no direct API access. Provisioned via SQL / service role.
-- ---------------------------------------------------------------------------

alter table public.admin_users enable row level security;
alter table public.admin_users force row level security;

drop policy if exists "Admins can read admin list" on public.admin_users;
create policy "Admins can read admin list"
  on public.admin_users for select
  to authenticated
  using (public.is_admin());
