-- Egygram Phase 3: Cloud Storage Buckets & Strict Owner-Scoped Upload Policies

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'avatars',
    'avatars',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  ),
  (
    'posts',
    'posts',
    true,
    10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  ),
  (
    'stories',
    'stories',
    true,
    15728640,
    array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
  ),
  (
    'reels',
    'reels',
    true,
    52428800,
    array['video/mp4', 'video/webm', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'ad-creatives',
    'ad-creatives',
    true,
    10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'video/mp4']
  )
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Egygram media is publicly readable" on storage.objects;
create policy "Egygram media is publicly readable"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id in ('avatars', 'posts', 'stories', 'reels', 'ad-creatives'));

drop policy if exists "Users can upload media into own user folder" on storage.objects;
create policy "Users can upload media into own user folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('avatars', 'posts', 'stories', 'reels', 'ad-creatives')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can update own uploaded media" on storage.objects;
create policy "Users can update own uploaded media"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('avatars', 'posts', 'stories', 'reels', 'ad-creatives')
    and owner = (select auth.uid())
  )
  with check (
    bucket_id in ('avatars', 'posts', 'stories', 'reels', 'ad-creatives')
    and owner = (select auth.uid())
  );

drop policy if exists "Users can delete own uploaded media" on storage.objects;
create policy "Users can delete own uploaded media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('avatars', 'posts', 'stories', 'reels', 'ad-creatives')
    and owner = (select auth.uid())
  );
