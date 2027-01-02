import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  adjustUserWalletAdmin,
  adminFetchReportedThreadMessages,
  bootstrapSuperAdmin,
  fetchAdminAdsModerationQueue,
  fetchAdminSnapshot,
  fetchAdminSupportTicketsCloud,
  manageUserAdmin,
  moderateAdCampaignAdmin,
  moderatePostAdmin,
  replyAndManageSupportTicketAdmin,
  resolveAdAppealAdmin,
  reviewCampaignAdmin,
  reviewPayoutAdmin,
  reviewReportAdmin,
  reviewVerificationAdmin,
  setAdAccountRestrictionAdmin,
  toggleVerifiedAdmin,
  updatePlatformSettingsAdmin,
  updatePricingAndFlagsAdmin,
  upsertGiftAdmin,
} from '../services/adminService';
import type {
  AdminAdsModerationQueueBundle,
  AdminSupportInboxBundle,
  AdminSupportTicketRow,
} from '../services/adminService';
import type {
  AdCampaign,
  AdminPricingConfig,
  AdminSnapshot,
  AdminUserRow,
  ContentReportItem,
  GiftItem,
  Identity,
  PaymentOrderItem,
  PayoutRequestItem,
  PlatformSettingsConfig,
  ReportedThreadEvidence,
  VerificationRequestItem,
} from '../types/social';
import { Gift3DArtwork, Star3D } from './Gift3DVisual';
import {
  CheckCircleIcon,
  ChevronRightIcon,
  CloseIcon,
  DownloadIcon,
  EyeIcon,
  FlagIcon,
  HomeIcon,
  LockIcon,
  MegaphoneIcon,
  MessagesIcon,
  PageFlagIcon,
  SearchIcon,
  SettingsIcon,
  ShieldCheckIcon,
  SlidersIcon,
  SparklesIcon,
  UsersIcon,
  VerifiedBadge,
  WalletIcon,
} from './Icons';

interface AdminDashboardViewProps {
  isCloudSession: boolean;
  isFirebaseEnabled: boolean;
  activeIdentity: Identity;
  personalRole: 'user' | 'moderator' | 'super_admin';
  localCampaigns: AdCampaign[];
  localReports: ContentReportItem[];
  localVerifications: VerificationRequestItem[];
  localPayouts: PayoutRequestItem[];
  localPaymentOrders: PaymentOrderItem[];
  localGiftCatalog: GiftItem[];
  platformSettings: PlatformSettingsConfig;
  onUpdatePlatformSettingsLocal: (cfg: PlatformSettingsConfig) => void;
  onLocalToggleCampaign: (id: string) => void;
  onLocalReviewReport: (id: string, decision: 'resolved' | 'dismissed') => void;
  onLocalReviewVerification: (id: string, decision: 'approved' | 'rejected') => void;
  onPromotedToSuperAdmin: () => void;
  onOpenAuth: () => void;
  onBackToApp: () => void;
  onNotify: (msg: string) => void;
}

type AdminSectionTab =
  | 'overview'
  | 'pricing'
  | 'users'
  | 'campaigns'
  | 'support'
  | 'pages'
  | 'moderation'
  | 'finance'
  | 'gifts'
  | 'flags'
  | 'audit';

type ChartMetricKey = 'viewsCount' | 'postsCount' | 'usersCount' | 'rewardCents';

const REASON_LABELS: Record<string, string> = {
  threat: 'تهديد أو ابتزاز (عاجل)',
  spam: 'رسائل مزعجة (Spam)',
  scam: 'احتيال مالي أو تصيّد',
  harassment: 'إساءة أو مضايقة',
  bot_fraud: 'تلاعب بوتات / إعلانات وهمية',
  copyright: 'انتهاك حقوق ملكية',
  other: 'مخالفة أخرى',
};

const FEATURE_FLAG_ITEMS: { key: string; label: string; desc: string }[] = [
  {
    key: 'leads_ads',
    label: 'نماذج تجميع العملاء الفورية (Lead Ads)',
    desc: 'تفعيل النماذج المدمجة داخل منشورات الإعلانات دون مغادرة الخلاصة.',
  },
  {
    key: 'stars_3d',
    label: 'نظام النجوم والهدايا المتحركة 3D',
    desc: 'إظهار الشارات ثلاثية الأبعاد والتحف المرقّمة على البروفايل والمنشورات.',
  },
  {
    key: 'google_auth',
    label: 'تسجيل الدخول السريع عبر Google',
    desc: 'السماح بربط حسابات Firebase Google Bridge على البوابة.',
  },
  {
    key: 'phone_auth',
    label: 'تأكيد الهاتف عبر OTP SMS',
    desc: 'تمكين التسجيل والتحقق عبر رقم الهاتف المصري والدولي.',
  },
  {
    key: 'auto_mod',
    label: 'التصفية التلقائية بالكلمات المحظورة',
    desc: 'حجب تلقائي أو تعليق المحتوى الذي يطابق كلمات الحظر.',
  },
];

const DEFAULT_PRICING: AdminPricingConfig = {
  baseCpmMicroUsd: 1_000_000,
  cpcMicroUsd: 80_000,
  cplMicroUsd: 1_500_000,
  cpiMicroUsd: 750_000,
  viewerShareBps: 500,
  creatorShareBps: 5000,
  autoModKeywords: ['سبام', 'احتيال', 'تهكير', 'بوت'],
  featureFlags: {
    leads_ads: true,
    stars_3d: true,
    google_auth: true,
    phone_auth: true,
    auto_mod: true,
  },
};

function sanitizeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

function downloadCsv(filename: string, header: string[], rows: (string | number)[][]) {
  const csvContent =
    '\uFEFF' +
    [header, ...rows].map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function formatMicroUsd(microUsd: number): string {
  const usd = microUsd / 1_000_000;
  if (usd <= 0) return '0.00';
  if (usd < 0.01) return usd.toFixed(5).replace(/0+$/, '');
  return usd.toFixed(2);
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  isCloudSession,
  isFirebaseEnabled,
  activeIdentity,
  personalRole,
  localCampaigns,
  localReports,
  localVerifications,
  localPayouts,
  localPaymentOrders,
  localGiftCatalog,
  platformSettings,
  onUpdatePlatformSettingsLocal,
  onLocalToggleCampaign,
  onLocalReviewReport,
  onLocalReviewVerification,
  onPromotedToSuperAdmin,
  onOpenAuth,
  onBackToApp,
  onNotify,
}) => {
  const [section, setSection] = useState<AdminSectionTab>('overview');
  const [cloudSnapshot, setCloudSnapshot] = useState<AdminSnapshot | null>(null);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [cloudError, setCloudError] = useState('');
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [bootstrapping, setBootstrapping] = useState(false);

  // Overview chart metric selector
  const [chartMetric, setChartMetric] = useState<ChartMetricKey>('viewsCount');

  // Users CRM state + Manual Wallet Adjustment Modal
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'verified' | 'suspended' | 'admins'>('all');
  const [walletTargetUser, setWalletTargetUser] = useState<AdminUserRow | null>(null);
  const [walletBucket, setWalletBucket] = useState<'stars' | 'viewer_micro_usd' | 'creator_micro_usd'>('stars');
  const [walletDeltaInput, setWalletDeltaInput] = useState('100');
  const [walletReason, setWalletReason] = useState('');
  const [adjustingWallet, setAdjustingWallet] = useState(false);

  // Report-Gated Conversation Evidence Viewer Modal (Trust & Safety)
  const [evidenceModal, setEvidenceModal] = useState<ReportedThreadEvidence | null>(null);
  const [loadingEvidenceId, setLoadingEvidenceId] = useState<string | null>(null);

  // Confidential Pricing & Feature Flags + AutoMod state
  const [pricingDraft, setPricingDraft] = useState<AdminPricingConfig>(DEFAULT_PRICING);
  const [savingPricing, setSavingPricing] = useState(false);
  const [newKeywordDraft, setNewKeywordDraft] = useState('');

  // Platform broadcast & payout settings draft
  const [settingsDraft, setSettingsDraft] = useState<PlatformSettingsConfig>(platformSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  // 3D Gift Studio editor draft
  const [giftIdDraft, setGiftIdDraft] = useState('');
  const [giftNameDraft, setGiftNameDraft] = useState('');
  const [giftStarsDraft, setGiftStarsDraft] = useState('150');
  const [giftTierDraft, setGiftTierDraft] = useState<'classic' | 'limited' | 'premium'>('limited');
  const [giftEditionDraft, setGiftEditionDraft] = useState('250');

  // Enterprise Ads Moderation Queue, Appeals & Account Restrictions
  const [adsQueue, setAdsQueue] = useState<AdminAdsModerationQueueBundle | null>(null);
  const [adsModFilter, setAdsModFilter] = useState<'all' | 'pending_review' | 'active' | 'rejected'>('all');
  const [modReasonByCamp, setModReasonByCamp] = useState<Record<string, string>>({});
  const [modNoteByCamp, setModNoteByCamp] = useState<Record<string, string>>({});
  const [appealNoteById, setAppealNoteById] = useState<Record<string, string>>({});
  const [restrictReasonByAcc, setRestrictReasonByAcc] = useState<Record<string, string>>({});

  // Enterprise Helpdesk & Advertiser Support Tickets Inbox
  const [supportInbox, setSupportInbox] = useState<AdminSupportInboxBundle | null>(null);
  const [supStatusFilter, setSupStatusFilter] = useState<string>('all');
  const [supCategoryFilter, setSupCategoryFilter] = useState<string>('all');
  const [supSearchQuery, setSupSearchQuery] = useState<string>('');
  const [selectedSupportId, setSelectedSupportId] = useState<string>('');
  const [adminReplyBody, setAdminReplyBody] = useState<string>('');
  const [adminReplyInternal, setAdminReplyInternal] = useState<boolean>(false);

  const isAdmin = personalRole === 'super_admin' || personalRole === 'moderator';

  const reloadSupportInbox = useCallback(
    async (nextStatus?: string, nextCategory?: string) => {
      if (!isCloudSession || !isAdmin) return;
      const sRes = await fetchAdminSupportTicketsCloud({
        status: nextStatus ?? supStatusFilter,
        category: nextCategory ?? supCategoryFilter,
      });
      if (sRes.inbox) {
        setSupportInbox(sRes.inbox);
      }
    },
    [isAdmin, isCloudSession, supCategoryFilter, supStatusFilter]
  );

  const loadSnapshot = useCallback(async () => {
    if (!isCloudSession || !isAdmin) return;
    setLoadingCloud(true);
    setCloudError('');
    const [res, qRes, sRes] = await Promise.all([
      fetchAdminSnapshot(),
      fetchAdminAdsModerationQueue(),
      fetchAdminSupportTicketsCloud({
        status: supStatusFilter,
        category: supCategoryFilter,
      }),
    ]);
    setLoadingCloud(false);
    if (qRes.queue) {
      setAdsQueue(qRes.queue);
    }
    if (sRes.inbox) {
      setSupportInbox(sRes.inbox);
    }
    if (res.error) {
      setCloudError(res.error);
      return;
    }
    if (res.snapshot) {
      setCloudSnapshot(res.snapshot);
      setSettingsDraft(res.snapshot.platformSettings);
      if (res.snapshot.pricingConfig) {
        setPricingDraft(res.snapshot.pricingConfig);
      }
      onUpdatePlatformSettingsLocal(res.snapshot.platformSettings);
    }
  }, [isCloudSession, isAdmin, onUpdatePlatformSettingsLocal, supCategoryFilter, supStatusFilter]);

  useEffect(() => {
    if (!isCloudSession || !isAdmin) return;
    let active = true;
    void Promise.all([
      fetchAdminSnapshot(),
      fetchAdminAdsModerationQueue(),
      fetchAdminSupportTicketsCloud(),
    ]).then(([res, qRes, sRes]) => {
      if (!active) return;
      if (qRes.queue) {
        setAdsQueue(qRes.queue);
      }
      if (sRes.inbox) {
        setSupportInbox(sRes.inbox);
      }
      if (res.snapshot) {
        setCloudSnapshot(res.snapshot);
        setSettingsDraft(res.snapshot.platformSettings);
        if (res.snapshot.pricingConfig) {
          setPricingDraft(res.snapshot.pricingConfig);
        }
      } else if (res.error) {
        setCloudError(res.error);
      }
    });
    return () => {
      active = false;
    };
  }, [isCloudSession, isAdmin]);

  const demoHumanViews = localCampaigns.reduce((acc, c) => acc + c.humanViews, 0);
  const demoBlockedBots = localCampaigns.reduce((acc, c) => acc + c.blockedBots, 0);
  const demoSpent = localCampaigns.reduce((acc, c) => acc + c.spentUsd, 0);

  const snapshot: AdminSnapshot = useMemo(() => {
    if (cloudSnapshot) return cloudSnapshot;
    return {
      treasury: {
        platformRevenueUsd: Number((demoSpent * 0.45).toFixed(2)),
        totalVerifiedViews: demoHumanViews,
        totalBlockedBots: demoBlockedBots,
      },
      counts: {
        users: 1,
        pages: 2,
        posts: 5,
        openReports: localReports.filter((r) => r.status === 'open').length,
        pendingPayouts: localPayouts.filter((p) => p.status === 'pending').length,
        pendingVerifications: localVerifications.filter((v) => v.status === 'pending').length,
        activeCampaigns: localCampaigns.filter((c) => c.status === 'active').length,
        paidOrdersUsd: 0,
      },
      campaigns: localCampaigns.map((c) => ({
        id: c.id,
        advertiserName: c.advertiserName,
        advertiserHandle: c.advertiserHandle,
        title: c.title,
        brandDomain: c.brandDomain,
        placement: c.placement,
        campaignGoal: c.campaignGoal || 'traffic',
        budgetUsd: c.budgetUsd,
        spentUsd: c.spentUsd,
        humanViews: c.humanViews,
        blockedBots: c.blockedBots,
        clicksCount: c.clicksCount ?? 0,
        leadsCount: c.leadsCount ?? 0,
        conversionsCount: c.conversionsCount ?? 0,
        status: c.status,
        createdAt: c.createdAt,
      })),
      payouts: localPayouts.map((p) => ({
        id: p.id,
        userId: 'demo',
        userName: activeIdentity.name,
        userHandle: activeIdentity.handle,
        sourceBucket: p.sourceBucket,
        amountUsd: p.amountUsd,
        payoutRail: p.payoutRail,
        payoutDestination: p.payoutDestination,
        kycFullName: activeIdentity.name,
        kycDocumentLast4: '4821',
        kycStatus: p.kycStatus,
        status: p.status,
        createdAt: p.createdAt,
      })),
      reports: localReports,
      verifications: localVerifications,
      auditLogs: [],
      recentUsers: [
        {
          id: activeIdentity.id,
          fullName: activeIdentity.name,
          handle: activeIdentity.handle,
          avatar: activeIdentity.avatar,
          verified: activeIdentity.verified,
          platformRole: personalRole,
          isSuspended: false,
          followersCount: activeIdentity.followersCount,
          postsCount: activeIdentity.postsCount,
          starsBalance: 640,
          viewerMicroUsd: 450000,
          creatorMicroUsd: 18400000,
          createdAt: 'الآن',
        },
      ],
      pages: [],
      paymentOrders: localPaymentOrders.map((o) => ({
        id: o.id,
        userHandle: activeIdentity.handle,
        provider: o.provider,
        purpose: o.purpose,
        amountCents: 499,
        currency: o.provider === 'kashier' ? 'EGP' : 'USD',
        starsAmount: o.starsAmount,
        status: o.status,
        createdAt: o.createdAt,
      })),
      giftCatalog: localGiftCatalog.map((g) => ({
        id: g.id,
        name: g.name,
        starsCost: g.starsCost,
        tier: g.tier,
        totalEdition: g.totalEdition ?? null,
        remainingStock: g.remaining ?? null,
        accentColor: g.accentColor || '#E5A00D',
      })),
      recentPosts: [],
      platformSettings,
      pricingConfig: pricingDraft,
      recentLeads: [],
      dailyMetrics: [
        { dayLabel: 'اليوم-6', usersCount: 12, postsCount: 34, viewsCount: 4100, rewardCents: 205 },
        { dayLabel: 'اليوم-5', usersCount: 19, postsCount: 42, viewsCount: 5300, rewardCents: 265 },
        { dayLabel: 'اليوم-4', usersCount: 16, postsCount: 38, viewsCount: 4800, rewardCents: 240 },
        { dayLabel: 'اليوم-3', usersCount: 25, postsCount: 51, viewsCount: 6900, rewardCents: 345 },
        { dayLabel: 'اليوم-2', usersCount: 31, postsCount: 64, viewsCount: 8200, rewardCents: 410 },
        { dayLabel: 'أمس', usersCount: 28, postsCount: 59, viewsCount: 7800, rewardCents: 390 },
        { dayLabel: 'اليوم', usersCount: 36, postsCount: 72, viewsCount: 9400, rewardCents: 470 },
      ],
    };
  }, [
    cloudSnapshot,
    demoSpent,
    demoHumanViews,
    demoBlockedBots,
    localReports,
    localPayouts,
    localVerifications,
    localCampaigns,
    localPaymentOrders,
    localGiftCatalog,
    activeIdentity,
    personalRole,
    platformSettings,
    pricingDraft,
  ]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return snapshot.recentUsers.filter((u) => {
      if (userFilter === 'verified' && !u.verified) return false;
      if (userFilter === 'suspended' && !u.isSuspended) return false;
      if (userFilter === 'admins' && u.platformRole === 'user') return false;
      if (!q) return true;
      return u.fullName.toLowerCase().includes(q) || u.handle.toLowerCase().includes(q);
    });
  }, [snapshot.recentUsers, userSearch, userFilter]);

  const handleBootstrapAdmin = async () => {
    setBootstrapping(true);
    const res = await bootstrapSuperAdmin();
    setBootstrapping(false);
    if (res.error) {
      onNotify(res.error);
      return;
    }
    onNotify('تم تفعيل صلاحية المؤسس (Super Admin) وتوثيق الحساب بنجاح.');
    onPromotedToSuperAdmin();
    await loadSnapshot();
  };

  const handleUserAction = async (
    userId: string,
    action: 'toggle_suspend' | 'toggle_verified' | 'set_role',
    value = ''
  ) => {
    if (!isCloudSession) {
      onNotify('تتوفر إدارة المستخدمين الكاملة عند تسجيل الدخول السحابي.');
      return;
    }
    setBusyActionId(userId);
    const res = await manageUserAdmin(userId, action, value);
    setBusyActionId(null);
    if (res.error) {
      onNotify(res.error);
      return;
    }
    onNotify('تم تنفيذ الإجراء على الحساب وتسجيله في سجل التدقيق.');
    await loadSnapshot();
  };

  const handleWalletAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletTargetUser || !walletReason.trim()) return;
    const rawNum = Number(walletDeltaInput);
    if (!Number.isFinite(rawNum) || rawNum === 0) return;

    const deltaForRpc =
      walletBucket === 'stars' ? Math.round(rawNum) : Math.round(rawNum * 1_000_000);

    if (!isCloudSession) {
      onNotify('تعديل الأرصدة اليدوي يتطلب الاتصال بقاعدة بيانات Supabase.');
      setWalletTargetUser(null);
      return;
    }

    setAdjustingWallet(true);
    const res = await adjustUserWalletAdmin({
      userId: walletTargetUser.id,
      bucket: walletBucket,
      delta: deltaForRpc,
      reason: walletReason.trim(),
    });
    setAdjustingWallet(false);
    if (res.error) {
      onNotify(res.error);
      return;
    }
    onNotify(`تم تحديث محفظة @${walletTargetUser.handle} وتسجيل العملية في سجل التدقيق.`);
    setWalletTargetUser(null);
    setWalletReason('');
    await loadSnapshot();
  };

  const handleTogglePageBadge = async (pageId: string, nextVerified: boolean) => {
    if (!isCloudSession) return;
    setBusyActionId(pageId);
    const res = await toggleVerifiedAdmin('page', pageId, nextVerified);
    setBusyActionId(null);
    if (res.error) {
      onNotify(res.error);
      return;
    }
    onNotify(nextVerified ? 'تم توثيق الصفحة بالشارة الزرقاء.' : 'تمت إزالة التوثيق عن الصفحة.');
    await loadSnapshot();
  };

  const handleModeratePost = async (postId: string, remove: boolean) => {
    if (!isCloudSession) return;
    setBusyActionId(postId);
    const res = await moderatePostAdmin(postId, remove);
    setBusyActionId(null);
    if (res.error) {
      onNotify(res.error);
      return;
    }
    onNotify(remove ? 'تم إخفاء المنشور من الخلاصة العامة.' : 'تمت استعادة المنشور.');
    await loadSnapshot();
  };

  const handleCampaignDecision = async (
    id: string,
    decision: 'approve' | 'pause' | 'reject'
  ) => {
    if (!isCloudSession) {
      onLocalToggleCampaign(id);
      return;
    }
    setBusyActionId(id);
    const res = await reviewCampaignAdmin(id, decision);
    setBusyActionId(null);
    if (res.error) {
      onNotify(res.error);
      return;
    }
    onNotify('تم تحديث حالة الحملة وتسجيل الإجراء في سجل التدقيق.');
    await loadSnapshot();
  };

  const handlePayoutDecision = async (
    id: string,
    decision: 'verify_kyc' | 'mark_paid' | 'reject'
  ) => {
    if (!isCloudSession) {
      onNotify('تتوفر مراجعة طلبات السحب KYC الفعلية عند الاتصال بالسحابة.');
      return;
    }
    setBusyActionId(id);
    const res = await reviewPayoutAdmin(id, decision);
    setBusyActionId(null);
    if (res.error) {
      onNotify(res.error);
      return;
    }
    onNotify(
      decision === 'reject'
        ? 'تم رفض الطلب واسترداد المبلغ تلقائياً لمحفظة المستخدم.'
        : 'تم تحديث حالة طلب السحب KYC بنجاح.'
    );
    await loadSnapshot();
  };

  const handleReportDecision = async (
    id: string,
    decision: 'resolve' | 'dismiss',
    removeTarget: boolean
  ) => {
    if (!isCloudSession) {
      onLocalReviewReport(id, decision === 'resolve' ? 'resolved' : 'dismissed');
      return;
    }
    setBusyActionId(id);
    const res = await reviewReportAdmin(id, decision, removeTarget);
    setBusyActionId(null);
    if (res.error) {
      onNotify(res.error);
      return;
    }
    onNotify(
      removeTarget && decision === 'resolve'
        ? 'تم إخفاء المحتوى المخالف وإغلاق البلاغ.'
        : 'تم تحديث حالة البلاغ في سجل الإشراف.'
    );
    await loadSnapshot();
  };

  const handleVerificationDecision = async (
    id: string,
    decision: 'approve' | 'reject'
  ) => {
    if (!isCloudSession) {
      onLocalReviewVerification(id, decision === 'approve' ? 'approved' : 'rejected');
      return;
    }
    setBusyActionId(id);
    const res = await reviewVerificationAdmin(id, decision);
    setBusyActionId(null);
    if (res.error) {
      onNotify(res.error);
      return;
    }
    onNotify(
      decision === 'approve'
        ? 'تم منح الشارة الزرقاء وتحديث الحساب/الصفحة.'
        : 'تم رفض طلب التوثيق.'
    );
    await loadSnapshot();
  };

  const handleSavePricingConfig = async (nextConfig?: AdminPricingConfig) => {
    const cfg = nextConfig || pricingDraft;
    if (!isCloudSession) {
      setPricingDraft(cfg);
      onNotify('تم حفظ قواعد التسعير السرية محلياً في وضع المعاينة.');
      return;
    }
    setSavingPricing(true);
    const res = await updatePricingAndFlagsAdmin(cfg);
    setSavingPricing(false);
    if (res.error) {
      onNotify(res.error);
      return;
    }
    onNotify('تم حفظ إعدادات التسعير السرية ومعاملات الـ 5% CPM وأعلام الميزات على الخادم.');
    await loadSnapshot();
  };

  const handleSavePlatformSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized: PlatformSettingsConfig = {
      ...settingsDraft,
      creatorSharePct: Math.round(pricingDraft.creatorShareBps / 100),
      viewerSharePct: Math.round(pricingDraft.viewerShareBps / 100),
      platformSharePct: Math.max(
        0,
        100 -
          Math.round(pricingDraft.creatorShareBps / 100) -
          Math.round(pricingDraft.viewerShareBps / 100)
      ),
    };
    if (!isCloudSession) {
      onUpdatePlatformSettingsLocal(normalized);
      onNotify('تم حفظ إعدادات البث والصيانة محلياً.');
      return;
    }
    setSavingSettings(true);
    const res = await updatePlatformSettingsAdmin(normalized);
    setSavingSettings(false);
    if (res.error) {
      onNotify(res.error);
      return;
    }
    onUpdatePlatformSettingsLocal(normalized);
    onNotify('تم تحديث البث العام وإعدادات المنصة السحابية.');
    await loadSnapshot();
  };

  const handleUpsertGift = async (e: React.FormEvent) => {
    e.preventDefault();
    const stars = Math.max(5, Math.round(Number(giftStarsDraft) || 50));
    const editionNum =
      giftTierDraft === 'classic' ? null : Math.max(10, Math.round(Number(giftEditionDraft) || 100));
    if (!isCloudSession) {
      onNotify('تتوفر إضافة وتعديل الهدايا 3D السحابية عند الاتصال بقاعدة البيانات.');
      return;
    }
    setBusyActionId('gift-upsert');
    const res = await upsertGiftAdmin({
      id: giftIdDraft.trim() || `gift-${Date.now()}`,
      name: giftNameDraft,
      starsCost: stars,
      tier: giftTierDraft,
      totalEdition: editionNum,
      remainingStock: editionNum,
    });
    setBusyActionId(null);
    if (res.error) {
      onNotify(res.error);
      return;
    }
    setGiftIdDraft('');
    setGiftNameDraft('');
    onNotify('تم حفظ الهدية 3D في الكتالوج السحابي بنجاح.');
    await loadSnapshot();
  };

  // Confidential CPM Breakdown Calculations (Admin Only)
  const baseCpmUsd = pricingDraft.baseCpmMicroUsd / 1_000_000;
  const viewerPct = pricingDraft.viewerShareBps / 100;
  const creatorPct = pricingDraft.creatorShareBps / 100;
  const platformPct = Math.max(0, 100 - viewerPct - creatorPct);
  const viewerPer1kUsd = baseCpmUsd * (viewerPct / 100);
  const viewerPer1ViewMicroUsd = Math.round(
    (pricingDraft.baseCpmMicroUsd / 1000) * (pricingDraft.viewerShareBps / 10000)
  );
  const creatorPer1kUsd = baseCpmUsd * (creatorPct / 100);
  const platformPer1kUsd = baseCpmUsd * (platformPct / 100);

  // Restricted cloud screen for regular users
  if (isCloudSession && !isAdmin) {
    return (
      <section className="admin-workspace-shell">
        <div className="admin-gate-card" style={{ maxWidth: 560, margin: '40px auto' }}>
          <div className="admin-gate-icon">
            <LockIcon size={28} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <h2 style={{ fontSize: 19, fontWeight: 700 }}>مركز العمليات والإدارة المؤسسية</h2>
            <span className="pill-badge" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              ADMIN
            </span>
          </div>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
            الوصول إلى لوحة العمليات مقيد بصلاحية{' '}
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              super_admin
            </span>{' '}
            أو{' '}
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              moderator
            </span>
            . إذا كنت مؤسس المنصة ولم يتم تعيين المدير الأول بعد، فعّل صلاحيتك الآن:
          </p>
          <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              type="button"
              className="btn-primary"
              disabled={bootstrapping}
              onClick={() => void handleBootstrapAdmin()}
            >
              {bootstrapping ? 'جارٍ التفعيل...' : 'تفعيل صلاحية المؤسس (Super Admin)'}
            </button>
            <button type="button" className="btn-secondary" onClick={onBackToApp}>
              <ChevronRightIcon size={16} />
              <span>العودة للتطبيق</span>
            </button>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 12 }}>
            الحساب الحالي:{' '}
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              @{activeIdentity.handle}
            </span>
          </p>
        </div>
      </section>
    );
  }

  const navModules: {
    id: AdminSectionTab;
    label: string;
    badge?: number;
    icon: React.ReactNode;
  }[] = [
    { id: 'overview', label: 'نظرة عامة والتحليلات', icon: <HomeIcon size={18} active={section === 'overview'} /> },
    { id: 'pricing', label: 'محرك التسعير السري 5%', icon: <SlidersIcon size={18} /> },
    { id: 'users', label: 'إدارة الأعضاء والمحافظ', badge: snapshot.counts.users, icon: <UsersIcon size={18} /> },
    {
      id: 'campaigns',
      label: 'مراجعة الإعلانات والعملاء',
      badge: snapshot.campaigns.length,
      icon: <MegaphoneIcon size={18} />,
    },
    {
      id: 'support',
      label: 'تذاكر الدعم الفني والإعلانات',
      badge: supportInbox
        ? supportInbox.counts.open + supportInbox.counts.inProgress
        : undefined,
      icon: <MessagesIcon size={18} active={section === 'support'} />,
    },
    {
      id: 'pages',
      label: 'الصفحات والتوثيق الأزرق',
      badge: snapshot.counts.pendingVerifications,
      icon: <PageFlagIcon size={18} />,
    },
    {
      id: 'moderation',
      label: 'المحتوى والكلمات المحظورة',
      badge: snapshot.counts.openReports,
      icon: <FlagIcon size={18} />,
    },
    {
      id: 'finance',
      label: 'المدفوعات والسحوبات KYC',
      badge: snapshot.counts.pendingPayouts,
      icon: <WalletIcon size={18} active={section === 'finance'} />,
    },
    { id: 'gifts', label: 'استوديو الهدايا 3D', badge: snapshot.giftCatalog.length, icon: <SparklesIcon size={18} /> },
    { id: 'flags', label: 'أعلام الميزات والبث العام', icon: <SettingsIcon size={18} active={section === 'flags'} /> },
    { id: 'audit', label: 'سجل الأمان والتدقيق', badge: snapshot.auditLogs.length, icon: <ShieldCheckIcon size={18} /> },
  ];

  const chartMax = Math.max(1, ...snapshot.dailyMetrics.map((m) => m[chartMetric]));
  const totalInteractions = snapshot.treasury.totalVerifiedViews + snapshot.treasury.totalBlockedBots;
  const humanAccuracyPct =
    totalInteractions > 0
      ? Math.round((snapshot.treasury.totalVerifiedViews / totalInteractions) * 100)
      : 100;

  return (
    <div className="admin-console-layout admin-v3-shell">
      {/* 10-Module Enterprise Operations Sidebar */}
      <aside className="admin-ops-sidebar admin-v3-sidebar" aria-label="أقسام الإدارة">
        <div className="admin-ops-brand">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheckIcon size={20} />
            <strong style={{ fontSize: 15 }}>مركز قيادة إيجي غرام</strong>
          </div>
          <span className="pill-badge" dir="ltr" style={{ unicodeBidi: 'isolate', fontSize: 10 }}>
            ENTERPRISE v3
          </span>
        </div>

        <nav className="admin-ops-nav">
          {navModules.map((mod) => (
            <button
              key={mod.id}
              type="button"
              className={`admin-ops-nav-btn ${section === mod.id ? 'is-active' : ''}`}
              onClick={() => setSection(mod.id)}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                {mod.icon}
                <span>{mod.label}</span>
              </span>
              {typeof mod.badge === 'number' && mod.badge > 0 && (
                <span className="admin-ops-badge tabular-nums">{mod.badge}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="admin-ops-footer">
          <button type="button" className="btn-secondary" style={{ width: '100%' }} onClick={onBackToApp}>
            <ChevronRightIcon size={15} />
            <span>العودة لتطبيق المستخدم</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <section className="admin-ops-main">
        <div className="admin-header-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h1 style={{ fontSize: 19, fontWeight: 700, margin: 0 }}>
                  لوحة القيادة والتحكم الشاملة — 10 وحدات مؤسسية
                </h1>
                <span className="pill-badge" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                  SECRET ECONOMY ENGINE
                </span>
                <span
                  className="pill-badge"
                  style={{
                    color: isCloudSession ? 'var(--accent-green)' : 'var(--accent-gold)',
                  }}
                >
                  {isCloudSession ? 'متصل بسحابة Supabase' : 'وضع المعاينة المحلية'}
                </span>
                {isFirebaseEnabled && (
                  <span className="pill-badge" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    Firebase + Supabase Bridge
                  </span>
                )}
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                محرك تسعير CPM السري (5% للمشاهد البشري)، إدارة شاملة للأعضاء والمحافظ، مزاد الإعلانات، وهدايا 3D.
              </p>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {isCloudSession ? (
                <button
                  type="button"
                  className="btn-primary"
                  disabled={loadingCloud}
                  onClick={() => void loadSnapshot()}
                >
                  {loadingCloud ? 'جارٍ التحديث...' : 'تحديث البيانات الحية'}
                </button>
              ) : (
                <button type="button" className="btn-primary" onClick={onOpenAuth}>
                  تسجيل الدخول بحساب المؤسس
                </button>
              )}
              <button type="button" className="btn-secondary" onClick={onBackToApp}>
                العودة للتطبيق
              </button>
            </div>
          </div>

          {cloudError && <div className="admin-alert-box">{cloudError}</div>}

          <div className="admin-mobile-tabs">
            {navModules.map((mod) => (
              <button
                key={mod.id}
                type="button"
                className={`mood-chip ${section === mod.id ? 'is-active' : ''}`}
                onClick={() => setSection(mod.id)}
              >
                {mod.label}
              </button>
            ))}
          </div>
        </div>

        {/* 1. OVERVIEW */}
        {section === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="admin-kpi-grid">
              <div className="admin-kpi-box">
                <span className="admin-kpi-label">إيراد خزانة المنصة ({platformPct.toFixed(0)}%)</span>
                <strong className="admin-kpi-val tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                  ${snapshot.treasury.platformRevenueUsd.toFixed(2)}
                </strong>
                <span className="admin-kpi-sub">مدفوعات مؤكدة: ${snapshot.counts.paidOrdersUsd.toFixed(2)}</span>
              </div>
              <div className="admin-kpi-box">
                <span className="admin-kpi-label">إجمالي المستخدمين والصفحات</span>
                <strong className="admin-kpi-val tabular-nums">{snapshot.counts.users.toLocaleString('en-US')}</strong>
                <span className="admin-kpi-sub">صفحات رسمية: {snapshot.counts.pages} · منشورات: {snapshot.counts.posts}</span>
              </div>
              <div className="admin-kpi-box">
                <span className="admin-kpi-label">كفاءة فحص Anti-Bot</span>
                <strong className="admin-kpi-val tabular-nums" style={{ color: 'var(--accent-green)' }}>
                  {humanAccuracyPct}% بشري
                </strong>
                <span className="admin-kpi-sub">
                  {snapshot.treasury.totalVerifiedViews.toLocaleString('en-US')} موثّق ·{' '}
                  {snapshot.treasury.totalBlockedBots.toLocaleString('en-US')} بوت محظور
                </span>
              </div>
              <div className="admin-kpi-box">
                <span className="admin-kpi-label">مهام الإشراف المعلقة</span>
                <strong className="admin-kpi-val tabular-nums">
                  {snapshot.counts.openReports + snapshot.counts.pendingPayouts + snapshot.counts.pendingVerifications}
                </strong>
                <span className="admin-kpi-sub">
                  {snapshot.counts.openReports} بلاغ · {snapshot.counts.pendingPayouts} سحب · {snapshot.counts.pendingVerifications} توثيق
                </span>
              </div>
            </div>

            <div className="admin-chart-card">
              <div className="admin-chart-head">
                <div>
                  <strong style={{ fontSize: 15 }}>الأداء الزمني للمنصة (آخر 7–30 يوماً)</strong>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                    مراقبة تفاعلات الإعلانات، المنشورات، النمو اليومي، وعوائد التفاعل الموثّقة
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(
                    [
                      ['viewsCount', 'مشاهدات الإعلانات'],
                      ['postsCount', 'المنشورات'],
                      ['usersCount', 'أعضاء جدد'],
                      ['rewardCents', 'مكافآت التفاعل'],
                    ] as [ChartMetricKey, string][]
                  ).map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      className={`mood-chip ${chartMetric === k ? 'is-active' : ''}`}
                      style={{ fontSize: 11, padding: '4px 10px' }}
                      onClick={() => setChartMetric(k)}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="admin-bar-chart" role="img" aria-label="رسم بياني لنمو المنصة">
                {snapshot.dailyMetrics.map((dm) => {
                  const val = dm[chartMetric];
                  const pct = Math.max(8, Math.round((val / chartMax) * 100));
                  return (
                    <div key={dm.dayLabel} className="admin-bar-col">
                      <span className="admin-bar-value tabular-nums">
                        {chartMetric === 'rewardCents' ? `$${(val / 100).toFixed(2)}` : val.toLocaleString('en-US')}
                      </span>
                      <div className="admin-bar-track">
                        <div className="admin-bar-fill" style={{ height: `${pct}%` }} />
                      </div>
                      <span className="admin-bar-label">{dm.dayLabel}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 2. CONFIDENTIAL 5% CPM & PRICING ENGINE */}
        {section === 'pricing' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="admin-alert-box" style={{ background: 'var(--bg-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-hairline)' }}>
              <strong>سرّي للغاية — إدارة المنصة فقط:</strong> هذه الأرقام والنسب مخفية تماماً عن جميع المستخدمين والمعلنين، وتُحسب ذرياً عبر{' '}
              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>micro_usd</span> داخل PostgreSQL.
            </div>

            <div className="metric-card">
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>
                حاسبة ومعادلة توزيع الـ CPM في الوقت الفعلي
              </div>

              <div className="admin-kpi-grid" style={{ marginBottom: 14 }}>
                <div className="admin-kpi-box">
                  <span className="admin-kpi-label">تكلفة الألف ظهور (CPM الأساسي)</span>
                  <strong className="admin-kpi-val tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    ${baseCpmUsd.toFixed(2)} / 1,000
                  </strong>
                  <span className="admin-kpi-sub">سعر ظهور إعلان موثّق بالكامل</span>
                </div>
                <div className="admin-kpi-box" style={{ borderColor: 'var(--accent-green)' }}>
                  <span className="admin-kpi-label">عائد المتصفح الواحد ({viewerPct.toFixed(1)}%)</span>
                  <strong
                    className="admin-kpi-val tabular-nums"
                    dir="ltr"
                    style={{ unicodeBidi: 'isolate', color: 'var(--accent-green)' }}
                  >
                    ${formatMicroUsd(viewerPer1ViewMicroUsd)}
                  </strong>
                  <span className="admin-kpi-sub">
                    لكل تفاعل/مشاهدة · (${viewerPer1kUsd.toFixed(2)} لكل 1,000)
                  </span>
                </div>
                <div className="admin-kpi-box">
                  <span className="admin-kpi-label">عائد مستضيف المحتوى ({creatorPct.toFixed(1)}%)</span>
                  <strong className="admin-kpi-val tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    ${creatorPer1kUsd.toFixed(2)} / 1k
                  </strong>
                  <span className="admin-kpi-sub">للصفحة / القناة المستضيفة</span>
                </div>
                <div className="admin-kpi-box">
                  <span className="admin-kpi-label">صافي ربح المنصة ({platformPct.toFixed(1)}%)</span>
                  <strong className="admin-kpi-val tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    ${platformPer1kUsd.toFixed(2)} / 1k
                  </strong>
                  <span className="admin-kpi-sub">يُودع في خزانة إيجي غرام</span>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSavePricingConfig();
                }}
                style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                <div className="form-grid-2">
                  <div className="form-field">
                    <label>تكلفة الألف ظهور CPM ($ USD)</label>
                    <input
                      type="number"
                      step="0.05"
                      min="0.1"
                      dir="ltr"
                      className="form-input tabular-nums"
                      value={(pricingDraft.baseCpmMicroUsd / 1_000_000).toString()}
                      onChange={(e) =>
                        setPricingDraft((p) => ({
                          ...p,
                          baseCpmMicroUsd: Math.max(100_000, Math.round(Number(e.target.value) * 1_000_000)),
                        }))
                      }
                    />
                  </div>
                  <div className="form-field">
                    <label>نسبة المتصفح (بـ BPS — مثال 500 = 5%)</label>
                    <input
                      type="number"
                      min={100}
                      max={3000}
                      step={50}
                      dir="ltr"
                      className="form-input tabular-nums"
                      value={pricingDraft.viewerShareBps}
                      onChange={(e) =>
                        setPricingDraft((p) => ({
                          ...p,
                          viewerShareBps: Number(e.target.value) || 500,
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field">
                    <label>نسبة صانع المحتوى المستضيف (بـ BPS — مثال 5000 = 50%)</label>
                    <input
                      type="number"
                      min={1000}
                      max={7000}
                      step={100}
                      dir="ltr"
                      className="form-input tabular-nums"
                      value={pricingDraft.creatorShareBps}
                      onChange={(e) =>
                        setPricingDraft((p) => ({
                          ...p,
                          creatorShareBps: Number(e.target.value) || 5000,
                        }))
                      }
                    />
                  </div>
                  <div className="form-field">
                    <label>سعر النقرة CPC ($ USD)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      dir="ltr"
                      className="form-input tabular-nums"
                      value={(pricingDraft.cpcMicroUsd / 1_000_000).toString()}
                      onChange={(e) =>
                        setPricingDraft((p) => ({
                          ...p,
                          cpcMicroUsd: Math.max(10_000, Math.round(Number(e.target.value) * 1_000_000)),
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field">
                    <label>سعر العميل المحتمل CPL ($ USD)</label>
                    <input
                      type="number"
                      step="0.05"
                      min="0.1"
                      dir="ltr"
                      className="form-input tabular-nums"
                      value={(pricingDraft.cplMicroUsd / 1_000_000).toString()}
                      onChange={(e) =>
                        setPricingDraft((p) => ({
                          ...p,
                          cplMicroUsd: Math.max(50_000, Math.round(Number(e.target.value) * 1_000_000)),
                        }))
                      }
                    />
                  </div>
                  <div className="form-field">
                    <label>سعر تثبيت التطبيق CPI ($ USD)</label>
                    <input
                      type="number"
                      step="0.05"
                      min="0.1"
                      dir="ltr"
                      className="form-input tabular-nums"
                      value={(pricingDraft.cpiMicroUsd / 1_000_000).toString()}
                      onChange={(e) =>
                        setPricingDraft((p) => ({
                          ...p,
                          cpiMicroUsd: Math.max(50_000, Math.round(Number(e.target.value) * 1_000_000)),
                        }))
                      }
                    />
                  </div>
                </div>

                <button type="submit" className="btn-primary" disabled={savingPricing} style={{ alignSelf: 'flex-start' }}>
                  {savingPricing ? 'جارٍ الحفظ ذرياً...' : 'حفظ محرك التسعير السري'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* 3. FULL USERS CRM & MANUAL WALLET ADJUSTMENT */}
        {section === 'users' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="metric-card">
              <div className="admin-crm-toolbar">
                <div style={{ position: 'relative', flex: '1 1 240px' }}>
                  <span style={{ position: 'absolute', insetInlineStart: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }}>
                    <SearchIcon size={15} />
                  </span>
                  <input
                    className="form-input"
                    style={{ paddingInlineStart: 32 }}
                    placeholder="بحث باسم العضو أو @handle..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(
                    [
                      ['all', 'الكل'],
                      ['verified', 'موثّقون'],
                      ['admins', 'المدراء'],
                      ['suspended', 'المجمّدون'],
                    ] as const
                  ).map(([fId, fLbl]) => (
                    <button
                      key={fId}
                      type="button"
                      className={`mood-chip ${userFilter === fId ? 'is-active' : ''}`}
                      onClick={() => setUserFilter(fId)}
                    >
                      {fLbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="admin-table-wrap">
                <table className="admin-data-table">
                  <thead>
                    <tr>
                      <th>العضو</th>
                      <th>الدور والحالة</th>
                      <th>رصيد المحفظة</th>
                      <th>إجراءات التحكّم</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => (
                      <tr key={u.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <img src={u.avatar} alt={u.fullName} className="avatar-circle" width={34} height={34} />
                            <div>
                              <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                                <span>{u.fullName}</span>
                                {u.verified && <VerifiedBadge size={13} />}
                              </div>
                              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }} dir="ltr">
                                @{u.handle}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <select
                            className="form-input"
                            style={{ padding: '4px 8px', fontSize: 12, width: 'auto', marginBottom: 4 }}
                            value={u.platformRole}
                            disabled={busyActionId === u.id}
                            onChange={(e) => void handleUserAction(u.id, 'set_role', e.target.value)}
                          >
                            <option value="user">عضو (user)</option>
                            <option value="moderator">مشرف (moderator)</option>
                            <option value="super_admin">مؤسس (super_admin)</option>
                          </select>
                          <div style={{ fontSize: 11, color: u.isSuspended ? 'var(--accent-red)' : 'var(--accent-green)' }}>
                            {u.isSuspended ? 'حساب مجمّد' : 'نشط'}
                          </div>
                        </td>
                        <td className="tabular-nums">
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700 }}>
                            <Star3D size={14} />
                            <span>{(u.starsBalance ?? 0).toLocaleString('en-US')}</span>
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)' }} dir="ltr">
                            تصفح: ${formatMicroUsd(u.viewerMicroUsd ?? 0)} · مبدع: ${formatMicroUsd(u.creatorMicroUsd ?? 0)}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn-gold"
                              style={{ padding: '4px 10px', fontSize: 12 }}
                              onClick={() => setWalletTargetUser(u)}
                            >
                              تعديل الرصيد
                            </button>
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: '4px 10px', fontSize: 12 }}
                              disabled={busyActionId === u.id}
                              onClick={() => void handleUserAction(u.id, 'toggle_verified')}
                            >
                              {u.verified ? 'إلغاء الشارة' : 'منح شارة'}
                            </button>
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{
                                padding: '4px 10px',
                                fontSize: 12,
                                color: u.isSuspended ? 'var(--accent-green)' : 'var(--accent-red)',
                              }}
                              disabled={busyActionId === u.id}
                              onClick={() => void handleUserAction(u.id, 'toggle_suspend')}
                            >
                              {u.isSuspended ? 'فك التجميد' : 'تجميد'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 4. ADS REVIEW, POLICY MODERATION, APPEALS & AD ACCOUNT GOVERNANCE */}
        {section === 'campaigns' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="metric-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                <div style={{ fontSize: 15, fontWeight: 700 }}>
                  طابور مراجعة وسياسات الإعلانات ({adsQueue ? adsQueue.campaigns.length : snapshot.campaigns.length})
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(
                    [
                      ['all', 'الكل'],
                      ['pending_review', 'قيد المراجعة'],
                      ['active', 'نشطة'],
                      ['rejected', 'مرفوضة'],
                    ] as const
                  ).map(([fk, fl]) => (
                    <button
                      key={fk}
                      type="button"
                      className={`mood-chip ${adsModFilter === fk ? 'is-active' : ''}`}
                      onClick={() => setAdsModFilter(fk)}
                    >
                      {fl}
                    </button>
                  ))}
                </div>
              </div>

              {adsQueue ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {adsQueue.campaigns
                    .filter((c) => adsModFilter === 'all' || c.status === adsModFilter)
                    .map((c) => (
                      <div key={c.id} className="admin-row-card" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                          <div style={{ display: 'flex', gap: 12, flex: '1 1 300px' }}>
                            {c.imageUrl && (
                              <img
                                src={c.imageUrl}
                                alt={c.title}
                                width={64}
                                height={64}
                                style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }}
                              />
                            )}
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <strong>{c.title}</strong>
                                <span className="pill-badge">{c.status}</span>
                                <span className="pill-badge" dir="ltr">{c.accountCode}</span>
                                {c.policyFlags.map((pf) => (
                                  <span key={pf} className="pill-badge" style={{ color: 'var(--accent-red)' }} dir="ltr">
                                    {pf}
                                  </span>
                                ))}
                              </div>
                              <div style={{ fontSize: 12.5, marginTop: 4 }}>{c.adText}</div>
                              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                                {c.businessName} · <span dir="ltr">@{c.advertiserHandle}</span> · المواضع: {c.placements.join('، ')}
                                {c.destinationUrl && (
                                  <>
                                    {' · '}
                                    <a href={c.destinationUrl} target="_blank" rel="noopener noreferrer" dir="ltr">
                                      {c.destinationUrl.slice(0, 46)}
                                    </a>
                                  </>
                                )}
                              </div>
                              <div style={{ fontSize: 12, marginTop: 4 }} className="tabular-nums">
                                الميزانية: <strong>{(c.budgetCents / 100).toFixed(2)}</strong> · الضمان المحجوز:{' '}
                                <strong>{(c.escrowReservedCents / 100).toFixed(2)}</strong> · الظهور: {c.impressions} · النقرات: {c.clicks} · التحويلات: {c.conversions}
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 260 }}>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <select
                                className="form-input"
                                style={{ fontSize: 12, padding: '5px 8px' }}
                                value={modReasonByCamp[c.id] || 'misleading_claim'}
                                onChange={(e) =>
                                  setModReasonByCamp((prev) => ({ ...prev, [c.id]: e.target.value }))
                                }
                              >
                                <option value="approved_clean">مطابق للسياسات</option>
                                <option value="misleading_claim">ادعاء مضلل أو مبالغ فيه</option>
                                <option value="prohibited_product">منتج أو نشاط محظور</option>
                                <option value="broken_landing_page">صفحة هبوط معطلة أو مخادعة</option>
                                <option value="low_quality_creative">جودة تصميم أو نص غير مطابقة</option>
                                <option value="trademark_copyright">حقوق ملكية وعلامة تجارية</option>
                              </select>
                              <input
                                className="form-input"
                                style={{ fontSize: 12, padding: '5px 8px' }}
                                placeholder="ملاحظة للمعلن..."
                                value={modNoteByCamp[c.id] || ''}
                                onChange={(e) =>
                                  setModNoteByCamp((prev) => ({ ...prev, [c.id]: e.target.value }))
                                }
                              />
                            </div>
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                className="btn-primary"
                                style={{ padding: '5px 10px', fontSize: 12 }}
                                disabled={busyActionId === c.id}
                                onClick={async () => {
                                  setBusyActionId(c.id);
                                  const r = await moderateAdCampaignAdmin({
                                    campaignId: c.id,
                                    decision: 'approve',
                                    reasonCode: 'approved_clean',
                                    note: modNoteByCamp[c.id] || '',
                                  });
                                  setBusyActionId(null);
                                  if (r.error) onNotify(r.error);
                                  else {
                                    onNotify('تم اعتماد الحملة وتفعيلها في محرك التوزيع.');
                                    await loadSnapshot();
                                  }
                                }}
                              >
                                اعتماد وتشغيل
                              </button>
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{ padding: '5px 10px', fontSize: 12 }}
                                disabled={busyActionId === c.id}
                                onClick={async () => {
                                  setBusyActionId(c.id);
                                  const r = await moderateAdCampaignAdmin({
                                    campaignId: c.id,
                                    decision: 'request_changes',
                                    reasonCode: modReasonByCamp[c.id] || 'low_quality_creative',
                                    note: modNoteByCamp[c.id] || 'يرجى تعديل الإعلان وإعادة الإرسال',
                                  });
                                  setBusyActionId(null);
                                  if (r.error) onNotify(r.error);
                                  else {
                                    onNotify('تم إرجاع الحملة كمسودة للمعلن مع تحرير الميزانية.');
                                    await loadSnapshot();
                                  }
                                }}
                              >
                                طلب تعديل
                              </button>
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{ padding: '5px 10px', fontSize: 12 }}
                                disabled={busyActionId === c.id}
                                onClick={async () => {
                                  setBusyActionId(c.id);
                                  const r = await moderateAdCampaignAdmin({
                                    campaignId: c.id,
                                    decision: 'suspend',
                                    reasonCode: modReasonByCamp[c.id] || 'policy_pause',
                                    note: modNoteByCamp[c.id] || '',
                                  });
                                  setBusyActionId(null);
                                  if (r.error) onNotify(r.error);
                                  else {
                                    onNotify('تم تعليق الحملة مؤقتاً.');
                                    await loadSnapshot();
                                  }
                                }}
                              >
                                تعليق
                              </button>
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{ padding: '5px 10px', fontSize: 12, color: 'var(--accent-red)' }}
                                disabled={busyActionId === c.id}
                                onClick={async () => {
                                  setBusyActionId(c.id);
                                  const r = await moderateAdCampaignAdmin({
                                    campaignId: c.id,
                                    decision: 'reject',
                                    reasonCode: modReasonByCamp[c.id] || 'misleading_claim',
                                    note: modNoteByCamp[c.id] || 'رفض لمخالفة السياسات الإعلانية',
                                  });
                                  setBusyActionId(null);
                                  if (r.error) onNotify(r.error);
                                  else {
                                    onNotify('تم رفض الحملة وإرجاع الميزانية المحجوزة لمحفظة المعلن.');
                                    await loadSnapshot();
                                  }
                                }}
                              >
                                رفض وإرجاع الضمان
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {snapshot.campaigns.map((c) => (
                    <div key={c.id} className="admin-row-card">
                      <div>
                        <strong>{c.title}</strong> · <span className="pill-badge">{c.status}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="btn-primary" onClick={() => void handleCampaignDecision(c.id, 'approve')}>
                          اعتماد
                        </button>
                        <button type="button" className="btn-secondary" onClick={() => void handleCampaignDecision(c.id, 'pause')}>
                          إيقاف
                        </button>
                        <button type="button" className="btn-secondary" onClick={() => void handleCampaignDecision(c.id, 'reject')}>
                          رفض
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Advertiser Appeals Review Queue */}
            {adsQueue && (
              <div className="metric-card">
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>
                  طلبات الطعون على الإعلانات المرفوضة (Ad Appeals: {adsQueue.appeals.length})
                </div>
                {adsQueue.appeals.length === 0 ? (
                  <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>لا توجد طعون معلقة حالياً.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {adsQueue.appeals.map((ap) => (
                      <div key={ap.id} className="admin-row-card">
                        <div style={{ flex: 1 }}>
                          <strong>{ap.campaignTitle}</strong>{' '}
                          <span className="pill-badge" dir="ltr">{ap.accountCode}</span>{' '}
                          <span className="pill-badge">{ap.status}</span>
                          <div style={{ fontSize: 12.5, marginTop: 4 }}>نص الطعن: {ap.appealReason}</div>
                          {ap.campaignRejectionReason && (
                            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                              سبب الرفض السابق: {ap.campaignRejectionReason}
                            </div>
                          )}
                        </div>
                        {ap.status === 'pending' && (
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                            <input
                              className="form-input"
                              style={{ fontSize: 12, padding: '5px 8px', width: 170 }}
                              placeholder="رد المراجع..."
                              value={appealNoteById[ap.id] || ''}
                              onChange={(e) =>
                                setAppealNoteById((prev) => ({ ...prev, [ap.id]: e.target.value }))
                              }
                            />
                            <button
                              type="button"
                              className="btn-primary"
                              style={{ padding: '5px 10px', fontSize: 12 }}
                              onClick={async () => {
                                const r = await resolveAdAppealAdmin({
                                  appealId: ap.id,
                                  decision: 'approved',
                                  note: appealNoteById[ap.id] || 'تم قبول الطعن',
                                });
                                if (r.error) onNotify(r.error);
                                else {
                                  onNotify('تم قبول الطعن وإتاحة إعادة إرسال الحملة.');
                                  await loadSnapshot();
                                }
                              }}
                            >
                              قبول الطعن
                            </button>
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: '5px 10px', fontSize: 12, color: 'var(--accent-red)' }}
                              onClick={async () => {
                                const r = await resolveAdAppealAdmin({
                                  appealId: ap.id,
                                  decision: 'rejected',
                                  note: appealNoteById[ap.id] || 'تأكيد قرار الرفض',
                                });
                                if (r.error) onNotify(r.error);
                                else {
                                  onNotify('تم رفض الطعن وتوثيق القرار.');
                                  await loadSnapshot();
                                }
                              }}
                            >
                              رفض الطعن
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Ad Accounts Restriction Governance */}
            {adsQueue && (
              <div className="metric-card">
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>
                  حوكمة وتقييد الحسابات الإعلانية ({adsQueue.adAccounts.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {adsQueue.adAccounts.map((ac) => (
                    <div key={ac.id} className="admin-row-card">
                      <div>
                        <strong>{ac.businessName}</strong>{' '}
                        <span className="pill-badge" dir="ltr">{ac.accountCode}</span>{' '}
                        <span className="pill-badge">{ac.status}</span>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }} className="tabular-nums">
                          العملة: {ac.currency} · الرصيد المتاح: {(ac.adBalanceCents / 100).toFixed(2)} · المحجوز: {(ac.escrowReservedCents / 100).toFixed(2)}
                          {ac.restrictionReason ? ` · سبب التقييد: ${ac.restrictionReason}` : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        {ac.status !== 'restricted' ? (
                          <>
                            <input
                              className="form-input"
                              style={{ fontSize: 12, padding: '4px 8px', width: 160 }}
                              placeholder="سبب التقييد..."
                              value={restrictReasonByAcc[ac.id] || ''}
                              onChange={(e) =>
                                setRestrictReasonByAcc((prev) => ({ ...prev, [ac.id]: e.target.value }))
                              }
                            />
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: '5px 10px', fontSize: 12, color: 'var(--accent-red)' }}
                              onClick={async () => {
                                const r = await setAdAccountRestrictionAdmin({
                                  adAccountId: ac.id,
                                  status: 'restricted',
                                  reason: restrictReasonByAcc[ac.id] || 'مخالفة متكررة لسياسات الإعلانات',
                                });
                                if (r.error) onNotify(r.error);
                                else {
                                  onNotify(`تم تقييد الحساب ${ac.accountCode} وإيقاف حملاته النشطة.`);
                                  await loadSnapshot();
                                }
                              }}
                            >
                              تقييد الحساب
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn-primary"
                            style={{ padding: '5px 10px', fontSize: 12 }}
                            onClick={async () => {
                              const r = await setAdAccountRestrictionAdmin({
                                adAccountId: ac.id,
                                status: 'active',
                                reason: '',
                              });
                              if (r.error) onNotify(r.error);
                              else {
                                onNotify(`تمت إعادة تفعيل الحساب الإعلاني ${ac.accountCode}.`);
                                await loadSnapshot();
                              }
                            }}
                          >
                            إعادة تفعيل الحساب
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {snapshot.recentLeads && snapshot.recentLeads.length > 0 && (
              <div className="metric-card">
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>
                  أحدث العملاء المحتملين (Platform Leads Monitor)
                </div>
                <div className="admin-table-wrap">
                  <table className="admin-data-table">
                    <thead>
                      <tr>
                        <th>العميل</th>
                        <th>الجوال</th>
                        <th>الحملة</th>
                        <th>الوقت</th>
                      </tr>
                    </thead>
                    <tbody>
                      {snapshot.recentLeads.map((l) => (
                        <tr key={l.id}>
                          <td><strong>{l.leadName}</strong></td>
                          <td dir="ltr">{l.leadPhone}</td>
                          <td>{l.campaignTitle}</td>
                          <td>{l.createdAt}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 5. PAGES & BLUE BADGE VERIFICATION */}
        {section === 'pages' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="metric-card">
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>
                طلبات الشارة الزرقاء المعلقة والمكتملة ({snapshot.verifications.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {snapshot.verifications.map((v) => (
                  <div key={v.id} className="admin-row-card">
                    <div>
                      <strong>{v.targetName}</strong>{' '}
                      <span dir="ltr" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>@{v.targetHandle}</span>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                        {v.category} · {v.proofNote}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <span className="pill-badge">{v.status}</span>
                      {v.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            className="btn-primary"
                            style={{ padding: '5px 12px', fontSize: 12 }}
                            disabled={busyActionId === v.id}
                            onClick={() => void handleVerificationDecision(v.id, 'approve')}
                          >
                            <CheckCircleIcon size={14} />
                            <span>توثيق الآن</span>
                          </button>
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: '5px 12px', fontSize: 12, color: 'var(--accent-red)' }}
                            disabled={busyActionId === v.id}
                            onClick={() => void handleVerificationDecision(v.id, 'reject')}
                          >
                            رفض
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="metric-card">
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>
                الصفحات الرسمية على المنصة ({snapshot.pages.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {snapshot.pages.map((pg) => (
                  <div key={pg.id} className="admin-row-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <img src={pg.avatar} alt={pg.name} className="avatar-circle" width={36} height={36} />
                      <div>
                        <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          {pg.name} {pg.verified && <VerifiedBadge size={14} />}
                        </strong>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          <span dir="ltr">@{pg.handle}</span> · المالك: @{pg.ownerHandle} · {pg.followersCount.toLocaleString('en-US')} متابع
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ fontSize: 12, padding: '5px 12px' }}
                      disabled={busyActionId === pg.id}
                      onClick={() => void handleTogglePageBadge(pg.id, !pg.verified)}
                    >
                      {pg.verified ? 'سحب الشارة الزرقاء' : 'منح الشارة الزرقاء'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 6. CONTENT MODERATION & AUTO-MOD KEYWORDS */}
        {section === 'moderation' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="metric-card">
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>
                الكلمات المحظورة والتصفية التلقائية (Auto-Mod Keywords)
              </div>
              <form
                style={{ display: 'flex', gap: 8, marginBottom: 12 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  const kw = newKeywordDraft.trim();
                  if (!kw || pricingDraft.autoModKeywords.includes(kw)) return;
                  const next = {
                    ...pricingDraft,
                    autoModKeywords: [...pricingDraft.autoModKeywords, kw],
                  };
                  setPricingDraft(next);
                  setNewKeywordDraft('');
                  void handleSavePricingConfig(next);
                }}
              >
                <input
                  type="text"
                  className="form-input"
                  placeholder="أضف كلمة أو نمطاً محظوراً..."
                  value={newKeywordDraft}
                  onChange={(e) => setNewKeywordDraft(e.target.value)}
                />
                <button type="submit" className="btn-primary">
                  إضافة وحفظ
                </button>
              </form>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {pricingDraft.autoModKeywords.map((kw) => (
                  <span key={kw} className="pill-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span>{kw}</span>
                    <button
                      type="button"
                      style={{ color: 'var(--accent-red)', fontWeight: 700 }}
                      onClick={() => {
                        const next = {
                          ...pricingDraft,
                          autoModKeywords: pricingDraft.autoModKeywords.filter((item) => item !== kw),
                        };
                        setPricingDraft(next);
                        void handleSavePricingConfig(next);
                      }}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="metric-card">
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>
                طابور البلاغات والمخالفات ({snapshot.reports.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {snapshot.reports.map((rep) => (
                  <div key={rep.id} className="admin-row-card">
                    <div>
                      <strong>{rep.targetLabel}</strong>{' '}
                      <span className="pill-badge">{REASON_LABELS[rep.reason] || rep.reason}</span>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                        من <span dir="ltr">@{rep.reporterHandle}</span> · {rep.details}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {(rep.targetType === 'thread' || rep.targetType === 'message') && isCloudSession && (
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '5px 12px', fontSize: 12, fontWeight: 700 }}
                          disabled={loadingEvidenceId === rep.id}
                          onClick={async () => {
                            setLoadingEvidenceId(rep.id);
                            try {
                              const res = await adminFetchReportedThreadMessages(rep.id);
                              if (res.error || !res.evidence) {
                                onNotify(res.error || 'تعذر فتح المحادثة المُبلَّغ عنها.');
                              } else {
                                setEvidenceModal(res.evidence);
                                void loadSnapshot();
                              }
                            } finally {
                              setLoadingEvidenceId(null);
                            }
                          }}
                        >
                          <EyeIcon size={14} />
                          <span>{loadingEvidenceId === rep.id ? 'جاري التحميل...' : 'معاينة المحادثة كاملة'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ padding: '5px 12px', fontSize: 12 }}
                        disabled={busyActionId === rep.id}
                        onClick={() => void handleReportDecision(rep.id, 'resolve', true)}
                      >
                        حذف المحتوى وإغلاق
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: '5px 12px', fontSize: 12 }}
                        disabled={busyActionId === rep.id}
                        onClick={() => void handleReportDecision(rep.id, 'dismiss', false)}
                      >
                        تجاهل
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {snapshot.recentPosts.length > 0 && (
              <div className="metric-card">
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>أحدث المنشورات على المنصة</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {snapshot.recentPosts.map((rp) => (
                    <div key={rp.id} className="admin-row-card">
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <strong>{rp.authorName}</strong>{' '}
                        <span dir="ltr" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>@{rp.authorHandle}</span>
                        <div style={{ fontSize: 12.5, marginTop: 3 }}>{rp.bodyPreview}</div>
                      </div>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ fontSize: 12, color: rp.isRemoved ? 'var(--accent-green)' : 'var(--accent-red)' }}
                        disabled={busyActionId === rp.id}
                        onClick={() => void handleModeratePost(rp.id, !rp.isRemoved)}
                      >
                        {rp.isRemoved ? 'استعادة المنشور' : 'إخفاء فوراً'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 7. FINANCE, PAYPAL/KASHIER & KYC PAYOUTS */}
        {section === 'finance' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="metric-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                <strong style={{ fontSize: 15 }}>طلبات سحب الأرباح وتوثيق KYC ({snapshot.payouts.length})</strong>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    downloadCsv(
                      `egygram-payments-${new Date().toISOString().slice(0, 10)}.csv`,
                      ['Order ID', 'User', 'Provider', 'Purpose', 'Amount', 'Currency', 'Stars', 'Status', 'Created'],
                      snapshot.paymentOrders.map((o) => [
                        o.id,
                        `@${o.userHandle}`,
                        o.provider,
                        o.purpose,
                        (o.amountCents / 100).toFixed(2),
                        o.currency,
                        o.starsAmount,
                        o.status,
                        o.createdAt,
                      ])
                    );
                    onNotify('تم تصدير تقرير المدفوعات CSV بنجاح.');
                  }}
                >
                  <DownloadIcon size={15} />
                  <span>تصدير المدفوعات CSV</span>
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {snapshot.payouts.map((p) => (
                  <div key={p.id} className="admin-row-card">
                    <div>
                      <strong>
                        {p.userName} (<span dir="ltr">@{p.userHandle}</span>) —{' '}
                        <span dir="ltr">${p.amountUsd.toFixed(2)}</span>
                      </strong>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                        {p.payoutRail} · <span dir="ltr">{p.payoutDestination}</span> · KYC: {p.kycFullName} (**{p.kycDocumentLast4})
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                      <span className="pill-badge">{p.status} · {p.kycStatus}</span>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: '5px 10px', fontSize: 12 }}
                        disabled={busyActionId === p.id}
                        onClick={() => void handlePayoutDecision(p.id, 'verify_kyc')}
                      >
                        توثيق KYC
                      </button>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ padding: '5px 10px', fontSize: 12 }}
                        disabled={busyActionId === p.id}
                        onClick={() => void handlePayoutDecision(p.id, 'mark_paid')}
                      >
                        صرف وتأكيد
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: '5px 10px', fontSize: 12, color: 'var(--accent-red)' }}
                        disabled={busyActionId === p.id}
                        onClick={() => void handlePayoutDecision(p.id, 'reject')}
                      >
                        رفض واسترداد
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="metric-card">
              <strong style={{ fontSize: 15 }}>أحدث أوامر الشحن (PayPal & Kashier)</strong>
              <div className="admin-table-wrap" style={{ marginTop: 10 }}>
                <table className="admin-data-table">
                  <thead>
                    <tr>
                      <th>العضو</th>
                      <th>البوابة</th>
                      <th>النجوم / المبلغ</th>
                      <th>الحالة</th>
                      <th>الوقت</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.paymentOrders.map((o) => (
                      <tr key={o.id}>
                        <td dir="ltr">@{o.userHandle}</td>
                        <td dir="ltr">{o.provider.toUpperCase()}</td>
                        <td className="tabular-nums">
                          {o.starsAmount} ★ · {(o.amountCents / 100).toFixed(2)} {o.currency}
                        </td>
                        <td>{o.status}</td>
                        <td>{o.createdAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* 8. 3D GIFT STUDIO */}
        {section === 'gifts' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="metric-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <Star3D size={22} />
                <strong style={{ fontSize: 16 }}>استوديو الهدايا الفاخرة 3D ({snapshot.giftCatalog.length})</strong>
              </div>
              <div className="gifts-3d-modal-grid">
                {snapshot.giftCatalog.map((g) => (
                  <div key={g.id} className="gift-3d-card is-premium-card">
                    <div className="gift-3d-card-top">
                      <span className={`gift-tier-pill tier-${g.tier}`}>{g.tier}</span>
                      {g.totalEdition && (
                        <span className="gift-edition-badge tabular-nums">
                          {g.remainingStock ?? 0}/{g.totalEdition}
                        </span>
                      )}
                    </div>
                    <div className="gift-3d-artwork-stage">
                      <Gift3DArtwork giftId={g.id} giftName={g.name} size={68} animated={g.tier !== 'classic'} />
                    </div>
                    <div className="gift-3d-card-name">{g.name}</div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, color: 'var(--accent-gold)', fontWeight: 700 }}>
                      <Star3D size={14} />
                      <span className="tabular-nums">{g.starsCost.toLocaleString('en-US')}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <form className="metric-card" onSubmit={(e) => { void handleUpsertGift(e); }}>
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>إضافة أو تعديل هدية 3D في الكتالوج</div>
              <div className="form-grid-2">
                <div className="form-field">
                  <label>معرّف الهدية (اختياري للتعديل)</label>
                  <input
                    className="form-input"
                    dir="ltr"
                    placeholder="gift-royal-crown"
                    value={giftIdDraft}
                    onChange={(e) => setGiftIdDraft(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label>اسم الهدية بالعربية</label>
                  <input
                    className="form-input"
                    placeholder="تاج الملوك الذهبي"
                    value={giftNameDraft}
                    onChange={(e) => setGiftNameDraft(e.target.value)}
                    required
                  />
                </div>
                <div className="form-field">
                  <label>السعر بالنجوم ★</label>
                  <input
                    type="number"
                    className="form-input tabular-nums"
                    dir="ltr"
                    min={5}
                    value={giftStarsDraft}
                    onChange={(e) => setGiftStarsDraft(e.target.value)}
                    required
                  />
                </div>
                <div className="form-field">
                  <label>الفئة والنسخ</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <select
                      className="form-input"
                      value={giftTierDraft}
                      onChange={(e) => setGiftTierDraft(e.target.value as 'classic' | 'limited' | 'premium')}
                    >
                      <option value="classic">classic</option>
                      <option value="limited">limited</option>
                      <option value="premium">premium</option>
                    </select>
                    {giftTierDraft !== 'classic' && (
                      <input
                        type="number"
                        className="form-input tabular-nums"
                        dir="ltr"
                        value={giftEditionDraft}
                        onChange={(e) => setGiftEditionDraft(e.target.value)}
                        placeholder="250"
                      />
                    )}
                  </div>
                </div>
              </div>
              <button type="submit" className="btn-primary" disabled={busyActionId === 'gift-upsert'}>
                حفظ الهدية في الكتالوج السحابي
              </button>
            </form>
          </div>
        )}

        {/* 9. FEATURE FLAGS & PLATFORM BROADCAST */}
        {section === 'flags' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="metric-card">
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>
                أعلام تشغيل الميزات الفورية (Feature Flags)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {FEATURE_FLAG_ITEMS.map((item) => {
                  const enabled = Boolean(pricingDraft.featureFlags[item.key]);
                  return (
                    <div key={item.key} className="settings-toggle-row">
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 600 }}>{item.label}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{item.desc}</div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        className={`toggle-switch ${enabled ? 'is-on' : ''}`}
                        onClick={() => {
                          const next = {
                            ...pricingDraft,
                            featureFlags: {
                              ...pricingDraft.featureFlags,
                              [item.key]: !enabled,
                            },
                          };
                          setPricingDraft(next);
                          void handleSavePricingConfig(next);
                        }}
                      >
                        <span className="toggle-knob" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <form className="metric-card" onSubmit={(e) => { void handleSavePlatformSettings(e); }}>
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>البث العام ووضع الصيانة والحد الأدنى</div>
              <div className="form-field">
                <label>رسالة البث العام لأعلى المنصة (Global Broadcast Banner)</label>
                <input
                  className="form-input"
                  placeholder="مثال: أهلاً بكم في الإصدار v3 الجديد من إيجي غرام"
                  value={settingsDraft.broadcastBanner}
                  onChange={(e) => setSettingsDraft((s) => ({ ...s, broadcastBanner: e.target.value }))}
                />
              </div>
              <div className="form-grid-2">
                <div className="form-field">
                  <label>بونص تحويل أرباح المشاهدات إلى نجوم (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    dir="ltr"
                    className="form-input tabular-nums"
                    value={settingsDraft.starsConversionBonusPct}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, starsConversionBonusPct: Number(e.target.value) || 20 }))
                    }
                  />
                </div>
                <div className="form-field">
                  <label>الحد الأدنى للسحب KYC ($ USD)</label>
                  <input
                    type="number"
                    min={5}
                    dir="ltr"
                    className="form-input tabular-nums"
                    value={Math.round(settingsDraft.minPayoutCents / 100)}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({ ...s, minPayoutCents: Math.max(500, Number(e.target.value) * 100) }))
                    }
                  />
                </div>
                <div className="form-field">
                  <label>
                    سعر صرف الدولار مقابل الجنيه (<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>USD → EGP</span>) لبوابة Kashier
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    step="0.05"
                    dir="ltr"
                    className="form-input tabular-nums"
                    value={settingsDraft.usdToEgpRate}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setSettingsDraft((s) => ({
                        ...s,
                        usdToEgpRate: Number.isFinite(val) && val > 0 ? val : 50,
                      }));
                    }}
                  />
                </div>
              </div>
              <div className="settings-toggle-row" style={{ marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>تفعيل وضع الصيانة المجدولة (Maintenance Mode)</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>يظهر شريط تنبيه للمستخدمين مع إبقاء لوحة الإدارة متاحة</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settingsDraft.maintenanceMode}
                  className={`toggle-switch ${settingsDraft.maintenanceMode ? 'is-on' : ''}`}
                  onClick={() => setSettingsDraft((s) => ({ ...s, maintenanceMode: !s.maintenanceMode }))}
                >
                  <span className="toggle-knob" />
                </button>
              </div>
              <button type="submit" className="btn-primary" disabled={savingSettings}>
                {savingSettings ? 'جارٍ الحفظ...' : 'حفظ إعدادات البث والصيانة'}
              </button>
            </form>
          </div>
        )}

        {/* 10. IMMUTABLE SECURITY AUDIT LOG */}
        {section === 'audit' && (
          <div className="metric-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
              <strong style={{ fontSize: 15 }}>سجل الأمان والتدقيق الإداري ({snapshot.auditLogs.length})</strong>
              <button
                type="button"
                className="btn-secondary"
                disabled={snapshot.auditLogs.length === 0}
                onClick={() => {
                  downloadCsv(
                    `egygram-audit-${new Date().toISOString().slice(0, 10)}.csv`,
                    ['Audit ID', 'Actor', 'Action', 'Target Type', 'Target ID', 'Time'],
                    snapshot.auditLogs.map((a) => [a.id, `@${a.actorHandle}`, a.action, a.targetType, a.targetId, a.createdAt])
                  );
                  onNotify('تم تصدير سجل الأمان CSV بنجاح.');
                }}
              >
                <DownloadIcon size={15} />
                <span>تصدير سجل الأمان CSV</span>
              </button>
            </div>
            {snapshot.auditLogs.length === 0 ? (
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', padding: 16 }}>
                لا توجد أحداث مسجلة بعد في هذا العرض. كل عملية إدارية سحابية تُوثّق هنا تلقائياً.
              </div>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-data-table">
                  <thead>
                    <tr>
                      <th>المنفّذ</th>
                      <th>الإجراء</th>
                      <th>الهدف</th>
                      <th>الوقت</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.auditLogs.map((a) => (
                      <tr key={a.id}>
                        <td dir="ltr">@{a.actorHandle}</td>
                        <td dir="ltr"><strong>{a.action}</strong></td>
                        <td dir="ltr">{a.targetType}: {a.targetId}</td>
                        <td>{a.createdAt}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* 11. ENTERPRISE SUPPORT TICKETS & ADVERTISER HELPDESK */}
        {section === 'support' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Helpdesk KPI Summary Cards */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: 10,
              }}
            >
              {[
                {
                  label: 'بانتظار رد الإدارة (Open)',
                  val: supportInbox?.counts.open ?? 0,
                  accent: 'var(--accent-blue)',
                },
                {
                  label: 'تذاكر عاجلة (Urgent)',
                  val: supportInbox?.counts.urgentOpen ?? 0,
                  accent: 'var(--accent-red)',
                },
                {
                  label: 'قيد المعالجة',
                  val: supportInbox?.counts.inProgress ?? 0,
                  accent: 'var(--text-primary)',
                },
                {
                  label: 'تم الرد عليها',
                  val: supportInbox?.counts.answered ?? 0,
                  accent: 'var(--accent-green)',
                },
                {
                  label: 'محلولة ومغلقة',
                  val: supportInbox?.counts.resolved ?? 0,
                  accent: 'var(--text-secondary)',
                },
              ].map((k) => (
                <div key={k.label} className="admin-panel" style={{ padding: '12px 14px' }}>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{k.label}</div>
                  <strong
                    className="tabular-nums"
                    style={{ fontSize: 22, color: k.accent, display: 'block', marginTop: 4 }}
                  >
                    {k.val}
                  </strong>
                </div>
              ))}
            </div>

            {/* Helpdesk Filters & Search Bar */}
            <div
              className="admin-panel"
              style={{
                display: 'flex',
                gap: 10,
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', flex: 1 }}>
                <div style={{ position: 'relative', flex: '1 1 220px' }}>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="ابحث برقم التذكرة EGY-SUP، أو @handle، أو كود الحساب EGY-AD، أو العنوان..."
                    value={supSearchQuery}
                    onChange={(e) => setSupSearchQuery(e.target.value)}
                  />
                </div>
                <select
                  className="form-input"
                  style={{ width: 'auto' }}
                  value={supStatusFilter}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSupStatusFilter(next);
                    void reloadSupportInbox(next, supCategoryFilter);
                  }}
                >
                  <option value="all">كل الحالات ({supportInbox?.counts.total ?? 0})</option>
                  <option value="awaiting">بانتظار رد الإدارة</option>
                  <option value="open">مفتوحة جديدة</option>
                  <option value="in_progress">قيد المعالجة</option>
                  <option value="answered">تم الرد من الإدارة</option>
                  <option value="resolved">محلولة ومغلقة</option>
                </select>
                <select
                  className="form-input"
                  style={{ width: 'auto' }}
                  value={supCategoryFilter}
                  onChange={(e) => {
                    const next = e.target.value;
                    setSupCategoryFilter(next);
                    void reloadSupportInbox(supStatusFilter, next);
                  }}
                >
                  <option value="all">كل التصنيفات</option>
                  <option value="billing_payment">دفع وشحن رصيد وفواتير</option>
                  <option value="ad_campaign">حملات وإعلانات ممولة</option>
                  <option value="policy_account">سياسات وحسابات إعلانية</option>
                  <option value="pixel_technical">Pixel ومشاكل تقنية</option>
                  <option value="general">استفسارات عامة وشراكات</option>
                </select>
              </div>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => void reloadSupportInbox()}
              >
                تحديث التذاكر
              </button>
            </div>

            {/* Split Master-Detail Helpdesk Workspace */}
            {(() => {
              const allTickets = supportInbox?.tickets || [];
              const q = supSearchQuery.trim().toLowerCase();
              const filteredTickets = allTickets.filter((t) => {
                if (!q) return true;
                return `${t.ticketCode} ${t.subject} ${t.userName} ${t.userHandle} ${t.adAccountCode} ${t.adBusinessName}`
                  .toLowerCase()
                  .includes(q);
              });
              const activeTicket: AdminSupportTicketRow | undefined =
                filteredTickets.find((t) => t.id === selectedSupportId) ||
                filteredTickets[0];

              const categoryArMap: Record<AdminSupportTicketRow['category'], string> = {
                ad_campaign: 'حملات وإعلانات',
                billing_payment: 'دفع وشحن رصيد',
                policy_account: 'سياسات وحسابات',
                pixel_technical: 'Pixel وتقني',
                general: 'استفسار عام',
              };

              const statusArMap: Record<AdminSupportTicketRow['status'], string> = {
                open: 'مفتوحة — بانتظار الرد',
                in_progress: 'قيد المعالجة',
                answered: 'تم الرد على المعلن',
                resolved: 'تم الحل',
                closed: 'مغلقة',
              };

              const quickMacros = [
                {
                  label: 'استلام وجارٍ الفحص',
                  text: 'مرحباً بك في دعم إعلانات إيجي غرام. تم استلام استفسارك وجارٍ فحص تفاصيل الحساب من الفريق المختص وسنوافيك بالنتيجة فوراً.',
                },
                {
                  label: 'توضيح دفعة Kashier / البنك',
                  text: 'قمنا بمراجعة سجل المدفوعات لحسابك الإعلاني؛ العمليات التي تظهر بحالة (pending) تعني أن خطوة رمز التحقق البنكي (3D Secure / المحفظة) لم تكتمل من جهة البنك ولم يتم خصمها، وبمجرد إتمام عملية معتمدة يُشحن الرصيد وتصدر الفاتورة تلقائياً.',
                },
                {
                  label: 'تمت مراجعة وتفعيل الحملة',
                  text: 'تمت مراجعة حملتك الإعلانية والتأكد من مطابقتها لسياسات النشر على إيجي غرام، وهي الآن نشطة في نظام التوزيع.',
                },
                {
                  label: 'طلب إيصال أو رقم مرجع',
                  text: 'لمساعدتك بشكل أسرع، يرجى إرفاق صورة إيصال العملية أو رقم المرجع البنكي هنا داخل التذكرة لنقوم بالمطابقة الفورية.',
                },
              ];

              if (filteredTickets.length === 0) {
                return (
                  <div
                    className="admin-panel"
                    style={{ textAlign: 'center', padding: 36, color: 'var(--text-secondary)' }}
                  >
                    لا توجد تذاكر دعم فني مطابقة للفلتر الحالي. أي تذكرة يرسلها معلن من Ads Manager تظهر هنا فوراً.
                  </div>
                );
              }

              return (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(280px, 360px) minmax(0, 1fr)',
                    gap: 14,
                    alignItems: 'start',
                  }}
                >
                  {/* Left Inbox List */}
                  <div
                    className="admin-panel"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                      maxHeight: 680,
                      overflowY: 'auto',
                    }}
                  >
                    <strong style={{ fontSize: 14 }}>
                      صندوق التذاكر ({filteredTickets.length})
                    </strong>
                    {filteredTickets.map((t) => {
                      const isSel = activeTicket?.id === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setSelectedSupportId(t.id)}
                          style={{
                            textAlign: 'start',
                            padding: '10px 12px',
                            borderRadius: 12,
                            cursor: 'pointer',
                            border: isSel
                              ? '1.5px solid var(--accent-blue)'
                              : '1px solid var(--border-hairline)',
                            background: isSel ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                            color: 'var(--text-primary)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 4,
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                            <strong dir="ltr" style={{ fontSize: 11.5, color: 'var(--accent-blue)' }}>
                              {t.ticketCode}
                            </strong>
                            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                              {t.lastMessageAt}
                            </span>
                          </div>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>{t.subject}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                            {t.userName}{' '}
                            {t.userHandle && (
                              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                                (@{t.userHandle})
                              </span>
                            )}
                          </div>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
                            <span className="pill-badge" style={{ fontSize: 10.5 }}>
                              {categoryArMap[t.category]}
                            </span>
                            <span
                              className="pill-badge"
                              style={{
                                fontSize: 10.5,
                                color:
                                  t.priority === 'urgent'
                                    ? 'var(--accent-red)'
                                    : t.status === 'answered'
                                      ? 'var(--accent-green)'
                                      : undefined,
                              }}
                            >
                              {t.priority === 'urgent' ? 'عاجلة ● ' : ''}
                              {statusArMap[t.status]}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Right Active Ticket Conversation & Smart Context Panel */}
                  {activeTicket && (
                    <div
                      className="admin-panel"
                      style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: 10,
                          flexWrap: 'wrap',
                          borderBottom: '1px solid var(--border-hairline)',
                          paddingBottom: 12,
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <strong dir="ltr" style={{ color: 'var(--accent-blue)', fontSize: 13 }}>
                              {activeTicket.ticketCode}
                            </strong>
                            <span className="pill-badge">{categoryArMap[activeTicket.category]}</span>
                            <span className="pill-badge">{statusArMap[activeTicket.status]}</span>
                          </div>
                          <h3 style={{ fontSize: 16, fontWeight: 800, margin: '6px 0 4px' }}>
                            {activeTicket.subject}
                          </h3>
                          <div style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                            المُرسِل: <strong>{activeTicket.userName}</strong>{' '}
                            {activeTicket.userHandle && (
                              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                                @{activeTicket.userHandle}
                              </span>
                            )}{' '}
                            · أُنشئت {activeTicket.createdAt}
                          </div>
                        </div>

                        {/* Quick Status & Priority Controls */}
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <select
                            className="form-input"
                            style={{ width: 'auto', fontSize: 12 }}
                            value={activeTicket.priority}
                            onChange={async (e) => {
                              const nextPrio = e.target.value as 'normal' | 'high' | 'urgent';
                              const r = await replyAndManageSupportTicketAdmin({
                                ticketId: activeTicket.id,
                                newPriority: nextPrio,
                              });
                              if (r.error) onNotify(r.error);
                              else {
                                onNotify('تم تحديث أولوية التذكرة.');
                                await reloadSupportInbox();
                              }
                            }}
                          >
                            <option value="normal">أولوية عادية</option>
                            <option value="high">أولوية مرتفعة</option>
                            <option value="urgent">أولوية عاجلة</option>
                          </select>

                          <select
                            className="form-input"
                            style={{ width: 'auto', fontSize: 12 }}
                            value={activeTicket.status}
                            onChange={async (e) => {
                              const nextSt = e.target.value as AdminSupportTicketRow['status'];
                              const r = await replyAndManageSupportTicketAdmin({
                                ticketId: activeTicket.id,
                                newStatus: nextSt,
                              });
                              if (r.error) onNotify(r.error);
                              else {
                                onNotify('تم تحديث حالة التذكرة.');
                                await reloadSupportInbox();
                              }
                            }}
                          >
                            <option value="open">مفتوحة</option>
                            <option value="in_progress">قيد المعالجة</option>
                            <option value="answered">تم الرد</option>
                            <option value="resolved">تم الحل</option>
                            <option value="closed">مغلقة</option>
                          </select>
                        </div>
                      </div>

                      {/* Smart Advertiser, Campaign & Billing Context Strip */}
                      {(activeTicket.adAccountCode ||
                        activeTicket.relatedCampaignTitle ||
                        activeTicket.relatedPaymentAmountCents > 0) && (
                        <div
                          style={{
                            padding: '10px 12px',
                            borderRadius: 10,
                            background: 'var(--bg-elevated)',
                            border: '1px solid var(--border-hairline)',
                            fontSize: 12,
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 14,
                          }}
                        >
                          {activeTicket.adAccountCode && (
                            <div>
                              <span style={{ color: 'var(--text-secondary)' }}>الحساب الإعلاني: </span>
                              <strong>{activeTicket.adBusinessName}</strong>{' '}
                              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                                ({activeTicket.adAccountCode} · الرصيد:{' '}
                                {(activeTicket.adBalanceCents / 100).toFixed(2)}{' '}
                                {activeTicket.adCurrency})
                              </span>
                            </div>
                          )}
                          {activeTicket.relatedCampaignTitle && (
                            <div>
                              <span style={{ color: 'var(--text-secondary)' }}>الحملة المرتبطة: </span>
                              <strong>{activeTicket.relatedCampaignTitle}</strong>{' '}
                              <span>({activeTicket.relatedCampaignStatus})</span>
                            </div>
                          )}
                          {activeTicket.relatedPaymentAmountCents > 0 && (
                            <div>
                              <span style={{ color: 'var(--text-secondary)' }}>عملية الدفع المرتبطة: </span>
                              <strong dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                                {(activeTicket.relatedPaymentAmountCents / 100).toFixed(2)}{' '}
                                {activeTicket.relatedPaymentCurrency} ({activeTicket.relatedPaymentProvider} ·{' '}
                                {activeTicket.relatedPaymentStatus})
                              </strong>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Messages & Internal Notes Thread */}
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 10,
                          maxHeight: 360,
                          overflowY: 'auto',
                          padding: 12,
                          borderRadius: 12,
                          background: 'var(--bg-page)',
                          border: '1px solid var(--border-hairline)',
                        }}
                      >
                        {activeTicket.messages.map((m) => {
                          const isAdminMsg = m.senderRole === 'admin';
                          return (
                            <div
                              key={m.id}
                              style={{
                                padding: '10px 12px',
                                borderRadius: 10,
                                background: m.isInternalNote
                                  ? 'rgba(245, 158, 11, 0.12)'
                                  : isAdminMsg
                                    ? 'rgba(37, 99, 235, 0.1)'
                                    : 'var(--bg-surface)',
                                border: m.isInternalNote
                                  ? '1px dashed #F59E0B'
                                  : isAdminMsg
                                    ? '1px solid rgba(37, 99, 235, 0.35)'
                                    : '1px solid var(--border-hairline)',
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  gap: 8,
                                  marginBottom: 4,
                                }}
                              >
                                <div style={{ fontSize: 12.5, fontWeight: 700 }}>
                                  {m.isInternalNote
                                    ? `🔒 ملاحظة داخلية للإدارة (${m.senderName})`
                                    : isAdminMsg
                                      ? `دعم إيجي غرام (${m.senderName})`
                                      : m.senderName}{' '}
                                  {m.senderHandle && (
                                    <span
                                      dir="ltr"
                                      style={{
                                        unicodeBidi: 'isolate',
                                        fontWeight: 500,
                                        color: 'var(--text-secondary)',
                                      }}
                                    >
                                      @{m.senderHandle}
                                    </span>
                                  )}
                                </div>
                                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                  {m.createdAt}
                                </span>
                              </div>
                              <div
                                style={{
                                  fontSize: 13.5,
                                  lineHeight: 1.6,
                                  whiteSpace: 'pre-wrap',
                                }}
                              >
                                {m.body}
                              </div>
                              {m.attachmentUrl && (
                                <a
                                  href={m.attachmentUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    display: 'inline-block',
                                    marginTop: 6,
                                    fontSize: 12,
                                    color: 'var(--accent-blue)',
                                  }}
                                >
                                  فتح الصورة / الإيصال المرفق ↗
                                </a>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Quick Canned Macros */}
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {quickMacros.map((mc) => (
                          <button
                            key={mc.label}
                            type="button"
                            className="btn-secondary"
                            style={{ fontSize: 11.5, padding: '4px 10px' }}
                            onClick={() => setAdminReplyBody(mc.text)}
                          >
                            + {mc.label}
                          </button>
                        ))}
                      </div>

                      {/* Admin Official Reply / Private Note Composer */}
                      <form
                        style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!adminReplyBody.trim()) return;
                          setBusyActionId(activeTicket.id);
                          const res = await replyAndManageSupportTicketAdmin({
                            ticketId: activeTicket.id,
                            body: adminReplyBody,
                            isInternalNote: adminReplyInternal,
                            newStatus: adminReplyInternal ? undefined : 'answered',
                          });
                          setBusyActionId('');
                          if (res.error) {
                            onNotify(res.error);
                            return;
                          }
                          setAdminReplyBody('');
                          onNotify(
                            adminReplyInternal
                              ? 'تم حفظ الملاحظة الإدارية الداخلية (مخفية عن المعلن).'
                              : 'تم إرسال الرد الرسمي وإشعار المعلن فوراً.'
                          );
                          await reloadSupportInbox();
                        }}
                      >
                        <textarea
                          className="form-input"
                          rows={3}
                          value={adminReplyBody}
                          onChange={(e) => setAdminReplyBody(e.target.value)}
                          placeholder={
                            adminReplyInternal
                              ? 'اكتب ملاحظة داخلية لفريق الإدارة فقط (لن يراها المعلن ولن يُرسل له إشعار)...'
                              : 'اكتب رد الإدارة الرسمي على استفسار المعلن (سيصله الرد داخل التذكرة مع إشعار فوري)...'
                          }
                        />
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 10,
                            flexWrap: 'wrap',
                          }}
                        >
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
                            <input
                              type="checkbox"
                              checked={adminReplyInternal}
                              onChange={(e) => setAdminReplyInternal(e.target.checked)}
                            />
                            <span>حفظ كملاحظة داخلية للإدارة فقط (لا تظهر للمعلن)</span>
                          </label>

                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            {!adminReplyInternal && (
                              <button
                                type="button"
                                className="btn-secondary"
                                disabled={
                                  busyActionId === activeTicket.id || !adminReplyBody.trim()
                                }
                                onClick={async () => {
                                  if (!adminReplyBody.trim()) return;
                                  setBusyActionId(activeTicket.id);
                                  const res = await replyAndManageSupportTicketAdmin({
                                    ticketId: activeTicket.id,
                                    body: adminReplyBody,
                                    isInternalNote: false,
                                    newStatus: 'resolved',
                                  });
                                  setBusyActionId('');
                                  if (res.error) {
                                    onNotify(res.error);
                                    return;
                                  }
                                  setAdminReplyBody('');
                                  onNotify('تم إرسال الرد وإغلاق التذكرة كمحلولة.');
                                  await reloadSupportInbox();
                                }}
                              >
                                إرسال الرد وإغلاقها كمحلولة
                              </button>
                            )}
                            <button
                              type="submit"
                              className="btn-primary"
                              disabled={
                                busyActionId === activeTicket.id || !adminReplyBody.trim()
                              }
                            >
                              {adminReplyInternal
                                ? 'حفظ الملاحظة الداخلية'
                                : 'إرسال الرد الرسمي للمعلن'}
                            </button>
                          </div>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </section>

      {/* Manual Wallet Adjustment Modal */}
      {walletTargetUser && (
        <div
          className="modal-backdrop"
          onClick={() => setWalletTargetUser(null)}
          role="dialog"
          aria-modal="true"
          aria-label="تعديل رصيد محفظة العضو"
        >
          <div className="modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <strong style={{ fontSize: 16 }}>تعديل محفظة {walletTargetUser.fullName}</strong>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }} dir="ltr">
                  @{walletTargetUser.handle}
                </div>
              </div>
              <button type="button" className="icon-btn" onClick={() => setWalletTargetUser(null)}>
                <CloseIcon size={18} />
              </button>
            </div>
            <form className="modal-body" onSubmit={(e) => { void handleWalletAdjustSubmit(e); }}>
              <div className="form-field">
                <label>المحفظة المراد تعديلها</label>
                <select
                  className="form-input"
                  value={walletBucket}
                  onChange={(e) =>
                    setWalletBucket(e.target.value as 'stars' | 'viewer_micro_usd' | 'creator_micro_usd')
                  }
                >
                  <option value="stars">النجوم ★ (Stars Balance)</option>
                  <option value="viewer_micro_usd">مكافآت التصفح ($ USD)</option>
                  <option value="creator_micro_usd">عوائد المبدع والصفحات ($ USD)</option>
                </select>
              </div>
              <div className="form-field">
                <label>
                  القيمة المضافة أو المخصومة ({walletBucket === 'stars' ? 'عدد النجوم مثال: 500 أو -100' : 'دولار مثال: 5 أو -2.5'})
                </label>
                <input
                  type="number"
                  step={walletBucket === 'stars' ? '1' : '0.01'}
                  dir="ltr"
                  className="form-input tabular-nums"
                  value={walletDeltaInput}
                  onChange={(e) => setWalletDeltaInput(e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label>سبب التعديل الإداري (يُسجّل في سجل التدقيق)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="مثال: تعويض حملة / منحة شريك / تسوية مالية"
                  value={walletReason}
                  onChange={(e) => setWalletReason(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn-secondary" onClick={() => setWalletTargetUser(null)}>
                  إلغاء
                </button>
                <button type="submit" className="btn-primary" disabled={adjustingWallet}>
                  {adjustingWallet ? 'جارٍ التنفيذ...' : 'اعتماد التعديل المالي'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report-Gated Full Conversation Evidence Viewer Modal (Trust & Safety + Audit Logged) */}
      {evidenceModal && (
        <div
          className="modal-backdrop"
          onClick={() => setEvidenceModal(null)}
          role="dialog"
          aria-modal="true"
          aria-label="معاينة المحادثة المُبلَّغ عنها"
        >
          <div className="modal-card" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <strong style={{ fontSize: 15, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <ShieldCheckIcon size={16} />
                  <span>سجل المحادثة المُبلَّغ عنها: {evidenceModal.thread.title}</span>
                </strong>
                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                  سبب البلاغ: <strong>{REASON_LABELS[evidenceModal.reason] || evidenceModal.reason}</strong> · تم توثيق فتح هذه المحادثة تلقائياً في سجل التدقيق (Audit Log)
                </div>
              </div>
              <button type="button" className="icon-btn" onClick={() => setEvidenceModal(null)} aria-label="إغلاق">
                <CloseIcon size={19} />
              </button>
            </div>

            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {evidenceModal.details ? (
                <div style={{ fontSize: 12.5, padding: '8px 12px', borderRadius: 10, background: 'var(--bg-elevated)' }}>
                  <strong>ملاحظة المُبلِّغ:</strong> {evidenceModal.details}
                </div>
              ) : null}

              {/* Participants with instant Suspend control */}
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>
                  أطراف المحادثة ({evidenceModal.participants.length})
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {evidenceModal.participants.map((p) => (
                    <div
                      key={p.id}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '6px 10px',
                        borderRadius: 10,
                        border: '1px solid var(--border-hairline)',
                        background: 'var(--bg-surface)',
                        fontSize: 12,
                      }}
                    >
                      <strong>{p.fullName}</strong>
                      <span dir="ltr" style={{ unicodeBidi: 'isolate', color: 'var(--text-secondary)' }}>
                        @{p.handle}
                      </span>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{
                          padding: '3px 8px',
                          fontSize: 11,
                          color: p.isSuspended ? 'var(--accent-green)' : 'var(--accent-red)',
                        }}
                        disabled={busyActionId === p.id}
                        onClick={async () => {
                          await handleUserAction(p.id, 'toggle_suspend');
                          setEvidenceModal((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  participants: prev.participants.map((u) =>
                                    u.id === p.id ? { ...u, isSuspended: !u.isSuspended } : u
                                  ),
                                }
                              : null
                          );
                        }}
                      >
                        {p.isSuspended ? 'فك الإيقاف' : 'إيقاف الحساب'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Chronological Full Transcript */}
              <div
                style={{
                  maxHeight: 360,
                  overflowY: 'auto',
                  border: '1px solid var(--border-hairline)',
                  borderRadius: 12,
                  padding: 12,
                  background: 'var(--bg-page)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                {evidenceModal.messages.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-secondary)', fontSize: 13 }}>
                    لا توجد رسائل مسجّلة داخل هذه المحادثة.
                  </div>
                ) : (
                  evidenceModal.messages.map((m) => (
                    <div
                      key={m.id}
                      style={{
                        padding: '9px 12px',
                        borderRadius: 10,
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <div style={{ fontSize: 12.5, fontWeight: 700 }}>
                          {m.senderName}{' '}
                          <span dir="ltr" style={{ unicodeBidi: 'isolate', fontWeight: 500, color: 'var(--text-secondary)' }}>
                            @{m.senderHandle}
                          </span>
                        </div>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{m.createdAt}</span>
                      </div>
                      <div style={{ fontSize: 13.5, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{m.body}</div>
                      {m.mediaUrl ? (
                        <a
                          href={m.mediaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ display: 'inline-block', marginTop: 6, fontSize: 12, color: 'var(--accent-blue)' }}
                        >
                          فتح الوسائط المرفقة ↗
                        </a>
                      ) : null}
                    </div>
                  ))
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn-secondary" onClick={() => setEvidenceModal(null)}>
                  إغلاق المعاينة
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={async () => {
                    const repId = evidenceModal.reportId;
                    await handleReportDecision(repId, 'resolve', false);
                    setEvidenceModal(null);
                  }}
                >
                  تمت المراجعة وإغلاق البلاغ
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
