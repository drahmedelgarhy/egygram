import React from 'react';
import { EgygramLockup, EgygramMark } from './BrandLogo';
import { CustomWordmark, getWordmarkById, WORDMARK_CONCEPTS } from './CustomWordmarks';
import { CloseIcon } from './Icons';

interface BrandIdentityModalProps {
  open: boolean;
  selectedWordmarkId: number;
  onSelectWordmark: (id: number) => void;
  onClose: () => void;
}

export const BrandIdentityModal: React.FC<BrandIdentityModalProps> = ({
  open,
  selectedWordmarkId,
  onSelectWordmark,
  onClose,
}) => {
  if (!open) return null;

  const activeWordmark = getWordmarkById(selectedWordmarkId);

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="اختيار رسم كلمة egygram الخاص بالمنصة"
    >
      <div className="modal-card" style={{ maxWidth: 820 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>
              رسم كلمة egygram الحصري — 8 خطوط هندسية مصممة خصيصاً للمنصة
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              رسومات Vector أصلية 100% بدون أي خط جاهز، متناغمة مع شعار الهرم الضوئي المعتمد
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="إغلاق">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Dual Light + Dark Header Live Contrast Preview */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
            <div
              style={{
                background: '#FFFFFF',
                color: '#050505',
                border: '1px solid #DBDBDB',
                borderRadius: 12,
                padding: '14px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                ['--text-primary' as string]: '#050505',
                ['--text-secondary' as string]: '#65676B',
              }}
            >
              <EgygramLockup size="md" wordmarkId={selectedWordmarkId} />
              <span style={{ fontSize: 11, fontWeight: 700, color: '#65676B' }}>الوضع النهاري</span>
            </div>

            <div
              style={{
                background: '#000000',
                color: '#F5F5F5',
                border: '1px solid #262626',
                borderRadius: 12,
                padding: '14px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                ['--text-primary' as string]: '#F5F5F5',
                ['--text-secondary' as string]: '#A8A8A8',
              }}
            >
              <EgygramLockup size="md" wordmarkId={selectedWordmarkId} />
              <span style={{ fontSize: 11, fontWeight: 700, color: '#A8A8A8' }}>الوضع الليلي OLED</span>
            </div>
          </div>

          {/* Active Wordmark Explanation Strip */}
          <div
            style={{
              background: 'var(--bg-elevated)',
              borderRadius: 10,
              padding: '10px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>
                الرسم المُفعّل: #{activeWordmark.id} — {activeWordmark.name}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                {activeWordmark.description}
              </div>
            </div>
          </div>

          {/* 8 Custom Wordmark Selection Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
              gap: 12,
            }}
          >
            {WORDMARK_CONCEPTS.map((wm) => {
              const isSelected = wm.id === selectedWordmarkId;
              return (
                <button
                  key={wm.id}
                  onClick={() => onSelectWordmark(wm.id)}
                  style={{
                    textAlign: 'start',
                    background: isSelected ? 'var(--accent-blue-soft)' : 'var(--bg-surface)',
                    border: isSelected
                      ? '2px solid var(--accent-blue)'
                      : '1px solid var(--border-hairline)',
                    borderRadius: 14,
                    padding: 14,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: isSelected ? 'var(--accent-blue)' : 'var(--text-secondary)',
                      }}
                    >
                      رسم {wm.id} · {wm.englishName}
                    </span>
                    {wm.recommended && (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          background: 'var(--accent-gold-soft)',
                          color: 'var(--accent-gold)',
                          padding: '2px 8px',
                          borderRadius: 999,
                        }}
                      >
                        ترشيح خاص
                      </span>
                    )}
                  </div>

                  {/* Pure Custom Vector Showcase Panel */}
                  <div
                    style={{
                      width: '100%',
                      padding: '16px 14px',
                      borderRadius: 10,
                      background: 'var(--bg-elevated)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 12,
                      direction: 'ltr',
                    }}
                  >
                    <EgygramMark size={38} />
                    <CustomWordmark id={wm.id} height={34} />
                  </div>

                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{wm.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45, marginTop: 3 }}>
                      {wm.description}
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
                    {isSelected ? 'مُفعّل في هيدر الموقع ✓' : 'تطبيق ومعاينة في الهيدر'}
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
