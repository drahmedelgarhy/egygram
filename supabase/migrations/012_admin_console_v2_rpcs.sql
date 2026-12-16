-- Egygram Phase 7+ (Admin Console v2): Global Platform Settings, 7-Day Daily Metrics, User/Post/Gift Controls & Extended Snapshot

-- 1. Global Platform Settings Table
create table if not exists public.platform_settings (
  id text primary key default 'global',
  creator_share_pct int not null default 50 check (creator_share_pct between 50 and 55),
  viewer_share_pct int not null default 15,
  platform_share_pct int not null default 35 check (platform_share_pct between 30 and 35),
  stars_conversion_bonus_pct int not null default 20 check (stars_conversion_bonus_pct between 0 and 50),
  min_payout_cents int not null default 1000 check (min_payout_cents >= 500),
  maintenance_mode boolean not null default false,
  broadcast_banner text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id)
values ('global')
on conflict (id) do nothing;

alter table public.platform_settings enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'platform_settings'
      and policyname = 'Platform settings are viewable by everyone'
  ) then
    create policy "Platform settings are viewable by everyone"
      on public.platform_settings for select to anon, authenticated
      using (true);
  end if;

  if not exists (select 1 from pg_trigger where tgname = 'trg_platform_settings_updated_at') then
    create trigger trg_platform_settings_updated_at
      before update on public.platform_settings
      for each row execute function public.set_updated_at();
  end if;
end $$;

-- 2. Upgrade admin_get_dashboard_snapshot() with CRM, Pages, Posts, Payment Orders, Gifts, Settings & 7-Day Metrics
create or replace function public.admin_get_dashboard_snapshot()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_treasury jsonb;
  v_campaigns jsonb;
  v_payouts jsonb;
  v_reports jsonb;
  v_verifications jsonb;
  v_audit_logs jsonb;
  v_recent_users jsonb;
  v_pages jsonb;
  v_payment_orders jsonb;
  v_gift_catalog jsonb;
  v_recent_posts jsonb;
  v_platform_settings jsonb;
  v_daily_metrics jsonb;
begin
  if not public.is_platform_admin(v_uid) then
    raise exception 'Admin access required';
  end if;

  select to_jsonb(t) into v_treasury
  from public.platform_treasury t
  where t.id = 'egygram_main';

  select to_jsonb(ps) into v_platform_settings
  from public.platform_settings ps
  where ps.id = 'global';

  select coalesce(jsonb_agg(row_to_json(c) order by c.created_at desc), '[]'::jsonb)
  into v_campaigns
  from (
    select id, advertiser_user_id, advertiser_name, advertiser_handle, title, ad_text, brand_domain,
           objective, placement, budget_cents, spent_cents, viewer_reward_cents,
           creator_share_pct, viewer_share_pct, platform_share_pct,
           human_views_count, blocked_bots_count, status, created_at
    from public.ad_campaigns
    order by created_at desc
    limit 40
  ) c;

  select coalesce(jsonb_agg(row_to_json(p) order by p.created_at desc), '[]'::jsonb)
  into v_payouts
  from (
    select pr.id, pr.user_id, pf.full_name as user_name, pf.handle as user_handle,
           pr.source_bucket, pr.amount_cents, pr.payout_rail, pr.payout_destination,
           pr.kyc_full_name, pr.kyc_document_last4, pr.kyc_status, pr.status, pr.created_at
    from public.payout_requests pr
    left join public.profiles pf on pf.id = pr.user_id
    order by pr.created_at desc
    limit 40
  ) p;

  select coalesce(jsonb_agg(row_to_json(r) order by r.created_at desc), '[]'::jsonb)
  into v_reports
  from (
    select cr.id, cr.reporter_id, pf.handle as reporter_handle, cr.target_type, cr.target_id,
           cr.target_label, cr.reason, cr.details, cr.status, cr.resolution_note, cr.created_at
    from public.content_reports cr
    left join public.profiles pf on pf.id = cr.reporter_id
    order by cr.created_at desc
    limit 40
  ) r;

  select coalesce(jsonb_agg(row_to_json(v) order by v.created_at desc), '[]'::jsonb)
  into v_verifications
  from (
    select vr.id, vr.requester_id, vr.target_type, vr.target_id, vr.target_name, vr.target_handle,
           vr.category, vr.proof_note, vr.status, vr.review_note, vr.created_at
    from public.verification_requests vr
    order by vr.created_at desc
    limit 40
  ) v;

  select coalesce(jsonb_agg(row_to_json(a) order by a.created_at desc), '[]'::jsonb)
  into v_audit_logs
  from (
    select al.id, al.actor_id, pf.handle as actor_handle, al.action, al.target_type, al.target_id,
           al.metadata, al.created_at
    from public.admin_audit_logs al
    left join public.profiles pf on pf.id = al.actor_id
    order by al.created_at desc
    limit 35
  ) a;

  select coalesce(jsonb_agg(row_to_json(u) order by u.created_at desc), '[]'::jsonb)
  into v_recent_users
  from (
    select id, full_name, handle, avatar_url, verified, platform_role, is_suspended,
           followers_count, posts_count, created_at
    from public.profiles
    order by created_at desc
    limit 50
  ) u;

  select coalesce(jsonb_agg(row_to_json(pg) order by pg.created_at desc), '[]'::jsonb)
  into v_pages
  from (
    select pa.id, pa.owner_id, pf.handle as owner_handle, pa.name, pa.handle, pa.category,
           pa.avatar_url, pa.verified, pa.followers_count, pa.posts_count, pa.created_at
    from public.pages pa
    left join public.profiles pf on pf.id = pa.owner_id
    order by pa.created_at desc
    limit 40
  ) pg;

  select coalesce(jsonb_agg(row_to_json(po) order by po.created_at desc), '[]'::jsonb)
  into v_payment_orders
  from (
    select o.id, o.user_id, pf.handle as user_handle, o.provider, o.purpose,
           o.amount_cents, o.currency, o.stars_amount, o.status, o.created_at
    from public.payment_orders o
    left join public.profiles pf on pf.id = o.user_id
    order by o.created_at desc
    limit 40
  ) po;

  select coalesce(jsonb_agg(row_to_json(gc) order by gc.stars_cost asc), '[]'::jsonb)
  into v_gift_catalog
  from (
    select id, name, stars_cost, tier, total_edition, remaining_stock, accent_color
    from public.gift_catalog
    order by stars_cost asc
  ) gc;

  select coalesce(jsonb_agg(row_to_json(rp) order by rp.created_at desc), '[]'::jsonb)
  into v_recent_posts
  from (
    select ps.id, ps.author_type, ps.author_id, ps.author_user_id,
           coalesce(pg.name, pf.full_name, 'مستخدم') as author_name,
           coalesce(pg.handle, pf.handle, 'user') as author_handle,
           ps.kind, left(ps.body, 220) as body_preview,
           coalesce(ps.media_urls[1], '') as media_preview,
           ps.likes_count, ps.comments_count, coalesce(ps.is_removed, false) as is_removed,
           ps.created_at
    from public.posts ps
    left join public.profiles pf on pf.id = ps.author_user_id
    left join public.pages pg on ps.author_type = 'page' and pg.id = ps.author_id
    order by ps.created_at desc
    limit 30
  ) rp;

  select coalesce(jsonb_agg(row_to_json(dm) order by dm.day_date asc), '[]'::jsonb)
  into v_daily_metrics
  from (
    select to_char(d.day_date, 'MM-DD') as day_label,
           d.day_date,
           (select count(*) from public.profiles pr where pr.created_at::date = d.day_date) as users_count,
           (select count(*) from public.posts po where po.created_at::date = d.day_date) as posts_count,
           (select count(*) from public.ad_verified_views av where av.created_at::date = d.day_date) as views_count,
           coalesce((select sum(av.reward_cents) from public.ad_verified_views av where av.created_at::date = d.day_date), 0) as reward_cents
    from generate_series(current_date - interval '6 days', current_date, interval '1 day') as d(day_date)
  ) dm;

  return jsonb_build_object(
    'treasury', coalesce(v_treasury, jsonb_build_object('platform_revenue_cents', 0, 'total_verified_views', 0, 'total_blocked_bots', 0)),
    'counts', jsonb_build_object(
      'users', (select count(*) from public.profiles),
      'pages', (select count(*) from public.pages),
      'posts', (select count(*) from public.posts where coalesce(is_removed, false) = false),
      'open_reports', (select count(*) from public.content_reports where status = 'open'),
      'pending_payouts', (select count(*) from public.payout_requests where status = 'pending'),
      'pending_verifications', (select count(*) from public.verification_requests where status = 'pending'),
      'active_campaigns', (select count(*) from public.ad_campaigns where status = 'active'),
      'paid_orders_cents', coalesce((select sum(amount_cents) from public.payment_orders where status = 'paid' and currency = 'USD'), 0)
    ),
    'campaigns', v_campaigns,
    'payouts', v_payouts,
    'reports', v_reports,
    'verifications', v_verifications,
    'audit_logs', v_audit_logs,
    'recent_users', v_recent_users,
    'pages', v_pages,
    'payment_orders', v_payment_orders,
    'gift_catalog', v_gift_catalog,
    'recent_posts', v_recent_posts,
    'platform_settings', coalesce(v_platform_settings, jsonb_build_object('creator_share_pct', 50, 'viewer_share_pct', 15, 'platform_share_pct', 35, 'stars_conversion_bonus_pct', 20, 'min_payout_cents', 1000, 'maintenance_mode', false, 'broadcast_banner', '')),
    'daily_metrics', v_daily_metrics
  );
end;
$$;

-- 3. New Admin v2 Control RPCs
create or replace function public.admin_manage_user(
  p_user_id uuid,
  p_action text,
  p_value text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_caller_role text;
  v_target public.profiles%rowtype;
  v_next_suspended boolean;
  v_next_verified boolean;
begin
  if not public.is_platform_admin(v_uid) then
    raise exception 'Admin access required';
  end if;

  select platform_role into v_caller_role from public.profiles where id = v_uid;
  select * into v_target from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'User not found';
  end if;

  perform set_config('app.admin_override', 'true', true);

  if p_action = 'toggle_suspend' then
    if v_target.platform_role = 'super_admin' then
      raise exception 'Cannot suspend a super_admin account';
    end if;
    v_next_suspended := not coalesce(v_target.is_suspended, false);
    update public.profiles set is_suspended = v_next_suspended where id = p_user_id;
    insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
    values (v_uid, 'toggle_suspend', 'profile', p_user_id::text, jsonb_build_object('is_suspended', v_next_suspended));
    return jsonb_build_object('ok', true, 'is_suspended', v_next_suspended);

  elsif p_action = 'toggle_verified' then
    v_next_verified := not coalesce(v_target.verified, false);
    update public.profiles set verified = v_next_verified where id = p_user_id;
    insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
    values (v_uid, 'toggle_verified', 'profile', p_user_id::text, jsonb_build_object('verified', v_next_verified));
    return jsonb_build_object('ok', true, 'verified', v_next_verified);

  elsif p_action = 'set_role' then
    if v_caller_role <> 'super_admin' then
      raise exception 'Only super_admin can modify platform roles';
    end if;
    if p_value not in ('user', 'moderator', 'super_admin') then
      raise exception 'Invalid role';
    end if;
    if p_user_id = v_uid and p_value <> 'super_admin' then
      raise exception 'Cannot demote your own super_admin account';
    end if;
    update public.profiles set platform_role = p_value where id = p_user_id;
    insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
    values (v_uid, 'set_platform_role', 'profile', p_user_id::text, jsonb_build_object('role', p_value));
    return jsonb_build_object('ok', true, 'role', p_value);
  else
    raise exception 'Invalid user action';
  end if;
end;
$$;

create or replace function public.admin_moderate_post(
  p_post_id uuid,
  p_removed boolean,
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if not public.is_platform_admin(v_uid) then
    raise exception 'Admin access required';
  end if;

  update public.posts
  set is_removed = p_removed
  where id = p_post_id;

  if not found then
    raise exception 'Post not found';
  end if;

  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
  values (
    v_uid,
    case when p_removed then 'hide_post' else 'restore_post' end,
    'post',
    p_post_id::text,
    jsonb_build_object('is_removed', p_removed, 'note', coalesce(p_note, ''))
  );

  return jsonb_build_object('ok', true, 'post_id', p_post_id, 'is_removed', p_removed);
end;
$$;

create or replace function public.admin_update_platform_settings(
  p_creator_share_pct int,
  p_stars_bonus_pct int,
  p_min_payout_cents int,
  p_maintenance_mode boolean,
  p_broadcast_banner text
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

  v_platform_pct := 100 - 15 - p_creator_share_pct;

  update public.platform_settings
  set creator_share_pct = p_creator_share_pct,
      viewer_share_pct = 15,
      platform_share_pct = v_platform_pct,
      stars_conversion_bonus_pct = p_stars_bonus_pct,
      min_payout_cents = p_min_payout_cents,
      maintenance_mode = p_maintenance_mode,
      broadcast_banner = left(trim(coalesce(p_broadcast_banner, '')), 220)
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
      'maintenance_mode', p_maintenance_mode
    )
  );

  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.admin_upsert_gift(
  p_id text,
  p_name text,
  p_stars_cost bigint,
  p_tier text,
  p_total_edition int default null,
  p_remaining_stock int default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean_id text := lower(regexp_replace(trim(p_id), '[^a-z0-9\-]', '-', 'g'));
begin
  if not public.is_platform_admin(v_uid) then
    raise exception 'Admin access required';
  end if;

  if length(v_clean_id) < 3 or length(trim(p_name)) < 2 or p_stars_cost <= 0 then
    raise exception 'Invalid gift parameters';
  end if;
  if p_tier not in ('classic', 'limited', 'premium') then
    raise exception 'Invalid gift tier';
  end if;

  insert into public.gift_catalog (id, name, stars_cost, tier, total_edition, remaining_stock)
  values (v_clean_id, trim(p_name), p_stars_cost, p_tier, p_total_edition, p_remaining_stock)
  on conflict (id) do update
  set name = excluded.name,
      stars_cost = excluded.stars_cost,
      tier = excluded.tier,
      total_edition = excluded.total_edition,
      remaining_stock = excluded.remaining_stock;

  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
  values (v_uid, 'upsert_gift', 'gift_catalog', v_clean_id, jsonb_build_object('stars_cost', p_stars_cost, 'tier', p_tier));

  return jsonb_build_object('ok', true, 'gift_id', v_clean_id);
end;
$$;

-- 4. Lock Down New RPCs From anon/public
revoke execute on function public.admin_manage_user(uuid, text, text) from anon, public;
grant execute on function public.admin_manage_user(uuid, text, text) to authenticated;

revoke execute on function public.admin_moderate_post(uuid, boolean, text) from anon, public;
grant execute on function public.admin_moderate_post(uuid, boolean, text) to authenticated;

revoke execute on function public.admin_update_platform_settings(int, int, int, boolean, text) from anon, public;
grant execute on function public.admin_update_platform_settings(int, int, int, boolean, text) to authenticated;

revoke execute on function public.admin_upsert_gift(text, text, bigint, text, int, int) from anon, public;
grant execute on function public.admin_upsert_gift(text, text, bigint, text, int, int) to authenticated;
