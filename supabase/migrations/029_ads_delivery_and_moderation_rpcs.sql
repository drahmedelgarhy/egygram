-- Egygram v21 (029): Ads Moderation, Appeals, Targeting Estimator, Multi-Placement Auction Delivery Engine & Server-Only Event Settlement

-- 1. Full Server Moderation, Rejection Reasons, Escrow Release, Appeals & Account Restrictions
create or replace function public.admin_moderate_ad_campaign(
  p_campaign_id uuid,
  p_decision text,
  p_reason_code text default '',
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_camp public.ad_campaigns%rowtype;
  v_acc public.ad_accounts%rowtype;
  v_next_status text;
  v_spent_ceil bigint;
  v_refund bigint := 0;
  v_op_key text;
begin
  if not public.is_platform_admin(v_uid) then
    raise exception 'ADMIN_ACCESS_REQUIRED';
  end if;

  if p_decision = 'approve' then
    v_next_status := 'active';
  elsif p_decision in ('pause', 'suspend') then
    v_next_status := 'paused';
  elsif p_decision = 'reject' then
    v_next_status := 'rejected';
  elsif p_decision = 'request_changes' then
    v_next_status := 'draft';
  else
    raise exception 'INVALID_MODERATION_DECISION';
  end if;

  perform set_config('app.admin_override', 'true', true);

  select * into v_camp from public.ad_campaigns where id = p_campaign_id for update;
  if not found then
    raise exception 'CAMPAIGN_NOT_FOUND';
  end if;

  if v_next_status = 'active' and v_camp.escrow_reserved_cents < v_camp.budget_cents then
    raise exception 'CANNOT_APPROVE_UNFUNDED_CAMPAIGN';
  end if;

  if v_next_status in ('rejected', 'draft') and v_camp.ad_account_id is not null then
    v_spent_ceil := ceil(v_camp.spent_micro_usd / 10000.0)::bigint;
    v_refund := greatest(0, v_camp.escrow_reserved_cents - v_spent_ceil);
    if v_refund > 0 then
      select * into v_acc from public.ad_accounts where id = v_camp.ad_account_id for update;
      if found then
        update public.ad_accounts
        set ad_balance_cents = ad_balance_cents + v_refund,
            escrow_reserved_cents = greatest(0, escrow_reserved_cents - v_refund)
        where id = v_acc.id
        returning * into v_acc;

        v_op_key := 'mod_refund:' || v_camp.id::text || ':' || extract(epoch from clock_timestamp())::text;
        insert into public.ad_wallet_transactions (
          ad_account_id, owner_user_id, tx_type, amount_cents, amount_micro_usd,
          balance_after_cents, escrow_after_cents, currency, reference_type, reference_id,
          idempotency_key, description, actor_user_id
        )
        values (
          v_acc.id, v_acc.owner_user_id, 'release', v_refund, v_refund * 10000,
          v_acc.ad_balance_cents, v_acc.escrow_reserved_cents, v_acc.currency,
          'ad_moderation', v_camp.id::text, v_op_key,
          'إرجاع الميزانية المحجوزة بعد قرار المراجعة (' || p_decision || ')', v_uid
        );
      end if;
    end if;
  end if;

  update public.ad_campaigns
  set status = v_next_status,
      escrow_reserved_cents = case when v_refund > 0 then escrow_reserved_cents - v_refund else escrow_reserved_cents end,
      rejection_reason = case when v_next_status = 'rejected' then coalesce(nullif(trim(p_note), ''), nullif(trim(p_reason_code), ''), 'مخالفة سياسات الإعلانات') else '' end,
      moderation_notes = trim(coalesce(p_note, '')),
      reviewed_by = v_uid,
      reviewed_at = now()
  where id = v_camp.id;

  update public.ad_sets set status = v_next_status where campaign_id = v_camp.id;
  update public.ad_creatives set status = v_next_status where campaign_id = v_camp.id;

  insert into public.ad_moderation_decisions (campaign_id, ad_account_id, reviewer_id, is_automated, decision, reason_code, note)
  values (
    v_camp.id, v_camp.ad_account_id, v_uid, false,
    case when p_decision = 'pause' then 'suspend' else p_decision end,
    coalesce(p_reason_code, ''), coalesce(p_note, '')
  );

  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
  values (
    v_uid, 'moderate_ad_campaign_' || p_decision, 'ad_campaign', v_camp.id::text,
    jsonb_build_object('status', v_next_status, 'reason_code', p_reason_code, 'note', p_note, 'refunded_cents', v_refund)
  );

  return jsonb_build_object('ok', true, 'campaign_id', v_camp.id, 'status', v_next_status, 'refunded_cents', v_refund);
end;
$$;

create or replace function public.admin_review_campaign(
  p_campaign_id uuid,
  p_decision text,
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  return public.admin_moderate_ad_campaign(p_campaign_id, p_decision, p_decision, p_note);
end;
$$;

create or replace function public.submit_ad_campaign_appeal(
  p_campaign_id uuid,
  p_appeal_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_camp public.ad_campaigns%rowtype;
  v_appeal_id uuid;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  if length(trim(coalesce(p_appeal_reason, ''))) < 10 then
    raise exception 'APPEAL_REASON_TOO_SHORT';
  end if;

  select * into v_camp from public.ad_campaigns where id = p_campaign_id;
  if not found or v_camp.ad_account_id is null then
    raise exception 'CAMPAIGN_NOT_FOUND';
  end if;
  if not public.can_write_ad_campaigns(v_camp.ad_account_id, v_uid) and v_camp.advertiser_user_id <> v_uid then
    raise exception 'FORBIDDEN_APPEAL';
  end if;

  insert into public.ad_appeals (campaign_id, ad_account_id, submitted_by, appeal_reason)
  values (v_camp.id, v_camp.ad_account_id, v_uid, trim(p_appeal_reason))
  returning id into v_appeal_id;

  insert into public.ad_audit_logs (ad_account_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata)
  values (v_camp.ad_account_id, v_uid, 'advertiser', 'submit_appeal', 'ad_appeal', v_appeal_id::text, jsonb_build_object('campaign_id', v_camp.id));

  return jsonb_build_object('ok', true, 'appeal_id', v_appeal_id);
end;
$$;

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
      resolution_note = trim(coalesce(p_note, '')),
      reviewed_by = v_uid,
      reviewed_at = now()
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

create or replace function public.admin_set_ad_account_restriction(
  p_ad_account_id uuid,
  p_status text,
  p_reason text default ''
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
    raise exception 'ADMIN_ACCESS_REQUIRED';
  end if;
  if p_status not in ('active', 'paused', 'restricted') then
    raise exception 'INVALID_ACCOUNT_STATUS';
  end if;

  perform set_config('app.admin_override', 'true', true);

  update public.ad_accounts
  set status = p_status,
      restriction_reason = case when p_status = 'restricted' then coalesce(nullif(trim(p_reason), ''), 'مخالفة سياسات المنصة الإعلانية') else '' end
  where id = p_ad_account_id;

  if p_status = 'restricted' then
    update public.ad_campaigns set status = 'paused' where ad_account_id = p_ad_account_id and status = 'active';
    update public.ad_sets set status = 'paused' where ad_account_id = p_ad_account_id and status = 'active';
    update public.ad_creatives set status = 'paused' where ad_account_id = p_ad_account_id and status = 'active';
  end if;

  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
  values (v_uid, 'set_ad_account_' || p_status, 'ad_account', p_ad_account_id::text, jsonb_build_object('reason', p_reason));

  return jsonb_build_object('ok', true, 'status', p_status);
end;
$$;

-- 2. Real Audience Estimator & Safe Public Render Metadata Projection
create or replace function public.estimate_target_audience_size(
  p_countries text[] default array['EG']::text[],
  p_cities text[] default '{}'::text[],
  p_age_min int default 18,
  p_age_max int default 55,
  p_gender text default 'all'
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_total_active bigint;
  v_matching bigint;
  v_consenting bigint;
  v_cur_year int := extract(year from now())::int;
  v_needs_demo boolean := (coalesce(p_gender, 'all') <> 'all' or coalesce(p_age_min, 18) > 18 or coalesce(p_age_max, 55) < 55);
begin
  select count(*) into v_total_active
  from public.profiles
  where coalesce(is_suspended, false) = false and coalesce(is_deleted, false) = false;

  select
    count(*),
    count(*) filter (where personalized_ads_consent = true)
  into v_matching, v_consenting
  from public.profiles p
  where coalesce(p.is_suspended, false) = false
    and coalesce(p.is_deleted, false) = false
    and (p_countries is null or cardinality(p_countries) = 0 or p.country_code = any(p_countries))
    and (p_cities is null or cardinality(p_cities) = 0 or p.city = '' or p.city = any(p_cities))
    and (
      not v_needs_demo
      or (
        p.personalized_ads_consent = true
        and (p.birth_year is null or ((v_cur_year - p.birth_year) between greatest(18, p_age_min) and greatest(18, p_age_max)))
        and (coalesce(p_gender, 'all') = 'all' or p.gender is null or p.gender = p_gender)
      )
    );

  return jsonb_build_object(
    'total_platform_profiles', v_total_active,
    'eligible_profiles', v_matching,
    'consenting_personalized_profiles', v_consenting,
    'requires_personalization_consent', v_needs_demo
  );
end;
$$;

create or replace function public.get_public_ad_render_meta(p_campaign_ids uuid[])
returns table (
  id uuid,
  cta_label text,
  brand_domain text,
  campaign_goal text,
  destination_url text,
  app_store_url text,
  lead_form_title text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    c.id,
    c.cta_label,
    c.brand_domain,
    c.campaign_goal,
    c.destination_url,
    c.app_store_url,
    c.lead_form_title
  from public.ad_campaigns c
  where c.id = any(coalesce(p_campaign_ids, '{}'::uuid[]))
    and public.is_campaign_deliverable(c.id);
$$;

-- 3. THE HEART OF THE PLATFORM: Real Ad Delivery & Auction Engine
create or replace function public.serve_targeted_ads(
  p_placement text default 'feed',
  p_country text default 'EG',
  p_city text default '',
  p_device text default 'desktop',
  p_limit int default 2,
  p_include_self_for_test boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_viewer public.profiles%rowtype;
  v_has_viewer boolean := false;
  v_viewer_age int := null;
  v_age_bucket text := 'unknown';
  v_viewer_gender text := 'unknown';
  v_clean_place text := case when p_placement in ('feed', 'stories', 'reels', 'explore', 'channels', 'groups') then p_placement else 'feed' end;
  v_clean_device text := case when p_device in ('mobile', 'desktop', 'tablet') then p_device else 'desktop' end;
  v_clean_country text := upper(coalesce(nullif(trim(p_country), ''), 'EG'));
  v_clean_city text := trim(coalesce(p_city, ''));
  v_cfg public.platform_pricing_config%rowtype;
  v_rec record;
  v_token_id uuid;
  v_token_secret text;
  v_results jsonb := '[]'::jsonb;
  v_imp_cost_micro bigint;
  v_click_cost_micro bigint;
begin
  if v_uid is not null then
    select * into v_viewer from public.profiles where id = v_uid;
    if found then
      v_has_viewer := true;
      v_clean_country := coalesce(nullif(trim(v_viewer.country_code), ''), v_clean_country);
      v_clean_city := coalesce(nullif(trim(v_viewer.city), ''), v_clean_city);
      if v_viewer.birth_year is not null then
        v_viewer_age := extract(year from now())::int - v_viewer.birth_year;
        v_age_bucket := case
          when v_viewer_age < 18 then 'under_18'
          when v_viewer_age between 18 and 24 then '18-24'
          when v_viewer_age between 25 and 34 then '25-34'
          when v_viewer_age between 35 and 44 then '35-44'
          else '45+'
        end;
      end if;
      v_viewer_gender := coalesce(v_viewer.gender, 'unknown');
    end if;
  end if;

  select * into v_cfg from public.platform_pricing_config where id = 'global';

  for v_rec in
    with today_spend as (
      select campaign_id, ad_set_id, coalesce(sum(spent_micro_usd), 0) as today_micro
      from public.ad_daily_metrics
      where metric_date = current_date
      group by campaign_id, ad_set_id
    ),
    account_spend as (
      select ad_account_id, coalesce(sum(spent_micro_usd), 0) as acc_spent_micro
      from public.ad_campaigns
      where ad_account_id is not null
      group by ad_account_id
    )
    select
      cr.id as creative_id,
      cr.name as creative_name,
      cr.format,
      cr.identity_name,
      cr.identity_handle,
      cr.identity_avatar,
      cr.primary_text,
      cr.headline,
      cr.description,
      cr.media_url,
      cr.media_urls,
      cr.carousel_cards,
      cr.cta_label,
      cr.destination_url,
      cr.lead_form_title,
      s.id as ad_set_id,
      s.frequency_cap_count,
      s.frequency_cap_window_hours,
      c.id as campaign_id,
      c.ad_account_id,
      c.advertiser_user_id,
      c.brand_domain,
      c.campaign_goal,
      c.cpm_cents,
      c.post_id,
      (
        greatest(100000, coalesce(nullif(c.cpm_cents, 0) * 10000, v_cfg.base_cpm_micro_usd, 1000000))
        * (1.0 + least(0.5, coalesce(cr.clicks_count, 0)::numeric / greatest(20, coalesce(cr.impressions_count, 20))))
      )::bigint as auction_score_micro
    from public.ad_creatives cr
    join public.ad_sets s on s.id = cr.ad_set_id
    join public.ad_campaigns c on c.id = cr.campaign_id
    join public.ad_accounts a on a.id = c.ad_account_id
    join public.profiles adv on adv.id = c.advertiser_user_id
    left join public.ad_audiences aud on aud.id = s.audience_id
    left join today_spend ts on ts.campaign_id = c.id and ts.ad_set_id = s.id
    left join account_spend acs on acs.ad_account_id = a.id
    where cr.status = 'active'
      and s.status = 'active'
      and c.status = 'active'
      and a.status = 'active'
      and coalesce(adv.is_suspended, false) = false
      -- Exclude self unless running inside Advertiser Placement Sandbox Test Bench
      and (
        v_uid is null
        or c.advertiser_user_id <> v_uid
        or (p_include_self_for_test = true and public.can_read_ad_account(c.ad_account_id, v_uid))
      )
      -- Schedule enforcement
      and c.start_at <= now()
      and (c.end_at is null or c.end_at > now())
      and s.schedule_start <= now()
      and (s.schedule_end is null or s.schedule_end > now())
      -- Escrow, Account Spend Cap & Intraday Budget Pacing enforcement
      and (c.escrow_reserved_cents * 10000) >= (c.spent_micro_usd + 1000)
      and (a.spend_cap_cents <= 0 or coalesce(acs.acc_spent_micro, 0) + 1000 <= (a.spend_cap_cents * 10000))
      and (
        s.budget_type <> 'daily'
        or coalesce(ts.today_micro, 0) < (greatest(c.budget_cents, s.budget_cents) * 10000)
      )
      -- Placement match
      and v_clean_place = any(s.placements)
      -- Device match
      and (cardinality(s.device_types) = 0 or v_clean_device = any(s.device_types))
      and (aud.id is null or cardinality(aud.device_types) = 0 or v_clean_device = any(aud.device_types))
      -- Geo, Saved Audience & Exclusion match
      and (cardinality(s.countries) = 0 or v_clean_country = any(s.countries))
      and not (v_clean_country = any(s.excluded_countries))
      and (aud.id is null or cardinality(aud.countries) = 0 or v_clean_country = any(aud.countries))
      and (aud.id is null or not (v_clean_country = any(aud.excluded_countries)))
      and (
        cardinality(s.cities) = 0
        or v_clean_city = ''
        or v_clean_city = any(s.cities)
      )
      and not exists (
        select 1 from public.ad_audiences exa
        where exa.id = any(s.excluded_audience_ids)
          and v_clean_country = any(exa.countries)
          and (cardinality(exa.cities) = 0 or (v_clean_city <> '' and v_clean_city = any(exa.cities)))
      )
      -- Privacy & Legal Demographic Consent Enforcement (Never target <18 or non-consenting users demographically!)
      and (
        (s.gender = 'all' and s.age_min <= 18 and s.age_max >= 55 and s.audience_id is null)
        or (
          v_has_viewer
          and v_viewer.personalized_ads_consent = true
          and coalesce(v_viewer_age, 25) >= 18
          and coalesce(v_viewer_age, 25) between greatest(18, coalesce(aud.age_min, s.age_min)) and least(65, coalesce(aud.age_max, s.age_max))
          and (s.gender = 'all' or v_viewer.gender is null or v_viewer.gender = s.gender)
          and (aud.id is null or aud.gender = 'all' or v_viewer.gender is null or v_viewer.gender = aud.gender)
        )
      )
      -- Frequency Capping per Viewer within Window
      and (
        v_uid is null
        or (
          select count(*)
          from public.ad_impression_log il
          where il.ad_set_id = s.id
            and il.viewer_id = v_uid
            and il.created_at >= (now() - make_interval(hours => s.frequency_cap_window_hours))
        ) < s.frequency_cap_count
      )
    order by auction_score_micro desc, cr.created_at desc
    limit greatest(1, least(coalesce(p_limit, 2), 10))
  loop
    v_imp_cost_micro := greatest(200, round(coalesce(nullif(v_rec.cpm_cents, 0) * 10000, v_cfg.base_cpm_micro_usd, 1000000) / 1000.0)::bigint);
    v_click_cost_micro := greatest(500, coalesce(v_cfg.cpc_micro_usd, 120000));

    insert into public.ad_delivery_tokens (
      ad_account_id, campaign_id, ad_set_id, creative_id, viewer_id,
      placement, country_code, device_type, age_bucket, gender,
      clearing_cpm_micro_usd, impression_cost_micro_usd, click_cost_micro_usd
    )
    values (
      v_rec.ad_account_id, v_rec.campaign_id, v_rec.ad_set_id, v_rec.creative_id, v_uid,
      v_clean_place, v_clean_country, v_clean_device, v_age_bucket, v_viewer_gender,
      v_imp_cost_micro * 1000, v_imp_cost_micro, v_click_cost_micro
    )
    returning id, token_secret into v_token_id, v_token_secret;

    v_results := v_results || jsonb_build_array(
      jsonb_build_object(
        'deliveryTokenId', v_token_id,
        'deliveryTokenSecret', v_token_secret,
        'campaignId', v_rec.campaign_id,
        'adSetId', v_rec.ad_set_id,
        'creativeId', v_rec.creative_id,
        'postId', v_rec.post_id,
        'placement', v_clean_place,
        'format', v_rec.format,
        'identityName', v_rec.identity_name,
        'identityHandle', v_rec.identity_handle,
        'identityAvatar', v_rec.identity_avatar,
        'primaryText', v_rec.primary_text,
        'headline', v_rec.headline,
        'description', v_rec.description,
        'mediaUrl', v_rec.media_url,
        'mediaUrls', to_jsonb(v_rec.media_urls),
        'carouselCards', v_rec.carousel_cards,
        'ctaLabel', v_rec.cta_label,
        'brandDomain', v_rec.brand_domain,
        'campaignGoal', v_rec.campaign_goal,
        'destinationUrl', v_rec.destination_url,
        'leadFormTitle', v_rec.lead_form_title
      )
    );
  end loop;

  return v_results;
end;
$$;

-- 4. Server-Only Verified Ad Impression & Click Settlement RPC (service_role ONLY!)
create or replace function public.settle_ad_delivery_event_service(
  p_token_id uuid,
  p_token_secret text,
  p_viewer_id uuid,
  p_event_type text,
  p_ip_hash text default '',
  p_ua_hash text default '',
  p_allow_sandbox_self boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tok public.ad_delivery_tokens%rowtype;
  v_camp public.ad_campaigns%rowtype;
  v_acc public.ad_accounts%rowtype;
  v_cfg public.platform_pricing_config%rowtype;
  v_dwell_ms int;
  v_cost_micro bigint;
  v_viewer_micro bigint := 0;
  v_creator_micro bigint := 0;
  v_platform_micro bigint := 0;
  v_viewer_key text;
  v_new_reach int := 0;
  v_day_key text := to_char(now() at time zone 'utc', 'YYYY-MM-DD');
  v_recent_ip_events int;
  v_acc_total_spent bigint;
  v_next_camp_spent_micro bigint;
  v_exhausted boolean := false;
begin
  if p_event_type not in ('impression', 'click') then
    return jsonb_build_object('ok', false, 'reason', 'INVALID_EVENT_TYPE');
  end if;

  perform set_config('app.admin_override', 'true', true);

  select * into v_tok
  from public.ad_delivery_tokens
  where id = p_token_id
  for update;

  if not found or v_tok.token_secret <> coalesce(p_token_secret, '') then
    return jsonb_build_object('ok', false, 'reason', 'INVALID_DELIVERY_TOKEN');
  end if;

  if v_tok.expires_at < now() then
    return jsonb_build_object('ok', false, 'reason', 'TOKEN_EXPIRED');
  end if;

  if v_tok.viewer_id is not null and p_viewer_id is distinct from v_tok.viewer_id then
    return jsonb_build_object('ok', false, 'reason', 'TOKEN_VIEWER_MISMATCH');
  end if;

  v_dwell_ms := greatest(0, floor(extract(epoch from (now() - v_tok.issued_at)) * 1000)::int);
  if p_event_type = 'impression' and v_dwell_ms < 1000 then
    return jsonb_build_object('ok', false, 'reason', 'DWELL_TOO_SHORT', 'dwell_ms', v_dwell_ms);
  end if;
  if p_event_type = 'click' and v_dwell_ms < 250 then
    return jsonb_build_object('ok', false, 'reason', 'CLICK_TOO_FAST_BOT', 'dwell_ms', v_dwell_ms);
  end if;

  if p_event_type = 'impression' and v_tok.impression_at is not null then
    return jsonb_build_object('ok', true, 'deduplicated', true, 'reason', 'IMPRESSION_ALREADY_RECORDED');
  end if;
  if p_event_type = 'click' and v_tok.click_at is not null then
    return jsonb_build_object('ok', true, 'deduplicated', true, 'reason', 'CLICK_ALREADY_RECORDED');
  end if;

  if length(coalesce(p_ip_hash, '')) > 6 then
    select count(*) into v_recent_ip_events
    from public.ad_delivery_tokens
    where ip_hash = p_ip_hash
      and coalesce(impression_at, click_at) >= (now() - interval '1 minute');
    if v_recent_ip_events >= 40 then
      update public.ad_delivery_tokens set invalid_traffic_reason = 'IP_RATE_LIMIT' where id = v_tok.id;
      update public.ad_campaigns set blocked_bots_count = blocked_bots_count + 1 where id = v_tok.campaign_id;
      return jsonb_build_object('ok', false, 'reason', 'INVALID_TRAFFIC_RATE_LIMIT');
    end if;
  end if;

  select * into v_acc from public.ad_accounts where id = v_tok.ad_account_id for update;
  if not found or v_acc.status <> 'active' then
    return jsonb_build_object('ok', false, 'reason', 'AD_ACCOUNT_NOT_ACTIVE');
  end if;

  select * into v_camp from public.ad_campaigns where id = v_tok.campaign_id for update;
  if not found or v_camp.status <> 'active' then
    return jsonb_build_object('ok', false, 'reason', 'CAMPAIGN_NOT_ACTIVE');
  end if;

  if p_viewer_id is not null and p_viewer_id = v_camp.advertiser_user_id and not p_allow_sandbox_self then
    return jsonb_build_object('ok', false, 'reason', 'SELF_TRAFFIC_EXCLUDED');
  end if;

  v_cost_micro := case
    when p_event_type = 'click' then v_tok.click_cost_micro_usd
    else v_tok.impression_cost_micro_usd
  end;

  if v_acc.spend_cap_cents > 0 then
    select coalesce(sum(spent_micro_usd), 0) into v_acc_total_spent
    from public.ad_campaigns where ad_account_id = v_acc.id;
    if v_acc_total_spent + v_cost_micro > (v_acc.spend_cap_cents * 10000) then
      return jsonb_build_object('ok', false, 'reason', 'ACCOUNT_SPEND_CAP_REACHED');
    end if;
  end if;

  if v_camp.spent_micro_usd + v_cost_micro > (v_camp.escrow_reserved_cents * 10000) then
    update public.ad_campaigns set status = 'exhausted' where id = v_camp.id;
    update public.ad_sets set status = 'exhausted' where campaign_id = v_camp.id and status = 'active';
    update public.ad_creatives set status = 'exhausted' where campaign_id = v_camp.id and status = 'active';
    return jsonb_build_object('ok', false, 'reason', 'BUDGET_EXHAUSTED');
  end if;

  if p_event_type = 'click' and p_viewer_id is not null then
    if exists (
      select 1 from public.ad_click_log
      where campaign_id = v_camp.id and viewer_id = p_viewer_id and click_window_key = v_day_key
    ) then
      update public.ad_delivery_tokens set click_at = now(), invalid_traffic_reason = 'DUPLICATE_DAILY_CLICK' where id = v_tok.id;
      return jsonb_build_object('ok', true, 'deduplicated', true, 'reason', 'DUPLICATE_DAILY_CLICK_NOT_BILLED');
    end if;
  end if;

  if p_event_type = 'impression' then
    update public.ad_delivery_tokens
    set impression_at = now(), ip_hash = coalesce(p_ip_hash, ''), ua_hash = coalesce(p_ua_hash, '')
    where id = v_tok.id;

    insert into public.ad_impression_log (
      token_id, ad_account_id, campaign_id, ad_set_id, creative_id, viewer_id,
      placement, country_code, device_type, cost_micro_usd, dwell_ms
    )
    values (
      v_tok.id, v_tok.ad_account_id, v_tok.campaign_id, v_tok.ad_set_id, v_tok.creative_id, p_viewer_id,
      v_tok.placement, v_tok.country_code, v_tok.device_type, v_cost_micro, v_dwell_ms
    );

    v_viewer_key := coalesce(p_viewer_id::text, 'anon:' || coalesce(nullif(p_ip_hash, ''), v_tok.id::text));
    insert into public.ad_reach_dedup (campaign_id, ad_set_id, creative_id, viewer_key)
    values (v_tok.campaign_id, v_tok.ad_set_id, v_tok.creative_id, v_viewer_key)
    on conflict (campaign_id, viewer_key) do nothing;
    if found then
      v_new_reach := 1;
    end if;
  else
    update public.ad_delivery_tokens
    set click_at = now(), ip_hash = coalesce(nullif(ip_hash, ''), p_ip_hash), ua_hash = coalesce(nullif(ua_hash, ''), p_ua_hash)
    where id = v_tok.id;

    insert into public.ad_click_log (
      token_id, ad_account_id, campaign_id, ad_set_id, creative_id, viewer_id,
      click_window_key, placement, country_code, device_type, cost_micro_usd
    )
    values (
      v_tok.id, v_tok.ad_account_id, v_tok.campaign_id, v_tok.ad_set_id, v_tok.creative_id, p_viewer_id,
      v_day_key, v_tok.placement, v_tok.country_code, v_tok.device_type, v_cost_micro
    );
  end if;

  v_next_camp_spent_micro := v_camp.spent_micro_usd + v_cost_micro;
  v_exhausted := (v_next_camp_spent_micro + v_tok.impression_cost_micro_usd) > (v_camp.escrow_reserved_cents * 10000);

  update public.ad_campaigns
  set spent_micro_usd = v_next_camp_spent_micro,
      spent_cents = floor(v_next_camp_spent_micro / 10000.0)::bigint,
      human_views_count = human_views_count + case when p_event_type = 'impression' then 1 else 0 end,
      reach_count = reach_count + v_new_reach,
      clicks_count = clicks_count + case when p_event_type = 'click' then 1 else 0 end,
      status = case when v_exhausted then 'exhausted' else status end
  where id = v_camp.id;

  update public.ad_sets
  set spent_micro_usd = spent_micro_usd + v_cost_micro,
      spent_cents = floor((spent_micro_usd + v_cost_micro) / 10000.0)::bigint,
      impressions_count = impressions_count + case when p_event_type = 'impression' then 1 else 0 end,
      reach_count = reach_count + v_new_reach,
      clicks_count = clicks_count + case when p_event_type = 'click' then 1 else 0 end,
      results_count = results_count + case when p_event_type = 'click' then 1 else 0 end,
      status = case when v_exhausted then 'exhausted' else status end
  where id = v_tok.ad_set_id;

  update public.ad_creatives
  set spent_micro_usd = spent_micro_usd + v_cost_micro,
      spent_cents = floor((spent_micro_usd + v_cost_micro) / 10000.0)::bigint,
      impressions_count = impressions_count + case when p_event_type = 'impression' then 1 else 0 end,
      reach_count = reach_count + v_new_reach,
      clicks_count = clicks_count + case when p_event_type = 'click' then 1 else 0 end,
      results_count = results_count + case when p_event_type = 'click' then 1 else 0 end,
      status = case when v_exhausted then 'exhausted' else status end
  where id = v_tok.creative_id;

  insert into public.ad_daily_metrics (
    metric_date, ad_account_id, campaign_id, ad_set_id, creative_id,
    placement, country_code, device_type, age_bucket, gender,
    impressions, reach, clicks, spent_micro_usd
  )
  values (
    current_date, v_tok.ad_account_id, v_tok.campaign_id, v_tok.ad_set_id, v_tok.creative_id,
    v_tok.placement, v_tok.country_code, v_tok.device_type, v_tok.age_bucket, v_tok.gender,
    case when p_event_type = 'impression' then 1 else 0 end,
    v_new_reach,
    case when p_event_type = 'click' then 1 else 0 end,
    v_cost_micro
  )
  on conflict (metric_date, campaign_id, ad_set_id, creative_id, placement, country_code, device_type, age_bucket, gender)
  do update set
    impressions = public.ad_daily_metrics.impressions + excluded.impressions,
    reach = public.ad_daily_metrics.reach + excluded.reach,
    clicks = public.ad_daily_metrics.clicks + excluded.clicks,
    spent_micro_usd = public.ad_daily_metrics.spent_micro_usd + excluded.spent_micro_usd;

  select * into v_cfg from public.platform_pricing_config where id = 'global';
  if p_viewer_id is not null and p_viewer_id <> v_camp.advertiser_user_id then
    v_viewer_micro := floor(v_cost_micro * (coalesce(v_cfg.viewer_share_bps, 500) / 10000.0))::bigint;
  else
    v_viewer_micro := 0;
  end if;
  v_creator_micro := 0;
  v_platform_micro := v_cost_micro - v_viewer_micro - v_creator_micro;

  if v_viewer_micro > 0 and p_viewer_id is not null then
    insert into public.wallet_accounts (user_id, viewer_micro_usd, viewer_usd_cents)
    values (p_viewer_id, v_viewer_micro, floor(v_viewer_micro / 10000.0)::bigint)
    on conflict (user_id) do update
    set viewer_micro_usd = public.wallet_accounts.viewer_micro_usd + v_viewer_micro,
        viewer_usd_cents = floor((public.wallet_accounts.viewer_micro_usd + v_viewer_micro) / 10000.0)::bigint;

    insert into public.ledger_entries (
      account_user_id, bucket, delta_amount, delta_micro_usd, reference_type, reference_id, idempotency_key, description
    )
    values (
      p_viewer_id, 'viewer_usd', floor(v_viewer_micro / 10000.0)::bigint, v_viewer_micro,
      'ad_' || p_event_type || '_reward', v_camp.id::text,
      'ad_ev_viewer:' || v_tok.id::text || ':' || p_event_type,
      'مكافأة تفاعل موثق — ' || v_camp.advertiser_name
    )
    on conflict (idempotency_key) do nothing;
  end if;

  update public.platform_treasury
  set total_verified_views = total_verified_views + case when p_event_type = 'impression' then 1 else 0 end,
      platform_revenue_cents = platform_revenue_cents + floor(v_platform_micro / 10000.0)::bigint
  where id = 'egygram_main';

  return jsonb_build_object(
    'ok', true,
    'event_type', p_event_type,
    'cost_micro_usd', v_cost_micro,
    'viewer_reward_micro_usd', v_viewer_micro,
    'platform_micro_usd', v_platform_micro,
    'campaign_spent_micro_usd', v_next_camp_spent_micro,
    'campaign_exhausted', v_exhausted,
    'new_unique_reach', v_new_reach = 1
  );
end;
$$;

-- 5. Harden get_ranked_feed to exclude removed posts & non-deliverable ads
create or replace function public.get_ranked_feed(
  p_mood text default 'all'::text,
  p_limit integer default 15,
  p_cursor_score double precision default null::double precision,
  p_cursor_id uuid default null::uuid
)
returns table(
  id uuid, author_type text, author_id uuid, author_user_id uuid, kind text, body text,
  media_urls text[], location text, likes_count integer, comments_count integer,
  gifts_stars_total integer, campaign_id uuid, created_at timestamp with time zone,
  author_name text, author_handle text, author_avatar text, author_verified boolean,
  page_category text, liked_by_me boolean, saved_by_me boolean, rank_score double precision
)
language sql
stable
set search_path to 'public'
as $$
  with viewer as (
    select auth.uid() as uid
  ),
  scored as (
    select
      p.id,
      p.author_type,
      p.author_id,
      p.author_user_id,
      p.kind,
      p.body,
      p.media_urls,
      p.location,
      p.likes_count,
      p.comments_count,
      p.gifts_stars_total,
      p.campaign_id,
      p.created_at,
      coalesce(pg.name, pr.full_name, 'عضو Egygram') as author_name,
      coalesce(pg.handle, pr.handle, 'egygram.user') as author_handle,
      coalesce(pg.avatar_url, pr.avatar_url) as author_avatar,
      coalesce(pg.verified, pr.verified, false) as author_verified,
      pg.category as page_category,
      (v.uid is not null and exists (
        select 1 from public.post_likes pl
        where pl.post_id = p.id and pl.user_id = v.uid
      )) as liked_by_me,
      (v.uid is not null and exists (
        select 1 from public.post_saves ps
        where ps.post_id = p.id and ps.user_id = v.uid
      )) as saved_by_me,
      (
        100.0 / (1.0 + greatest(0.0, extract(epoch from (now() - p.created_at)) / 3600.0) / 12.0)
        + case
            when v.uid is not null and exists (
              select 1 from public.follows f
              where f.follower_id = v.uid
                and f.target_type = p.author_type
                and f.target_id = p.author_id
            ) then 35.0
            else 0.0
          end
        + case when v.uid is not null and p.author_user_id = v.uid then 20.0 else 0.0 end
        + ln(1.0 + greatest(0, p.likes_count) * 2.0 + greatest(0, p.comments_count) * 3.0 + greatest(0, p.gifts_stars_total)) * 10.0
      )::double precision as rank_score
    from public.posts p
    cross join viewer v
    left join public.profiles pr on p.author_type = 'profile' and pr.id = p.author_id
    left join public.pages pg on p.author_type = 'page' and pg.id = p.author_id
    where
      coalesce(p.is_removed, false) = false
      and (p.kind <> 'ad' or public.is_campaign_deliverable(p.campaign_id))
      and (
        coalesce(p_mood, 'all') = 'all'
        or (p_mood = 'following' and v.uid is not null and (
          p.author_user_id = v.uid
          or exists (
            select 1 from public.follows f
            where f.follower_id = v.uid
              and f.target_type = p.author_type
              and f.target_id = p.author_id
          )
        ))
        or (p_mood = 'text' and p.kind = 'text')
        or (p_mood = 'pages' and p.author_type = 'page')
        or (p_mood = 'sponsored' and p.kind = 'ad')
      )
  )
  select
    s.id, s.author_type, s.author_id, s.author_user_id, s.kind, s.body, s.media_urls, s.location,
    s.likes_count, s.comments_count, s.gifts_stars_total, s.campaign_id, s.created_at,
    s.author_name, s.author_handle, s.author_avatar, s.author_verified, s.page_category,
    s.liked_by_me, s.saved_by_me, s.rank_score
  from scored s
  where
    p_cursor_score is null
    or s.rank_score < p_cursor_score
    or (s.rank_score = p_cursor_score and p_cursor_id is not null and s.id < p_cursor_id)
  order by s.rank_score desc, s.created_at desc, s.id desc
  limit least(greatest(coalesce(p_limit, 15), 1), 50);
$$;

revoke all on function public.admin_moderate_ad_campaign(uuid, text, text, text) from public, anon;
grant execute on function public.admin_moderate_ad_campaign(uuid, text, text, text) to authenticated;

revoke all on function public.submit_ad_campaign_appeal(uuid, text) from public, anon;
grant execute on function public.submit_ad_campaign_appeal(uuid, text) to authenticated;

revoke all on function public.admin_resolve_ad_appeal(uuid, text, text) from public, anon;
grant execute on function public.admin_resolve_ad_appeal(uuid, text, text) to authenticated;

revoke all on function public.admin_set_ad_account_restriction(uuid, text, text) from public, anon;
grant execute on function public.admin_set_ad_account_restriction(uuid, text, text) to authenticated;

revoke all on function public.estimate_target_audience_size(text[], text[], int, int, text) from public, anon;
grant execute on function public.estimate_target_audience_size(text[], text[], int, int, text) to authenticated;

grant execute on function public.get_public_ad_render_meta(uuid[]) to anon, authenticated;
grant execute on function public.serve_targeted_ads(text, text, text, text, int, boolean) to anon, authenticated;

revoke all on function public.settle_ad_delivery_event_service(uuid, text, uuid, text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.settle_ad_delivery_event_service(uuid, text, uuid, text, text, text, boolean) to service_role;
