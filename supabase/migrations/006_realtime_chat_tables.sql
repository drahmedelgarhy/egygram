-- Egygram Phase 5 (Part 1): Real-Time Chat, Topic Groups, Broadcast Channels & Pay-to-Unlock Star Posts

-- 1. Tables
create table if not exists public.threads (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('direct', 'group', 'channel')),
  title text not null check (length(trim(title)) > 0),
  description text not null default '',
  avatar_url text,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  verified boolean not null default false,
  member_count int not null default 1,
  ad_revenue_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.thread_members (
  thread_id uuid not null references public.threads(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'moderator', 'member', 'subscriber')),
  muted boolean not null default false,
  last_read_at timestamptz not null default now(),
  joined_at timestamptz not null default now(),
  primary key (thread_id, user_id)
);

create table if not exists public.thread_topics (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.threads(id) on delete cascade,
  slug text not null,
  title text not null,
  created_at timestamptz not null default now(),
  unique (thread_id, slug)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.threads(id) on delete cascade,
  topic_id uuid references public.thread_topics(id) on delete set null,
  topic_slug text,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(trim(body)) > 0),
  media_url text,
  audio_url text,
  views_count int not null default 1,
  locked_stars_cost int check (locked_stars_cost is null or locked_stars_cost > 0),
  locked_preview_text text,
  reactions_json jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.message_locked_secrets (
  message_id uuid primary key references public.messages(id) on delete cascade,
  secret_body text not null check (length(trim(secret_body)) > 0)
);

create table if not exists public.channel_post_unlocks (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  stars_paid int not null check (stars_paid > 0),
  unlocked_at timestamptz not null default now(),
  primary key (message_id, user_id)
);

create table if not exists public.message_reactions (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null,
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, label)
);

create table if not exists public.message_views (
  message_id uuid not null references public.messages(id) on delete cascade,
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (message_id, viewer_id)
);

-- 2. Indexes
create index if not exists idx_threads_kind_updated on public.threads (kind, updated_at desc);
create index if not exists idx_thread_members_user on public.thread_members (user_id, thread_id);
create index if not exists idx_thread_topics_thread on public.thread_topics (thread_id);
create index if not exists idx_messages_thread_created on public.messages (thread_id, created_at asc);
create index if not exists idx_messages_topic on public.messages (topic_id);
create index if not exists idx_message_reactions_msg on public.message_reactions (message_id);
create index if not exists idx_channel_unlocks_user on public.channel_post_unlocks (user_id);

-- 3. Enable Supabase Realtime Publication
do $$
begin
  alter publication supabase_realtime add table public.messages;
exception
  when duplicate_object then null;
end;
$$;

do $$
begin
  alter publication supabase_realtime add table public.threads;
exception
  when duplicate_object then null;
end;
$$;

do $$
begin
  alter publication supabase_realtime add table public.message_reactions;
exception
  when duplicate_object then null;
end;
$$;
