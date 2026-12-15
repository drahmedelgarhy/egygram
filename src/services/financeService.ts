import { MEDIA } from '../data/media';
import { supabase } from '../lib/supabase';
import type {
  AdCampaign,
  GiftItem,
  PaymentOrderItem,
  PaymentProvider,
  PayoutRail,
  PayoutRequestItem,
} from '../types/social';

export interface AttentionProof {
  viewDurationMs: number;
  viewportVisible: boolean;
  humanInteraction: boolean;
  webdriver: boolean;
}

export interface CloudFinanceData {
  giftCatalog: GiftItem[];
  ownedGifts: { name: string; edition: string; stars: number }[];
  campaigns: AdCampaign[];
  payoutRequests: PayoutRequestItem[];
  paymentOrders: PaymentOrderItem[];
}

function formatTimeAgo(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const diffMin = Math.max(0, Math.floor(diffMs / 60_000));
  if (diffMin < 1) return 'الآن';
  if (diffMin < 60) return `منذ ${diffMin} دقيقة`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;
  return `منذ ${Math.floor(diffHours / 24)} يوم`;
}

export async function fetchCloudFinanceData(
  userId?: string | null
): Promise<CloudFinanceData | null> {
  if (!supabase) return null;

  const [{ data: giftRows }, { data: campRows }, ownedRes, payoutRes, orderRes] =
    await Promise.all([
      supabase.from('gift_catalog').select('*').order('stars_cost', { ascending: true }),
      supabase.from('ad_campaigns').select('*').order('created_at', { ascending: false }).limit(25),
      userId
        ? supabase
            .from('owned_gifts')
            .select('*')
            .eq('owner_user_id', userId)
            .order('created_at', { ascending: false })
            .limit(25)
        : Promise.resolve({ data: [] as { gift_name: string; edition_label: string; stars_cost: number }[] }),
      userId
        ? supabase
            .from('payout_requests')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(15)
        : Promise.resolve({
            data: [] as {
              id: string;
              source_bucket: string;
              amount_cents: number;
              payout_rail: string;
              payout_destination: string;
              kyc_status: string;
              status: string;
              created_at: string;
            }[],
          }),
      userId
        ? supabase
            .from('payment_orders')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(15)
        : Promise.resolve({
            data: [] as {
              id: string;
              provider: string;
              purpose: string;
              amount_cents: number;
              currency: string;
              stars_amount: number;
              status: string;
              created_at: string;
            }[],
          }),
    ]);

  const giftCatalog: GiftItem[] = (giftRows || []).map((g) => ({
    id: g.id,
    name: g.name,
    starsCost: g.stars_cost,
    tier: g.tier as GiftItem['tier'],
    remaining: g.remaining_stock ?? undefined,
    totalEdition: g.total_edition ?? undefined,
    accentColor: g.accent_color,
  }));

  const ownedGifts = (ownedRes.data || []).map((o) => ({
    name: o.gift_name,
    edition: o.edition_label,
    stars: o.stars_cost,
  }));

  const campaigns: AdCampaign[] = (campRows || []).map((c) => ({
    id: c.id,
    advertiserId: c.advertiser_id,
    advertiserName: c.advertiser_name,
    advertiserHandle: c.advertiser_handle,
    advertiserAvatar: c.advertiser_avatar || MEDIA.postDesk,
    title: c.title,
    adText: c.ad_text,
    image: c.image_url ?? undefined,
    brandDomain: c.brand_domain,
    ctaLabel: c.cta_label,
    objective: c.objective as AdCampaign['objective'],
    audienceLocation: c.audience_location,
    audienceInterest: c.audience_interest,
    placement: c.placement as AdCampaign['placement'],
    budgetUsd: +(c.budget_cents / 100).toFixed(2),
    spentUsd: +(c.spent_cents / 100).toFixed(2),
    humanViews: c.human_views_count,
    blockedBots: c.blocked_bots_count,
    viewerRewardUsd: +(c.viewer_reward_cents / 100).toFixed(2),
    status: c.status === 'paused' ? 'paused' : 'active',
    createdAt: formatTimeAgo(c.created_at),
    isCloud: true,
    postId: c.post_id ?? undefined,
  }));

  const payoutRequests: PayoutRequestItem[] = (payoutRes.data || []).map((pr) => ({
    id: pr.id,
    sourceBucket: pr.source_bucket as PayoutRequestItem['sourceBucket'],
    amountUsd: +(pr.amount_cents / 100).toFixed(2),
    payoutRail: pr.payout_rail as PayoutRail,
    payoutDestination: pr.payout_destination,
    kycStatus: pr.kyc_status as PayoutRequestItem['kycStatus'],
    status: pr.status as PayoutRequestItem['status'],
    createdAt: formatTimeAgo(pr.created_at),
  }));

  const paymentOrders: PaymentOrderItem[] = (orderRes.data || []).map((po) => ({
    id: po.id,
    provider: po.provider as PaymentProvider,
    purpose: po.purpose as PaymentOrderItem['purpose'],
    amountLabel:
      po.currency === 'EGP'
        ? `${(po.amount_cents / 100).toFixed(0)} EGP`
        : `$${(po.amount_cents / 100).toFixed(2)}`,
    starsAmount: po.stars_amount,
    status: po.status as PaymentOrderItem['status'],
    createdAt: formatTimeAgo(po.created_at),
  }));

  return { giftCatalog, ownedGifts, campaigns, payoutRequests, paymentOrders };
}

export async function recordCloudAdView(params: {
  campaignId: string;
  proof: AttentionProof;
  hostCreatorId?: string;
}): Promise<{
  verified: boolean;
  reason?: string;
  rewardUsd?: number;
  newViewerUsd?: number;
  error?: string;
}> {
  if (!supabase) return { verified: false, error: 'الربط السحابي غير مفعّل.' };

  const { data, error } = await supabase.rpc('record_verified_ad_view', {
    p_campaign_id: params.campaignId,
    p_view_duration_ms: Math.round(params.proof.viewDurationMs),
    p_attention_signals: {
      viewport_visible: params.proof.viewportVisible,
      human_interaction: params.proof.humanInteraction,
      webdriver: params.proof.webdriver,
    },
    p_host_creator_id: params.hostCreatorId ?? undefined,
  });

  if (error) return { verified: false, error: error.message };

  const res = data as {
    verified?: boolean;
    reason?: string;
    reward_cents?: number;
    new_viewer_usd_cents?: number;
  } | null;

  return {
    verified: Boolean(res?.verified),
    reason: res?.reason,
    rewardUsd: typeof res?.reward_cents === 'number' ? res.reward_cents / 100 : undefined,
    newViewerUsd:
      typeof res?.new_viewer_usd_cents === 'number'
        ? res.new_viewer_usd_cents / 100
        : undefined,
  };
}

export async function convertCloudViewerToStars(usdCents?: number): Promise<{
  starsAdded?: number;
  newViewerUsd?: number;
  newStarsBalance?: number;
  error?: string;
}> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };

  const { data, error } = await supabase.rpc('convert_viewer_usd_to_stars', {
    p_usd_cents: usdCents ?? undefined,
  });

  if (error) {
    if (error.message.includes('INVALID_CONVERSION_AMOUNT')) {
      return { error: 'الحد الأدنى للتحويل هو $1.00.' };
    }
    return { error: error.message };
  }

  const res = data as {
    stars_added?: number;
    new_viewer_usd_cents?: number;
    new_stars_balance?: number;
  } | null;

  return {
    starsAdded: res?.stars_added,
    newViewerUsd:
      typeof res?.new_viewer_usd_cents === 'number'
        ? res.new_viewer_usd_cents / 100
        : undefined,
    newStarsBalance: res?.new_stars_balance,
  };
}

export async function sendCloudGift(params: {
  giftId: string;
  recipientUserId?: string;
  postId?: string;
}): Promise<{
  giftName?: string;
  editionLabel?: string;
  starsCost?: number;
  newStarsBalance?: number;
  error?: string;
}> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };

  const { data, error } = await supabase.rpc('send_collectible_gift', {
    p_gift_id: params.giftId,
    p_recipient_user_id: params.recipientUserId ?? undefined,
    p_post_id: params.postId ?? undefined,
  });

  if (error) {
    if (error.message.includes('INSUFFICIENT_STARS')) {
      return { error: 'رصيد النجوم غير كافٍ، يمكنك الشحن عبر PayPal أو Kashier.' };
    }
    if (error.message.includes('GIFT_SOLD_OUT')) {
      return { error: 'نفدت الكمية المحدودة من هذه الهدية.' };
    }
    return { error: error.message };
  }

  const res = data as {
    gift_name?: string;
    edition_label?: string;
    stars_cost?: number;
    new_stars_balance?: number;
  } | null;

  return {
    giftName: res?.gift_name,
    editionLabel: res?.edition_label,
    starsCost: res?.stars_cost,
    newStarsBalance: res?.new_stars_balance,
  };
}

export async function createCloudCampaign(payload: {
  advertiserType: 'profile' | 'page';
  advertiserId: string;
  advertiserName: string;
  advertiserHandle: string;
  advertiserAvatar: string;
  title: string;
  adText: string;
  imageUrl?: string;
  brandDomain: string;
  ctaLabel: string;
  objective: 'traffic' | 'reels' | 'channel';
  audienceLocation: string;
  audienceInterest: string;
  placement: 'feed' | 'reels' | 'channels';
  budgetUsd: number;
  viewerRewardUsd: number;
}): Promise<{ campaignId?: string; postId?: string; error?: string }> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };

  const { data, error } = await supabase.rpc('create_ad_campaign', {
    p_advertiser_type: payload.advertiserType,
    p_advertiser_id: payload.advertiserId,
    p_advertiser_name: payload.advertiserName,
    p_advertiser_handle: payload.advertiserHandle,
    p_advertiser_avatar: payload.advertiserAvatar,
    p_title: payload.title,
    p_ad_text: payload.adText,
    p_image_url: payload.imageUrl || '',
    p_brand_domain: payload.brandDomain,
    p_cta_label: payload.ctaLabel,
    p_objective: payload.objective,
    p_audience_location: payload.audienceLocation,
    p_audience_interest: payload.audienceInterest,
    p_placement: payload.placement,
    p_budget_cents: Math.round(payload.budgetUsd * 100),
    p_viewer_reward_cents: Math.round(payload.viewerRewardUsd * 100),
  });

  if (error) return { error: error.message };

  const res = data as { campaign_id?: string; post_id?: string } | null;
  return { campaignId: res?.campaign_id, postId: res?.post_id };
}

export async function toggleCloudCampaignStatus(
  campaignId: string,
  nextStatus: 'active' | 'paused'
): Promise<{ error?: string }> {
  if (!supabase) return {};
  const { error } = await supabase
    .from('ad_campaigns')
    .update({ status: nextStatus })
    .eq('id', campaignId);
  return error ? { error: error.message } : {};
}

export async function submitCloudPayoutRequest(payload: {
  sourceBucket: 'viewer_usd' | 'creator_usd';
  amountUsd: number;
  payoutRail: PayoutRail;
  payoutDestination: string;
  kycFullName: string;
  kycDocumentLast4: string;
}): Promise<{ payoutId?: string; newBalanceUsd?: number; error?: string }> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };

  const { data, error } = await supabase.rpc('submit_payout_request', {
    p_source_bucket: payload.sourceBucket,
    p_amount_cents: Math.round(payload.amountUsd * 100),
    p_payout_rail: payload.payoutRail,
    p_payout_destination: payload.payoutDestination,
    p_kyc_full_name: payload.kycFullName,
    p_kyc_document_last4: payload.kycDocumentLast4,
  });

  if (error) {
    if (error.message.includes('MIN_PAYOUT_10_USD')) {
      return { error: 'الحد الأدنى لطلب السحب هو $10.00.' };
    }
    if (error.message.includes('INSUFFICIENT_BALANCE')) {
      return { error: 'الرصيد المتاح غير كافٍ لإتمام طلب السحب.' };
    }
    return { error: error.message };
  }

  const res = data as { payout_id?: string; new_balance_cents?: number } | null;
  return {
    payoutId: res?.payout_id,
    newBalanceUsd:
      typeof res?.new_balance_cents === 'number' ? res.new_balance_cents / 100 : undefined,
  };
}

export async function initiatePaymentCheckout(params: {
  provider: PaymentProvider;
  packId: 'stars_250' | 'stars_1000' | 'stars_2500' | 'ad_custom';
  customUsdCents?: number;
}): Promise<{
  ok: boolean;
  mode?: 'live_checkout' | 'pending_gateway_keys';
  orderId?: string;
  checkoutUrl?: string;
  message?: string;
  error?: string;
}> {
  if (!supabase) return { ok: false, error: 'الربط السحابي غير مفعّل.' };

  const returnUrl = `${window.location.origin}${window.location.pathname}`;
  const { data, error } = await supabase.functions.invoke('payment-checkout', {
    body: {
      provider: params.provider,
      packId: params.packId,
      customUsdCents: params.customUsdCents,
      returnUrl,
    },
  });

  if (error) return { ok: false, error: error.message };
  return (data as {
    ok: boolean;
    mode?: 'live_checkout' | 'pending_gateway_keys';
    orderId?: string;
    checkoutUrl?: string;
    message?: string;
    error?: string;
  }) || { ok: false, error: 'استجابة غير متوقعة من بوابة الدفع.' };
}

export async function capturePayPalOrder(params: {
  orderId: string;
  paypalOrderId: string;
}): Promise<{ ok: boolean; credited?: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'الربط السحابي غير مفعّل.' };

  const { data, error } = await supabase.functions.invoke(
    'payment-webhook?provider=paypal&action=capture',
    {
      body: {
        orderId: params.orderId,
        paypalOrderId: params.paypalOrderId,
      },
    }
  );

  if (error) return { ok: false, error: error.message };
  return (data as { ok: boolean; credited?: boolean; error?: string }) || { ok: false };
}
