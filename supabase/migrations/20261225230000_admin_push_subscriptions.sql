-- Admin Web Push subscriptions.
-- Run in Supabase SQL Editor after the existing admin role helper is installed.
-- Safe to run repeatedly; does not create or alter an admins table.
begin;

create table if not exists public.admin_push_subscriptions (
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null,
  subscription jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, endpoint)
);

create index if not exists admin_push_subscriptions_endpoint_idx
  on public.admin_push_subscriptions (endpoint);

alter table public.admin_push_subscriptions enable row level security;

revoke all on public.admin_push_subscriptions from anon, authenticated;
grant select, insert, update, delete on public.admin_push_subscriptions to authenticated;

drop policy if exists admin_push_subscriptions_select_own on public.admin_push_subscriptions;
create policy admin_push_subscriptions_select_own
  on public.admin_push_subscriptions
  for select
  to authenticated
  using (public.is_admin() and user_id = auth.uid());

drop policy if exists admin_push_subscriptions_insert_own on public.admin_push_subscriptions;
create policy admin_push_subscriptions_insert_own
  on public.admin_push_subscriptions
  for insert
  to authenticated
  with check (public.is_admin() and user_id = auth.uid());

drop policy if exists admin_push_subscriptions_update_own on public.admin_push_subscriptions;
create policy admin_push_subscriptions_update_own
  on public.admin_push_subscriptions
  for update
  to authenticated
  using (public.is_admin() and user_id = auth.uid())
  with check (public.is_admin() and user_id = auth.uid());

drop policy if exists admin_push_subscriptions_delete_own on public.admin_push_subscriptions;
create policy admin_push_subscriptions_delete_own
  on public.admin_push_subscriptions
  for delete
  to authenticated
  using (public.is_admin() and user_id = auth.uid());

commit;

notify pgrst, 'reload schema';
