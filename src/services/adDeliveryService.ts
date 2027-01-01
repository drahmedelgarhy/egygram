import { isSupabaseConfigured, supabase } from '../lib/supabase';

export type AdPlacementSlot =
  | 'feed'
  | 'stories'
  | 'reels'
  | 'explore'
  | 'channels'
  | 'groups';

export interface CarouselCardItem {
  headline: string;
  description?: string;
  imageUrl: string;
  destinationUrl?: string;
}

export interface ServedTargetedAd {
  deliveryTokenId: string;
  deliveryTokenSecret: string;
  campaignId: string;
  adSetId: string;
  creativeId: string;
  postId?: string | null;
  placement: AdPlacementSlot;
  format: 'single_image' | 'video' | 'carousel';
  identityName: string;
  identityHandle: string;
  identityAvatar: string;
  primaryText: string;
  headline: string;
  description: string;
  mediaUrl: string;
  mediaUrls: string[];
  carouselCards: CarouselCardItem[];
  ctaLabel: string;
  brandDomain: string;
  campaignGoal:
    | 'conversions'
    | 'traffic'
    | 'messages'
    | 'leads'
    | 'app_installs'
    | 'awareness';
  destinationUrl: string;
  leadFormTitle: string;
}

export interface AdEventSettlementResult {
  ok: boolean;
  deduplicated?: boolean;
  reason?: string;
  event_type?: 'impression' | 'click';
  cost_micro_usd?: number;
  cost_native_cents?: number;
  campaign_spent_micro_usd?: number;
  campaign_spent_native_cents?: number;
  campaign_exhausted?: boolean;
  new_unique_reach?: boolean;
  dwell_ms?: number;
  error?: string;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

export function detectClientDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  if (w <= 767) return 'mobile';
  if (w <= 1024) return 'tablet';
  return 'desktop';
}

export function buildAttributedDestinationUrl(
  destinationUrl: string,
  deliveryTokenId: string
): string {
  const clean = (destinationUrl || '').trim();
  if (!clean.startsWith('https://')) return '';
  try {
    const parsed = new URL(clean);
    if (deliveryTokenId) {
      parsed.searchParams.set('egclid', deliveryTokenId);
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export async function serveTargetedAds(params: {
  placement: AdPlacementSlot;
  country?: string;
  city?: string;
  device?: 'mobile' | 'tablet' | 'desktop';
  limit?: number;
  includeSelfForTest?: boolean;
}): Promise<ServedTargetedAd[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const { data, error } = await supabase.rpc('serve_targeted_ads', {
    p_placement: params.placement,
    p_country: params.country || 'EG',
    p_city: params.city || '',
    p_device: params.device || detectClientDeviceType(),
    p_limit: params.limit ?? 1,
    p_include_self_for_test: Boolean(params.includeSelfForTest),
  });

  if (error || !Array.isArray(data)) return [];

  return (data as Record<string, unknown>[]).map((row) => ({
    deliveryTokenId: String(row.deliveryTokenId || ''),
    deliveryTokenSecret: String(row.deliveryTokenSecret || ''),
    campaignId: String(row.campaignId || ''),
    adSetId: String(row.adSetId || ''),
    creativeId: String(row.creativeId || ''),
    postId: row.postId ? String(row.postId) : null,
    placement: (row.placement as AdPlacementSlot) || params.placement,
    format:
      row.format === 'video' || row.format === 'carousel'
        ? row.format
        : 'single_image',
    identityName: String(row.identityName || 'إعلان ممول'),
    identityHandle: String(row.identityHandle || 'egygram'),
    identityAvatar: String(row.identityAvatar || ''),
    primaryText: String(row.primaryText || ''),
    headline: String(row.headline || ''),
    description: String(row.description || ''),
    mediaUrl: String(row.mediaUrl || ''),
    mediaUrls: Array.isArray(row.mediaUrls)
      ? row.mediaUrls.map((u) => String(u)).filter(Boolean)
      : [],
    carouselCards: Array.isArray(row.carouselCards)
      ? (row.carouselCards as CarouselCardItem[])
      : [],
    ctaLabel: String(row.ctaLabel || 'اكتشف المزيد'),
    brandDomain: String(row.brandDomain || 'egygram.com'),
    campaignGoal:
      (row.campaignGoal as ServedTargetedAd['campaignGoal']) || 'traffic',
    destinationUrl: String(row.destinationUrl || ''),
    leadFormTitle: String(row.leadFormTitle || ''),
  }));
}

export async function reportVerifiedAdEvent(params: {
  deliveryTokenId: string;
  deliveryTokenSecret: string;
  eventType: 'impression' | 'click';
  sandboxSelfTest?: boolean;
}): Promise<AdEventSettlementResult> {
  if (!isSupabaseConfigured || !SUPABASE_URL || !supabase) {
    return { ok: false, error: 'Supabase not configured' };
  }

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token || SUPABASE_ANON_KEY;

    const res = await fetch(`${SUPABASE_URL}/functions/v1/ad-event-ingest`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        deliveryTokenId: params.deliveryTokenId,
        deliveryTokenSecret: params.deliveryTokenSecret,
        eventType: params.eventType,
        sandboxSelfTest: Boolean(params.sandboxSelfTest),
      }),
      keepalive: true,
    });

    const json = (await res.json()) as AdEventSettlementResult;
    return json;
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}

export async function submitServedAdLead(params: {
  campaignId: string;
  leadName: string;
  leadPhone: string;
  leadEmail?: string;
  leadNote?: string;
}): Promise<{ ok: boolean; leadId?: string; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('submit_ad_lead', {
    p_campaign_id: params.campaignId,
    p_lead_name: params.leadName.trim(),
    p_lead_phone: params.leadPhone.trim(),
    p_lead_email: (params.leadEmail || '').trim(),
    p_lead_note: (params.leadNote || '').trim(),
  });
  if (error) return { ok: false, error: error.message };
  const res = data as { ok?: boolean; lead_id?: string } | null;
  return { ok: Boolean(res?.ok), leadId: res?.lead_id };
}
