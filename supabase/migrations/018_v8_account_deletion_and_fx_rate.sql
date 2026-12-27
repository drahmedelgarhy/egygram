-- Egygram v8 Launch: Dynamic USD->EGP FX Rate & GDPR/Store-Compliant Account Deletion
-- Preserves all 33/33 RLS policies, security triggers, and immutable financial ledger_entries.

-- 1. Add dynamic USD -> EGP FX rate column to platform_settings (configurable via #/admin)
alter table public.platform_settings
  add column if not exists usd_to_egp_rate numeric(10, 4) not null default 50.0000;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'platform_settings_usd_to_egp_rate_check'
  ) then
    alter table public.platform_settings
      add constraint platform_settings_usd_to_egp_rate_check
      check (usd_to_egp_rate >= 1 and usd_to_egp_rate <= 1000);
  end if;
end $$;

update public.platform_settings
set usd_to_egp_rate = 50.0000
where id = 'global' and usd_to_egp_rate is null;

-- 2. Upgrade admin_update_platform_settings() to support usd_to_egp_rate cleanly (no ambiguous overload)
drop function if exists public.admin_update_platform_settings(int, int, int, boolean, text);

create or replace function public.admin_update_platform_settings(
  p_creator_share_pct int,
  p_stars_bonus_pct int,
  p_min_payout_cents int,
  p_maintenance_mode boolean,
  p_broadcast_banner text,
  p_usd_to_egp_rate numeric default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_caller_role text;
  v_platform_pct int;
  v_fx_rate numeric(10, 4);
begin
  if not public.is_platform_admin(v_uid) then
    raise exception 'Admin access required';
  end if;

  select platform_role into v_caller_role from public.profiles where id = v_uid;
  if v_caller_role <> 'super_admin' then
    raise exception 'Only super_admin can update global settings';
  end if;

  if p_creator_share_pct < 50 or p_creator_share_pct > 55 then
    raise exception 'creator_share_pct must be between 50 and 55';
  end if;
  if p_stars_bonus_pct < 0 or p_stars_bonus_pct > 50 then
    raise exception 'stars_bonus_pct must be between 0 and 50';
  end if;
  if p_min_payout_cents < 500 then
    raise exception 'min_payout_cents must be >= 500';
  end if;

  if p_usd_to_egp_rate is not null then
    if p_usd_to_egp_rate < 1 or p_usd_to_egp_rate > 1000 then
      raise exception 'usd_to_egp_rate must be between 1 and 1000';
    end if;
    v_fx_rate := round(p_usd_to_egp_rate::numeric, 4);
  else
    select coalesce(usd_to_egp_rate, 50.0000) into v_fx_rate
    from public.platform_settings
    where id = 'global';
  end if;

  v_platform_pct := 100 - 15 - p_creator_share_pct;

  update public.platform_settings
  set creator_share_pct = p_creator_share_pct,
      viewer_share_pct = 15,
      platform_share_pct = v_platform_pct,
      stars_conversion_bonus_pct = p_stars_bonus_pct,
      min_payout_cents = p_min_payout_cents,
      maintenance_mode = p_maintenance_mode,
      broadcast_banner = left(trim(coalesce(p_broadcast_banner, '')), 220),
      usd_to_egp_rate = coalesce(v_fx_rate, 50.0000)
  where id = 'global';

  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
  values (
    v_uid,
    'update_platform_settings',
    'platform_settings',
    'global',
    jsonb_build_object(
      'creator_share_pct', p_creator_share_pct,
      'platform_share_pct', v_platform_pct,
      'stars_bonus_pct', p_stars_bonus_pct,
      'maintenance_mode', p_maintenance_mode,
      'usd_to_egp_rate', coalesce(v_fx_rate, 50.0000)
    )
  );

  return jsonb_build_object('ok', true, 'usd_to_egp_rate', coalesce(v_fx_rate, 50.0000));
end;
$$;

revoke execute on function public.admin_update_platform_settings(int, int, int, boolean, text, numeric) from anon, public;
grant execute on function public.admin_update_platform_settings(int, int, int, boolean, text, numeric) to authenticated;

-- 3. Soft-Deletion & PII Scrubbing Columns on Profiles (Preserves Immutable ledger_entries FK Integrity)
alter table public.profiles
  add column if not exists is_deleted boolean not null default false,
  add column if not exists deleted_at timestamptz;

create index if not exists idx_profiles_not_deleted
  on public.profiles (created_at desc)
  where is_deleted = false;

-- Protect is_deleted / deleted_at inside the existing system-field trigger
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

  if current_setting('request.jwt.claim.role', true) = 'authenticated'
     and coalesce(current_setting('app.admin_override', true), '') <> 'true' then
    new.verified := old.verified;
    new.followers_count := old.followers_count;
    new.following_count := old.following_count;
    new.posts_count := old.posts_count;
    new.platform_role := old.platform_role;
    new.is_suspended := old.is_suspended;
    new.is_deleted := old.is_deleted;
    new.deleted_at := old.deleted_at;
  end if;

  return new;
end;
$$;

-- Hide deleted profiles from public browsing & handle search while preserving owner/admin lookup
alter policy "Profiles are viewable by everyone"
  on public.profiles
  using (
    coalesce(is_deleted, false) = false
    or id = (select auth.uid())
    or public.is_platform_admin((select auth.uid()))
  );

alter policy "Users can update own profile"
  on public.profiles
  using ((select auth.uid()) = id and coalesce(is_deleted, false) = false)
  with check ((select auth.uid()) = id and coalesce(is_deleted, false) = false);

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
    and coalesce(p.is_deleted, false) = false
  limit 1;
end;
$$;

revoke all on function public.find_profile_by_handle(text) from public, anon;
grant execute on function public.find_profile_by_handle(text) to authenticated;

-- 4. SECURITY DEFINER Account Deletion RPC (authenticated only; strictly revoked from anon/public)
-- Anonymizes profile PII, removes nearby presence / notes / stories / social graph & sessions,
-- hides public posts/comments, while keeping immutable accounting ledger_entries intact.
create or replace function public.delete_my_account()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_prof public.profiles%rowtype;
  v_other_super_admins int := 0;
  v_tombstone_handle text;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select * into v_prof
  from public.profiles
  where id = v_uid
  for update;

  if not found then
    raise exception 'PROFILE_NOT_FOUND';
  end if;

  if coalesce(v_prof.is_deleted, false) = true then
    return jsonb_build_object('ok', true, 'already_deleted', true);
  end if;

  -- Guard against locking out the platform if the caller is the sole active super_admin
  if v_prof.platform_role = 'super_admin' then
    select count(*) into v_other_super_admins
    from public.profiles
    where platform_role = 'super_admin'
      and id <> v_uid
      and coalesce(is_deleted, false) = false
      and coalesce(is_suspended, false) = false;

    if v_other_super_admins = 0 then
      raise exception 'CANNOT_DELETE_SOLE_SUPER_ADMIN';
    end if;
  end if;

  perform set_config('app.admin_override', 'true', true);

  -- 1. Wipe ephemeral location, presence, status notes, stories, likes, saves & social graph
  delete from public.user_nearby_presence where user_id = v_uid;
  delete from public.status_notes where user_id = v_uid;
  delete from public.stories where author_user_id = v_uid;
  delete from public.follows
    where follower_id = v_uid
       or (target_type = 'profile' and target_id = v_uid);
  delete from public.post_saves where user_id = v_uid;
  delete from public.post_likes where user_id = v_uid;
  delete from public.post_reposts where user_id = v_uid;
  delete from public.reel_likes where user_id = v_uid;
  delete from public.page_members where user_id = v_uid and role <> 'owner';
  delete from public.thread_members where user_id = v_uid and role <> 'owner';

  -- 2. Soft-remove user's authored posts & comments from public feed
  update public.posts
  set is_removed = true
  where author_user_id = v_uid;

  update public.comments
  set is_removed = true
  where author_id = v_uid;

  -- Pause any active ad campaigns owned by this user
  update public.ad_campaigns
  set status = 'paused'
  where advertiser_user_id = v_uid and status = 'active';

  -- 3. Anonymize profile row & free original @handle while keeping FK target for ledger_entries
  v_tombstone_handle := 'del_' || substr(replace(v_uid::text, '-', ''), 1, 16);

  update public.profiles
  set full_name = 'حساب محذوف',
      handle = v_tombstone_handle,
      avatar_url = null,
      cover_url = '',
      bio = '',
      headline = '',
      location = '',
      social_links = '{}'::jsonb,
      pinned_gift_id = '',
      badges = '{}'::text[],
      verified = false,
      private_account = true,
      online_status_visible = false,
      ad_rewards_enabled = false,
      platform_role = 'user',
      is_suspended = true,
      is_deleted = true,
      deleted_at = now()
  where id = v_uid;

  -- 4. Best-effort immediate revocation of Supabase Auth sessions/refresh tokens
  begin
    delete from auth.sessions where user_id = v_uid;
    delete from auth.refresh_tokens where user_id = v_uid::text;
  exception
    when insufficient_privilege or undefined_table then
      null;
  end;

  return jsonb_build_object(
    'ok', true,
    'deleted_at', now(),
    'ledger_preserved', true
  );
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
