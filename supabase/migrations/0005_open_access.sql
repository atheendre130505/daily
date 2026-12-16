-- No sign-in: anyone who opens the app uses the owner's data (the owner's choice, 2026-12).
-- They can read, add and edit. They can't hard-delete (the app only marks rows as deleted) or reach the account itself.

-- The one person whose data this is.
create or replace function public.app_owner() returns uuid language sql stable security definer set search_path = '' as $$
  select s.user_id from public.user_settings s limit 1
$$;

alter table public.items alter column user_id set default public.app_owner();
alter table public.completions alter column user_id set default public.app_owner();
alter table public.pages alter column user_id set default public.app_owner();
alter table public.user_settings alter column user_id set default public.app_owner();

drop policy if exists own_items on public.items;
drop policy if exists own_completions on public.completions;
drop policy if exists own_pages on public.pages;
drop policy if exists own_settings on public.user_settings;

create policy open_items on public.items for all to anon, authenticated
  using (user_id = (select public.app_owner())) with check (user_id = (select public.app_owner()));
create policy open_completions on public.completions for all to anon, authenticated
  using (user_id = (select public.app_owner())) with check (user_id = (select public.app_owner()));
create policy open_pages on public.pages for all to anon, authenticated
  using (user_id = (select public.app_owner())) with check (user_id = (select public.app_owner()));
create policy open_settings on public.user_settings for all to anon, authenticated
  using (user_id = (select public.app_owner())) with check (user_id = (select public.app_owner()));

revoke delete, truncate on public.items, public.completions, public.pages, public.user_settings from anon, authenticated;

-- Pasted images: pictures only, 10 MB each, new files only (nobody can replace an existing one).
update storage.buckets set file_size_limit = 10485760,
  allowed_mime_types = array['image/png','image/jpeg','image/gif','image/webp','image/avif'] where id = 'images';
drop policy if exists own_images_write on storage.objects;
create policy open_images_write on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'images' and (storage.foldername(name))[1] = (select public.app_owner())::text);

-- Private links aren't needed any more.
drop table if exists public.device_links;
