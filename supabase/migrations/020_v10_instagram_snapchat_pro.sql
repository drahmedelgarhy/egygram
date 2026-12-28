-- Egygram v10 Migration: Pro Profile, Story Interactions, Story Highlights,
-- Instagram Privacy Controls, and Snapchat Memories + My Eyes Only Vault
-- Strict RLS enforced on 100% of new tables and private storage bucket.

-- 1. Pro Profile & Privacy Columns on public.profiles
alter table public.profiles
  add column if not exists category text not null default '',
  add column if not exists external_links jsonb not null default '[]'::jsonb,
  add column if not exists pinned_post_ids uuid[] not null default '{}',
  add column if not exists sleep_mode_enabled boolean not null default false,
  add column if not exists hide_like_counts boolean not null default false,
  add column if not exists comments_control text not null default 'everyone'
    check (comments_control in ('everyone', 'followers', 'off')),
  add column if not exists mentions_control text not null default 'everyone'
    check (mentions_control in ('everyone', 'followers', 'off')),
  add column if not exists hidden_words text[] not null default '{}';

-- 2. Stories Upgrade: likes_count, audience (everyone / close_friends), filter_id, media_type, is_archived
alter table public.stories
  add column if not exists likes_count int not null default 0,
  add column if not exists audience text not null default 'everyone'
    check (audience in ('everyone', 'close_friends')),
  add column if not exists filter_id text not null default 'normal',
  add column if not exists media_type text not null default 'image'
    check (media_type in ('image', 'video')),
  add column if not exists is_archived boolean not null default false;

-- 3. Story Likes Table + Counter Trigger
create table if not exists public.story_likes (
  story_id uuid not null references public.stories(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (story_id, user_id)
);

alter table public.story_likes enable row level security;

drop policy if exists "Story likes viewable by authenticated" on public.story_likes;
create policy "Story likes viewable by authenticated"
  on public.story_likes for select to authenticated using (true);

drop policy if exists "Users can like stories" on public.story_likes;
create policy "Users can like stories"
  on public.story_likes for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can unlike stories" on public.story_likes;
create policy "Users can unlike stories"
  on public.story_likes for delete to authenticated
  using (auth.uid() = user_id);

create or replace function public.sync_story_likes_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.stories set likes_count = likes_count + 1 where id = new.story_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.stories set likes_count = greatest(0, likes_count - 1) where id = old.story_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_story_likes_count on public.story_likes;
create trigger trg_sync_story_likes_count
  after insert or delete on public.story_likes
  for each row execute function public.sync_story_likes_count();

-- 4. Story Replies / Quick Reactions Table
create table if not exists public.story_replies (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(trim(body)) > 0 and length(body) <= 500),
  created_at timestamptz not null default now()
);

create index if not exists idx_story_replies_story on public.story_replies (story_id, created_at desc);
alter table public.story_replies enable row level security;

drop policy if exists "Story replies viewable by sender or story author" on public.story_replies;
create policy "Story replies viewable by sender or story author"
  on public.story_replies for select to authenticated
  using (
    auth.uid() = sender_id
    or exists (
      select 1 from public.stories s
      where s.id = story_id and s.author_user_id = auth.uid()
    )
  );

drop policy if exists "Authenticated users can reply to stories" on public.story_replies;
create policy "Authenticated users can reply to stories"
  on public.story_replies for insert to authenticated
  with check (auth.uid() = sender_id);

drop policy if exists "Users can delete own story replies" on public.story_replies;
create policy "Users can delete own story replies"
  on public.story_replies for delete to authenticated
  using (auth.uid() = sender_id);

-- 5. Story Highlights (Permanent Instagram Highlight Circles)
create table if not exists public.story_highlights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (length(trim(title)) > 0 and length(title) <= 32),
  cover_url text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.story_highlight_items (
  id uuid primary key default gen_random_uuid(),
  highlight_id uuid not null references public.story_highlights(id) on delete cascade,
  story_id uuid references public.stories(id) on delete set null,
  media_url text not null,
  media_type text not null default 'image' check (media_type in ('image', 'video')),
  caption text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_highlights_user on public.story_highlights (user_id, sort_order, created_at desc);
create index if not exists idx_highlight_items_hl on public.story_highlight_items (highlight_id, created_at asc);

alter table public.story_highlights enable row level security;
alter table public.story_highlight_items enable row level security;

drop policy if exists "Highlights viewable by everyone" on public.story_highlights;
create policy "Highlights viewable by everyone"
  on public.story_highlights for select using (true);

drop policy if exists "Users manage own highlights" on public.story_highlights;
create policy "Users manage own highlights"
  on public.story_highlights for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Highlight items viewable by everyone" on public.story_highlight_items;
create policy "Highlight items viewable by everyone"
  on public.story_highlight_items for select using (true);

drop policy if exists "Users manage own highlight items" on public.story_highlight_items;
create policy "Users manage own highlight items"
  on public.story_highlight_items for all to authenticated
  using (
    exists (
      select 1 from public.story_highlights h
      where h.id = highlight_id and h.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.story_highlights h
      where h.id = highlight_id and h.user_id = auth.uid()
    )
  );

-- 6. Close Friends, Blocks, and Mutes (Strict Owner-Only RLS)
create table if not exists public.close_friends (
  user_id uuid not null references public.profiles(id) on delete cascade,
  friend_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

create table if not exists public.user_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table if not exists public.user_mutes (
  muter_id uuid not null references public.profiles(id) on delete cascade,
  muted_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (muter_id, muted_id),
  check (muter_id <> muted_id)
);

alter table public.close_friends enable row level security;
alter table public.user_blocks enable row level security;
alter table public.user_mutes enable row level security;

drop policy if exists "Users manage own close friends" on public.close_friends;
create policy "Users manage own close friends"
  on public.close_friends for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own blocks" on public.user_blocks;
create policy "Users manage own blocks"
  on public.user_blocks for all to authenticated
  using (auth.uid() = blocker_id)
  with check (auth.uid() = blocker_id);

drop policy if exists "Users manage own mutes" on public.user_mutes;
create policy "Users manage own mutes"
  on public.user_mutes for all to authenticated
  using (auth.uid() = muter_id)
  with check (auth.uid() = muter_id);

-- 7. Snapchat-Style Memories & "My Eyes Only" Private Vault
create table if not exists public.vault_memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null,
  media_type text not null default 'photo' check (media_type in ('photo', 'video')),
  caption text not null default '',
  filter_id text not null default 'normal',
  album_name text not null default 'الذكريات',
  is_secret boolean not null default false,
  is_favorite boolean not null default false,
  duration_sec int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_vault_memories_user on public.vault_memories (user_id, is_secret, created_at desc);
alter table public.vault_memories enable row level security;

drop policy if exists "Vault memories strictly owner-only" on public.vault_memories;
create policy "Vault memories strictly owner-only"
  on public.vault_memories for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 8. Private Storage Bucket for Vault ("vault", public = false, strictly owner folder)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'vault',
  'vault',
  false,
  52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'video/mp4', 'video/quicktime']
)
on conflict (id) do nothing;

drop policy if exists "Vault owner can upload" on storage.objects;
create policy "Vault owner can upload"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'vault'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Vault owner can read" on storage.objects;
create policy "Vault owner can read"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'vault'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Vault owner can delete" on storage.objects;
create policy "Vault owner can delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'vault'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
