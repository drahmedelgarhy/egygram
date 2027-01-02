import { MEDIA } from '../data/media';
import { sanitizeTextInput } from '../lib/security';
import { ANIMATED_V6_GIFT_IDS } from '../data/giftArtworks';
import { supabase } from '../lib/supabase';
import type {
  AdminPricingConfig,
  AdminSnapshot,
  AdObjective,
  ContentReportItem,
  PaymentProvider,
  PayoutRail,
  PlatformSettingsConfig,
  ReportedThreadEvidence,
  ReportReason,
} from '../types/social';

function formatTimeAgo(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const diffMin = Math.max(0, Math.floor(diffMs / 60_000));
  if (diffMin < 1) return 'الآن';
  if (diffMin < 60) return `منذ ${diffMin} دقيقة`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;
  return `منذ ${Math.floor(diffHours / 24)} يوم`;
}

interface RawSnapshotPayload {
  treasury?: {
    platform_revenue_cents?: number;
    total_verified_views?: number;
    total_blocked_bots?: number;
  };
  counts?: {
    users?: number;
    pages?: number;
    posts?: number;
    open_reports?: number;
    pending_payouts?: number;
    pending_verifications?: number;
    active_campaigns?: number;
    paid_orders_cents?: number;
  };
  campaigns?: {
    id: string;
    advertiser_name: string;
    advertiser_handle: string;
    title: string;
    brand_domain: string;
    placement: string;
    campaign_goal?: string | null;
    budget_cents: number;
    spent_cents: number;
    human_views_count: number;
    blocked_bots_count: number;
    clicks_count?: number;
    leads_count?: number;
    conversions_count?: number;
    status: string;
    created_at: string;
  }[];
  payouts?: {
    id: string;
    user_id: string;
    user_name?: string | null;
    user_handle?: string | null;
    source_bucket: string;
    amount_cents: number;
    payout_rail: string;
    payout_destination: string;
    kyc_full_name: string;
    kyc_document_last4: string;
    kyc_status: string;
    status: string;
    created_at: string;
  }[];
  reports?: {
    id: string;
    reporter_handle?: string | null;
    target_type: string;
    target_id: string;
    target_label?: string | null;
    reason: string;
    details?: string | null;
    status: string;
    resolution_note?: string | null;
    created_at: string;
  }[];
  verifications?: {
    id: string;
    requester_id: string;
    target_type: string;
    target_id: string;
    target_name: string;
    target_handle: string;
    category: string;
    proof_note?: string | null;
    status: string;
    review_note?: string | null;
    created_at: string;
  }[];
  audit_logs?: {
    id: string;
    actor_handle?: string | null;
    action: string;
    target_type: string;
    target_id: string;
    created_at: string;
  }[];
  recent_users?: {
    id: string;
    full_name: string;
    handle: string;
    avatar_url?: string | null;
    verified: boolean;
    platform_role: string;
    is_suspended: boolean;
    followers_count: number;
    posts_count: number;
    stars_balance?: number;
    viewer_micro_usd?: number;
    creator_micro_usd?: number;
    created_at?: string;
  }[];
  pricing_config?: {
    base_cpm_micro_usd?: number;
    cpc_micro_usd?: number;
    cpl_micro_usd?: number;
    cpi_micro_usd?: number;
    viewer_share_bps?: number;
    creator_share_bps?: number;
    auto_mod_keywords?: string[] | null;
    feature_flags?: Record<string, boolean> | null;
  } | null;
  recent_leads?: {
    id: string;
    campaign_id: string;
    campaign_title?: string | null;
    lead_name: string;
    lead_phone: string;
    lead_email?: string | null;
    status: string;
    created_at: string;
  }[];
  pages?: {
    id: string;
    owner_handle?: string | null;
    name: string;
    handle: string;
    category?: string | null;
    avatar_url?: string | null;
    verified: boolean;
    followers_count: number;
    posts_count: number;
    created_at: string;
  }[];
  payment_orders?: {
    id: string;
    user_handle?: string | null;
    provider: string;
    purpose: string;
    amount_cents: number;
    currency: string;
    stars_amount: number;
    status: string;
    created_at: string;
  }[];
  gift_catalog?: {
    id: string;
    name: string;
    stars_cost: number;
    tier: string;
    total_edition?: number | null;
    remaining_stock?: number | null;
    accent_color?: string | null;
  }[];
  recent_posts?: {
    id: string;
    author_name?: string | null;
    author_handle?: string | null;
    kind: string;
    body_preview?: string | null;
    media_preview?: string | null;
    likes_count: number;
    comments_count: number;
    is_removed: boolean;
    created_at: string;
  }[];
  platform_settings?: {
    creator_share_pct?: number;
    viewer_share_pct?: number;
    platform_share_pct?: number;
    stars_conversion_bonus_pct?: number;
    min_payout_cents?: number;
    usd_to_egp_rate?: number;
    maintenance_mode?: boolean;
    broadcast_banner?: string | null;
  };
  daily_metrics?: {
    day_label: string;
    users_count: number;
    posts_count: number;
    views_count: number;
    reward_cents: number;
  }[];
}

export async function bootstrapSuperAdmin(): Promise<{ ok?: boolean; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { error } = await supabase.rpc('bootstrap_first_super_admin');
  if (error) return { error: error.message };
  return { ok: true };
}

export async function fetchPublicPlatformSettings(): Promise<PlatformSettingsConfig | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('platform_settings')
    .select('*')
    .eq('id', 'global')
    .maybeSingle();

  if (error || !data) return null;
  return {
    creatorSharePct: data.creator_share_pct,
    viewerSharePct: data.viewer_share_pct,
    platformSharePct: data.platform_share_pct,
    starsConversionBonusPct: data.stars_conversion_bonus_pct,
    minPayoutCents: data.min_payout_cents,
    usdToEgpRate: Number(data.usd_to_egp_rate ?? 50),
    maintenanceMode: data.maintenance_mode,
    broadcastBanner: data.broadcast_banner || '',
  };
}

export async function fetchAdminSnapshot(): Promise<{
  snapshot?: AdminSnapshot;
  error?: string;
}> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { data, error } = await supabase.rpc('admin_get_dashboard_snapshot');
  if (error) return { error: error.message };

  const raw = (data || {}) as RawSnapshotPayload;
  const snapshot: AdminSnapshot = {
    treasury: {
      platformRevenueUsd: Number(((raw.treasury?.platform_revenue_cents || 0) / 100).toFixed(2)),
      totalVerifiedViews: Number(raw.treasury?.total_verified_views || 0),
      totalBlockedBots: Number(raw.treasury?.total_blocked_bots || 0),
    },
    counts: {
      users: Number(raw.counts?.users || 0),
      pages: Number(raw.counts?.pages || 0),
      posts: Number(raw.counts?.posts || 0),
      openReports: Number(raw.counts?.open_reports || 0),
      pendingPayouts: Number(raw.counts?.pending_payouts || 0),
      pendingVerifications: Number(raw.counts?.pending_verifications || 0),
      activeCampaigns: Number(raw.counts?.active_campaigns || 0),
      paidOrdersUsd: Number(((raw.counts?.paid_orders_cents || 0) / 100).toFixed(2)),
    },
    campaigns: (raw.campaigns || []).map((c) => ({
      id: c.id,
      advertiserName: c.advertiser_name,
      advertiserHandle: c.advertiser_handle,
      title: c.title,
      brandDomain: c.brand_domain,
      placement: c.placement,
      campaignGoal: (c.campaign_goal as AdObjective) || 'traffic',
      budgetUsd: Number((c.budget_cents / 100).toFixed(2)),
      spentUsd: Number((c.spent_cents / 100).toFixed(2)),
      humanViews: c.human_views_count,
      blockedBots: c.blocked_bots_count,
      clicksCount: c.clicks_count ?? 0,
      leadsCount: c.leads_count ?? 0,
      conversionsCount: c.conversions_count ?? 0,
      status: c.status as AdminSnapshot['campaigns'][number]['status'],
      createdAt: formatTimeAgo(c.created_at),
    })),
    payouts: (raw.payouts || []).map((p) => ({
      id: p.id,
      userId: p.user_id,
      userName: p.user_name || 'مستخدم',
      userHandle: p.user_handle || 'user',
      sourceBucket: p.source_bucket as 'viewer_usd' | 'creator_usd',
      amountUsd: Number((p.amount_cents / 100).toFixed(2)),
      payoutRail: p.payout_rail as PayoutRail,
      payoutDestination: p.payout_destination,
      kycFullName: p.kyc_full_name,
      kycDocumentLast4: p.kyc_document_last4,
      kycStatus: p.kyc_status as 'pending_review' | 'verified' | 'rejected',
      status: p.status as 'pending' | 'approved' | 'paid' | 'rejected',
      createdAt: formatTimeAgo(p.created_at),
    })),
    reports: (raw.reports || []).map((r) => ({
      id: r.id,
      reporterHandle: r.reporter_handle || 'user',
      targetType: r.target_type as ContentReportItem['targetType'],
      targetId: r.target_id,
      targetLabel: r.target_label || r.target_id,
      reason: r.reason as ReportReason,
      details: r.details || '',
      status: r.status as ContentReportItem['status'],
      resolutionNote: r.resolution_note || '',
      createdAt: formatTimeAgo(r.created_at),
    })),
    verifications: (raw.verifications || []).map((v) => ({
      id: v.id,
      requesterId: v.requester_id,
      targetType: v.target_type as 'profile' | 'page',
      targetId: v.target_id,
      targetName: v.target_name,
      targetHandle: v.target_handle,
      category: v.category,
      proofNote: v.proof_note || '',
      status: v.status as 'pending' | 'approved' | 'rejected',
      reviewNote: v.review_note || '',
      createdAt: formatTimeAgo(v.created_at),
    })),
    auditLogs: (raw.audit_logs || []).map((a) => ({
      id: a.id,
      actorHandle: a.actor_handle || 'admin',
      action: a.action,
      targetType: a.target_type,
      targetId: a.target_id,
      createdAt: formatTimeAgo(a.created_at),
    })),
    recentUsers: (raw.recent_users || []).map((u) => ({
      id: u.id,
      fullName: u.full_name,
      handle: u.handle,
      avatar: u.avatar_url || MEDIA.avatarAhmed,
      verified: u.verified,
      platformRole: (u.platform_role as 'user' | 'moderator' | 'super_admin') || 'user',
      isSuspended: Boolean(u.is_suspended),
      followersCount: u.followers_count,
      postsCount: u.posts_count,
      starsBalance: u.stars_balance ?? 0,
      viewerMicroUsd: u.viewer_micro_usd ?? 0,
      creatorMicroUsd: u.creator_micro_usd ?? 0,
      createdAt: u.created_at ? formatTimeAgo(u.created_at) : undefined,
    })),
    pages: (raw.pages || []).map((pg) => ({
      id: pg.id,
      ownerHandle: pg.owner_handle || 'user',
      name: pg.name,
      handle: pg.handle,
      category: pg.category || 'نشاط رسمي',
      avatar: pg.avatar_url || MEDIA.postDesk,
      verified: pg.verified,
      followersCount: pg.followers_count,
      postsCount: pg.posts_count,
      createdAt: formatTimeAgo(pg.created_at),
    })),
    paymentOrders: (raw.payment_orders || []).map((o) => ({
      id: o.id,
      userHandle: o.user_handle || 'user',
      provider: o.provider as PaymentProvider,
      purpose: o.purpose as 'stars_topup' | 'ad_credit',
      amountCents: o.amount_cents,
      currency: o.currency as 'USD' | 'EGP',
      starsAmount: o.stars_amount,
      status: o.status as 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded',
      createdAt: formatTimeAgo(o.created_at),
    })),
    giftCatalog: (
      (raw.gift_catalog || []).some((g) => ANIMATED_V6_GIFT_IDS.has(g.id))
        ? (raw.gift_catalog || []).filter((g) => ANIMATED_V6_GIFT_IDS.has(g.id))
        : raw.gift_catalog || []
    )
      .map((g) => ({
        id: g.id,
        name: g.name,
        starsCost: g.stars_cost,
        tier: g.tier as 'classic' | 'limited' | 'premium',
        totalEdition: g.total_edition ?? null,
        remainingStock: g.remaining_stock ?? null,
        accentColor: g.accent_color || '#8E8E93',
      }))
      .sort((a, b) => a.starsCost - b.starsCost),
    recentPosts: (raw.recent_posts || []).map((rp) => ({
      id: rp.id,
      authorName: rp.author_name || 'مستخدم',
      authorHandle: rp.author_handle || 'user',
      kind: rp.kind,
      bodyPreview: rp.body_preview || '',
      mediaPreview: rp.media_preview || '',
      likesCount: rp.likes_count,
      commentsCount: rp.comments_count,
      isRemoved: Boolean(rp.is_removed),
      createdAt: formatTimeAgo(rp.created_at),
    })),
    platformSettings: {
      creatorSharePct: Number(raw.platform_settings?.creator_share_pct ?? 50),
      viewerSharePct: Number(raw.platform_settings?.viewer_share_pct ?? 15),
      platformSharePct: Number(raw.platform_settings?.platform_share_pct ?? 35),
      starsConversionBonusPct: Number(raw.platform_settings?.stars_conversion_bonus_pct ?? 20),
      minPayoutCents: Number(raw.platform_settings?.min_payout_cents ?? 1000),
      usdToEgpRate: Number(raw.platform_settings?.usd_to_egp_rate ?? 50),
      maintenanceMode: Boolean(raw.platform_settings?.maintenance_mode),
      broadcastBanner: raw.platform_settings?.broadcast_banner || '',
    },
    dailyMetrics: (raw.daily_metrics || []).map((dm) => ({
      dayLabel: dm.day_label,
      usersCount: Number(dm.users_count || 0),
      postsCount: Number(dm.posts_count || 0),
      viewsCount: Number(dm.views_count || 0),
      rewardCents: Number(dm.reward_cents || 0),
    })),
    pricingConfig: raw.pricing_config
      ? {
          baseCpmMicroUsd: Number(raw.pricing_config.base_cpm_micro_usd ?? 1_000_000),
          cpcMicroUsd: Number(raw.pricing_config.cpc_micro_usd ?? 80_000),
          cplMicroUsd: Number(raw.pricing_config.cpl_micro_usd ?? 1_500_000),
          cpiMicroUsd: Number(raw.pricing_config.cpi_micro_usd ?? 750_000),
          viewerShareBps: Number(raw.pricing_config.viewer_share_bps ?? 500),
          creatorShareBps: Number(raw.pricing_config.creator_share_bps ?? 5000),
          autoModKeywords: raw.pricing_config.auto_mod_keywords ?? [],
          featureFlags: raw.pricing_config.feature_flags ?? {},
        }
      : undefined,
    recentLeads: (raw.recent_leads || []).map((l) => ({
      id: l.id,
      campaignId: l.campaign_id,
      campaignTitle: l.campaign_title || 'حملة تجميع عملاء',
      leadName: l.lead_name,
      leadPhone: l.lead_phone,
      leadEmail: l.lead_email || '',
      status: l.status,
      createdAt: formatTimeAgo(l.created_at),
    })),
  };

  return { snapshot };
}

export async function updatePricingAndFlagsAdmin(
  cfg: AdminPricingConfig
): Promise<{ ok?: boolean; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { error } = await supabase.rpc('admin_update_pricing_and_flags', {
    p_base_cpm_micro_usd: cfg.baseCpmMicroUsd,
    p_cpc_micro_usd: cfg.cpcMicroUsd,
    p_cpl_micro_usd: cfg.cplMicroUsd,
    p_cpi_micro_usd: cfg.cpiMicroUsd,
    p_viewer_share_bps: cfg.viewerShareBps,
    p_creator_share_bps: cfg.creatorShareBps,
    p_auto_mod_keywords: cfg.autoModKeywords,
    p_feature_flags: cfg.featureFlags,
  });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function adjustUserWalletAdmin(payload: {
  userId: string;
  bucket: 'stars' | 'viewer_micro_usd' | 'creator_micro_usd';
  delta: number;
  reason: string;
}): Promise<{ ok?: boolean; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { error } = await supabase.rpc('admin_adjust_user_wallet', {
    p_user_id: payload.userId,
    p_bucket: payload.bucket,
    p_delta: Math.round(payload.delta),
    p_reason: sanitizeTextInput(payload.reason, 220),
  });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function reviewCampaignAdmin(
  campaignId: string,
  decision: 'approve' | 'pause' | 'reject',
  note = ''
): Promise<{ ok?: boolean; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { error } = await supabase.rpc('admin_review_campaign', {
    p_campaign_id: campaignId,
    p_decision: decision,
    p_note: sanitizeTextInput(note, 300),
  });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function reviewPayoutAdmin(
  payoutId: string,
  decision: 'verify_kyc' | 'mark_paid' | 'reject',
  note = ''
): Promise<{ ok?: boolean; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { error } = await supabase.rpc('admin_review_payout', {
    p_payout_id: payoutId,
    p_decision: decision,
    p_note: sanitizeTextInput(note, 300),
  });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function reviewReportAdmin(
  reportId: string,
  decision: 'resolve' | 'dismiss',
  removeTarget = false,
  note = ''
): Promise<{ ok?: boolean; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { error } = await supabase.rpc('admin_review_report', {
    p_report_id: reportId,
    p_decision: decision,
    p_remove_target: removeTarget,
    p_note: sanitizeTextInput(note, 300),
  });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function reviewVerificationAdmin(
  requestId: string,
  decision: 'approve' | 'reject',
  note = ''
): Promise<{ ok?: boolean; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { error } = await supabase.rpc('admin_review_verification', {
    p_request_id: requestId,
    p_decision: decision,
    p_note: sanitizeTextInput(note, 300),
  });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function toggleVerifiedAdmin(
  targetType: 'profile' | 'page',
  targetId: string,
  verified: boolean
): Promise<{ ok?: boolean; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { error } = await supabase.rpc('admin_toggle_verified', {
    p_target_type: targetType,
    p_target_id: targetId,
    p_verified: verified,
  });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function manageUserAdmin(
  userId: string,
  action: 'toggle_suspend' | 'toggle_verified' | 'set_role',
  value = ''
): Promise<{ ok?: boolean; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { error } = await supabase.rpc('admin_manage_user', {
    p_user_id: userId,
    p_action: action,
    p_value: value,
  });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function moderatePostAdmin(
  postId: string,
  removed: boolean,
  note = ''
): Promise<{ ok?: boolean; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { error } = await supabase.rpc('admin_moderate_post', {
    p_post_id: postId,
    p_removed: removed,
    p_note: sanitizeTextInput(note, 300),
  });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function updatePlatformSettingsAdmin(
  cfg: PlatformSettingsConfig
): Promise<{ ok?: boolean; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { error } = await supabase.rpc('admin_update_platform_settings', {
    p_creator_share_pct: cfg.creatorSharePct,
    p_stars_bonus_pct: cfg.starsConversionBonusPct,
    p_min_payout_cents: cfg.minPayoutCents,
    p_maintenance_mode: cfg.maintenanceMode,
    p_broadcast_banner: sanitizeTextInput(cfg.broadcastBanner, 220),
    p_usd_to_egp_rate: Number.isFinite(cfg.usdToEgpRate)
      ? Math.min(1000, Math.max(1, Number(cfg.usdToEgpRate)))
      : 50,
  });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function upsertGiftAdmin(payload: {
  id: string;
  name: string;
  starsCost: number;
  tier: 'classic' | 'limited' | 'premium';
  totalEdition: number | null;
  remainingStock: number | null;
}): Promise<{ ok?: boolean; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { error } = await supabase.rpc('admin_upsert_gift', {
    p_id: payload.id,
    p_name: sanitizeTextInput(payload.name, 80),
    p_stars_cost: payload.starsCost,
    p_tier: payload.tier,
    p_total_edition: payload.totalEdition ?? undefined,
    p_remaining_stock: payload.remainingStock ?? undefined,
  });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function submitContentReport(payload: {
  reporterId: string;
  targetType: ContentReportItem['targetType'];
  targetId: string;
  targetLabel: string;
  reason: ReportReason;
  details: string;
}): Promise<{ ok?: boolean; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { error } = await supabase.from('content_reports').insert({
    reporter_id: payload.reporterId,
    target_type: payload.targetType,
    target_id: sanitizeTextInput(payload.targetId, 120),
    target_label: sanitizeTextInput(payload.targetLabel, 140),
    reason: payload.reason,
    details: sanitizeTextInput(payload.details, 600),
  });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function submitVerificationRequest(payload: {
  requesterId: string;
  targetType: 'profile' | 'page';
  targetId: string;
  targetName: string;
  targetHandle: string;
  category: string;
  proofNote: string;
}): Promise<{ ok?: boolean; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { error } = await supabase.from('verification_requests').insert({
    requester_id: payload.requesterId,
    target_type: payload.targetType,
    target_id: payload.targetId,
    target_name: sanitizeTextInput(payload.targetName, 100),
    target_handle: sanitizeTextInput(payload.targetHandle, 60),
    category: sanitizeTextInput(payload.category, 60),
    proof_note: sanitizeTextInput(payload.proofNote, 500),
  });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function reportThreadSafetyCloud(payload: {
  threadId: string;
  reason: ReportReason;
  details?: string;
}): Promise<{ ok?: boolean; reportId?: string; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { data, error } = await supabase.rpc('report_thread_safety', {
    p_thread_id: payload.threadId,
    p_reason: payload.reason,
    p_details: sanitizeTextInput(payload.details || '', 500),
  });
  if (error) return { error: error.message };
  const res = data as { report_id?: string } | null;
  return { ok: true, reportId: res?.report_id };
}

export async function adminFetchReportedThreadMessages(
  reportId: string
): Promise<{ evidence?: ReportedThreadEvidence; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { data, error } = await supabase.rpc('admin_get_reported_thread_messages', {
    p_report_id: reportId,
  });
  if (error) return { error: error.message };

  const raw = data as {
    report_id: string;
    reason: string;
    details: string;
    thread: { id: string; kind: string; title: string; created_at: string };
    participants?: {
      id: string;
      full_name: string;
      handle: string;
      verified: boolean;
      is_suspended: boolean;
      role: string;
    }[];
    messages?: {
      id: string;
      sender_id: string;
      sender_name: string;
      sender_handle: string;
      body: string;
      media_url?: string | null;
      topic_slug?: string | null;
      created_at: string;
    }[];
  } | null;

  if (!raw || !raw.thread) return { error: 'تعذر تحميل سجل المحادثة المُبلَّغ عنها.' };

  return {
    evidence: {
      reportId: raw.report_id,
      reason: raw.reason,
      details: raw.details || '',
      thread: {
        id: raw.thread.id,
        kind: raw.thread.kind,
        title: raw.thread.title,
        createdAt: formatTimeAgo(raw.thread.created_at),
      },
      participants: (raw.participants || []).map((p) => ({
        id: p.id,
        fullName: p.full_name,
        handle: p.handle,
        verified: Boolean(p.verified),
        isSuspended: Boolean(p.is_suspended),
        role: p.role,
      })),
      messages: (raw.messages || []).map((m) => ({
        id: m.id,
        senderId: m.sender_id,
        senderName: m.sender_name,
        senderHandle: m.sender_handle,
        body: m.body,
        mediaUrl: m.media_url,
        topicSlug: m.topic_slug,
        createdAt: new Date(m.created_at).toLocaleString('ar-EG', {
          dateStyle: 'short',
          timeStyle: 'short',
        }),
      })),
    },
  };
}

export interface AdminAdModerationCampaign {
  id: string;
  adAccountId: string | null;
  accountCode: string;
  businessName: string;
  accountStatus: string;
  advertiserName: string;
  advertiserHandle: string;
  title: string;
  adText: string;
  imageUrl: string;
  brandDomain: string;
  ctaLabel: string;
  campaignGoal: string;
  budgetType: string;
  budgetCents: number;
  escrowReservedCents: number;
  spentMicroUsd: number;
  impressions: number;
  reach: number;
  clicks: number;
  conversions: number;
  status: string;
  policyFlags: string[];
  rejectionReason: string;
  moderationNotes: string;
  destinationUrl: string;
  placements: string[];
  targetCountries: string[];
  creativeFormat: string;
  creativeHeadline: string;
  creativeMediaUrls: string[];
  createdAt: string;
  reviewedAt: string | null;
}

export interface AdminAdAppealRow {
  id: string;
  campaignId: string;
  campaignTitle: string;
  campaignRejectionReason: string;
  accountCode: string;
  businessName: string;
  appealReason: string;
  status: 'pending' | 'approved' | 'rejected';
  resolutionNote: string;
  createdAt: string;
}

export interface AdminAdAccountGovernanceRow {
  id: string;
  accountCode: string;
  businessName: string;
  countryCode: string;
  currency: string;
  adBalanceCents: number;
  escrowReservedCents: number;
  spendCapCents: number;
  status: 'active' | 'paused' | 'restricted';
  restrictionReason: string;
  termsAccepted: boolean;
  createdAt: string;
}

export interface AdminAdDecisionLogRow {
  id: string;
  campaignId: string;
  campaignTitle: string;
  isAutomated: boolean;
  decision: string;
  reasonCode: string;
  note: string;
  policyFlags: string[];
  createdAt: string;
}

export interface AdminAdsModerationQueueBundle {
  campaigns: AdminAdModerationCampaign[];
  appeals: AdminAdAppealRow[];
  adAccounts: AdminAdAccountGovernanceRow[];
  decisions: AdminAdDecisionLogRow[];
}

export async function fetchAdminAdsModerationQueue(): Promise<{
  queue?: AdminAdsModerationQueueBundle;
  error?: string;
}> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { data, error } = await supabase.rpc('admin_get_ads_moderation_queue');
  if (error || !data) return { error: error?.message || 'تعذر تحميل طابور مراجعة الإعلانات.' };

  const raw = data as {
    campaigns?: Record<string, unknown>[];
    appeals?: Record<string, unknown>[];
    ad_accounts?: Record<string, unknown>[];
    decisions?: Record<string, unknown>[];
  };

  return {
    queue: {
      campaigns: (raw.campaigns || []).map((c) => ({
        id: String(c.id || ''),
        adAccountId: c.ad_account_id ? String(c.ad_account_id) : null,
        accountCode: String(c.account_code || '—'),
        businessName: String(c.business_name || '—'),
        accountStatus: String(c.account_status || 'active'),
        advertiserName: String(c.advertiser_name || ''),
        advertiserHandle: String(c.advertiser_handle || ''),
        title: String(c.title || ''),
        adText: String(c.ad_text || ''),
        imageUrl: String(c.image_url || ''),
        brandDomain: String(c.brand_domain || ''),
        ctaLabel: String(c.cta_label || ''),
        campaignGoal: String(c.campaign_goal || 'traffic'),
        budgetType: String(c.budget_type || 'lifetime'),
        budgetCents: Number(c.budget_cents || 0),
        escrowReservedCents: Number(c.escrow_reserved_cents || 0),
        spentMicroUsd: Number(c.spent_micro_usd || 0),
        impressions: Number(c.human_views_count || 0),
        reach: Number(c.reach_count || 0),
        clicks: Number(c.clicks_count || 0),
        conversions: Number(c.conversions_count || 0),
        status: String(c.status || 'draft'),
        policyFlags: Array.isArray(c.policy_flags) ? c.policy_flags.map(String) : [],
        rejectionReason: String(c.rejection_reason || ''),
        moderationNotes: String(c.moderation_notes || ''),
        destinationUrl: String(c.destination_url || ''),
        placements: Array.isArray(c.placements) ? c.placements.map(String) : ['feed'],
        targetCountries: Array.isArray(c.target_countries) ? c.target_countries.map(String) : ['EG'],
        creativeFormat: String(c.creative_format || 'single_image'),
        creativeHeadline: String(c.creative_headline || ''),
        creativeMediaUrls: Array.isArray(c.creative_media_urls)
          ? c.creative_media_urls.map(String)
          : [],
        createdAt: formatTimeAgo(String(c.created_at || new Date().toISOString())),
        reviewedAt: c.reviewed_at ? formatTimeAgo(String(c.reviewed_at)) : null,
      })),
      appeals: (raw.appeals || []).map((a) => ({
        id: String(a.id || ''),
        campaignId: String(a.campaign_id || ''),
        campaignTitle: String(a.campaign_title || 'حملة إعلانية'),
        campaignRejectionReason: String(a.campaign_rejection_reason || ''),
        accountCode: String(a.account_code || '—'),
        businessName: String(a.business_name || '—'),
        appealReason: String(a.appeal_reason || ''),
        status:
          a.status === 'approved' || a.status === 'rejected' ? a.status : 'pending',
        resolutionNote: String(a.resolution_note || ''),
        createdAt: formatTimeAgo(String(a.created_at || new Date().toISOString())),
      })),
      adAccounts: (raw.ad_accounts || []).map((ac) => ({
        id: String(ac.id || ''),
        accountCode: String(ac.account_code || ''),
        businessName: String(ac.business_name || ''),
        countryCode: String(ac.country_code || 'EG'),
        currency: String(ac.currency || 'EGP'),
        adBalanceCents: Number(ac.ad_balance_cents || 0),
        escrowReservedCents: Number(ac.escrow_reserved_cents || 0),
        spendCapCents: Number(ac.spend_cap_cents || 0),
        status:
          ac.status === 'paused' || ac.status === 'restricted' ? ac.status : 'active',
        restrictionReason: String(ac.restriction_reason || ''),
        termsAccepted: Boolean(ac.terms_accepted_at),
        createdAt: formatTimeAgo(String(ac.created_at || new Date().toISOString())),
      })),
      decisions: (raw.decisions || []).map((d) => ({
        id: String(d.id || ''),
        campaignId: String(d.campaign_id || ''),
        campaignTitle: String(d.campaign_title || 'حملة'),
        isAutomated: Boolean(d.is_automated),
        decision: String(d.decision || ''),
        reasonCode: String(d.reason_code || ''),
        note: String(d.note || ''),
        policyFlags: Array.isArray(d.policy_flags) ? d.policy_flags.map(String) : [],
        createdAt: formatTimeAgo(String(d.created_at || new Date().toISOString())),
      })),
    },
  };
}

export async function moderateAdCampaignAdmin(params: {
  campaignId: string;
  decision: 'approve' | 'reject' | 'request_changes' | 'suspend';
  reasonCode?: string;
  note?: string;
}): Promise<{ ok?: boolean; status?: string; refundedCents?: number; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { data, error } = await supabase.rpc('admin_moderate_ad_campaign', {
    p_campaign_id: params.campaignId,
    p_decision: params.decision,
    p_reason_code: sanitizeTextInput(params.reasonCode || params.decision, 80),
    p_note: sanitizeTextInput(params.note || '', 350),
  });
  if (error) return { error: error.message };
  const res = data as { status?: string; refunded_cents?: number } | null;
  return { ok: true, status: res?.status, refundedCents: Number(res?.refunded_cents || 0) };
}

export async function resolveAdAppealAdmin(params: {
  appealId: string;
  decision: 'approved' | 'rejected';
  note?: string;
}): Promise<{ ok?: boolean; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { error } = await supabase.rpc('admin_resolve_ad_appeal', {
    p_appeal_id: params.appealId,
    p_decision: params.decision,
    p_note: sanitizeTextInput(params.note || '', 350),
  });
  if (error) return { error: error.message };
  return { ok: true };
}

export async function setAdAccountRestrictionAdmin(params: {
  adAccountId: string;
  status: 'active' | 'paused' | 'restricted';
  reason?: string;
}): Promise<{ ok?: boolean; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { error } = await supabase.rpc('admin_set_ad_account_restriction', {
    p_ad_account_id: params.adAccountId,
    p_status: params.status,
    p_reason: sanitizeTextInput(params.reason || '', 300),
  });
  if (error) return { error: error.message };
  return { ok: true };
}

// ============================================================================
// Enterprise Admin Helpdesk & Support Tickets Management
// ============================================================================

export interface AdminSupportTicketCounts {
  total: number;
  open: number;
  inProgress: number;
  answered: number;
  resolved: number;
  unreadAdmin: number;
  urgentOpen: number;
}

export interface AdminSupportTicketMessage {
  id: string;
  senderUserId: string;
  senderRole: 'user' | 'admin';
  isInternalNote: boolean;
  senderName: string;
  senderHandle: string;
  body: string;
  attachmentUrl: string;
  createdAt: string;
}

export interface AdminSupportTicketRow {
  id: string;
  ticketCode: string;
  createdBy: string;
  userName: string;
  userHandle: string;
  userAvatar: string;
  userVerified: boolean;
  adAccountId: string | null;
  adAccountCode: string;
  adBusinessName: string;
  adBalanceCents: number;
  adEscrowCents: number;
  adCurrency: 'EGP' | 'USD';
  adAccountStatus: string;
  relatedCampaignId: string | null;
  relatedCampaignTitle: string;
  relatedCampaignStatus: string;
  relatedCampaignBudgetCents: number;
  relatedCampaignSpentCents: number;
  relatedPaymentIntentId: string | null;
  relatedPaymentAmountCents: number;
  relatedPaymentCurrency: 'EGP' | 'USD';
  relatedPaymentProvider: string;
  relatedPaymentStatus: string;
  source: 'ads_manager' | 'social_app';
  category:
    | 'ad_campaign'
    | 'billing_payment'
    | 'policy_account'
    | 'pixel_technical'
    | 'general';
  priority: 'normal' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'answered' | 'resolved' | 'closed';
  subject: string;
  messagesCount: number;
  unreadByUser: boolean;
  unreadByAdmin: boolean;
  assignedAdminName: string;
  lastReplyByRole: 'user' | 'admin';
  lastMessagePreview: string;
  lastMessageAt: string;
  createdAt: string;
  messages: AdminSupportTicketMessage[];
}

export interface AdminSupportInboxBundle {
  counts: AdminSupportTicketCounts;
  tickets: AdminSupportTicketRow[];
}

export async function fetchAdminSupportTicketsCloud(params?: {
  status?: string;
  category?: string;
  source?: string;
}): Promise<{ inbox?: AdminSupportInboxBundle; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { data, error } = await supabase.rpc('admin_get_support_tickets_v1', {
    p_status: params?.status || 'all',
    p_category: params?.category || 'all',
    p_source: params?.source || 'all',
  });
  if (error || !data) {
    return { error: error?.message || 'تعذر تحميل تذاكر الدعم الفني.' };
  }

  const raw = data as {
    counts?: Record<string, unknown>;
    tickets?: Record<string, unknown>[];
  };
  const c = raw.counts || {};
  const list = Array.isArray(raw.tickets) ? raw.tickets : [];

  return {
    inbox: {
      counts: {
        total: Number(c.total || 0),
        open: Number(c.open || 0),
        inProgress: Number(c.in_progress || 0),
        answered: Number(c.answered || 0),
        resolved: Number(c.resolved || 0),
        unreadAdmin: Number(c.unread_admin || 0),
        urgentOpen: Number(c.urgent_open || 0),
      },
      tickets: list.map((t) => {
        const msgsRaw = Array.isArray(t.messages)
          ? (t.messages as Record<string, unknown>[])
          : [];
        return {
          id: String(t.id || ''),
          ticketCode: String(t.ticket_code || ''),
          createdBy: String(t.created_by || ''),
          userName: String(t.user_name || 'عضو إيجي غرام'),
          userHandle: String(t.user_handle || ''),
          userAvatar: String(t.user_avatar || ''),
          userVerified: Boolean(t.user_verified),
          adAccountId: t.ad_account_id ? String(t.ad_account_id) : null,
          adAccountCode: String(t.ad_account_code || ''),
          adBusinessName: String(t.ad_business_name || ''),
          adBalanceCents: Number(t.ad_balance_cents || 0),
          adEscrowCents: Number(t.ad_escrow_cents || 0),
          adCurrency:
            String(t.ad_currency || 'EGP').toUpperCase() === 'USD' ? 'USD' : 'EGP',
          adAccountStatus: String(t.ad_account_status || ''),
          relatedCampaignId: t.related_campaign_id
            ? String(t.related_campaign_id)
            : null,
          relatedCampaignTitle: String(t.related_campaign_title || ''),
          relatedCampaignStatus: String(t.related_campaign_status || ''),
          relatedCampaignBudgetCents: Number(t.related_campaign_budget_cents || 0),
          relatedCampaignSpentCents: Number(t.related_campaign_spent_cents || 0),
          relatedPaymentIntentId: t.related_payment_intent_id
            ? String(t.related_payment_intent_id)
            : null,
          relatedPaymentAmountCents: Number(t.related_payment_amount_cents || 0),
          relatedPaymentCurrency:
            String(t.related_payment_currency || 'EGP').toUpperCase() === 'USD'
              ? 'USD'
              : 'EGP',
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
          ) as AdminSupportTicketRow['category'],
          priority: (
            ['normal', 'high', 'urgent'].includes(String(t.priority || ''))
              ? String(t.priority)
              : 'normal'
          ) as AdminSupportTicketRow['priority'],
          status: (
            ['open', 'in_progress', 'answered', 'resolved', 'closed'].includes(
              String(t.status || '')
            )
              ? String(t.status)
              : 'open'
          ) as AdminSupportTicketRow['status'],
          subject: String(t.subject || ''),
          messagesCount: Number(t.messages_count || 1),
          unreadByUser: Boolean(t.unread_by_user),
          unreadByAdmin: Boolean(t.unread_by_admin),
          assignedAdminName: String(t.assigned_admin_name || ''),
          lastReplyByRole: t.last_reply_by_role === 'admin' ? 'admin' : 'user',
          lastMessagePreview: String(t.last_message_preview || ''),
          lastMessageAt: formatTimeAgo(
            String(t.last_message_at || t.created_at || new Date().toISOString())
          ),
          createdAt: formatTimeAgo(
            String(t.created_at || new Date().toISOString())
          ),
          messages: msgsRaw.map((m) => ({
            id: String(m.id || ''),
            senderUserId: String(m.sender_user_id || ''),
            senderRole: m.sender_role === 'admin' ? 'admin' : 'user',
            isInternalNote: Boolean(m.is_internal_note),
            senderName: String(m.sender_name || ''),
            senderHandle: String(m.sender_handle || ''),
            body: String(m.body || ''),
            attachmentUrl: String(m.attachment_url || ''),
            createdAt: formatTimeAgo(
              String(m.created_at || new Date().toISOString())
            ),
          })),
        };
      }),
    },
  };
}

export async function replyAndManageSupportTicketAdmin(params: {
  ticketId: string;
  body?: string;
  newStatus?: 'open' | 'in_progress' | 'answered' | 'resolved' | 'closed' | null;
  newPriority?: 'normal' | 'high' | 'urgent' | null;
  isInternalNote?: boolean;
  attachmentUrl?: string;
}): Promise<{ ok?: boolean; status?: string; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const cleanBody = params.body ? sanitizeTextInput(params.body, 3800) : '';
  const { data, error } = await supabase.rpc(
    'admin_reply_and_manage_support_ticket_v1',
    {
      p_ticket_id: params.ticketId,
      p_body: cleanBody,
      p_new_status: params.newStatus || null,
      p_new_priority: params.newPriority || null,
      p_is_internal_note: Boolean(params.isInternalNote),
      p_attachment_url: (params.attachmentUrl || '').trim(),
    }
  );
  if (error) return { error: error.message };
  const res = (data && typeof data === 'object' ? data : {}) as {
    status?: string;
  };
  return { ok: true, status: res.status };
}
