-- Egygram Phase 6 (Part 1): Double-Entry Treasury, Ad Campaigns, Proof-of-Attention Views, Collectible Gifts, PayPal/Kashier Orders & KYC Payouts

-- 1. Tables
create table if not exists public.platform_treasury (
  id text primary key default 'egygram_main',
  platform_revenue_cents bigint not null default 0 check (platform_revenue_cents >= 0),
  total_verified_views bigint not null default 0 check (total_verified_views >= 0),
  total_blocked_bots bigint not null default 0 check (total_blocked_bots >= 0),
  updated_at timestamptz not null default now()
);

insert into public.platform_treasury (id)
values ('egygram_main')
on conflict (id) do nothing;

create table if not exists public.ad_campaigns (
  id uuid primary key default gen_random_uuid(),
  advertiser_user_id uuid not null references public.profiles(id) on delete cascade,
  advertiser_type text not null default 'page' check (advertiser_type in ('profile', 'page')),
  advertiser_id uuid not null,
  advertiser_name text not null,
  advertiser_handle text not null,
  advertiser_avatar text,
  title text not null check (length(trim(title)) > 0),
  ad_text text not null check (length(trim(ad_text)) > 0),
  image_url text,
  brand_domain text not null default 'egygram.eg',
  cta_label text not null default 'اكتشف العرض',
  objective text not null default 'traffic' check (objective in ('traffic', 'reels', 'channel')),
  audience_location text not null default 'مصر والخليج العربي',
  audience_interest text not null default 'التقنية وريادة الأعمال',
  placement text not null default 'feed' check (placement in ('feed', 'reels', 'channels')),
  budget_cents bigint not null check (budget_cents >= 1000),
  spent_cents bigint not null default 0 check (spent_cents >= 0),
  cpm_cents bigint not null default 3500,
  viewer_reward_cents bigint not null default 5 check (viewer_reward_cents between 1 and 100),
  creator_share_pct int not null default 50 check (creator_share_pct between 50 and 55),
  viewer_share_pct int not null default 15,
  platform_share_pct int not null default 35 check (platform_share_pct between 30 and 35),
  human_views_count int not null default 0,
  blocked_bots_count int not null default 0,
  status text not null default 'active' check (status in ('pending_review', 'active', 'paused', 'exhausted', 'rejected')),
  post_id uuid references public.posts(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ad_verified_views (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.ad_campaigns(id) on delete cascade,
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  view_window_key text not null,
  attention_score int not null check (attention_score between 0 and 100),
  view_duration_ms int not null,
  reward_cents bigint not null,
  created_at timestamptz not null default now(),
  unique (campaign_id, viewer_id, view_window_key)
);

create table if not exists public.gift_catalog (
  id text primary key,
  name text not null,
  stars_cost bigint not null check (stars_cost > 0),
  tier text not null check (tier in ('classic', 'limited', 'premium')),
  total_edition int,
  remaining_stock int,
  accent_color text not null default '#E5A00D',
  created_at timestamptz not null default now()
);

insert into public.gift_catalog (id, name, stars_cost, tier, total_edition, remaining_stock, accent_color)
values
  ('gift-nile-star', 'نجمة النيل الذهبية', 15, 'classic', null, null, '#E5A00D'),
  ('gift-crown', 'تاج الرواد', 100, 'limited', 500, 42, '#0095F6'),
  ('gift-diamond', 'ماسة النخبة', 500, 'premium', 100, 14, '#1877F2'),
  ('gift-coffee', 'فنجان قهوة المبدع', 25, 'classic', null, null, '#1E9E54')
on conflict (id) do nothing;

create table if not exists public.owned_gifts (
  id uuid primary key default gen_random_uuid(),
  gift_id text not null references public.gift_catalog(id),
  gift_name text not null,
  owner_user_id uuid not null references public.profiles(id) on delete cascade,
  sender_user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid references public.posts(id) on delete set null,
  serial_number int not null,
  edition_label text not null,
  stars_cost bigint not null,
  created_at timestamptz not null default now()
);

create table if not exists public.payment_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('paypal', 'kashier')),
  purpose text not null check (purpose in ('stars_topup', 'ad_credit')),
  amount_cents bigint not null check (amount_cents > 0),
  currency text not null default 'USD' check (currency in ('USD', 'EGP')),
  stars_amount bigint not null default 0,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'cancelled', 'refunded')),
  provider_order_id text unique,
  checkout_url text,
  metadata jsonb not null default '{}'::jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.payout_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  source_bucket text not null check (source_bucket in ('viewer_usd', 'creator_usd')),
  amount_cents bigint not null check (amount_cents >= 1000),
  payout_rail text not null check (payout_rail in ('paypal', 'kashier_wallet', 'instapay', 'bank_transfer')),
  payout_destination text not null check (length(trim(payout_destination)) >= 4),
  kyc_full_name text not null check (length(trim(kyc_full_name)) >= 3),
  kyc_document_last4 text not null check (kyc_document_last4 ~ '^[0-9A-Za-z]{4}$'),
  kyc_status text not null default 'pending_review' check (kyc_status in ('pending_review', 'verified', 'rejected')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'paid', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Indexes
create index if not exists idx_ad_campaigns_status_created on public.ad_campaigns (status, created_at desc);
create index if not exists idx_ad_campaigns_owner on public.ad_campaigns (advertiser_user_id, created_at desc);
create index if not exists idx_ad_verified_views_viewer on public.ad_verified_views (viewer_id, created_at desc);
create index if not exists idx_owned_gifts_owner on public.owned_gifts (owner_user_id, created_at desc);
create index if not exists idx_payment_orders_user_created on public.payment_orders (user_id, created_at desc);
create index if not exists idx_payout_requests_user_created on public.payout_requests (user_id, created_at desc);
