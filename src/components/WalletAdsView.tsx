import React, { useState } from 'react';
import { GIFT_CATALOG } from '../data/mockData';
import type { LedgerEntry } from '../types/social';
import { ChartBarIcon, GiftIcon, ShieldCheckIcon, StarIcon } from './Icons';

interface WalletAdsViewProps {
  viewerUsd: number;
  creatorUsd: number;
  starsBalance: number;
  ledger: LedgerEntry[];
  onConvertViewerToStars: () => void;
  onTopUpStars: (amount: number, priceLabel: string) => void;
  onSendSelfShowcaseGift: (giftName: string, starsCost: number) => void;
  onOpenAdsManager: () => void;
}

export const WalletAdsView: React.FC<WalletAdsViewProps> = ({
  viewerUsd,
  creatorUsd,
  starsBalance,
  ledger,
  onConvertViewerToStars,
  onTopUpStars,
  onSendSelfShowcaseGift,
  onOpenAdsManager,
}) => {
  const [adBudget, setAdBudget] = useState(250);

  const creatorPool = +(adBudget * 0.5).toFixed(2);
  const viewerPool = +(adBudget * 0.15).toFixed(2);
  const platformPool = +(adBudget * 0.35).toFixed(2);
  const estimatedHumanViews = Math.round(adBudget * 420);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Balances Grid */}
      <div className="wallet-grid">
        <div className="metric-card">
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
            أرباحك من تصفح الإعلانات (15% للمتصفح)
          </div>
          <div className="metric-value tabular-nums" style={{ color: 'var(--accent-green)' }}>
            ${viewerUsd.toFixed(2)}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12 }}>
            حوّل أرباح المشاهدات إلى نجوم واحصل على +20% رصيد إضافي فوراً داخل المنصة
          </div>
          <button
            className="btn-primary"
            style={{ width: '100%' }}
            onClick={onConvertViewerToStars}
            disabled={viewerUsd < 1}
          >
            تحويل ${viewerUsd.toFixed(2)} إلى {Math.round(viewerUsd * 120)} ★ (+20% بونص)
          </button>
        </div>

        <div className="metric-card">
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
            رصيد النجوم وأرباح صناع المحتوى (50%–55%)
          </div>
          <div
            className="metric-value tabular-nums"
            style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}
          >
            <span style={{ color: 'var(--accent-gold)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <StarIcon size={22} /> {starsBalance.toLocaleString('en-US')}
            </span>
            <span style={{ fontSize: 16, color: 'var(--text-secondary)' }}>|</span>
            <span>${creatorUsd.toFixed(2)} عوائد صفحات وفيديوهات</span>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            <button className="btn-gold" onClick={() => onTopUpStars(250, '$4.99')}>
              شحن 250 ★ ($4.99)
            </button>
            <button className="btn-gold" onClick={() => onTopUpStars(1000, '$17.99')}>
              شحن 1,000 ★ ($17.99)
            </button>
          </div>
        </div>
      </div>

      {/* Interactive 3-Way Ad Campaign & Anti-Bot Simulator */}
      <div className="metric-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            marginBottom: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>محرك الإعلانات الذكي وحاسبة تقاسم الأرباح</div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              حرّك ميزانية الحملة الإعلانية لمعاينة التوزيع الآلي بين صانع المحتوى والمتصفح والمنصة
            </div>
          </div>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--accent-green)',
              background: 'var(--accent-green-soft)',
              padding: '5px 10px',
              borderRadius: 999,
            }}
          >
            <ShieldCheckIcon size={15} />
            حماية Anti-Bot نشطة
          </span>
        </div>

        <div style={{ marginBottom: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 600, marginBottom: 6 }}>
            <span>ميزانية الحملة المختارة:</span>
            <span className="tabular-nums">${adBudget} · وصول متوقع: {estimatedHumanViews.toLocaleString('en-US')} مشاهدة بشرية موثّقة</span>
          </div>
          <input
            type="range"
            min={50}
            max={2000}
            step={50}
            value={adBudget}
            onChange={(e) => setAdBudget(Number(e.target.value))}
            style={{ width: '100%', accentColor: '#0095F6' }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
          <div style={{ padding: 12, borderRadius: 10, background: 'var(--bg-elevated)' }}>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>حصة صناع المحتوى (50%)</div>
            <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }} className="tabular-nums">
              ${creatorPool}
            </div>
          </div>
          <div style={{ padding: 12, borderRadius: 10, background: 'var(--accent-green-soft)' }}>
            <div style={{ fontSize: 12, color: 'var(--accent-green)', fontWeight: 600 }}>مكافآت المتصفحين (15%)</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--accent-green)', marginTop: 4 }} className="tabular-nums">
              ${viewerPool}
            </div>
          </div>
          <div style={{ padding: 12, borderRadius: 10, background: 'var(--bg-elevated)' }}>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>صافي عائد المنصة (35%)</div>
            <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }} className="tabular-nums">
              ${platformPool}
            </div>
          </div>
        </div>

        <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="btn-primary" onClick={onOpenAdsManager}>
            <ChartBarIcon size={16} />
            <span>فتح مدير الحملات الإعلانية الاحترافي (Ads Manager)</span>
          </button>
        </div>
      </div>

      {/* Collectible Gifts Catalog */}
      <div className="metric-card">
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>
          متجر الهدايا والمقتنيات النادرة (مثل تليجرام)
        </div>
        <div className="gifts-catalog">
          {GIFT_CATALOG.map((gift) => (
            <div key={gift.id} className="gift-tile">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 700, fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <GiftIcon size={16} />
                  {gift.name}
                </span>
                <span style={{ color: 'var(--accent-gold)', fontWeight: 700 }} className="tabular-nums">
                  {gift.starsCost} ★
                </span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                {gift.remaining
                  ? `متبقي ${gift.remaining} من أصل ${gift.totalEdition} نسخة نادرة`
                  : 'هدية رقمية فورية للمنشورات والريلز والدردشة'}
              </div>
              <button
                className="btn-secondary"
                style={{ fontSize: 12, padding: '6px 10px' }}
                onClick={() => onSendSelfShowcaseGift(gift.name, gift.starsCost)}
              >
                اقتناء أو إهداء ({gift.starsCost} ★)
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Double-Entry Ledger History */}
      <div className="metric-card">
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>سجل الحركات المالية الموثّق</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {ledger.map((row) => (
            <div
              key={row.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '9px 0',
                borderBottom: '1px solid var(--border-subtle)',
                gap: 10,
              }}
            >
              <div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{row.title}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {row.source} · {row.timeAgo}
                </div>
              </div>
              <div
                className="tabular-nums"
                style={{
                  fontWeight: 700,
                  fontSize: 14,
                  color: row.isPositive ? 'var(--accent-green)' : 'var(--text-primary)',
                }}
              >
                {row.amountLabel}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
