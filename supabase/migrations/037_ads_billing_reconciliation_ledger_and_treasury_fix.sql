-- ============================================================================
-- 037_ads_billing_reconciliation_ledger_and_treasury_fix.sql (LOCAL — PENDING DEPLOY APPROVAL)
-- Addresses 5 accounting & ledger precision findings from the Billing Reconciliation Audit:
--   1. Adds platform_treasury.platform_revenue_micro_usd to eliminate sub-cent
--      floor(v_platform_micro / 10000.0) truncation on impressions ($0.00095)
--      and clicks ($0.114 -> $0.11).
--   2. Decouples serve_targeted_ads impression pricing from ambiguous cpm_cents
--      by reading authoritative platform_pricing_config.base_cpm_micro_usd / 1000.
--   3. Completes double-entry mirroring across public.ledger_entries buckets
--      (advertiser_credit <-> ad_escrow -> platform_revenue).
--   4. Enforces terminal states ('completed', 'archived') on
--      stop_campaign_and_refund_escrow and blocks re-submitting terminal
--      campaigns in upsert_ad_campaign_hierarchy.
--   5. Uses deterministic settlement idempotency keys and monotonic timestamps
--      so debit always precedes release in chronological queries.
-- ============================================================================

alter table public.platform_treasury
  add column if not exists platform_revenue_micro_usd bigint not null default 0 check (platform_revenue_micro_usd >= 0);

-- 1. Authoritative micro_usd pricing in serve_targeted_ads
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
      c.post_id,
      (
        greatest(100000, coalesce(v_cfg.base_cpm_micro_usd, 1000000))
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
      and (
        v_uid is null
        or c.advertiser_user_id <> v_uid
        or (p_include_self_for_test = true and public.can_read_ad_account(c.ad_account_id, v_uid))
      )
      and c.start_at <= now()
      and (c.end_at is null or c.end_at > now())
      and s.schedule_start <= now()
      and (s.schedule_end is null or s.schedule_end > now())
      and round((c.escrow_reserved_cents * 10000)::numeric / public.get_ad_currency_fx_rate(a.currency)) >= (c.spent_micro_usd + 1000)
      and (
        a.spend_cap_cents <= 0
        or coalesce(acs.acc_spent_micro, 0) + 1000 <= round((a.spend_cap_cents * 10000)::numeric / public.get_ad_currency_fx_rate(a.currency))
      )
      and (
        s.budget_type <> 'daily'
        or coalesce(ts.today_micro, 0) < round((greatest(c.budget_cents, s.budget_cents) * 10000)::numeric / public.get_ad_currency_fx_rate(a.currency))
      )
      and v_clean_place = any(s.placements)
      and (cardinality(s.device_types) = 0 or v_clean_device = any(s.device_types))
      and (aud.id is null or cardinality(aud.device_types) = 0 or v_clean_device = any(aud.device_types))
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
    v_imp_cost_micro := greatest(100, round(coalesce(v_cfg.base_cpm_micro_usd, 1000000) / 1000.0)::bigint);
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

-- 2. Sub-cent micro_usd accumulation in platform_treasury inside settle_ad_delivery_event_service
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
  v_fx numeric;
  v_escrow_ceiling_micro bigint;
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

  select * into v_tok from public.ad_delivery_tokens where id = p_token_id for update;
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
  if p_event_type = 'impression' and v_dwell_ms < 1200 then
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
  v_fx := public.get_ad_currency_fx_rate(v_acc.currency);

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
    if v_acc_total_spent + v_cost_micro > round((v_acc.spend_cap_cents * 10000)::numeric / v_fx)::bigint then
      return jsonb_build_object('ok', false, 'reason', 'ACCOUNT_SPEND_CAP_REACHED');
    end if;
  end if;

  v_escrow_ceiling_micro := round((v_camp.escrow_reserved_cents * 10000)::numeric / v_fx)::bigint;
  if v_camp.spent_micro_usd + v_cost_micro > v_escrow_ceiling_micro then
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
    )
    on conflict (token_id) do nothing;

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
    )
    on conflict (token_id) do nothing;
  end if;

  v_next_camp_spent_micro := v_camp.spent_micro_usd + v_cost_micro;
  v_exhausted := (v_next_camp_spent_micro + v_tok.impression_cost_micro_usd) > v_escrow_ceiling_micro;

  update public.ad_campaigns
  set spent_micro_usd = v_next_camp_spent_micro,
      spent_cents = ceil((v_next_camp_spent_micro::numeric * v_fx) / 10000.0)::bigint,
      human_views_count = human_views_count + case when p_event_type = 'impression' then 1 else 0 end,
      reach_count = reach_count + v_new_reach,
      clicks_count = clicks_count + case when p_event_type = 'click' then 1 else 0 end,
      status = case when v_exhausted then 'exhausted' else status end
  where id = v_camp.id;

  update public.ad_sets
  set spent_micro_usd = spent_micro_usd + v_cost_micro,
      spent_cents = ceil(((spent_micro_usd + v_cost_micro)::numeric * v_fx) / 10000.0)::bigint,
      impressions_count = impressions_count + case when p_event_type = 'impression' then 1 else 0 end,
      reach_count = reach_count + v_new_reach,
      clicks_count = clicks_count + case when p_event_type = 'click' then 1 else 0 end,
      results_count = results_count + case when p_event_type = 'click' then 1 else 0 end,
      status = case when v_exhausted then 'exhausted' else status end
  where id = v_tok.ad_set_id;

  update public.ad_creatives
  set spent_micro_usd = spent_micro_usd + v_cost_micro,
      spent_cents = ceil(((spent_micro_usd + v_cost_micro)::numeric * v_fx) / 10000.0)::bigint,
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

  -- Accumulate exact platform_revenue_micro_usd without per-event sub-cent truncation
  update public.platform_treasury
  set total_verified_views = total_verified_views + case when p_event_type = 'impression' then 1 else 0 end,
      platform_revenue_micro_usd = platform_revenue_micro_usd + v_platform_micro,
      platform_revenue_cents = floor((platform_revenue_micro_usd + v_platform_micro) / 10000.0)::bigint,
      updated_at = now()
  where id = 'egygram_main';

  return jsonb_build_object(
    'ok', true,
    'event_type', p_event_type,
    'cost_micro_usd', v_cost_micro,
    'cost_native_cents', ceil((v_cost_micro::numeric * v_fx) / 10000.0)::bigint,
    'viewer_reward_micro_usd', v_viewer_micro,
    'platform_micro_usd', v_platform_micro,
    'campaign_spent_micro_usd', v_next_camp_spent_micro,
    'campaign_spent_native_cents', ceil((v_next_camp_spent_micro::numeric * v_fx) / 10000.0)::bigint,
    'campaign_exhausted', v_exhausted,
    'new_unique_reach', v_new_reach = 1,
    'dwell_ms', v_dwell_ms
  );
end;
$$;

revoke all on function public.settle_ad_delivery_event_service(uuid, text, uuid, text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.settle_ad_delivery_event_service(uuid, text, uuid, text, text, text, boolean) to service_role;

-- 3. Terminal stop_campaign_and_refund_escrow with deterministic idempotency keys,
--    monotonic timestamps, and complete double-entry mirroring in public.ledger_entries
create or replace function public.stop_campaign_and_refund_escrow(
  p_campaign_id uuid,
  p_target_status text default 'completed'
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
  v_fx numeric := 1;
  v_locked_cents bigint;
  v_spent_ceil_cents bigint;
  v_spent_from_escrow bigint;
  v_refund_cents bigint;
  v_final_status text := case when p_target_status = 'archived' then 'archived' else 'completed' end;
  v_debit_ts timestamptz := clock_timestamp();
  v_release_ts timestamptz := clock_timestamp() + interval '1 millisecond';
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  perform set_config('app.admin_override', 'true', true);

  select * into v_camp from public.ad_campaigns where id = p_campaign_id for update;
  if not found then
    raise exception 'CAMPAIGN_NOT_FOUND';
  end if;

  if v_camp.advertiser_user_id <> v_uid
     and not public.can_write_ad_campaigns(v_camp.ad_account_id, v_uid)
     and not public.is_platform_admin(v_uid) then
    raise exception 'FORBIDDEN_CAMPAIGN_STOP';
  end if;

  if v_camp.ad_account_id is not null then
    select * into v_acc from public.ad_accounts where id = v_camp.ad_account_id for update;
    if found then
      v_fx := public.get_ad_currency_fx_rate(v_acc.currency);
    end if;
  end if;

  v_locked_cents := greatest(0, coalesce(v_camp.escrow_reserved_cents, 0));
  v_spent_ceil_cents := greatest(
    coalesce(v_camp.spent_cents, 0),
    ceil((v_camp.spent_micro_usd::numeric * v_fx) / 10000.0)::bigint
  );
  v_spent_from_escrow := least(v_locked_cents, v_spent_ceil_cents);
  v_refund_cents := greatest(0, v_locked_cents - v_spent_from_escrow);

  if v_locked_cents > 0 and v_acc.id is not null then
    if v_spent_from_escrow > 0 then
      update public.ad_accounts
      set escrow_reserved_cents = greatest(0, escrow_reserved_cents - v_spent_from_escrow)
      where id = v_acc.id
      returning * into v_acc;

      insert into public.ad_wallet_transactions (
        ad_account_id, owner_user_id, tx_type, amount_cents, amount_micro_usd,
        balance_after_cents, escrow_after_cents, currency, reference_type, reference_id,
        idempotency_key, description, actor_user_id, created_at
      )
      values (
        v_acc.id, v_acc.owner_user_id, 'debit', v_spent_from_escrow, v_camp.spent_micro_usd,
        v_acc.ad_balance_cents, v_acc.escrow_reserved_cents, v_acc.currency,
        'ad_campaign_spend', v_camp.id::text, 'escrow_final_debit:' || v_camp.id::text,
        'تسوية الإنفاق الفعلي لحملة "' || v_camp.title || '"', v_uid, v_debit_ts
      )
      on conflict (idempotency_key) do nothing;

      insert into public.ledger_entries (
        account_user_id, bucket, delta_amount, delta_micro_usd, reference_type, reference_id, idempotency_key, description, created_at
      )
      values (
        v_acc.owner_user_id, 'ad_escrow', -v_spent_from_escrow, -v_camp.spent_micro_usd,
        'ad_campaign_spend', v_camp.id::text, 'escrow_final_debit:' || v_camp.id::text,
        'خصم الإنفاق الفعلي من الضمان لحملة "' || v_camp.title || '"', v_debit_ts
      )
      on conflict (idempotency_key) do nothing;
    end if;

    if v_refund_cents > 0 then
      update public.ad_accounts
      set ad_balance_cents = ad_balance_cents + v_refund_cents,
          escrow_reserved_cents = greatest(0, escrow_reserved_cents - v_refund_cents)
      where id = v_acc.id
      returning * into v_acc;

      insert into public.ad_wallet_transactions (
        ad_account_id, owner_user_id, tx_type, amount_cents, amount_micro_usd,
        balance_after_cents, escrow_after_cents, currency, reference_type, reference_id,
        idempotency_key, description, actor_user_id, created_at
      )
      values (
        v_acc.id, v_acc.owner_user_id, 'release', v_refund_cents, round((v_refund_cents * 10000)::numeric / v_fx)::bigint,
        v_acc.ad_balance_cents, v_acc.escrow_reserved_cents, v_acc.currency,
        'ad_campaign', v_camp.id::text, 'escrow_final_release:' || v_camp.id::text,
        'استرجاع الميزانية غير المستهلكة من حملة "' || v_camp.title || '"', v_uid, v_release_ts
      )
      on conflict (idempotency_key) do nothing;

      insert into public.ledger_entries (
        account_user_id, bucket, delta_amount, delta_micro_usd, reference_type, reference_id, idempotency_key, description, created_at
      )
      values
        (
          v_acc.owner_user_id, 'ad_escrow', -v_refund_cents, -round((v_refund_cents * 10000)::numeric / v_fx)::bigint,
          'ad_escrow_release', v_camp.id::text, 'escrow_final_release:' || v_camp.id::text,
          'تحرير واسترجاع رصيد غير مستهلك من حملة "' || v_camp.title || '"', v_release_ts
        ),
        (
          v_acc.owner_user_id, 'advertiser_credit', v_refund_cents, round((v_refund_cents * 10000)::numeric / v_fx)::bigint,
          'ad_escrow_release', v_camp.id::text, 'escrow_final_credit_return:' || v_camp.id::text,
          'إعادة الرصيد غير المستهلك للمحفظة الإعلانية من حملة "' || v_camp.title || '"', v_release_ts
        )
      on conflict (idempotency_key) do nothing;
    end if;
  end if;

  update public.ad_campaigns
  set status = v_final_status,
      escrow_reserved_cents = 0,
      spent_cents = v_spent_ceil_cents,
      archived_at = case when v_final_status = 'archived' then now() else archived_at end
  where id = v_camp.id;

  update public.ad_sets set status = v_final_status where campaign_id = v_camp.id;
  update public.ad_creatives set status = v_final_status where campaign_id = v_camp.id;

  insert into public.ad_audit_logs (ad_account_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata)
  values (
    v_camp.ad_account_id, v_uid, coalesce(public.get_ad_account_role(v_camp.ad_account_id, v_uid), 'owner'),
    'stop_and_refund_campaign', 'ad_campaign', v_camp.id::text,
    jsonb_build_object('status', v_final_status, 'spent_cents', v_spent_ceil_cents, 'refunded_cents', v_refund_cents, 'currency', coalesce(v_acc.currency, 'EGP'))
  );

  return jsonb_build_object(
    'ok', true,
    'campaign_id', v_camp.id,
    'status', v_final_status,
    'refunded_cents', v_refund_cents,
    'spent_cents', v_spent_ceil_cents,
    'currency', coalesce(v_acc.currency, 'EGP'),
    'new_ad_balance_cents', coalesce(v_acc.ad_balance_cents, 0),
    'new_escrow_cents', coalesce(v_acc.escrow_reserved_cents, 0)
  );
end;
$$;

-- 4. Guard against re-submitting terminal settled campaigns & mirror advertiser_credit
--    deduction in public.ledger_entries when reserving escrow
create or replace function public.upsert_ad_campaign_hierarchy(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_acc_id uuid := nullif(trim(coalesce(p_payload ->> 'adAccountId', '')), '')::uuid;
  v_camp_id uuid := nullif(trim(coalesce(p_payload ->> 'campaignId', '')), '')::uuid;
  v_set_id uuid := nullif(trim(coalesce(p_payload ->> 'adSetId', '')), '')::uuid;
  v_creative_id uuid := nullif(trim(coalesce(p_payload ->> 'creativeId', '')), '')::uuid;
  v_submit_review boolean := coalesce((p_payload ->> 'submitForReview')::boolean, true);
  v_acc public.ad_accounts%rowtype;
  v_existing_camp public.ad_campaigns%rowtype;
  v_cfg public.platform_pricing_config%rowtype;
  v_adv_type text := case when coalesce(p_payload ->> 'advertiserType', 'page') = 'profile' then 'profile' else 'page' end;
  v_adv_id uuid := coalesce(nullif(trim(coalesce(p_payload ->> 'advertiserId', '')), '')::uuid, v_uid);
  v_adv_name text := trim(coalesce(p_payload ->> 'advertiserName', 'إيجي غرام'));
  v_adv_handle text := trim(coalesce(p_payload ->> 'advertiserHandle', 'egygram'));
  v_adv_avatar text := coalesce(p_payload ->> 'advertiserAvatar', '');
  v_title text := trim(coalesce(p_payload ->> 'title', ''));
  v_ad_text text := trim(coalesce(p_payload ->> 'adText', ''));
  v_headline text := trim(coalesce(p_payload ->> 'headline', v_title));
  v_desc text := trim(coalesce(p_payload ->> 'description', ''));
  v_image_url text := trim(coalesce(p_payload ->> 'imageUrl', ''));
  v_format text := coalesce(nullif(trim(coalesce(p_payload ->> 'format', '')), ''), 'single_image');
  v_brand_domain text := coalesce(nullif(trim(coalesce(p_payload ->> 'brandDomain', '')), ''), 'egygram.com');
  v_cta text := coalesce(nullif(trim(coalesce(p_payload ->> 'ctaLabel', '')), ''), 'اكتشف المزيد');
  v_goal text := coalesce(nullif(trim(coalesce(p_payload ->> 'campaignGoal', '')), ''), 'traffic');
  v_budget_type text := case when coalesce(p_payload ->> 'budgetType', 'lifetime') = 'daily' then 'daily' else 'lifetime' end;
  v_budget_strategy text := case when coalesce(p_payload ->> 'budgetStrategy', 'abo') = 'cbo' then 'cbo' else 'abo' end;
  v_bid_strategy text := coalesce(nullif(trim(coalesce(p_payload ->> 'bidStrategy', '')), ''), 'auto_lowest_cost');
  v_budget_cents bigint := greatest(1000, coalesce((p_payload ->> 'budgetCents')::bigint, 1000));
  v_age_min smallint := greatest(18, least(65, coalesce((p_payload ->> 'ageMin')::int, 18)))::smallint;
  v_age_max smallint := greatest(v_age_min, least(65, coalesce((p_payload ->> 'ageMax')::int, 55)))::smallint;
  v_gender text := case when coalesce(p_payload ->> 'gender', 'all') in ('male', 'female') then (p_payload ->> 'gender') else 'all' end;
  v_freq_cap int := greatest(1, least(50, coalesce((p_payload ->> 'frequencyCapCount')::int, 3)));
  v_freq_hours int := greatest(1, least(168, coalesce((p_payload ->> 'frequencyCapHours')::int, 24)));
  v_dest_url text := trim(coalesce(p_payload ->> 'destinationUrl', ''));
  v_lead_title text := trim(coalesce(p_payload ->> 'leadFormTitle', ''));
  v_attribution text := coalesce(nullif(trim(coalesce(p_payload ->> 'attributionSetting', '')), ''), 'النقر خلال 7 أيام أو العرض خلال يوم');
  v_start_at timestamptz := coalesce(nullif(trim(coalesce(p_payload ->> 'startAt', '')), '')::timestamptz, now());
  v_end_at timestamptz := nullif(trim(coalesce(p_payload ->> 'endAt', '')), '')::timestamptz;
  v_pixel_id uuid := nullif(trim(coalesce(p_payload ->> 'pixelId', '')), '')::uuid;
  v_audience_id uuid := nullif(trim(coalesce(p_payload ->> 'audienceId', '')), '')::uuid;
  v_existing_post_id uuid := nullif(trim(coalesce(p_payload ->> 'existingPostId', '')), '')::uuid;
  v_countries text[];
  v_cities text[];
  v_excl_countries text[];
  v_excl_aud_ids uuid[];
  v_placements text[];
  v_devices text[];
  v_media_urls text[];
  v_flags text[];
  v_target_status text;
  v_delta_escrow bigint := 0;
  v_delta_micro bigint := 0;
  v_fx numeric;
  v_cpm_cents int;
  v_post_id uuid;
  v_legacy_obj text;
  v_legacy_place text;
  v_op_key text;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  if length(v_title) < 2 or length(v_ad_text) < 2 then
    raise exception 'CAMPAIGN_TITLE_AND_TEXT_REQUIRED';
  end if;
  if v_end_at is not null and v_end_at <= v_start_at then
    raise exception 'END_DATE_MUST_BE_AFTER_START_DATE';
  end if;

  if v_acc_id is null then
    v_acc := public.ensure_my_ad_account(null);
    v_acc_id := v_acc.id;
  end if;

  if not public.can_write_ad_campaigns(v_acc_id, v_uid) then
    raise exception 'FORBIDDEN_CAMPAIGN_WRITE';
  end if;

  perform set_config('app.admin_override', 'true', true);

  select * into v_acc from public.ad_accounts where id = v_acc_id for update;
  if not found or v_acc.status <> 'active' then
    raise exception 'AD_ACCOUNT_NOT_ACTIVE';
  end if;

  if v_adv_type = 'profile' and v_adv_id <> v_uid and v_adv_id <> v_acc.owner_user_id then
    raise exception 'UNAUTHORIZED_PROFILE_IDENTITY';
  end if;
  if v_adv_type = 'page' and not public.can_publish_as_page(v_adv_id, v_uid) and not public.can_publish_as_page(v_adv_id, v_acc.owner_user_id) then
    raise exception 'UNAUTHORIZED_PAGE_IDENTITY';
  end if;

  if v_submit_review and v_acc.terms_accepted_at is null then
    raise exception 'ADVERTISER_TERMS_NOT_ACCEPTED';
  end if;

  select coalesce(array_agg(x), array['EG']::text[]) into v_countries
  from jsonb_array_elements_text(coalesce(p_payload -> 'countries', '["EG"]'::jsonb)) x;

  select coalesce(array_agg(x), '{}'::text[]) into v_cities
  from jsonb_array_elements_text(coalesce(p_payload -> 'cities', '[]'::jsonb)) x;

  select coalesce(array_agg(x), '{}'::text[]) into v_excl_countries
  from jsonb_array_elements_text(coalesce(p_payload -> 'excludedCountries', '[]'::jsonb)) x;

  select coalesce(array_agg(x::uuid), '{}'::uuid[]) into v_excl_aud_ids
  from jsonb_array_elements_text(coalesce(p_payload -> 'excludedAudienceIds', '[]'::jsonb)) x
  where x ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';

  select coalesce(array_agg(x), array['feed']::text[]) into v_placements
  from jsonb_array_elements_text(coalesce(p_payload -> 'placements', '["feed"]'::jsonb)) x;

  select coalesce(array_agg(x), array['mobile', 'desktop']::text[]) into v_devices
  from jsonb_array_elements_text(coalesce(p_payload -> 'devices', '["mobile","desktop"]'::jsonb)) x;

  select coalesce(array_agg(x), case when v_image_url <> '' then array[v_image_url] else '{}'::text[] end)
  into v_media_urls
  from jsonb_array_elements_text(coalesce(p_payload -> 'mediaUrls', '[]'::jsonb)) x;
  if cardinality(v_media_urls) = 0 and v_image_url <> '' then
    v_media_urls := array[v_image_url];
  end if;

  v_flags := public.evaluate_ad_policy_violations(v_title || ' ' || v_headline, v_ad_text, v_dest_url);
  if 'malicious_url_scheme' = any(v_flags) or 'invalid_or_insecure_destination_url' = any(v_flags) then
    raise exception 'INVALID_DESTINATION_URL';
  end if;

  if v_camp_id is not null then
    select * into v_existing_camp
    from public.ad_campaigns
    where id = v_camp_id and ad_account_id = v_acc_id
    for update;
    if not found then
      raise exception 'CAMPAIGN_NOT_FOUND';
    end if;
    if v_existing_camp.status in ('completed', 'archived', 'exhausted') then
      raise exception 'TERMINAL_CAMPAIGN_CREATE_NEW_FLIGHT';
    end if;
  end if;

  if v_submit_review then
    if v_flags && array['prohibited_gambling', 'prohibited_weapons', 'prohibited_adult_content']::text[] then
      v_target_status := 'rejected';
    else
      v_target_status := 'pending_review';
      v_delta_escrow := greatest(0, v_budget_cents - coalesce(v_existing_camp.escrow_reserved_cents, 0) - coalesce(v_existing_camp.spent_cents, 0));
      if v_acc.ad_balance_cents < v_delta_escrow then
        raise exception 'INSUFFICIENT_AD_BALANCE';
      end if;
    end if;
  else
    v_target_status := 'draft';
  end if;

  select * into v_cfg from public.platform_pricing_config where id = 'global';
  v_cpm_cents := greatest(10, round(coalesce(v_cfg.base_cpm_micro_usd, 1000000) / 10000.0)::int);
  v_legacy_obj := case when v_goal = 'messages' then 'channel' when 'reels' = any(v_placements) then 'reels' else 'traffic' end;
  v_legacy_place := case when 'reels' = any(v_placements) then 'reels' when 'channels' = any(v_placements) then 'channels' else 'feed' end;

  if v_camp_id is null then
    insert into public.ad_campaigns (
      ad_account_id, advertiser_user_id, advertiser_type, advertiser_id, advertiser_name, advertiser_handle, advertiser_avatar,
      title, ad_text, image_url, brand_domain, cta_label, objective, placement,
      budget_cents, escrow_reserved_cents, cpm_cents, viewer_reward_cents, creator_share_pct, viewer_share_pct, platform_share_pct,
      status, campaign_goal, budget_type, budget_strategy, bid_strategy, attribution_setting,
      target_countries, age_range, gender_target, device_target, audience_interest, placements,
      destination_url, lead_form_title, start_at, end_at, policy_flags,
      rejection_reason
    )
    values (
      v_acc_id, v_acc.owner_user_id, v_adv_type, v_adv_id, v_adv_name, v_adv_handle, v_adv_avatar,
      v_title, v_ad_text, v_image_url, v_brand_domain, v_cta, v_legacy_obj, v_legacy_place,
      v_budget_cents, case when v_target_status = 'pending_review' then v_budget_cents else 0 end,
      v_cpm_cents, 1, 55, 15, 30,
      v_target_status, v_goal, v_budget_type, v_budget_strategy, v_bid_strategy, v_attribution,
      v_countries, v_age_min::text || '-' || v_age_max::text, v_gender, 'all',
      coalesce(nullif(trim(coalesce(p_payload ->> 'interests', '')), ''), 'عام'),
      v_placements, v_dest_url, v_lead_title, v_start_at, v_end_at, v_flags,
      case when v_target_status = 'rejected' then 'رفض تلقائي لمخالفة سياسات المحتوى المحظور: ' || array_to_string(v_flags, ', ') else '' end
    )
    returning id into v_camp_id;

    if v_existing_post_id is not null then
      v_post_id := v_existing_post_id;
    else
      insert into public.posts (
        author_type, author_id, author_user_id, kind, body, media_urls, location, campaign_id
      )
      values (
        v_adv_type, v_adv_id, case when v_adv_type = 'profile' then v_adv_id else v_acc.owner_user_id end, 'ad',
        v_headline || E'\n' || v_ad_text,
        v_media_urls,
        coalesce(v_countries[1], 'EG'),
        v_camp_id
      )
      returning id into v_post_id;
    end if;

    update public.ad_campaigns set post_id = v_post_id where id = v_camp_id;
  else
    update public.ad_campaigns
    set title = v_title,
        ad_text = v_ad_text,
        image_url = v_image_url,
        brand_domain = v_brand_domain,
        cta_label = v_cta,
        campaign_goal = v_goal,
        budget_type = v_budget_type,
        budget_strategy = v_budget_strategy,
        bid_strategy = v_bid_strategy,
        budget_cents = case when v_existing_camp.spent_micro_usd = 0 then v_budget_cents else greatest(budget_cents, v_budget_cents) end,
        escrow_reserved_cents = escrow_reserved_cents + v_delta_escrow,
        attribution_setting = v_attribution,
        target_countries = v_countries,
        age_range = v_age_min::text || '-' || v_age_max::text,
        gender_target = v_gender,
        audience_interest = coalesce(nullif(trim(coalesce(p_payload ->> 'interests', '')), ''), audience_interest),
        placements = v_placements,
        destination_url = v_dest_url,
        lead_form_title = v_lead_title,
        start_at = v_start_at,
        end_at = v_end_at,
        policy_flags = v_flags,
        status = v_target_status,
        rejection_reason = case when v_target_status = 'rejected' then 'رفض تلقائي لمخالفة السياسات' else '' end
    where id = v_camp_id
    returning post_id into v_post_id;
  end if;

  if v_delta_escrow > 0 then
    v_fx := public.get_ad_currency_fx_rate(v_acc.currency);
    v_delta_micro := round((v_delta_escrow * 10000)::numeric / v_fx)::bigint;

    update public.ad_accounts
    set ad_balance_cents = ad_balance_cents - v_delta_escrow,
        escrow_reserved_cents = escrow_reserved_cents + v_delta_escrow
    where id = v_acc_id
    returning * into v_acc;

    v_op_key := 'escrow_hold:' || v_camp_id::text || ':' || v_acc.escrow_reserved_cents::text;

    insert into public.ad_wallet_transactions (
      ad_account_id, owner_user_id, tx_type, amount_cents, amount_micro_usd,
      balance_after_cents, escrow_after_cents, currency, reference_type, reference_id,
      idempotency_key, description, actor_user_id
    )
    values (
      v_acc_id, v_acc.owner_user_id, 'reservation', v_delta_escrow, v_delta_micro,
      v_acc.ad_balance_cents, v_acc.escrow_reserved_cents, v_acc.currency,
      'ad_campaign', v_camp_id::text, v_op_key,
      'حجز ميزانية حملة "' || v_title || '"', v_uid
    )
    on conflict (idempotency_key) do nothing;

    insert into public.ledger_entries (
      account_user_id, bucket, delta_amount, delta_micro_usd, reference_type, reference_id, idempotency_key, description
    )
    values
      (
        v_acc.owner_user_id, 'advertiser_credit', -v_delta_escrow, -v_delta_micro,
        'ad_escrow_hold', v_camp_id::text, v_op_key || ':credit_lock',
        'خصم ميزانية محجوزة من الرصيد المتاح لحملة "' || v_title || '"'
      ),
      (
        v_acc.owner_user_id, 'ad_escrow', v_delta_escrow, v_delta_micro,
        'ad_escrow_hold', v_camp_id::text, v_op_key,
        'حجز ميزانية إعلانية لحملة "' || v_title || '"'
      )
    on conflict (idempotency_key) do nothing;
  end if;

  if v_set_id is null then
    select id into v_set_id from public.ad_sets where campaign_id = v_camp_id order by created_at asc limit 1;
  end if;

  if v_set_id is null then
    insert into public.ad_sets (
      owner_user_id, ad_account_id, campaign_id, audience_id, name, status,
      budget_type, budget_cents, bid_strategy, attribution_setting,
      countries, cities, excluded_countries, excluded_audience_ids, age_min, age_max, age_range,
      gender, interests, placements, device_types,
      frequency_cap_count, frequency_cap_window_hours, optimization_goal,
      schedule_start, schedule_end
    )
    values (
      v_acc.owner_user_id, v_acc_id, v_camp_id, v_audience_id,
      coalesce(nullif(trim(coalesce(p_payload ->> 'adSetName', '')), ''), 'المجموعة الإعلانية الرئيسية'),
      v_target_status,
      case when v_budget_strategy = 'cbo' then 'cbo' else v_budget_type end,
      v_budget_cents, v_bid_strategy, v_attribution,
      v_countries, v_cities, v_excl_countries, v_excl_aud_ids, v_age_min, v_age_max, v_age_min::text || '-' || v_age_max::text,
      v_gender, coalesce(nullif(trim(coalesce(p_payload ->> 'interests', '')), ''), 'عام'),
      v_placements, v_devices, v_freq_cap, v_freq_hours, v_goal,
      v_start_at, v_end_at
    )
    returning id into v_set_id;
  else
    update public.ad_sets
    set audience_id = v_audience_id,
        name = coalesce(nullif(trim(coalesce(p_payload ->> 'adSetName', '')), ''), name),
        status = v_target_status,
        budget_type = case when v_budget_strategy = 'cbo' then 'cbo' else v_budget_type end,
        budget_cents = v_budget_cents,
        bid_strategy = v_bid_strategy,
        attribution_setting = v_attribution,
        countries = v_countries,
        cities = v_cities,
        excluded_countries = v_excl_countries,
        excluded_audience_ids = v_excl_aud_ids,
        age_min = v_age_min,
        age_max = v_age_max,
        age_range = v_age_min::text || '-' || v_age_max::text,
        gender = v_gender,
        interests = coalesce(nullif(trim(coalesce(p_payload ->> 'interests', '')), ''), interests),
        placements = v_placements,
        device_types = v_devices,
        frequency_cap_count = v_freq_cap,
        frequency_cap_window_hours = v_freq_hours,
        schedule_start = v_start_at,
        schedule_end = v_end_at
    where id = v_set_id and campaign_id = v_camp_id;
  end if;

  if v_creative_id is null then
    select id into v_creative_id from public.ad_creatives where ad_set_id = v_set_id order by created_at asc limit 1;
  end if;

  if v_creative_id is null then
    insert into public.ad_creatives (
      owner_user_id, ad_account_id, campaign_id, ad_set_id, pixel_id, existing_post_id,
      name, status, format, identity_name, identity_handle, identity_avatar,
      primary_text, headline, description, media_url, media_urls, carousel_cards,
      cta_label, destination_url, lead_form_title, policy_flags
    )
    values (
      v_acc.owner_user_id, v_acc_id, v_camp_id, v_set_id, v_pixel_id, v_existing_post_id,
      coalesce(nullif(trim(coalesce(p_payload ->> 'adName', '')), ''), 'الإعلان الرئيسي 1'),
      v_target_status,
      case when v_format in ('single_image', 'video', 'carousel') then v_format else 'single_image' end,
      v_adv_name, v_adv_handle, v_adv_avatar,
      v_ad_text, v_headline, v_desc, v_image_url, v_media_urls,
      coalesce(p_payload -> 'carouselCards', '[]'::jsonb),
      v_cta, v_dest_url, v_lead_title, v_flags
    )
    returning id into v_creative_id;
  else
    update public.ad_creatives
    set pixel_id = v_pixel_id,
        existing_post_id = v_existing_post_id,
        name = coalesce(nullif(trim(coalesce(p_payload ->> 'adName', '')), ''), name),
        status = v_target_status,
        format = case when v_format in ('single_image', 'video', 'carousel') then v_format else format end,
        identity_name = v_adv_name,
        identity_handle = v_adv_handle,
        identity_avatar = v_adv_avatar,
        primary_text = v_ad_text,
        headline = v_headline,
        description = v_desc,
        media_url = v_image_url,
        media_urls = v_media_urls,
        carousel_cards = coalesce(p_payload -> 'carouselCards', carousel_cards),
        cta_label = v_cta,
        destination_url = v_dest_url,
        lead_form_title = v_lead_title,
        policy_flags = v_flags
    where id = v_creative_id and campaign_id = v_camp_id;
  end if;

  if v_target_status = 'rejected' then
    insert into public.ad_moderation_decisions (campaign_id, ad_account_id, is_automated, decision, reason_code, note, policy_flags)
    values (v_camp_id, v_acc_id, true, 'reject', 'automated_policy_block', 'حظر تلقائي لمخالفة السياسات الإعلانية', v_flags);
  end if;

  insert into public.ad_audit_logs (ad_account_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata)
  values (
    v_acc_id, v_uid, coalesce(public.get_ad_account_role(v_acc_id, v_uid), 'advertiser'),
    case when v_submit_review then 'submit_campaign_for_review' else 'save_campaign_draft' end,
    'ad_campaign', v_camp_id::text,
    jsonb_build_object('status', v_target_status, 'budget_cents', v_budget_cents, 'escrow_delta', v_delta_escrow, 'policy_flags', v_flags)
  );

  return jsonb_build_object(
    'ok', true,
    'campaign_id', v_camp_id,
    'ad_set_id', v_set_id,
    'creative_id', v_creative_id,
    'post_id', v_post_id,
    'status', v_target_status,
    'policy_flags', v_flags,
    'ad_balance_cents', v_acc.ad_balance_cents,
    'escrow_reserved_cents', v_acc.escrow_reserved_cents
  );
end;
$$;
