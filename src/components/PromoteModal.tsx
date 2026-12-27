import React, { useState } from 'react';
import { CloseIcon, MegaphoneIcon, ShieldCheckIcon, SparklesIcon, TargetIcon } from './Icons';

export interface PromotePackage {
  id: 'boost_5' | 'boost_10' | 'boost_25' | 'boost_50' | 'boost_100';
  storeProductId: string;
  priceUsdLabel: string;
  budgetUsd: number;
  durationLabel: string;
  estViewsLabel: string;
  popular?: boolean;
}

export type PromoteGoalId = 'views' | 'profile_visits' | 'messages' | 'followers';

const PROMOTE_GOALS: { id: PromoteGoalId; title: string; subtitle: string }[] = [
  { id: 'views', title: 'مشاهدات وانتشار أوسع', subtitle: 'عرض الفيديو أو المنشور لأكبر شريحة مهتمة' },
  { id: 'profile_visits', title: 'زيارات البروفايل والصفحة', subtitle: 'جذب زوار جدد لملفك الشخصي أو صفحتك' },
  { id: 'followers', title: 'زيادة المتابعين', subtitle: 'الوصول لجمهور متفاعل جديد لمتابعة حسابك' },
  { id: 'messages', title: 'رسائل واستفسارات مباشرة', subtitle: 'بدء محادثات مباشرة مع العملاء المهتمين' },
];

export const PROMOTE_PACKAGES: PromotePackage[] = [
  {
    id: 'boost_5',
    storeProductId: 'com.egygram.promote.5',
    priceUsdLabel: '$4.99',
    budgetUsd: 5,
    durationLabel: '24 ساعة',
    estViewsLabel: '3.5K – 6K مشاهدة',
  },
  {
    id: 'boost_10',
    storeProductId: 'com.egygram.promote.10',
    priceUsdLabel: '$9.99',
    budgetUsd: 10,
    durationLabel: 'يومان',
    estViewsLabel: '8K – 14K مشاهدة',
    popular: true,
  },
  {
    id: 'boost_25',
    storeProductId: 'com.egygram.promote.25',
    priceUsdLabel: '$24.99',
    budgetUsd: 25,
    durationLabel: '4 أيام',
    estViewsLabel: '22K – 38K مشاهدة',
  },
  {
    id: 'boost_50',
    storeProductId: 'com.egygram.promote.50',
    priceUsdLabel: '$49.99',
    budgetUsd: 50,
    durationLabel: '7 أيام',
    estViewsLabel: '48K – 80K مشاهدة',
  },
  {
    id: 'boost_100',
    storeProductId: 'com.egygram.promote.100',
    priceUsdLabel: '$99.99',
    budgetUsd: 100,
    durationLabel: '14 يوماً',
    estViewsLabel: '100K – 170K مشاهدة',
  },
];

interface PromoteModalProps {
  open: boolean;
  targetTitle: string;
  targetKind: 'post' | 'reel';
  isDemoMode?: boolean;
  onClose: () => void;
  onConfirmPromote: (payload: {
    goal: PromoteGoalId;
    pack: PromotePackage;
    targetTitle: string;
    targetKind: 'post' | 'reel';
  }) => void;
}

export const PromoteModal: React.FC<PromoteModalProps> = ({
  open,
  targetTitle,
  targetKind,
  isDemoMode = false,
  onClose,
  onConfirmPromote,
}) => {
  const [goal, setGoal] = useState<PromoteGoalId>('views');
  const [selectedPackId, setSelectedPackId] = useState<PromotePackage['id']>('boost_10');

  if (!open) return null;

  const activePack =
    PROMOTE_PACKAGES.find((p) => p.id === selectedPackId) || PROMOTE_PACKAGES[1];

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="ترويج المحتوى عبر التطبيق"
    >
      <div className="modal-card" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <MegaphoneIcon size={19} />
            <div>
              <strong style={{ fontSize: 16 }}>
                ترويج {targetKind === 'reel' ? 'فيديو الريلز' : 'المنشور'} (Promote)
              </strong>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                {targetTitle.slice(0, 68)}
                {targetTitle.length > 68 ? '...' : ''}
              </div>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="إغلاق">
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Step 1: Promotion Goal */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 700, marginBottom: 8 }}>
              <TargetIcon size={15} />
              <span>1. اختر هدف الترويج</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
              {PROMOTE_GOALS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGoal(g.id)}
                  style={{
                    textAlign: 'start',
                    padding: '10px 12px',
                    borderRadius: 12,
                    border:
                      goal === g.id
                        ? '1.5px solid var(--text-primary)'
                        : '1px solid var(--border-hairline)',
                    background: goal === g.id ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{g.title}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {g.subtitle}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: Fixed Store IAP Budget Tier */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 700, marginBottom: 8 }}>
              <SparklesIcon size={15} />
              <span>2. اختر باقة الميزانية والمدة</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {PROMOTE_PACKAGES.map((pack) => {
                const selected = pack.id === activePack.id;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => setSelectedPackId(pack.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 14px',
                      borderRadius: 12,
                      border: selected
                        ? '1.5px solid var(--text-primary)'
                        : '1px solid var(--border-hairline)',
                      background: selected ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                    }}
                  >
                    <div style={{ textAlign: 'start' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <strong style={{ fontSize: 13.5 }}>{pack.estViewsLabel}</strong>
                        {pack.popular && (
                          <span className="pill-badge" style={{ fontSize: 10.5 }}>
                            الأكثر اختياراً
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                        مدة الترويج: {pack.durationLabel}
                      </div>
                    </div>
                    <strong
                      className="tabular-nums"
                      dir="ltr"
                      style={{ unicodeBidi: 'isolate', fontSize: 15 }}
                    >
                      {pack.priceUsdLabel}
                    </strong>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Store-Only Billing Compliance Box */}
          <div
            style={{
              borderRadius: 12,
              border: '1px solid var(--border-hairline)',
              background: 'var(--bg-elevated)',
              padding: '11px 13px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 9,
              fontSize: 12.5,
              lineHeight: 1.55,
              color: 'var(--text-secondary)',
            }}
          >
            <ShieldCheckIcon size={17} />
            <div>
              <strong style={{ color: 'var(--text-primary)' }}>
                الدفع داخل التطبيق حصراً (App Store &amp; Google Play):
              </strong>{' '}
              تتم جميع عمليات الترويج وشحن النجوم بأمان تام عبر متجري{' '}
              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>Apple App Store</span> و{' '}
              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>Google Play</span> داخل تطبيق إيجي غرام الرسمي على iOS و Android.
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn-secondary" onClick={onClose}>
              إلغاء
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                onConfirmPromote({
                  goal,
                  pack: activePack,
                  targetTitle,
                  targetKind,
                });
                onClose();
              }}
            >
              {isDemoMode ? (
                <span>معاينة الترويج (<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{activePack.priceUsdLabel}</span>)</span>
              ) : (
                <span>متابعة الدفع عبر التطبيق (<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{activePack.priceUsdLabel}</span>)</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
