-- Private links: opening one signs the device in without an email or password.
-- Only a SHA-256 hash is stored, so the link can't be read back out of the database.
create table if not exists public.device_links (
  key_hash text primary key check (key_hash ~ '^[0-9a-f]{64}$'),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists device_links_user on public.device_links (user_id);
alter table public.device_links enable row level security;
drop policy if exists own_links on public.device_links;
create policy own_links on public.device_links for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.device_links from anon;
grant select, insert, delete on public.device_links to authenticated;
grant select on public.device_links to service_role;
