-- ============================================================================
-- 032_ads_team_identity_and_spend_cap_hardening.sql
-- Hardens team/agency Advertiser RBAC identity resolution inside
-- upsert_ad_campaign_hierarchy, preserves spend_cap_cents >= 1000 check
-- constraint safety when 0 is passed, and aligns escrow reservation micro_usd
-- with get_ad_currency_fx_rate(v_acc.currency).
-- ============================================================================

create or replace function public.update_ad_account_business_profile(
  p_ad_account_id uuid,
  p_business_name text,
  p_country_code text default 'EG',
  p_currency text default 'EGP',
  p_timezone text default 'Africa/Cairo',
  p_industry text default 'general',
  p_tax_id text default '',
  p_business_address text default '',
  p_website_url text default '',
  p_spend_cap_cents bigint default 0,
  p_accept_terms boolean default false
)
returns public.ad_accounts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_acc public.ad_accounts;
  v_has_tx boolean;
begin
  if v_uid is null or not public.can_manage_ad_account(p_ad_account_id, v_uid) then
    raise exception 'FORBIDDEN_ACCOUNT_MANAGE';
  end if;
  if length(trim(coalesce(p_business_name, ''))) < 2 then
    raise exception 'INVALID_BUSINESS_NAME';
  end if;
  if trim(coalesce(p_website_url, '')) <> '' and trim(p_website_url) !~* '^https://[a-z0-9.-]+\.[a-z]{2,}' then
    raise exception 'INVALID_WEBSITE_URL_HTTPS_REQUIRED';
  end if;

  select exists (select 1 from public.ad_wallet_transactions where ad_account_id = p_ad_account_id) into v_has_tx;

  perform set_config('app.admin_override', 'true', true);

  update public.ad_accounts
  set business_name = trim(p_business_name),
      country_code = upper(coalesce(nullif(trim(p_country_code), ''), country_code)),
      currency = case
        when v_has_tx then currency
        when upper(coalesce(p_currency, currency)) = 'USD' then 'USD'
        else 'EGP'
      end,
      timezone = coalesce(nullif(trim(p_timezone), ''), timezone),
      industry = coalesce(nullif(trim(p_industry), ''), industry),
      tax_id = trim(coalesce(p_tax_id, '')),
      business_address = trim(coalesce(p_business_address, '')),
      website_url = trim(coalesce(p_website_url, '')),
      spend_cap_cents = case
        when coalesce(p_spend_cap_cents, 0) >= 1000 then p_spend_cap_cents
        else greatest(1000, spend_cap_cents)
      end,
      terms_accepted_at = case when coalesce(p_accept_terms, false) then coalesce(terms_accepted_at, now()) else terms_accepted_at end,
      onboarding_completed = case when coalesce(p_accept_terms, false) or terms_accepted_at is not null then true else onboarding_completed end,
      updated_at = now()
  where id = p_ad_account_id
  returning * into v_acc;

  insert into public.ad_audit_logs (ad_account_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata)
  values (
    p_ad_account_id, v_uid, coalesce(public.get_ad_account_role(p_ad_account_id, v_uid), 'admin'),
    'update_business_profile', 'ad_account', p_ad_account_id::text,
    jsonb_build_object('business_name', v_acc.business_name, 'country_code', v_acc.country_code, 'currency', v_acc.currency, 'spend_cap_cents', v_acc.spend_cap_cents)
  );

  return v_acc;
end;
$$;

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

  -- Authorized account writers (owner/admin/advertiser) may publish under their own profile OR the Ad Account Owner's profile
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
  end if;

  if v_submit_review then
    if v_flags && array['prohibited_gambling', 'prohibited_weapons', 'prohibited_adult_content']::text[] then
      v_target_status := 'rejected';
    else
      v_target_status := 'pending_review';
      v_delta_escrow := greatest(0, v_budget_cents - coalesce(v_existing_camp.escrow_reserved_cents, 0));
      if v_acc.ad_balance_cents < v_delta_escrow then
        raise exception 'INSUFFICIENT_AD_BALANCE';
      end if;
    end if;
  else
    v_target_status := 'draft';
  end if;

  select * into v_cfg from public.platform_pricing_config where id = 'global';
  v_cpm_cents := greatest(100, round(coalesce(v_cfg.base_cpm_micro_usd, 1000000) / 10000.0)::int);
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

    v_op_key := 'escrow_hold:' || v_camp_id::text || ':' || v_acc.escrow_reserved_cents::text || ':' || extract(epoch from clock_timestamp())::text;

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
    );

    insert into public.ledger_entries (
      account_user_id, bucket, delta_amount, delta_micro_usd, reference_type, reference_id, idempotency_key, description
    )
    values (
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
