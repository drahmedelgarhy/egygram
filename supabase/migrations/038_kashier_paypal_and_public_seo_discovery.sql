-- ============================================================================
-- 038_kashier_paypal_and_public_seo_discovery.sql
-- 1. Expands ad_payment_intents providers to support merchant Kashier (card + wallet)
--    and PayPal Orders v2 inline checkout alongside isolated Sandbox QA.
-- 2. Updates settle_ad_payment_intent_service to classify Kashier & PayPal methods
--    accurately and mirror refunds in public.ledger_entries.
-- 3. Adds read-only, privacy-enforcing public SEO/GEO/AEO/VSEO discovery RPCs with
--    programmatic Quality Gates for /@handle, /page/:handle, /c/:handle, /p/:id,
--    /clip/:id, /tag/:slug, segmented XML sitemaps, and /llms-full.txt.
-- ============================================================================

-- 1. Expand ad_payment_intents_provider_check constraint non-destructively
alter table public.ad_payment_intents
  drop constraint if exists ad_payment_intents_provider_check;

alter table public.ad_payment_intents
  add constraint ad_payment_intents_provider_check
  check (provider in (
    'kashier',
    'kashier_card',
    'kashier_wallet',
    'paypal',
    'paymob_card',
    'paymob_fawry',
    'sandbox'
  ));

-- 2. Upgrade settle_ad_payment_intent_service for Kashier + PayPal + Sandbox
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
  v_gateway text;
  v_method_type text;
  v_method_label text;
  v_clean_brand text := lower(trim(coalesce(p_card_brand, '')));
  v_clean_last4 text := trim(coalesce(p_card_last4, ''));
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

  if upper(v_intent.currency) = upper(v_acc.currency) then
    v_credit_native_cents := v_intent.amount_cents;
  elsif upper(v_acc.currency) = 'EGP' then
    v_credit_native_cents := round(v_intent.usd_equivalent_cents * public.get_ad_currency_fx_rate('EGP'))::bigint;
  else
    v_credit_native_cents := v_intent.usd_equivalent_cents;
  end if;

  v_gateway := case
    when v_intent.provider = 'paypal' then 'paypal'
    when v_intent.provider like 'paymob%' then 'paymob'
    else 'kashier'
  end;

  v_method_type := case
    when v_intent.provider = 'paypal' or v_clean_brand = 'paypal' then 'paypal'
    when v_intent.provider = 'kashier_wallet' or v_clean_brand in ('wallet', 'vodafone_cash') then 'vodafone_cash'
    when v_clean_brand = 'instapay' then 'instapay'
    when v_clean_brand = 'meeza' then 'meeza'
    when v_clean_brand like '%master%' then 'mastercard'
    else 'visa'
  end;

  v_method_label := case
    when v_intent.provider = 'paypal' then 'PayPal Business'
    when v_intent.provider in ('kashier', 'kashier_card') then 'Kashier ' || upper(coalesce(nullif(v_clean_brand, ''), 'CARD'))
    when v_intent.provider = 'kashier_wallet' then 'Kashier Smart Wallet'
    when v_intent.provider = 'sandbox' then 'SANDBOX ' || upper(coalesce(nullif(v_clean_brand, ''), 'VISA'))
    else upper(v_intent.provider)
  end;

  if p_outcome = 'failed' then
    update public.ad_payment_intents
    set status = 'failed',
        failure_reason = coalesce(nullif(trim(p_failure_reason), ''), 'تم رفض العملية من البنك أو مزود الدفع'),
        webhook_verified_at = now(),
        updated_at = now()
    where id = v_intent.id;
    return jsonb_build_object('ok', true, 'status', 'failed');
  end if;

  if p_outcome = 'succeeded' then
    update public.ad_payment_intents
    set status = 'succeeded',
        provider_intent_id = coalesce(nullif(trim(p_provider_tx_id), ''), provider_intent_id),
        webhook_verified_at = now(),
        failure_reason = '',
        updated_at = now()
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
      'شحن رصيد إعلاني مؤكد (' || v_method_label || ')', v_intent.owner_user_id
    )
    on conflict (idempotency_key) do nothing;

    insert into public.ledger_entries (
      account_user_id, bucket, delta_amount, delta_micro_usd, reference_type, reference_id, idempotency_key, description
    )
    values (
      v_acc.owner_user_id, 'advertiser_credit', v_credit_native_cents, v_intent.usd_equivalent_cents * 10000,
      'ad_payment_intent', v_intent.id::text, v_op_key,
      'شحن رصيد الحساب الإعلاني ' || v_acc.account_code || ' (' || v_method_label || ')'
    )
    on conflict (idempotency_key) do nothing;

    if v_intent.save_card and (length(v_clean_last4) = 4 or v_method_type = 'paypal') then
      insert into public.ad_payment_methods (
        owner_user_id, ad_account_id, method_type, label, last4,
        holder_name, gateway_provider, provider_token_ref, is_default, status
      )
      values (
        v_acc.owner_user_id, v_acc.id,
        v_method_type,
        case
          when v_method_type = 'paypal' then 'PayPal Verified Account'
          else upper(v_method_type) || ' •••• ' || v_clean_last4
        end,
        case when length(v_clean_last4) = 4 then v_clean_last4 else '' end,
        v_acc.business_name,
        v_gateway,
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
      v_method_label || case when length(v_clean_last4) = 4 then ' •••• ' || v_clean_last4 else '' end,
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
      'استرداد مبلغ شحن إعلاني (' || v_method_label || ')', v_intent.owner_user_id
    )
    on conflict (idempotency_key) do nothing;

    insert into public.ledger_entries (
      account_user_id, bucket, delta_amount, delta_micro_usd, reference_type, reference_id, idempotency_key, description
    )
    values (
      v_acc.owner_user_id, 'advertiser_credit', -v_credit_native_cents, -(v_intent.usd_equivalent_cents * 10000),
      'ad_payment_refund', v_intent.id::text, v_op_key,
      'استرداد شحن رصيد الحساب الإعلاني ' || v_acc.account_code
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

-- 3. Public Read-Only SEO, GEO, AEO & Permalink Entity Resolver with Quality Gate
create or replace function public.get_public_seo_entity(
  p_kind text,
  p_identifier text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_kind text := lower(trim(coalesce(p_kind, '')));
  v_ident text := trim(coalesce(p_identifier, ''));
  v_clean_handle text := lower(regexp_replace(v_ident, '^[@#]+', ''));
  v_is_uuid boolean := v_ident ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
  v_prof public.profiles%rowtype;
  v_page public.pages%rowtype;
  v_chan public.threads%rowtype;
  v_post public.posts%rowtype;
  v_clip public.reels%rowtype;
  v_posts_json jsonb := '[]'::jsonb;
  v_clips_json jsonb := '[]'::jsonb;
  v_msgs_json jsonb := '[]'::jsonb;
  v_author_name text := 'مبدع إيجي غرام';
  v_author_handle text := 'egygram';
  v_author_avatar text := '';
  v_author_verified boolean := false;
  v_indexable boolean := false;
  v_post_count int := 0;
  v_clip_count int := 0;
  v_msg_count int := 0;
begin
  if v_ident = '' then
    return jsonb_build_object('found', false, 'reason', 'EMPTY_IDENTIFIER');
  end if;

  -- A) Public Creator Profile (/@handle)
  if v_kind = 'profile' then
    select * into v_prof
    from public.profiles
    where lower(handle) = v_clean_handle
      and coalesce(is_deleted, false) = false
      and coalesce(is_suspended, false) = false
    limit 1;

    if not found then
      return jsonb_build_object('found', false, 'kind', 'profile');
    end if;

    if coalesce(v_prof.private_account, false) = true then
      return jsonb_build_object(
        'found', true,
        'kind', 'profile',
        'is_private', true,
        'indexable', false,
        'canonical_path', '/@' || v_prof.handle,
        'entity', jsonb_build_object(
          'id', v_prof.id,
          'full_name', v_prof.full_name,
          'handle', v_prof.handle,
          'avatar_url', coalesce(v_prof.avatar_url, ''),
          'verified', coalesce(v_prof.verified, false),
          'followers_count', coalesce(v_prof.followers_count, 0),
          'following_count', coalesce(v_prof.following_count, 0),
          'posts_count', coalesce(v_prof.posts_count, 0)
        ),
        'posts', '[]'::jsonb,
        'clips', '[]'::jsonb
      );
    end if;

    select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_posts_json
    from (
      select
        po.id,
        po.body,
        po.media_urls,
        po.likes_count,
        po.comments_count,
        po.reposts_count,
        po.created_at
      from public.posts po
      where po.author_type = 'profile'
        and po.author_id = v_prof.id
        and coalesce(po.is_removed, false) = false
        and po.kind <> 'ad'
      order by po.created_at desc
      limit 8
    ) t;

    select coalesce(jsonb_agg(row_to_json(c)), '[]'::jsonb) into v_clips_json
    from (
      select
        r.id,
        r.title,
        r.caption,
        r.video_url,
        r.poster_url,
        r.duration_sec,
        r.views_count,
        r.likes_count,
        r.comments_count,
        r.created_at
      from public.reels r
      where r.author_type = 'profile'
        and r.author_id = v_prof.id
      order by r.created_at desc
      limit 6
    ) c;

    v_indexable := (
      length(trim(coalesce(v_prof.bio, ''))) >= 15
      or length(trim(coalesce(v_prof.avatar_url, ''))) > 5
      or coalesce(v_prof.posts_count, 0) >= 1
      or jsonb_array_length(v_posts_json) >= 1
      or jsonb_array_length(v_clips_json) >= 1
    );

    return jsonb_build_object(
      'found', true,
      'kind', 'profile',
      'is_private', false,
      'indexable', v_indexable,
      'canonical_path', '/@' || v_prof.handle,
      'entity', jsonb_build_object(
        'id', v_prof.id,
        'full_name', v_prof.full_name,
        'handle', v_prof.handle,
        'headline', coalesce(v_prof.headline, ''),
        'bio', coalesce(v_prof.bio, ''),
        'category', coalesce(v_prof.category, ''),
        'location', coalesce(v_prof.location, ''),
        'avatar_url', coalesce(v_prof.avatar_url, ''),
        'cover_url', coalesce(v_prof.cover_url, ''),
        'verified', coalesce(v_prof.verified, false),
        'followers_count', coalesce(v_prof.followers_count, 0),
        'following_count', coalesce(v_prof.following_count, 0),
        'posts_count', coalesce(v_prof.posts_count, 0),
        'created_at', v_prof.created_at,
        'updated_at', v_prof.updated_at
      ),
      'posts', v_posts_json,
      'clips', v_clips_json
    );
  end if;

  -- B) Public Business / Creator Page (/page/:handle)
  if v_kind = 'page' then
    select * into v_page
    from public.pages
    where lower(handle) = v_clean_handle
       or (v_is_uuid and id = v_ident::uuid)
    limit 1;

    if not found then
      return jsonb_build_object('found', false, 'kind', 'page');
    end if;

    select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_posts_json
    from (
      select
        po.id,
        po.body,
        po.media_urls,
        po.likes_count,
        po.comments_count,
        po.reposts_count,
        po.created_at
      from public.posts po
      where po.author_type = 'page'
        and po.author_id = v_page.id
        and coalesce(po.is_removed, false) = false
        and po.kind <> 'ad'
      order by po.created_at desc
      limit 8
    ) t;

    select coalesce(jsonb_agg(row_to_json(c)), '[]'::jsonb) into v_clips_json
    from (
      select
        r.id,
        r.title,
        r.caption,
        r.video_url,
        r.poster_url,
        r.duration_sec,
        r.views_count,
        r.likes_count,
        r.comments_count,
        r.created_at
      from public.reels r
      where r.author_type = 'page'
        and r.author_id = v_page.id
      order by r.created_at desc
      limit 6
    ) c;

    v_indexable := (
      length(trim(coalesce(v_page.bio, ''))) >= 15
      or coalesce(v_page.posts_count, 0) >= 1
      or jsonb_array_length(v_posts_json) >= 1
      or jsonb_array_length(v_clips_json) >= 1
    );

    return jsonb_build_object(
      'found', true,
      'kind', 'page',
      'is_private', false,
      'indexable', v_indexable,
      'canonical_path', '/page/' || v_page.handle,
      'entity', jsonb_build_object(
        'id', v_page.id,
        'name', v_page.name,
        'handle', v_page.handle,
        'category', coalesce(v_page.category, 'صفحة عامة'),
        'headline', coalesce(v_page.headline, ''),
        'bio', coalesce(v_page.bio, ''),
        'location', coalesce(v_page.location, ''),
        'avatar_url', coalesce(v_page.avatar_url, ''),
        'cover_url', coalesce(v_page.cover_url, ''),
        'verified', coalesce(v_page.verified, false),
        'followers_count', coalesce(v_page.followers_count, 0),
        'posts_count', coalesce(v_page.posts_count, 0),
        'created_at', v_page.created_at,
        'updated_at', v_page.updated_at
      ),
      'posts', v_posts_json,
      'clips', v_clips_json
    );
  end if;

  -- C) Public Broadcast Channel (/c/:handle) — strictly kind = 'channel' AND is_public = true
  if v_kind = 'channel' then
    select * into v_chan
    from public.threads
    where kind = 'channel'
      and coalesce(is_public, false) = true
      and (
        lower(coalesce(handle, '')) = v_clean_handle
        or (v_is_uuid and id = v_ident::uuid)
      )
    limit 1;

    if not found then
      return jsonb_build_object('found', false, 'kind', 'channel');
    end if;

    select count(*)::int into v_msg_count
    from public.messages m
    where m.thread_id = v_chan.id;

    select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_msgs_json
    from (
      select
        m.id,
        case
          when coalesce(m.locked_stars_cost, 0) > 0 then coalesce(nullif(trim(m.locked_preview_text), ''), 'منشور مقفل بالنجوم على قناة إيجي غرام')
          else m.body
        end as body,
        case
          when coalesce(m.locked_stars_cost, 0) > 0 then ''
          else coalesce(m.media_url, '')
        end as media_url,
        coalesce(m.locked_stars_cost, 0) as locked_stars_cost,
        coalesce(m.views_count, 0) as views_count,
        m.created_at
      from public.messages m
      where m.thread_id = v_chan.id
      order by m.created_at desc
      limit 15
    ) t;

    v_indexable := (
      v_msg_count >= 1
      or length(trim(coalesce(v_chan.description, ''))) >= 20
    );

    return jsonb_build_object(
      'found', true,
      'kind', 'channel',
      'is_private', false,
      'indexable', v_indexable,
      'canonical_path', '/c/' || coalesce(nullif(v_chan.handle, ''), v_chan.id::text),
      'entity', jsonb_build_object(
        'id', v_chan.id,
        'title', v_chan.title,
        'handle', coalesce(nullif(v_chan.handle, ''), v_chan.id::text),
        'description', coalesce(v_chan.description, ''),
        'category', coalesce(v_chan.category, 'قناة عامة'),
        'avatar_url', coalesce(v_chan.avatar_url, ''),
        'verified', coalesce(v_chan.verified, false),
        'member_count', coalesce(v_chan.member_count, 0),
        'messages_count', v_msg_count,
        'created_at', v_chan.created_at,
        'updated_at', v_chan.updated_at
      ),
      'messages', v_msgs_json
    );
  end if;

  -- D) Public Post Permalink (/p/:id)
  if v_kind = 'post' then
    if not v_is_uuid then
      return jsonb_build_object('found', false, 'kind', 'post');
    end if;

    select * into v_post
    from public.posts
    where id = v_ident::uuid
      and coalesce(is_removed, false) = false
      and kind <> 'ad'
    limit 1;

    if not found then
      return jsonb_build_object('found', false, 'kind', 'post');
    end if;

    if v_post.author_type = 'page' then
      select name, handle, coalesce(avatar_url, ''), coalesce(verified, false)
      into v_author_name, v_author_handle, v_author_avatar, v_author_verified
      from public.pages
      where id = v_post.author_id;
      if not found then
        return jsonb_build_object('found', false, 'kind', 'post');
      end if;
    else
      select * into v_prof
      from public.profiles
      where id = v_post.author_id
        and coalesce(is_deleted, false) = false
        and coalesce(is_suspended, false) = false
        and coalesce(private_account, false) = false;
      if not found then
        return jsonb_build_object('found', false, 'kind', 'post');
      end if;
      v_author_name := v_prof.full_name;
      v_author_handle := v_prof.handle;
      v_author_avatar := coalesce(v_prof.avatar_url, '');
      v_author_verified := coalesce(v_prof.verified, false);
    end if;

    v_indexable := (
      length(trim(coalesce(v_post.body, ''))) >= 80
      or cardinality(coalesce(v_post.media_urls, '{}'::text[])) > 0
    );

    return jsonb_build_object(
      'found', true,
      'kind', 'post',
      'is_private', false,
      'indexable', v_indexable,
      'canonical_path', '/p/' || v_post.id::text,
      'entity', jsonb_build_object(
        'id', v_post.id,
        'kind', v_post.kind,
        'body', coalesce(v_post.body, ''),
        'media_urls', coalesce(to_jsonb(v_post.media_urls), '[]'::jsonb),
        'location', coalesce(v_post.location, ''),
        'likes_count', coalesce(v_post.likes_count, 0),
        'comments_count', coalesce(v_post.comments_count, 0),
        'reposts_count', coalesce(v_post.reposts_count, 0),
        'gifts_stars_total', coalesce(v_post.gifts_stars_total, 0),
        'author_type', v_post.author_type,
        'author_name', v_author_name,
        'author_handle', v_author_handle,
        'author_avatar', v_author_avatar,
        'author_verified', v_author_verified,
        'created_at', v_post.created_at,
        'updated_at', v_post.updated_at
      )
    );
  end if;

  -- E) Public Clip Video Permalink (/clip/:id — backed by public.reels)
  if v_kind in ('clip', 'reel') then
    if not v_is_uuid then
      return jsonb_build_object('found', false, 'kind', 'clip');
    end if;

    select * into v_clip
    from public.reels
    where id = v_ident::uuid
    limit 1;

    if not found then
      return jsonb_build_object('found', false, 'kind', 'clip');
    end if;

    if v_clip.author_type = 'page' then
      select name, handle, coalesce(avatar_url, ''), coalesce(verified, false)
      into v_author_name, v_author_handle, v_author_avatar, v_author_verified
      from public.pages
      where id = v_clip.author_id;
      if not found then
        return jsonb_build_object('found', false, 'kind', 'clip');
      end if;
    else
      select * into v_prof
      from public.profiles
      where id = v_clip.author_id
        and coalesce(is_deleted, false) = false
        and coalesce(is_suspended, false) = false
        and coalesce(private_account, false) = false;
      if not found then
        return jsonb_build_object('found', false, 'kind', 'clip');
      end if;
      v_author_name := v_prof.full_name;
      v_author_handle := v_prof.handle;
      v_author_avatar := coalesce(v_prof.avatar_url, '');
      v_author_verified := coalesce(v_prof.verified, false);
    end if;

    v_indexable := (
      length(trim(coalesce(v_clip.video_url, ''))) > 5
      and (
        length(trim(coalesce(v_clip.title, ''))) >= 3
        or length(trim(coalesce(v_clip.caption, ''))) >= 10
      )
    );

    return jsonb_build_object(
      'found', true,
      'kind', 'clip',
      'is_private', false,
      'indexable', v_indexable,
      'canonical_path', '/clip/' || v_clip.id::text,
      'entity', jsonb_build_object(
        'id', v_clip.id,
        'title', coalesce(v_clip.title, ''),
        'caption', coalesce(v_clip.caption, ''),
        'video_url', coalesce(v_clip.video_url, ''),
        'poster_url', coalesce(v_clip.poster_url, ''),
        'duration_sec', coalesce(v_clip.duration_sec, 15),
        'views_count', coalesce(v_clip.views_count, 0),
        'likes_count', coalesce(v_clip.likes_count, 0),
        'comments_count', coalesce(v_clip.comments_count, 0),
        'shares_count', coalesce(v_clip.shares_count, 0),
        'stars_earned', coalesce(v_clip.stars_earned, 0),
        'author_type', v_clip.author_type,
        'author_name', v_author_name,
        'author_handle', v_author_handle,
        'author_avatar', v_author_avatar,
        'author_verified', v_author_verified,
        'created_at', v_clip.created_at
      )
    );
  end if;

  -- F) Public Hashtag Topic Hub (/tag/:slug)
  if v_kind in ('hashtag', 'tag') then
    if length(v_clean_handle) < 2 then
      return jsonb_build_object('found', false, 'kind', 'hashtag');
    end if;

    select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb), count(*)::int
    into v_posts_json, v_post_count
    from (
      select
        po.id,
        po.body,
        po.media_urls,
        po.likes_count,
        po.comments_count,
        po.created_at,
        coalesce(pr.full_name, pg.name, 'إيجي غرام') as author_name,
        coalesce(pr.handle, pg.handle, 'egygram') as author_handle
      from public.posts po
      left join public.profiles pr on po.author_type = 'profile' and pr.id = po.author_id
      left join public.pages pg on po.author_type = 'page' and pg.id = po.author_id
      where coalesce(po.is_removed, false) = false
        and po.kind <> 'ad'
        and (
          (po.author_type = 'page' and pg.id is not null)
          or (
            po.author_type = 'profile'
            and pr.id is not null
            and coalesce(pr.private_account, false) = false
            and coalesce(pr.is_deleted, false) = false
            and coalesce(pr.is_suspended, false) = false
          )
        )
        and lower(coalesce(po.body, '')) like ('%#' || v_clean_handle || '%')
      order by po.likes_count desc, po.created_at desc
      limit 12
    ) t;

    select coalesce(jsonb_agg(row_to_json(c)), '[]'::jsonb), count(*)::int
    into v_clips_json, v_clip_count
    from (
      select
        r.id,
        r.title,
        r.caption,
        r.poster_url,
        r.video_url,
        r.duration_sec,
        r.views_count,
        r.likes_count,
        r.created_at
      from public.reels r
      left join public.profiles pr on r.author_type = 'profile' and pr.id = r.author_id
      left join public.pages pg on r.author_type = 'page' and pg.id = r.author_id
      where (
          (r.author_type = 'page' and pg.id is not null)
          or (
            r.author_type = 'profile'
            and pr.id is not null
            and coalesce(pr.private_account, false) = false
            and coalesce(pr.is_deleted, false) = false
            and coalesce(pr.is_suspended, false) = false
          )
        )
        and (
          lower(coalesce(r.caption, '')) like ('%#' || v_clean_handle || '%')
          or lower(coalesce(r.title, '')) like ('%#' || v_clean_handle || '%')
        )
      order by r.views_count desc, r.created_at desc
      limit 8
    ) c;

    v_indexable := ((v_post_count + v_clip_count) >= 3);

    return jsonb_build_object(
      'found', true,
      'kind', 'hashtag',
      'is_private', false,
      'indexable', v_indexable,
      'canonical_path', '/tag/' || v_clean_handle,
      'entity', jsonb_build_object(
        'tag', v_clean_handle,
        'posts_count', v_post_count,
        'clips_count', v_clip_count
      ),
      'posts', v_posts_json,
      'clips', v_clips_json
    );
  end if;

  return jsonb_build_object('found', false, 'reason', 'UNSUPPORTED_KIND');
end;
$$;

grant execute on function public.get_public_seo_entity(text, text) to anon, authenticated, service_role;

-- 4. Segmented Sitemap & LLMO Discovery Batch RPC (Only Quality-Gated Public Entities)
create or replace function public.get_public_seo_sitemap_batch(
  p_section text default 'profiles',
  p_limit int default 500
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sec text := lower(trim(coalesce(p_section, 'profiles')));
  v_lim int := greatest(1, least(coalesce(p_limit, 500), 2000));
  v_items jsonb := '[]'::jsonb;
begin
  if v_sec = 'profiles' then
    select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_items
    from (
      select
        '/@' || p.handle as loc_path,
        to_char(coalesce(p.updated_at, p.created_at) at time zone 'utc', 'YYYY-MM-DD') as lastmod,
        p.full_name || ' (@' || p.handle || ')' as title,
        left(coalesce(nullif(trim(p.bio), ''), coalesce(p.headline, 'حساب عام على منصة إيجي غرام')), 160) as summary
      from public.profiles p
      where coalesce(p.private_account, false) = false
        and coalesce(p.is_deleted, false) = false
        and coalesce(p.is_suspended, false) = false
        and length(trim(coalesce(p.handle, ''))) >= 2
        and (
          length(trim(coalesce(p.bio, ''))) >= 15
          or length(trim(coalesce(p.avatar_url, ''))) > 5
          or coalesce(p.posts_count, 0) >= 1
        )
      order by coalesce(p.verified, false) desc, coalesce(p.followers_count, 0) desc, p.created_at desc
      limit v_lim
    ) t;
    return v_items;
  end if;

  if v_sec = 'pages' then
    select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_items
    from (
      select
        '/page/' || pg.handle as loc_path,
        to_char(coalesce(pg.updated_at, pg.created_at) at time zone 'utc', 'YYYY-MM-DD') as lastmod,
        pg.name || ' (@' || pg.handle || ')' as title,
        left(coalesce(nullif(trim(pg.bio), ''), coalesce(pg.category, 'صفحة أعمال ومبدعين على إيجي غرام')), 160) as summary
      from public.pages pg
      where length(trim(coalesce(pg.handle, ''))) >= 2
        and (
          length(trim(coalesce(pg.bio, ''))) >= 15
          or coalesce(pg.posts_count, 0) >= 1
          or coalesce(pg.followers_count, 0) >= 1
        )
      order by coalesce(pg.verified, false) desc, coalesce(pg.followers_count, 0) desc, pg.created_at desc
      limit v_lim
    ) t;
    return v_items;
  end if;

  if v_sec = 'channels' then
    select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_items
    from (
      select
        '/c/' || coalesce(nullif(th.handle, ''), th.id::text) as loc_path,
        to_char(coalesce(th.updated_at, th.created_at) at time zone 'utc', 'YYYY-MM-DD') as lastmod,
        th.title as title,
        left(coalesce(nullif(trim(th.description), ''), 'قناة بث عامة على منصة إيجي غرام'), 160) as summary
      from public.threads th
      where th.kind = 'channel'
        and coalesce(th.is_public, false) = true
        and (
          length(trim(coalesce(th.description, ''))) >= 20
          or exists (select 1 from public.messages m where m.thread_id = th.id)
        )
      order by coalesce(th.verified, false) desc, coalesce(th.member_count, 0) desc, th.created_at desc
      limit v_lim
    ) t;
    return v_items;
  end if;

  if v_sec = 'posts' then
    select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_items
    from (
      select
        '/p/' || po.id::text as loc_path,
        to_char(coalesce(po.updated_at, po.created_at) at time zone 'utc', 'YYYY-MM-DD') as lastmod,
        coalesce(pr.full_name, pg.name, 'إيجي غرام') as title,
        left(regexp_replace(coalesce(po.body, ''), '\s+', ' ', 'g'), 160) as summary
      from public.posts po
      left join public.profiles pr on po.author_type = 'profile' and pr.id = po.author_id
      left join public.pages pg on po.author_type = 'page' and pg.id = po.author_id
      where coalesce(po.is_removed, false) = false
        and po.kind <> 'ad'
        and (
          (po.author_type = 'page' and pg.id is not null)
          or (
            po.author_type = 'profile'
            and pr.id is not null
            and coalesce(pr.private_account, false) = false
            and coalesce(pr.is_deleted, false) = false
            and coalesce(pr.is_suspended, false) = false
          )
        )
        and (
          length(trim(coalesce(po.body, ''))) >= 80
          or cardinality(coalesce(po.media_urls, '{}'::text[])) > 0
        )
      order by po.likes_count desc, po.created_at desc
      limit v_lim
    ) t;
    return v_items;
  end if;

  if v_sec in ('clips', 'reels') then
    select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_items
    from (
      select
        '/clip/' || r.id::text as loc_path,
        to_char(r.created_at at time zone 'utc', 'YYYY-MM-DD') as lastmod,
        coalesce(nullif(trim(r.title), ''), left(coalesce(r.caption, 'مقطع كليبس على إيجي غرام'), 80)) as title,
        left(coalesce(nullif(trim(r.caption), ''), coalesce(r.title, 'فيديو كليبس قصير على إيجي غرام')), 160) as summary,
        coalesce(r.poster_url, '') as thumbnail_url,
        coalesce(r.video_url, '') as content_url,
        coalesce(r.duration_sec, 15) as duration_sec
      from public.reels r
      left join public.profiles pr on r.author_type = 'profile' and pr.id = r.author_id
      left join public.pages pg on r.author_type = 'page' and pg.id = r.author_id
      where length(trim(coalesce(r.video_url, ''))) > 5
        and (
          length(trim(coalesce(r.title, ''))) >= 3
          or length(trim(coalesce(r.caption, ''))) >= 10
        )
        and (
          (r.author_type = 'page' and pg.id is not null)
          or (
            r.author_type = 'profile'
            and pr.id is not null
            and coalesce(pr.private_account, false) = false
            and coalesce(pr.is_deleted, false) = false
            and coalesce(pr.is_suspended, false) = false
          )
        )
      order by r.views_count desc, r.created_at desc
      limit v_lim
    ) t;
    return v_items;
  end if;

  return '[]'::jsonb;
end;
$$;

grant execute on function public.get_public_seo_sitemap_batch(text, int) to anon, authenticated, service_role;
