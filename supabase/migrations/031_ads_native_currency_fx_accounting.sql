-- Egygram v21 (031): Exact Native Account Currency (EGP / USD) + Micro-USD FX Conservation Across Wallet, Escrow, Delivery & Analytics

create or replace function public.get_ad_currency_fx_rate(p_currency text)
returns numeric
language sql
stable
security definer
set search_path = public
as $$
  select case
    when upper(coalesce(p_currency, 'EGP')) = 'USD' then 1::numeric
    else coalesce(
      (select greatest(1::numeric, least(1000::numeric, usd_to_egp_rate)) from public.platform_settings where id = 'global' limit 1),
      50::numeric
    )
  end;
$$;

grant execute on function public.get_ad_currency_fx_rate(text) to anon, authenticated, service_role;

-- Update is_campaign_deliverable to honor native currency FX rate on escrow check
create or replace function public.is_campaign_deliverable(p_campaign_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.ad_campaigns c
    left join public.ad_accounts a on a.id = c.ad_account_id
    where c.id = p_campaign_id
      and c.status = 'active'
      and (a.id is null or a.status = 'active')
      and c.start_at <= now()
      and (c.end_at is null or c.end_at > now())
      and round((c.escrow_reserved_cents * 10000)::numeric / public.get_ad_currency_fx_rate(coalesce(a.currency, 'EGP'))) >= (c.spent_micro_usd + 200)
  );
$$;

-- Update toggle_ad_campaign_pause to honor native currency FX rate
create or replace function public.toggle_ad_campaign_pause(
  p_campaign_id uuid,
  p_paused boolean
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
  v_fx numeric;
  v_next text;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  perform set_config('app.admin_override', 'true', true);

  select * into v_camp from public.ad_campaigns where id = p_campaign_id for update;
  if not found then
    raise exception 'CAMPAIGN_NOT_FOUND';
  end if;

  if v_camp.advertiser_user_id <> v_uid and not public.can_write_ad_campaigns(v_camp.ad_account_id, v_uid) then
    raise exception 'FORBIDDEN_CAMPAIGN_WRITE';
  end if;

  if p_paused then
    if v_camp.status not in ('active', 'paused') then
      raise exception 'ONLY_ACTIVE_CAMPAIGN_CAN_BE_PAUSED';
    end if;
    v_next := 'paused';
  else
    select * into v_acc from public.ad_accounts where id = v_camp.ad_account_id;
    if v_acc.status <> 'active' then
      raise exception 'AD_ACCOUNT_NOT_ACTIVE';
    end if;
    if v_camp.status <> 'paused' or v_camp.reviewed_at is null then
      raise exception 'CAMPAIGN_REQUIRES_ADMIN_REVIEW_BEFORE_ACTIVATION';
    end if;
    v_fx := public.get_ad_currency_fx_rate(v_acc.currency);
    if round((v_camp.escrow_reserved_cents * 10000)::numeric / v_fx) < (v_camp.spent_micro_usd + 200) then
      raise exception 'CAMPAIGN_ESCROW_EXHAUSTED';
    end if;
    v_next := 'active';
  end if;

  update public.ad_campaigns set status = v_next where id = v_camp.id;
  update public.ad_sets set status = v_next where campaign_id = v_camp.id and status in ('active', 'paused');
  update public.ad_creatives set status = v_next where campaign_id = v_camp.id and status in ('active', 'paused');

  insert into public.ad_audit_logs (ad_account_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata)
  values (
    v_camp.ad_account_id, v_uid, coalesce(public.get_ad_account_role(v_camp.ad_account_id, v_uid), 'advertiser'),
    case when p_paused then 'pause_campaign' else 'resume_campaign' end,
    'ad_campaign', v_camp.id::text, jsonb_build_object('status', v_next)
  );

  return jsonb_build_object('ok', true, 'campaign_id', v_camp.id, 'status', v_next);
end;
$$;

-- Update stop_campaign_and_refund_escrow to refund exact native currency minor units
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
  v_spent_ceil_cents bigint;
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

  v_spent_ceil_cents := ceil((v_camp.spent_micro_usd::numeric * v_fx) / 10000.0)::bigint;
  v_refund_cents := greatest(0, v_camp.escrow_reserved_cents - v_spent_ceil_cents);

  if v_refund_cents > 0 and v_acc.id is not null then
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

  update public.ad_campaigns
  set status = v_final_status,
      escrow_reserved_cents = least(escrow_reserved_cents, v_spent_ceil_cents),
      spent_cents = v_spent_ceil_cents,
      archived_at = case when v_final_status = 'archived' then now() else archived_at end
  where id = v_camp.id;

  update public.ad_sets set status = v_final_status where campaign_id = v_camp.id;
  update public.ad_creatives set status = v_final_status where campaign_id = v_camp.id;

  insert into public.ad_audit_logs (ad_account_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata)
  values (
    v_camp.ad_account_id, v_uid, coalesce(public.get_ad_account_role(v_camp.ad_account_id, v_uid), 'owner'),
    'stop_and_refund_campaign', 'ad_campaign', v_camp.id::text,
    jsonb_build_object('status', v_final_status, 'refunded_cents', v_refund_cents, 'currency', coalesce(v_acc.currency, 'EGP'))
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

-- Update admin_moderate_ad_campaign to honor native currency FX rate on refund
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
  v_fx numeric := 1;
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
    select * into v_acc from public.ad_accounts where id = v_camp.ad_account_id for update;
    if found then
      v_fx := public.get_ad_currency_fx_rate(v_acc.currency);
      v_spent_ceil := ceil((v_camp.spent_micro_usd::numeric * v_fx) / 10000.0)::bigint;
      v_refund := greatest(0, v_camp.escrow_reserved_cents - v_spent_ceil);
      if v_refund > 0 then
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
          v_acc.id, v_acc.owner_user_id, 'release', v_refund, round((v_refund * 10000)::numeric / v_fx)::bigint,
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

-- Update serve_targeted_ads to evaluate escrow & spend cap in account native currency FX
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

-- Update settle_ad_delivery_event_service to maintain exact native spent_cents + micro_usd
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
    'new_unique_reach', v_new_reach = 1
  );
end;
$$;

revoke all on function public.settle_ad_delivery_event_service(uuid, text, uuid, text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.settle_ad_delivery_event_service(uuid, text, uuid, text, text, text, boolean) to service_role;

-- Update settle_ad_payment_intent_service to credit exact native currency amount to ad_accounts.ad_balance_cents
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
  v_credit_native_cents bigint;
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

  -- Compute exact credit in Ad Account native currency minor units
  if upper(v_intent.currency) = upper(v_acc.currency) then
    v_credit_native_cents := v_intent.amount_cents;
  elsif upper(v_acc.currency) = 'EGP' then
    v_credit_native_cents := round(v_intent.usd_equivalent_cents * public.get_ad_currency_fx_rate('EGP'))::bigint;
  else
    v_credit_native_cents := v_intent.usd_equivalent_cents;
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
    set ad_balance_cents = ad_balance_cents + v_credit_native_cents
    where id = v_acc.id
    returning * into v_acc;

    v_op_key := 'intent_credit:' || v_intent.id::text;

    insert into public.ad_wallet_transactions (
      ad_account_id, owner_user_id, tx_type, amount_cents, amount_micro_usd,
      balance_after_cents, escrow_after_cents, currency, reference_type, reference_id,
      idempotency_key, description, actor_user_id
    )
    values (
      v_acc.id, v_acc.owner_user_id, 'credit', v_credit_native_cents, v_intent.usd_equivalent_cents * 10000,
      v_acc.ad_balance_cents, v_acc.escrow_reserved_cents, v_acc.currency,
      'ad_payment_intent', v_intent.id::text, v_op_key,
      'شحن رصيد إعلاني مؤكد (' || upper(v_intent.provider) || ')', v_intent.owner_user_id
    )
    on conflict (idempotency_key) do nothing;

    insert into public.ledger_entries (
      account_user_id, bucket, delta_amount, delta_micro_usd, reference_type, reference_id, idempotency_key, description
    )
    values (
      v_acc.owner_user_id, 'advertiser_credit', v_credit_native_cents, v_intent.usd_equivalent_cents * 10000,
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
      'credited_native_cents', v_credit_native_cents,
      'currency', v_acc.currency,
      'ad_balance_cents', v_acc.ad_balance_cents,
      'invoice_id', v_inv_id,
      'invoice_number', v_inv_no
    );
  end if;

  if p_outcome = 'refunded' then
    if v_intent.status <> 'succeeded' then
      raise exception 'ONLY_SUCCEEDED_INTENT_CAN_BE_REFUNDED';
    end if;
    if v_acc.ad_balance_cents < v_credit_native_cents then
      raise exception 'INSUFFICIENT_UNRESERVED_BALANCE_FOR_REFUND';
    end if;

    update public.ad_payment_intents set status = 'refunded', updated_at = now() where id = v_intent.id;

    update public.ad_accounts
    set ad_balance_cents = ad_balance_cents - v_credit_native_cents
    where id = v_acc.id
    returning * into v_acc;

    v_op_key := 'intent_refund:' || v_intent.id::text;
    insert into public.ad_wallet_transactions (
      ad_account_id, owner_user_id, tx_type, amount_cents, amount_micro_usd,
      balance_after_cents, escrow_after_cents, currency, reference_type, reference_id,
      idempotency_key, description, actor_user_id
    )
    values (
      v_acc.id, v_acc.owner_user_id, 'refund', v_credit_native_cents, v_intent.usd_equivalent_cents * 10000,
      v_acc.ad_balance_cents, v_acc.escrow_reserved_cents, v_acc.currency,
      'ad_payment_intent', v_intent.id::text, v_op_key,
      'استرداد مبلغ شحن إعلاني', v_intent.owner_user_id
    )
    on conflict (idempotency_key) do nothing;

    update public.ad_invoices set status = 'refunded' where payment_intent_id = v_intent.id;

    return jsonb_build_object('ok', true, 'status', 'refunded', 'ad_balance_cents', v_acc.ad_balance_cents, 'currency', v_acc.currency);
  end if;

  raise exception 'UNSUPPORTED_PAYMENT_OUTCOME';
end;
$$;

revoke all on function public.settle_ad_payment_intent_service(uuid, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.settle_ad_payment_intent_service(uuid, text, text, text, text, text, text) to service_role;

-- Update get_ads_analytics_report to also expose currency & fx_rate for accurate native spend formatting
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
  v_fx numeric;
  v_score int := 20;
begin
  if not public.can_read_ad_account(p_ad_account_id, v_uid) then
    raise exception 'FORBIDDEN_ANALYTICS_READ';
  end if;

  select * into v_acc from public.ad_accounts where id = p_ad_account_id;
  v_fx := public.get_ad_currency_fx_rate(v_acc.currency);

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
    'spent_micro_usd', coalesce(sum(m.spent_micro_usd), 0),
    'spent_native_cents', ceil((coalesce(sum(m.spent_micro_usd), 0)::numeric * v_fx) / 10000.0)::bigint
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
    'spent_micro_usd', coalesce(sum(m.spent_micro_usd), 0),
    'spent_native_cents', ceil((coalesce(sum(m.spent_micro_usd), 0)::numeric * v_fx) / 10000.0)::bigint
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
      coalesce(sum(m.spent_micro_usd), 0) as spent_micro_usd,
      ceil((coalesce(sum(m.spent_micro_usd), 0)::numeric * v_fx) / 10000.0)::bigint as spent_native_cents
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
        sum(m.spent_micro_usd) as spent_micro_usd,
        ceil((sum(m.spent_micro_usd)::numeric * v_fx) / 10000.0)::bigint as spent_native_cents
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
    'currency', v_acc.currency,
    'fx_rate', v_fx,
    'current', v_curr,
    'previous', v_prev,
    'daily_series', v_daily,
    'breakdowns', v_breakdowns,
    'opportunity_score', v_score,
    'period_days', v_days
  );
end;
$$;
