import React, { useState } from 'react';
import { getLogoById, LOGO_CONCEPTS } from '../data/logos';
import { EgygramLockup, EgygramMark } from './BrandLogo';
import { CloseIcon } from './Icons';

interface BrandIdentityModalProps {
  open: boolean;
  selectedLogoId: number;
  onSelectLogo: (id: number) => void;
  onClose: () => void;
}

export const BrandIdentityModal: React.FC<BrandIdentityModalProps> = ({
  open,
  selectedLogoId,
  onSelectLogo,
  onClose,
}) => {
  const [viewFilter, setViewFilter] = useState<'batch2' | 'all'>('batch2');

  if (!open) return null;

  const activeLogo = getLogoById(selectedLogoId);

  const visibleLogos =
    viewFilter === 'batch2'
      ? [
          ...LOGO_CONCEPTS.filter((l) => l.benchmark),
          ...LOGO_CONCEPTS.filter((l) => l.batch === 2),
        ]
      : LOGO_CONCEPTS;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="اختر شعار Egygram 3D">
      <div className="modal-card" style={{ maxWidth: 760 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>
              10 أفكار شعارات 3D متنوعة تماماً تعبر عن المنصة
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              أفكار مختلفة كلياً (بدون تكرار للأهرامات) — اضغط على أي تصميم لمعاينته فوراً في الموقع
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="إغلاق">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Active Selected Live Lockup Preview */}
          <div
            style={{
              border: '1px solid var(--border-hairline)',
              borderRadius: 12,
              padding: 14,
              background: 'var(--bg-elevated)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 14,
            }}
          >
            <EgygramLockup size="lg" showArabicTag logoId={selectedLogoId} />
            <div style={{ textAlign: 'start', flex: 1, minWidth: 200 }}>
              <div style={{ fontSize: 13, fontWeight: 700 }}>
                الشعار المُفعّل حالياً: {activeLogo.displayLabel} — {activeLogo.name}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
                {activeLogo.tagline}
              </div>
            </div>
            <EgygramMark size={52} logoId={selectedLogoId} />
          </div>

          {/* Filter Tabs */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              className={`mood-chip ${viewFilter === 'batch2' ? 'is-active' : ''}`}
              onClick={() => setViewFilter('batch2')}
            >
              الأفكار الـ 10 الجديدة المتنوعة + الهرم المحفوظ ⭐
            </button>
            <button
              className={`mood-chip ${viewFilter === 'all' ? 'is-active' : ''}`}
              onClick={() => setViewFilter('all')}
            >
              عرض كل التصاميم (20 شعار 3D)
            </button>
          </div>

          {/* Logos Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
              gap: 12,
            }}
          >
            {visibleLogos.map((logo) => {
              const isSelected = logo.id === selectedLogoId;
              return (
                <button
                  key={logo.id}
                  onClick={() => onSelectLogo(logo.id)}
                  style={{
                    textAlign: 'start',
                    background: isSelected ? 'var(--accent-blue-soft)' : 'var(--bg-surface)',
                    border: isSelected
                      ? '2px solid var(--accent-blue)'
                      : logo.benchmark
                        ? '1.5px solid var(--accent-gold-bright)'
                        : '1px solid var(--border-hairline)',
                    borderRadius: 14,
                    padding: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    transition: 'transform 0.12s ease, border-color 0.12s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 6 }}>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: isSelected
                          ? 'var(--accent-blue)'
                          : logo.benchmark
                            ? 'var(--accent-gold)'
                            : 'var(--text-secondary)',
                      }}
                    >
                      {logo.displayLabel} · {logo.englishName}
                    </span>
                    {logo.recommended && !logo.benchmark && (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          background: 'var(--accent-gold-soft)',
                          color: 'var(--accent-gold)',
                          padding: '2px 7px',
                          borderRadius: 999,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        منافس قوي
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'center', padding: '4px 0' }}>
                    <img
                      src={logo.image}
                      alt={logo.name}
                      width={136}
                      height={136}
                      style={{
                        width: 136,
                        height: 136,
                        borderRadius: 26,
                        objectFit: 'cover',
                        boxShadow: '0 8px 20px rgba(0,0,0,0.18)',
                      }}
                    />
                  </div>

                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{logo.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.4, marginTop: 3 }}>
                      {logo.tagline}
                    </div>
                  </div>

                  <div
                    style={{
                      marginTop: 'auto',
                      width: '100%',
                      padding: '7px 10px',
                      borderRadius: 8,
                      textAlign: 'center',
                      fontSize: 12,
                      fontWeight: 700,
                      background: isSelected ? 'var(--accent-blue)' : 'var(--bg-elevated)',
                      color: isSelected ? '#FFFFFF' : 'var(--text-primary)',
                    }}
                  >
                    {isSelected ? 'مُفعّل على الموقع ✓' : 'تطبيق ومعاينة على الموقع'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
