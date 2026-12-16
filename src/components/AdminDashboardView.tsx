import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  bootstrapSuperAdmin,
  fetchAdminSnapshot,
  manageUserAdmin,
  moderatePostAdmin,
  reviewCampaignAdmin,
  reviewPayoutAdmin,
  reviewReportAdmin,
  reviewVerificationAdmin,
  toggleVerifiedAdmin,
  updatePlatformSettingsAdmin,
  upsertGiftAdmin,
} from '../services/adminService';
import type {
  AdCampaign,
  AdminSnapshot,
  ContentReportItem,
  GiftItem,
  Identity,
  PaymentOrderItem,
  PayoutRequestItem,
  PlatformSettingsConfig,
  VerificationRequestItem,
} from '../types/social';
import {
  BellIcon,
  ChartBarIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  DownloadIcon,
  EyeIcon,
  FlagIcon,
  GiftIcon,
  HomeIcon,
  LockIcon,
  PageFlagIcon,
  SearchIcon,
  SettingsIcon,
  ShieldCheckIcon,
  StarIcon,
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
  | 'users_pages'
  | 'moderation'
  | 'campaigns'
  | 'payments'
  | 'economy'
  | 'verifications';

type ChartMetricKey = 'viewsCount' | 'postsCount' | 'usersCount' | 'rewardCents';

const REASON_LABELS: Record<string, string> = {
  spam: 'رسائل مزعجة (Spam)',
  scam: 'احتيال مالي أو تصيّد',
  harassment: 'إساءة أو مضايقة',
  bot_fraud: 'تلاعب بوتات / إعلانات وهمية',
  copyright: 'انتهاك حقوق ملكية',
  other: 'مخالفة أخرى',
};

function sanitizeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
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

  // Users CRM state
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'verified' | 'suspended' | 'admins'>('all');
  const [inspectedUserId, setInspectedUserId] = useState<string | null>(null);

  // Platform settings editor draft
  const [settingsDraft, setSettingsDraft] = useState<PlatformSettingsConfig>(platformSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  // Gift editor draft
  const [giftIdDraft, setGiftIdDraft] = useState('');
  const [giftNameDraft, setGiftNameDraft] = useState('');
  const [giftStarsDraft, setGiftStarsDraft] = useState('150');
  const [giftTierDraft, setGiftTierDraft] = useState<'classic' | 'limited' | 'premium'>('limited');
  const [giftEditionDraft, setGiftEditionDraft] = useState('250');

  const isAdmin = personalRole === 'super_admin' || personalRole === 'moderator';

  const loadSnapshot = useCallback(async () => {
    if (!isCloudSession || !isAdmin) return;
    setLoadingCloud(true);
    setCloudError('');
    const res = await fetchAdminSnapshot();
    setLoadingCloud(false);
    if (res.error) {
      setCloudError(res.error);
      return;
    }
    if (res.snapshot) {
      setCloudSnapshot(res.snapshot);
      setSettingsDraft(res.snapshot.platformSettings);
      onUpdatePlatformSettingsLocal(res.snapshot.platformSettings);
    }
  }, [isCloudSession, isAdmin, onUpdatePlatformSettingsLocal]);

  useEffect(() => {
    if (!isCloudSession || !isAdmin) return;
    let active = true;
    void fetchAdminSnapshot().then((res) => {
      if (!active) return;
      if (res.snapshot) {
        setCloudSnapshot(res.snapshot);
        setSettingsDraft(res.snapshot.platformSettings);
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
        platformRevenueUsd: Number((demoSpent * 0.35).toFixed(2)),
        totalVerifiedViews: demoHumanViews,
        totalBlockedBots: demoBlockedBots,
      },
      counts: {
        users: 1,
        pages: 1,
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
        budgetUsd: c.budgetUsd,
        spentUsd: c.spentUsd,
        humanViews: c.humanViews,
        blockedBots: c.blockedBots,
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
        accentColor: '#E5A00D',
      })),
      recentPosts: [],
      platformSettings,
      dailyMetrics: [
        { dayLabel: 'اليوم-6', usersCount: 12, postsCount: 34, viewsCount: 410, rewardCents: 2050 },
        { dayLabel: 'اليوم-5', usersCount: 19, postsCount: 42, viewsCount: 530, rewardCents: 2650 },
        { dayLabel: 'اليوم-4', usersCount: 16, postsCount: 38, viewsCount: 480, rewardCents: 2400 },
        { dayLabel: 'اليوم-3', usersCount: 25, postsCount: 51, viewsCount: 690, rewardCents: 3450 },
        { dayLabel: 'اليوم-2', usersCount: 31, postsCount: 64, viewsCount: 820, rewardCents: 4100 },
        { dayLabel: 'أمس', usersCount: 28, postsCount: 59, viewsCount: 780, rewardCents: 3900 },
        { dayLabel: 'اليوم', usersCount: 36, postsCount: 72, viewsCount: 940, rewardCents: 4700 },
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

  const handleSavePlatformSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized: PlatformSettingsConfig = {
      ...settingsDraft,
      viewerSharePct: 15,
      platformSharePct: 100 - 15 - settingsDraft.creatorSharePct,
    };
    if (!isCloudSession) {
      onUpdatePlatformSettingsLocal(normalized);
      onNotify('تم حفظ إعدادات المنصة محلياً في وضع المعاينة.');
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
    onNotify('تم حفظ إعدادات الاقتصاد والبث العام على الخادم السحابي بنجاح.');
    await loadSnapshot();
  };

  const handleUpsertGift = async (e: React.FormEvent) => {
    e.preventDefault();
    const stars = Math.max(5, Math.round(Number(giftStarsDraft) || 50));
    const editionNum =
      giftTierDraft === 'classic' ? null : Math.max(10, Math.round(Number(giftEditionDraft) || 100));
    if (!isCloudSession) {
      onNotify('تتوفر إضافة وتعديل الهدايا السحابية عند الاتصال بقاعدة البيانات.');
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
    onNotify('تم حفظ الهدية الرقمية في الكتالوج السحابي.');
    await loadSnapshot();
  };

  const handleExportPaymentsCsv = () => {
    const header = ['Order ID', 'User', 'Provider', 'Purpose', 'Amount', 'Currency', 'Stars', 'Status', 'Created'];
    const rows = snapshot.paymentOrders.map((o) => [
      o.id,
      `@${o.userHandle}`,
      o.provider,
      o.purpose,
      (o.amountCents / 100).toFixed(2),
      o.currency,
      o.starsAmount,
      o.status,
      o.createdAt,
    ]);
    const csvContent =
      '\uFEFF' +
      [header, ...rows].map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `egygram-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('تم تصدير تقرير المدفوعات CSV بنجاح.');
  };

  // Restricted cloud screen for regular users
  if (isCloudSession && !isAdmin) {
    return (
      <section className="admin-workspace-shell">
        <div className="admin-gate-card" style={{ maxWidth: 560, margin: '40px auto' }}>
          <div className="admin-gate-icon">
            <LockIcon size={28} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <h2 style={{ fontSize: 19, fontWeight: 700 }}>مركز العمليات والإدارة</h2>
            <span className="pill-badge" dir="ltr" style={{ unicodeBidi: 'isolate' }}>ADMIN</span>
          </div>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.65 }}>
            الوصول إلى لوحة العمليات مقيد بصلاحية{' '}
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>super_admin</span> أو{' '}
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>moderator</span>. إذا كنت مؤسس المنصة ولم يتم تعيين المدير الأول بعد، فعّل صلاحيتك الآن:
          </p>
          <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              className="btn-primary"
              disabled={bootstrapping}
              onClick={() => void handleBootstrapAdmin()}
            >
              {bootstrapping ? 'جارٍ التفعيل...' : 'تفعيل صلاحية المؤسس (Super Admin)'}
            </button>
            <button className="btn-secondary" onClick={onBackToApp}>
              <ChevronRightIcon size={16} />
              <span>العودة للتطبيق</span>
            </button>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 12 }}>
            الحساب الحالي:{' '}
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@{activeIdentity.handle}</span>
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
    {
      id: 'users_pages',
      label: 'المستخدمون والصفحات',
      badge: snapshot.counts.users,
      icon: <UsersIcon size={18} />,
    },
    {
      id: 'moderation',
      label: 'المحتوى والبلاغات',
      badge: snapshot.counts.openReports,
      icon: <FlagIcon size={18} />,
    },
    {
      id: 'campaigns',
      label: 'الحملات والخزانة',
      badge: snapshot.campaigns.length,
      icon: <ChartBarIcon size={18} active={section === 'campaigns'} />,
    },
    {
      id: 'payments',
      label: 'المدفوعات والسحوبات KYC',
      badge: snapshot.counts.pendingPayouts,
      icon: <WalletIcon size={18} active={section === 'payments'} />,
    },
    {
      id: 'economy',
      label: 'الاقتصاد والهدايا والبث',
      icon: <SettingsIcon size={18} active={section === 'economy'} />,
    },
    {
      id: 'verifications',
      label: 'التوثيق وسجل التدقيق',
      badge: snapshot.counts.pendingVerifications,
      icon: <ShieldCheckIcon size={18} />,
    },
  ];

  // Chart scaling
  const chartMax = Math.max(
    1,
    ...snapshot.dailyMetrics.map((m) => m[chartMetric])
  );
  const totalInteractions = snapshot.treasury.totalVerifiedViews + snapshot.treasury.totalBlockedBots;
  const humanAccuracyPct =
    totalInteractions > 0
      ? Math.round((snapshot.treasury.totalVerifiedViews / totalInteractions) * 100)
      : 100;

  return (
    <div className="admin-console-layout">
      {/* Dedicated Operations Sidebar */}
      <aside className="admin-ops-sidebar" aria-label="أقسام الإدارة">
        <div className="admin-ops-brand">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheckIcon size={20} />
            <strong style={{ fontSize: 15 }}>مركز إدارة إيجي غرام</strong>
          </div>
          <span className="pill-badge" dir="ltr" style={{ unicodeBidi: 'isolate', fontSize: 10 }}>
            OPS v2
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

      {/* Main Operations Content Area */}
      <section className="admin-ops-main">
        {/* Top Command Header */}
        <div className="admin-header-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h1 style={{ fontSize: 19, fontWeight: 700, margin: 0 }}>
                  لوحة القيادة والإشراف المتكاملة
                </h1>
                <span className="pill-badge" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                  ADMIN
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
                    Firebase Auth + Firestore
                  </span>
                )}
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                تحكم كامل بالمستخدمين والصفحات، مراجعة مرئية للمحتوى، إدارة الاقتصاد والهدايا، ومراقبة الدفع والأمان.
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

          {!isCloudSession && (
            <div className="admin-notice-banner">
              <div>
                <strong>أنت تتصفح اللوحة الآن بوضع المعاينة المحلية.</strong>{' '}
                سجّل الدخول بحسابك عبر البريد الإلكتروني أو Google أو الهاتف من بوابة الحسابات لتظهر الأعضاء الحقيقيون والخزانة السحابية فوراً.
              </div>
              <button type="button" className="btn-primary" style={{ padding: '6px 14px', fontSize: 12 }} onClick={onOpenAuth}>
                فتح بوابة تسجيل الدخول
              </button>
            </div>
          )}

          {cloudError && <div className="admin-alert-box">{cloudError}</div>}

          {/* Mobile quick module switcher */}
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

        {/* SECTION 1: OVERVIEW & ANALYTICS */}
        {section === 'overview' && (
          <>
            <div className="admin-kpi-grid-v2">
              <div className="admin-kpi-card">
                <span className="admin-kpi-label">إجمالي الحسابات / الصفحات</span>
                <strong className="admin-kpi-value tabular-nums">
                  {snapshot.counts.users.toLocaleString('en-US')} / {snapshot.counts.pages.toLocaleString('en-US')}
                </strong>
                <span className="admin-kpi-sub">{snapshot.counts.posts} منشور نشط</span>
              </div>
              <div className="admin-kpi-card">
                <span className="admin-kpi-label">إيراد خزانة المنصة ({snapshot.platformSettings.platformSharePct}%)</span>
                <strong className="admin-kpi-value tabular-nums">
                  <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    ${snapshot.treasury.platformRevenueUsd.toFixed(2)}
                  </span>
                </strong>
                <span className="admin-kpi-sub">مدفوعات مؤكدة: ${snapshot.counts.paidOrdersUsd.toFixed(2)}</span>
              </div>
              <div className="admin-kpi-card">
                <span className="admin-kpi-label">مشاهدات بشرية موثقة</span>
                <strong className="admin-kpi-value tabular-nums">
                  {snapshot.treasury.totalVerifiedViews.toLocaleString('en-US')}
                </strong>
                <span className="admin-kpi-sub">دقة فلتر البشر: {humanAccuracyPct}%</span>
              </div>
              <div className="admin-kpi-card">
                <span className="admin-kpi-label">بوتات محظورة (Anti-Bot)</span>
                <strong className="admin-kpi-value tabular-nums">
                  {snapshot.treasury.totalBlockedBots.toLocaleString('en-US')}
                </strong>
                <span className="admin-kpi-sub">حماية 5 ثوانٍ + WebDriver</span>
              </div>
              <div className="admin-kpi-card">
                <span className="admin-kpi-label">بلاغات مفتوحة / توثيق</span>
                <strong className="admin-kpi-value tabular-nums">
                  {snapshot.counts.openReports} / {snapshot.counts.pendingVerifications}
                </strong>
                <span className="admin-kpi-sub">طابور المراجعة الفورية</span>
              </div>
              <div className="admin-kpi-card">
                <span className="admin-kpi-label">سحوبات KYC معلقة</span>
                <strong className="admin-kpi-value tabular-nums">
                  {snapshot.counts.pendingPayouts}
                </strong>
                <span className="admin-kpi-sub">{snapshot.counts.activeCampaigns} حملات نشطة</span>
              </div>
            </div>

            <div className="admin-two-col-grid">
              {/* 7-Day SVG Bar Chart */}
              <div className="admin-panel-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                  <div className="admin-section-title" style={{ marginBottom: 0 }}>
                    <ChartBarIcon size={18} />
                    <span>النشاط اليومي (آخر 7 أيام)</span>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {(
                      [
                        { key: 'viewsCount', label: 'مشاهدات' },
                        { key: 'postsCount', label: 'منشورات' },
                        { key: 'usersCount', label: 'مستخدمون' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        className={`mood-chip ${chartMetric === m.key ? 'is-active' : ''}`}
                        style={{ padding: '4px 10px', fontSize: 11 }}
                        onClick={() => setChartMetric(m.key)}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="admin-svg-chart-wrap">
                  <svg viewBox="0 0 420 150" className="admin-svg-chart" role="img" aria-label="مخطط النشاط خلال 7 أيام">
                    {snapshot.dailyMetrics.map((dm, idx) => {
                      const val = dm[chartMetric];
                      const barH = Math.max(8, Math.round((val / chartMax) * 96));
                      const x = 18 + idx * 56;
                      const y = 116 - barH;
                      return (
                        <g key={dm.dayLabel}>
                          <rect
                            x={x}
                            y={y}
                            width={32}
                            height={barH}
                            rx={6}
                            fill="var(--text-primary)"
                            opacity={0.85}
                          />
                          <text
                            x={x + 16}
                            y={y - 6}
                            textAnchor="middle"
                            fontSize="10"
                            fill="var(--text-secondary)"
                          >
                            {val}
                          </text>
                          <text
                            x={x + 16}
                            y={136}
                            textAnchor="middle"
                            fontSize="10"
                            fill="var(--text-secondary)"
                          >
                            {dm.dayLabel}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>

              {/* Tri-Party Split & Anti-Bot Distribution */}
              <div className="admin-panel-card">
                <div className="admin-section-title">
                  <ShieldCheckIcon size={18} />
                  <span>توزيع اقتصاد الإعلانات ومكافحة البوتات</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                      تقسيم العائد الثلاثي المعتمد
                    </div>
                    <div className="admin-split-bar">
                      <div
                        className="admin-split-seg is-creator"
                        style={{ width: `${snapshot.platformSettings.creatorSharePct}%` }}
                        title="صانع المحتوى"
                      >
                        {snapshot.platformSettings.creatorSharePct}%
                      </div>
                      <div
                        className="admin-split-seg is-viewer"
                        style={{ width: `${snapshot.platformSettings.viewerSharePct}%` }}
                        title="المتصفح البشري"
                      >
                        {snapshot.platformSettings.viewerSharePct}%
                      </div>
                      <div
                        className="admin-split-seg is-platform"
                        style={{ width: `${snapshot.platformSettings.platformSharePct}%` }}
                        title="خزانة المنصة"
                      >
                        {snapshot.platformSettings.platformSharePct}%
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-secondary)', marginTop: 6 }}>
                      <span>المبدع / الصفحة ({snapshot.platformSettings.creatorSharePct}%)</span>
                      <span>المتصفح ({snapshot.platformSettings.viewerSharePct}%)</span>
                      <span>المنصة ({snapshot.platformSettings.platformSharePct}%)</span>
                    </div>
                  </div>

                  <div className="admin-stats-strip" style={{ flexDirection: 'column', gap: 6 }}>
                    <div>• بونص تحويل أرباح المتصفح للنجوم: <strong>+{snapshot.platformSettings.starsConversionBonusPct}%</strong></div>
                    <div>• الحد الأدنى لسحب الأرباح (KYC): <strong dir="ltr" style={{ unicodeBidi: 'isolate' }}>${(snapshot.platformSettings.minPayoutCents / 100).toFixed(2)}</strong></div>
                    <div>• وضع الصيانة العام: <strong>{snapshot.platformSettings.maintenanceMode ? 'مفعّل' : 'يعمل طبيعياً'}</strong></div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* SECTION 2: USERS & PAGES CRM */}
        {section === 'users_pages' && (
          <>
            <div className="admin-panel-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                <div className="admin-section-title" style={{ marginBottom: 0 }}>
                  <UsersIcon size={18} />
                  <span>إدارة الحسابات والصلاحيات ({filteredUsers.length})</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <SearchIcon size={15} />
                    <input
                      type="text"
                      className="form-input"
                      style={{ padding: '6px 10px', fontSize: 12, width: 220 }}
                      placeholder="ابحث بالاسم أو @username..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
                {(
                  [
                    { id: 'all', label: 'الكل' },
                    { id: 'verified', label: 'الموثّقون' },
                    { id: 'admins', label: 'المشرفون' },
                    { id: 'suspended', label: 'الموقوفون' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`mood-chip ${userFilter === f.id ? 'is-active' : ''}`}
                    style={{ fontSize: 12, padding: '5px 12px' }}
                    onClick={() => setUserFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {filteredUsers.length === 0 ? (
                <p className="admin-empty">لا توجد حسابات مطابقة للبحث الحالي.</p>
              ) : (
                <div className="admin-list">
                  {filteredUsers.map((u) => (
                    <div key={u.id} className="admin-row" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <img src={u.avatar} alt={u.fullName} className="avatar-sm" />
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 14 }}>
                              <span>{u.fullName}</span>
                              {u.verified && <VerifiedBadge size={14} />}
                              {u.platformRole !== 'user' && (
                                <span className="pill-badge" dir="ltr" style={{ unicodeBidi: 'isolate', fontSize: 10 }}>
                                  {u.platformRole}
                                </span>
                              )}
                              {u.isSuspended && (
                                <span className="pill-badge" style={{ color: 'var(--accent-red)', fontSize: 10 }}>
                                  موقوف
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@{u.handle}</span> · {u.followersCount} متابع · {u.postsCount} منشور
                            </div>
                          </div>
                        </div>

                        <div className="admin-actions">
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: '5px 10px', fontSize: 12 }}
                            onClick={() =>
                              setInspectedUserId((prev) => (prev === u.id ? null : u.id))
                            }
                          >
                            <EyeIcon size={13} />
                            <span>التفاصيل</span>
                          </button>
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: '5px 10px', fontSize: 12 }}
                            disabled={busyActionId === u.id}
                            onClick={() => void handleUserAction(u.id, 'toggle_verified')}
                          >
                            {u.verified ? 'سحب الشارة' : 'توثيق أزرق'}
                          </button>
                          {personalRole === 'super_admin' && u.platformRole !== 'super_admin' && (
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: '5px 10px', fontSize: 12 }}
                              disabled={busyActionId === u.id}
                              onClick={() =>
                                void handleUserAction(
                                  u.id,
                                  'set_role',
                                  u.platformRole === 'moderator' ? 'user' : 'moderator'
                                )
                              }
                            >
                              {u.platformRole === 'moderator' ? 'سحب الإشراف' : 'ترقية لمشرف'}
                            </button>
                          )}
                          {u.platformRole !== 'super_admin' && (
                            <button
                              type="button"
                              className={u.isSuspended ? 'btn-primary' : 'btn-secondary'}
                              style={{ padding: '5px 10px', fontSize: 12 }}
                              disabled={busyActionId === u.id}
                              onClick={() => void handleUserAction(u.id, 'toggle_suspend')}
                            >
                              {u.isSuspended ? 'فك الحظر' : 'تعليق الحساب'}
                            </button>
                          )}
                        </div>
                      </div>

                      {inspectedUserId === u.id && (
                        <div className="admin-inspector-box">
                          <span>المعرّف: <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{u.id}</span></span>
                          <span>الدور: <strong>{u.platformRole}</strong></span>
                          <span>تاريخ الانضمام: <strong>{u.createdAt || 'غير محدد'}</strong></span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="admin-panel-card">
              <div className="admin-section-title">
                <PageFlagIcon size={18} />
                <span>الصفحات الرسمية والعلامات التجارية ({snapshot.pages.length})</span>
              </div>
              {snapshot.pages.length === 0 ? (
                <p className="admin-empty">لا توجد صفحات رسمية سحابية مسجلة حالياً.</p>
              ) : (
                <div className="admin-list">
                  {snapshot.pages.map((pg) => (
                    <div key={pg.id} className="admin-row">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <img src={pg.avatar} alt={pg.name} className="avatar-sm" />
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 700, fontSize: 14 }}>
                            <span>{pg.name}</span>
                            {pg.verified && <VerifiedBadge size={14} />}
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@{pg.handle}</span> · {pg.category} · المالك:{' '}
                            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@{pg.ownerHandle}</span> · {pg.followersCount} متابع
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: '6px 12px', fontSize: 12 }}
                        disabled={busyActionId === pg.id}
                        onClick={() => void handleTogglePageBadge(pg.id, !pg.verified)}
                      >
                        {pg.verified ? 'إزالة التوثيق' : 'توثيق الصفحة'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* SECTION 3: CONTENT MODERATION & REPORTS */}
        {section === 'moderation' && (
          <>
            <div className="admin-panel-card">
              <div className="admin-section-title">
                <FlagIcon size={18} />
                <span>طابور البلاغات المفتوحة والمغلقة ({snapshot.reports.length})</span>
              </div>
              {snapshot.reports.length === 0 ? (
                <p className="admin-empty">لا توجد بلاغات مسجلة حالياً — المجتمع نظيف وآمن.</p>
              ) : (
                <div className="admin-list">
                  {snapshot.reports.map((rep) => (
                    <div key={rep.id} className="admin-row">
                      <div style={{ flex: 1, minWidth: 220 }}>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>
                          {REASON_LABELS[rep.reason] || rep.reason} — <span className="pill-badge">{rep.targetType}</span>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                          المُبلِّغ: <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@{rep.reporterHandle}</span> · الهدف: {rep.targetLabel} · الحالة: <strong>{rep.status}</strong> ({rep.createdAt})
                        </div>
                        {rep.details && <div style={{ fontSize: 13, marginTop: 4 }}>{rep.details}</div>}
                      </div>
                      <div className="admin-actions">
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ padding: '6px 12px', fontSize: 12 }}
                          disabled={busyActionId === rep.id || rep.status !== 'open'}
                          onClick={() => void handleReportDecision(rep.id, 'resolve', true)}
                        >
                          إخفاء المحتوى وإغلاق
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '6px 12px', fontSize: 12 }}
                          disabled={busyActionId === rep.id || rep.status !== 'open'}
                          onClick={() => void handleReportDecision(rep.id, 'dismiss', false)}
                        >
                          تجاهل
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="admin-panel-card">
              <div className="admin-section-title">
                <EyeIcon size={18} />
                <span>المراجعة المرئية للمنشورات ({snapshot.recentPosts.length})</span>
              </div>
              {snapshot.recentPosts.length === 0 ? (
                <p className="admin-empty">تظهر هنا معاينة أحدث المنشورات السحابية للمراجعة المباشرة.</p>
              ) : (
                <div className="admin-posts-mod-grid">
                  {snapshot.recentPosts.map((rp) => (
                    <div key={rp.id} className={`admin-mod-post-card ${rp.isRemoved ? 'is-removed' : ''}`}>
                      {rp.mediaPreview && (
                        <img
                          src={rp.mediaPreview}
                          alt={rp.authorName}
                          className="admin-mod-post-img"
                        />
                      )}
                      <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                          <strong>{rp.authorName}</strong>
                          <span dir="ltr" style={{ unicodeBidi: 'isolate', color: 'var(--text-secondary)' }}>
                            @{rp.authorHandle}
                          </span>
                        </div>
                        <p style={{ fontSize: 13, lineHeight: 1.45, margin: 0, color: 'var(--text-primary)' }}>
                          {rp.bodyPreview || '(منشور صور بدون نص)'}
                        </p>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 'auto' }}>
                          {rp.likesCount} إعجاب · {rp.commentsCount} تعليق · {rp.createdAt}
                        </div>
                        <button
                          type="button"
                          className={rp.isRemoved ? 'btn-primary' : 'btn-secondary'}
                          style={{ width: '100%', padding: '6px 10px', fontSize: 12 }}
                          disabled={busyActionId === rp.id}
                          onClick={() => void handleModeratePost(rp.id, !rp.isRemoved)}
                        >
                          {rp.isRemoved ? 'استعادة المنشور للخلاصة' : 'إخفاء المنشور إدارياً'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* SECTION 4: AD CAMPAIGNS & TREASURY */}
        {section === 'campaigns' && (
          <div className="admin-panel-card">
            <div className="admin-section-title">
              <ChartBarIcon size={18} />
              <span>مراجعة واعتماد الحملات الإعلانية ({snapshot.campaigns.length})</span>
            </div>
            {snapshot.campaigns.length === 0 ? (
              <p className="admin-empty">لا توجد حملات إعلانية مسجلة حالياً.</p>
            ) : (
              <div className="admin-list">
                {snapshot.campaigns.map((camp) => {
                  const pctSpent = Math.min(100, Math.round((camp.spentUsd / Math.max(1, camp.budgetUsd)) * 100));
                  return (
                    <div key={camp.id} className="admin-row">
                      <div style={{ flex: 1, minWidth: 240 }}>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>{camp.title}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                          {camp.advertiserName} (<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@{camp.advertiserHandle}</span>) ·{' '}
                          <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{camp.brandDomain}</span>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }} className="tabular-nums">
                          الميزانية: <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>${camp.budgetUsd.toFixed(2)}</span> ·
                          المُنفق: <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>${camp.spentUsd.toFixed(2)}</span> ({pctSpent}%) ·
                          بشر: {camp.humanViews} · بوتات مرفوضة: {camp.blockedBots} · الحالة: <strong>{camp.status}</strong>
                        </div>
                      </div>
                      <div className="admin-actions">
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ padding: '6px 12px', fontSize: 12 }}
                          disabled={busyActionId === camp.id || camp.status === 'active'}
                          onClick={() => void handleCampaignDecision(camp.id, 'approve')}
                        >
                          اعتماد وتشغيل
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '6px 12px', fontSize: 12 }}
                          disabled={busyActionId === camp.id || camp.status === 'paused'}
                          onClick={() => void handleCampaignDecision(camp.id, 'pause')}
                        >
                          إيقاف مؤقت
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '6px 12px', fontSize: 12 }}
                          disabled={busyActionId === camp.id || camp.status === 'rejected'}
                          onClick={() => void handleCampaignDecision(camp.id, 'reject')}
                        >
                          رفض
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* SECTION 5: PAYMENTS (PAYPAL/KASHIER) & KYC PAYOUTS */}
        {section === 'payments' && (
          <>
            <div className="admin-panel-card">
              <div className="admin-section-title">
                <CheckCircleIcon size={18} />
                <span>طابور طلبات السحب وتدقيق الهوية KYC ({snapshot.payouts.length})</span>
              </div>
              {snapshot.payouts.length === 0 ? (
                <p className="admin-empty">لا توجد طلبات سحب في الطابور حالياً.</p>
              ) : (
                <div className="admin-list">
                  {snapshot.payouts.map((p) => (
                    <div key={p.id} className="admin-row">
                      <div style={{ flex: 1, minWidth: 220 }}>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>
                          {p.userName} (<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@{p.userHandle}</span>) —{' '}
                          <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>${p.amountUsd.toFixed(2)}</span>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                          المصدر: {p.sourceBucket === 'viewer_usd' ? 'أرباح المتصفح' : 'أرباح المبدع'} · الوسيلة:{' '}
                          <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{p.payoutRail}</span> · الوجهة:{' '}
                          <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{p.payoutDestination}</span>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                          الاسم بالهوية: {p.kycFullName} · آخر 4 أرقام:{' '}
                          <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{p.kycDocumentLast4}</span> · KYC: <strong>{p.kycStatus}</strong> · الصرف: <strong>{p.status}</strong>
                        </div>
                      </div>
                      <div className="admin-actions">
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '6px 10px', fontSize: 12 }}
                          disabled={busyActionId === p.id || p.status === 'paid' || p.status === 'rejected'}
                          onClick={() => void handlePayoutDecision(p.id, 'verify_kyc')}
                        >
                          تأكيد KYC
                        </button>
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ padding: '6px 10px', fontSize: 12 }}
                          disabled={busyActionId === p.id || p.status === 'paid' || p.status === 'rejected'}
                          onClick={() => void handlePayoutDecision(p.id, 'mark_paid')}
                        >
                          اعتماد التحويل
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '6px 10px', fontSize: 12 }}
                          disabled={busyActionId === p.id || p.status === 'paid' || p.status === 'rejected'}
                          onClick={() => void handlePayoutDecision(p.id, 'reject')}
                        >
                          رفض ورد المبلغ
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="admin-panel-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                <div className="admin-section-title" style={{ marginBottom: 0 }}>
                  <WalletIcon size={18} />
                  <span>سجل مدفوعات PayPal و Kashier ({snapshot.paymentOrders.length})</span>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: 12, padding: '6px 12px' }}
                  onClick={handleExportPaymentsCsv}
                >
                  <DownloadIcon size={14} />
                  <span>تصدير CSV مالي</span>
                </button>
              </div>
              {snapshot.paymentOrders.length === 0 ? (
                <p className="admin-empty">لا توجد فواتير شحن PayPal أو Kashier مسجلة بعد.</p>
              ) : (
                <div className="admin-list">
                  {snapshot.paymentOrders.map((ord) => (
                    <div key={ord.id} className="admin-row">
                      <div style={{ fontSize: 13 }}>
                        <span dir="ltr" style={{ unicodeBidi: 'isolate', fontWeight: 700 }}>
                          @{ord.userHandle}
                        </span>{' '}
                        · <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{ord.provider.toUpperCase()}</span> ·{' '}
                        <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                          {(ord.amountCents / 100).toFixed(2)} {ord.currency}
                        </span>
                        {ord.starsAmount > 0 && ` (+${ord.starsAmount} ★)`}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                        <span className="pill-badge">{ord.status}</span>
                        <span style={{ color: 'var(--text-tertiary)' }}>{ord.createdAt}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* SECTION 6: ECONOMY, GIFTS & GLOBAL BROADCAST */}
        {section === 'economy' && (
          <div className="admin-two-col-grid">
            <form className="admin-panel-card" onSubmit={(e) => void handleSavePlatformSettings(e)}>
              <div className="admin-section-title">
                <BellIcon size={18} />
                <span>إعدادات الاقتصاد والبث العام للمنصة</span>
              </div>

              <div className="form-field">
                <label>
                  نسبة صانع المحتوى / الصفحة (50% – 55%): <strong>{settingsDraft.creatorSharePct}%</strong>{' '}
                  (ونصيب المنصة: <strong>{100 - 15 - settingsDraft.creatorSharePct}%</strong>)
                </label>
                <input
                  type="range"
                  min={50}
                  max={55}
                  value={settingsDraft.creatorSharePct}
                  onChange={(e) =>
                    setSettingsDraft((prev) => ({
                      ...prev,
                      creatorSharePct: Number(e.target.value),
                    }))
                  }
                />
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label>بونص التحويل إلى نجوم (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    className="form-input"
                    value={settingsDraft.starsConversionBonusPct}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        starsConversionBonusPct: Number(e.target.value),
                      }))
                    }
                  />
                </div>
                <div className="form-field">
                  <label>الحد الأدنى للسحب ($)</label>
                  <input
                    type="number"
                    min={5}
                    max={500}
                    className="form-input"
                    value={Math.round(settingsDraft.minPayoutCents / 100)}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        minPayoutCents: Math.max(5, Number(e.target.value)) * 100,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="form-field">
                <label>إعلان شريطي عام لكل المستخدمين (اتركه فارغاً لإخفائه)</label>
                <input
                  type="text"
                  maxLength={220}
                  className="form-input"
                  placeholder="مثال: تم إطلاق بوابتي الدفع PayPal و Kashier بمكافأة +20% نجوم!"
                  value={settingsDraft.broadcastBanner}
                  onChange={(e) =>
                    setSettingsDraft((prev) => ({
                      ...prev,
                      broadcastBanner: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="settings-toggle-row" style={{ marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>تفعيل وضع الصيانة العامة</div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                    يُظهر تنبيهاً رسمياً للزوار بوجود تحديثات مجدولة.
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settingsDraft.maintenanceMode}
                  className={`toggle-switch ${settingsDraft.maintenanceMode ? 'is-on' : ''}`}
                  onClick={() =>
                    setSettingsDraft((prev) => ({
                      ...prev,
                      maintenanceMode: !prev.maintenanceMode,
                    }))
                  }
                >
                  <span className="toggle-knob" />
                </button>
              </div>

              <button type="submit" className="btn-primary" disabled={savingSettings}>
                {savingSettings ? 'جارٍ الحفظ...' : 'حفظ إعدادات المنصة والبث العام'}
              </button>
            </form>

            <div className="admin-panel-card">
              <div className="admin-section-title">
                <GiftIcon size={18} />
                <span>إدارة كتالوج الهدايا الرقمية النادرة</span>
              </div>

              <div className="admin-list" style={{ marginBottom: 14 }}>
                {snapshot.giftCatalog.map((g) => (
                  <div key={g.id} className="admin-row">
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{g.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                        <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{g.id}</span> · {g.tier} ·{' '}
                        {g.totalEdition ? `المتبقي ${g.remainingStock ?? 0}/${g.totalEdition}` : 'مفتوحة'}
                      </div>
                    </div>
                    <span className="pill-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      {g.starsCost} <StarIcon size={12} />
                    </span>
                  </div>
                ))}
              </div>

              <form onSubmit={(e) => void handleUpsertGift(e)} style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <strong style={{ fontSize: 13 }}>إضافة أو تحديث هدية في المتجر</strong>
                <div className="form-grid-2">
                  <input
                    className="form-input"
                    dir="ltr"
                    placeholder="gift-pharaoh-gold"
                    value={giftIdDraft}
                    onChange={(e) => setGiftIdDraft(e.target.value)}
                    required
                  />
                  <input
                    className="form-input"
                    placeholder="اسم الهدية (مثال: تاج فرعوني)"
                    value={giftNameDraft}
                    onChange={(e) => setGiftNameDraft(e.target.value)}
                    required
                  />
                </div>
                <div className="form-grid-3">
                  <input
                    type="number"
                    min={5}
                    className="form-input"
                    placeholder="السعر بالنجوم"
                    value={giftStarsDraft}
                    onChange={(e) => setGiftStarsDraft(e.target.value)}
                    required
                  />
                  <select
                    className="form-input"
                    value={giftTierDraft}
                    onChange={(e) => setGiftTierDraft(e.target.value as 'classic' | 'limited' | 'premium')}
                  >
                    <option value="classic">كلاسيك (مفتوحة)</option>
                    <option value="limited">محدودة (Limited)</option>
                    <option value="premium">فاخرة (Premium)</option>
                  </select>
                  <input
                    type="number"
                    min={10}
                    className="form-input"
                    placeholder="الكمية"
                    disabled={giftTierDraft === 'classic'}
                    value={giftEditionDraft}
                    onChange={(e) => setGiftEditionDraft(e.target.value)}
                  />
                </div>
                <button
                  type="submit"
                  className="btn-secondary"
                  disabled={busyActionId === 'gift-upsert'}
                >
                  حفظ الهدية في الكتالوج
                </button>
              </form>
            </div>
          </div>
        )}

        {/* SECTION 7: VERIFICATIONS & IMMUTABLE AUDIT LOG */}
        {section === 'verifications' && (
          <div className="admin-panel-card">
            <div className="admin-section-title">
              <VerifiedBadge size={18} />
              <span>طلبات الشارة الزرقاء ({snapshot.verifications.length})</span>
            </div>
            {snapshot.verifications.length === 0 ? (
              <p className="admin-empty">لا توجد طلبات توثيق معلقة حالياً.</p>
            ) : (
              <div className="admin-list">
                {snapshot.verifications.map((vr) => (
                  <div key={vr.id} className="admin-row">
                    <div style={{ flex: 1, minWidth: 220 }}>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>
                        {vr.targetName} (<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@{vr.targetHandle}</span>) — {vr.targetType === 'page' ? 'صفحة' : 'حساب شخصي'}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                        التصنيف: {vr.category} · الحالة: <strong>{vr.status}</strong> · {vr.createdAt}
                      </div>
                      {vr.proofNote && <div style={{ fontSize: 13, marginTop: 4 }}>{vr.proofNote}</div>}
                    </div>
                    <div className="admin-actions">
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ padding: '6px 12px', fontSize: 12 }}
                        disabled={busyActionId === vr.id || vr.status !== 'pending'}
                        onClick={() => void handleVerificationDecision(vr.id, 'approve')}
                      >
                        منح التوثيق
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: '6px 12px', fontSize: 12 }}
                        disabled={busyActionId === vr.id || vr.status !== 'pending'}
                        onClick={() => void handleVerificationDecision(vr.id, 'reject')}
                      >
                        رفض
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <h4 style={{ fontSize: 14, fontWeight: 700, marginTop: 22, marginBottom: 10 }}>
              سجل التدقيق غير القابل للتعديل (Audit Trail)
            </h4>
            {snapshot.auditLogs.length === 0 ? (
              <p className="admin-empty">لا توجد حركات تدقيق إدارية مسجلة بعد.</p>
            ) : (
              <div className="admin-list">
                {snapshot.auditLogs.map((log) => (
                  <div key={log.id} className="admin-row">
                    <div style={{ fontSize: 13 }}>
                      <span dir="ltr" style={{ unicodeBidi: 'isolate', fontWeight: 600 }}>@{log.actorHandle}</span>{' '}
                      نفّذ <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{log.action}</span> على{' '}
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{log.targetType}</span>
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>{log.createdAt}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
