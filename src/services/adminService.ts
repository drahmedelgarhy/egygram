import { MEDIA } from '../data/media';
import { sanitizeTextInput } from '../lib/security';
import { supabase } from '../lib/supabase';
import type {
  AdminSnapshot,
  ContentReportItem,
  PayoutRail,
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
    budget_cents: number;
    spent_cents: number;
    human_views_count: number;
    blocked_bots_count: number;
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
  }[];
}

export async function bootstrapSuperAdmin(): Promise<{ ok?: boolean; error?: string }> {
  if (!supabase) return { error: 'الاتصال السحابي غير مفعّل.' };
  const { error } = await supabase.rpc('bootstrap_first_super_admin');
  if (error) return { error: error.message };
  return { ok: true };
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
      budgetUsd: Number((c.budget_cents / 100).toFixed(2)),
      spentUsd: Number((c.spent_cents / 100).toFixed(2)),
      humanViews: c.human_views_count,
      blockedBots: c.blocked_bots_count,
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
    })),
  };

  return { snapshot };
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
