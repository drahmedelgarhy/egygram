-- Egygram v20: Enterprise Meta-Style Ads Manager (3-Tier Campaigns / Ad Sets / Ads, Business Ad Accounts, PCI-Safe Payment Methods, Invoices, Saved Audiences & Egygram Pixel)

-- 1. Business Ad Accounts
create table if not exists public.ad_accounts (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null unique references public.profiles(id) on delete cascade,
  account_code text not null unique,
  business_name text not null default 'حساب إعلانات إيجي غرام',
  currency text not null default 'EGP' check (currency in ('EGP', 'USD')),
  timezone text not null default 'Africa/Cairo',
  ad_balance_cents bigint not null default 0 check (ad_balance_cents >= 0),
  spend_cap_cents bigint not null default 500000 check (spend_cap_cents >= 1000),
  billing_threshold_cents bigint not null default 1000 check (billing_threshold_cents >= 500),
  opportunity_score int not null default 92 check (opportunity_score between 0 and 100),
  status text not null default 'active' check (status in ('active', 'paused', 'restricted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. PCI-Safe Tokenized Payment Methods (NEVER stores full card numbers or CVV)
create table if not exists public.ad_payment_methods (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.profiles(id) on delete cascade,
  ad_account_id uuid not null references public.ad_accounts(id) on delete cascade,
  method_type text not null check (method_type in ('visa', 'mastercard', 'meeza', 'instapay', 'vodafone_cash', 'fawry', 'paypal')),
  label text not null check (length(trim(label)) >= 3),
  last4 text not null default '' check (length(last4) <= 4),
  exp_month smallint check (exp_month is null or exp_month between 1 and 12),
  exp_year smallint check (exp_year is null or exp_year between 2025 and 2045),
  holder_name text not null default '',
  gateway_provider text not null default 'kashier' check (gateway_provider in ('kashier', 'paymob', 'stripe', 'paypal', 'instapay')),
  is_default boolean not null default false,
  status text not null default 'verified' check (status in ('pending', 'verified', 'expired', 'removed')),
  created_at timestamptz not null default now()
);

-- 3. Official Ad Billing Invoices
create table if not exists public.ad_invoices (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.profiles(id) on delete cascade,
  ad_account_id uuid not null references public.ad_accounts(id) on delete cascade,
  invoice_number text not null unique,
  entry_type text not null check (entry_type in ('credit_topup', 'campaign_spend', 'refund')),
  amount_cents bigint not null check (amount_cents > 0),
  currency text not null default 'EGP' check (currency in ('EGP', 'USD')),
  payment_method_label text not null default '',
  campaign_title text not null default '',
  status text not null default 'paid' check (status in ('pending', 'paid', 'failed', 'refunded')),
  created_at timestamptz not null default now()
);

-- 4. Saved & Custom Audiences
create table if not exists public.ad_audiences (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.profiles(id) on delete cascade,
  ad_account_id uuid not null references public.ad_accounts(id) on delete cascade,
  name text not null check (length(trim(name)) >= 2),
  audience_type text not null default 'saved' check (audience_type in ('saved', 'custom', 'lookalike')),
  countries text[] not null default array['EG']::text[],
  cities text[] not null default array[]::text[],
  age_min smallint not null default 18 check (age_min between 13 and 65),
  age_max smallint not null default 45 check (age_max between 13 and 65),
  gender text not null default 'all' check (gender in ('all', 'male', 'female')),
  interests text[] not null default array[]::text[],
  estimated_size bigint not null default 420000,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Egygram Pixel (Events Manager)
create table if not exists public.ad_pixels (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.profiles(id) on delete cascade,
  ad_account_id uuid not null references public.ad_accounts(id) on delete cascade,
  pixel_code text not null unique,
  name text not null check (length(trim(name)) >= 2),
  domain text not null default '',
  status text not null default 'active' check (status in ('active', 'inactive')),
  events_count bigint not null default 0 check (events_count >= 0),
  last_event_at timestamptz,
  created_at timestamptz not null default now()
);

-- 6. Extend ad_campaigns with Meta Pro Columns + Draft Status
alter table public.ad_campaigns
  add column if not exists ad_account_id uuid references public.ad_accounts(id) on delete set null,
  add column if not exists budget_strategy text not null default 'abo' check (budget_strategy in ('cbo', 'abo')),
  add column if not exists ab_test_enabled boolean not null default false,
  add column if not exists attribution_setting text not null default 'النقر خلال 7 أيام أو العرض خلال يوم',
  add column if not exists delivery_note text not null default '',
  add column if not exists reach_count int not null default 0;

do $$
begin
  alter table public.ad_campaigns drop constraint if exists ad_campaigns_status_check;
  alter table public.ad_campaigns
    add constraint ad_campaigns_status_check
    check (status in ('draft', 'pending_review', 'active', 'paused', 'exhausted', 'rejected'));
exception when others then
  null;
end $$;

-- 7. Level 2: Ad Sets (المجموعات الإعلانية)
create table if not exists public.ad_sets (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.profiles(id) on delete cascade,
  ad_account_id uuid references public.ad_accounts(id) on delete set null,
  campaign_id uuid not null references public.ad_campaigns(id) on delete cascade,
  audience_id uuid references public.ad_audiences(id) on delete set null,
  name text not null check (length(trim(name)) > 0),
  status text not null default 'active' check (status in ('draft', 'active', 'paused', 'error')),
  delivery_note text not null default '',
  budget_type text not null default 'daily' check (budget_type in ('daily', 'lifetime', 'cbo')),
  budget_cents bigint not null default 1000 check (budget_cents >= 0),
  spent_cents bigint not null default 0 check (spent_cents >= 0),
  bid_strategy text not null default 'auto_lowest_cost',
  attribution_setting text not null default 'النقر خلال 7 أيام أو العرض خلال يوم',
  countries text[] not null default array['EG']::text[],
  age_range text not null default '18-45',
  gender text not null default 'all' check (gender in ('all', 'male', 'female')),
  interests text not null default 'عام',
  placements text[] not null default array['feed', 'reels', 'stories']::text[],
  schedule_start timestamptz not null default now(),
  schedule_end timestamptz,
  impressions_count int not null default 0,
  reach_count int not null default 0,
  results_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. Level 3: Ad Creatives (الإعلانات)
create table if not exists public.ad_creatives (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.profiles(id) on delete cascade,
  ad_account_id uuid references public.ad_accounts(id) on delete set null,
  campaign_id uuid not null references public.ad_campaigns(id) on delete cascade,
  ad_set_id uuid not null references public.ad_sets(id) on delete cascade,
  pixel_id uuid references public.ad_pixels(id) on delete set null,
  name text not null check (length(trim(name)) > 0),
  status text not null default 'active' check (status in ('draft', 'active', 'paused', 'error')),
  delivery_note text not null default '',
  format text not null default 'single_image' check (format in ('single_image', 'video', 'carousel')),
  identity_name text not null default '',
  identity_handle text not null default '',
  identity_avatar text not null default '',
  primary_text text not null default '',
  headline text not null default '',
  description text not null default '',
  media_url text not null default '',
  cta_label text not null default 'اكتشف المزيد',
  destination_url text not null default '',
  lead_form_title text not null default '',
  impressions_count int not null default 0,
  clicks_count int not null default 0,
  results_count int not null default 0,
  spent_cents bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. Protect system/financial fields on ad_accounts and ad_campaigns
create or replace function public.protect_ad_account_system_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_setting('request.jwt.claim.role', true) = 'authenticated'
     and coalesce(current_setting('app.admin_override', true), '') <> 'true' then
    new.owner_user_id := old.owner_user_id;
    new.account_code := old.account_code;
    new.ad_balance_cents := old.ad_balance_cents;
    new.opportunity_score := old.opportunity_score;
    new.status := old.status;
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
    new.advertiser_user_id := old.advertiser_user_id;
    new.advertiser_type := old.advertiser_type;
    new.advertiser_id := old.advertiser_id;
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
    new.reach_count := old.reach_count;
    new.post_id := old.post_id;

    -- Allow owner to toggle active <-> paused, or edit draft fields; draft -> active uses publish RPC
    if old.status not in ('draft', 'active', 'paused') or new.status not in ('draft', 'active', 'paused') then
      new.status := old.status;
    end if;
    if old.status <> 'draft' then
      new.budget_cents := old.budget_cents;
    end if;
  end if;
  return new;
end;
$$;

-- 10. Enable RLS on all new Ads Manager tables
alter table public.ad_accounts enable row level security;
alter table public.ad_payment_methods enable row level security;
alter table public.ad_invoices enable row level security;
alter table public.ad_audiences enable row level security;
alter table public.ad_pixels enable row level security;
alter table public.ad_sets enable row level security;
alter table public.ad_creatives enable row level security;

do $$
begin
  -- ad_accounts
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='ad_accounts' and policyname='Owners and admins read ad_accounts') then
    create policy "Owners and admins read ad_accounts" on public.ad_accounts for select to authenticated
      using (owner_user_id = (select auth.uid()) or public.is_platform_admin((select auth.uid())));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='ad_accounts' and policyname='Owners update own ad_accounts') then
    create policy "Owners update own ad_accounts" on public.ad_accounts for update to authenticated
      using (owner_user_id = (select auth.uid())) with check (owner_user_id = (select auth.uid()));
  end if;

  -- ad_payment_methods
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='ad_payment_methods' and policyname='Owners manage own ad_payment_methods') then
    create policy "Owners manage own ad_payment_methods" on public.ad_payment_methods for all to authenticated
      using (owner_user_id = (select auth.uid()) or public.is_platform_admin((select auth.uid())))
      with check (owner_user_id = (select auth.uid()));
  end if;

  -- ad_invoices
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='ad_invoices' and policyname='Owners and admins read ad_invoices') then
    create policy "Owners and admins read ad_invoices" on public.ad_invoices for select to authenticated
      using (owner_user_id = (select auth.uid()) or public.is_platform_admin((select auth.uid())));
  end if;

  -- ad_audiences
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='ad_audiences' and policyname='Owners manage own ad_audiences') then
    create policy "Owners manage own ad_audiences" on public.ad_audiences for all to authenticated
      using (owner_user_id = (select auth.uid()) or public.is_platform_admin((select auth.uid())))
      with check (owner_user_id = (select auth.uid()));
  end if;

  -- ad_pixels
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='ad_pixels' and policyname='Owners manage own ad_pixels') then
    create policy "Owners manage own ad_pixels" on public.ad_pixels for all to authenticated
      using (owner_user_id = (select auth.uid()) or public.is_platform_admin((select auth.uid())))
      with check (owner_user_id = (select auth.uid()));
  end if;

  -- ad_sets
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='ad_sets' and policyname='Owners manage own ad_sets') then
    create policy "Owners manage own ad_sets" on public.ad_sets for all to authenticated
      using (owner_user_id = (select auth.uid()) or public.is_platform_admin((select auth.uid())))
      with check (owner_user_id = (select auth.uid()));
  end if;

  -- ad_creatives
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='ad_creatives' and policyname='Owners manage own ad_creatives') then
    create policy "Owners manage own ad_creatives" on public.ad_creatives for all to authenticated
      using (owner_user_id = (select auth.uid()) or public.is_platform_admin((select auth.uid())))
      with check (owner_user_id = (select auth.uid()));
  end if;

  -- Triggers
  if not exists (select 1 from pg_trigger where tgname = 'trg_ad_accounts_protect') then
    create trigger trg_ad_accounts_protect before update on public.ad_accounts
      for each row execute function public.protect_ad_account_system_fields();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'trg_ad_accounts_updated_at') then
    create trigger trg_ad_accounts_updated_at before update on public.ad_accounts
      for each row execute function public.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'trg_ad_audiences_updated_at') then
    create trigger trg_ad_audiences_updated_at before update on public.ad_audiences
      for each row execute function public.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'trg_ad_sets_updated_at') then
    create trigger trg_ad_sets_updated_at before update on public.ad_sets
      for each row execute function public.set_updated_at();
  end if;
  if not exists (select 1 from pg_trigger where tgname = 'trg_ad_creatives_updated_at') then
    create trigger trg_ad_creatives_updated_at before update on public.ad_creatives
      for each row execute function public.set_updated_at();
  end if;
end $$;

-- 11. Indexes
create index if not exists idx_ad_sets_campaign on public.ad_sets (campaign_id, created_at desc);
create index if not exists idx_ad_sets_owner on public.ad_sets (owner_user_id, created_at desc);
create index if not exists idx_ad_creatives_adset on public.ad_creatives (ad_set_id, created_at desc);
create index if not exists idx_ad_creatives_campaign on public.ad_creatives (campaign_id, created_at desc);
create index if not exists idx_ad_audiences_owner on public.ad_audiences (owner_user_id, created_at desc);
create index if not exists idx_ad_pixels_owner on public.ad_pixels (owner_user_id, created_at desc);
create index if not exists idx_ad_payment_methods_owner on public.ad_payment_methods (owner_user_id, created_at desc);
create index if not exists idx_ad_invoices_owner on public.ad_invoices (owner_user_id, created_at desc);

-- 12. SECURITY DEFINER RPCs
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
    raise exception 'Authentication required';
  end if;

  select * into v_acc from public.ad_accounts where owner_user_id = v_uid;
  if found then
    return v_acc;
  end if;

  v_code := 'EGY-AD-' || lpad(((abs(hashtext(v_uid::text)) % 89999999) + 10000000)::text, 8, '0');
  insert into public.ad_accounts (owner_user_id, account_code, business_name, currency)
  values (
    v_uid,
    v_code,
    coalesce(nullif(trim(p_business_name), ''), 'حساب إعلانات إيجي غرام'),
    'EGP'
  )
  returning * into v_acc;

  return v_acc;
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
  v_updated int := 0;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  perform set_config('app.admin_override', 'true', true);

  update public.ad_campaigns
  set status = 'active', delivery_note = ''
  where advertiser_user_id = v_uid
    and status = 'draft'
    and (p_campaign_ids is null or cardinality(p_campaign_ids) = 0 or id = any(p_campaign_ids));
  get diagnostics v_updated = row_count;

  update public.ad_sets
  set status = 'active', delivery_note = ''
  where owner_user_id = v_uid
    and status = 'draft'
    and (p_campaign_ids is null or cardinality(p_campaign_ids) = 0 or campaign_id = any(p_campaign_ids));

  update public.ad_creatives
  set status = 'active', delivery_note = ''
  where owner_user_id = v_uid
    and status = 'draft'
    and (p_campaign_ids is null or cardinality(p_campaign_ids) = 0 or campaign_id = any(p_campaign_ids));

  return jsonb_build_object('ok', true, 'publishedCount', v_updated);
end;
$$;

create or replace function public.record_pixel_test_event(p_pixel_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_count bigint;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  update public.ad_pixels
  set events_count = events_count + 1,
      last_event_at = now()
  where id = p_pixel_id and owner_user_id = v_uid
  returning events_count into v_count;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Pixel not found');
  end if;

  return jsonb_build_object('ok', true, 'eventsCount', v_count);
end;
$$;

create or replace function public.create_ad_credit_invoice(
  p_amount_cents bigint,
  p_currency text,
  p_payment_method_label text
)
returns public.ad_invoices
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_acc public.ad_accounts;
  v_inv public.ad_invoices;
  v_inv_no text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;
  if p_amount_cents is null or p_amount_cents < 500 then
    raise exception 'Minimum ad credit topup is 5.00';
  end if;

  v_acc := public.ensure_my_ad_account(null);
  v_inv_no := 'INV-EGY-' || to_char(now(), 'YYYYMMDD') || '-' || lpad((floor(random() * 9000 + 1000))::int::text, 4, '0');

  insert into public.ad_invoices (
    owner_user_id, ad_account_id, invoice_number, entry_type,
    amount_cents, currency, payment_method_label, campaign_title, status
  )
  values (
    v_uid, v_acc.id, v_inv_no, 'credit_topup',
    p_amount_cents,
    case when upper(coalesce(p_currency, 'EGP')) = 'USD' then 'USD' else 'EGP' end,
    coalesce(nullif(trim(p_payment_method_label), ''), 'بطاقة بنكية'),
    'شحن رصيد الحساب الإعلاني (بانتظار التأكيد من بوابة الدفع)',
    'pending'
  )
  returning * into v_inv;

  return v_inv;
end;
$$;

revoke all on function public.ensure_my_ad_account(text) from public, anon;
grant execute on function public.ensure_my_ad_account(text) to authenticated;

revoke all on function public.publish_ad_campaign_drafts(uuid[]) from public, anon;
grant execute on function public.publish_ad_campaign_drafts(uuid[]) to authenticated;

revoke all on function public.record_pixel_test_event(uuid) from public, anon;
grant execute on function public.record_pixel_test_event(uuid) to authenticated;

revoke all on function public.create_ad_credit_invoice(bigint, text, text) from public, anon;
grant execute on function public.create_ad_credit_invoice(bigint, text, text) to authenticated;
