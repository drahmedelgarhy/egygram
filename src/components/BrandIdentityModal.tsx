import React from 'react';
import { EgygramLockup, EgygramMark } from './BrandLogo';
import { CloseIcon } from './Icons';

interface BrandIdentityModalProps {
  open: boolean;
  onClose: () => void;
}

const SWATCHES = [
  { name: 'أزرق التفاعل', hex: '#0095F6', role: 'الأزرار الرئيسية والتوثيق' },
  { name: 'تدرج الشعار والقصص', hex: '#F77737', role: 'الأيقونة وحلقات القصص' },
  { name: 'ذهبي النجوم', hex: '#E5A00D', role: 'الهدايا والنجوم والأرباح' },
  { name: 'أخضر العائد', hex: '#1E9E54', role: 'رصيد المشاهدات والسحب' },
  { name: 'خلفية نهاري', hex: '#FAFAFA', role: 'واجهة إنستغرام الصافية' },
  { name: 'أسود OLED', hex: '#000000', role: 'الوضع الليلي الاحترافي' },
];

export const BrandIdentityModal: React.FC<BrandIdentityModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="هوية وشعار Egygram">
      <div className="modal-card" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>هوية العلامة والشعار الرسمي — Egygram</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              نظام تصميم بصري هندسي يجمع إطار الكاميرا + طائرة البث السريع + نجمة المبدعين
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="إغلاق">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* App Icons Grid */}
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 10 }}>
              1. أيقونة التطبيق على الهواتف والمتصفح (App Icon Variants)
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 10,
              }}
            >
              <div
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #DBDBDB',
                  borderRadius: 12,
                  padding: '18px 10px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <EgygramMark size={72} variant="color" />
                <span style={{ fontSize: 12, fontWeight: 600, color: '#050505' }}>النسخة الملونة</span>
              </div>

              <div
                style={{
                  background: '#0A0A0A',
                  border: '1px solid #262626',
                  borderRadius: 12,
                  padding: '18px 10px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <EgygramMark size={72} variant="mono-light" />
                <span style={{ fontSize: 12, fontWeight: 600, color: '#F5F5F5' }}>أحادي للوضع الليلي</span>
              </div>

              <div
                style={{
                  background: '#F0F2F5',
                  border: '1px solid #DBDBDB',
                  borderRadius: 12,
                  padding: '18px 10px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <EgygramMark size={72} variant="mono-dark" />
                <span style={{ fontSize: 12, fontWeight: 600, color: '#050505' }}>أحادي للطباعة</span>
              </div>
            </div>
          </div>

          {/* Horizontal Header Lockups */}
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 10 }}>
              2. شعار الهيدر والقائمة الجانبية (Wordmark Lockup)
            </div>
            <div
              style={{
                border: '1px solid var(--border-hairline)',
                borderRadius: 12,
                padding: 16,
                background: 'var(--bg-page)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 16,
              }}
            >
              <EgygramLockup size="lg" showArabicTag />
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', maxWidth: 260, lineHeight: 1.5 }}>
                إطار إنستغرام المستدير + جناح طائرة تليجرام الورقية + نقطة النجمة الذهبية في رمز واحد متوازن هندسياً.
              </div>
            </div>
          </div>

          {/* Color Palette */}
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 10 }}>
              3. لوحة الألوان المعتمدة (Instagram Monochrome + Functional Accents)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {SWATCHES.map((swatch) => (
                <div
                  key={swatch.name}
                  style={{
                    border: '1px solid var(--border-hairline)',
                    borderRadius: 10,
                    padding: 10,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 8,
                      background: swatch.hex,
                      border: '1px solid var(--border-hairline)',
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 600 }}>{swatch.name}</div>
                    <div dir="ltr" style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', textAlign: 'right' }}>
                      {swatch.hex}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 100% Facebook Typography Specimen */}
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 10 }}>
              4. عيّنة الخط الرئيسي — مواصفات فيسبوك 100%
            </div>
            <div
              style={{
                border: '1px solid var(--border-hairline)',
                borderRadius: 12,
                padding: 14,
                background: 'var(--bg-elevated)',
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 600 }}>
                أحمد المصري · <span style={{ fontWeight: 400, color: 'var(--text-secondary)' }}>Segoe UI / Noto Sans Arabic</span>
              </div>
              <p style={{ fontSize: 15, lineHeight: 1.4667, margin: '8px 0 6px' }}>
                نموذج لنص المنشورات بمقاس 15px وارتفاع سطر 1.4667 مطابق تماماً لمعايير القراءة في فيسبوك لضمان أقصى راحة للعين في المنشورات الطويلة والتعليقات.
              </p>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                البيانات الوصفية والعدادات الرقمية (12px · tabular-nums) — 128,450 مشاهدة
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
