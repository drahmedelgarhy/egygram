-- Egygram Phase 3: Core Identity, Personal-to-Page RLS, Follows & Wallet/Ledger Base
-- Safe, idempotent migration for PostgreSQL 17 / Supabase

-- 1. Tables
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  handle text unique not null check (handle ~ '^[a-z0-9._]{3,24}$'),
  avatar_url text,
  bio text not null default '',
  verified boolean not null default false,
  private_account boolean not null default false,
  two_factor_enabled boolean not null default false,
  ad_rewards_enabled boolean not null default true,
  online_status_visible boolean not null default true,
  auto_subtitles boolean not null default true,
  followers_count int not null default 0,
  following_count int not null default 0,
  posts_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  handle text unique not null check (handle ~ '^[a-z0-9._]{3,24}$'),
  category text not null default 'صفحة عامة',
  bio text not null default '',
  avatar_url text,
  verified boolean not null default false,
  followers_count int not null default 0,
  posts_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.page_members (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'editor', 'advertiser')),
  created_at timestamptz not null default now(),
  unique (page_id, user_id)
);

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('profile', 'page')),
  target_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (follower_id, target_type, target_id)
);

create table if not exists public.wallet_accounts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  viewer_usd_cents bigint not null default 0 check (viewer_usd_cents >= 0),
  creator_usd_cents bigint not null default 0 check (creator_usd_cents >= 0),
  stars_balance bigint not null default 0 check (stars_balance >= 0),
  advertiser_credit_cents bigint not null default 0 check (advertiser_credit_cents >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  account_user_id uuid not null references public.profiles(id) on delete cascade,
  bucket text not null check (bucket in ('viewer_usd', 'creator_usd', 'stars', 'advertiser_credit', 'platform_revenue')),
  delta_amount bigint not null,
  reference_type text not null,
  reference_id text,
  idempotency_key text unique not null,
  description text not null,
  created_at timestamptz not null default now()
);

-- 2. Indexes
create index if not exists idx_profiles_handle_lower on public.profiles (lower(handle));
create index if not exists idx_pages_handle_lower on public.pages (lower(handle));
create index if not exists idx_pages_owner_id on public.pages (owner_id);
create index if not exists idx_page_members_user_id on public.page_members (user_id);
create index if not exists idx_page_members_page_id on public.page_members (page_id);
create index if not exists idx_follows_target on public.follows (target_type, target_id);
create index if not exists idx_ledger_entries_user_created on public.ledger_entries (account_user_id, created_at desc);

-- 3. Functions & Triggers
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_pages_updated_at on public.pages;
create trigger trg_pages_updated_at
  before update on public.pages
  for each row execute function public.set_updated_at();

drop trigger if exists trg_wallet_accounts_updated_at on public.wallet_accounts;
create trigger trg_wallet_accounts_updated_at
  before update on public.wallet_accounts
  for each row execute function public.set_updated_at();

create or replace function public.check_handle_available(p_handle text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean text;
begin
  v_clean := lower(regexp_replace(coalesce(trim(p_handle), ''), '^@', ''));
  if v_clean !~ '^[a-z0-9._]{3,24}$' then
    return false;
  end if;

  return not exists (select 1 from public.profiles where lower(handle) = v_clean)
     and not exists (select 1 from public.pages where lower(handle) = v_clean);
end;
$$;

revoke all on function public.check_handle_available(text) from public;
grant execute on function public.check_handle_available(text) to anon, authenticated;

create or replace function public.find_profile_by_handle(p_handle text)
returns table (
  id uuid,
  full_name text,
  handle text,
  avatar_url text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clean text;
begin
  if auth.uid() is null then
    return;
  end if;

  v_clean := lower(regexp_replace(coalesce(trim(p_handle), ''), '^@', ''));
  return query
  select p.id, p.full_name, p.handle, p.avatar_url
  from public.profiles p
  where lower(p.handle) = v_clean
  limit 1;
end;
$$;

revoke all on function public.find_profile_by_handle(text) from public;
grant execute on function public.find_profile_by_handle(text) to authenticated;

create or replace function public.is_page_manager(p_page_id uuid, p_user_id uuid)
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
      and role in ('owner', 'admin')
  );
$$;

revoke all on function public.is_page_manager(uuid, uuid) from public;
grant execute on function public.is_page_manager(uuid, uuid) to authenticated;

create or replace function public.protect_profile_system_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.handle := lower(regexp_replace(trim(new.handle), '^@', ''));

  if new.handle is distinct from old.handle then
    if exists (select 1 from public.pages where lower(handle) = new.handle) then
      raise exception 'Handle % is already taken by a page', new.handle;
    end if;
  end if;

  if current_setting('request.jwt.claim.role', true) = 'authenticated' then
    new.verified := old.verified;
    new.followers_count := old.followers_count;
    new.following_count := old.following_count;
    new.posts_count := old.posts_count;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_system_fields on public.profiles;
create trigger trg_protect_profile_system_fields
  before update on public.profiles
  for each row execute function public.protect_profile_system_fields();

create or replace function public.protect_page_system_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.handle := lower(regexp_replace(trim(new.handle), '^@', ''));

  if new.handle is distinct from old.handle then
    if exists (select 1 from public.profiles where lower(handle) = new.handle) then
      raise exception 'Handle % is already taken by a profile', new.handle;
    end if;
  end if;

  if current_setting('request.jwt.claim.role', true) = 'authenticated' then
    new.owner_id := old.owner_id;
    new.verified := old.verified;
    new.followers_count := old.followers_count;
    new.posts_count := old.posts_count;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_page_system_fields on public.pages;
create trigger trg_protect_page_system_fields
  before update on public.pages
  for each row execute function public.protect_page_system_fields();

create or replace function public.check_page_handle_unique_global()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.handle := lower(regexp_replace(trim(new.handle), '^@', ''));
  if exists (select 1 from public.profiles where lower(handle) = new.handle) then
    raise exception 'Handle % is already taken by a profile', new.handle;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_check_page_handle_unique_global on public.pages;
create trigger trg_check_page_handle_unique_global
  before insert on public.pages
  for each row execute function public.check_page_handle_unique_global();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
  v_raw_handle text;
  v_handle text;
  v_bio text;
  v_taken boolean;
begin
  v_full_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  if v_full_name is null then
    v_full_name := coalesce(nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'عضو جديد');
  end if;

  v_raw_handle := lower(regexp_replace(coalesce(trim(new.raw_user_meta_data ->> 'handle'), ''), '^@', ''));
  v_bio := coalesce(new.raw_user_meta_data ->> 'bio', 'عضو جديد على منصة Egygram');

  if v_raw_handle ~ '^[a-z0-9._]{3,24}$' then
    v_taken := exists (select 1 from public.profiles where lower(handle) = v_raw_handle)
            or exists (select 1 from public.pages where lower(handle) = v_raw_handle);
    if not v_taken then
      v_handle := v_raw_handle;
    else
      v_handle := 'user_' || left(replace(new.id::text, '-', ''), 10);
    end if;
  else
    v_handle := 'user_' || left(replace(new.id::text, '-', ''), 10);
  end if;

  insert into public.profiles (id, full_name, handle, bio)
  values (new.id, v_full_name, v_handle, v_bio)
  on conflict (id) do nothing;

  insert into public.wallet_accounts (user_id, stars_balance)
  values (new.id, 50)
  on conflict (user_id) do nothing;

  insert into public.ledger_entries (
    account_user_id,
    bucket,
    delta_amount,
    reference_type,
    reference_id,
    idempotency_key,
    description
  )
  values (
    new.id,
    'stars',
    50,
    'welcome_bonus',
    new.id::text,
    'welcome_bonus:' || new.id::text,
    'مكافأة ترحيبية لتسجيل حساب @' || v_handle
  )
  on conflict (idempotency_key) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.handle_new_page()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.page_members (page_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (page_id, user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_on_page_created on public.pages;
create trigger trg_on_page_created
  after insert on public.pages
  for each row execute function public.handle_new_page();

create or replace function public.sync_follow_counts()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.profiles
    set following_count = following_count + 1
    where id = new.follower_id;

    if new.target_type = 'profile' then
      update public.profiles
      set followers_count = followers_count + 1
      where id = new.target_id;
    elsif new.target_type = 'page' then
      update public.pages
      set followers_count = followers_count + 1
      where id = new.target_id;
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    update public.profiles
    set following_count = greatest(0, following_count - 1)
    where id = old.follower_id;

    if old.target_type = 'profile' then
      update public.profiles
      set followers_count = greatest(0, followers_count - 1)
      where id = old.target_id;
    elsif old.target_type = 'page' then
      update public.pages
      set followers_count = greatest(0, followers_count - 1)
      where id = old.target_id;
    end if;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_follow_counts on public.follows;
create trigger trg_sync_follow_counts
  after insert or delete on public.follows
  for each row execute function public.sync_follow_counts();

-- 4. Row-Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.pages enable row level security;
alter table public.page_members enable row level security;
alter table public.follows enable row level security;
alter table public.wallet_accounts enable row level security;
alter table public.ledger_entries enable row level security;

-- profiles
drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Profiles are viewable by everyone"
  on public.profiles for select
  to anon, authenticated
  using (true);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- pages
drop policy if exists "Pages are viewable by everyone" on public.pages;
create policy "Pages are viewable by everyone"
  on public.pages for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated users can create pages" on public.pages;
create policy "Authenticated users can create pages"
  on public.pages for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists "Page managers can update pages" on public.pages;
create policy "Page managers can update pages"
  on public.pages for update
  to authenticated
  using (public.is_page_manager(id, (select auth.uid())))
  with check (public.is_page_manager(id, (select auth.uid())));

drop policy if exists "Page owners can delete pages" on public.pages;
create policy "Page owners can delete pages"
  on public.pages for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

-- page_members
drop policy if exists "Page members visible to member or manager" on public.page_members;
create policy "Page members visible to member or manager"
  on public.page_members for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_page_manager(page_id, (select auth.uid()))
  );

drop policy if exists "Page managers can add non-owner members" on public.page_members;
create policy "Page managers can add non-owner members"
  on public.page_members for insert
  to authenticated
  with check (
    public.is_page_manager(page_id, (select auth.uid()))
    and role <> 'owner'
  );

drop policy if exists "Page managers can update non-owner members" on public.page_members;
create policy "Page managers can update non-owner members"
  on public.page_members for update
  to authenticated
  using (
    public.is_page_manager(page_id, (select auth.uid()))
    and role <> 'owner'
  )
  with check (
    public.is_page_manager(page_id, (select auth.uid()))
    and role <> 'owner'
  );

drop policy if exists "Page managers can remove non-owner members" on public.page_members;
create policy "Page managers can remove non-owner members"
  on public.page_members for delete
  to authenticated
  using (
    public.is_page_manager(page_id, (select auth.uid()))
    and role <> 'owner'
  );

-- follows
drop policy if exists "Follows are viewable by everyone" on public.follows;
create policy "Follows are viewable by everyone"
  on public.follows for select
  to anon, authenticated
  using (true);

drop policy if exists "Users can follow as themselves" on public.follows;
create policy "Users can follow as themselves"
  on public.follows for insert
  to authenticated
  with check (follower_id = (select auth.uid()));

drop policy if exists "Users can unfollow their own follows" on public.follows;
create policy "Users can unfollow their own follows"
  on public.follows for delete
  to authenticated
  using (follower_id = (select auth.uid()));

-- wallet_accounts (read-only for owner; all writes strictly server-side SECURITY DEFINER)
drop policy if exists "Users can read own wallet account" on public.wallet_accounts;
create policy "Users can read own wallet account"
  on public.wallet_accounts for select
  to authenticated
  using (user_id = (select auth.uid()));

-- ledger_entries (read-only for owner; append-only server-side)
drop policy if exists "Users can read own ledger entries" on public.ledger_entries;
create policy "Users can read own ledger entries"
  on public.ledger_entries for select
  to authenticated
  using (account_user_id = (select auth.uid()));
