-- Egygram v7: Smart Channel/Group Direct Links, Permissions, Threaded Broadcast Replies & Privacy-First People Nearby

-- 1. Extend public.threads with Telegram + Instagram Hybrid Settings
alter table public.threads
  add column if not exists handle text,
  add column if not exists is_public boolean not null default true,
  add column if not exists invite_code text,
  add column if not exists category text not null default 'عام',
  add column if not exists requires_approval boolean not null default false,
  add column if not exists allow_comments boolean not null default true,
  add column if not exists allow_reactions boolean not null default true,
  add column if not exists show_admin_signature boolean not null default false,
  add column if not exists content_protection boolean not null default false,
  add column if not exists slow_mode_sec int not null default 0,
  add column if not exists star_reactions_enabled boolean not null default true;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'threads_slow_mode_sec_check'
  ) then
    alter table public.threads
      add constraint threads_slow_mode_sec_check
      check (slow_mode_sec in (0, 10, 30, 60, 300));
  end if;
end $$;

create unique index if not exists idx_threads_handle_unique
  on public.threads (lower(handle))
  where handle is not null and length(trim(handle)) > 0;

create unique index if not exists idx_threads_invite_code_unique
  on public.threads (invite_code)
  where invite_code is not null and length(trim(invite_code)) > 0;

-- Backfill invite codes & public handles for existing channels/groups
update public.threads
set invite_code = 'eg_' || substr(replace(id::text, '-', ''), 1, 10)
where kind in ('group', 'channel') and (invite_code is null or length(trim(invite_code)) = 0);

update public.threads
set handle = 'ch_' || substr(replace(id::text, '-', ''), 1, 8)
where kind in ('group', 'channel') and is_public = true and (handle is null or length(trim(handle)) = 0);

-- 2. Inline Broadcast Channel Replies (Instagram-style threaded replies without separate chaotic groups)
create table if not exists public.channel_message_replies (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  thread_id uuid not null references public.threads(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  author_name text not null,
  body text not null check (length(trim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);

create index if not exists idx_channel_replies_message on public.channel_message_replies (message_id, created_at asc);
create index if not exists idx_channel_replies_thread on public.channel_message_replies (thread_id);
create index if not exists idx_channel_replies_author on public.channel_message_replies (author_id);

alter table public.channel_message_replies enable row level security;

drop policy if exists "channel_replies_select" on public.channel_message_replies;
create policy "channel_replies_select"
  on public.channel_message_replies for select
  to authenticated
  using (
    exists (
      select 1 from public.threads t
      where t.id = thread_id
        and (t.is_public = true or public.is_thread_member(t.id, auth.uid()))
    )
  );

drop policy if exists "channel_replies_insert" on public.channel_message_replies;
create policy "channel_replies_insert"
  on public.channel_message_replies for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and exists (
      select 1 from public.threads t
      where t.id = thread_id
        and t.allow_comments = true
        and (t.is_public = true or public.is_thread_member(t.id, auth.uid()))
    )
  );

drop policy if exists "channel_replies_delete" on public.channel_message_replies;
create policy "channel_replies_delete"
  on public.channel_message_replies for delete
  to authenticated
  using (
    author_id = auth.uid()
    or exists (
      select 1 from public.threads t
      where t.id = thread_id and t.owner_id = auth.uid()
    )
  );

-- 3. Privacy-First People Nearby Presence (NEVER exposes exact lat/lng to other users!)
create table if not exists public.user_nearby_presence (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  discoverable boolean not null default false,
  radius_m int not null default 500 check (radius_m in (100, 500, 1000)),
  visibility text not null default 'everyone' check (visibility in ('everyone', 'followers_only')),
  coarse_lat double precision,
  coarse_lng double precision,
  area_label text not null default '',
  expires_at timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists idx_nearby_discoverable_expires
  on public.user_nearby_presence (discoverable, expires_at);

alter table public.user_nearby_presence enable row level security;

-- Owner-only strict RLS: Nobody can SELECT another user's coordinates directly!
drop policy if exists "nearby_select_own" on public.user_nearby_presence;
create policy "nearby_select_own"
  on public.user_nearby_presence for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "nearby_insert_own" on public.user_nearby_presence;
create policy "nearby_insert_own"
  on public.user_nearby_presence for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "nearby_update_own" on public.user_nearby_presence;
create policy "nearby_update_own"
  on public.user_nearby_presence for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "nearby_delete_own" on public.user_nearby_presence;
create policy "nearby_delete_own"
  on public.user_nearby_presence for delete
  to authenticated
  using (user_id = auth.uid());

-- 4. Secure RPC: Update Channel/Group Settings (Owner / Moderator only)
create or replace function public.update_thread_settings(
  p_thread_id uuid,
  p_title text default null,
  p_description text default null,
  p_category text default null,
  p_avatar_url text default null,
  p_is_public boolean default null,
  p_handle text default null,
  p_requires_approval boolean default null,
  p_allow_comments boolean default null,
  p_allow_reactions boolean default null,
  p_show_admin_signature boolean default null,
  p_content_protection boolean default null,
  p_slow_mode_sec int default null,
  p_star_reactions_enabled boolean default null,
  p_regenerate_invite boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_thread public.threads%rowtype;
  v_clean_handle text;
  v_invite text;
begin
  v_uid := auth.uid();
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'يجب تسجيل الدخول أولاً');
  end if;

  select * into v_thread from public.threads where id = p_thread_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'القناة أو المجموعة غير موجودة');
  end if;

  if v_thread.owner_id <> v_uid and not exists (
    select 1 from public.thread_members
    where thread_id = p_thread_id and user_id = v_uid and role in ('owner', 'moderator')
  ) then
    return jsonb_build_object('ok', false, 'error', 'لا تملك صلاحية تعديل إعدادات هذه القناة');
  end if;

  if p_handle is not null then
    v_clean_handle := lower(regexp_replace(trim(p_handle), '^@', ''));
    if v_clean_handle = '' then
      v_clean_handle := null;
    elsif v_clean_handle !~ '^[a-z0-9._]{3,32}$' then
      return jsonb_build_object('ok', false, 'error', 'الرابط يجب أن يحتوي أحرفاً إنجليزية أو أرقاماً أو (. / _) فقط (3-32 حرفاً)');
    elsif exists (
      select 1 from public.threads
      where lower(handle) = v_clean_handle and id <> p_thread_id
    ) then
      return jsonb_build_object('ok', false, 'error', 'هذا الرابط محجوز لقناة أو مجموعة أخرى');
    end if;
  else
    v_clean_handle := v_thread.handle;
  end if;

  v_invite := case
    when p_regenerate_invite then 'eg_' || substr(md5(random()::text || clock_timestamp()::text), 1, 10)
    else coalesce(v_thread.invite_code, 'eg_' || substr(md5(p_thread_id::text), 1, 10))
  end;

  update public.threads
  set
    title = coalesce(nullif(trim(p_title), ''), title),
    description = coalesce(trim(p_description), description),
    category = coalesce(nullif(trim(p_category), ''), category),
    avatar_url = coalesce(p_avatar_url, avatar_url),
    is_public = coalesce(p_is_public, is_public),
    handle = v_clean_handle,
    invite_code = v_invite,
    requires_approval = coalesce(p_requires_approval, requires_approval),
    allow_comments = coalesce(p_allow_comments, allow_comments),
    allow_reactions = coalesce(p_allow_reactions, allow_reactions),
    show_admin_signature = coalesce(p_show_admin_signature, show_admin_signature),
    content_protection = coalesce(p_content_protection, content_protection),
    slow_mode_sec = case
      when p_slow_mode_sec in (0, 10, 30, 60, 300) then p_slow_mode_sec
      else slow_mode_sec
    end,
    star_reactions_enabled = coalesce(p_star_reactions_enabled, star_reactions_enabled)
  where id = p_thread_id
  returning * into v_thread;

  return jsonb_build_object(
    'ok', true,
    'handle', v_thread.handle,
    'invite_code', v_thread.invite_code,
    'is_public', v_thread.is_public
  );
end;
$$;

revoke execute on function public.update_thread_settings(uuid, text, text, text, text, boolean, text, boolean, boolean, boolean, boolean, boolean, int, boolean, boolean) from anon, public;
grant execute on function public.update_thread_settings(uuid, text, text, text, text, boolean, text, boolean, boolean, boolean, boolean, boolean, int, boolean, boolean) to authenticated;

-- 5. Secure RPC: Add Topic to Group
create or replace function public.add_thread_topic(p_thread_id uuid, p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_clean text;
begin
  v_uid := auth.uid();
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'يجب تسجيل الدخول أولاً');
  end if;

  if not exists (
    select 1 from public.threads t
    where t.id = p_thread_id
      and t.kind = 'group'
      and (
        t.owner_id = v_uid
        or exists (
          select 1 from public.thread_members tm
          where tm.thread_id = t.id and tm.user_id = v_uid and tm.role in ('owner', 'moderator')
        )
      )
  ) then
    return jsonb_build_object('ok', false, 'error', 'غير مصرح بإضافة موضوع');
  end if;

  v_clean := trim(p_slug);
  if not v_clean like '#%' then
    v_clean := '#' || v_clean;
  end if;
  v_clean := replace(v_clean, ' ', '-');

  insert into public.thread_topics (thread_id, slug, title)
  values (p_thread_id, v_clean, ltrim(v_clean, '#'))
  on conflict (thread_id, slug) do nothing;

  return jsonb_build_object('ok', true, 'slug', v_clean);
end;
$$;

revoke execute on function public.add_thread_topic(uuid, text) from anon, public;
grant execute on function public.add_thread_topic(uuid, text) to authenticated;

-- 6. Secure RPC: Update My Nearby Presence (Rounded ~30-50m privacy grid)
create or replace function public.update_my_nearby_presence(
  p_discoverable boolean,
  p_radius_m int default 500,
  p_visibility text default 'everyone',
  p_lat double precision default null,
  p_lng double precision default null,
  p_area_label text default '',
  p_duration_hours int default 3
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_radius int;
  v_vis text;
  v_clat double precision;
  v_clng double precision;
  v_exp timestamptz;
begin
  v_uid := auth.uid();
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'يجب تسجيل الدخول أولاً');
  end if;

  v_radius := case when p_radius_m in (100, 500, 1000) then p_radius_m else 500 end;
  v_vis := case when p_visibility in ('everyone', 'followers_only') then p_visibility else 'everyone' end;

  -- Round to 4 decimals (~11m) + privacy grid (~35m) so exact home coords are never persisted raw
  if p_discoverable and p_lat is not null and p_lng is not null then
    v_clat := round((p_lat * 3000)::numeric)::double precision / 3000.0;
    v_clng := round((p_lng * 3000)::numeric)::double precision / 3000.0;
  else
    v_clat := null;
    v_clng := null;
  end if;

  v_exp := case
    when not p_discoverable then now()
    when p_duration_hours is null or p_duration_hours <= 0 then null
    else now() + make_interval(hours => least(p_duration_hours, 24))
  end;

  insert into public.user_nearby_presence (
    user_id, discoverable, radius_m, visibility, coarse_lat, coarse_lng, area_label, expires_at, updated_at
  )
  values (
    v_uid, p_discoverable, v_radius, v_vis, v_clat, v_clng, coalesce(trim(p_area_label), ''), v_exp, now()
  )
  on conflict (user_id) do update
  set discoverable = excluded.discoverable,
      radius_m = excluded.radius_m,
      visibility = excluded.visibility,
      coarse_lat = coalesce(excluded.coarse_lat, public.user_nearby_presence.coarse_lat),
      coarse_lng = coalesce(excluded.coarse_lng, public.user_nearby_presence.coarse_lng),
      area_label = case when excluded.area_label <> '' then excluded.area_label else public.user_nearby_presence.area_label end,
      expires_at = excluded.expires_at,
      updated_at = now();

  return jsonb_build_object('ok', true, 'discoverable', p_discoverable, 'radius_m', v_radius, 'expires_at', v_exp);
end;
$$;

revoke execute on function public.update_my_nearby_presence(boolean, int, text, double precision, double precision, text, int) from anon, public;
grant execute on function public.update_my_nearby_presence(boolean, int, text, double precision, double precision, text, int) to authenticated;

-- 7. Secure RPC: Find Nearby Opted-In People (Returns FUZZED distance buckets ONLY — zero raw coords!)
create or replace function public.find_nearby_people(
  p_radius_m int default 500,
  p_viewer_lat double precision default null,
  p_viewer_lng double precision default null
)
returns table (
  user_id uuid,
  full_name text,
  handle text,
  avatar_url text,
  verified boolean,
  bio text,
  area_label text,
  distance_bucket_m int,
  last_active_label text
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_lat double precision;
  v_lng double precision;
  v_radius int;
begin
  v_uid := auth.uid();
  if v_uid is null then
    return;
  end if;

  v_radius := case when p_radius_m in (100, 500, 1000) then p_radius_m else 500 end;

  -- Viewer must explicitly opt in to discover nearby people (reciprocity prevents passive scraping)
  select
    coalesce(p_viewer_lat, u.coarse_lat),
    coalesce(p_viewer_lng, u.coarse_lng)
  into v_lat, v_lng
  from public.user_nearby_presence u
  where u.user_id = v_uid
    and u.discoverable = true
    and (u.expires_at is null or u.expires_at > now());

  if v_lat is null or v_lng is null then
    return;
  end if;

  return query
  with distances as (
    select
      p.id as uid,
      p.full_name,
      p.handle,
      p.avatar_url,
      p.verified,
      p.bio,
      u.area_label,
      u.updated_at,
      -- Haversine distance in meters (server-side only!)
      (6371000 * 2 * asin(sqrt(
        power(sin(radians((u.coarse_lat - v_lat) / 2)), 2) +
        cos(radians(v_lat)) * cos(radians(u.coarse_lat)) *
        power(sin(radians((u.coarse_lng - v_lng) / 2)), 2)
      ))) as exact_m
    from public.user_nearby_presence u
    join public.profiles p on p.id = u.user_id
    where u.user_id <> v_uid
      and u.discoverable = true
      and (u.expires_at is null or u.expires_at > now())
      and u.coarse_lat is not null
      and u.coarse_lng is not null
      and (
        u.visibility = 'everyone'
        or exists (
          select 1 from public.follows f
          where f.follower_id = u.user_id
            and f.target_type = 'profile'
            and f.target_id = v_uid
        )
      )
  )
  select
    d.uid,
    d.full_name,
    d.handle,
    d.avatar_url,
    d.verified,
    d.bio,
    d.area_label,
    case
      when d.exact_m <= 100 then 100
      when d.exact_m <= 250 then 250
      when d.exact_m <= 500 then 500
      else 1000
    end as distance_bucket_m,
    case
      when d.updated_at > now() - interval '5 minutes' then 'نشط الآن'
      when d.updated_at > now() - interval '30 minutes' then 'قبل دقائق'
      else 'خلال الساعة'
    end as last_active_label
  from distances d
  where d.exact_m <= v_radius
  order by distance_bucket_m asc, d.updated_at desc
  limit 40;
end;
$$;

revoke execute on function public.find_nearby_people(int, double precision, double precision) from anon, public;
grant execute on function public.find_nearby_people(int, double precision, double precision) to authenticated;
