import React, { useCallback, useEffect, useState } from 'react';
import {
  bootstrapSuperAdmin,
  fetchAdminSnapshot,
  reviewCampaignAdmin,
  reviewPayoutAdmin,
  reviewReportAdmin,
  reviewVerificationAdmin,
  toggleVerifiedAdmin,
} from '../services/adminService';
import type {
  AdCampaign,
  AdminSnapshot,
  ContentReportItem,
  Identity,
  PayoutRequestItem,
  VerificationRequestItem,
} from '../types/social';
import {
  ChartBarIcon,
  CheckCircleIcon,
  FlagIcon,
  LockIcon,
  ShieldCheckIcon,
  VerifiedBadge,
} from './Icons';

interface AdminDashboardViewProps {
  isCloudSession: boolean;
  activeIdentity: Identity;
  personalRole: 'user' | 'moderator' | 'super_admin';
  localCampaigns: AdCampaign[];
  localReports: ContentReportItem[];
  localVerifications: VerificationRequestItem[];
  localPayouts: PayoutRequestItem[];
  onLocalToggleCampaign: (id: string) => void;
  onLocalReviewReport: (id: string, decision: 'resolved' | 'dismissed') => void;
  onLocalReviewVerification: (id: string, decision: 'approved' | 'rejected') => void;
  onPromotedToSuperAdmin: () => void;
  onNotify: (msg: string) => void;
}

type AdminSectionTab = 'treasury' | 'campaigns' | 'payouts' | 'reports' | 'verifications';

const REASON_LABELS: Record<string, string> = {
  spam: 'رسائل مزعجة (Spam)',
  scam: 'احتيال مالي أو تصيّد',
  harassment: 'إساءة أو مضايقة',
  bot_fraud: 'تلاعب بوتات / إعلانات وهمية',
  copyright: 'انتهاك حقوق ملكية',
  other: 'مخالفة أخرى',
};

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  isCloudSession,
  activeIdentity,
  personalRole,
  localCampaigns,
  localReports,
  localVerifications,
  localPayouts,
  onLocalToggleCampaign,
  onLocalReviewReport,
  onLocalReviewVerification,
  onPromotedToSuperAdmin,
  onNotify,
}) => {
  const [section, setSection] = useState<AdminSectionTab>('treasury');
  const [cloudSnapshot, setCloudSnapshot] = useState<AdminSnapshot | null>(null);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [cloudError, setCloudError] = useState('');
  const [busyActionId, setBusyActionId] = useState<string | null>(null);
  const [bootstrapping, setBootstrapping] = useState(false);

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
    }
  }, [isCloudSession, isAdmin]);

  useEffect(() => {
    if (!isCloudSession || !isAdmin) return;
    let active = true;
    void fetchAdminSnapshot().then((res) => {
      if (!active) return;
      if (res.snapshot) {
        setCloudSnapshot(res.snapshot);
      } else if (res.error) {
        setCloudError(res.error);
      }
    });
    return () => {
      active = false;
    };
  }, [isCloudSession, isAdmin]);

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

  const handleToggleUserBadge = async (userId: string, nextVerified: boolean) => {
    if (!isCloudSession) return;
    setBusyActionId(userId);
    const res = await toggleVerifiedAdmin('profile', userId, nextVerified);
    setBusyActionId(null);
    if (res.error) {
      onNotify(res.error);
      return;
    }
    onNotify(nextVerified ? 'تم تفعيل الشارة الزرقاء.' : 'تم إلغاء الشارة الزرقاء.');
    await loadSnapshot();
  };

  // Restricted cloud screen for regular users
  if (isCloudSession && !isAdmin) {
    return (
      <section className="admin-shell">
        <div className="admin-gate-card">
          <div className="admin-gate-icon">
            <LockIcon size={28} />
          </div>
          <h2 style={{ fontSize: 19, fontWeight: 700, marginBottom: 6 }}>
            لوحة الإدارة العليا (<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>/admin</span>)
          </h2>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: 460 }}>
            الوصول إلى لوحة الإشراف والخزانة مقيد بصلاحية{' '}
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>super_admin</span> أو{' '}
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>moderator</span>. إذا كنت مؤسس المنصة ولم يتم تعيين مدير أول بعد، يمكنك تفعيل صلاحيتك لمرة واحدة فقط.
          </p>
          <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              className="btn-primary"
              disabled={bootstrapping}
              onClick={() => void handleBootstrapAdmin()}
            >
              {bootstrapping ? 'جارٍ التفعيل...' : 'تفعيل صلاحية المؤسس (Super Admin)'}
            </button>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 10 }}>
            الحساب الحالي:{' '}
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@{activeIdentity.handle}</span>
          </p>
        </div>
      </section>
    );
  }

  // Build unified snapshot from Cloud RPC or Local Demo Sandbox
  const demoHumanViews = localCampaigns.reduce((acc, c) => acc + c.humanViews, 0);
  const demoBlockedBots = localCampaigns.reduce((acc, c) => acc + c.blockedBots, 0);
  const demoSpent = localCampaigns.reduce((acc, c) => acc + c.spentUsd, 0);

  const snapshot: AdminSnapshot = cloudSnapshot || {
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
    recentUsers: [],
  };

  return (
    <section className="admin-shell">
      <div className="admin-header-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheckIcon size={22} />
              <h2 style={{ fontSize: 19, fontWeight: 700 }}>
                مركز القيادة والإشراف (<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>/admin</span>)
              </h2>
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
              مراقبة الخزانة، مكافحة البوتات، اعتماد الحملات، فحص البلاغات، منح التوثيق الأزرق، واعتماد السحوبات KYC.
            </p>
          </div>
          {isCloudSession ? (
            <button
              className="btn-secondary"
              disabled={loadingCloud}
              onClick={() => void loadSnapshot()}
            >
              {loadingCloud ? 'جارٍ التحديث...' : 'تحديث البيانات الحية'}
            </button>
          ) : (
            <span className="pill-badge">وضع المعاينة المحلية</span>
          )}
        </div>

        {cloudError && (
          <div className="admin-alert-box">
            {cloudError}
          </div>
        )}

        <div className="admin-kpi-grid">
          <div className="admin-kpi-card">
            <span className="admin-kpi-label">إيراد خزانة المنصة (30–35%)</span>
            <strong className="admin-kpi-value tabular-nums">
              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                ${snapshot.treasury.platformRevenueUsd.toFixed(2)}
              </span>
            </strong>
          </div>
          <div className="admin-kpi-card">
            <span className="admin-kpi-label">مشاهدات بشرية موثقة</span>
            <strong className="admin-kpi-value tabular-nums">
              {snapshot.treasury.totalVerifiedViews.toLocaleString('en-US')}
            </strong>
          </div>
          <div className="admin-kpi-card">
            <span className="admin-kpi-label">بوتات محظورة (Anti-Bot)</span>
            <strong className="admin-kpi-value tabular-nums">
              {snapshot.treasury.totalBlockedBots.toLocaleString('en-US')}
            </strong>
          </div>
          <div className="admin-kpi-card">
            <span className="admin-kpi-label">بلاغات مفتوحة / طلبات سحب</span>
            <strong className="admin-kpi-value tabular-nums">
              {snapshot.counts.openReports} / {snapshot.counts.pendingPayouts}
            </strong>
          </div>
        </div>

        <div className="admin-tabs-bar">
          <button
            className={`mood-chip ${section === 'treasury' ? 'is-active' : ''}`}
            onClick={() => setSection('treasury')}
          >
            الخزانة والأمان ({snapshot.counts.users})
          </button>
          <button
            className={`mood-chip ${section === 'campaigns' ? 'is-active' : ''}`}
            onClick={() => setSection('campaigns')}
          >
            الحملات ({snapshot.campaigns.length})
          </button>
          <button
            className={`mood-chip ${section === 'payouts' ? 'is-active' : ''}`}
            onClick={() => setSection('payouts')}
          >
            السحوبات KYC ({snapshot.counts.pendingPayouts})
          </button>
          <button
            className={`mood-chip ${section === 'reports' ? 'is-active' : ''}`}
            onClick={() => setSection('reports')}
          >
            البلاغات ({snapshot.counts.openReports})
          </button>
          <button
            className={`mood-chip ${section === 'verifications' ? 'is-active' : ''}`}
            onClick={() => setSection('verifications')}
          >
            التوثيق والسجل ({snapshot.counts.pendingVerifications})
          </button>
        </div>
      </div>

      {section === 'treasury' && (
        <div className="admin-panel-card">
          <div className="admin-section-title">
            <ChartBarIcon size={18} />
            <span>ملخص البنية التحتية والأعضاء</span>
          </div>
          <div className="admin-stats-strip">
            <span>الحسابات المسجلة: <strong>{snapshot.counts.users}</strong></span>
            <span>الصفحات الرسمية: <strong>{snapshot.counts.pages}</strong></span>
            <span>المنشورات النشطة: <strong>{snapshot.counts.posts}</strong></span>
            <span>الحملات النشطة: <strong>{snapshot.counts.activeCampaigns}</strong></span>
            <span>
              مدفوعات البوابات المؤكدة:{' '}
              <strong dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                ${snapshot.counts.paidOrdersUsd.toFixed(2)}
              </strong>
            </span>
          </div>

          <h4 style={{ fontSize: 14, fontWeight: 700, marginTop: 18, marginBottom: 10 }}>
            أحدث الحسابات وإدارة الشارة الزرقاء
          </h4>
          {snapshot.recentUsers.length === 0 ? (
            <p className="admin-empty">تظهر قائمة الحسابات السحابية هنا عند الاتصال بقاعدة البيانات.</p>
          ) : (
            <div className="admin-list">
              {snapshot.recentUsers.map((u) => (
                <div key={u.id} className="admin-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <img src={u.avatar} alt={u.fullName} className="avatar-sm" />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontWeight: 600, fontSize: 14 }}>
                        <span>{u.fullName}</span>
                        {u.verified && <VerifiedBadge size={14} />}
                        {u.platformRole !== 'user' && (
                          <span className="pill-badge" style={{ fontSize: 11 }}>
                            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{u.platformRole}</span>
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@{u.handle}</span> · {u.followersCount} متابع · {u.postsCount} منشور
                      </div>
                    </div>
                  </div>
                  <button
                    className="btn-secondary"
                    disabled={busyActionId === u.id}
                    onClick={() => void handleToggleUserBadge(u.id, !u.verified)}
                  >
                    {u.verified ? 'إزالة التوثيق' : 'منح الشارة الزرقاء'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'campaigns' && (
        <div className="admin-panel-card">
          <div className="admin-section-title">
            <ChartBarIcon size={18} />
            <span>طابور مراجعة الحملات الإعلانية</span>
          </div>
          {snapshot.campaigns.length === 0 ? (
            <p className="admin-empty">لا توجد حملات إعلانية مسجلة حالياً.</p>
          ) : (
            <div className="admin-list">
              {snapshot.campaigns.map((camp) => (
                <div key={camp.id} className="admin-row">
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{camp.title}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                      {camp.advertiserName} (<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@{camp.advertiserHandle}</span>) ·{' '}
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{camp.brandDomain}</span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }} className="tabular-nums">
                      الميزانية: <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>${camp.budgetUsd.toFixed(2)}</span> ·
                      المُنفق: <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>${camp.spentUsd.toFixed(2)}</span> ·
                      مشاهدات بشرية: {camp.humanViews} · بوتات مرفوضة: {camp.blockedBots} · الحالة: <strong>{camp.status}</strong>
                    </div>
                  </div>
                  <div className="admin-actions">
                    <button
                      className="btn-primary"
                      style={{ padding: '6px 12px', fontSize: 12 }}
                      disabled={busyActionId === camp.id || camp.status === 'active'}
                      onClick={() => void handleCampaignDecision(camp.id, 'approve')}
                    >
                      اعتماد وتشغيل
                    </button>
                    <button
                      className="btn-secondary"
                      style={{ padding: '6px 12px', fontSize: 12 }}
                      disabled={busyActionId === camp.id || camp.status === 'paused'}
                      onClick={() => void handleCampaignDecision(camp.id, 'pause')}
                    >
                      إيقاف مؤقت
                    </button>
                    <button
                      className="btn-secondary"
                      style={{ padding: '6px 12px', fontSize: 12 }}
                      disabled={busyActionId === camp.id || camp.status === 'rejected'}
                      onClick={() => void handleCampaignDecision(camp.id, 'reject')}
                    >
                      رفض
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'payouts' && (
        <div className="admin-panel-card">
          <div className="admin-section-title">
            <CheckCircleIcon size={18} />
            <span>طابور طلبات السحب وتدقيق الهوية (KYC)</span>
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
                      الاسم بالهوية: {p.kycFullName} · آخر 4 أرقام: <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{p.kycDocumentLast4}</span> · KYC: <strong>{p.kycStatus}</strong> · الصرف: <strong>{p.status}</strong>
                    </div>
                  </div>
                  <div className="admin-actions">
                    <button
                      className="btn-secondary"
                      style={{ padding: '6px 10px', fontSize: 12 }}
                      disabled={busyActionId === p.id || p.status === 'paid' || p.status === 'rejected'}
                      onClick={() => void handlePayoutDecision(p.id, 'verify_kyc')}
                    >
                      تأكيد KYC
                    </button>
                    <button
                      className="btn-primary"
                      style={{ padding: '6px 10px', fontSize: 12 }}
                      disabled={busyActionId === p.id || p.status === 'paid' || p.status === 'rejected'}
                      onClick={() => void handlePayoutDecision(p.id, 'mark_paid')}
                    >
                      اعتماد التحويل
                    </button>
                    <button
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
      )}

      {section === 'reports' && (
        <div className="admin-panel-card">
          <div className="admin-section-title">
            <FlagIcon size={18} />
            <span>بلاغات المحتوى وإجراءات الإزالة الآمنة</span>
          </div>
          {snapshot.reports.length === 0 ? (
            <p className="admin-empty">لا توجد بلاغات مفتوحة أو مسجلة حالياً.</p>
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
                    {rep.details && (
                      <div style={{ fontSize: 13, marginTop: 4 }}>{rep.details}</div>
                    )}
                  </div>
                  <div className="admin-actions">
                    <button
                      className="btn-primary"
                      style={{ padding: '6px 12px', fontSize: 12 }}
                      disabled={busyActionId === rep.id || rep.status !== 'open'}
                      onClick={() => void handleReportDecision(rep.id, 'resolve', true)}
                    >
                      حذف المحتوى وإغلاق
                    </button>
                    <button
                      className="btn-secondary"
                      style={{ padding: '6px 12px', fontSize: 12 }}
                      disabled={busyActionId === rep.id || rep.status !== 'open'}
                      onClick={() => void handleReportDecision(rep.id, 'dismiss', false)}
                    >
                      تجاهل البلاغ
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {section === 'verifications' && (
        <div className="admin-panel-card">
          <div className="admin-section-title">
            <VerifiedBadge size={18} />
            <span>طلبات الشارة الزرقاء وسجل التدقيق الإداري</span>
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
                    {vr.proofNote && (
                      <div style={{ fontSize: 13, marginTop: 4 }}>{vr.proofNote}</div>
                    )}
                  </div>
                  <div className="admin-actions">
                    <button
                      className="btn-primary"
                      style={{ padding: '6px 12px', fontSize: 12 }}
                      disabled={busyActionId === vr.id || vr.status !== 'pending'}
                      onClick={() => void handleVerificationDecision(vr.id, 'approve')}
                    >
                      منح التوثيق
                    </button>
                    <button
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

          <h4 style={{ fontSize: 14, fontWeight: 700, marginTop: 20, marginBottom: 10 }}>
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
  );
};
