-- Egygram v21 (028): Ads Platform Multi-Account RBAC, Business Profile, Policy Scanner & 3-Tier Campaign Escrow Lifecycle

-- 1. Retire Direct Client Execution of Legacy Unsafe Ad RPCs
do $$
begin
  revoke all on function public.create_ad_campaign(text, uuid, text, text, text, text, text, text, text, text, text, text, text, text, bigint, bigint) from public, anon, authenticated;
exception when undefined_function then null;
end $$;

do $$
begin
  revoke all on function public.record_verified_ad_view(uuid, integer, jsonb, uuid) from public, anon, authenticated;
exception when undefined_function then null;
end $$;

do $$
begin
  revoke all on function public.create_ad_credit_invoice(bigint, text, text) from public, anon, authenticated;
exception when undefined_function then null;
end $$;

do $$
begin
  revoke all on function public.record_pixel_test_event(uuid) from public, anon, authenticated;
exception when undefined_function then null;
end $$;

-- 2. Automated Ad Policy Compliance Scanner (Server-Side)
create or replace function public.evaluate_ad_policy_violations(
  p_title text,
  p_text text,
  p_destination_url text default ''
)
returns text[]
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_blob text := lower(coalesce(p_title, '') || ' ' || coalesce(p_text, ''));
  v_url text := trim(coalesce(p_destination_url, ''));
  v_flags text[] := '{}'::text[];
  v_custom_kw text[];
  v_kw text;
begin
  if v_blob ~ '(casino|gambling|betting|قمار|مراهنات|كازينو)' then
    v_flags := array_append(v_flags, 'prohibited_gambling');
  end if;
  if v_blob ~ '(weapon|explosive|gun|سلاح|ذخيرة|متفجرات)' then
    v_flags := array_append(v_flags, 'prohibited_weapons');
  end if;
  if v_blob ~ '(18\+|porn|xxx|إباحي)' then
    v_flags := array_append(v_flags, 'prohibited_adult_content');
  end if;
  if v_blob ~ '(guaranteed profit 1000%|ponzi|ربح مضمون 1000%|ضاعف أموالك فوراً)' then
    v_flags := array_append(v_flags, 'deceptive_financial_claim');
  end if;

  select coalesce(auto_mod_keywords, '{}'::text[]) into v_custom_kw
  from public.platform_pricing_config where id = 'global';

  if v_custom_kw is not null then
    foreach v_kw in array v_custom_kw loop
      if length(trim(v_kw)) > 1 and position(lower(trim(v_kw)) in v_blob) > 0 then
        v_flags := array_append(v_flags, 'keyword:' || trim(v_kw));
      end if;
    end loop;
  end if;

  if v_url <> '' then
    if v_url !~* '^https://[a-z0-9.-]+\.[a-z]{2,}' then
      v_flags := array_append(v_flags, 'invalid_or_insecure_destination_url');
    end if;
    if v_url ~* '(javascript:|data:|vbscript:)' then
      v_flags := array_append(v_flags, 'malicious_url_scheme');
    end if;
  end if;

  return v_flags;
end;
$$;

-- 3. Multi-Account Management, Business Settings, Team RBAC & Invitations
create or replace function public.ensure_my_ad_account(p_business_name text default null)
returns public.ad_accounts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_acc public.ad_accounts;
  v_code text;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select a.* into v_acc
  from public.ad_accounts a
  where a.owner_user_id = v_uid
     or exists (
       select 1 from public.ad_account_members m
       where m.ad_account_id = a.id and m.user_id = v_uid and m.status = 'active'
     )
  order by (a.owner_user_id = v_uid) desc, a.created_at asc
  limit 1;

  if found then
    return v_acc;
  end if;

  perform set_config('app.admin_override', 'true', true);
  v_code := 'EGY-AD-' || lpad((floor(random() * 89999999 + 10000000))::bigint::text, 8, '0');

  insert into public.ad_accounts (owner_user_id, account_code, business_name, currency, country_code, timezone)
  values (
    v_uid,
    v_code,
    coalesce(nullif(trim(p_business_name), ''), 'حساب إعلانات إيجي غرام'),
    'EGP',
    'EG',
    'Africa/Cairo'
  )
  returning * into v_acc;

  insert into public.ad_account_members (ad_account_id, user_id, role, status)
  values (v_acc.id, v_uid, 'owner', 'active')
  on conflict (ad_account_id, user_id) do update set role = 'owner', status = 'active';

  insert into public.ad_audit_logs (ad_account_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata)
  values (v_acc.id, v_uid, 'owner', 'create_ad_account', 'ad_account', v_acc.id::text, jsonb_build_object('account_code', v_code));

  return v_acc;
end;
$$;

create or replace function public.list_my_ad_accounts()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_rows jsonb;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  perform public.ensure_my_ad_account(null);

  select coalesce(jsonb_agg(row_to_json(q) order by q.is_owner desc, q.created_at asc), '[]'::jsonb)
  into v_rows
  from (
    select
      a.*,
      public.get_ad_account_role(a.id, v_uid) as my_role,
      (a.owner_user_id = v_uid) as is_owner
    from public.ad_accounts a
    where public.can_read_ad_account(a.id, v_uid)
      and (
        a.owner_user_id = v_uid
        or exists (
          select 1 from public.ad_account_members m
          where m.ad_account_id = a.id and m.user_id = v_uid and m.status = 'active'
        )
      )
  ) q;

  return v_rows;
end;
$$;

create or replace function public.create_new_ad_account(
  p_business_name text,
  p_country_code text default 'EG',
  p_currency text default 'EGP',
  p_timezone text default 'Africa/Cairo',
  p_industry text default 'general',
  p_tax_id text default '',
  p_accept_terms boolean default true
)
returns public.ad_accounts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_acc public.ad_accounts;
  v_code text;
  v_count int;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  if length(trim(coalesce(p_business_name, ''))) < 2 then
    raise exception 'INVALID_BUSINESS_NAME';
  end if;

  select count(*) into v_count from public.ad_accounts where owner_user_id = v_uid;
  if v_count >= 10 then
    raise exception 'MAX_AD_ACCOUNTS_REACHED';
  end if;

  perform set_config('app.admin_override', 'true', true);
  v_code := 'EGY-AD-' || lpad((floor(random() * 89999999 + 10000000))::bigint::text, 8, '0');

  insert into public.ad_accounts (
    owner_user_id, account_code, business_name, country_code, currency,
    timezone, industry, tax_id, terms_accepted_at, onboarding_completed
  )
  values (
    v_uid,
    v_code,
    trim(p_business_name),
    upper(coalesce(nullif(trim(p_country_code), ''), 'EG')),
    case when upper(coalesce(p_currency, 'EGP')) = 'USD' then 'USD' else 'EGP' end,
    coalesce(nullif(trim(p_timezone), ''), 'Africa/Cairo'),
    coalesce(nullif(trim(p_industry), ''), 'general'),
    trim(coalesce(p_tax_id, '')),
    case when coalesce(p_accept_terms, false) then now() else null end,
    coalesce(p_accept_terms, false)
  )
  returning * into v_acc;

  insert into public.ad_account_members (ad_account_id, user_id, role, status)
  values (v_acc.id, v_uid, 'owner', 'active')
  on conflict (ad_account_id, user_id) do update set role = 'owner', status = 'active';

  insert into public.ad_audit_logs (ad_account_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata)
  values (v_acc.id, v_uid, 'owner', 'create_ad_account', 'ad_account', v_acc.id::text, jsonb_build_object('business_name', v_acc.business_name, 'currency', v_acc.currency));

  return v_acc;
end;
$$;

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
      spend_cap_cents = greatest(0, coalesce(p_spend_cap_cents, spend_cap_cents)),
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

create or replace function public.accept_ad_account_terms(p_ad_account_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if not public.can_manage_ad_account(p_ad_account_id, v_uid) then
    raise exception 'FORBIDDEN_ACCOUNT_ACCESS';
  end if;

  perform set_config('app.admin_override', 'true', true);
  update public.ad_accounts
  set terms_accepted_at = coalesce(terms_accepted_at, now()),
      onboarding_completed = true
  where id = p_ad_account_id;

  insert into public.ad_audit_logs (ad_account_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata)
  values (p_ad_account_id, v_uid, coalesce(public.get_ad_account_role(p_ad_account_id, v_uid), 'admin'), 'accept_ad_terms', 'ad_account', p_ad_account_id::text, '{}'::jsonb);

  return jsonb_build_object('ok', true, 'accepted_at', now());
end;
$$;

create or replace function public.invite_or_assign_ad_account_member(
  p_ad_account_id uuid,
  p_identifier text,
  p_role text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean text := lower(regexp_replace(trim(coalesce(p_identifier, '')), '^@', ''));
  v_target_uid uuid;
  v_inv_id uuid;
  v_token text;
begin
  if v_uid is null or not public.can_manage_ad_account(p_ad_account_id, v_uid) then
    raise exception 'FORBIDDEN_ACCOUNT_MANAGE';
  end if;
  if p_role not in ('admin', 'advertiser', 'analyst') then
    raise exception 'INVALID_MEMBER_ROLE';
  end if;
  if length(v_clean) < 3 then
    raise exception 'INVALID_IDENTIFIER';
  end if;

  select id into v_target_uid
  from public.profiles
  where lower(handle) = v_clean
  limit 1;

  insert into public.ad_account_invitations (
    ad_account_id, invitee_identifier, target_user_id, role, invited_by, status
  )
  values (
    p_ad_account_id, v_clean, v_target_uid, p_role, v_uid,
    case when v_target_uid is not null then 'accepted' else 'pending' end
  )
  returning id, invite_token into v_inv_id, v_token;

  if v_target_uid is not null then
    insert into public.ad_account_members (ad_account_id, user_id, role, status, invited_by)
    values (p_ad_account_id, v_target_uid, p_role, 'active', v_uid)
    on conflict (ad_account_id, user_id)
    do update set role = excluded.role, status = 'active', updated_at = now();
  end if;

  insert into public.ad_audit_logs (ad_account_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata)
  values (
    p_ad_account_id, v_uid, coalesce(public.get_ad_account_role(p_ad_account_id, v_uid), 'owner'),
    'invite_member', 'ad_account_member', coalesce(v_target_uid::text, v_inv_id::text),
    jsonb_build_object('identifier', v_clean, 'role', p_role, 'direct_assigned', v_target_uid is not null)
  );

  return jsonb_build_object(
    'ok', true,
    'invitation_id', v_inv_id,
    'invite_token', v_token,
    'direct_assigned', v_target_uid is not null,
    'target_user_id', v_target_uid
  );
end;
$$;

create or replace function public.accept_ad_account_invitation(p_invite_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_inv public.ad_account_invitations%rowtype;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select * into v_inv
  from public.ad_account_invitations
  where invite_token = trim(coalesce(p_invite_token, ''))
    and status = 'pending'
    and expires_at > now()
  for update;

  if not found then
    raise exception 'INVITATION_INVALID_OR_EXPIRED';
  end if;

  if v_inv.target_user_id is not null and v_inv.target_user_id <> v_uid then
    raise exception 'INVITATION_TARGET_MISMATCH';
  end if;

  update public.ad_account_invitations
  set status = 'accepted', target_user_id = v_uid
  where id = v_inv.id;

  insert into public.ad_account_members (ad_account_id, user_id, role, status, invited_by)
  values (v_inv.ad_account_id, v_uid, v_inv.role, 'active', v_inv.invited_by)
  on conflict (ad_account_id, user_id)
  do update set role = excluded.role, status = 'active', updated_at = now();

  insert into public.ad_audit_logs (ad_account_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata)
  values (v_inv.ad_account_id, v_uid, v_inv.role, 'accept_invitation', 'ad_account_member', v_uid::text, jsonb_build_object('invitation_id', v_inv.id));

  return jsonb_build_object('ok', true, 'ad_account_id', v_inv.ad_account_id, 'role', v_inv.role);
end;
$$;

create or replace function public.remove_ad_account_member(
  p_ad_account_id uuid,
  p_member_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
begin
  if v_uid is null or not public.can_manage_ad_account(p_ad_account_id, v_uid) then
    raise exception 'FORBIDDEN_ACCOUNT_MANAGE';
  end if;
  select owner_user_id into v_owner from public.ad_accounts where id = p_ad_account_id;
  if p_member_user_id = v_owner then
    raise exception 'CANNOT_REMOVE_ACCOUNT_OWNER';
  end if;

  update public.ad_account_members
  set status = 'revoked', updated_at = now()
  where ad_account_id = p_ad_account_id and user_id = p_member_user_id;

  insert into public.ad_audit_logs (ad_account_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata)
  values (p_ad_account_id, v_uid, coalesce(public.get_ad_account_role(p_ad_account_id, v_uid), 'owner'), 'revoke_member', 'ad_account_member', p_member_user_id::text, '{}'::jsonb);

  return jsonb_build_object('ok', true);
end;
$$;

-- 4. Atomic 3-Tier Campaign -> Ad Set -> Ad Upsert, Escrow Reservation & Review Queue Submission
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

  if v_adv_type = 'profile' and v_adv_id <> v_uid then
    raise exception 'UNAUTHORIZED_PROFILE_IDENTITY';
  end if;
  if v_adv_type = 'page' and not public.can_publish_as_page(v_adv_id, v_uid) then
    raise exception 'UNAUTHORIZED_PAGE_IDENTITY';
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

  perform set_config('app.admin_override', 'true', true);

  select * into v_acc from public.ad_accounts where id = v_acc_id for update;
  if not found or v_acc.status <> 'active' then
    raise exception 'AD_ACCOUNT_NOT_ACTIVE';
  end if;
  if v_submit_review and v_acc.terms_accepted_at is null then
    raise exception 'ADVERTISER_TERMS_NOT_ACCEPTED';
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
      v_acc_id, v_uid, v_adv_type, v_adv_id, v_adv_name, v_adv_handle, v_adv_avatar,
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
        v_adv_type, v_adv_id, v_uid, 'ad',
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
      v_acc_id, v_acc.owner_user_id, 'reservation', v_delta_escrow, v_delta_escrow * 10000,
      v_acc.ad_balance_cents, v_acc.escrow_reserved_cents, v_acc.currency,
      'ad_campaign', v_camp_id::text, v_op_key,
      'حجز ميزانية حملة "' || v_title || '"', v_uid
    );

    insert into public.ledger_entries (
      account_user_id, bucket, delta_amount, delta_micro_usd, reference_type, reference_id, idempotency_key, description
    )
    values (
      v_acc.owner_user_id, 'ad_escrow', v_delta_escrow, v_delta_escrow * 10000,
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
      v_uid, v_acc_id, v_camp_id, v_audience_id,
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
      v_uid, v_acc_id, v_camp_id, v_set_id, v_pixel_id, v_existing_post_id,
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

create or replace function public.create_smart_ad_campaign(
  p_advertiser_type text,
  p_advertiser_id uuid,
  p_advertiser_name text,
  p_advertiser_handle text,
  p_advertiser_avatar text,
  p_title text,
  p_ad_text text,
  p_image_url text,
  p_brand_domain text,
  p_cta_label text,
  p_campaign_goal text,
  p_budget_type text,
  p_budget_cents bigint,
  p_target_countries text[],
  p_age_range text,
  p_gender_target text,
  p_device_target text,
  p_audience_interest text,
  p_placements text[],
  p_destination_url text default '',
  p_app_store_url text default '',
  p_lead_form_title text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  return public.upsert_ad_campaign_hierarchy(
    jsonb_build_object(
      'advertiserType', p_advertiser_type,
      'advertiserId', p_advertiser_id,
      'advertiserName', p_advertiser_name,
      'advertiserHandle', p_advertiser_handle,
      'advertiserAvatar', p_advertiser_avatar,
      'title', p_title,
      'adText', p_ad_text,
      'imageUrl', p_image_url,
      'brandDomain', p_brand_domain,
      'ctaLabel', p_cta_label,
      'campaignGoal', p_campaign_goal,
      'budgetType', p_budget_type,
      'budgetCents', p_budget_cents,
      'countries', to_jsonb(coalesce(p_target_countries, array['EG']::text[])),
      'gender', p_gender_target,
      'interests', p_audience_interest,
      'placements', to_jsonb(coalesce(p_placements, array['feed']::text[])),
      'destinationUrl', coalesce(nullif(trim(p_destination_url), ''), p_app_store_url),
      'leadFormTitle', p_lead_form_title,
      'submitForReview', true
    )
  );
end;
$$;

create or replace function public.publish_ad_campaign_drafts(p_campaign_ids uuid[])
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_camp public.ad_campaigns%rowtype;
  v_acc public.ad_accounts%rowtype;
  v_delta bigint;
  v_count int := 0;
  v_op_key text;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  perform set_config('app.admin_override', 'true', true);

  for v_camp in
    select * from public.ad_campaigns
    where status = 'draft'
      and (p_campaign_ids is null or cardinality(p_campaign_ids) = 0 or id = any(p_campaign_ids))
      and (advertiser_user_id = v_uid or public.can_write_ad_campaigns(ad_account_id, v_uid))
    for update
  loop
    select * into v_acc from public.ad_accounts where id = v_camp.ad_account_id for update;
    if not found or v_acc.status <> 'active' then
      raise exception 'AD_ACCOUNT_NOT_ACTIVE';
    end if;
    if v_acc.terms_accepted_at is null then
      raise exception 'ADVERTISER_TERMS_NOT_ACCEPTED';
    end if;

    v_delta := greatest(0, v_camp.budget_cents - v_camp.escrow_reserved_cents);
    if v_acc.ad_balance_cents < v_delta then
      raise exception 'INSUFFICIENT_AD_BALANCE';
    end if;

    if v_delta > 0 then
      update public.ad_accounts
      set ad_balance_cents = ad_balance_cents - v_delta,
          escrow_reserved_cents = escrow_reserved_cents + v_delta
      where id = v_acc.id
      returning * into v_acc;

      v_op_key := 'escrow_pub:' || v_camp.id::text || ':' || extract(epoch from clock_timestamp())::text;
      insert into public.ad_wallet_transactions (
        ad_account_id, owner_user_id, tx_type, amount_cents, amount_micro_usd,
        balance_after_cents, escrow_after_cents, currency, reference_type, reference_id,
        idempotency_key, description, actor_user_id
      )
      values (
        v_acc.id, v_acc.owner_user_id, 'reservation', v_delta, v_delta * 10000,
        v_acc.ad_balance_cents, v_acc.escrow_reserved_cents, v_acc.currency,
        'ad_campaign', v_camp.id::text, v_op_key,
        'حجز ميزانية نشر مسودة "' || v_camp.title || '"', v_uid
      );
    end if;

    update public.ad_campaigns
    set status = 'pending_review',
        escrow_reserved_cents = escrow_reserved_cents + v_delta
    where id = v_camp.id;

    update public.ad_sets set status = 'pending_review' where campaign_id = v_camp.id and status = 'draft';
    update public.ad_creatives set status = 'pending_review' where campaign_id = v_camp.id and status = 'draft';

    v_count := v_count + 1;
  end loop;

  return jsonb_build_object('ok', true, 'publishedCount', v_count, 'nextStatus', 'pending_review');
end;
$$;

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
    if (v_camp.escrow_reserved_cents * 10000) < (v_camp.spent_micro_usd + 1000) then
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

  v_spent_ceil_cents := ceil(v_camp.spent_micro_usd / 10000.0)::bigint;
  v_refund_cents := greatest(0, v_camp.escrow_reserved_cents - v_spent_ceil_cents);

  if v_refund_cents > 0 and v_camp.ad_account_id is not null then
    select * into v_acc from public.ad_accounts where id = v_camp.ad_account_id for update;
    if found then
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
        v_acc.id, v_acc.owner_user_id, 'release', v_refund_cents, v_refund_cents * 10000,
        v_acc.ad_balance_cents, v_acc.escrow_reserved_cents, v_acc.currency,
        'ad_campaign', v_camp.id::text, v_op_key,
        'استرجاع الميزانية غير المستهلكة من حملة "' || v_camp.title || '"', v_uid
      );

      insert into public.ledger_entries (
        account_user_id, bucket, delta_amount, delta_micro_usd, reference_type, reference_id, idempotency_key, description
      )
      values (
        v_acc.owner_user_id, 'ad_escrow', -v_refund_cents, -(v_refund_cents * 10000),
        'ad_escrow_release', v_camp.id::text, v_op_key,
        'تحرير واسترجاع رصيد غير مستهلك من حملة "' || v_camp.title || '"'
      )
      on conflict (idempotency_key) do nothing;
    end if;
  else
    select * into v_acc from public.ad_accounts where id = v_camp.ad_account_id;
  end if;

  update public.ad_campaigns
  set status = v_final_status,
      escrow_reserved_cents = v_spent_ceil_cents,
      archived_at = case when v_final_status = 'archived' then now() else archived_at end
  where id = v_camp.id;

  update public.ad_sets set status = v_final_status where campaign_id = v_camp.id;
  update public.ad_creatives set status = v_final_status where campaign_id = v_camp.id;

  insert into public.ad_audit_logs (ad_account_id, actor_user_id, actor_role, action, entity_type, entity_id, metadata)
  values (
    v_camp.ad_account_id, v_uid, coalesce(public.get_ad_account_role(v_camp.ad_account_id, v_uid), 'owner'),
    'stop_and_refund_campaign', 'ad_campaign', v_camp.id::text,
    jsonb_build_object('status', v_final_status, 'refunded_cents', v_refund_cents)
  );

  return jsonb_build_object(
    'ok', true,
    'campaign_id', v_camp.id,
    'status', v_final_status,
    'refunded_cents', v_refund_cents,
    'new_ad_balance_cents', coalesce(v_acc.ad_balance_cents, 0),
    'new_escrow_cents', coalesce(v_acc.escrow_reserved_cents, 0)
  );
end;
$$;

create or replace function public.delete_draft_ad_campaign(p_campaign_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_camp public.ad_campaigns%rowtype;
begin
  perform set_config('app.admin_override', 'true', true);

  select * into v_camp from public.ad_campaigns where id = p_campaign_id for update;
  if not found then
    raise exception 'CAMPAIGN_NOT_FOUND';
  end if;
  if v_camp.advertiser_user_id <> v_uid and not public.can_write_ad_campaigns(v_camp.ad_account_id, v_uid) then
    raise exception 'FORBIDDEN_ARCHIVE';
  end if;
  if v_camp.status <> 'draft' or v_camp.spent_micro_usd > 0 or v_camp.escrow_reserved_cents > 0 then
    raise exception 'ONLY_UNFUNDED_DRAFTS_CAN_BE_ARCHIVED_WITHOUT_REFUND';
  end if;

  if v_camp.post_id is not null then
    update public.posts set is_removed = true where id = v_camp.post_id and kind = 'ad';
  end if;
  update public.ad_campaigns
  set status = 'archived', archived_at = now()
  where id = v_camp.id;

  update public.ad_sets set status = 'archived' where campaign_id = v_camp.id;
  update public.ad_creatives set status = 'archived' where campaign_id = v_camp.id;

  return jsonb_build_object('ok', true, 'archived_id', p_campaign_id);
end;
$$;

revoke all on function public.list_my_ad_accounts() from public, anon;
grant execute on function public.list_my_ad_accounts() to authenticated;

revoke all on function public.create_new_ad_account(text, text, text, text, text, text, boolean) from public, anon;
grant execute on function public.create_new_ad_account(text, text, text, text, text, text, boolean) to authenticated;

revoke all on function public.update_ad_account_business_profile(uuid, text, text, text, text, text, text, text, text, bigint, boolean) from public, anon;
grant execute on function public.update_ad_account_business_profile(uuid, text, text, text, text, text, text, text, text, bigint, boolean) to authenticated;

revoke all on function public.accept_ad_account_terms(uuid) from public, anon;
grant execute on function public.accept_ad_account_terms(uuid) to authenticated;

revoke all on function public.invite_or_assign_ad_account_member(uuid, text, text) from public, anon;
grant execute on function public.invite_or_assign_ad_account_member(uuid, text, text) to authenticated;

revoke all on function public.accept_ad_account_invitation(text) from public, anon;
grant execute on function public.accept_ad_account_invitation(text) to authenticated;

revoke all on function public.remove_ad_account_member(uuid, uuid) from public, anon;
grant execute on function public.remove_ad_account_member(uuid, uuid) to authenticated;

revoke all on function public.upsert_ad_campaign_hierarchy(jsonb) from public, anon;
grant execute on function public.upsert_ad_campaign_hierarchy(jsonb) to authenticated;

revoke all on function public.toggle_ad_campaign_pause(uuid, boolean) from public, anon;
grant execute on function public.toggle_ad_campaign_pause(uuid, boolean) to authenticated;

revoke all on function public.stop_campaign_and_refund_escrow(uuid, text) from public, anon;
grant execute on function public.stop_campaign_and_refund_escrow(uuid, text) to authenticated;

revoke all on function public.delete_draft_ad_campaign(uuid) from public, anon;
grant execute on function public.delete_draft_ad_campaign(uuid) to authenticated;
