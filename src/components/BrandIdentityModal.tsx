import React from 'react';
import lockupDark from '../assets/brand/lockup-dark.jpg?inline';
import lockupLight from '../assets/brand/lockup-light.jpg?inline';
import { EgygramLockup } from './BrandLogo';
import { CloseIcon, ShieldCheckIcon } from './Icons';

interface BrandIdentityModalProps {
  open: boolean;
  onClose: () => void;
}

export const BrandIdentityModal: React.FC<BrandIdentityModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="الهوية البصرية الرسمية المعتمدة لمنصة Egygram"
    >
      <div className="modal-card" style={{ maxWidth: 820 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>الهوية البصرية الرسمية المعتمدة — Egygram</span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'var(--accent-green)',
                  background: 'var(--accent-green-soft)',
                  padding: '2px 8px',
                  borderRadius: 999,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <ShieldCheckIcon size={13} />
                معتمد رسمياً
              </span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              الموشور الضوئي العائم + خط egygram الموجي الحصري بخامات الياقوت الأزرق والتيتانيوم المصقول ونبضة النواة
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="إغلاق">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Live Header Dual-Theme Adaptation Preview */}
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
              }}
            >
              <EgygramLockup size="md" theme="light" />
              <span style={{ fontSize: 11, fontWeight: 700, color: '#65676B' }}>الوضع النهاري</span>
            </div>

            <div
              style={{
                background: '#121212',
                color: '#F5F5F5',
                border: '1px solid #262626',
                borderRadius: 12,
                padding: '14px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <EgygramLockup size="md" theme="dark" />
              <span style={{ fontSize: 11, fontWeight: 700, color: '#A8A8A8' }}>الوضع الليلي OLED</span>
            </div>
          </div>

          {/* Official Horizontal Master Lockups */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12 }}>
            <div
              style={{
                borderRadius: 14,
                overflow: 'hidden',
                border: '1px solid var(--border-hairline)',
                background: 'var(--bg-surface)',
              }}
            >
              <img
                src={lockupDark}
                alt="Egygram Official Dark Mode Lockup"
                style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', display: 'block' }}
              />
              <div style={{ padding: '10px 14px' }}>
                <div style={{ fontSize: 13, fontWeight: 700 }}>النسخة الرسمية للوضع الليلي (Sapphire + Titanium)</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  كريستال ياقوتي بإطار تيتانيوم فضي حاد ونواة y المضيئة لتباين مثالي على الشاشات الداكنة.
                </div>
              </div>
            </div>

            <div
              style={{
                borderRadius: 14,
                overflow: 'hidden',
                border: '1px solid var(--border-hairline)',
                background: 'var(--bg-surface)',
              }}
            >
              <img
                src={lockupLight}
                alt="Egygram Official Light Mode Lockup"
                style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', display: 'block' }}
              />
              <div style={{ padding: '10px 14px' }}>
                <div style={{ fontSize: 13, fontWeight: 700 }}>النسخة الرسمية للوضع النهاري (Royal Sapphire)</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  تكيّف تلقائي لياقوت ملكي عميق مع الفيروزي والعنبر الذهبي بدون هالات داكنة على الخلفية البيضاء.
                </div>
              </div>
            </div>
          </div>

          {/* Brand DNA Strip */}
          <div
            style={{
              background: 'var(--bg-elevated)',
              borderRadius: 12,
              padding: '12px 14px',
              display: 'flex',
              flexWrap: 'wrap',
              gap: 10,
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 12,
            }}
          >
            <div style={{ fontWeight: 700 }}>بصمة الألوان والخامات الموحدة للهرم والكلمة:</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'var(--bg-surface)', padding: '4px 10px', borderRadius: 999, border: '1px solid var(--border-hairline)' }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#16428B' }} />
                ياقوت كريستالي
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'var(--bg-surface)', padding: '4px 10px', borderRadius: 999, border: '1px solid var(--border-hairline)' }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#B8C2D0' }} />
                تيتانيوم مصقول
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'var(--bg-surface)', padding: '4px 10px', borderRadius: 999, border: '1px solid var(--border-hairline)' }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#5CE1FF' }} />
                نواة ثلجية فيروزية
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'var(--bg-surface)', padding: '4px 10px', borderRadius: 999, border: '1px solid var(--border-hairline)' }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#FFB84D' }} />
                عنبر ذهبي
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
