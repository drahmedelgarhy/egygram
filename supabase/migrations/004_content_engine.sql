-- Egygram Phase 4 (Part 1): Content Tables, Indexes, Permission Helper & Triggers

-- 1. Tables
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_type text not null check (author_type in ('profile', 'page')),
  author_id uuid not null,
  author_user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'text' check (kind in ('photo', 'text', 'ad')),
  body text not null check (length(trim(body)) > 0),
  media_urls text[] not null default '{}',
  location text,
  likes_count int not null default 0,
  comments_count int not null default 0,
  gifts_stars_total int not null default 0,
  campaign_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.post_saves (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  parent_comment_id uuid references public.comments(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(trim(body)) > 0),
  likes_count int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  author_type text not null check (author_type in ('profile', 'page')),
  author_id uuid not null,
  author_user_id uuid not null references public.profiles(id) on delete cascade,
  media_url text not null,
  caption text not null default '',
  expires_at timestamptz not null default (now() + interval '24 hours'),
  views_count int not null default 0,
  is_highlighted boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.story_views (
  story_id uuid not null references public.stories(id) on delete cascade,
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (story_id, viewer_id)
);

create table if not exists public.reels (
  id uuid primary key default gen_random_uuid(),
  author_type text not null check (author_type in ('profile', 'page')),
  author_id uuid not null,
  author_user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  caption text not null default '',
  video_url text,
  poster_url text not null,
  duration_sec int not null default 20,
  auto_subtitles_json jsonb not null default '[]'::jsonb,
  views_count int not null default 0,
  likes_count int not null default 0,
  comments_count int not null default 0,
  shares_count int not null default 0,
  stars_earned int not null default 0,
  creator_rpm_pct int not null default 55,
  created_at timestamptz not null default now()
);

create table if not exists public.reel_likes (
  reel_id uuid not null references public.reels(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (reel_id, user_id)
);

create table if not exists public.reel_comments (
  id uuid primary key default gen_random_uuid(),
  reel_id uuid not null references public.reels(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(trim(body)) > 0),
  created_at timestamptz not null default now()
);

-- 2. Indexes
create index if not exists idx_posts_created_at_desc on public.posts (created_at desc);
create index if not exists idx_posts_author on public.posts (author_type, author_id, created_at desc);
create index if not exists idx_posts_kind on public.posts (kind, created_at desc);
create index if not exists idx_comments_post_created on public.comments (post_id, created_at asc);
create index if not exists idx_comments_parent on public.comments (parent_comment_id);
create index if not exists idx_stories_expires_at on public.stories (expires_at desc);
create index if not exists idx_reels_created_at_desc on public.reels (created_at desc);
create index if not exists idx_reel_comments_reel_created on public.reel_comments (reel_id, created_at asc);

-- 3. Permission Helper & Triggers
create or replace function public.can_publish_as_page(p_page_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.pages
    where id = p_page_id and owner_id = p_user_id
  )
  or exists (
    select 1 from public.page_members
    where page_id = p_page_id
      and user_id = p_user_id
      and role in ('owner', 'admin', 'editor')
  );
$$;

revoke all on function public.can_publish_as_page(uuid, uuid) from public, anon;
grant execute on function public.can_publish_as_page(uuid, uuid) to authenticated;

create or replace trigger trg_posts_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

create or replace function public.protect_post_system_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_setting('request.jwt.claim.role', true) = 'authenticated' then
    new.author_type := old.author_type;
    new.author_id := old.author_id;
    new.author_user_id := old.author_user_id;
    new.likes_count := old.likes_count;
    new.comments_count := old.comments_count;
    new.gifts_stars_total := old.gifts_stars_total;
  end if;
  return new;
end;
$$;

revoke all on function public.protect_post_system_fields() from public, anon, authenticated;

create or replace trigger trg_protect_post_system_fields
  before update on public.posts
  for each row execute function public.protect_post_system_fields();

create or replace function public.sync_post_counts()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.author_type = 'profile' then
      update public.profiles set posts_count = posts_count + 1 where id = new.author_id;
    elsif new.author_type = 'page' then
      update public.pages set posts_count = posts_count + 1 where id = new.author_id;
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    if old.author_type = 'profile' then
      update public.profiles set posts_count = greatest(0, posts_count - 1) where id = old.author_id;
    elsif old.author_type = 'page' then
      update public.pages set posts_count = greatest(0, posts_count - 1) where id = old.author_id;
    end if;
    return old;
  end if;
  return null;
end;
$$;

revoke all on function public.sync_post_counts() from public, anon, authenticated;

create or replace trigger trg_sync_post_counts
  after insert or delete on public.posts
  for each row execute function public.sync_post_counts();

create or replace function public.sync_post_likes_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set likes_count = likes_count + 1 where id = new.post_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.posts set likes_count = greatest(0, likes_count - 1) where id = old.post_id;
    return old;
  end if;
  return null;
end;
$$;

revoke all on function public.sync_post_likes_count() from public, anon, authenticated;

create or replace trigger trg_sync_post_likes_count
  after insert or delete on public.post_likes
  for each row execute function public.sync_post_likes_count();

create or replace function public.sync_post_comments_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set comments_count = comments_count + 1 where id = new.post_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.posts set comments_count = greatest(0, comments_count - 1) where id = old.post_id;
    return old;
  end if;
  return null;
end;
$$;

revoke all on function public.sync_post_comments_count() from public, anon, authenticated;

create or replace trigger trg_sync_post_comments_count
  after insert or delete on public.comments
  for each row execute function public.sync_post_comments_count();

create or replace function public.sync_story_views_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.stories set views_count = views_count + 1 where id = new.story_id;
    return new;
  end if;
  return null;
end;
$$;

revoke all on function public.sync_story_views_count() from public, anon, authenticated;

create or replace trigger trg_sync_story_views_count
  after insert on public.story_views
  for each row execute function public.sync_story_views_count();

create or replace function public.sync_reel_likes_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.reels set likes_count = likes_count + 1 where id = new.reel_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.reels set likes_count = greatest(0, likes_count - 1) where id = old.reel_id;
    return old;
  end if;
  return null;
end;
$$;

revoke all on function public.sync_reel_likes_count() from public, anon, authenticated;

create or replace trigger trg_sync_reel_likes_count
  after insert or delete on public.reel_likes
  for each row execute function public.sync_reel_likes_count();

create or replace function public.sync_reel_comments_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.reels set comments_count = comments_count + 1 where id = new.reel_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.reels set comments_count = greatest(0, comments_count - 1) where id = old.reel_id;
    return old;
  end if;
  return null;
end;
$$;

revoke all on function public.sync_reel_comments_count() from public, anon, authenticated;

create or replace trigger trg_sync_reel_comments_count
  after insert or delete on public.reel_comments
  for each row execute function public.sync_reel_comments_count();
