import { ANIMATED_V6_GIFT_IDS } from '../data/giftArtworks';
import { MEDIA } from '../data/media';
import { supabase } from '../lib/supabase';
import type {
  AdCampaign,
  AdLeadItem,
  AdObjective,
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

  const hasAnimatedV6 = (giftRows || []).some((g) => ANIMATED_V6_GIFT_IDS.has(g.id));
  const filteredGiftRows = hasAnimatedV6
    ? (giftRows || []).filter((g) => ANIMATED_V6_GIFT_IDS.has(g.id))
    : giftRows || [];

  const giftCatalog: GiftItem[] = filteredGiftRows
    .map((g) => ({
      id: g.id,
      name: g.name,
      starsCost: g.stars_cost,
      tier: g.tier as GiftItem['tier'],
      remaining: g.remaining_stock ?? undefined,
      totalEdition: g.total_edition ?? undefined,
      accentColor: g.accent_color,
    }))
    .sort((a, b) => a.starsCost - b.starsCost);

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
    campaignGoal: (c.campaign_goal as AdObjective) || 'traffic',
    budgetType: (c.budget_type as 'daily' | 'lifetime') || 'lifetime',
    bidStrategy:
      (c.bid_strategy as 'auto_lowest_cost' | 'cost_cap' | 'bid_cap') || 'auto_lowest_cost',
    audienceLocation: c.audience_location,
    targetCountries: c.target_countries ?? [],
    ageRange: c.age_range ?? '18-45',
    genderTarget: (c.gender_target as 'all' | 'male' | 'female') || 'all',
    deviceTarget: (c.device_target as 'all' | 'mobile' | 'desktop') || 'all',
    audienceInterest: c.audience_interest,
    placement: c.placement as AdCampaign['placement'],
    placements: c.placements ?? ['feed'],
    destinationUrl: c.destination_url || undefined,
    appStoreUrl: c.app_store_url || undefined,
    leadFormTitle: c.lead_form_title || undefined,
    budgetUsd: +(c.budget_cents / 100).toFixed(2),
    spentUsd: +(c.spent_cents / 100).toFixed(2),
    humanViews: c.human_views_count,
    blockedBots: c.blocked_bots_count,
    clicksCount: c.clicks_count ?? 0,
    leadsCount: c.leads_count ?? 0,
    conversionsCount: c.conversions_count ?? 0,
    reachCount: c.reach_count ?? Math.round((c.human_views_count || 0) * 0.78),
    budgetStrategy: (c.budget_strategy as 'cbo' | 'abo') || 'abo',
    abTestEnabled: Boolean(c.ab_test_enabled),
    attributionSetting: c.attribution_setting || 'النقر خلال 7 أيام أو العرض خلال يوم',
    deliveryNote: c.delivery_note || '',
    viewerRewardUsd: 0.00005,
    status:
      c.status === 'draft'
        ? 'draft'
        : c.status === 'paused'
          ? 'paused'
          : c.status === 'rejected'
            ? 'error'
            : 'active',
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
    reward_usd?: number;
    new_viewer_usd?: number;
    reward_cents?: number;
    new_viewer_usd_cents?: number;
  } | null;

  const rewardUsd =
    typeof res?.reward_usd === 'number'
      ? res.reward_usd
      : typeof res?.reward_cents === 'number'
        ? res.reward_cents / 100
        : undefined;

  const newViewerUsd =
    typeof res?.new_viewer_usd === 'number'
      ? res.new_viewer_usd
      : typeof res?.new_viewer_usd_cents === 'number'
        ? res.new_viewer_usd_cents / 100
        : undefined;

  return {
    verified: Boolean(res?.verified),
    reason: res?.reason,
    rewardUsd,
    newViewerUsd,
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

export async function createSmartCloudCampaign(payload: {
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
  campaignGoal: AdObjective;
  budgetType: 'daily' | 'lifetime';
  budgetUsd: number;
  targetCountries: string[];
  ageRange: string;
  genderTarget: 'all' | 'male' | 'female';
  deviceTarget: 'all' | 'mobile' | 'desktop';
  audienceInterest: string;
  placements: string[];
  destinationUrl: string;
  appStoreUrl?: string;
  leadFormTitle?: string;
}): Promise<{ campaignId?: string; postId?: string; error?: string }> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };

  const { data, error } = await supabase.rpc('create_smart_ad_campaign', {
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
    p_campaign_goal: payload.campaignGoal,
    p_budget_type: payload.budgetType,
    p_budget_cents: Math.round(payload.budgetUsd * 100),
    p_target_countries: payload.targetCountries,
    p_age_range: payload.ageRange,
    p_gender_target: payload.genderTarget,
    p_device_target: payload.deviceTarget,
    p_audience_interest: payload.audienceInterest,
    p_placements: payload.placements,
    p_destination_url: payload.destinationUrl,
    p_app_store_url: payload.appStoreUrl || '',
    p_lead_form_title: payload.leadFormTitle || '',
  });

  if (error) return { error: error.message };
  const res = data as { campaign_id?: string; post_id?: string } | null;
  return { campaignId: res?.campaign_id, postId: res?.post_id };
}

export async function submitCloudAdLead(payload: {
  campaignId: string;
  leadName: string;
  leadPhone: string;
  leadEmail?: string;
  leadNote?: string;
}): Promise<{ ok: boolean; leadId?: string; error?: string }> {
  if (!supabase) return { ok: false, error: 'الربط السحابي غير مفعّل.' };
  const { data, error } = await supabase.rpc('submit_ad_lead', {
    p_campaign_id: payload.campaignId,
    p_lead_name: payload.leadName,
    p_lead_phone: payload.leadPhone,
    p_lead_email: payload.leadEmail || '',
    p_lead_note: payload.leadNote || '',
  });
  if (error) return { ok: false, error: error.message };
  const res = data as { lead_id?: string } | null;
  return { ok: true, leadId: res?.lead_id };
}

export async function fetchMyAdLeads(): Promise<AdLeadItem[]> {
  if (!supabase) return [];
  const { data: leads, error } = await supabase
    .from('ad_leads')
    .select('id, campaign_id, lead_name, lead_phone, lead_email, lead_note, status, created_at')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error || !leads || leads.length === 0) return [];

  const campIds = Array.from(new Set(leads.map((l) => l.campaign_id)));
  const campTitleMap = new Map<string, string>();
  if (campIds.length > 0) {
    const { data: camps } = await supabase.from('ad_campaigns').select('id, title').in('id', campIds);
    for (const c of camps || []) campTitleMap.set(c.id, c.title);
  }

  return leads.map((l) => ({
    id: l.id,
    campaignId: l.campaign_id,
    campaignTitle: campTitleMap.get(l.campaign_id) || 'حملة تجميع عملاء',
    leadName: l.lead_name,
    leadPhone: l.lead_phone,
    leadEmail: l.lead_email || '',
    leadNote: l.lead_note || '',
    status: (l.status as AdLeadItem['status']) || 'new',
    createdAt: formatTimeAgo(l.created_at),
  }));
}
