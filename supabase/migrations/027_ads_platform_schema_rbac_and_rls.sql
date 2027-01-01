-- Egygram v21 (Part 1): Enterprise Ads Platform Schema, Multi-Account RBAC, Escrow Wallet, Delivery Engine Tables, Pixel Events, System Triggers & Strict Cross-Advertiser RLS

-- 1. Opt-In Privacy-Safe Targeting Fields on profiles
alter table public.profiles
  add column if not exists country_code text not null default 'EG',
  add column if not exists city text not null default '',
  add column if not exists birth_year smallint check (birth_year is null or (birth_year >= 1920 and birth_year <= 2013)),
  add column if not exists gender text check (gender is null or gender in ('male', 'female')),
  add column if not exists ad_interests text[] not null default '{}'::text[],
  add column if not exists personalized_ads_consent boolean not null default false,
  add column if not exists personalized_ads_consented_at timestamptz;

-- 2. Multi-Account Upgrade & Business Metadata on ad_accounts
alter table public.ad_accounts drop constraint if exists ad_accounts_owner_user_id_key;

alter table public.ad_accounts
  add column if not exists country_code text not null default 'EG',
  add column if not exists industry text not null default 'general',
  add column if not exists tax_id text not null default '',
  add column if not exists business_address text not null default '',
  add column if not exists website_url text not null default '',
  add column if not exists terms_accepted_at timestamptz,
  add column if not exists escrow_reserved_cents bigint not null default 0 check (escrow_reserved_cents >= 0),
  add column if not exists restriction_reason text not null default '',
  add column if not exists onboarding_completed boolean not null default false;

-- 3. Multi-User RBAC (Owner / Admin / Advertiser / Analyst), Invitations & Audit Logs
create table if not exists public.ad_account_members (
  id uuid primary key default gen_random_uuid(),
  ad_account_id uuid not null references public.ad_accounts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'advertiser', 'analyst')),
  status text not null default 'active' check (status in ('active', 'revoked')),
  invited_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (ad_account_id, user_id)
);

insert into public.ad_account_members (ad_account_id, user_id, role, status)
select id, owner_user_id, 'owner', 'active'
from public.ad_accounts
on conflict (ad_account_id, user_id) do update set role = 'owner', status = 'active';

create table if not exists public.ad_account_invitations (
  id uuid primary key default gen_random_uuid(),
  ad_account_id uuid not null references public.ad_accounts(id) on delete cascade,
  invitee_identifier text not null check (length(trim(invitee_identifier)) >= 3),
  target_user_id uuid references public.profiles(id) on delete set null,
  role text not null check (role in ('admin', 'advertiser', 'analyst')),
  invite_token text not null unique default encode(gen_random_bytes(16), 'hex'),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked', 'expired')),
  invited_by uuid not null references public.profiles(id) on delete cascade,
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now()
);

create table if not exists public.ad_audit_logs (
  id uuid primary key default gen_random_uuid(),
  ad_account_id uuid references public.ad_accounts(id) on delete cascade,
  actor_user_id uuid references public.profiles(id) on delete set null,
  actor_role text not null default 'user',
  action text not null,
  entity_type text not null,
  entity_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 4. RBAC Helper Functions (SECURITY DEFINER STABLE)
create or replace function public.get_ad_account_role(p_account_id uuid, p_user_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when p_user_id is null or p_account_id is null then null
    when exists (
      select 1 from public.ad_accounts a
      where a.id = p_account_id and a.owner_user_id = p_user_id
    ) then 'owner'
    else (
      select m.role
      from public.ad_account_members m
      where m.ad_account_id = p_account_id
        and m.user_id = p_user_id
        and m.status = 'active'
      limit 1
    )
  end;
$$;

create or replace function public.can_read_ad_account(p_account_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    p_user_id is not null and (
      public.is_platform_admin(p_user_id)
      or public.get_ad_account_role(p_account_id, p_user_id) in ('owner', 'admin', 'advertiser', 'analyst')
    ),
    false
  );
$$;

create or replace function public.can_write_ad_campaigns(p_account_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    p_user_id is not null
    and public.get_ad_account_role(p_account_id, p_user_id) in ('owner', 'admin', 'advertiser')
    and exists (
      select 1 from public.ad_accounts a
      join public.profiles pr on pr.id = p_user_id
      where a.id = p_account_id
        and a.status = 'active'
        and coalesce(pr.is_suspended, false) = false
    ),
    false
  );
$$;

create or replace function public.can_manage_ad_account(p_account_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    p_user_id is not null and (
      public.is_platform_admin(p_user_id)
      or public.get_ad_account_role(p_account_id, p_user_id) in ('owner', 'admin')
    ),
    false
  );
$$;

-- 5. Extend Campaign -> Ad Set -> Ad Hierarchy & Enforce Legal Age >= 18
alter table public.ad_campaigns
  add column if not exists escrow_reserved_cents bigint not null default 0 check (escrow_reserved_cents >= 0),
  add column if not exists spent_micro_usd bigint not null default 0 check (spent_micro_usd >= 0),
  add column if not exists daily_cap_cents bigint check (daily_cap_cents is null or daily_cap_cents >= 100),
  add column if not exists start_at timestamptz not null default now(),
  add column if not exists end_at timestamptz,
  add column if not exists rejection_reason text not null default '',
  add column if not exists moderation_notes text not null default '',
  add column if not exists reviewed_by uuid references public.profiles(id) on delete set null,
  add column if not exists reviewed_at timestamptz,
  add column if not exists archived_at timestamptz,
  add column if not exists conversions_value_cents bigint not null default 0 check (conversions_value_cents >= 0),
  add column if not exists policy_flags text[] not null default '{}'::text[];

do $$
begin
  alter table public.ad_campaigns drop constraint if exists ad_campaigns_status_check;
  alter table public.ad_campaigns
    add constraint ad_campaigns_status_check
    check (status in ('draft', 'pending_review', 'active', 'paused', 'rejected', 'exhausted', 'completed', 'archived'));
end $$;

alter table public.ad_sets
  add column if not exists cities text[] not null default '{}'::text[],
  add column if not exists excluded_countries text[] not null default '{}'::text[],
  add column if not exists excluded_audience_ids uuid[] not null default '{}'::uuid[],
  add column if not exists device_types text[] not null default array['mobile', 'desktop']::text[],
  add column if not exists frequency_cap_count int not null default 3 check (frequency_cap_count between 1 and 50),
  add column if not exists frequency_cap_window_hours int not null default 24 check (frequency_cap_window_hours between 1 and 168),
  add column if not exists optimization_goal text not null default 'impressions',
  add column if not exists age_min smallint not null default 18 check (age_min between 18 and 65),
  add column if not exists age_max smallint not null default 55 check (age_max between 18 and 65),
  add column if not exists spent_micro_usd bigint not null default 0 check (spent_micro_usd >= 0),
  add column if not exists clicks_count int not null default 0 check (clicks_count >= 0),
  add column if not exists conversions_count int not null default 0 check (conversions_count >= 0),
  add column if not exists conversions_value_cents bigint not null default 0 check (conversions_value_cents >= 0);

do $$
begin
  alter table public.ad_sets drop constraint if exists ad_sets_status_check;
  alter table public.ad_sets
    add constraint ad_sets_status_check
    check (status in ('draft', 'pending_review', 'active', 'paused', 'rejected', 'exhausted', 'completed', 'archived', 'error'));
end $$;

alter table public.ad_creatives
  add column if not exists media_urls text[] not null default '{}'::text[],
  add column if not exists carousel_cards jsonb not null default '[]'::jsonb,
  add column if not exists existing_post_id uuid references public.posts(id) on delete set null,
  add column if not exists spent_micro_usd bigint not null default 0 check (spent_micro_usd >= 0),
  add column if not exists reach_count int not null default 0 check (reach_count >= 0),
  add column if not exists conversions_count int not null default 0 check (conversions_count >= 0),
  add column if not exists conversions_value_cents bigint not null default 0 check (conversions_value_cents >= 0),
  add column if not exists policy_flags text[] not null default '{}'::text[];

do $$
begin
  alter table public.ad_creatives drop constraint if exists ad_creatives_status_check;
  alter table public.ad_creatives
    add constraint ad_creatives_status_check
    check (status in ('draft', 'pending_review', 'active', 'paused', 'rejected', 'exhausted', 'completed', 'archived', 'error'));
end $$;

update public.ad_audiences set age_min = 18 where age_min < 18;
update public.ad_audiences set age_max = greatest(18, age_max) where age_max < 18;

do $$
begin
  alter table public.ad_audiences drop constraint if exists ad_audiences_age_min_check;
  alter table public.ad_audiences
    add constraint ad_audiences_age_min_check check (age_min between 18 and 65);
end $$;

alter table public.ad_audiences
  add column if not exists excluded_countries text[] not null default '{}'::text[],
  add column if not exists device_types text[] not null default array['mobile', 'desktop']::text[];

-- 6. Unified Advertising Wallet Ledger, Payment Intents & Invoices Upgrade
alter table public.ledger_entries
  add column if not exists delta_micro_usd bigint not null default 0;

do $$
begin
  alter table public.ledger_entries drop constraint if exists ledger_entries_bucket_check;
  alter table public.ledger_entries
    add constraint ledger_entries_bucket_check
    check (bucket in ('viewer_usd', 'creator_usd', 'stars', 'advertiser_credit', 'ad_escrow', 'platform_revenue'));
end $$;

create table if not exists public.ad_wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  ad_account_id uuid not null references public.ad_accounts(id) on delete cascade,
  owner_user_id uuid not null references public.profiles(id) on delete cascade,
  tx_type text not null check (tx_type in ('credit', 'debit', 'refund', 'reservation', 'release')),
  amount_cents bigint not null check (amount_cents >= 0),
  amount_micro_usd bigint not null default 0 check (amount_micro_usd >= 0),
  balance_after_cents bigint not null check (balance_after_cents >= 0),
  escrow_after_cents bigint not null check (escrow_after_cents >= 0),
  currency text not null default 'EGP' check (currency in ('EGP', 'USD')),
  reference_type text not null,
  reference_id text not null,
  idempotency_key text not null unique,
  description text not null default '',
  actor_user_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.ad_payment_intents (
  id uuid primary key default gen_random_uuid(),
  ad_account_id uuid not null references public.ad_accounts(id) on delete cascade,
  owner_user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('paymob_card', 'paymob_fawry', 'kashier', 'sandbox')),
  amount_cents bigint not null check (amount_cents >= 500),
  currency text not null default 'EGP' check (currency in ('EGP', 'USD')),
  usd_equivalent_cents bigint not null check (usd_equivalent_cents >= 100),
  status text not null default 'requires_payment_method'
    check (status in ('requires_payment_method', 'pending_3ds', 'pending_fawry', 'succeeded', 'failed', 'refunded')),
  provider_intent_id text unique,
  fawry_reference_code text,
  checkout_url text,
  save_card boolean not null default false,
  idempotency_key text not null unique,
  webhook_verified_at timestamptz,
  failure_reason text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.ad_payment_methods
  add column if not exists provider_token_ref text not null default '';

alter table public.ad_invoices
  add column if not exists subtotal_cents bigint not null default 0,
  add column if not exists vat_cents bigint not null default 0,
  add column if not exists tax_id text not null default '',
  add column if not exists payment_intent_id uuid references public.ad_payment_intents(id) on delete set null;

-- Backfill any legacy wallet_accounts.advertiser_credit_cents > 0 into ad_accounts.ad_balance_cents safely
do $$
declare
  r record;
  v_acc_id uuid;
  v_code text;
begin
  perform set_config('app.admin_override', 'true', true);
  for r in
    select user_id, advertiser_credit_cents
    from public.wallet_accounts
    where advertiser_credit_cents > 0
  loop
    select id into v_acc_id from public.ad_accounts where owner_user_id = r.user_id order by created_at asc limit 1;
    if v_acc_id is null then
      v_code := 'EGY-AD-' || lpad(((abs(hashtext(r.user_id::text)) % 89999999) + 10000000)::text, 8, '0');
      insert into public.ad_accounts (owner_user_id, account_code, ad_balance_cents)
      values (r.user_id, v_code, r.advertiser_credit_cents)
      returning id into v_acc_id;
      insert into public.ad_account_members (ad_account_id, user_id, role, status)
      values (v_acc_id, r.user_id, 'owner', 'active')
      on conflict do nothing;
    else
      update public.ad_accounts
      set ad_balance_cents = ad_balance_cents + r.advertiser_credit_cents
      where id = v_acc_id;
    end if;

    update public.wallet_accounts set advertiser_credit_cents = 0 where user_id = r.user_id;
  end loop;
end $$;

-- 7. Moderation Decisions & Advertiser Appeals
create table if not exists public.ad_moderation_decisions (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.ad_campaigns(id) on delete cascade,
  ad_account_id uuid references public.ad_accounts(id) on delete set null,
  reviewer_id uuid references public.profiles(id) on delete set null,
  is_automated boolean not null default false,
  decision text not null check (decision in ('approve', 'reject', 'request_changes', 'suspend')),
  reason_code text not null default '',
  note text not null default '',
  policy_flags text[] not null default '{}'::text[],
  created_at timestamptz not null default now()
);

create table if not exists public.ad_appeals (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.ad_campaigns(id) on delete cascade,
  ad_account_id uuid not null references public.ad_accounts(id) on delete cascade,
  submitted_by uuid not null references public.profiles(id) on delete cascade,
  appeal_reason text not null check (length(trim(appeal_reason)) >= 10),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewer_id uuid references public.profiles(id) on delete set null,
  reviewer_note text not null default '',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- 8. Real Ad Delivery Engine, Signed Delivery Tokens, Reach Deduplication, Daily Analytics Cube & Pixel Events
create table if not exists public.ad_delivery_tokens (
  id uuid primary key default gen_random_uuid(),
  token_secret text not null unique default encode(gen_random_bytes(18), 'hex'),
  ad_account_id uuid not null references public.ad_accounts(id) on delete cascade,
  campaign_id uuid not null references public.ad_campaigns(id) on delete cascade,
  ad_set_id uuid not null references public.ad_sets(id) on delete cascade,
  creative_id uuid not null references public.ad_creatives(id) on delete cascade,
  viewer_id uuid references public.profiles(id) on delete set null,
  placement text not null check (placement in ('feed', 'stories', 'reels', 'explore', 'channels', 'groups')),
  country_code text not null default 'EG',
  device_type text not null default 'desktop' check (device_type in ('mobile', 'desktop', 'tablet')),
  age_bucket text not null default 'unknown',
  gender text not null default 'unknown',
  clearing_cpm_micro_usd bigint not null default 1000000,
  impression_cost_micro_usd bigint not null default 1000,
  click_cost_micro_usd bigint not null default 3000,
  issued_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '20 minutes'),
  impression_at timestamptz,
  click_at timestamptz,
  ip_hash text not null default '',
  ua_hash text not null default '',
  invalid_traffic_reason text not null default ''
);

create table if not exists public.ad_impression_log (
  id uuid primary key default gen_random_uuid(),
  token_id uuid not null unique references public.ad_delivery_tokens(id) on delete cascade,
  ad_account_id uuid not null references public.ad_accounts(id) on delete cascade,
  campaign_id uuid not null references public.ad_campaigns(id) on delete cascade,
  ad_set_id uuid not null references public.ad_sets(id) on delete cascade,
  creative_id uuid not null references public.ad_creatives(id) on delete cascade,
  viewer_id uuid references public.profiles(id) on delete set null,
  placement text not null,
  country_code text not null default 'EG',
  device_type text not null default 'desktop',
  cost_micro_usd bigint not null check (cost_micro_usd >= 0),
  dwell_ms int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.ad_click_log (
  id uuid primary key default gen_random_uuid(),
  token_id uuid not null unique references public.ad_delivery_tokens(id) on delete cascade,
  ad_account_id uuid not null references public.ad_accounts(id) on delete cascade,
  campaign_id uuid not null references public.ad_campaigns(id) on delete cascade,
  ad_set_id uuid not null references public.ad_sets(id) on delete cascade,
  creative_id uuid not null references public.ad_creatives(id) on delete cascade,
  viewer_id uuid references public.profiles(id) on delete set null,
  click_window_key text not null,
  placement text not null,
  country_code text not null default 'EG',
  device_type text not null default 'desktop',
  cost_micro_usd bigint not null default 0 check (cost_micro_usd >= 0),
  created_at timestamptz not null default now(),
  unique (campaign_id, viewer_id, click_window_key)
);

create table if not exists public.ad_reach_dedup (
  campaign_id uuid not null references public.ad_campaigns(id) on delete cascade,
  ad_set_id uuid not null references public.ad_sets(id) on delete cascade,
  creative_id uuid not null references public.ad_creatives(id) on delete cascade,
  viewer_key text not null,
  first_seen_date date not null default current_date,
  primary key (campaign_id, viewer_key)
);

create table if not exists public.ad_daily_metrics (
  id uuid primary key default gen_random_uuid(),
  metric_date date not null default current_date,
  ad_account_id uuid not null references public.ad_accounts(id) on delete cascade,
  campaign_id uuid not null references public.ad_campaigns(id) on delete cascade,
  ad_set_id uuid not null references public.ad_sets(id) on delete cascade,
  creative_id uuid not null references public.ad_creatives(id) on delete cascade,
  placement text not null default 'feed',
  country_code text not null default 'EG',
  device_type text not null default 'desktop',
  age_bucket text not null default 'unknown',
  gender text not null default 'unknown',
  impressions bigint not null default 0 check (impressions >= 0),
  reach bigint not null default 0 check (reach >= 0),
  clicks bigint not null default 0 check (clicks >= 0),
  leads bigint not null default 0 check (leads >= 0),
  conversions bigint not null default 0 check (conversions >= 0),
  conversion_value_cents bigint not null default 0 check (conversion_value_cents >= 0),
  spent_micro_usd bigint not null default 0 check (spent_micro_usd >= 0),
  invalid_blocked bigint not null default 0 check (invalid_blocked >= 0),
  unique (metric_date, campaign_id, ad_set_id, creative_id, placement, country_code, device_type, age_bucket, gender)
);

create table if not exists public.ad_pixel_events (
  id uuid primary key default gen_random_uuid(),
  pixel_id uuid not null references public.ad_pixels(id) on delete cascade,
  ad_account_id uuid not null references public.ad_accounts(id) on delete cascade,
  event_name text not null check (length(trim(event_name)) >= 2),
  event_id text not null check (length(trim(event_id)) >= 4),
  egclid uuid references public.ad_delivery_tokens(id) on delete set null,
  attributed_campaign_id uuid references public.ad_campaigns(id) on delete set null,
  attributed_ad_set_id uuid references public.ad_sets(id) on delete set null,
  attributed_creative_id uuid references public.ad_creatives(id) on delete set null,
  value_cents bigint not null default 0 check (value_cents >= 0),
  currency text not null default 'EGP',
  page_url text not null default '',
  domain text not null default '',
  consent_granted boolean not null default true,
  source text not null default 'browser' check (source in ('browser', 'server_capi', 'diagnostic_test')),
  is_valid boolean not null default true,
  validation_error text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  ip_hash text not null default '',
  ua_hash text not null default '',
  created_at timestamptz not null default now(),
  unique (pixel_id, event_name, event_id)
);

alter table public.ad_pixels
  add column if not exists require_consent boolean not null default true,
  add column if not exists capi_token_hash text not null default '';

-- 9. Campaign Deliverability Helper (Used by posts RLS & Feed without exposing financial columns)
create or replace function public.is_campaign_deliverable(p_campaign_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    p_campaign_id is not null and exists (
      select 1
      from public.ad_campaigns c
      left join public.ad_accounts a on a.id = c.ad_account_id
      join public.profiles pr on pr.id = c.advertiser_user_id
      where c.id = p_campaign_id
        and c.status = 'active'
        and coalesce(pr.is_suspended, false) = false
        and (c.ad_account_id is null or a.status = 'active')
        and c.escrow_reserved_cents * 10000 > c.spent_micro_usd
        and c.start_at <= now()
        and (c.end_at is null or c.end_at > now())
    ),
    false
  );
$$;

-- 10. Hardened System-Field Protection Triggers (Blocks Client-Side Forgery on ALL Ads & Wallet Tables)
create or replace function public.protect_ad_account_system_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_setting('request.jwt.claim.role', true) = 'authenticated'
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
  if current_setting('request.jwt.claim.role', true) = 'authenticated'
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

      -- Client can NEVER promote draft/pending_review/rejected/exhausted to active directly!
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
  if current_setting('request.jwt.claim.role', true) = 'authenticated'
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
  if current_setting('request.jwt.claim.role', true) = 'authenticated'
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
  if current_setting('request.jwt.claim.role', true) = 'authenticated'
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
  if current_setting('request.jwt.claim.role', true) = 'authenticated'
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

drop trigger if exists trg_ad_accounts_protect on public.ad_accounts;
create trigger trg_ad_accounts_protect
  before insert or update on public.ad_accounts
  for each row execute function public.protect_ad_account_system_fields();

drop trigger if exists trg_protect_ad_campaign_system_fields on public.ad_campaigns;
create trigger trg_protect_ad_campaign_system_fields
  before insert or update on public.ad_campaigns
  for each row execute function public.protect_ad_campaign_system_fields();

drop trigger if exists trg_protect_ad_set_system_fields on public.ad_sets;
create trigger trg_protect_ad_set_system_fields
  before insert or update on public.ad_sets
  for each row execute function public.protect_ad_set_system_fields();

drop trigger if exists trg_protect_ad_creative_system_fields on public.ad_creatives;
create trigger trg_protect_ad_creative_system_fields
  before insert or update on public.ad_creatives
  for each row execute function public.protect_ad_creative_system_fields();

drop trigger if exists trg_protect_ad_pixel_system_fields on public.ad_pixels;
create trigger trg_protect_ad_pixel_system_fields
  before insert or update on public.ad_pixels
  for each row execute function public.protect_ad_pixel_system_fields();

drop trigger if exists trg_protect_ad_payment_method_fields on public.ad_payment_methods;
create trigger trg_protect_ad_payment_method_fields
  before insert or update on public.ad_payment_methods
  for each row execute function public.protect_ad_payment_method_fields();

-- 11. Strict Cross-Advertiser RLS Isolation Across ALL Tables
alter table public.ad_account_members enable row level security;
alter table public.ad_account_invitations enable row level security;
alter table public.ad_audit_logs enable row level security;
alter table public.ad_wallet_transactions enable row level security;
alter table public.ad_payment_intents enable row level security;
alter table public.ad_moderation_decisions enable row level security;
alter table public.ad_appeals enable row level security;
alter table public.ad_delivery_tokens enable row level security;
alter table public.ad_impression_log enable row level security;
alter table public.ad_click_log enable row level security;
alter table public.ad_reach_dedup enable row level security;
alter table public.ad_daily_metrics enable row level security;
alter table public.ad_pixel_events enable row level security;

-- Close the P0 cross-advertiser & anon leak on ad_campaigns!
drop policy if exists "Active or own ad campaigns are viewable" on public.ad_campaigns;
drop policy if exists "Admins can view all ad campaigns" on public.ad_campaigns;
drop policy if exists "Advertisers can pause or resume own campaigns" on public.ad_campaigns;
drop policy if exists "Members and admins read ad_campaigns" on public.ad_campaigns;
drop policy if exists "Authorized members update ad_campaigns" on public.ad_campaigns;

create policy "Members and admins read ad_campaigns"
  on public.ad_campaigns for select to authenticated
  using (
    advertiser_user_id = (select auth.uid())
    or public.can_read_ad_account(ad_account_id, (select auth.uid()))
    or public.is_platform_admin((select auth.uid()))
  );

create policy "Authorized members update ad_campaigns"
  on public.ad_campaigns for update to authenticated
  using (
    advertiser_user_id = (select auth.uid())
    or public.can_write_ad_campaigns(ad_account_id, (select auth.uid()))
  )
  with check (
    advertiser_user_id = (select auth.uid())
    or public.can_write_ad_campaigns(ad_account_id, (select auth.uid()))
  );

-- Enforce campaign deliverability on sponsored posts
drop policy if exists "Posts are viewable by everyone" on public.posts;
create policy "Posts are viewable by everyone"
  on public.posts for select to anon, authenticated
  using (
    coalesce(is_removed, false) = false
    and (
      kind <> 'ad'
      or public.is_campaign_deliverable(campaign_id)
      or author_user_id = (select auth.uid())
      or public.is_platform_admin((select auth.uid()))
    )
  );

-- Upgrade ad_accounts, ad_sets, ad_creatives, ad_audiences, ad_pixels, ad_payment_methods, ad_invoices policies for Multi-User RBAC!
drop policy if exists "Owners and admins read ad_accounts" on public.ad_accounts;
drop policy if exists "Owners update own ad_accounts" on public.ad_accounts;
create policy "Members and admins read ad_accounts"
  on public.ad_accounts for select to authenticated
  using (public.can_read_ad_account(id, (select auth.uid())));
create policy "Managers update ad_accounts"
  on public.ad_accounts for update to authenticated
  using (public.can_manage_ad_account(id, (select auth.uid())))
  with check (public.can_manage_ad_account(id, (select auth.uid())));

drop policy if exists "Owners manage own ad_sets" on public.ad_sets;
create policy "Members read ad_sets"
  on public.ad_sets for select to authenticated
  using (owner_user_id = (select auth.uid()) or public.can_read_ad_account(ad_account_id, (select auth.uid())));
create policy "Writers insert ad_sets"
  on public.ad_sets for insert to authenticated
  with check (owner_user_id = (select auth.uid()) and public.can_write_ad_campaigns(ad_account_id, (select auth.uid())));
create policy "Writers update ad_sets"
  on public.ad_sets for update to authenticated
  using (owner_user_id = (select auth.uid()) or public.can_write_ad_campaigns(ad_account_id, (select auth.uid())))
  with check (owner_user_id = (select auth.uid()) or public.can_write_ad_campaigns(ad_account_id, (select auth.uid())));

drop policy if exists "Owners manage own ad_creatives" on public.ad_creatives;
create policy "Members read ad_creatives"
  on public.ad_creatives for select to authenticated
  using (owner_user_id = (select auth.uid()) or public.can_read_ad_account(ad_account_id, (select auth.uid())));
create policy "Writers insert ad_creatives"
  on public.ad_creatives for insert to authenticated
  with check (owner_user_id = (select auth.uid()) and public.can_write_ad_campaigns(ad_account_id, (select auth.uid())));
create policy "Writers update ad_creatives"
  on public.ad_creatives for update to authenticated
  using (owner_user_id = (select auth.uid()) or public.can_write_ad_campaigns(ad_account_id, (select auth.uid())))
  with check (owner_user_id = (select auth.uid()) or public.can_write_ad_campaigns(ad_account_id, (select auth.uid())));

drop policy if exists "Owners manage own ad_audiences" on public.ad_audiences;
create policy "Members read ad_audiences"
  on public.ad_audiences for select to authenticated
  using (owner_user_id = (select auth.uid()) or public.can_read_ad_account(ad_account_id, (select auth.uid())));
create policy "Writers manage ad_audiences"
  on public.ad_audiences for all to authenticated
  using (public.can_write_ad_campaigns(ad_account_id, (select auth.uid())))
  with check (public.can_write_ad_campaigns(ad_account_id, (select auth.uid())));

drop policy if exists "Owners manage own ad_pixels" on public.ad_pixels;
create policy "Members read ad_pixels"
  on public.ad_pixels for select to authenticated
  using (owner_user_id = (select auth.uid()) or public.can_read_ad_account(ad_account_id, (select auth.uid())));
create policy "Writers manage ad_pixels"
  on public.ad_pixels for all to authenticated
  using (public.can_write_ad_campaigns(ad_account_id, (select auth.uid())))
  with check (public.can_write_ad_campaigns(ad_account_id, (select auth.uid())));

drop policy if exists "Owners manage own ad_payment_methods" on public.ad_payment_methods;
create policy "Members read ad_payment_methods"
  on public.ad_payment_methods for select to authenticated
  using (public.can_read_ad_account(ad_account_id, (select auth.uid())));
create policy "Managers manage ad_payment_methods"
  on public.ad_payment_methods for all to authenticated
  using (public.can_manage_ad_account(ad_account_id, (select auth.uid())))
  with check (public.can_manage_ad_account(ad_account_id, (select auth.uid())));

drop policy if exists "Owners and admins read ad_invoices" on public.ad_invoices;
create policy "Members read ad_invoices"
  on public.ad_invoices for select to authenticated
  using (public.can_read_ad_account(ad_account_id, (select auth.uid())));

-- New RBAC & Analytics Table Policies
create policy "Members read ad_account_members"
  on public.ad_account_members for select to authenticated
  using (user_id = (select auth.uid()) or public.can_read_ad_account(ad_account_id, (select auth.uid())));

create policy "Members and invitees read ad_account_invitations"
  on public.ad_account_invitations for select to authenticated
  using (
    target_user_id = (select auth.uid())
    or public.can_read_ad_account(ad_account_id, (select auth.uid()))
  );

create policy "Members read ad_audit_logs"
  on public.ad_audit_logs for select to authenticated
  using (public.can_read_ad_account(ad_account_id, (select auth.uid())));

create policy "Members read ad_wallet_transactions"
  on public.ad_wallet_transactions for select to authenticated
  using (public.can_read_ad_account(ad_account_id, (select auth.uid())));

create policy "Members read ad_payment_intents"
  on public.ad_payment_intents for select to authenticated
  using (public.can_read_ad_account(ad_account_id, (select auth.uid())));

create policy "Members read ad_moderation_decisions"
  on public.ad_moderation_decisions for select to authenticated
  using (
    public.is_platform_admin((select auth.uid()))
    or public.can_read_ad_account(ad_account_id, (select auth.uid()))
  );

create policy "Members read and submit ad_appeals"
  on public.ad_appeals for select to authenticated
  using (public.can_read_ad_account(ad_account_id, (select auth.uid())));

create policy "Members read ad_daily_metrics"
  on public.ad_daily_metrics for select to authenticated
  using (public.can_read_ad_account(ad_account_id, (select auth.uid())));

create policy "Members read ad_pixel_events"
  on public.ad_pixel_events for select to authenticated
  using (public.can_read_ad_account(ad_account_id, (select auth.uid())));

-- Indexes for fast Auction, Frequency Cap, Analytics & Attribution
create index if not exists idx_ad_account_members_user on public.ad_account_members (user_id, status);
create index if not exists idx_ad_delivery_tokens_viewer on public.ad_delivery_tokens (viewer_id, ad_set_id, issued_at desc);
create index if not exists idx_ad_impression_freq on public.ad_impression_log (ad_set_id, viewer_id, created_at desc);
create index if not exists idx_ad_daily_metrics_lookup on public.ad_daily_metrics (ad_account_id, metric_date desc);
create index if not exists idx_ad_daily_metrics_camp on public.ad_daily_metrics (campaign_id, metric_date desc);
create index if not exists idx_ad_pixel_events_pixel on public.ad_pixel_events (pixel_id, created_at desc);
create index if not exists idx_ad_wallet_tx_account on public.ad_wallet_transactions (ad_account_id, created_at desc);
