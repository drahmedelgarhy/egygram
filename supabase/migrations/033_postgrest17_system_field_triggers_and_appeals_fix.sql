-- ============================================================================
-- 033_postgrest17_system_field_triggers_and_appeals_fix.sql
-- 1) Upgrades all 11 system-field protection triggers from legacy PostgREST v9
--    current_setting('request.jwt.claim.role', true) (which returns NULL in
--    PostgREST 17.1) to current_user in ('authenticated', 'anon'), blocking
--    100% of direct client REST tampering on balances, prices, statuses,
--    metrics, verified badges, and platform_role while allowing SECURITY
--    DEFINER RPCs and counter triggers to operate seamlessly.
-- 2) Fixes ad_appeals column references (reviewer_note, reviewer_id,
--    resolved_at) in admin_resolve_ad_appeal and admin_get_ads_moderation_queue.
-- ============================================================================

create or replace function public.protect_ad_account_system_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon')
     and coalesce(current_setting('app.admin_override', true), '') <> 'true' then
    if tg_op = 'INSERT' then
      new.ad_balance_cents := 0;
      new.escrow_reserved_cents := 0;
      new.status := 'active';
      new.restriction_reason := '';
    elsif tg_op = 'UPDATE' then
      new.owner_user_id := old.owner_user_id;
      new.account_code := old.account_code;
      new.ad_balance_cents := old.ad_balance_cents;
      new.escrow_reserved_cents := old.escrow_reserved_cents;
      new.opportunity_score := old.opportunity_score;
      new.status := old.status;
      new.restriction_reason := old.restriction_reason;
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.protect_ad_campaign_system_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon')
     and coalesce(current_setting('app.admin_override', true), '') <> 'true' then
    if tg_op = 'INSERT' then
      new.spent_cents := 0;
      new.spent_micro_usd := 0;
      new.escrow_reserved_cents := 0;
      new.human_views_count := 0;
      new.blocked_bots_count := 0;
      new.clicks_count := 0;
      new.leads_count := 0;
      new.conversions_count := 0;
      new.conversions_value_cents := 0;
      new.reach_count := 0;
      if new.status not in ('draft') then
        new.status := 'draft';
      end if;
    elsif tg_op = 'UPDATE' then
      new.advertiser_user_id := old.advertiser_user_id;
      new.ad_account_id := old.ad_account_id;
      new.advertiser_type := old.advertiser_type;
      new.advertiser_id := old.advertiser_id;
      new.spent_cents := old.spent_cents;
      new.spent_micro_usd := old.spent_micro_usd;
      new.escrow_reserved_cents := old.escrow_reserved_cents;
      new.cpm_cents := old.cpm_cents;
      new.viewer_reward_cents := old.viewer_reward_cents;
      new.creator_share_pct := old.creator_share_pct;
      new.viewer_share_pct := old.viewer_share_pct;
      new.platform_share_pct := old.platform_share_pct;
      new.human_views_count := old.human_views_count;
      new.blocked_bots_count := old.blocked_bots_count;
      new.clicks_count := old.clicks_count;
      new.leads_count := old.leads_count;
      new.conversions_count := old.conversions_count;
      new.conversions_value_cents := old.conversions_value_cents;
      new.reach_count := old.reach_count;
      new.rejection_reason := old.rejection_reason;
      new.reviewed_by := old.reviewed_by;
      new.reviewed_at := old.reviewed_at;
      new.post_id := old.post_id;

      if old.status = 'active' and new.status in ('paused', 'archived') then
        null;
      elsif old.status = 'paused' and new.status in ('active', 'archived') and old.escrow_reserved_cents >= old.budget_cents and old.reviewed_at is not null then
        null;
      elsif old.status = 'draft' and new.status in ('draft', 'archived') then
        null;
      else
        new.status := old.status;
      end if;

      if old.status <> 'draft' then
        new.budget_cents := old.budget_cents;
      end if;
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.protect_ad_set_system_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon')
     and coalesce(current_setting('app.admin_override', true), '') <> 'true' then
    if tg_op = 'INSERT' then
      new.spent_cents := 0;
      new.spent_micro_usd := 0;
      new.impressions_count := 0;
      new.reach_count := 0;
      new.results_count := 0;
      new.clicks_count := 0;
      new.conversions_count := 0;
      new.conversions_value_cents := 0;
      new.delivery_note := '';
      if new.status not in ('draft', 'paused') then
        new.status := 'draft';
      end if;
    elsif tg_op = 'UPDATE' then
      new.owner_user_id := old.owner_user_id;
      new.ad_account_id := old.ad_account_id;
      new.campaign_id := old.campaign_id;
      new.spent_cents := old.spent_cents;
      new.spent_micro_usd := old.spent_micro_usd;
      new.impressions_count := old.impressions_count;
      new.reach_count := old.reach_count;
      new.results_count := old.results_count;
      new.clicks_count := old.clicks_count;
      new.conversions_count := old.conversions_count;
      new.conversions_value_cents := old.conversions_value_cents;
      new.delivery_note := old.delivery_note;
      if old.status in ('active', 'paused') and new.status in ('active', 'paused', 'archived') then
        null;
      elsif old.status = 'draft' and new.status in ('draft', 'archived') then
        null;
      else
        new.status := old.status;
      end if;
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.protect_ad_creative_system_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon')
     and coalesce(current_setting('app.admin_override', true), '') <> 'true' then
    if tg_op = 'INSERT' then
      new.spent_cents := 0;
      new.spent_micro_usd := 0;
      new.impressions_count := 0;
      new.reach_count := 0;
      new.clicks_count := 0;
      new.results_count := 0;
      new.conversions_count := 0;
      new.conversions_value_cents := 0;
      new.delivery_note := '';
      if new.status not in ('draft', 'paused') then
        new.status := 'draft';
      end if;
    elsif tg_op = 'UPDATE' then
      new.owner_user_id := old.owner_user_id;
      new.ad_account_id := old.ad_account_id;
      new.campaign_id := old.campaign_id;
      new.ad_set_id := old.ad_set_id;
      new.spent_cents := old.spent_cents;
      new.spent_micro_usd := old.spent_micro_usd;
      new.impressions_count := old.impressions_count;
      new.reach_count := old.reach_count;
      new.clicks_count := old.clicks_count;
      new.results_count := old.results_count;
      new.conversions_count := old.conversions_count;
      new.conversions_value_cents := old.conversions_value_cents;
      new.delivery_note := old.delivery_note;
      if old.status in ('active', 'paused') and new.status in ('active', 'paused', 'archived') then
        null;
      elsif old.status = 'draft' and new.status in ('draft', 'archived') then
        null;
      else
        new.status := old.status;
      end if;
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.protect_ad_pixel_system_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon')
     and coalesce(current_setting('app.admin_override', true), '') <> 'true' then
    if tg_op = 'INSERT' then
      new.events_count := 0;
      new.last_event_at := null;
    elsif tg_op = 'UPDATE' then
      new.owner_user_id := old.owner_user_id;
      new.ad_account_id := old.ad_account_id;
      new.pixel_code := old.pixel_code;
      new.events_count := old.events_count;
      new.last_event_at := old.last_event_at;
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.protect_ad_payment_method_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon')
     and coalesce(current_setting('app.admin_override', true), '') <> 'true' then
    if tg_op = 'INSERT' then
      new.status := 'pending';
      new.provider_token_ref := '';
    elsif tg_op = 'UPDATE' then
      new.owner_user_id := old.owner_user_id;
      new.ad_account_id := old.ad_account_id;
      new.method_type := old.method_type;
      new.last4 := old.last4;
      new.gateway_provider := old.gateway_provider;
      new.provider_token_ref := old.provider_token_ref;
      if new.status <> 'removed' then
        new.status := old.status;
      end if;
    end if;
  end if;
  return new;
end;
$$;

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

  if current_user in ('authenticated', 'anon')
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

  if current_user in ('authenticated', 'anon')
     and coalesce(current_setting('app.admin_override', true), '') <> 'true' then
    new.owner_id := old.owner_id;
    new.verified := old.verified;
    new.followers_count := old.followers_count;
    new.posts_count := old.posts_count;
  end if;

  return new;
end;
$$;

create or replace function public.protect_post_system_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon')
     and coalesce(current_setting('app.admin_override', true), '') <> 'true' then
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

create or replace function public.protect_notification_columns()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon')
     and coalesce(current_setting('app.admin_override', true), '') <> 'true' then
    new.recipient_id := old.recipient_id;
    new.actor_id := old.actor_id;
    new.kind := old.kind;
    new.entity_type := old.entity_type;
    new.entity_id := old.entity_id;
    new.title := old.title;
    new.body := old.body;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

create or replace function public.protect_thread_member_system_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('authenticated', 'anon')
     and coalesce(current_setting('app.admin_override', true), '') <> 'true' then
    new.thread_id := old.thread_id;
    new.user_id := old.user_id;
    new.role := old.role;
  end if;
  return new;
end;
$$;

-- Fix ad_appeals column names in admin_resolve_ad_appeal & admin_get_ads_moderation_queue
create or replace function public.admin_resolve_ad_appeal(
  p_appeal_id uuid,
  p_decision text,
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_ap public.ad_appeals%rowtype;
  v_status text := case when p_decision = 'approved' then 'approved' else 'rejected' end;
begin
  if not public.is_platform_admin(v_uid) then
    raise exception 'ADMIN_ACCESS_REQUIRED';
  end if;

  perform set_config('app.admin_override', 'true', true);

  select * into v_ap from public.ad_appeals where id = p_appeal_id for update;
  if not found then
    raise exception 'APPEAL_NOT_FOUND';
  end if;

  update public.ad_appeals
  set status = v_status,
      reviewer_note = trim(coalesce(p_note, '')),
      reviewer_id = v_uid,
      resolved_at = now()
  where id = p_appeal_id;

  if v_status = 'approved' then
    update public.ad_campaigns
    set status = 'draft',
        rejection_reason = '',
        moderation_notes = 'تم قبول الطعن — يمكنك إعادة إرسال الحملة للمراجعة وتفعيلها.'
    where id = v_ap.campaign_id and status = 'rejected';
  end if;

  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
  values (v_uid, 'resolve_ad_appeal_' || v_status, 'ad_appeal', p_appeal_id::text, jsonb_build_object('campaign_id', v_ap.campaign_id, 'note', p_note));

  return jsonb_build_object('ok', true, 'status', v_status);
end;
$$;

create or replace function public.admin_get_ads_moderation_queue()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_campaigns jsonb;
  v_appeals jsonb;
  v_accounts jsonb;
  v_decisions jsonb;
begin
  if not public.is_platform_admin(v_uid) then
    raise exception 'ADMIN_ACCESS_REQUIRED';
  end if;

  select coalesce(jsonb_agg(row_to_json(c) order by (c.status = 'pending_review') desc, c.created_at desc), '[]'::jsonb)
  into v_campaigns
  from (
    select
      camp.id,
      camp.ad_account_id,
      camp.advertiser_user_id,
      camp.advertiser_name,
      camp.advertiser_handle,
      camp.title,
      camp.ad_text,
      camp.image_url,
      camp.brand_domain,
      camp.cta_label,
      camp.campaign_goal,
      camp.budget_type,
      camp.budget_cents,
      camp.escrow_reserved_cents,
      camp.spent_micro_usd,
      camp.human_views_count,
      camp.reach_count,
      camp.clicks_count,
      camp.conversions_count,
      camp.status,
      camp.policy_flags,
      camp.rejection_reason,
      camp.moderation_notes,
      camp.destination_url,
      camp.placements,
      camp.target_countries,
      camp.created_at,
      camp.reviewed_at,
      acc.account_code,
      acc.business_name,
      acc.status as account_status,
      cr.format as creative_format,
      cr.headline as creative_headline,
      cr.media_urls as creative_media_urls
    from public.ad_campaigns camp
    left join public.ad_accounts acc on acc.id = camp.ad_account_id
    left join lateral (
      select format, headline, media_urls
      from public.ad_creatives
      where campaign_id = camp.id
      order by created_at asc
      limit 1
    ) cr on true
    limit 150
  ) c;

  select coalesce(jsonb_agg(row_to_json(ap) order by (ap.status = 'pending') desc, ap.created_at desc), '[]'::jsonb)
  into v_appeals
  from (
    select
      a.id,
      a.campaign_id,
      a.ad_account_id,
      a.submitted_by,
      a.appeal_reason,
      a.status,
      a.reviewer_note as resolution_note,
      a.created_at,
      a.resolved_at as reviewed_at,
      c.title as campaign_title,
      c.rejection_reason as campaign_rejection_reason,
      acc.account_code,
      acc.business_name
    from public.ad_appeals a
    left join public.ad_campaigns c on c.id = a.campaign_id
    left join public.ad_accounts acc on acc.id = a.ad_account_id
    limit 100
  ) ap;

  select coalesce(jsonb_agg(row_to_json(ac) order by ac.created_at desc), '[]'::jsonb)
  into v_accounts
  from (
    select
      id, owner_user_id, account_code, business_name, country_code, currency,
      ad_balance_cents, escrow_reserved_cents, spend_cap_cents, status,
      restriction_reason, terms_accepted_at, created_at
    from public.ad_accounts
    limit 100
  ) ac;

  select coalesce(jsonb_agg(row_to_json(dc) order by dc.created_at desc), '[]'::jsonb)
  into v_decisions
  from (
    select
      d.id, d.campaign_id, d.ad_account_id, d.reviewer_id, d.is_automated,
      d.decision, d.reason_code, d.note, d.policy_flags, d.created_at,
      c.title as campaign_title
    from public.ad_moderation_decisions d
    left join public.ad_campaigns c on c.id = d.campaign_id
    limit 100
  ) dc;

  return jsonb_build_object(
    'campaigns', v_campaigns,
    'appeals', v_appeals,
    'ad_accounts', v_accounts,
    'decisions', v_decisions
  );
end;
$$;
