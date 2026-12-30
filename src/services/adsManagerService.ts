import { supabase } from '../lib/supabase';

export type AdCurrency = 'EGP' | 'USD';
export type AdEntityStatus = 'draft' | 'active' | 'paused' | 'error';
export type AdPaymentMethodType =
  | 'visa'
  | 'mastercard'
  | 'meeza'
  | 'instapay'
  | 'vodafone_cash'
  | 'fawry'
  | 'paypal';

export interface AdAccountRecord {
  id: string;
  accountCode: string;
  businessName: string;
  currency: AdCurrency;
  timezone: string;
  adBalanceUsd: number;
  spendCapUsd: number;
  billingThresholdUsd: number;
  opportunityScore: number;
  status: 'active' | 'paused' | 'restricted';
}

export interface AdPaymentMethodRecord {
  id: string;
  adAccountId: string;
  methodType: AdPaymentMethodType;
  label: string;
  last4: string;
  expMonth?: number;
  expYear?: number;
  holderName: string;
  gatewayProvider: 'kashier' | 'paymob' | 'stripe' | 'paypal' | 'instapay';
  isDefault: boolean;
  status: 'pending' | 'verified' | 'expired' | 'removed';
  createdAt: string;
}

export interface AdInvoiceRecord {
  id: string;
  invoiceNumber: string;
  entryType: 'credit_topup' | 'campaign_spend' | 'refund';
  amountCents: number;
  currency: AdCurrency;
  paymentMethodLabel: string;
  campaignTitle: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  createdAt: string;
}

export interface AdAudienceRecord {
  id: string;
  name: string;
  audienceType: 'saved' | 'custom' | 'lookalike';
  countries: string[];
  cities: string[];
  ageMin: number;
  ageMax: number;
  gender: 'all' | 'male' | 'female';
  interests: string[];
  estimatedSize: number;
  createdAt: string;
}

export interface AdPixelRecord {
  id: string;
  pixelCode: string;
  name: string;
  domain: string;
  status: 'active' | 'inactive';
  eventsCount: number;
  lastEventAt?: string;
  createdAt: string;
}

export interface AdSetRecord {
  id: string;
  campaignId: string;
  audienceId?: string;
  name: string;
  status: AdEntityStatus;
  deliveryNote: string;
  budgetType: 'daily' | 'lifetime' | 'cbo';
  budgetUsd: number;
  spentUsd: number;
  bidStrategy: string;
  attributionSetting: string;
  countries: string[];
  ageRange: string;
  gender: 'all' | 'male' | 'female';
  interests: string;
  placements: string[];
  impressions: number;
  reach: number;
  resultsCount: number;
  createdAt: string;
}

export interface AdCreativeRecord {
  id: string;
  campaignId: string;
  adSetId: string;
  pixelId?: string;
  name: string;
  status: AdEntityStatus;
  deliveryNote: string;
  format: 'single_image' | 'video' | 'carousel';
  identityName: string;
  identityHandle: string;
  identityAvatar: string;
  primaryText: string;
  headline: string;
  description: string;
  mediaUrl: string;
  ctaLabel: string;
  destinationUrl: string;
  leadFormTitle: string;
  impressions: number;
  clicks: number;
  resultsCount: number;
  spentUsd: number;
  createdAt: string;
}

export interface AdsManagerBundle {
  account: AdAccountRecord;
  adSets: AdSetRecord[];
  creatives: AdCreativeRecord[];
  audiences: AdAudienceRecord[];
  pixels: AdPixelRecord[];
  paymentMethods: AdPaymentMethodRecord[];
  invoices: AdInvoiceRecord[];
}

function fmtShortDate(iso: string | null | undefined): string {
  if (!iso) return 'الآن';
  try {
    return new Date(iso).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export async function fetchAdsManagerBundle(
  userId: string,
  defaultBusinessName: string
): Promise<AdsManagerBundle | null> {
  if (!supabase) return null;

  const { data: accData, error: accErr } = await supabase.rpc('ensure_my_ad_account', {
    p_business_name: defaultBusinessName || 'حساب إعلانات إيجي غرام',
  });

  if (accErr || !accData) return null;

  const rawAcc = accData as {
    id: string;
    account_code: string;
    business_name: string;
    currency: string;
    timezone: string;
    ad_balance_cents: number;
    spend_cap_cents: number;
    billing_threshold_cents: number;
    opportunity_score: number;
    status: string;
  };

  const account: AdAccountRecord = {
    id: rawAcc.id,
    accountCode: rawAcc.account_code,
    businessName: rawAcc.business_name,
    currency: rawAcc.currency === 'USD' ? 'USD' : 'EGP',
    timezone: rawAcc.timezone || 'Africa/Cairo',
    adBalanceUsd: +(Number(rawAcc.ad_balance_cents || 0) / 100).toFixed(2),
    spendCapUsd: +(Number(rawAcc.spend_cap_cents || 500000) / 100).toFixed(2),
    billingThresholdUsd: +(Number(rawAcc.billing_threshold_cents || 1000) / 100).toFixed(2),
    opportunityScore: Number(rawAcc.opportunity_score ?? 92),
    status:
      rawAcc.status === 'paused' || rawAcc.status === 'restricted'
        ? rawAcc.status
        : 'active',
  };

  const [setsRes, creativesRes, audRes, pixRes, pmRes, invRes] = await Promise.all([
    supabase
      .from('ad_sets')
      .select('*')
      .eq('owner_user_id', userId)
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('ad_creatives')
      .select('*')
      .eq('owner_user_id', userId)
      .order('created_at', { ascending: false })
      .limit(150),
    supabase
      .from('ad_audiences')
      .select('*')
      .eq('owner_user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50),
    supabase
      .from('ad_pixels')
      .select('*')
      .eq('owner_user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('ad_payment_methods')
      .select('*')
      .eq('owner_user_id', userId)
      .neq('status', 'removed')
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('ad_invoices')
      .select('*')
      .eq('owner_user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  const adSets: AdSetRecord[] = (setsRes.data || []).map((r) => ({
    id: r.id,
    campaignId: r.campaign_id,
    audienceId: r.audience_id ?? undefined,
    name: r.name,
    status: (r.status as AdEntityStatus) || 'active',
    deliveryNote: r.delivery_note || '',
    budgetType: (r.budget_type as AdSetRecord['budgetType']) || 'daily',
    budgetUsd: +(Number(r.budget_cents || 0) / 100).toFixed(2),
    spentUsd: +(Number(r.spent_cents || 0) / 100).toFixed(2),
    bidStrategy: r.bid_strategy || 'auto_lowest_cost',
    attributionSetting: r.attribution_setting || 'النقر خلال 7 أيام أو العرض خلال يوم',
    countries: r.countries || ['EG'],
    ageRange: r.age_range || '18-45',
    gender: (r.gender as AdSetRecord['gender']) || 'all',
    interests: r.interests || 'عام',
    placements: r.placements || ['feed', 'reels', 'stories'],
    impressions: Number(r.impressions_count || 0),
    reach: Number(r.reach_count || 0),
    resultsCount: Number(r.results_count || 0),
    createdAt: fmtShortDate(r.created_at),
  }));

  const creatives: AdCreativeRecord[] = (creativesRes.data || []).map((r) => ({
    id: r.id,
    campaignId: r.campaign_id,
    adSetId: r.ad_set_id,
    pixelId: r.pixel_id ?? undefined,
    name: r.name,
    status: (r.status as AdEntityStatus) || 'active',
    deliveryNote: r.delivery_note || '',
    format: (r.format as AdCreativeRecord['format']) || 'single_image',
    identityName: r.identity_name || '',
    identityHandle: r.identity_handle || '',
    identityAvatar: r.identity_avatar || '',
    primaryText: r.primary_text || '',
    headline: r.headline || '',
    description: r.description || '',
    mediaUrl: r.media_url || '',
    ctaLabel: r.cta_label || 'اكتشف المزيد',
    destinationUrl: r.destination_url || '',
    leadFormTitle: r.lead_form_title || '',
    impressions: Number(r.impressions_count || 0),
    clicks: Number(r.clicks_count || 0),
    resultsCount: Number(r.results_count || 0),
    spentUsd: +(Number(r.spent_cents || 0) / 100).toFixed(2),
    createdAt: fmtShortDate(r.created_at),
  }));

  const audiences: AdAudienceRecord[] = (audRes.data || []).map((r) => ({
    id: r.id,
    name: r.name,
    audienceType: (r.audience_type as AdAudienceRecord['audienceType']) || 'saved',
    countries: r.countries || ['EG'],
    cities: r.cities || [],
    ageMin: Number(r.age_min || 18),
    ageMax: Number(r.age_max || 45),
    gender: (r.gender as AdAudienceRecord['gender']) || 'all',
    interests: r.interests || [],
    estimatedSize: Number(r.estimated_size || 420000),
    createdAt: fmtShortDate(r.created_at),
  }));

  const pixels: AdPixelRecord[] = (pixRes.data || []).map((r) => ({
    id: r.id,
    pixelCode: r.pixel_code,
    name: r.name,
    domain: r.domain || '',
    status: r.status === 'inactive' ? 'inactive' : 'active',
    eventsCount: Number(r.events_count || 0),
    lastEventAt: r.last_event_at ? fmtShortDate(r.last_event_at) : undefined,
    createdAt: fmtShortDate(r.created_at),
  }));

  const paymentMethods: AdPaymentMethodRecord[] = (pmRes.data || []).map((r) => ({
    id: r.id,
    adAccountId: r.ad_account_id,
    methodType: (r.method_type as AdPaymentMethodType) || 'visa',
    label: r.label,
    last4: r.last4 || '',
    expMonth: r.exp_month ?? undefined,
    expYear: r.exp_year ?? undefined,
    holderName: r.holder_name || '',
    gatewayProvider: (r.gateway_provider as AdPaymentMethodRecord['gatewayProvider']) || 'kashier',
    isDefault: Boolean(r.is_default),
    status: (r.status as AdPaymentMethodRecord['status']) || 'verified',
    createdAt: fmtShortDate(r.created_at),
  }));

  const invoices: AdInvoiceRecord[] = (invRes.data || []).map((r) => ({
    id: r.id,
    invoiceNumber: r.invoice_number,
    entryType: (r.entry_type as AdInvoiceRecord['entryType']) || 'credit_topup',
    amountCents: Number(r.amount_cents || 0),
    currency: r.currency === 'USD' ? 'USD' : 'EGP',
    paymentMethodLabel: r.payment_method_label || '',
    campaignTitle: r.campaign_title || '',
    status: (r.status as AdInvoiceRecord['status']) || 'paid',
    createdAt: fmtShortDate(r.created_at),
  }));

  return { account, adSets, creatives, audiences, pixels, paymentMethods, invoices };
}

export async function updateAdAccountSettingsCloud(
  accountId: string,
  patch: {
    businessName?: string;
    currency?: AdCurrency;
    timezone?: string;
    spendCapUsd?: number;
    billingThresholdUsd?: number;
  }
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const body: {
    business_name?: string;
    currency?: string;
    timezone?: string;
    spend_cap_cents?: number;
    billing_threshold_cents?: number;
  } = {};
  if (patch.businessName !== undefined) body.business_name = patch.businessName.trim();
  if (patch.currency !== undefined) body.currency = patch.currency;
  if (patch.timezone !== undefined) body.timezone = patch.timezone;
  if (patch.spendCapUsd !== undefined) body.spend_cap_cents = Math.max(1000, Math.round(patch.spendCapUsd * 100));
  if (patch.billingThresholdUsd !== undefined) {
    body.billing_threshold_cents = Math.max(500, Math.round(patch.billingThresholdUsd * 100));
  }
  const { error } = await supabase.from('ad_accounts').update(body).eq('id', accountId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function createAdSetCloud(payload: {
  ownerUserId: string;
  adAccountId: string;
  campaignId: string;
  audienceId?: string;
  name: string;
  status: AdEntityStatus;
  budgetType: 'daily' | 'lifetime' | 'cbo';
  budgetUsd: number;
  bidStrategy: string;
  attributionSetting: string;
  countries: string[];
  ageRange: string;
  gender: 'all' | 'male' | 'female';
  interests: string;
  placements: string[];
}): Promise<{ adSet?: AdSetRecord; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { data, error } = await supabase
    .from('ad_sets')
    .insert({
      owner_user_id: payload.ownerUserId,
      ad_account_id: payload.adAccountId,
      campaign_id: payload.campaignId,
      audience_id: payload.audienceId || null,
      name: payload.name.trim(),
      status: payload.status,
      budget_type: payload.budgetType,
      budget_cents: Math.max(0, Math.round(payload.budgetUsd * 100)),
      bid_strategy: payload.bidStrategy,
      attribution_setting: payload.attributionSetting,
      countries: payload.countries,
      age_range: payload.ageRange,
      gender: payload.gender,
      interests: payload.interests,
      placements: payload.placements,
    })
    .select('*')
    .single();
  if (error || !data) return { error: error?.message || 'Failed to create ad set' };
  return {
    adSet: {
      id: data.id,
      campaignId: data.campaign_id,
      audienceId: data.audience_id ?? undefined,
      name: data.name,
      status: data.status as AdEntityStatus,
      deliveryNote: data.delivery_note || '',
      budgetType: data.budget_type as AdSetRecord['budgetType'],
      budgetUsd: +(Number(data.budget_cents || 0) / 100).toFixed(2),
      spentUsd: 0,
      bidStrategy: data.bid_strategy,
      attributionSetting: data.attribution_setting,
      countries: data.countries || ['EG'],
      ageRange: data.age_range || '18-45',
      gender: data.gender as AdSetRecord['gender'],
      interests: data.interests || 'عام',
      placements: data.placements || ['feed'],
      impressions: 0,
      reach: 0,
      resultsCount: 0,
      createdAt: fmtShortDate(data.created_at),
    },
  };
}

export async function createAdCreativeCloud(payload: {
  ownerUserId: string;
  adAccountId: string;
  campaignId: string;
  adSetId: string;
  pixelId?: string;
  name: string;
  status: AdEntityStatus;
  format: 'single_image' | 'video' | 'carousel';
  identityName: string;
  identityHandle: string;
  identityAvatar: string;
  primaryText: string;
  headline: string;
  description: string;
  mediaUrl: string;
  ctaLabel: string;
  destinationUrl: string;
  leadFormTitle: string;
}): Promise<{ creative?: AdCreativeRecord; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { data, error } = await supabase
    .from('ad_creatives')
    .insert({
      owner_user_id: payload.ownerUserId,
      ad_account_id: payload.adAccountId,
      campaign_id: payload.campaignId,
      ad_set_id: payload.adSetId,
      pixel_id: payload.pixelId || null,
      name: payload.name.trim(),
      status: payload.status,
      format: payload.format,
      identity_name: payload.identityName,
      identity_handle: payload.identityHandle,
      identity_avatar: payload.identityAvatar,
      primary_text: payload.primaryText,
      headline: payload.headline,
      description: payload.description,
      media_url: payload.mediaUrl,
      cta_label: payload.ctaLabel,
      destination_url: payload.destinationUrl,
      lead_form_title: payload.leadFormTitle,
    })
    .select('*')
    .single();
  if (error || !data) return { error: error?.message || 'Failed to create ad creative' };
  return {
    creative: {
      id: data.id,
      campaignId: data.campaign_id,
      adSetId: data.ad_set_id,
      pixelId: data.pixel_id ?? undefined,
      name: data.name,
      status: data.status as AdEntityStatus,
      deliveryNote: data.delivery_note || '',
      format: data.format as AdCreativeRecord['format'],
      identityName: data.identity_name || '',
      identityHandle: data.identity_handle || '',
      identityAvatar: data.identity_avatar || '',
      primaryText: data.primary_text || '',
      headline: data.headline || '',
      description: data.description || '',
      mediaUrl: data.media_url || '',
      ctaLabel: data.cta_label || 'اكتشف المزيد',
      destinationUrl: data.destination_url || '',
      leadFormTitle: data.lead_form_title || '',
      impressions: 0,
      clicks: 0,
      resultsCount: 0,
      spentUsd: 0,
      createdAt: fmtShortDate(data.created_at),
    },
  };
}

export async function toggleAdSetStatusCloud(
  id: string,
  nextStatus: 'active' | 'paused'
): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('ad_sets').update({ status: nextStatus }).eq('id', id);
  return !error;
}

export async function toggleAdCreativeStatusCloud(
  id: string,
  nextStatus: 'active' | 'paused'
): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('ad_creatives').update({ status: nextStatus }).eq('id', id);
  return !error;
}

export async function publishCampaignDraftsCloud(
  campaignIds: string[]
): Promise<{ ok: boolean; publishedCount: number; error?: string }> {
  if (!supabase) return { ok: false, publishedCount: 0, error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('publish_ad_campaign_drafts', {
    p_campaign_ids: campaignIds,
  });
  if (error) return { ok: false, publishedCount: 0, error: error.message };
  const res = data as { ok?: boolean; publishedCount?: number } | null;
  return { ok: Boolean(res?.ok), publishedCount: Number(res?.publishedCount || 0) };
}

export async function createAudienceCloud(payload: {
  ownerUserId: string;
  adAccountId: string;
  name: string;
  audienceType: 'saved' | 'custom' | 'lookalike';
  countries: string[];
  cities: string[];
  ageMin: number;
  ageMax: number;
  gender: 'all' | 'male' | 'female';
  interests: string[];
  estimatedSize: number;
}): Promise<{ audience?: AdAudienceRecord; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { data, error } = await supabase
    .from('ad_audiences')
    .insert({
      owner_user_id: payload.ownerUserId,
      ad_account_id: payload.adAccountId,
      name: payload.name.trim(),
      audience_type: payload.audienceType,
      countries: payload.countries,
      cities: payload.cities,
      age_min: payload.ageMin,
      age_max: payload.ageMax,
      gender: payload.gender,
      interests: payload.interests,
      estimated_size: payload.estimatedSize,
    })
    .select('*')
    .single();
  if (error || !data) return { error: error?.message || 'Failed to save audience' };
  return {
    audience: {
      id: data.id,
      name: data.name,
      audienceType: data.audience_type as AdAudienceRecord['audienceType'],
      countries: data.countries || ['EG'],
      cities: data.cities || [],
      ageMin: Number(data.age_min || 18),
      ageMax: Number(data.age_max || 45),
      gender: data.gender as AdAudienceRecord['gender'],
      interests: data.interests || [],
      estimatedSize: Number(data.estimated_size || 420000),
      createdAt: fmtShortDate(data.created_at),
    },
  };
}

export async function deleteAudienceCloud(id: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('ad_audiences').delete().eq('id', id);
  return !error;
}

export async function createPixelCloud(payload: {
  ownerUserId: string;
  adAccountId: string;
  name: string;
  domain: string;
}): Promise<{ pixel?: AdPixelRecord; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const pixelCode = `EGY-PX-${Math.floor(100000000 + Math.random() * 899999999)}`;
  const { data, error } = await supabase
    .from('ad_pixels')
    .insert({
      owner_user_id: payload.ownerUserId,
      ad_account_id: payload.adAccountId,
      pixel_code: pixelCode,
      name: payload.name.trim(),
      domain: payload.domain.trim(),
      status: 'active',
    })
    .select('*')
    .single();
  if (error || !data) return { error: error?.message || 'Failed to create pixel' };
  return {
    pixel: {
      id: data.id,
      pixelCode: data.pixel_code,
      name: data.name,
      domain: data.domain || '',
      status: 'active',
      eventsCount: 0,
      createdAt: fmtShortDate(data.created_at),
    },
  };
}

export async function firePixelTestEventCloud(
  pixelId: string
): Promise<{ ok: boolean; eventsCount?: number }> {
  if (!supabase) return { ok: false };
  const { data, error } = await supabase.rpc('record_pixel_test_event', {
    p_pixel_id: pixelId,
  });
  if (error || !data) return { ok: false };
  const res = data as { ok?: boolean; eventsCount?: number };
  return { ok: Boolean(res.ok), eventsCount: res.eventsCount };
}

export async function addAdPaymentMethodCloud(payload: {
  ownerUserId: string;
  adAccountId: string;
  methodType: AdPaymentMethodType;
  label: string;
  last4: string;
  expMonth?: number;
  expYear?: number;
  holderName: string;
  gatewayProvider: AdPaymentMethodRecord['gatewayProvider'];
  isDefault: boolean;
}): Promise<{ method?: AdPaymentMethodRecord; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };

  if (payload.isDefault) {
    await supabase
      .from('ad_payment_methods')
      .update({ is_default: false })
      .eq('owner_user_id', payload.ownerUserId);
  }

  const { data, error } = await supabase
    .from('ad_payment_methods')
    .insert({
      owner_user_id: payload.ownerUserId,
      ad_account_id: payload.adAccountId,
      method_type: payload.methodType,
      label: payload.label.trim(),
      last4: payload.last4.slice(-4),
      exp_month: payload.expMonth ?? null,
      exp_year: payload.expYear ?? null,
      holder_name: payload.holderName.trim(),
      gateway_provider: payload.gatewayProvider,
      is_default: payload.isDefault,
      status: 'verified',
    })
    .select('*')
    .single();

  if (error || !data) return { error: error?.message || 'Failed to save payment method' };
  return {
    method: {
      id: data.id,
      adAccountId: data.ad_account_id,
      methodType: data.method_type as AdPaymentMethodType,
      label: data.label,
      last4: data.last4 || '',
      expMonth: data.exp_month ?? undefined,
      expYear: data.exp_year ?? undefined,
      holderName: data.holder_name || '',
      gatewayProvider: data.gateway_provider as AdPaymentMethodRecord['gatewayProvider'],
      isDefault: Boolean(data.is_default),
      status: data.status as AdPaymentMethodRecord['status'],
      createdAt: fmtShortDate(data.created_at),
    },
  };
}

export async function removeAdPaymentMethodCloud(id: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from('ad_payment_methods')
    .update({ status: 'removed', is_default: false })
    .eq('id', id);
  return !error;
}

export async function createAdCreditInvoiceCloud(payload: {
  amountCents: number;
  currency: AdCurrency;
  paymentMethodLabel: string;
}): Promise<{ invoice?: AdInvoiceRecord; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('create_ad_credit_invoice', {
    p_amount_cents: payload.amountCents,
    p_currency: payload.currency,
    p_payment_method_label: payload.paymentMethodLabel,
  });
  if (error || !data) return { error: error?.message || 'Failed to create ad invoice' };
  const r = data as {
    id: string;
    invoice_number: string;
    entry_type: string;
    amount_cents: number;
    currency: string;
    payment_method_label: string;
    campaign_title: string;
    status: string;
    created_at: string;
  };
  return {
    invoice: {
      id: r.id,
      invoiceNumber: r.invoice_number,
      entryType: r.entry_type as AdInvoiceRecord['entryType'],
      amountCents: Number(r.amount_cents || 0),
      currency: r.currency === 'USD' ? 'USD' : 'EGP',
      paymentMethodLabel: r.payment_method_label || '',
      campaignTitle: r.campaign_title || '',
      status: r.status as AdInvoiceRecord['status'],
      createdAt: fmtShortDate(r.created_at),
    },
  };
}
