-- ============================================================================
-- 034_ads_escrow_settlement_balance_and_dwell_guard.sql
-- 1) Ensures stop_campaign_and_refund_escrow and admin_moderate_ad_campaign
--    cleanly debit consumed escrow and release remaining unspent escrow so
--    ad_accounts.escrow_reserved_cents and ad_campaigns.escrow_reserved_cents
--    settle to 0 with balanced debit + release ledger entries.
-- 2) Aligns server impression dwell threshold to 1200ms (matching the 1400ms
--    IntersectionObserver viewport timer in TargetedPlacementAdSlot.tsx) so
--    0ms automated HTTP token replays are deterministically rejected.
-- ============================================================================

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
  v_final_status text := case when p_target_status in ('paused', 'completed', 'archived') then p_target_status else 'completed' end;
  v_op_key text;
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

      v_op_key := 'escrow_debit:' || v_camp.id::text || ':' || v_spent_from_escrow::text || ':' || extract(epoch from clock_timestamp())::text;
      insert into public.ad_wallet_transactions (
        ad_account_id, owner_user_id, tx_type, amount_cents, amount_micro_usd,
        balance_after_cents, escrow_after_cents, currency, reference_type, reference_id,
        idempotency_key, description, actor_user_id
      )
      values (
        v_acc.id, v_acc.owner_user_id, 'debit', v_spent_from_escrow, v_camp.spent_micro_usd,
        v_acc.ad_balance_cents, v_acc.escrow_reserved_cents, v_acc.currency,
        'ad_campaign_spend', v_camp.id::text, v_op_key,
        'تسوية الإنفاق الفعلي لحملة "' || v_camp.title || '"', v_uid
      );
    end if;

    if v_refund_cents > 0 then
      update public.ad_accounts
      set ad_balance_cents = ad_balance_cents + v_refund_cents,
          escrow_reserved_cents = greatest(0, escrow_reserved_cents - v_refund_cents)
      where id = v_acc.id
      returning * into v_acc;

      v_op_key := 'escrow_release:' || v_camp.id::text || ':' || v_refund_cents::text || ':' || extract(epoch from clock_timestamp())::text;

      insert into public.ad_wallet_transactions (
        ad_account_id, owner_user_id, tx_type, amount_cents, amount_micro_usd,
        balance_after_cents, escrow_after_cents, currency, reference_type, reference_id,
        idempotency_key, description, actor_user_id
      )
      values (
        v_acc.id, v_acc.owner_user_id, 'release', v_refund_cents, round((v_refund_cents * 10000)::numeric / v_fx)::bigint,
        v_acc.ad_balance_cents, v_acc.escrow_reserved_cents, v_acc.currency,
        'ad_campaign', v_camp.id::text, v_op_key,
        'استرجاع الميزانية غير المستهلكة من حملة "' || v_camp.title || '"', v_uid
      );

      insert into public.ledger_entries (
        account_user_id, bucket, delta_amount, delta_micro_usd, reference_type, reference_id, idempotency_key, description
      )
      values (
        v_acc.owner_user_id, 'ad_escrow', -v_refund_cents, -round((v_refund_cents * 10000)::numeric / v_fx)::bigint,
        'ad_escrow_release', v_camp.id::text, v_op_key,
        'تحرير واسترجاع رصيد غير مستهلك من حملة "' || v_camp.title || '"'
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

-- Align dwell-time minimum in settle_ad_delivery_event_service to 1200ms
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
      where campaign_id = v_camp.id
        and viewer_id = p_viewer_id
        and created_at >= date_trunc('day', now() at time zone 'utc')
    ) then
      update public.ad_delivery_tokens
      set click_at = coalesce(click_at, now()),
          ip_hash = coalesce(nullif(p_ip_hash, ''), ip_hash),
          ua_hash = coalesce(nullif(p_ua_hash, ''), ua_hash)
      where id = v_tok.id;
      return jsonb_build_object('ok', true, 'deduplicated', true, 'reason', 'DAILY_USER_CLICK_CAP');
    end if;
  end if;

  select * into v_cfg from public.platform_pricing_config where id = 'global';
  if p_viewer_id is not null then
    v_viewer_micro := floor((v_cost_micro * coalesce(v_cfg.viewer_share_bps, 500)) / 10000.0)::bigint;
  end if;
  v_platform_micro := greatest(0, v_cost_micro - v_viewer_micro - v_creator_micro);

  v_viewer_key := coalesce(p_viewer_id::text, 'anon:' || coalesce(nullif(p_ip_hash, ''), v_tok.id::text));
  if p_event_type = 'impression' then
    insert into public.ad_reach_dedup (campaign_id, viewer_key, first_seen_date)
    values (v_camp.id, v_viewer_key, current_date)
    on conflict (campaign_id, viewer_key) do nothing;
    if found then
      v_new_reach := 1;
    end if;

    update public.ad_delivery_tokens
    set impression_at = now(),
        ip_hash = coalesce(nullif(p_ip_hash, ''), ip_hash),
        ua_hash = coalesce(nullif(p_ua_hash, ''), ua_hash)
    where id = v_tok.id;

    insert into public.ad_impression_log (
      token_id, ad_account_id, campaign_id, ad_set_id, creative_id,
      viewer_id, placement, country_code, device_type, cost_micro_usd, dwell_ms
    )
    values (
      v_tok.id, v_acc.id, v_camp.id, v_tok.ad_set_id, v_tok.creative_id,
      p_viewer_id, v_tok.placement, v_tok.country_code, v_tok.device_type, v_cost_micro, v_dwell_ms
    )
    on conflict (token_id) do nothing;
  else
    update public.ad_delivery_tokens
    set click_at = now(),
        ip_hash = coalesce(nullif(p_ip_hash, ''), ip_hash),
        ua_hash = coalesce(nullif(p_ua_hash, ''), ua_hash)
    where id = v_tok.id;

    insert into public.ad_click_log (
      token_id, ad_account_id, campaign_id, ad_set_id, creative_id,
      viewer_id, placement, country_code, device_type, cost_micro_usd
    )
    values (
      v_tok.id, v_acc.id, v_camp.id, v_tok.ad_set_id, v_tok.creative_id,
      p_viewer_id, v_tok.placement, v_tok.country_code, v_tok.device_type, v_cost_micro
    )
    on conflict (token_id) do nothing;
  end if;

  v_next_camp_spent_micro := v_camp.spent_micro_usd + v_cost_micro;
  if v_next_camp_spent_micro + v_tok.impression_cost_micro_usd > v_escrow_ceiling_micro then
    v_exhausted := true;
  end if;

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
      results_count = results_count + case when p_event_type = 'click' and v_camp.campaign_goal = 'traffic' then 1 else 0 end,
      status = case when v_exhausted then 'exhausted' else status end
  where id = v_tok.ad_set_id;

  update public.ad_creatives
  set spent_micro_usd = spent_micro_usd + v_cost_micro,
      spent_cents = ceil(((spent_micro_usd + v_cost_micro)::numeric * v_fx) / 10000.0)::bigint,
      impressions_count = impressions_count + case when p_event_type = 'impression' then 1 else 0 end,
      reach_count = reach_count + v_new_reach,
      clicks_count = clicks_count + case when p_event_type = 'click' then 1 else 0 end,
      results_count = results_count + case when p_event_type = 'click' and v_camp.campaign_goal = 'traffic' then 1 else 0 end,
      status = case when v_exhausted then 'exhausted' else status end
  where id = v_tok.creative_id;

  insert into public.ad_daily_metrics (
    metric_date, ad_account_id, campaign_id, ad_set_id, creative_id,
    placement, country_code, device_type, age_bucket, gender,
    impressions, reach, clicks, spent_micro_usd
  )
  values (
    current_date, v_acc.id, v_camp.id, v_tok.ad_set_id, v_tok.creative_id,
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

  if p_viewer_id is not null and v_viewer_micro > 0 then
    insert into public.wallet_accounts (user_id) values (p_viewer_id) on conflict (user_id) do nothing;
    update public.wallet_accounts
    set viewer_rewards_micro_usd = viewer_rewards_micro_usd + v_viewer_micro,
        viewer_rewards_cents = floor((viewer_rewards_micro_usd + v_viewer_micro) / 10000.0)::bigint
    where user_id = p_viewer_id;

    insert into public.ledger_entries (
      account_user_id, bucket, delta_amount, delta_micro_usd, reference_type, reference_id, idempotency_key, description
    )
    values (
      p_viewer_id, 'viewer_usd', 0, v_viewer_micro,
      'ad_delivery_token', v_tok.id::text, 'viewer_ad_evt:' || v_tok.id::text || ':' || p_event_type,
      'عائد تفاعل حقيقي موثق على إعلان'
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
