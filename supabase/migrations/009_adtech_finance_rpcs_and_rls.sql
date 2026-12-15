-- Egygram Phase 6 (Part 2): Double-Entry Ledger RPCs, Anti-Bot Ad Verification, Gifts, Payouts & RLS

-- 1. Updated-At Triggers
create or replace trigger trg_ad_campaigns_updated_at
  before update on public.ad_campaigns
  for each row execute function public.set_updated_at();

create or replace trigger trg_payout_requests_updated_at
  before update on public.payout_requests
  for each row execute function public.set_updated_at();

create or replace trigger trg_platform_treasury_updated_at
  before update on public.platform_treasury
  for each row execute function public.set_updated_at();

-- 2. Anti-Bot Proof-of-Attention & Tri-Party Ad Revenue Split RPC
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
  v_viewport_visible boolean;
  v_webdriver boolean;
  v_human_interaction boolean;
  v_attention_score int;
  v_window_key text;
  v_already boolean;
  v_viewer_cents bigint;
  v_total_view_cents bigint;
  v_creator_cents bigint;
  v_platform_cents bigint;
  v_creator_id uuid;
  v_new_viewer_balance bigint;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  v_viewport_visible := coalesce((p_attention_signals ->> 'viewport_visible')::boolean, false);
  v_webdriver := coalesce((p_attention_signals ->> 'webdriver')::boolean, false);
  v_human_interaction := coalesce((p_attention_signals ->> 'human_interaction')::boolean, false);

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

  select * into v_camp
  from public.ad_campaigns
  where id = p_campaign_id
  for update;

  if v_camp.id is null or v_camp.status <> 'active' then
    return jsonb_build_object('verified', false, 'reason', 'CAMPAIGN_INACTIVE');
  end if;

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

  v_viewer_cents := v_camp.viewer_reward_cents;
  v_total_view_cents := greatest(v_viewer_cents, round((v_viewer_cents * 100.0) / 15.0)::bigint);

  if v_camp.spent_cents + v_total_view_cents > v_camp.budget_cents then
    update public.ad_campaigns set status = 'exhausted' where id = p_campaign_id;
    return jsonb_build_object('verified', false, 'reason', 'BUDGET_EXHAUSTED');
  end if;

  v_creator_cents := round(v_total_view_cents * (v_camp.creator_share_pct / 100.0))::bigint;
  v_platform_cents := greatest(1, v_total_view_cents - v_viewer_cents - v_creator_cents);
  v_creator_id := coalesce(p_host_creator_id, v_camp.advertiser_user_id);

  insert into public.ad_verified_views (
    campaign_id,
    viewer_id,
    view_window_key,
    attention_score,
    view_duration_ms,
    reward_cents
  )
  values (
    p_campaign_id,
    v_uid,
    v_window_key,
    v_attention_score,
    p_view_duration_ms,
    v_viewer_cents
  );

  update public.ad_campaigns
  set
    spent_cents = spent_cents + v_total_view_cents,
    human_views_count = human_views_count + 1,
    status = case
      when spent_cents + v_total_view_cents >= budget_cents then 'exhausted'
      else status
    end
  where id = p_campaign_id;

  insert into public.wallet_accounts (user_id, viewer_usd_cents)
  values (v_uid, v_viewer_cents)
  on conflict (user_id) do update
  set viewer_usd_cents = public.wallet_accounts.viewer_usd_cents + v_viewer_cents
  returning viewer_usd_cents into v_new_viewer_balance;

  insert into public.ledger_entries (
    account_user_id,
    bucket,
    delta_amount,
    reference_type,
    reference_id,
    idempotency_key,
    description
  )
  values (
    v_uid,
    'viewer_usd',
    v_viewer_cents,
    'ad_view_reward',
    p_campaign_id::text,
    'ad_viewer:' || p_campaign_id::text || ':' || v_uid::text || ':' || v_window_key,
    'مكافأة مشاهدة إعلان ' || v_camp.advertiser_name || ' (15%)'
  )
  on conflict (idempotency_key) do nothing;

  insert into public.wallet_accounts (user_id, creator_usd_cents)
  values (v_creator_id, v_creator_cents)
  on conflict (user_id) do update
  set creator_usd_cents = public.wallet_accounts.creator_usd_cents + v_creator_cents;

  insert into public.ledger_entries (
    account_user_id,
    bucket,
    delta_amount,
    reference_type,
    reference_id,
    idempotency_key,
    description
  )
  values (
    v_creator_id,
    'creator_usd',
    v_creator_cents,
    'ad_creator_share',
    p_campaign_id::text,
    'ad_creator:' || p_campaign_id::text || ':' || v_uid::text || ':' || v_window_key,
    'عائد محتوى من حملة ' || v_camp.title || ' (' || v_camp.creator_share_pct || '%)'
  )
  on conflict (idempotency_key) do nothing;

  update public.platform_treasury
  set
    platform_revenue_cents = platform_revenue_cents + v_platform_cents,
    total_verified_views = total_verified_views + 1
  where id = 'egygram_main';

  return jsonb_build_object(
    'verified', true,
    'reward_cents', v_viewer_cents,
    'creator_cents', v_creator_cents,
    'platform_cents', v_platform_cents,
    'attention_score', v_attention_score,
    'new_viewer_usd_cents', v_new_viewer_balance
  );
end;
$$;

revoke all on function public.record_verified_ad_view(uuid, int, jsonb, uuid) from public, anon;
grant execute on function public.record_verified_ad_view(uuid, int, jsonb, uuid) to authenticated;

-- 3. Convert Viewer USD to Stars (+20% Bonus)
create or replace function public.convert_viewer_usd_to_stars(
  p_usd_cents bigint default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_wallet public.wallet_accounts%rowtype;
  v_cents bigint;
  v_stars bigint;
  v_op_id text;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select * into v_wallet
  from public.wallet_accounts
  where user_id = v_uid
  for update;

  if v_wallet.user_id is null then
    raise exception 'WALLET_NOT_FOUND';
  end if;

  v_cents := coalesce(p_usd_cents, v_wallet.viewer_usd_cents);
  if v_cents < 100 or v_cents > v_wallet.viewer_usd_cents then
    raise exception 'INVALID_CONVERSION_AMOUNT';
  end if;

  v_stars := round(v_cents * 1.20)::bigint;
  v_op_id := gen_random_uuid()::text;

  update public.wallet_accounts
  set
    viewer_usd_cents = viewer_usd_cents - v_cents,
    stars_balance = stars_balance + v_stars
  where user_id = v_uid
  returning * into v_wallet;

  insert into public.ledger_entries (
    account_user_id,
    bucket,
    delta_amount,
    reference_type,
    reference_id,
    idempotency_key,
    description
  )
  values
    (
      v_uid,
      'viewer_usd',
      -v_cents,
      'convert_to_stars_debit',
      v_op_id,
      'conv_debit:' || v_op_id,
      'تحويل $' || to_char(v_cents / 100.0, 'FM999999990.00') || ' أرباح تصفح إلى نجوم (+20% بونص)'
    ),
    (
      v_uid,
      'stars',
      v_stars,
      'convert_to_stars_credit',
      v_op_id,
      'conv_credit:' || v_op_id,
      'استلام +' || v_stars::text || ' ★ من تحويل أرباح التصفح (+20% بونص)'
    );

  return jsonb_build_object(
    'converted_cents', v_cents,
    'stars_added', v_stars,
    'new_viewer_usd_cents', v_wallet.viewer_usd_cents,
    'new_stars_balance', v_wallet.stars_balance
  );
end;
$$;

revoke all on function public.convert_viewer_usd_to_stars(bigint) from public, anon;
grant execute on function public.convert_viewer_usd_to_stars(bigint) to authenticated;

-- 4. Atomic Numbered Collectible Gift RPC
create or replace function public.send_collectible_gift(
  p_gift_id text,
  p_recipient_user_id uuid default null,
  p_post_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_recipient uuid;
  v_gift public.gift_catalog%rowtype;
  v_sender_stars bigint;
  v_new_sender_stars bigint;
  v_serial int;
  v_edition_label text;
  v_owned_id uuid;
  v_op_id text;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  v_recipient := coalesce(p_recipient_user_id, v_uid);

  select * into v_gift
  from public.gift_catalog
  where id = p_gift_id
  for update;

  if v_gift.id is null then
    raise exception 'GIFT_NOT_FOUND';
  end if;

  if v_gift.remaining_stock is not null and v_gift.remaining_stock <= 0 then
    raise exception 'GIFT_SOLD_OUT';
  end if;

  select stars_balance into v_sender_stars
  from public.wallet_accounts
  where user_id = v_uid
  for update;

  if v_sender_stars is null or v_sender_stars < v_gift.stars_cost then
    raise exception 'INSUFFICIENT_STARS';
  end if;

  v_new_sender_stars := v_sender_stars - v_gift.stars_cost;
  update public.wallet_accounts
  set stars_balance = v_new_sender_stars
  where user_id = v_uid;

  if v_gift.remaining_stock is not null and v_gift.total_edition is not null then
    v_serial := (v_gift.total_edition - v_gift.remaining_stock) + 1;
    v_edition_label := '#' || lpad(v_serial::text, 3, '0') || ' / ' || v_gift.total_edition::text;
    update public.gift_catalog
    set remaining_stock = remaining_stock - 1
    where id = p_gift_id;
  else
    select count(*)::int + 1 into v_serial
    from public.owned_gifts
    where gift_id = p_gift_id;
    v_edition_label := '#' || lpad(v_serial::text, 3, '0');
  end if;

  insert into public.owned_gifts (
    gift_id,
    gift_name,
    owner_user_id,
    sender_user_id,
    post_id,
    serial_number,
    edition_label,
    stars_cost
  )
  values (
    v_gift.id,
    v_gift.name,
    v_recipient,
    v_uid,
    p_post_id,
    v_serial,
    v_edition_label,
    v_gift.stars_cost
  )
  returning id into v_owned_id;

  if v_recipient <> v_uid then
    insert into public.wallet_accounts (user_id, stars_balance)
    values (v_recipient, v_gift.stars_cost)
    on conflict (user_id) do update
    set stars_balance = public.wallet_accounts.stars_balance + v_gift.stars_cost;
  end if;

  if p_post_id is not null then
    update public.posts
    set gifts_stars_total = gifts_stars_total + v_gift.stars_cost::int
    where id = p_post_id;
  end if;

  v_op_id := v_owned_id::text;
  insert into public.ledger_entries (
    account_user_id,
    bucket,
    delta_amount,
    reference_type,
    reference_id,
    idempotency_key,
    description
  )
  values (
    v_uid,
    'stars',
    -v_gift.stars_cost,
    'gift_send',
    v_op_id,
    'gift_debit:' || v_op_id,
    'اقتناء / إرسال هدية "' || v_gift.name || '" (' || v_edition_label || ')'
  )
  on conflict (idempotency_key) do nothing;

  return jsonb_build_object(
    'owned_gift_id', v_owned_id,
    'gift_name', v_gift.name,
    'edition_label', v_edition_label,
    'stars_cost', v_gift.stars_cost,
    'new_stars_balance', v_new_sender_stars
  );
end;
$$;

revoke all on function public.send_collectible_gift(text, uuid, uuid) from public, anon;
grant execute on function public.send_collectible_gift(text, uuid, uuid) to authenticated;

-- 5. Create Ad Campaign + Linked Sponsored Post RPC
create or replace function public.create_ad_campaign(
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
  p_objective text,
  p_audience_location text,
  p_audience_interest text,
  p_placement text,
  p_budget_cents bigint,
  p_viewer_reward_cents bigint
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_camp_id uuid;
  v_post_id uuid;
  v_creator_pct int;
  v_platform_pct int;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if p_advertiser_type = 'profile' and p_advertiser_id <> v_uid then
    raise exception 'UNAUTHORIZED_ADVERTISER';
  end if;

  if p_advertiser_type = 'page' and not public.can_publish_as_page(p_advertiser_id, v_uid) then
    raise exception 'UNAUTHORIZED_PAGE_ADVERTISER';
  end if;

  v_creator_pct := case when p_placement = 'reels' then 55 else 50 end;
  v_platform_pct := case when p_placement = 'reels' then 30 else 35 end;

  insert into public.ad_campaigns (
    advertiser_user_id,
    advertiser_type,
    advertiser_id,
    advertiser_name,
    advertiser_handle,
    advertiser_avatar,
    title,
    ad_text,
    image_url,
    brand_domain,
    cta_label,
    objective,
    audience_location,
    audience_interest,
    placement,
    budget_cents,
    viewer_reward_cents,
    creator_share_pct,
    viewer_share_pct,
    platform_share_pct,
    status
  )
  values (
    v_uid,
    p_advertiser_type,
    p_advertiser_id,
    trim(p_advertiser_name),
    trim(p_advertiser_handle),
    p_advertiser_avatar,
    trim(p_title),
    trim(p_ad_text),
    nullif(trim(coalesce(p_image_url, '')), ''),
    coalesce(nullif(trim(p_brand_domain), ''), 'egygram.eg'),
    coalesce(nullif(trim(p_cta_label), ''), 'اكتشف العرض'),
    p_objective,
    coalesce(nullif(trim(p_audience_location), ''), 'مصر والخليج العربي'),
    coalesce(nullif(trim(p_audience_interest), ''), 'عام'),
    p_placement,
    greatest(1000, p_budget_cents),
    least(100, greatest(1, p_viewer_reward_cents)),
    v_creator_pct,
    15,
    v_platform_pct,
    'active'
  )
  returning id into v_camp_id;

  insert into public.posts (
    author_type,
    author_id,
    author_user_id,
    kind,
    body,
    media_urls,
    campaign_id
  )
  values (
    p_advertiser_type,
    p_advertiser_id,
    v_uid,
    'ad',
    trim(p_ad_text),
    case
      when nullif(trim(coalesce(p_image_url, '')), '') is not null
        then array[trim(p_image_url)]
      else '{}'::text[]
    end,
    v_camp_id
  )
  returning id into v_post_id;

  update public.ad_campaigns
  set post_id = v_post_id
  where id = v_camp_id;

  return jsonb_build_object(
    'campaign_id', v_camp_id,
    'post_id', v_post_id
  );
end;
$$;

revoke all on function public.create_ad_campaign(text, uuid, text, text, text, text, text, text, text, text, text, text, text, text, bigint, bigint) from public, anon;
grant execute on function public.create_ad_campaign(text, uuid, text, text, text, text, text, text, text, text, text, text, text, text, bigint, bigint) to authenticated;

-- 6. KYC Payout Request RPC
create or replace function public.submit_payout_request(
  p_source_bucket text,
  p_amount_cents bigint,
  p_payout_rail text,
  p_payout_destination text,
  p_kyc_full_name text,
  p_kyc_document_last4 text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_wallet public.wallet_accounts%rowtype;
  v_payout_id uuid;
  v_new_balance bigint;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  if p_amount_cents < 1000 then
    raise exception 'MIN_PAYOUT_10_USD';
  end if;

  select * into v_wallet
  from public.wallet_accounts
  where user_id = v_uid
  for update;

  if v_wallet.user_id is null then
    raise exception 'WALLET_NOT_FOUND';
  end if;

  if p_source_bucket = 'viewer_usd' then
    if v_wallet.viewer_usd_cents < p_amount_cents then
      raise exception 'INSUFFICIENT_BALANCE';
    end if;
    update public.wallet_accounts
    set viewer_usd_cents = viewer_usd_cents - p_amount_cents
    where user_id = v_uid
    returning viewer_usd_cents into v_new_balance;
  elsif p_source_bucket = 'creator_usd' then
    if v_wallet.creator_usd_cents < p_amount_cents then
      raise exception 'INSUFFICIENT_BALANCE';
    end if;
    update public.wallet_accounts
    set creator_usd_cents = creator_usd_cents - p_amount_cents
    where user_id = v_uid
    returning creator_usd_cents into v_new_balance;
  else
    raise exception 'INVALID_BUCKET';
  end if;

  insert into public.payout_requests (
    user_id,
    source_bucket,
    amount_cents,
    payout_rail,
    payout_destination,
    kyc_full_name,
    kyc_document_last4
  )
  values (
    v_uid,
    p_source_bucket,
    p_amount_cents,
    p_payout_rail,
    trim(p_payout_destination),
    trim(p_kyc_full_name),
    trim(p_kyc_document_last4)
  )
  returning id into v_payout_id;

  insert into public.ledger_entries (
    account_user_id,
    bucket,
    delta_amount,
    reference_type,
    reference_id,
    idempotency_key,
    description
  )
  values (
    v_uid,
    p_source_bucket,
    -p_amount_cents,
    'payout_request',
    v_payout_id::text,
    'payout_debit:' || v_payout_id::text,
    'طلب سحب $' || to_char(p_amount_cents / 100.0, 'FM999999990.00') || ' عبر ' || p_payout_rail
  )
  on conflict (idempotency_key) do nothing;

  return jsonb_build_object(
    'payout_id', v_payout_id,
    'new_balance_cents', v_new_balance
  );
end;
$$;

revoke all on function public.submit_payout_request(text, bigint, text, text, text, text) from public, anon;
grant execute on function public.submit_payout_request(text, bigint, text, text, text, text) to authenticated;

-- 7. Service-Role Payment Order Fulfillment RPC (Called ONLY by payment-webhook Edge Function)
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
begin
  select * into v_order
  from public.payment_orders
  where id = p_order_id
  for update;

  if v_order.id is null then
    raise exception 'ORDER_NOT_FOUND';
  end if;

  if v_order.status = 'paid' then
    return jsonb_build_object('already_paid', true, 'order_id', v_order.id);
  end if;

  update public.payment_orders
  set
    status = 'paid',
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
      account_user_id,
      bucket,
      delta_amount,
      reference_type,
      reference_id,
      idempotency_key,
      description
    )
    values (
      v_order.user_id,
      'stars',
      v_order.stars_amount,
      'payment_stars_topup',
      v_order.id::text,
      'order_credit:' || v_order.id::text,
      'شحن +' || v_order.stars_amount::text || ' ★ عبر ' || upper(v_order.provider)
    )
    on conflict (idempotency_key) do nothing;
  elsif v_order.purpose = 'ad_credit' then
    insert into public.wallet_accounts (user_id, advertiser_credit_cents)
    values (v_order.user_id, v_order.amount_cents)
    on conflict (user_id) do update
    set advertiser_credit_cents = public.wallet_accounts.advertiser_credit_cents + v_order.amount_cents;

    insert into public.ledger_entries (
      account_user_id,
      bucket,
      delta_amount,
      reference_type,
      reference_id,
      idempotency_key,
      description
    )
    values (
      v_order.user_id,
      'advertiser_credit',
      v_order.amount_cents,
      'payment_ad_credit',
      v_order.id::text,
      'order_credit:' || v_order.id::text,
      'شحن رصيد إعلانات عبر ' || upper(v_order.provider)
    )
    on conflict (idempotency_key) do nothing;
  end if;

  return jsonb_build_object(
    'already_paid', false,
    'order_id', v_order.id,
    'new_stars_balance', v_new_stars
  );
end;
$$;

revoke all on function public.credit_paid_order(uuid, text) from public, anon, authenticated;
grant execute on function public.credit_paid_order(uuid, text) to service_role;

-- 8. Row-Level Security (RLS)
alter table public.platform_treasury enable row level security;
alter table public.ad_campaigns enable row level security;
alter table public.ad_verified_views enable row level security;
alter table public.gift_catalog enable row level security;
alter table public.owned_gifts enable row level security;
alter table public.payment_orders enable row level security;
alter table public.payout_requests enable row level security;

create policy "Treasury metrics readable by authenticated users"
  on public.platform_treasury for select
  to authenticated
  using (true);

create policy "Active or own ad campaigns are viewable"
  on public.ad_campaigns for select
  to anon, authenticated
  using (
    status = 'active'
    or advertiser_user_id = (select auth.uid())
  );

create policy "Advertisers can pause or resume own campaigns"
  on public.ad_campaigns for update
  to authenticated
  using (advertiser_user_id = (select auth.uid()))
  with check (advertiser_user_id = (select auth.uid()));

create policy "Users can view own verified ad views"
  on public.ad_verified_views for select
  to authenticated
  using (viewer_id = (select auth.uid()));

create policy "Gift catalog is viewable by everyone"
  on public.gift_catalog for select
  to anon, authenticated
  using (true);

create policy "Owned gifts are viewable by everyone"
  on public.owned_gifts for select
  to anon, authenticated
  using (true);

create policy "Users can view own payment orders"
  on public.payment_orders for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can view own payout requests"
  on public.payout_requests for select
  to authenticated
  using (user_id = (select auth.uid()));
