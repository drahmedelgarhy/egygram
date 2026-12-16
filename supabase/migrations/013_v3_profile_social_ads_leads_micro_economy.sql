-- Egygram v3 Overhaul: Rich Profile Cover & Social Hub, 3D Collectible Gifts, Confidential 5% CPM Micro-USD Engine, 6-Objective Smart Ads + Instant Lead Forms & 10-Module Admin RPCs

-- 1. Rich Profile & Page Fields (Cover, Headline, Location, Social Links JSON, Pinned 3D Gift)
alter table public.profiles
  add column if not exists cover_url text not null default '',
  add column if not exists headline text not null default '',
  add column if not exists location text not null default '',
  add column if not exists social_links jsonb not null default '{}'::jsonb,
  add column if not exists pinned_gift_id text not null default '';

alter table public.pages
  add column if not exists cover_url text not null default '',
  add column if not exists headline text not null default '',
  add column if not exists location text not null default '',
  add column if not exists social_links jsonb not null default '{}'::jsonb,
  add column if not exists pinned_gift_id text not null default '';

-- 2. Micro-USD High-Precision Wallet (1 USD = 1,000,000 micro_usd for exact 5% of $1/1000 CPM = $0.00005)
alter table public.wallet_accounts
  add column if not exists viewer_micro_usd bigint not null default 0 check (viewer_micro_usd >= 0),
  add column if not exists creator_micro_usd bigint not null default 0 check (creator_micro_usd >= 0);

alter table public.ad_verified_views
  add column if not exists reward_micro_usd bigint not null default 0;

-- 3. Confidential Admin-Only Pricing, 5% CPM Engine & Feature Flags Table
create table if not exists public.platform_pricing_config (
  id text primary key default 'global',
  base_cpm_micro_usd bigint not null default 1000000 check (base_cpm_micro_usd >= 100000),
  cpc_micro_usd bigint not null default 120000 check (cpc_micro_usd >= 10000),
  cpl_micro_usd bigint not null default 1400000 check (cpl_micro_usd >= 100000),
  cpi_micro_usd bigint not null default 850000 check (cpi_micro_usd >= 100000),
  viewer_share_bps int not null default 500 check (viewer_share_bps between 100 and 3000),
  creator_share_bps int not null default 5500 check (creator_share_bps between 2000 and 7000),
  click_multiplier numeric not null default 3.0 check (click_multiplier >= 1.0 and click_multiplier <= 20.0),
  lead_multiplier numeric not null default 5.0 check (lead_multiplier >= 1.0 and lead_multiplier <= 30.0),
  stars_usd_cents_per_100 int not null default 200 check (stars_usd_cents_per_100 >= 50),
  auto_mod_keywords text[] not null default array[]::text[],
  feature_flags jsonb not null default '{"lead_forms":true,"gift_3d":true,"subscriptions":true,"phone_auth":true}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.platform_pricing_config (id)
values ('global')
on conflict (id) do nothing;

alter table public.platform_pricing_config enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'platform_pricing_config'
      and policyname = 'Only platform admins can read confidential pricing config'
  ) then
    create policy "Only platform admins can read confidential pricing config"
      on public.platform_pricing_config for select to authenticated
      using (public.is_platform_admin((select auth.uid())));
  end if;

  if not exists (select 1 from pg_trigger where tgname = 'trg_platform_pricing_config_updated_at') then
    create trigger trg_platform_pricing_config_updated_at
      before update on public.platform_pricing_config
      for each row execute function public.set_updated_at();
  end if;
end $$;

-- 4. Multi-Objective Smart Ads & Instant Lead Forms
alter table public.ad_campaigns
  add column if not exists campaign_goal text not null default 'traffic',
  add column if not exists budget_type text not null default 'daily',
  add column if not exists bid_strategy text not null default 'auto_cpm',
  add column if not exists target_countries text[] not null default array['مصر', 'السعودية']::text[],
  add column if not exists age_range text not null default '18-45',
  add column if not exists gender_target text not null default 'all',
  add column if not exists device_target text not null default 'all',
  add column if not exists placements text[] not null default array['feed']::text[],
  add column if not exists destination_url text not null default '',
  add column if not exists app_store_url text not null default '',
  add column if not exists lead_form_title text not null default '',
  add column if not exists lead_form_fields text[] not null default array['full_name', 'phone']::text[],
  add column if not exists clicks_count int not null default 0,
  add column if not exists leads_count int not null default 0,
  add column if not exists conversions_count int not null default 0;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'ad_campaigns_goal_check') then
    alter table public.ad_campaigns
      add constraint ad_campaigns_goal_check
      check (campaign_goal in ('conversions', 'traffic', 'messages', 'leads', 'app_installs', 'awareness'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'ad_campaigns_budget_type_check') then
    alter table public.ad_campaigns
      add constraint ad_campaigns_budget_type_check
      check (budget_type in ('daily', 'lifetime'));
  end if;
end $$;

create or replace function public.protect_ad_campaign_system_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_setting('request.jwt.claim.role', true) = 'authenticated'
     and coalesce(current_setting('app.admin_override', true), '') <> 'true' then
    new.advertiser_user_id := old.advertiser_user_id;
    new.advertiser_type := old.advertiser_type;
    new.advertiser_id := old.advertiser_id;
    new.budget_cents := old.budget_cents;
    new.spent_cents := old.spent_cents;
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
    new.post_id := old.post_id;

    if old.status not in ('active', 'paused') or new.status not in ('active', 'paused') then
      new.status := old.status;
    end if;
  end if;

  return new;
end;
$$;

create table if not exists public.ad_leads (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.ad_campaigns(id) on delete cascade,
  submitter_user_id uuid references public.profiles(id) on delete set null,
  lead_name text not null check (length(trim(lead_name)) >= 2),
  lead_phone text not null check (length(trim(lead_phone)) >= 6),
  lead_email text not null default '',
  lead_note text not null default '',
  status text not null default 'new' check (status in ('new', 'contacted', 'qualified', 'closed')),
  created_at timestamptz not null default now()
);

alter table public.ad_leads enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'ad_leads' and policyname = 'Authenticated users can submit ad leads'
  ) then
    create policy "Authenticated users can submit ad leads"
      on public.ad_leads for insert to authenticated
      with check (submitter_user_id = (select auth.uid()));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'ad_leads' and policyname = 'Campaign owners and admins can read ad leads'
  ) then
    create policy "Campaign owners and admins can read ad leads"
      on public.ad_leads for select to authenticated
      using (
        public.is_platform_admin((select auth.uid()))
        or exists (
          select 1 from public.ad_campaigns c
          where c.id = ad_leads.campaign_id and c.advertiser_user_id = (select auth.uid())
        )
      );
  end if;
end $$;

create index if not exists idx_ad_leads_campaign_created on public.ad_leads (campaign_id, created_at desc);
create index if not exists idx_ad_leads_submitter on public.ad_leads (submitter_user_id);
create index if not exists idx_ad_campaigns_goal on public.ad_campaigns (campaign_goal, status);

-- 5. Upsert the 8 Founder-Approved 3D Luxury Collectible Gifts
do $$
begin
  insert into public.gift_catalog (id, name, stars_cost, tier, total_edition, remaining_stock, accent_color)
  values
    ('gift-cairo-coffee', 'فنجان قهوة القاهرة 3D', 15, 'classic', null, null, '#C98200'),
    ('gift-crystal-lotus', 'زهرة اللوتس الكريستال 3D', 35, 'classic', null, null, '#0095F6'),
    ('gift-ruby-heart', 'قلب الياقوت 3D', 50, 'classic', null, null, '#ED4956'),
    ('gift-winged-medallion', 'وسام الأجنحة الذهبية 3D', 100, 'classic', null, null, '#E5A00D'),
    ('gift-royal-crown', 'تاج الرواد الملكي 3D', 250, 'limited', 500, 500, '#E5A00D'),
    ('gift-prism-pyramid', 'الموشور الهرمي الأسطوري 3D', 500, 'limited', 250, 250, '#1877F2'),
    ('gift-elite-diamond', 'ماسة النخبة 3D', 1000, 'premium', 100, 100, '#0095F6'),
    ('gift-pharaoh-mask', 'قناع الفرعون الذهبي 3D', 2500, 'premium', 50, 50, '#C98200')
  on conflict (id) do update
  set name = excluded.name,
      stars_cost = excluded.stars_cost,
      tier = excluded.tier,
      total_edition = coalesce(public.gift_catalog.total_edition, excluded.total_edition),
      remaining_stock = coalesce(public.gift_catalog.remaining_stock, excluded.remaining_stock),
      accent_color = excluded.accent_color;
end $$;

-- 6. Upgrade record_verified_ad_view(): Confidential 5% CPM Micro-USD Engine (Zero Public Split Disclosure)
create or replace function public.record_verified_ad_view(
  p_campaign_id uuid,
  p_view_duration_ms int,
  p_attention_signals jsonb default '{}'::jsonb,
  p_host_creator_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_camp public.ad_campaigns%rowtype;
  v_cfg public.platform_pricing_config%rowtype;
  v_viewport_visible boolean;
  v_webdriver boolean;
  v_human_interaction boolean;
  v_interaction_type text;
  v_attention_score int;
  v_window_key text;
  v_already boolean;
  v_cpm_micro bigint;
  v_multiplier numeric;
  v_event_micro bigint;
  v_viewer_micro bigint;
  v_creator_micro bigint;
  v_platform_micro bigint;
  v_viewer_cents_inc bigint;
  v_creator_cents_inc bigint;
  v_platform_cents_inc bigint;
  v_total_spent_cents_inc bigint;
  v_creator_id uuid;
  v_new_viewer_micro bigint;
  v_new_viewer_cents bigint;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  v_viewport_visible := coalesce((p_attention_signals ->> 'viewport_visible')::boolean, false);
  v_webdriver := coalesce((p_attention_signals ->> 'webdriver')::boolean, false);
  v_human_interaction := coalesce((p_attention_signals ->> 'human_interaction')::boolean, false);
  v_interaction_type := coalesce(p_attention_signals ->> 'interactionType', 'view');

  v_attention_score := least(
    100,
    greatest(
      0,
      (case when p_view_duration_ms >= 5000 then 40 else 0 end)
      + (case when v_viewport_visible then 30 else 0 end)
      + (case when v_human_interaction then 20 else 0 end)
      + (case when not v_webdriver then 10 else 0 end)
    )
  );

  if p_view_duration_ms < 5000 or not v_viewport_visible or v_webdriver or not v_human_interaction then
    update public.ad_campaigns
    set blocked_bots_count = blocked_bots_count + 1
    where id = p_campaign_id;

    update public.platform_treasury
    set total_blocked_bots = total_blocked_bots + 1
    where id = 'egygram_main';

    return jsonb_build_object(
      'verified', false,
      'reason', 'BOT_OR_LOW_ATTENTION',
      'attention_score', v_attention_score
    );
  end if;

  select * into v_camp from public.ad_campaigns where id = p_campaign_id for update;
  if v_camp.id is null or v_camp.status <> 'active' then
    return jsonb_build_object('verified', false, 'reason', 'CAMPAIGN_INACTIVE');
  end if;

  select * into v_cfg from public.platform_pricing_config where id = 'global';

  v_window_key := to_char(now() at time zone 'utc', 'YYYY-MM-DD');

  select exists (
    select 1 from public.ad_verified_views
    where campaign_id = p_campaign_id
      and viewer_id = v_uid
      and view_window_key = v_window_key
  ) into v_already;

  if v_already then
    return jsonb_build_object('verified', false, 'reason', 'ALREADY_CLAIMED_TODAY');
  end if;

  -- Exact 1/1000th of campaign or platform CPM in micro_usd
  v_cpm_micro := greatest(100000, coalesce(nullif(v_camp.cpm_cents, 0) * 10000, v_cfg.base_cpm_micro_usd, 1000000));
  v_multiplier := case
    when v_interaction_type = 'lead' then coalesce(v_cfg.lead_multiplier, 5.0)
    when v_interaction_type = 'click' then coalesce(v_cfg.click_multiplier, 3.0)
    else 1.0
  end;

  v_event_micro := greatest(100, round((v_cpm_micro / 1000.0) * v_multiplier)::bigint);
  v_viewer_micro := greatest(1, floor(v_event_micro * (coalesce(v_cfg.viewer_share_bps, 500) / 10000.0))::bigint);
  v_creator_micro := floor(v_event_micro * (coalesce(v_cfg.creator_share_bps, 5500) / 10000.0))::bigint;
  v_platform_micro := greatest(1, v_event_micro - v_viewer_micro - v_creator_micro);

  v_total_spent_cents_inc := greatest(1, round(v_event_micro / 10000.0)::bigint);

  if v_camp.spent_cents + v_total_spent_cents_inc > v_camp.budget_cents then
    update public.ad_campaigns set status = 'exhausted' where id = p_campaign_id;
    return jsonb_build_object('verified', false, 'reason', 'BUDGET_EXHAUSTED');
  end if;

  v_creator_id := coalesce(p_host_creator_id, v_camp.advertiser_user_id);

  insert into public.ad_verified_views (
    campaign_id, viewer_id, view_window_key, attention_score, view_duration_ms, reward_cents, reward_micro_usd
  )
  values (
    p_campaign_id, v_uid, v_window_key, v_attention_score, p_view_duration_ms,
    greatest(0, round(v_viewer_micro / 10000.0)::bigint),
    v_viewer_micro
  );

  update public.ad_campaigns
  set
    spent_cents = spent_cents + v_total_spent_cents_inc,
    human_views_count = human_views_count + 1,
    clicks_count = clicks_count + case when v_interaction_type = 'click' then 1 else 0 end,
    conversions_count = conversions_count + case when v_interaction_type = 'lead' then 1 else 0 end,
    status = case
      when spent_cents + v_total_spent_cents_inc >= budget_cents then 'exhausted'
      else status
    end
  where id = p_campaign_id;

  insert into public.wallet_accounts (user_id, viewer_micro_usd, viewer_usd_cents)
  values (v_uid, v_viewer_micro, floor(v_viewer_micro / 10000.0)::bigint)
  on conflict (user_id) do update
  set viewer_micro_usd = greatest(public.wallet_accounts.viewer_micro_usd, public.wallet_accounts.viewer_usd_cents * 10000) + v_viewer_micro,
      viewer_usd_cents = floor((greatest(public.wallet_accounts.viewer_micro_usd, public.wallet_accounts.viewer_usd_cents * 10000) + v_viewer_micro) / 10000.0)::bigint
  returning viewer_micro_usd, viewer_usd_cents into v_new_viewer_micro, v_new_viewer_cents;

  v_viewer_cents_inc := greatest(1, round(v_viewer_micro / 10000.0)::bigint);

  insert into public.ledger_entries (
    account_user_id, bucket, delta_amount, reference_type, reference_id, idempotency_key, description
  )
  values (
    v_uid,
    'viewer_usd',
    v_viewer_cents_inc,
    'ad_view_reward',
    p_campaign_id::text,
    'ad_viewer:' || p_campaign_id::text || ':' || v_uid::text || ':' || v_window_key,
    'مكافأة نشاط بشري موثق — ' || v_camp.advertiser_name
  )
  on conflict (idempotency_key) do nothing;

  insert into public.wallet_accounts (user_id, creator_micro_usd, creator_usd_cents)
  values (v_creator_id, v_creator_micro, floor(v_creator_micro / 10000.0)::bigint)
  on conflict (user_id) do update
  set creator_micro_usd = greatest(public.wallet_accounts.creator_micro_usd, public.wallet_accounts.creator_usd_cents * 10000) + v_creator_micro,
      creator_usd_cents = floor((greatest(public.wallet_accounts.creator_micro_usd, public.wallet_accounts.creator_usd_cents * 10000) + v_creator_micro) / 10000.0)::bigint;

  v_creator_cents_inc := greatest(1, round(v_creator_micro / 10000.0)::bigint);

  insert into public.ledger_entries (
    account_user_id, bucket, delta_amount, reference_type, reference_id, idempotency_key, description
  )
  values (
    v_creator_id,
    'creator_usd',
    v_creator_cents_inc,
    'ad_creator_share',
    p_campaign_id::text,
    'ad_creator:' || p_campaign_id::text || ':' || v_uid::text || ':' || v_window_key,
    'عائد محتوى من حملة ' || v_camp.title
  )
  on conflict (idempotency_key) do nothing;

  v_platform_cents_inc := greatest(1, round(v_platform_micro / 10000.0)::bigint);
  update public.platform_treasury
  set platform_revenue_cents = platform_revenue_cents + v_platform_cents_inc,
      total_verified_views = total_verified_views + 1
  where id = 'egygram_main';

  return jsonb_build_object(
    'verified', true,
    'attention_score', v_attention_score,
    'reward_micro_usd', v_viewer_micro,
    'reward_usd', round((v_viewer_micro / 1000000.0)::numeric, 6),
    'new_viewer_micro_usd', v_new_viewer_micro,
    'new_viewer_usd', round((v_new_viewer_micro / 1000000.0)::numeric, 6),
    'new_viewer_usd_cents', v_new_viewer_cents
  );
end;
$$;

-- 7. Instant Lead Form Submission RPC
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
  v_lead_id uuid;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  if length(trim(p_lead_name)) < 2 or length(trim(p_lead_phone)) < 6 then
    raise exception 'INVALID_LEAD_INPUT';
  end if;

  insert into public.ad_leads (campaign_id, submitter_user_id, lead_name, lead_phone, lead_email, lead_note)
  values (p_campaign_id, v_uid, trim(p_lead_name), trim(p_lead_phone), trim(coalesce(p_lead_email, '')), trim(coalesce(p_lead_note, '')))
  returning id into v_lead_id;

  update public.ad_campaigns
  set leads_count = leads_count + 1
  where id = p_campaign_id;

  return jsonb_build_object('ok', true, 'lead_id', v_lead_id);
end;
$$;

-- 8. Smart Multi-Objective Campaign Launch RPC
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
declare
  v_uid uuid := auth.uid();
  v_cfg public.platform_pricing_config%rowtype;
  v_cpm_cents int;
  v_camp_id uuid;
  v_post_id uuid;
  v_legacy_obj text;
  v_legacy_place text;
begin
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;
  if p_budget_cents < 1000 then
    raise exception 'MIN_BUDGET_10_USD';
  end if;
  if p_advertiser_type = 'page' and not public.can_publish_as_page(p_advertiser_id, v_uid) then
    raise exception 'UNAUTHORIZED_PAGE';
  end if;

  select * into v_cfg from public.platform_pricing_config where id = 'global';
  v_cpm_cents := greatest(100, round(coalesce(v_cfg.base_cpm_micro_usd, 1000000) / 10000.0)::int);

  v_legacy_obj := case
    when p_campaign_goal = 'messages' then 'channel'
    when 'reels' = any(p_placements) then 'reels'
    else 'traffic'
  end;
  v_legacy_place := case
    when 'reels' = any(p_placements) then 'reels'
    when 'channels' = any(p_placements) then 'channels'
    else 'feed'
  end;

  insert into public.ad_campaigns (
    advertiser_user_id, advertiser_type, advertiser_id, advertiser_name, advertiser_handle, advertiser_avatar,
    title, ad_text, image_url, brand_domain, cta_label, objective, placement,
    budget_cents, cpm_cents, viewer_reward_cents, creator_share_pct, viewer_share_pct, platform_share_pct,
    status, campaign_goal, budget_type, bid_strategy, target_countries, age_range, gender_target,
    device_target, audience_interest, placements, destination_url, app_store_url, lead_form_title
  )
  values (
    v_uid, p_advertiser_type, p_advertiser_id, p_advertiser_name, p_advertiser_handle, p_advertiser_avatar,
    p_title, p_ad_text, p_image_url, coalesce(nullif(trim(p_brand_domain), ''), 'egygram.eg'),
    coalesce(nullif(trim(p_cta_label), ''), 'اكتشف العرض'),
    v_legacy_obj, v_legacy_place,
    p_budget_cents, v_cpm_cents, 1, 55, 15, 30,
    'active', p_campaign_goal, coalesce(nullif(p_budget_type, ''), 'daily'), 'auto_cpm',
    coalesce(p_target_countries, array['مصر']::text[]),
    coalesce(nullif(p_age_range, ''), '18-45'),
    coalesce(nullif(p_gender_target, ''), 'all'),
    coalesce(nullif(p_device_target, ''), 'all'),
    coalesce(nullif(p_audience_interest, ''), 'التقنية والأعمال'),
    coalesce(p_placements, array['feed']::text[]),
    coalesce(p_destination_url, ''),
    coalesce(p_app_store_url, ''),
    coalesce(p_lead_form_title, '')
  )
  returning id into v_camp_id;

  insert into public.posts (
    author_type, author_id, author_user_id, kind, body, media_urls, location, campaign_id
  )
  values (
    p_advertiser_type,
    p_advertiser_id,
    v_uid,
    'ad',
    p_title || E'\n' || p_ad_text,
    case when coalesce(trim(p_image_url), '') <> '' then array[p_image_url] else '{}'::text[] end,
    coalesce(p_target_countries[1], 'مصر'),
    v_camp_id
  )
  returning id into v_post_id;

  update public.ad_campaigns set post_id = v_post_id where id = v_camp_id;

  return jsonb_build_object('ok', true, 'campaign_id', v_camp_id, 'post_id', v_post_id);
end;
$$;

-- 9. Super-Admin Confidential Pricing & Feature Flags Update RPC
create or replace function public.admin_update_pricing_and_flags(
  p_base_cpm_micro_usd bigint,
  p_cpc_micro_usd bigint,
  p_cpl_micro_usd bigint,
  p_cpi_micro_usd bigint,
  p_viewer_share_bps int,
  p_creator_share_bps int,
  p_auto_mod_keywords text[],
  p_feature_flags jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_caller_role text;
begin
  if not public.is_platform_admin(v_uid) then
    raise exception 'Admin access required';
  end if;
  select platform_role into v_caller_role from public.profiles where id = v_uid;
  if v_caller_role <> 'super_admin' then
    raise exception 'Only super_admin can edit confidential pricing & flags';
  end if;

  update public.platform_pricing_config
  set base_cpm_micro_usd = greatest(100000, p_base_cpm_micro_usd),
      cpc_micro_usd = greatest(10000, p_cpc_micro_usd),
      cpl_micro_usd = greatest(100000, p_cpl_micro_usd),
      cpi_micro_usd = greatest(100000, p_cpi_micro_usd),
      viewer_share_bps = least(3000, greatest(100, p_viewer_share_bps)),
      creator_share_bps = least(7000, greatest(2000, p_creator_share_bps)),
      auto_mod_keywords = coalesce(p_auto_mod_keywords, array[]::text[]),
      feature_flags = coalesce(p_feature_flags, feature_flags)
  where id = 'global';

  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
  values (
    v_uid,
    'update_pricing_and_flags',
    'platform_pricing_config',
    'global',
    jsonb_build_object('base_cpm_micro_usd', p_base_cpm_micro_usd, 'viewer_share_bps', p_viewer_share_bps, 'creator_share_bps', p_creator_share_bps)
  );

  return jsonb_build_object('ok', true);
end;
$$;

-- 10. Super-Admin Manual Balance Adjustment RPC (Stars / Micro-USD with Mandatory Audit Reason)
create or replace function public.admin_adjust_user_wallet(
  p_user_id uuid,
  p_bucket text,
  p_delta bigint,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_caller_role text;
  v_clean_reason text := trim(coalesce(p_reason, ''));
  v_delta_micro bigint;
begin
  if not public.is_platform_admin(v_uid) then
    raise exception 'Admin access required';
  end if;
  select platform_role into v_caller_role from public.profiles where id = v_uid;
  if v_caller_role <> 'super_admin' then
    raise exception 'Only super_admin can adjust user balances';
  end if;
  if length(v_clean_reason) < 3 then
    raise exception 'Adjustment reason is required';
  end if;
  if p_bucket not in ('stars', 'viewer_usd', 'creator_usd') then
    raise exception 'Invalid wallet bucket';
  end if;

  insert into public.wallet_accounts (user_id) values (p_user_id) on conflict do nothing;

  if p_bucket = 'stars' then
    update public.wallet_accounts
    set stars_balance = greatest(0, stars_balance + p_delta)
    where user_id = p_user_id;
  elsif p_bucket = 'viewer_usd' then
    v_delta_micro := p_delta * 10000;
    update public.wallet_accounts
    set viewer_micro_usd = greatest(0, viewer_micro_usd + v_delta_micro),
        viewer_usd_cents = floor(greatest(0, viewer_micro_usd + v_delta_micro) / 10000.0)::bigint
    where user_id = p_user_id;
  else
    v_delta_micro := p_delta * 10000;
    update public.wallet_accounts
    set creator_micro_usd = greatest(0, creator_micro_usd + v_delta_micro),
        creator_usd_cents = floor(greatest(0, creator_micro_usd + v_delta_micro) / 10000.0)::bigint
    where user_id = p_user_id;
  end if;

  insert into public.ledger_entries (
    account_user_id, bucket, delta_amount, reference_type, reference_id, idempotency_key, description
  )
  values (
    p_user_id, p_bucket, p_delta, 'admin_adjustment', v_uid::text,
    'admin_adj:' || gen_random_uuid()::text,
    'تعديل إداري للرصيد (' || v_clean_reason || ')'
  );

  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
  values (
    v_uid, 'adjust_user_wallet', 'wallet_accounts', p_user_id::text,
    jsonb_build_object('bucket', p_bucket, 'delta', p_delta, 'reason', v_clean_reason)
  );

  return jsonb_build_object('ok', true);
end;
$$;

-- 11. Upgrade admin_get_dashboard_snapshot() with pricing_config + recent_leads + multi-objective campaign stats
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
  v_pricing_config jsonb;
  v_recent_leads jsonb;
  v_daily_metrics jsonb;
begin
  if not public.is_platform_admin(v_uid) then
    raise exception 'Admin access required';
  end if;

  select to_jsonb(t) into v_treasury from public.platform_treasury t where t.id = 'egygram_main';
  select to_jsonb(ps) into v_platform_settings from public.platform_settings ps where ps.id = 'global';
  select to_jsonb(pc) into v_pricing_config from public.platform_pricing_config pc where pc.id = 'global';

  select coalesce(jsonb_agg(row_to_json(c) order by c.created_at desc), '[]'::jsonb)
  into v_campaigns
  from (
    select id, advertiser_user_id, advertiser_name, advertiser_handle, title, ad_text, brand_domain,
           objective, placement, campaign_goal, budget_type, budget_cents, spent_cents,
           human_views_count, blocked_bots_count, clicks_count, leads_count, conversions_count,
           status, created_at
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
    select pf.id, pf.full_name, pf.handle, pf.avatar_url, pf.verified, pf.platform_role, pf.is_suspended,
           pf.followers_count, pf.posts_count, pf.created_at,
           coalesce(wa.stars_balance, 0) as stars_balance,
           coalesce(wa.viewer_micro_usd, 0) as viewer_micro_usd,
           coalesce(wa.creator_micro_usd, 0) as creator_micro_usd
    from public.profiles pf
    left join public.wallet_accounts wa on wa.user_id = pf.id
    order by pf.created_at desc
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

  select coalesce(jsonb_agg(row_to_json(ld) order by ld.created_at desc), '[]'::jsonb)
  into v_recent_leads
  from (
    select l.id, l.campaign_id, ac.title as campaign_title, l.lead_name, l.lead_phone, l.lead_email, l.status, l.created_at
    from public.ad_leads l
    left join public.ad_campaigns ac on ac.id = l.campaign_id
    order by l.created_at desc
    limit 40
  ) ld;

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
    'recent_leads', v_recent_leads,
    'platform_settings', coalesce(v_platform_settings, jsonb_build_object('creator_share_pct', 50, 'viewer_share_pct', 15, 'platform_share_pct', 35, 'stars_conversion_bonus_pct', 20, 'min_payout_cents', 1000, 'maintenance_mode', false, 'broadcast_banner', '')),
    'pricing_config', coalesce(v_pricing_config, jsonb_build_object('base_cpm_micro_usd', 1000000, 'cpc_micro_usd', 120000, 'cpl_micro_usd', 1400000, 'cpi_micro_usd', 850000, 'viewer_share_bps', 500, 'creator_share_bps', 5500, 'auto_mod_keywords', '[]'::jsonb, 'feature_flags', '{"lead_forms":true,"gift_3d":true,"subscriptions":true,"phone_auth":true}'::jsonb)),
    'daily_metrics', v_daily_metrics
  );
end;
$$;

-- 12. Strict Execute Revocations
revoke execute on function public.submit_ad_lead(uuid, text, text, text, text) from anon, public;
grant execute on function public.submit_ad_lead(uuid, text, text, text, text) to authenticated;

revoke execute on function public.create_smart_ad_campaign(text, uuid, text, text, text, text, text, text, text, text, text, text, bigint, text[], text, text, text, text, text[], text, text, text) from anon, public;
grant execute on function public.create_smart_ad_campaign(text, uuid, text, text, text, text, text, text, text, text, text, text, bigint, text[], text, text, text, text, text[], text, text, text) to authenticated;

revoke execute on function public.admin_update_pricing_and_flags(bigint, bigint, bigint, bigint, int, int, text[], jsonb) from anon, public;
grant execute on function public.admin_update_pricing_and_flags(bigint, bigint, bigint, bigint, int, int, text[], jsonb) to authenticated;

revoke execute on function public.admin_adjust_user_wallet(uuid, text, bigint, text) from anon, public;
grant execute on function public.admin_adjust_user_wallet(uuid, text, bigint, text) to authenticated;
