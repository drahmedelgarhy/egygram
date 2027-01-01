-- Egygram v21 (030): Unified Ad Wallet Settlement, Paymob/Sandbox Intents, Pixel Attribution & Real Analytics Engine

-- 1. Server-Only Payment Intent Fulfillment & Refund RPC (service_role ONLY!)
create or replace function public.settle_ad_payment_intent_service(
  p_intent_id uuid,
  p_outcome text,
  p_provider_tx_id text default '',
  p_card_brand text default '',
  p_card_last4 text default '',
  p_card_token_ref text default '',
  p_failure_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_intent public.ad_payment_intents%rowtype;
  v_acc public.ad_accounts%rowtype;
  v_inv_no text;
  v_inv_id uuid;
  v_vat_cents bigint;
  v_sub_cents bigint;
  v_op_key text;
begin
  perform set_config('app.admin_override', 'true', true);

  select * into v_intent from public.ad_payment_intents where id = p_intent_id for update;
  if not found then
    raise exception 'PAYMENT_INTENT_NOT_FOUND';
  end if;

  if p_outcome = 'succeeded' and v_intent.status = 'succeeded' then
    return jsonb_build_object('ok', true, 'already_settled', true, 'intent_id', v_intent.id);
  end if;
  if p_outcome = 'refunded' and v_intent.status = 'refunded' then
    return jsonb_build_object('ok', true, 'already_refunded', true, 'intent_id', v_intent.id);
  end if;

  select * into v_acc from public.ad_accounts where id = v_intent.ad_account_id for update;
  if not found then
    raise exception 'AD_ACCOUNT_NOT_FOUND';
  end if;

  if p_outcome = 'failed' then
    update public.ad_payment_intents
    set status = 'failed',
        failure_reason = coalesce(nullif(trim(p_failure_reason), ''), 'تم رفض العملية من البنك أو مزود الدفع'),
        webhook_verified_at = now()
    where id = v_intent.id;
    return jsonb_build_object('ok', true, 'status', 'failed');
  end if;

  if p_outcome = 'succeeded' then
    update public.ad_payment_intents
    set status = 'succeeded',
        provider_intent_id = coalesce(nullif(trim(p_provider_tx_id), ''), provider_intent_id),
        webhook_verified_at = now(),
        failure_reason = ''
    where id = v_intent.id;

    update public.ad_accounts
    set ad_balance_cents = ad_balance_cents + v_intent.usd_equivalent_cents
    where id = v_acc.id
    returning * into v_acc;

    v_op_key := 'intent_credit:' || v_intent.id::text;

    insert into public.ad_wallet_transactions (
      ad_account_id, owner_user_id, tx_type, amount_cents, amount_micro_usd,
      balance_after_cents, escrow_after_cents, currency, reference_type, reference_id,
      idempotency_key, description, actor_user_id
    )
    values (
      v_acc.id, v_acc.owner_user_id, 'credit', v_intent.usd_equivalent_cents, v_intent.usd_equivalent_cents * 10000,
      v_acc.ad_balance_cents, v_acc.escrow_reserved_cents, v_intent.currency,
      'ad_payment_intent', v_intent.id::text, v_op_key,
      'شحن رصيد إعلاني مؤكد (' || upper(v_intent.provider) || ')', v_intent.owner_user_id
    )
    on conflict (idempotency_key) do nothing;

    insert into public.ledger_entries (
      account_user_id, bucket, delta_amount, delta_micro_usd, reference_type, reference_id, idempotency_key, description
    )
    values (
      v_acc.owner_user_id, 'advertiser_credit', v_intent.usd_equivalent_cents, v_intent.usd_equivalent_cents * 10000,
      'ad_payment_intent', v_intent.id::text, v_op_key,
      'شحن رصيد الحساب الإعلاني ' || v_acc.account_code
    )
    on conflict (idempotency_key) do nothing;

    if v_intent.save_card and length(trim(coalesce(p_card_last4, ''))) = 4 then
      insert into public.ad_payment_methods (
        owner_user_id, ad_account_id, method_type, label, last4,
        holder_name, gateway_provider, provider_token_ref, is_default, status
      )
      values (
        v_acc.owner_user_id, v_acc.id,
        case when lower(p_card_brand) = 'mastercard' then 'mastercard' else 'visa' end,
        upper(coalesce(nullif(p_card_brand, ''), 'VISA')) || ' •••• ' || trim(p_card_last4),
        trim(p_card_last4),
        v_acc.business_name,
        case when v_intent.provider like 'paymob%' then 'paymob' else 'kashier' end,
        coalesce(p_card_token_ref, ''),
        true,
        'verified'
      );
    end if;

    v_sub_cents := round(v_intent.amount_cents / 1.14)::bigint;
    v_vat_cents := greatest(0, v_intent.amount_cents - v_sub_cents);
    v_inv_no := 'INV-EGY-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(v_intent.id::text, 1, 6));

    insert into public.ad_invoices (
      owner_user_id, ad_account_id, payment_intent_id, invoice_number, entry_type,
      amount_cents, subtotal_cents, vat_cents, tax_id, currency, payment_method_label, campaign_title, status
    )
    values (
      v_acc.owner_user_id, v_acc.id, v_intent.id, v_inv_no, 'credit_topup',
      v_intent.amount_cents, v_sub_cents, v_vat_cents, v_acc.tax_id, v_intent.currency,
      upper(v_intent.provider) || case when p_card_last4 <> '' then ' •••• ' || p_card_last4 else '' end,
      'شحن رصيد إعلاني مؤكد', 'paid'
    )
    returning id into v_inv_id;

    return jsonb_build_object(
      'ok', true,
      'status', 'succeeded',
      'ad_balance_cents', v_acc.ad_balance_cents,
      'invoice_id', v_inv_id,
      'invoice_number', v_inv_no
    );
  end if;

  if p_outcome = 'refunded' then
    if v_intent.status <> 'succeeded' then
      raise exception 'ONLY_SUCCEEDED_INTENT_CAN_BE_REFUNDED';
    end if;
    if v_acc.ad_balance_cents < v_intent.usd_equivalent_cents then
      raise exception 'INSUFFICIENT_UNRESERVED_BALANCE_FOR_REFUND';
    end if;

    update public.ad_payment_intents set status = 'refunded', updated_at = now() where id = v_intent.id;

    update public.ad_accounts
    set ad_balance_cents = ad_balance_cents - v_intent.usd_equivalent_cents
    where id = v_acc.id
    returning * into v_acc;

    v_op_key := 'intent_refund:' || v_intent.id::text;
    insert into public.ad_wallet_transactions (
      ad_account_id, owner_user_id, tx_type, amount_cents, amount_micro_usd,
      balance_after_cents, escrow_after_cents, currency, reference_type, reference_id,
      idempotency_key, description, actor_user_id
    )
    values (
      v_acc.id, v_acc.owner_user_id, 'refund', v_intent.usd_equivalent_cents, v_intent.usd_equivalent_cents * 10000,
      v_acc.ad_balance_cents, v_acc.escrow_reserved_cents, v_intent.currency,
      'ad_payment_intent', v_intent.id::text, v_op_key,
      'استرداد مبلغ شحن إعلاني', v_intent.owner_user_id
    )
    on conflict (idempotency_key) do nothing;

    update public.ad_invoices set status = 'refunded' where payment_intent_id = v_intent.id;

    return jsonb_build_object('ok', true, 'status', 'refunded', 'ad_balance_cents', v_acc.ad_balance_cents);
  end if;

  raise exception 'UNSUPPORTED_PAYMENT_OUTCOME';
end;
$$;

revoke all on function public.settle_ad_payment_intent_service(uuid, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.settle_ad_payment_intent_service(uuid, text, text, text, text, text, text) to service_role;

-- 2. Unify credit_paid_order ad_credit into ad_accounts.ad_balance_cents
create or replace function public.credit_paid_order(
  p_order_id uuid,
  p_provider_order_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.payment_orders%rowtype;
  v_new_stars bigint;
  v_acc_id uuid;
  v_code text;
begin
  perform set_config('app.admin_override', 'true', true);

  select * into v_order from public.payment_orders where id = p_order_id for update;
  if v_order.id is null then
    raise exception 'ORDER_NOT_FOUND';
  end if;
  if v_order.status = 'paid' then
    return jsonb_build_object('already_paid', true, 'order_id', v_order.id);
  end if;

  update public.payment_orders
  set status = 'paid',
      provider_order_id = coalesce(p_provider_order_id, provider_order_id),
      paid_at = now()
  where id = p_order_id;

  if v_order.purpose = 'stars_topup' and v_order.stars_amount > 0 then
    insert into public.wallet_accounts (user_id, stars_balance)
    values (v_order.user_id, v_order.stars_amount)
    on conflict (user_id) do update
    set stars_balance = public.wallet_accounts.stars_balance + v_order.stars_amount
    returning stars_balance into v_new_stars;

    insert into public.ledger_entries (
      account_user_id, bucket, delta_amount, reference_type, reference_id, idempotency_key, description
    )
    values (
      v_order.user_id, 'stars', v_order.stars_amount, 'payment_stars_topup', v_order.id::text,
      'order_credit:' || v_order.id::text,
      'شحن +' || v_order.stars_amount::text || ' ★ عبر ' || upper(v_order.provider)
    )
    on conflict (idempotency_key) do nothing;
  elsif v_order.purpose = 'ad_credit' then
    select id into v_acc_id from public.ad_accounts where owner_user_id = v_order.user_id order by created_at asc limit 1;
    if v_acc_id is null then
      v_code := 'EGY-AD-' || lpad((floor(random() * 89999999 + 10000000))::bigint::text, 8, '0');
      insert into public.ad_accounts (owner_user_id, account_code, ad_balance_cents)
      values (v_order.user_id, v_code, v_order.amount_cents)
      returning id into v_acc_id;
      insert into public.ad_account_members (ad_account_id, user_id, role, status)
      values (v_acc_id, v_order.user_id, 'owner', 'active') on conflict do nothing;
    else
      update public.ad_accounts set ad_balance_cents = ad_balance_cents + v_order.amount_cents where id = v_acc_id;
    end if;

    insert into public.ledger_entries (
      account_user_id, bucket, delta_amount, delta_micro_usd, reference_type, reference_id, idempotency_key, description
    )
    values (
      v_order.user_id, 'advertiser_credit', v_order.amount_cents, v_order.amount_cents * 10000,
      'payment_ad_credit', v_order.id::text, 'order_credit:' || v_order.id::text,
      'شحن رصيد إعلانات عبر ' || upper(v_order.provider)
    )
    on conflict (idempotency_key) do nothing;
  end if;

  return jsonb_build_object('already_paid', false, 'order_id', v_order.id, 'new_stars_balance', v_new_stars);
end;
$$;

revoke all on function public.credit_paid_order(uuid, text) from public, anon, authenticated;
grant execute on function public.credit_paid_order(uuid, text) to service_role;

-- 3. Server-Only Pixel Event Ingestion & Click-Through Attribution RPC (service_role ONLY!)
create or replace function public.ingest_pixel_event_service(
  p_pixel_code text,
  p_event_name text,
  p_event_id text,
  p_egclid uuid default null,
  p_value_cents bigint default 0,
  p_currency text default 'EGP',
  p_page_url text default '',
  p_domain text default '',
  p_consent_granted boolean default true,
  p_source text default 'browser',
  p_ip_hash text default '',
  p_ua_hash text default '',
  p_metadata jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_px public.ad_pixels%rowtype;
  v_tok public.ad_delivery_tokens%rowtype;
  v_camp_id uuid := null;
  v_set_id uuid := null;
  v_cr_id uuid := null;
  v_ev_row_id uuid;
  v_is_conv boolean;
begin
  perform set_config('app.admin_override', 'true', true);

  select * into v_px from public.ad_pixels where pixel_code = trim(coalesce(p_pixel_code, '')) and status = 'active';
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'PIXEL_NOT_FOUND_OR_INACTIVE');
  end if;

  if v_px.require_consent and not coalesce(p_consent_granted, false) then
    return jsonb_build_object('ok', false, 'reason', 'USER_CONSENT_REQUIRED');
  end if;

  if length(trim(coalesce(p_event_name, ''))) < 2 or length(trim(coalesce(p_event_id, ''))) < 4 then
    return jsonb_build_object('ok', false, 'reason', 'INVALID_EVENT_NAME_OR_ID');
  end if;

  if exists (
    select 1 from public.ad_pixel_events
    where pixel_id = v_px.id and event_name = trim(p_event_name) and event_id = trim(p_event_id)
  ) then
    return jsonb_build_object('ok', true, 'deduplicated', true, 'reason', 'DUPLICATE_EVENT_ID');
  end if;

  if p_egclid is not null then
    select * into v_tok
    from public.ad_delivery_tokens
    where id = p_egclid
      and ad_account_id = v_px.ad_account_id
      and (
        (click_at is not null and click_at >= now() - interval '7 days')
        or (impression_at is not null and impression_at >= now() - interval '1 day')
      );
    if found then
      v_camp_id := v_tok.campaign_id;
      v_set_id := v_tok.ad_set_id;
      v_cr_id := v_tok.creative_id;
    end if;
  end if;

  insert into public.ad_pixel_events (
    pixel_id, ad_account_id, event_name, event_id, egclid,
    attributed_campaign_id, attributed_ad_set_id, attributed_creative_id,
    value_cents, currency, page_url, domain, consent_granted, source,
    ip_hash, ua_hash, metadata
  )
  values (
    v_px.id, v_px.ad_account_id, trim(p_event_name), trim(p_event_id), p_egclid,
    v_camp_id, v_set_id, v_cr_id,
    greatest(0, coalesce(p_value_cents, 0)),
    upper(coalesce(nullif(trim(p_currency), ''), 'EGP')),
    coalesce(p_page_url, ''), coalesce(p_domain, ''), coalesce(p_consent_granted, true),
    case when p_source in ('browser', 'server_capi', 'diagnostic_test') then p_source else 'browser' end,
    coalesce(p_ip_hash, ''), coalesce(p_ua_hash, ''), coalesce(p_metadata, '{}'::jsonb)
  )
  returning id into v_ev_row_id;

  update public.ad_pixels
  set events_count = events_count + 1,
      last_event_at = now()
  where id = v_px.id;

  v_is_conv := trim(p_event_name) in ('Lead', 'Purchase', 'CompleteRegistration', 'Subscribe', 'AddToCart');

  if v_is_conv and v_camp_id is not null and v_set_id is not null and v_cr_id is not null then
    update public.ad_campaigns
    set conversions_count = conversions_count + 1,
        conversions_value_cents = conversions_value_cents + greatest(0, coalesce(p_value_cents, 0))
    where id = v_camp_id;

    update public.ad_sets
    set conversions_count = conversions_count + 1,
        results_count = results_count + 1,
        conversions_value_cents = conversions_value_cents + greatest(0, coalesce(p_value_cents, 0))
    where id = v_set_id;

    update public.ad_creatives
    set conversions_count = conversions_count + 1,
        results_count = results_count + 1,
        conversions_value_cents = conversions_value_cents + greatest(0, coalesce(p_value_cents, 0))
    where id = v_cr_id;

    insert into public.ad_daily_metrics (
      metric_date, ad_account_id, campaign_id, ad_set_id, creative_id,
      placement, country_code, device_type, age_bucket, gender, conversions, conversion_value_cents
    )
    values (
      current_date, v_px.ad_account_id, v_camp_id, v_set_id, v_cr_id,
      coalesce(v_tok.placement, 'feed'), coalesce(v_tok.country_code, 'EG'), coalesce(v_tok.device_type, 'desktop'),
      coalesce(v_tok.age_bucket, 'unknown'), coalesce(v_tok.gender, 'unknown'),
      1, greatest(0, coalesce(p_value_cents, 0))
    )
    on conflict (metric_date, campaign_id, ad_set_id, creative_id, placement, country_code, device_type, age_bucket, gender)
    do update set
      conversions = public.ad_daily_metrics.conversions + 1,
      conversion_value_cents = public.ad_daily_metrics.conversion_value_cents + excluded.conversion_value_cents;
  end if;

  return jsonb_build_object(
    'ok', true,
    'event_row_id', v_ev_row_id,
    'attributed_campaign_id', v_camp_id,
    'conversion_counted', (v_is_conv and v_camp_id is not null)
  );
end;
$$;

revoke all on function public.ingest_pixel_event_service(text, text, text, uuid, bigint, text, text, text, boolean, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.ingest_pixel_event_service(text, text, text, uuid, bigint, text, text, text, boolean, text, text, text, jsonb) to service_role;

-- 4. Update submit_ad_lead to update ad_daily_metrics & ad_sets/ad_creatives
create or replace function public.submit_ad_lead(
  p_campaign_id uuid,
  p_lead_name text,
  p_lead_phone text,
  p_lead_email text default '',
  p_lead_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_camp public.ad_campaigns%rowtype;
  v_set_id uuid;
  v_cr_id uuid;
  v_lead_id uuid;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  if length(trim(coalesce(p_lead_name, ''))) < 2 or length(trim(coalesce(p_lead_phone, ''))) < 6 then
    raise exception 'INVALID_LEAD_INPUT';
  end if;

  select * into v_camp from public.ad_campaigns where id = p_campaign_id and status = 'active';
  if not found then
    raise exception 'CAMPAIGN_NOT_ACTIVE';
  end if;

  perform set_config('app.admin_override', 'true', true);

  insert into public.ad_leads (campaign_id, submitter_user_id, lead_name, lead_phone, lead_email, lead_note)
  values (p_campaign_id, v_uid, trim(p_lead_name), trim(p_lead_phone), trim(coalesce(p_lead_email, '')), trim(coalesce(p_lead_note, '')))
  returning id into v_lead_id;

  update public.ad_campaigns
  set leads_count = leads_count + 1,
      conversions_count = conversions_count + 1
  where id = p_campaign_id;

  select id into v_set_id from public.ad_sets where campaign_id = p_campaign_id order by created_at asc limit 1;
  select id into v_cr_id from public.ad_creatives where campaign_id = p_campaign_id order by created_at asc limit 1;

  if v_set_id is not null then
    update public.ad_sets set results_count = results_count + 1, conversions_count = conversions_count + 1 where id = v_set_id;
  end if;
  if v_cr_id is not null then
    update public.ad_creatives set results_count = results_count + 1, conversions_count = conversions_count + 1 where id = v_cr_id;
  end if;

  if v_camp.ad_account_id is not null and v_set_id is not null and v_cr_id is not null then
    insert into public.ad_daily_metrics (
      metric_date, ad_account_id, campaign_id, ad_set_id, creative_id, leads, conversions
    )
    values (current_date, v_camp.ad_account_id, v_camp.id, v_set_id, v_cr_id, 1, 1)
    on conflict (metric_date, campaign_id, ad_set_id, creative_id, placement, country_code, device_type, age_bucket, gender)
    do update set
      leads = public.ad_daily_metrics.leads + 1,
      conversions = public.ad_daily_metrics.conversions + 1;
  end if;

  return jsonb_build_object('ok', true, 'lead_id', v_lead_id);
end;
$$;

-- 5. 100% Real Analytics, Period Comparison & Breakdown Engine (Zero Fake Percentages!)
create or replace function public.get_ads_analytics_report(
  p_ad_account_id uuid,
  p_start_date date default (current_date - 29),
  p_end_date date default current_date,
  p_breakdown text default 'none'
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_days int := greatest(1, (p_end_date - p_start_date) + 1);
  v_prev_end date := p_start_date - 1;
  v_prev_start date := v_prev_end - (v_days - 1);
  v_curr jsonb;
  v_prev jsonb;
  v_daily jsonb;
  v_breakdowns jsonb := '[]'::jsonb;
  v_acc public.ad_accounts%rowtype;
  v_score int := 20;
begin
  if not public.can_read_ad_account(p_ad_account_id, v_uid) then
    raise exception 'FORBIDDEN_ANALYTICS_READ';
  end if;

  select * into v_acc from public.ad_accounts where id = p_ad_account_id;

  select jsonb_build_object(
    'impressions', coalesce(sum(m.impressions), 0),
    'reach', (
      select count(distinct rd.viewer_key)
      from public.ad_reach_dedup rd
      join public.ad_campaigns c2 on c2.id = rd.campaign_id
      where c2.ad_account_id = p_ad_account_id
        and rd.first_seen_date between p_start_date and p_end_date
    ),
    'clicks', coalesce(sum(m.clicks), 0),
    'leads', coalesce(sum(m.leads), 0),
    'conversions', coalesce(sum(m.conversions), 0),
    'conversion_value_cents', coalesce(sum(m.conversion_value_cents), 0),
    'spent_micro_usd', coalesce(sum(m.spent_micro_usd), 0)
  )
  into v_curr
  from public.ad_daily_metrics m
  where m.ad_account_id = p_ad_account_id
    and m.metric_date between p_start_date and p_end_date;

  select jsonb_build_object(
    'impressions', coalesce(sum(m.impressions), 0),
    'reach', (
      select count(distinct rd.viewer_key)
      from public.ad_reach_dedup rd
      join public.ad_campaigns c2 on c2.id = rd.campaign_id
      where c2.ad_account_id = p_ad_account_id
        and rd.first_seen_date between v_prev_start and v_prev_end
    ),
    'clicks', coalesce(sum(m.clicks), 0),
    'leads', coalesce(sum(m.leads), 0),
    'conversions', coalesce(sum(m.conversions), 0),
    'conversion_value_cents', coalesce(sum(m.conversion_value_cents), 0),
    'spent_micro_usd', coalesce(sum(m.spent_micro_usd), 0)
  )
  into v_prev
  from public.ad_daily_metrics m
  where m.ad_account_id = p_ad_account_id
    and m.metric_date between v_prev_start and v_prev_end;

  select coalesce(jsonb_agg(row_to_json(ds) order by ds.metric_date asc), '[]'::jsonb)
  into v_daily
  from (
    select
      d.day::date as metric_date,
      coalesce(sum(m.impressions), 0) as impressions,
      coalesce(sum(m.reach), 0) as reach,
      coalesce(sum(m.clicks), 0) as clicks,
      coalesce(sum(m.conversions), 0) as conversions,
      coalesce(sum(m.spent_micro_usd), 0) as spent_micro_usd
    from generate_series(p_start_date, p_end_date, interval '1 day') as d(day)
    left join public.ad_daily_metrics m
      on m.ad_account_id = p_ad_account_id and m.metric_date = d.day::date
    group by d.day
  ) ds;

  if p_breakdown in ('placement', 'country', 'device', 'age', 'gender') then
    select coalesce(jsonb_agg(row_to_json(br) order by br.spent_micro_usd desc, br.impressions desc), '[]'::jsonb)
    into v_breakdowns
    from (
      select
        case p_breakdown
          when 'placement' then m.placement
          when 'country' then m.country_code
          when 'device' then m.device_type
          when 'age' then m.age_bucket
          when 'gender' then m.gender
        end as segment,
        sum(m.impressions) as impressions,
        sum(m.reach) as reach,
        sum(m.clicks) as clicks,
        sum(m.conversions) as conversions,
        sum(m.conversion_value_cents) as conversion_value_cents,
        sum(m.spent_micro_usd) as spent_micro_usd
      from public.ad_daily_metrics m
      where m.ad_account_id = p_ad_account_id
        and m.metric_date between p_start_date and p_end_date
      group by 1
    ) br;
  end if;

  if v_acc.terms_accepted_at is not null then v_score := v_score + 20; end if;
  if v_acc.ad_balance_cents > 0 or v_acc.escrow_reserved_cents > 0 then v_score := v_score + 20; end if;
  if exists (select 1 from public.ad_pixels where ad_account_id = p_ad_account_id and events_count > 0) then v_score := v_score + 20; end if;
  if exists (select 1 from public.ad_campaigns where ad_account_id = p_ad_account_id and status = 'active') then v_score := v_score + 20; end if;

  return jsonb_build_object(
    'current', v_curr,
    'previous', v_prev,
    'daily_series', v_daily,
    'breakdowns', v_breakdowns,
    'opportunity_score', v_score,
    'period_days', v_days
  );
end;
$$;

revoke all on function public.get_ads_analytics_report(uuid, date, date, text) from public, anon;
grant execute on function public.get_ads_analytics_report(uuid, date, date, text) to authenticated;

-- 6. Admin Ad Moderation Queue, Appeals & Ad Account Governance Snapshot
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
      a.resolution_note,
      a.created_at,
      a.reviewed_at,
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

revoke all on function public.admin_get_ads_moderation_queue() from public, anon;
grant execute on function public.admin_get_ads_moderation_queue() to authenticated;
