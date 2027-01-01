-- ============================================================================
-- 035_restore_exact_settle_delivery_event_with_1200ms_dwell.sql
-- Restores exact column mappings for ad_reach_dedup, ad_click_log
-- (click_window_key), and wallet_accounts (viewer_micro_usd / viewer_usd_cents)
-- inside settle_ad_delivery_event_service while keeping the 1200ms dwell floor.
-- ============================================================================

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

  update public.platform_treasury
  set total_verified_views = total_verified_views + case when p_event_type = 'impression' then 1 else 0 end,
      platform_revenue_cents = platform_revenue_cents + floor(v_platform_micro / 10000.0)::bigint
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
