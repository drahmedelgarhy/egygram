import { sanitizeTextInput } from '../lib/security';
import { supabase } from '../lib/supabase';
import type { AdObjective } from '../types/social';
import type { CarouselCardItem } from './adDeliveryService';

export type AdCurrency = 'EGP' | 'USD';
export type AdAccountRole = 'owner' | 'admin' | 'advertiser' | 'analyst';
export type AdLifecycleStatus =
  | 'draft'
  | 'pending_review'
  | 'active'
  | 'paused'
  | 'rejected'
  | 'exhausted'
  | 'completed'
  | 'archived';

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
  ownerUserId: string;
  accountCode: string;
  businessName: string;
  countryCode: string;
  currency: AdCurrency;
  timezone: string;
  industry: string;
  taxId: string;
  businessAddress: string;
  websiteUrl: string;
  adBalanceCents: number;
  adBalanceMajor: number;
  escrowReservedCents: number;
  escrowReservedMajor: number;
  spendCapCents: number;
  spendCapMajor: number;
  billingThresholdCents: number;
  opportunityScore: number;
  status: 'active' | 'paused' | 'restricted';
  restrictionReason: string;
  termsAcceptedAt: string | null;
  onboardingCompleted: boolean;
  myRole: AdAccountRole;
  isOwner: boolean;
  createdAt: string;
}

export interface AdAccountMemberRecord {
  id: string;
  userId: string;
  fullName: string;
  handle: string;
  avatarUrl: string;
  role: AdAccountRole;
  status: 'active' | 'revoked';
  createdAt: string;
}

export interface AdAccountInvitationRecord {
  id: string;
  inviteeIdentifier: string;
  role: Exclude<AdAccountRole, 'owner'>;
  inviteToken: string;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  expiresAt: string;
  createdAt: string;
}

export interface AdAuditLogRecord {
  id: string;
  actorUserId: string | null;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AdCampaignRecord {
  id: string;
  adAccountId: string;
  advertiserUserId: string;
  advertiserType: 'profile' | 'page';
  advertiserId: string;
  advertiserName: string;
  advertiserHandle: string;
  advertiserAvatar: string;
  title: string;
  adText: string;
  imageUrl: string;
  brandDomain: string;
  ctaLabel: string;
  campaignGoal: AdObjective;
  budgetType: 'daily' | 'lifetime';
  budgetStrategy: 'abo' | 'cbo';
  bidStrategy: 'auto_lowest_cost' | 'cost_cap' | 'bid_cap';
  budgetCents: number;
  budgetMajor: number;
  escrowReservedCents: number;
  escrowReservedMajor: number;
  spentCents: number;
  spentMajor: number;
  spentMicroUsd: number;
  impressions: number;
  reach: number;
  clicks: number;
  leads: number;
  conversions: number;
  conversionValueCents: number;
  targetCountries: string[];
  ageRange: string;
  genderTarget: 'all' | 'male' | 'female';
  placements: string[];
  destinationUrl: string;
  leadFormTitle: string;
  attributionSetting: string;
  status: AdLifecycleStatus;
  policyFlags: string[];
  rejectionReason: string;
  moderationNotes: string;
  startAt: string;
  endAt: string | null;
  reviewedAt: string | null;
  postId: string | null;
  createdAt: string;
  createdAtIso: string;
}

export interface AdSetRecord {
  id: string;
  campaignId: string;
  audienceId?: string;
  name: string;
  status: AdLifecycleStatus;
  deliveryNote: string;
  budgetType: 'daily' | 'lifetime' | 'cbo';
  budgetCents: number;
  budgetMajor: number;
  spentCents: number;
  spentMajor: number;
  spentMicroUsd: number;
  bidStrategy: string;
  attributionSetting: string;
  countries: string[];
  cities: string[];
  excludedCountries: string[];
  excludedAudienceIds: string[];
  ageMin: number;
  ageMax: number;
  ageRange: string;
  gender: 'all' | 'male' | 'female';
  interests: string;
  placements: string[];
  deviceTypes: string[];
  frequencyCapCount: number;
  frequencyCapWindowHours: number;
  scheduleStart: string;
  scheduleEnd: string | null;
  impressions: number;
  reach: number;
  clicks: number;
  conversions: number;
  conversionValueCents: number;
  resultsCount: number;
  createdAt: string;
}

export interface AdCreativeRecord {
  id: string;
  campaignId: string;
  adSetId: string;
  pixelId?: string;
  existingPostId?: string;
  name: string;
  status: AdLifecycleStatus;
  deliveryNote: string;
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
  destinationUrl: string;
  leadFormTitle: string;
  policyFlags: string[];
  impressions: number;
  reach: number;
  clicks: number;
  conversions: number;
  conversionValueCents: number;
  resultsCount: number;
  spentCents: number;
  spentMajor: number;
  spentMicroUsd: number;
  createdAt: string;
}

export interface AdAudienceRecord {
  id: string;
  name: string;
  audienceType: 'saved' | 'custom' | 'lookalike';
  countries: string[];
  cities: string[];
  excludedCountries: string[];
  deviceTypes: string[];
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
  requireConsent: boolean;
  eventsCount: number;
  lastEventAt?: string;
  createdAt: string;
}

export interface AdPixelEventRecord {
  id: string;
  pixelId: string;
  eventName: string;
  eventId: string;
  egclid: string | null;
  attributedCampaignId: string | null;
  valueCents: number;
  currency: string;
  pageUrl: string;
  domain: string;
  consentGranted: boolean;
  source: string;
  createdAt: string;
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

export interface AdPaymentIntentRecord {
  id: string;
  provider:
    | 'kashier'
    | 'kashier_card'
    | 'kashier_wallet'
    | 'paypal'
    | 'paymob_card'
    | 'paymob_fawry'
    | 'sandbox';
  amountCents: number;
  currency: AdCurrency;
  usdEquivalentCents: number;
  status: 'pending' | 'succeeded' | 'failed' | 'cancelled' | 'refunded';
  checkoutUrl: string;
  fawryReference: string;
  failureReason: string;
  createdAt: string;
}

export interface AdWalletTransactionRecord {
  id: string;
  txType: 'credit' | 'debit' | 'refund' | 'reservation' | 'release';
  amountCents: number;
  balanceAfterCents: number;
  escrowAfterCents: number;
  currency: AdCurrency;
  referenceType: string;
  referenceId: string;
  description: string;
  createdAt: string;
}

export interface AdInvoiceRecord {
  id: string;
  paymentIntentId: string | null;
  invoiceNumber: string;
  entryType: 'credit_topup' | 'campaign_spend' | 'refund';
  amountCents: number;
  subtotalCents: number;
  vatCents: number;
  taxId: string;
  currency: AdCurrency;
  paymentMethodLabel: string;
  campaignTitle: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  createdAt: string;
}

export interface AdAppealRecord {
  id: string;
  campaignId: string;
  appealReason: string;
  status: 'pending' | 'approved' | 'rejected';
  resolutionNote: string;
  createdAt: string;
}

export interface AdLeadRecord {
  id: string;
  campaignId: string;
  leadName: string;
  leadPhone: string;
  leadEmail: string;
  leadNote: string;
  status: string;
  createdAt: string;
}

export interface AudienceEstimateResult {
  totalPlatformProfiles: number;
  eligibleProfiles: number;
  consentingPersonalizedProfiles: number;
  requiresPersonalizationConsent: boolean;
}

export interface AnalyticsSummaryRollup {
  impressions: number;
  reach: number;
  clicks: number;
  leads: number;
  conversions: number;
  conversionValueCents: number;
  spentMicroUsd: number;
  spentNativeCents: number;
}

export interface AnalyticsDailyPoint {
  metricDate: string;
  impressions: number;
  reach: number;
  clicks: number;
  conversions: number;
  spentMicroUsd: number;
  spentNativeCents: number;
}

export interface AnalyticsBreakdownRow {
  segment: string;
  impressions: number;
  reach: number;
  clicks: number;
  conversions: number;
  conversionValueCents: number;
  spentMicroUsd: number;
  spentNativeCents: number;
}

export interface AdsAnalyticsReport {
  currency: AdCurrency;
  fxRate: number;
  current: AnalyticsSummaryRollup;
  previous: AnalyticsSummaryRollup;
  dailySeries: AnalyticsDailyPoint[];
  breakdowns: AnalyticsBreakdownRow[];
  opportunityScore: number;
  periodDays: number;
}

export interface AdsManagerBundle {
  accounts: AdAccountRecord[];
  account: AdAccountRecord;
  campaigns: AdCampaignRecord[];
  adSets: AdSetRecord[];
  creatives: AdCreativeRecord[];
  audiences: AdAudienceRecord[];
  pixels: AdPixelRecord[];
  pixelEvents: AdPixelEventRecord[];
  paymentMethods: AdPaymentMethodRecord[];
  paymentIntents: AdPaymentIntentRecord[];
  walletTransactions: AdWalletTransactionRecord[];
  invoices: AdInvoiceRecord[];
  appeals: AdAppealRecord[];
  leads: AdLeadRecord[];
  members: AdAccountMemberRecord[];
  invitations: AdAccountInvitationRecord[];
  auditLogs: AdAuditLogRecord[];
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

function fmtShortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return String(iso).slice(0, 10);
  }
}

function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('ar-EG', {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  } catch {
    return String(iso).slice(0, 16);
  }
}

function mapRawAdAccount(raw: Record<string, unknown>, currentUserId?: string): AdAccountRecord {
  const balanceCents = Number(raw.ad_balance_cents || 0);
  const escrowCents = Number(raw.escrow_reserved_cents || 0);
  const spendCapCents = Number(raw.spend_cap_cents || 0);
  const ownerId = String(raw.owner_user_id || '');
  const roleRaw = String(raw.my_role || (ownerId === currentUserId ? 'owner' : 'analyst'));
  const myRole: AdAccountRole =
    roleRaw === 'owner' || roleRaw === 'admin' || roleRaw === 'advertiser' || roleRaw === 'analyst'
      ? roleRaw
      : 'analyst';

  return {
    id: String(raw.id || ''),
    ownerUserId: ownerId,
    accountCode: String(raw.account_code || ''),
    businessName: String(raw.business_name || 'حساب إعلانات إيجي غرام'),
    countryCode: String(raw.country_code || 'EG'),
    currency: String(raw.currency || 'EGP').toUpperCase() === 'USD' ? 'USD' : 'EGP',
    timezone: String(raw.timezone || 'Africa/Cairo'),
    industry: String(raw.industry || 'general'),
    taxId: String(raw.tax_id || ''),
    businessAddress: String(raw.business_address || ''),
    websiteUrl: String(raw.website_url || ''),
    adBalanceCents: balanceCents,
    adBalanceMajor: +(balanceCents / 100).toFixed(2),
    escrowReservedCents: escrowCents,
    escrowReservedMajor: +(escrowCents / 100).toFixed(2),
    spendCapCents,
    spendCapMajor: +(spendCapCents / 100).toFixed(2),
    billingThresholdCents: Number(raw.billing_threshold_cents || 0),
    opportunityScore: Number(raw.opportunity_score || 0),
    status:
      raw.status === 'paused' || raw.status === 'restricted'
        ? raw.status
        : 'active',
    restrictionReason: String(raw.restriction_reason || ''),
    termsAcceptedAt: raw.terms_accepted_at ? String(raw.terms_accepted_at) : null,
    onboardingCompleted: Boolean(raw.onboarding_completed || raw.terms_accepted_at),
    myRole,
    isOwner: Boolean(raw.is_owner ?? ownerId === currentUserId),
    createdAt: fmtShortDate(raw.created_at ? String(raw.created_at) : null),
  };
}

export async function listMyAdAccountsCloud(userId?: string): Promise<AdAccountRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('list_my_ad_accounts');
  if (error || !Array.isArray(data)) return [];
  return (data as Record<string, unknown>[]).map((r) => mapRawAdAccount(r, userId));
}

export async function createNewAdAccountCloud(payload: {
  businessName: string;
  countryCode: string;
  currency: AdCurrency;
  timezone: string;
  industry: string;
  taxId?: string;
  acceptTerms: boolean;
}): Promise<{ account?: AdAccountRecord; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('create_new_ad_account', {
    p_business_name: payload.businessName.trim(),
    p_country_code: payload.countryCode.trim().toUpperCase() || 'EG',
    p_currency: payload.currency,
    p_timezone: payload.timezone || 'Africa/Cairo',
    p_industry: payload.industry || 'general',
    p_tax_id: (payload.taxId || '').trim(),
    p_accept_terms: payload.acceptTerms,
  });
  if (error || !data) return { error: error?.message || 'تعذر إنشاء الحساب الإعلاني' };
  return {
    account: mapRawAdAccount({ ...(data as unknown as Record<string, unknown>), my_role: 'owner', is_owner: true }),
  };
}

export async function updateAdAccountBusinessProfileCloud(
  adAccountId: string,
  payload: {
    businessName: string;
    countryCode: string;
    currency: AdCurrency;
    timezone: string;
    industry: string;
    taxId: string;
    businessAddress: string;
    websiteUrl: string;
    spendCapMajor: number;
    acceptTerms?: boolean;
  }
): Promise<{ account?: AdAccountRecord; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const spendCapCents =
    payload.spendCapMajor > 0 ? Math.max(1000, Math.round(payload.spendCapMajor * 100)) : 0;

  const { data, error } = await supabase.rpc('update_ad_account_business_profile', {
    p_ad_account_id: adAccountId,
    p_business_name: payload.businessName.trim(),
    p_country_code: payload.countryCode.trim().toUpperCase() || 'EG',
    p_currency: payload.currency,
    p_timezone: payload.timezone,
    p_industry: payload.industry,
    p_tax_id: payload.taxId.trim(),
    p_business_address: payload.businessAddress.trim(),
    p_website_url: payload.websiteUrl.trim(),
    p_spend_cap_cents: spendCapCents,
    p_accept_terms: Boolean(payload.acceptTerms),
  });
  if (error || !data) return { error: error?.message || 'تعذر حفظ إعدادات النشاط التجاري' };
  return { account: mapRawAdAccount(data as unknown as Record<string, unknown>) };
}

export async function acceptAdAccountTermsCloud(
  adAccountId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { error } = await supabase.rpc('accept_ad_account_terms', {
    p_ad_account_id: adAccountId,
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function inviteAdAccountMemberCloud(payload: {
  adAccountId: string;
  identifier: string;
  role: 'admin' | 'advertiser' | 'analyst';
}): Promise<{
  ok: boolean;
  inviteToken?: string;
  directAssigned?: boolean;
  error?: string;
}> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('invite_or_assign_ad_account_member', {
    p_ad_account_id: payload.adAccountId,
    p_identifier: payload.identifier.trim(),
    p_role: payload.role,
  });
  if (error) return { ok: false, error: error.message };
  const res = data as {
    ok?: boolean;
    invite_token?: string;
    direct_assigned?: boolean;
  } | null;
  return {
    ok: Boolean(res?.ok),
    inviteToken: res?.invite_token,
    directAssigned: Boolean(res?.direct_assigned),
  };
}

export async function acceptAdAccountInvitationCloud(
  inviteToken: string
): Promise<{ ok: boolean; adAccountId?: string; role?: string; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('accept_ad_account_invitation', {
    p_invite_token: inviteToken.trim(),
  });
  if (error) return { ok: false, error: error.message };
  const res = data as { ok?: boolean; ad_account_id?: string; role?: string } | null;
  return {
    ok: Boolean(res?.ok),
    adAccountId: res?.ad_account_id,
    role: res?.role,
  };
}

export async function removeAdAccountMemberCloud(
  adAccountId: string,
  memberUserId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { error } = await supabase.rpc('remove_ad_account_member', {
    p_ad_account_id: adAccountId,
    p_member_user_id: memberUserId,
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function fetchAdsManagerBundle(
  userId: string,
  defaultBusinessName: string,
  selectedAccountId?: string
): Promise<AdsManagerBundle | null> {
  if (!supabase) return null;

  let accounts = await listMyAdAccountsCloud(userId);
  if (accounts.length === 0) {
    const { data: ensured } = await supabase.rpc('ensure_my_ad_account', {
      p_business_name: defaultBusinessName || 'حساب إعلانات إيجي غرام',
    });
    if (!ensured) return null;
    accounts = await listMyAdAccountsCloud(userId);
    if (accounts.length === 0) {
      accounts = [mapRawAdAccount(ensured as unknown as Record<string, unknown>, userId)];
    }
  }

  const account =
    (selectedAccountId ? accounts.find((a) => a.id === selectedAccountId) : undefined) ||
    accounts[0];
  if (!account) return null;

  const accId = account.id;

  const [
    campsRes,
    setsRes,
    creativesRes,
    audRes,
    pixRes,
    pixEvRes,
    pmRes,
    intentsRes,
    txRes,
    invRes,
    appealsRes,
    memRes,
    invitRes,
    auditRes,
  ] = await Promise.all([
    supabase
      .from('ad_campaigns')
      .select('*')
      .eq('ad_account_id', accId)
      .order('created_at', { ascending: false })
      .limit(150),
    supabase
      .from('ad_sets')
      .select('*')
      .eq('ad_account_id', accId)
      .order('created_at', { ascending: false })
      .limit(150),
    supabase
      .from('ad_creatives')
      .select('*')
      .eq('ad_account_id', accId)
      .order('created_at', { ascending: false })
      .limit(200),
    supabase
      .from('ad_audiences')
      .select('*')
      .eq('ad_account_id', accId)
      .order('created_at', { ascending: false })
      .limit(60),
    supabase
      .from('ad_pixels')
      .select('*')
      .eq('ad_account_id', accId)
      .order('created_at', { ascending: false })
      .limit(25),
    supabase
      .from('ad_pixel_events')
      .select('*')
      .eq('ad_account_id', accId)
      .order('created_at', { ascending: false })
      .limit(60),
    supabase
      .from('ad_payment_methods')
      .select('*')
      .eq('ad_account_id', accId)
      .neq('status', 'removed')
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('ad_payment_intents')
      .select('*')
      .eq('ad_account_id', accId)
      .order('created_at', { ascending: false })
      .limit(40),
    supabase
      .from('ad_wallet_transactions')
      .select('*')
      .eq('ad_account_id', accId)
      .order('created_at', { ascending: false })
      .limit(80),
    supabase
      .from('ad_invoices')
      .select('*')
      .eq('ad_account_id', accId)
      .order('created_at', { ascending: false })
      .limit(60),
    supabase
      .from('ad_appeals')
      .select('*')
      .eq('ad_account_id', accId)
      .order('created_at', { ascending: false })
      .limit(30),
    supabase
      .from('ad_account_members')
      .select('*')
      .eq('ad_account_id', accId)
      .eq('status', 'active')
      .order('created_at', { ascending: true }),
    supabase
      .from('ad_account_invitations')
      .select('*')
      .eq('ad_account_id', accId)
      .order('created_at', { ascending: false })
      .limit(30),
    supabase
      .from('ad_audit_logs')
      .select('*')
      .eq('ad_account_id', accId)
      .order('created_at', { ascending: false })
      .limit(60),
  ]);

  const campaigns: AdCampaignRecord[] = (campsRes.data || []).map((c) => {
    const budgetCents = Number(c.budget_cents || 0);
    const escrowCents = Number(c.escrow_reserved_cents || 0);
    const spentCents = Number(c.spent_cents || 0);
    return {
      id: c.id,
      adAccountId: c.ad_account_id || accId,
      advertiserUserId: c.advertiser_user_id,
      advertiserType: c.advertiser_type === 'profile' ? 'profile' : 'page',
      advertiserId: c.advertiser_id,
      advertiserName: c.advertiser_name,
      advertiserHandle: c.advertiser_handle,
      advertiserAvatar: c.advertiser_avatar || '',
      title: c.title,
      adText: c.ad_text,
      imageUrl: c.image_url || '',
      brandDomain: c.brand_domain || 'egygram.com',
      ctaLabel: c.cta_label || 'اكتشف المزيد',
      campaignGoal: (c.campaign_goal as AdObjective) || 'traffic',
      budgetType: c.budget_type === 'daily' ? 'daily' : 'lifetime',
      budgetStrategy: c.budget_strategy === 'cbo' ? 'cbo' : 'abo',
      bidStrategy:
        (c.bid_strategy as AdCampaignRecord['bidStrategy']) || 'auto_lowest_cost',
      budgetCents,
      budgetMajor: +(budgetCents / 100).toFixed(2),
      escrowReservedCents: escrowCents,
      escrowReservedMajor: +(escrowCents / 100).toFixed(2),
      spentCents,
      spentMajor: +(spentCents / 100).toFixed(2),
      spentMicroUsd: Number(c.spent_micro_usd || 0),
      impressions: Number(c.human_views_count || 0),
      reach: Number(c.reach_count || 0),
      clicks: Number(c.clicks_count || 0),
      leads: Number(c.leads_count || 0),
      conversions: Number(c.conversions_count || 0),
      conversionValueCents: Number(c.conversions_value_cents || 0),
      targetCountries: c.target_countries || ['EG'],
      ageRange: c.age_range || '18-55',
      genderTarget: (c.gender_target as 'all' | 'male' | 'female') || 'all',
      placements: c.placements || ['feed'],
      destinationUrl: c.destination_url || '',
      leadFormTitle: c.lead_form_title || '',
      attributionSetting:
        c.attribution_setting || 'النقر خلال 7 أيام أو العرض خلال يوم',
      status: (c.status as AdLifecycleStatus) || 'draft',
      policyFlags: c.policy_flags || [],
      rejectionReason: c.rejection_reason || '',
      moderationNotes: c.moderation_notes || '',
      startAt: c.start_at,
      endAt: c.end_at,
      reviewedAt: c.reviewed_at,
      postId: c.post_id,
      createdAt: fmtShortDate(c.created_at),
      createdAtIso: c.created_at,
    };
  });

  const campaignIds = campaigns.map((c) => c.id);
  const leadsRes =
    campaignIds.length > 0
      ? await supabase
          .from('ad_leads')
          .select('*')
          .in('campaign_id', campaignIds)
          .order('created_at', { ascending: false })
          .limit(80)
      : { data: [] };

  const memberUserIds = Array.from(
    new Set((memRes.data || []).map((m) => m.user_id))
  );
  const memberProfilesMap = new Map<
    string,
    { full_name: string; handle: string; avatar_url: string | null }
  >();
  if (memberUserIds.length > 0) {
    const { data: profs } = await supabase
      .from('profiles')
      .select('id, full_name, handle, avatar_url')
      .in('id', memberUserIds);
    for (const p of profs || []) {
      memberProfilesMap.set(p.id, p);
    }
  }

  const adSets: AdSetRecord[] = (setsRes.data || []).map((r) => {
    const bCents = Number(r.budget_cents || 0);
    const sCents = Number(r.spent_cents || 0);
    return {
      id: r.id,
      campaignId: r.campaign_id,
      audienceId: r.audience_id ?? undefined,
      name: r.name,
      status: (r.status as AdLifecycleStatus) || 'draft',
      deliveryNote: r.delivery_note || '',
      budgetType: (r.budget_type as AdSetRecord['budgetType']) || 'lifetime',
      budgetCents: bCents,
      budgetMajor: +(bCents / 100).toFixed(2),
      spentCents: sCents,
      spentMajor: +(sCents / 100).toFixed(2),
      spentMicroUsd: Number(r.spent_micro_usd || 0),
      bidStrategy: r.bid_strategy || 'auto_lowest_cost',
      attributionSetting:
        r.attribution_setting || 'النقر خلال 7 أيام أو العرض خلال يوم',
      countries: r.countries || ['EG'],
      cities: r.cities || [],
      excludedCountries: r.excluded_countries || [],
      excludedAudienceIds: r.excluded_audience_ids || [],
      ageMin: Number(r.age_min || 18),
      ageMax: Number(r.age_max || 55),
      ageRange: r.age_range || `${r.age_min || 18}-${r.age_max || 55}`,
      gender: (r.gender as AdSetRecord['gender']) || 'all',
      interests: r.interests || 'عام',
      placements: r.placements || ['feed'],
      deviceTypes: r.device_types || ['mobile', 'desktop'],
      frequencyCapCount: Number(r.frequency_cap_count || 3),
      frequencyCapWindowHours: Number(r.frequency_cap_window_hours || 24),
      scheduleStart: r.schedule_start,
      scheduleEnd: r.schedule_end,
      impressions: Number(r.impressions_count || 0),
      reach: Number(r.reach_count || 0),
      clicks: Number(r.clicks_count || 0),
      conversions: Number(r.conversions_count || 0),
      conversionValueCents: Number(r.conversions_value_cents || 0),
      resultsCount: Number(r.results_count || 0),
      createdAt: fmtShortDate(r.created_at),
    };
  });

  const creatives: AdCreativeRecord[] = (creativesRes.data || []).map((r) => {
    const sCents = Number(r.spent_cents || 0);
    return {
      id: r.id,
      campaignId: r.campaign_id,
      adSetId: r.ad_set_id,
      pixelId: r.pixel_id ?? undefined,
      existingPostId: r.existing_post_id ?? undefined,
      name: r.name,
      status: (r.status as AdLifecycleStatus) || 'draft',
      deliveryNote: r.delivery_note || '',
      format: (r.format as AdCreativeRecord['format']) || 'single_image',
      identityName: r.identity_name || '',
      identityHandle: r.identity_handle || '',
      identityAvatar: r.identity_avatar || '',
      primaryText: r.primary_text || '',
      headline: r.headline || '',
      description: r.description || '',
      mediaUrl: r.media_url || '',
      mediaUrls: r.media_urls || (r.media_url ? [r.media_url] : []),
      carouselCards: Array.isArray(r.carousel_cards)
        ? (r.carousel_cards as unknown as CarouselCardItem[])
        : [],
      ctaLabel: r.cta_label || 'اكتشف المزيد',
      destinationUrl: r.destination_url || '',
      leadFormTitle: r.lead_form_title || '',
      policyFlags: r.policy_flags || [],
      impressions: Number(r.impressions_count || 0),
      reach: Number(r.reach_count || 0),
      clicks: Number(r.clicks_count || 0),
      conversions: Number(r.conversions_count || 0),
      conversionValueCents: Number(r.conversions_value_cents || 0),
      resultsCount: Number(r.results_count || 0),
      spentCents: sCents,
      spentMajor: +(sCents / 100).toFixed(2),
      spentMicroUsd: Number(r.spent_micro_usd || 0),
      createdAt: fmtShortDate(r.created_at),
    };
  });

  const audiences: AdAudienceRecord[] = (audRes.data || []).map((r) => ({
    id: r.id,
    name: r.name,
    audienceType: (r.audience_type as AdAudienceRecord['audienceType']) || 'saved',
    countries: r.countries || ['EG'],
    cities: r.cities || [],
    excludedCountries: r.excluded_countries || [],
    deviceTypes: r.device_types || ['mobile', 'desktop'],
    ageMin: Math.max(18, Number(r.age_min || 18)),
    ageMax: Number(r.age_max || 55),
    gender: (r.gender as AdAudienceRecord['gender']) || 'all',
    interests: r.interests || [],
    estimatedSize: Number(r.estimated_size || 0),
    createdAt: fmtShortDate(r.created_at),
  }));

  const pixels: AdPixelRecord[] = (pixRes.data || []).map((r) => ({
    id: r.id,
    pixelCode: r.pixel_code,
    name: r.name,
    domain: r.domain || '',
    status: r.status === 'inactive' ? 'inactive' : 'active',
    requireConsent: Boolean(r.require_consent),
    eventsCount: Number(r.events_count || 0),
    lastEventAt: r.last_event_at ? fmtDateTime(r.last_event_at) : undefined,
    createdAt: fmtShortDate(r.created_at),
  }));

  const pixelEvents: AdPixelEventRecord[] = (pixEvRes.data || []).map((ev) => ({
    id: ev.id,
    pixelId: ev.pixel_id,
    eventName: ev.event_name,
    eventId: ev.event_id,
    egclid: ev.egclid,
    attributedCampaignId: ev.attributed_campaign_id,
    valueCents: Number(ev.value_cents || 0),
    currency: ev.currency || 'EGP',
    pageUrl: ev.page_url || '',
    domain: ev.domain || '',
    consentGranted: Boolean(ev.consent_granted),
    source: ev.source || 'browser',
    createdAt: fmtDateTime(ev.created_at),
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
    gatewayProvider:
      (r.gateway_provider as AdPaymentMethodRecord['gatewayProvider']) || 'paymob',
    isDefault: Boolean(r.is_default),
    status: (r.status as AdPaymentMethodRecord['status']) || 'verified',
    createdAt: fmtShortDate(r.created_at),
  }));

  const paymentIntents: AdPaymentIntentRecord[] = (intentsRes.data || []).map((pi) => ({
    id: pi.id,
    provider: (pi.provider as AdPaymentIntentRecord['provider']) || 'sandbox',
    amountCents: Number(pi.amount_cents || 0),
    currency: pi.currency === 'USD' ? 'USD' : 'EGP',
    usdEquivalentCents: Number(pi.usd_equivalent_cents || 0),
    status:
      pi.status === 'succeeded' || pi.status === 'failed' || pi.status === 'refunded'
        ? pi.status
        : 'pending',
    checkoutUrl: pi.checkout_url || '',
    fawryReference: pi.fawry_reference_code || '',
    failureReason: pi.failure_reason || '',
    createdAt: fmtDateTime(pi.created_at),
  }));

  const txPriority: Record<string, number> = {
    release: 4,
    refund: 3,
    debit: 2,
    reservation: 1,
    credit: 0,
  };
  const sortedRawTxs = [...(txRes.data || [])].sort((a, b) => {
    const timeDiff = Date.parse(b.created_at) - Date.parse(a.created_at);
    if (timeDiff !== 0) return timeDiff;
    return (txPriority[b.tx_type] ?? 0) - (txPriority[a.tx_type] ?? 0);
  });

  const walletTransactions: AdWalletTransactionRecord[] = sortedRawTxs.map((t) => ({
    id: t.id,
    txType: t.tx_type as AdWalletTransactionRecord['txType'],
    amountCents: Number(t.amount_cents || 0),
    balanceAfterCents: Number(t.balance_after_cents || 0),
    escrowAfterCents: Number(t.escrow_after_cents || 0),
    currency: t.currency === 'USD' ? 'USD' : 'EGP',
    referenceType: t.reference_type,
    referenceId: t.reference_id,
    description: t.description || '',
    createdAt: fmtDateTime(t.created_at),
  }));

  const invoices: AdInvoiceRecord[] = (invRes.data || []).map((r) => ({
    id: r.id,
    paymentIntentId: r.payment_intent_id,
    invoiceNumber: r.invoice_number,
    entryType: (r.entry_type as AdInvoiceRecord['entryType']) || 'credit_topup',
    amountCents: Number(r.amount_cents || 0),
    subtotalCents: Number(r.subtotal_cents || r.amount_cents || 0),
    vatCents: Number(r.vat_cents || 0),
    taxId: r.tax_id || '',
    currency: r.currency === 'USD' ? 'USD' : 'EGP',
    paymentMethodLabel: r.payment_method_label || '',
    campaignTitle: r.campaign_title || '',
    status: (r.status as AdInvoiceRecord['status']) || 'paid',
    createdAt: fmtShortDate(r.created_at),
  }));

  const appeals: AdAppealRecord[] = (appealsRes.data || []).map((a) => ({
    id: a.id,
    campaignId: a.campaign_id,
    appealReason: a.appeal_reason,
    status: (a.status as AdAppealRecord['status']) || 'pending',
    resolutionNote: a.reviewer_note || '',
    createdAt: fmtDateTime(a.created_at),
  }));

  const leads: AdLeadRecord[] = (leadsRes.data || []).map((l) => ({
    id: l.id,
    campaignId: l.campaign_id,
    leadName: l.lead_name,
    leadPhone: l.lead_phone,
    leadEmail: l.lead_email || '',
    leadNote: l.lead_note || '',
    status: l.status || 'new',
    createdAt: fmtDateTime(l.created_at),
  }));

  const members: AdAccountMemberRecord[] = (memRes.data || []).map((m) => {
    const prof = memberProfilesMap.get(m.user_id);
    return {
      id: m.id,
      userId: m.user_id,
      fullName: prof?.full_name || 'عضو فريق',
      handle: prof?.handle || 'member',
      avatarUrl: prof?.avatar_url || '',
      role: (m.role as AdAccountRole) || 'analyst',
      status: m.status === 'revoked' ? 'revoked' : 'active',
      createdAt: fmtShortDate(m.created_at),
    };
  });

  const invitations: AdAccountInvitationRecord[] = (invitRes.data || []).map((inv) => ({
    id: inv.id,
    inviteeIdentifier: inv.invitee_identifier,
    role: (inv.role as Exclude<AdAccountRole, 'owner'>) || 'analyst',
    inviteToken: inv.invite_token,
    status: (inv.status as AdAccountInvitationRecord['status']) || 'pending',
    expiresAt: fmtShortDate(inv.expires_at),
    createdAt: fmtDateTime(inv.created_at),
  }));

  const auditLogs: AdAuditLogRecord[] = (auditRes.data || []).map((al) => ({
    id: al.id,
    actorUserId: al.actor_user_id,
    actorRole: al.actor_role,
    action: al.action,
    entityType: al.entity_type,
    entityId: al.entity_id,
    metadata:
      al.metadata && typeof al.metadata === 'object' && !Array.isArray(al.metadata)
        ? (al.metadata as Record<string, unknown>)
        : {},
    createdAt: fmtDateTime(al.created_at),
  }));

  return {
    accounts,
    account,
    campaigns,
    adSets,
    creatives,
    audiences,
    pixels,
    pixelEvents,
    paymentMethods,
    paymentIntents,
    walletTransactions,
    invoices,
    appeals,
    leads,
    members,
    invitations,
    auditLogs,
  };
}

export async function upsertCampaignHierarchyCloud(payload: {
  adAccountId: string;
  campaignId?: string;
  adSetId?: string;
  creativeId?: string;
  submitForReview: boolean;
  advertiserType: 'profile' | 'page';
  advertiserId: string;
  advertiserName: string;
  advertiserHandle: string;
  advertiserAvatar: string;
  title: string;
  adSetName: string;
  adName: string;
  adText: string;
  headline: string;
  description: string;
  imageUrl: string;
  mediaUrls?: string[];
  carouselCards?: CarouselCardItem[];
  format: 'single_image' | 'video' | 'carousel';
  brandDomain: string;
  ctaLabel: string;
  campaignGoal: AdObjective;
  budgetType: 'daily' | 'lifetime';
  budgetStrategy: 'abo' | 'cbo';
  bidStrategy: 'auto_lowest_cost' | 'cost_cap' | 'bid_cap';
  budgetCents: number;
  countries: string[];
  cities: string[];
  excludedCountries: string[];
  excludedAudienceIds?: string[];
  ageMin: number;
  ageMax: number;
  gender: 'all' | 'male' | 'female';
  interests: string;
  placements: string[];
  devices: string[];
  frequencyCapCount: number;
  frequencyCapHours: number;
  destinationUrl: string;
  leadFormTitle?: string;
  attributionSetting?: string;
  startAt?: string;
  endAt?: string | null;
  pixelId?: string;
  audienceId?: string;
  existingPostId?: string;
}): Promise<{
  ok: boolean;
  campaignId?: string;
  adSetId?: string;
  creativeId?: string;
  status?: AdLifecycleStatus;
  policyFlags?: string[];
  error?: string;
}> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };

  const { data, error } = await supabase.rpc('upsert_ad_campaign_hierarchy', {
    p_payload: {
      adAccountId: payload.adAccountId,
      campaignId: payload.campaignId || '',
      adSetId: payload.adSetId || '',
      creativeId: payload.creativeId || '',
      submitForReview: payload.submitForReview,
      advertiserType: payload.advertiserType,
      advertiserId: payload.advertiserId,
      advertiserName: payload.advertiserName,
      advertiserHandle: payload.advertiserHandle,
      advertiserAvatar: payload.advertiserAvatar,
      title: payload.title,
      adSetName: payload.adSetName,
      adName: payload.adName,
      adText: payload.adText,
      headline: payload.headline,
      description: payload.description,
      imageUrl: payload.imageUrl,
      mediaUrls: payload.mediaUrls || (payload.imageUrl ? [payload.imageUrl] : []),
      carouselCards: (payload.carouselCards || []) as unknown as {
        [key: string]: string | undefined;
      }[],
      format: payload.format,
      brandDomain: payload.brandDomain,
      ctaLabel: payload.ctaLabel,
      campaignGoal: payload.campaignGoal,
      budgetType: payload.budgetType,
      budgetStrategy: payload.budgetStrategy,
      bidStrategy: payload.bidStrategy,
      budgetCents: Math.max(1000, Math.round(payload.budgetCents)),
      countries: payload.countries,
      cities: payload.cities,
      excludedCountries: payload.excludedCountries,
      excludedAudienceIds: payload.excludedAudienceIds || [],
      ageMin: Math.max(18, payload.ageMin),
      ageMax: Math.max(18, payload.ageMax),
      gender: payload.gender,
      interests: payload.interests,
      placements: payload.placements,
      devices: payload.devices,
      frequencyCapCount: payload.frequencyCapCount,
      frequencyCapHours: payload.frequencyCapHours,
      destinationUrl: payload.destinationUrl,
      leadFormTitle: payload.leadFormTitle || '',
      attributionSetting:
        payload.attributionSetting || 'النقر خلال 7 أيام أو العرض خلال يوم',
      startAt: payload.startAt || new Date().toISOString(),
      endAt: payload.endAt || '',
      pixelId: payload.pixelId || '',
      audienceId: payload.audienceId || '',
      existingPostId: payload.existingPostId || '',
    },
  });

  if (error) return { ok: false, error: error.message };
  const res = data as {
    ok?: boolean;
    campaign_id?: string;
    ad_set_id?: string;
    creative_id?: string;
    status?: AdLifecycleStatus;
    policy_flags?: string[];
  } | null;

  return {
    ok: Boolean(res?.ok),
    campaignId: res?.campaign_id,
    adSetId: res?.ad_set_id,
    creativeId: res?.creative_id,
    status: res?.status,
    policyFlags: res?.policy_flags || [],
  };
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

export async function toggleCampaignPauseCloud(
  campaignId: string,
  paused: boolean
): Promise<{ ok: boolean; status?: string; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('toggle_ad_campaign_pause', {
    p_campaign_id: campaignId,
    p_paused: paused,
  });
  if (error) return { ok: false, error: error.message };
  const res = data as { ok?: boolean; status?: string } | null;
  return { ok: Boolean(res?.ok), status: res?.status };
}

export async function stopAndRefundCampaignCloud(
  campaignId: string,
  targetStatus: 'completed' | 'archived' | 'paused' = 'completed'
): Promise<{
  ok: boolean;
  refundedCents?: number;
  newBalanceCents?: number;
  currency?: string;
  error?: string;
}> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('stop_campaign_and_refund_escrow', {
    p_campaign_id: campaignId,
    p_target_status: targetStatus,
  });
  if (error) return { ok: false, error: error.message };
  const res = data as {
    ok?: boolean;
    refunded_cents?: number;
    new_ad_balance_cents?: number;
    currency?: string;
  } | null;
  return {
    ok: Boolean(res?.ok),
    refundedCents: Number(res?.refunded_cents || 0),
    newBalanceCents: Number(res?.new_ad_balance_cents || 0),
    currency: res?.currency,
  };
}

export async function archiveUnfundedDraftCampaignCloud(
  campaignId: string
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { error } = await supabase.rpc('delete_draft_ad_campaign', {
    p_campaign_id: campaignId,
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function submitCampaignAppealCloud(
  campaignId: string,
  appealReason: string
): Promise<{ ok: boolean; appealId?: string; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };
  const { data, error } = await supabase.rpc('submit_ad_campaign_appeal', {
    p_campaign_id: campaignId,
    p_appeal_reason: appealReason.trim(),
  });
  if (error) return { ok: false, error: error.message };
  const res = data as { ok?: boolean; appeal_id?: string } | null;
  return { ok: Boolean(res?.ok), appealId: res?.appeal_id };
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
  const { error } = await supabase
    .from('ad_creatives')
    .update({ status: nextStatus })
    .eq('id', id);
  return !error;
}

export async function estimateTargetAudienceCloud(params: {
  countries: string[];
  cities: string[];
  ageMin: number;
  ageMax: number;
  gender: 'all' | 'male' | 'female';
}): Promise<AudienceEstimateResult | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('estimate_target_audience_size', {
    p_countries: params.countries,
    p_cities: params.cities,
    p_age_min: Math.max(18, params.ageMin),
    p_age_max: Math.max(18, params.ageMax),
    p_gender: params.gender,
  });
  if (error || !data) return null;
  const r = data as Record<string, unknown>;
  return {
    totalPlatformProfiles: Number(r.total_platform_profiles || 0),
    eligibleProfiles: Number(r.eligible_profiles || 0),
    consentingPersonalizedProfiles: Number(r.consenting_personalized_profiles || 0),
    requiresPersonalizationConsent: Boolean(r.requires_personalization_consent),
  };
}

export async function createAudienceCloud(payload: {
  ownerUserId: string;
  adAccountId: string;
  name: string;
  audienceType: 'saved' | 'custom' | 'lookalike';
  countries: string[];
  cities: string[];
  excludedCountries?: string[];
  deviceTypes?: string[];
  ageMin: number;
  ageMax: number;
  gender: 'all' | 'male' | 'female';
  interests: string[];
  estimatedSize: number;
}): Promise<{ audience?: AdAudienceRecord; error?: string }> {
  if (!supabase) return { error: 'Supabase not configured' };
  const safeAgeMin = Math.max(18, payload.ageMin);
  const safeAgeMax = Math.max(safeAgeMin, payload.ageMax);

  const { data, error } = await supabase
    .from('ad_audiences')
    .insert({
      owner_user_id: payload.ownerUserId,
      ad_account_id: payload.adAccountId,
      name: payload.name.trim(),
      audience_type: payload.audienceType,
      countries: payload.countries,
      cities: payload.cities,
      excluded_countries: payload.excludedCountries || [],
      device_types: payload.deviceTypes || ['mobile', 'desktop'],
      age_min: safeAgeMin,
      age_max: safeAgeMax,
      gender: payload.gender,
      interests: payload.interests,
      estimated_size: Math.max(0, payload.estimatedSize),
    })
    .select('*')
    .single();
  if (error || !data) return { error: error?.message || 'تعذر حفظ الجمهور' };
  return {
    audience: {
      id: data.id,
      name: data.name,
      audienceType: data.audience_type as AdAudienceRecord['audienceType'],
      countries: data.countries || ['EG'],
      cities: data.cities || [],
      excludedCountries: data.excluded_countries || [],
      deviceTypes: data.device_types || ['mobile', 'desktop'],
      ageMin: Number(data.age_min || 18),
      ageMax: Number(data.age_max || 55),
      gender: data.gender as AdAudienceRecord['gender'],
      interests: data.interests || [],
      estimatedSize: Number(data.estimated_size || 0),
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
  requireConsent?: boolean;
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
      domain: payload.domain.trim().toLowerCase(),
      require_consent: Boolean(payload.requireConsent),
      status: 'active',
    })
    .select('*')
    .single();
  if (error || !data) return { error: error?.message || 'تعذر إنشاء البكسل' };
  return {
    pixel: {
      id: data.id,
      pixelCode: data.pixel_code,
      name: data.name,
      domain: data.domain || '',
      status: 'active',
      requireConsent: Boolean(data.require_consent),
      eventsCount: 0,
      createdAt: fmtShortDate(data.created_at),
    },
  };
}

export async function updatePixelConsentModeCloud(
  pixelId: string,
  requireConsent: boolean
): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from('ad_pixels')
    .update({ require_consent: requireConsent })
    .eq('id', pixelId);
  return !error;
}

export async function sendLivePixelDiagnosticEvent(params: {
  pixelCode: string;
  eventName: 'PageView' | 'ViewContent' | 'Lead' | 'AddToCart' | 'Purchase' | string;
  eventId?: string;
  egclid?: string | null;
  valueCents?: number;
  currency?: AdCurrency;
  pageUrl?: string;
  consentGranted?: boolean;
}): Promise<{
  ok: boolean;
  deduplicated?: boolean;
  reason?: string;
  attributedCampaignId?: string | null;
  conversionCounted?: boolean;
  error?: string;
}> {
  if (!SUPABASE_URL) return { ok: false, error: 'Supabase URL missing' };
  const eventId =
    params.eventId ||
    `diag_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/pixel-ingest`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({
        pixelCode: params.pixelCode,
        eventName: params.eventName,
        eventId,
        egclid: params.egclid || null,
        valueCents: params.valueCents ?? 0,
        currency: params.currency || 'EGP',
        pageUrl: params.pageUrl || 'https://egygram.com/ads/manager',
        consentGranted: params.consentGranted !== false,
        source: 'diagnostic_test',
      }),
    });

    const json = (await res.json()) as {
      ok?: boolean;
      deduplicated?: boolean;
      reason?: string;
      attributed_campaign_id?: string | null;
      conversion_counted?: boolean;
      error?: string;
    };

    return {
      ok: Boolean(json.ok),
      deduplicated: Boolean(json.deduplicated),
      reason: json.reason,
      attributedCampaignId: json.attributed_campaign_id ?? null,
      conversionCounted: Boolean(json.conversion_counted),
      error: json.error,
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

export interface BillingGatewayConfig {
  kashierConfigured: boolean;
  kashierMode: 'live' | 'test';
  kashierDirectS2sEnabled: boolean;
  paypalConfigured: boolean;
  paypalEnv: 'live' | 'sandbox';
  paypalClientId: string;
  sandboxAvailable: boolean;
}

export async function fetchBillingGatewayConfigCloud(): Promise<BillingGatewayConfig> {
  if (!SUPABASE_URL) {
    return {
      kashierConfigured: false,
      kashierMode: 'test',
      kashierDirectS2sEnabled: false,
      paypalConfigured: false,
      paypalEnv: 'sandbox',
      paypalClientId: '',
      sandboxAvailable: true,
    };
  }
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/ads-billing?action=config`, {
      method: 'GET',
      headers: { apikey: SUPABASE_ANON_KEY },
    });
    const json = (await res.json()) as {
      kashierConfigured?: boolean;
      kashierMode?: 'live' | 'test';
      kashierDirectS2sEnabled?: boolean;
      paypalConfigured?: boolean;
      paypalEnv?: 'live' | 'sandbox';
      paypalClientId?: string;
      sandboxAvailable?: boolean;
    };
    return {
      kashierConfigured: Boolean(json.kashierConfigured),
      kashierMode: json.kashierMode === 'live' ? 'live' : 'test',
      kashierDirectS2sEnabled: Boolean(json.kashierDirectS2sEnabled),
      paypalConfigured: Boolean(json.paypalConfigured),
      paypalEnv: json.paypalEnv === 'live' ? 'live' : 'sandbox',
      paypalClientId: String(json.paypalClientId || ''),
      sandboxAvailable: json.sandboxAvailable !== false,
    };
  } catch {
    return {
      kashierConfigured: false,
      kashierMode: 'test',
      kashierDirectS2sEnabled: false,
      paypalConfigured: false,
      paypalEnv: 'sandbox',
      paypalClientId: '',
      sandboxAvailable: true,
    };
  }
}

export async function createAdPaymentIntentCloud(params: {
  adAccountId: string;
  amountCents: number;
  paymentMethod: 'kashier_card' | 'kashier_wallet' | 'paypal' | 'sandbox';
  saveCard?: boolean;
  idempotencyKey?: string;
  allowSandboxFallback?: boolean;
}): Promise<{
  ok: boolean;
  mode?: 'kashier_inline' | 'paypal_inline' | 'sandbox';
  embedMode?:
    | 'inline_iframe'
    | 'direct_s2s'
    | 'paypal_sdk_buttons'
    | 'paypal_overlay'
    | 'instant_sandbox';
  kashierConfigured?: boolean;
  paypalConfigured?: boolean;
  paypalClientId?: string;
  intentId?: string;
  paypalOrderId?: string;
  embedUrl?: string;
  checkoutUrl?: string;
  usdEquivalentCents?: number;
  code?: string;
  error?: string;
}> {
  if (!supabase || !SUPABASE_URL) return { ok: false, error: 'Supabase not configured' };

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) return { ok: false, error: 'يرجى تسجيل الدخول لإتمام شحن المحفظة الإعلانية' };

  const idem =
    params.idempotencyKey ||
    `topup_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;

  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/ads-billing?action=create_intent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`,
        'x-idempotency-key': idem,
      },
      body: JSON.stringify({
        adAccountId: params.adAccountId,
        amountCents: Math.round(params.amountCents),
        paymentMethod: params.paymentMethod,
        saveCard: Boolean(params.saveCard),
        idempotencyKey: idem,
        allowSandboxFallback: Boolean(params.allowSandboxFallback),
        returnUrl:
          typeof window !== 'undefined'
            ? window.location.origin + window.location.pathname
            : 'https://adsmanager.egygram.com/',
      }),
    });

    const json = (await res.json()) as {
      ok?: boolean;
      mode?: 'kashier_inline' | 'paypal_inline' | 'sandbox';
      embedMode?:
        | 'inline_iframe'
        | 'direct_s2s'
        | 'paypal_sdk_buttons'
        | 'paypal_overlay'
        | 'instant_sandbox';
      kashierConfigured?: boolean;
      paypalConfigured?: boolean;
      paypalClientId?: string;
      intentId?: string;
      paypalOrderId?: string;
      intent?: { id?: string };
      embedUrl?: string;
      checkoutUrl?: string;
      usdEquivalentCents?: number;
      code?: string;
      error?: string;
    };

    return {
      ok: Boolean(json.ok),
      mode: json.mode,
      embedMode: json.embedMode,
      kashierConfigured: Boolean(json.kashierConfigured),
      paypalConfigured: Boolean(json.paypalConfigured),
      paypalClientId: json.paypalClientId,
      intentId: json.intentId || json.intent?.id,
      paypalOrderId: json.paypalOrderId,
      embedUrl: json.embedUrl || json.checkoutUrl,
      checkoutUrl: json.checkoutUrl,
      usdEquivalentCents: json.usdEquivalentCents,
      code: json.code,
      error: json.error,
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Billing network error' };
  }
}

export async function verifyKashierAdIntentCloud(params: {
  intentId: string;
}): Promise<{
  ok: boolean;
  paid?: boolean;
  alreadySettled?: boolean;
  adBalanceCents?: number;
  invoiceNumber?: string;
  error?: string;
}> {
  if (!supabase || !SUPABASE_URL) return { ok: false, error: 'Supabase not configured' };

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) return { ok: false, error: 'Authentication required' };

  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/ads-billing?action=verify_kashier`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(params),
    });

    const json = (await res.json()) as {
      ok?: boolean;
      paid?: boolean;
      alreadySettled?: boolean;
      result?: {
        ad_balance_cents?: number;
        invoice_number?: string;
      };
      error?: string;
    };

    return {
      ok: Boolean(json.ok),
      paid: Boolean(json.paid || json.alreadySettled),
      alreadySettled: Boolean(json.alreadySettled),
      adBalanceCents: json.result?.ad_balance_cents,
      invoiceNumber: json.result?.invoice_number,
      error: json.error,
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Kashier verify error' };
  }
}

export async function capturePayPalAdIntentCloud(params: {
  intentId: string;
  paypalOrderId?: string;
}): Promise<{
  ok: boolean;
  alreadySettled?: boolean;
  adBalanceCents?: number;
  invoiceNumber?: string;
  error?: string;
}> {
  if (!supabase || !SUPABASE_URL) return { ok: false, error: 'Supabase not configured' };

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) return { ok: false, error: 'Authentication required' };

  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/ads-billing?action=capture_paypal`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(params),
    });

    const json = (await res.json()) as {
      ok?: boolean;
      alreadySettled?: boolean;
      result?: {
        ad_balance_cents?: number;
        invoice_number?: string;
      };
      error?: string;
    };

    return {
      ok: Boolean(json.ok),
      alreadySettled: Boolean(json.alreadySettled),
      adBalanceCents: json.result?.ad_balance_cents,
      invoiceNumber: json.result?.invoice_number,
      error: json.error,
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'PayPal capture error' };
  }
}

export async function settleSandboxPaymentIntentCloud(params: {
  intentId: string;
  outcome: 'succeeded' | 'failed' | 'refunded';
  cardBrand?: 'visa' | 'mastercard';
  cardLast4?: string;
}): Promise<{
  ok: boolean;
  adBalanceCents?: number;
  invoiceNumber?: string;
  status?: string;
  error?: string;
}> {
  if (!supabase || !SUPABASE_URL) return { ok: false, error: 'Supabase not configured' };

  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) return { ok: false, error: 'Authentication required' };

  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/ads-billing?action=sandbox_settle`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(params),
    });

    const json = (await res.json()) as {
      ok?: boolean;
      result?: {
        ad_balance_cents?: number;
        invoice_number?: string;
        status?: string;
      };
      error?: string;
    };

    return {
      ok: Boolean(json.ok),
      adBalanceCents: json.result?.ad_balance_cents,
      invoiceNumber: json.result?.invoice_number,
      status: json.result?.status,
      error: json.error,
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sandbox settle error' };
  }
}

export async function removeAdPaymentMethodCloud(id: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from('ad_payment_methods')
    .update({ status: 'removed', is_default: false })
    .eq('id', id);
  return !error;
}

export async function fetchAdsAnalyticsReportCloud(params: {
  adAccountId: string;
  startDate: string;
  endDate: string;
  breakdown?: 'none' | 'placement' | 'country' | 'device' | 'age' | 'gender';
}): Promise<AdsAnalyticsReport | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('get_ads_analytics_report', {
    p_ad_account_id: params.adAccountId,
    p_start_date: params.startDate,
    p_end_date: params.endDate,
    p_breakdown: params.breakdown || 'none',
  });
  if (error || !data) return null;

  const raw = data as Record<string, unknown>;
  const mapRollup = (obj: unknown): AnalyticsSummaryRollup => {
    const r = (obj && typeof obj === 'object' ? obj : {}) as Record<string, unknown>;
    return {
      impressions: Number(r.impressions || 0),
      reach: Number(r.reach || 0),
      clicks: Number(r.clicks || 0),
      leads: Number(r.leads || 0),
      conversions: Number(r.conversions || 0),
      conversionValueCents: Number(r.conversion_value_cents || 0),
      spentMicroUsd: Number(r.spent_micro_usd || 0),
      spentNativeCents: Number(r.spent_native_cents || 0),
    };
  };

  const dailyRaw = Array.isArray(raw.daily_series) ? raw.daily_series : [];
  const breakdownRaw = Array.isArray(raw.breakdowns) ? raw.breakdowns : [];

  return {
    currency: String(raw.currency || 'EGP').toUpperCase() === 'USD' ? 'USD' : 'EGP',
    fxRate: Number(raw.fx_rate || 50),
    current: mapRollup(raw.current),
    previous: mapRollup(raw.previous),
    dailySeries: (dailyRaw as Record<string, unknown>[]).map((d) => ({
      metricDate: String(d.metric_date || ''),
      impressions: Number(d.impressions || 0),
      reach: Number(d.reach || 0),
      clicks: Number(d.clicks || 0),
      conversions: Number(d.conversions || 0),
      spentMicroUsd: Number(d.spent_micro_usd || 0),
      spentNativeCents: Number(d.spent_native_cents || 0),
    })),
    breakdowns: (breakdownRaw as Record<string, unknown>[]).map((b) => ({
      segment: String(b.segment || 'unknown'),
      impressions: Number(b.impressions || 0),
      reach: Number(b.reach || 0),
      clicks: Number(b.clicks || 0),
      conversions: Number(b.conversions || 0),
      conversionValueCents: Number(b.conversion_value_cents || 0),
      spentMicroUsd: Number(b.spent_micro_usd || 0),
      spentNativeCents: Number(b.spent_native_cents || 0),
    })),
    opportunityScore: Number(raw.opportunity_score || 20),
    periodDays: Number(raw.period_days || 30),
  };
}

// ============================================================================
// Enterprise Advertiser & Platform Support Tickets Service
// ============================================================================

export type SupportTicketCategory =
  | 'ad_campaign'
  | 'billing_payment'
  | 'policy_account'
  | 'pixel_technical'
  | 'general';

export type SupportTicketPriority = 'normal' | 'high' | 'urgent';

export type SupportTicketStatus =
  | 'open'
  | 'in_progress'
  | 'answered'
  | 'resolved'
  | 'closed';

export interface SupportTicketMessageItem {
  id: string;
  senderUserId: string;
  senderRole: 'user' | 'admin';
  senderName: string;
  senderHandle: string;
  body: string;
  attachmentUrl: string;
  createdAt: string;
}

export interface SupportTicketRecord {
  id: string;
  ticketCode: string;
  createdBy: string;
  adAccountId: string | null;
  adAccountCode: string;
  adBusinessName: string;
  relatedCampaignId: string | null;
  relatedCampaignTitle: string;
  relatedCampaignStatus: string;
  relatedPaymentIntentId: string | null;
  relatedPaymentAmountCents: number;
  relatedPaymentCurrency: AdCurrency;
  relatedPaymentProvider: string;
  relatedPaymentStatus: string;
  source: 'ads_manager' | 'social_app';
  category: SupportTicketCategory;
  priority: SupportTicketPriority;
  status: SupportTicketStatus;
  subject: string;
  messagesCount: number;
  unreadByUser: boolean;
  lastReplyByRole: 'user' | 'admin';
  lastMessagePreview: string;
  lastMessageAt: string;
  createdAt: string;
  messages: SupportTicketMessageItem[];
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

export async function fetchUserSupportTicketsCloud(
  adAccountId?: string | null
): Promise<SupportTicketRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('get_user_support_tickets_v1', {
    p_ad_account_id: adAccountId || null,
  });
  if (error || !data) return [];

  const raw = data as { tickets?: Record<string, unknown>[] };
  const list = Array.isArray(raw.tickets) ? raw.tickets : [];

  return list.map((t) => {
    const msgsRaw = Array.isArray(t.messages)
      ? (t.messages as Record<string, unknown>[])
      : [];
    const payCurr: AdCurrency =
      String(t.related_payment_currency || 'EGP').toUpperCase() === 'USD'
        ? 'USD'
        : 'EGP';
    return {
      id: String(t.id || ''),
      ticketCode: String(t.ticket_code || ''),
      createdBy: String(t.created_by || ''),
      adAccountId: t.ad_account_id ? String(t.ad_account_id) : null,
      adAccountCode: String(t.ad_account_code || ''),
      adBusinessName: String(t.ad_business_name || ''),
      relatedCampaignId: t.related_campaign_id ? String(t.related_campaign_id) : null,
      relatedCampaignTitle: String(t.related_campaign_title || ''),
      relatedCampaignStatus: String(t.related_campaign_status || ''),
      relatedPaymentIntentId: t.related_payment_intent_id
        ? String(t.related_payment_intent_id)
        : null,
      relatedPaymentAmountCents: Number(t.related_payment_amount_cents || 0),
      relatedPaymentCurrency: payCurr,
      relatedPaymentProvider: String(t.related_payment_provider || ''),
      relatedPaymentStatus: String(t.related_payment_status || ''),
      source: t.source === 'social_app' ? 'social_app' : 'ads_manager',
      category: (
        [
          'ad_campaign',
          'billing_payment',
          'policy_account',
          'pixel_technical',
          'general',
        ].includes(String(t.category || ''))
          ? String(t.category)
          : 'general'
      ) as SupportTicketCategory,
      priority: (
        ['normal', 'high', 'urgent'].includes(String(t.priority || ''))
          ? String(t.priority)
          : 'normal'
      ) as SupportTicketPriority,
      status: (
        ['open', 'in_progress', 'answered', 'resolved', 'closed'].includes(
          String(t.status || '')
        )
          ? String(t.status)
          : 'open'
      ) as SupportTicketStatus,
      subject: String(t.subject || ''),
      messagesCount: Number(t.messages_count || 1),
      unreadByUser: Boolean(t.unread_by_user),
      lastReplyByRole: t.last_reply_by_role === 'admin' ? 'admin' : 'user',
      lastMessagePreview: String(t.last_message_preview || ''),
      lastMessageAt: formatTimeAgo(String(t.last_message_at || t.created_at || new Date().toISOString())),
      createdAt: formatTimeAgo(String(t.created_at || new Date().toISOString())),
      messages: msgsRaw.map((m) => ({
        id: String(m.id || ''),
        senderUserId: String(m.sender_user_id || ''),
        senderRole: m.sender_role === 'admin' ? 'admin' : 'user',
        senderName: String(m.sender_name || ''),
        senderHandle: String(m.sender_handle || ''),
        body: String(m.body || ''),
        attachmentUrl: String(m.attachment_url || ''),
        createdAt: formatTimeAgo(String(m.created_at || new Date().toISOString())),
      })),
    };
  });
}

export async function createSupportTicketCloud(params: {
  subject: string;
  body: string;
  category: SupportTicketCategory;
  priority: SupportTicketPriority;
  source?: 'ads_manager' | 'social_app';
  adAccountId?: string | null;
  relatedCampaignId?: string | null;
  relatedPaymentIntentId?: string | null;
  attachmentUrl?: string;
}): Promise<{ ok: boolean; ticketId?: string; ticketCode?: string; error?: string }> {
  if (!supabase) return { ok: false, error: 'الاتصال السحابي غير مفعّل.' };
  const cleanSubject = sanitizeTextInput(params.subject, 180);
  const cleanBody = sanitizeTextInput(params.body, 3800);
  if (cleanSubject.length < 4) {
    return { ok: false, error: 'يرجى كتابة عنوان واضح للتذكرة (4 أحرف على الأقل).' };
  }
  if (cleanBody.length < 6) {
    return { ok: false, error: 'يرجى كتابة تفاصيل الاستفسار بوضوح (6 أحرف على الأقل).' };
  }

  const { data, error } = await supabase.rpc('create_support_ticket_v1', {
    p_subject: cleanSubject,
    p_body: cleanBody,
    p_category: params.category,
    p_priority: params.priority,
    p_source: params.source || 'ads_manager',
    p_ad_account_id: params.adAccountId || null,
    p_related_campaign_id: params.relatedCampaignId || null,
    p_related_payment_intent_id: params.relatedPaymentIntentId || null,
    p_attachment_url: (params.attachmentUrl || '').trim(),
  });
  if (error) return { ok: false, error: error.message };

  const res = (data && typeof data === 'object' ? data : {}) as {
    ticket_id?: string;
    ticket_code?: string;
  };
  return {
    ok: true,
    ticketId: res.ticket_id ? String(res.ticket_id) : undefined,
    ticketCode: res.ticket_code ? String(res.ticket_code) : undefined,
  };
}

export async function markSupportTicketReadCloud(ticketId: string): Promise<void> {
  if (!supabase || !ticketId) return;
  await supabase.rpc('mark_support_ticket_read_v1', { p_ticket_id: ticketId });
}

export async function replySupportTicketUserCloud(params: {
  ticketId: string;
  body: string;
  attachmentUrl?: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'الاتصال السحابي غير مفعّل.' };
  const cleanBody = sanitizeTextInput(params.body, 3800);
  if (cleanBody.length < 2) {
    return { ok: false, error: 'يرجى كتابة نص الرد أولاً.' };
  }
  const { error } = await supabase.rpc('reply_support_ticket_user_v1', {
    p_ticket_id: params.ticketId,
    p_body: cleanBody,
    p_attachment_url: (params.attachmentUrl || '').trim(),
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function updateSupportTicketStatusUserCloud(params: {
  ticketId: string;
  action: 'resolve' | 'reopen';
}): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'الاتصال السحابي غير مفعّل.' };
  const { error } = await supabase.rpc('update_support_ticket_status_user_v1', {
    p_ticket_id: params.ticketId,
    p_action: params.action,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
