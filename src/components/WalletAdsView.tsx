import React, { useMemo, useState } from 'react';
import {
  FEATURED_SIGNATURE_GIFT_IDS,
  GIFT_CATEGORY_TABS,
  getGiftThemeMeta,
  MASTER_GIFT_CATALOG_66,
  type GiftFilterTab,
} from '../data/giftArtworks';
import type {
  GiftItem,
  LedgerEntry,
  PaymentOrderItem,
  PaymentProvider,
  PayoutRail,
  PayoutRequestItem,
} from '../types/social';
import { Gift3DArtwork, Star3D } from './Gift3DVisual';
import { ChartBarIcon, ShieldCheckIcon, WalletIcon } from './Icons';

export type StarPackId = 'stars_250' | 'stars_1000' | 'stars_2500';

interface WalletAdsViewProps {
  viewerUsd: number;
  creatorUsd: number;
  starsBalance: number;
  ledger: LedgerEntry[];
  giftCatalog?: GiftItem[];
  payoutRequests?: PayoutRequestItem[];
  paymentOrders?: PaymentOrderItem[];
  isCloudSession?: boolean;
  usdToEgpRate?: number;
  onConvertViewerToStars: () => void;
  onTopUpStars: (
    packId: StarPackId,
    amount: number,
    priceLabel: string,
    provider: PaymentProvider
  ) => void;
  onSendSelfShowcaseGift: (giftName: string, starsCost: number, giftId?: string) => void;
  onSubmitPayout?: (payload: {
    sourceBucket: 'viewer_usd' | 'creator_usd';
    amountUsd: number;
    payoutRail: PayoutRail;
    payoutDestination: string;
    kycFullName: string;
    kycDocumentLast4: string;
  }) => Promise<void> | void;
  onOpenAdsManager: () => void;
  onPreviewGift?: (gift: GiftItem) => void;
}

const STAR_PACKS: {
  id: StarPackId;
  storeProductId: string;
  stars: number;
  usdLabel: string;
}[] = [
  { id: 'stars_250', storeProductId: 'com.egygram.stars.250', stars: 250, usdLabel: '$4.99' },
  { id: 'stars_1000', storeProductId: 'com.egygram.stars.1000', stars: 1000, usdLabel: '$17.99' },
  { id: 'stars_2500', storeProductId: 'com.egygram.stars.2500', stars: 2500, usdLabel: '$39.99' },
];

const RAIL_LABELS: Record<PayoutRail, string> = {
  instapay: 'إنستاباي (InstaPay)',
  bank_transfer: 'تحويل بنكي (IBAN)',
  kashier_wallet: 'محفظة إلكترونية (فودافون / اتصالات / أورنج كاش)',
  paypal: 'تحويل دولي إلكتروني',
};

function formatUsdSmart(val: number): string {
  if (val <= 0) return '0.00';
  if (val < 0.01) return val.toFixed(5).replace(/0+$/, '');
  return val.toFixed(2);
}

export const WalletAdsView: React.FC<WalletAdsViewProps> = ({
  viewerUsd,
  creatorUsd,
  starsBalance,
  ledger,
  giftCatalog,
  payoutRequests = [],
  paymentOrders = [],
  isCloudSession: _isCloudSession = false,
  usdToEgpRate: _usdToEgpRate = 50,
  onConvertViewerToStars,
  onTopUpStars,
  onSendSelfShowcaseGift,
  onSubmitPayout,
  onOpenAdsManager,
  onPreviewGift,
}) => {
  const [sourceBucket, setSourceBucket] = useState<'viewer_usd' | 'creator_usd'>('viewer_usd');
  const [payoutAmount, setPayoutAmount] = useState('10');
  const [payoutRail, setPayoutRail] = useState<PayoutRail>('instapay');
  const [payoutDest, setPayoutDest] = useState('');
  const [kycName, setKycName] = useState('');
  const [kycLast4, setKycLast4] = useState('');
  const [submittingPayout, setSubmittingPayout] = useState(false);

  const [giftFilter, setGiftFilter] = useState<GiftFilterTab>('featured');
  const [giftSearch, setGiftSearch] = useState('');

  const gifts = useMemo(() => {
    const map = new Map<string, GiftItem>();
    for (const g of MASTER_GIFT_CATALOG_66) map.set(g.id, g);
    for (const g of giftCatalog || []) {
      if (map.has(g.id)) map.set(g.id, { ...map.get(g.id)!, ...g });
    }
    return Array.from(map.values()).sort((a, b) => a.starsCost - b.starsCost);
  }, [giftCatalog]);

  const visibleGifts = useMemo(() => {
    const q = giftSearch.trim().toLowerCase();
    return gifts.filter((g) => {
      const meta = getGiftThemeMeta(g.id);
      if (q) return g.name.toLowerCase().includes(q) || meta.subtitle.toLowerCase().includes(q);
      if (giftFilter === 'featured') return FEATURED_SIGNATURE_GIFT_IDS.has(g.id);
      if (giftFilter !== 'all' && meta.category !== giftFilter) return false;
      return true;
    });
  }, [giftFilter, giftSearch, gifts]);

  const handlePayoutForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSubmitPayout) return;
    const amountUsd = Number(payoutAmount);
    if (!Number.isFinite(amountUsd) || amountUsd < 10 || !payoutDest.trim() || !kycName.trim()) {
      return;
    }
    setSubmittingPayout(true);
    await onSubmitPayout({
      sourceBucket,
      amountUsd,
      payoutRail,
      payoutDestination: payoutDest.trim(),
      kycFullName: kycName.trim(),
      kycDocumentLast4: kycLast4.trim(),
    });
    setSubmittingPayout(false);
    setPayoutDest('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Balances Grid */}
      <div className="wallet-grid">
        <div className="metric-card">
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
            مكافآت التصفح والتفاعل البشري الموثّق
          </div>
          <div className="metric-value tabular-nums" style={{ color: 'var(--accent-green)' }}>
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>${formatUsdSmart(viewerUsd)}</span>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12 }}>
            حوّل أرباح تفاعلك إلى نجوم واحصل على رصيد إضافي فوري داخل المنصة لإهداء المبدعين وفتح المحتوى الحصري
          </div>
          <button
            type="button"
            className="btn-primary"
            style={{ width: '100%' }}
            onClick={onConvertViewerToStars}
            disabled={viewerUsd < 1}
          >
            تحويل ${viewerUsd.toFixed(2)} إلى {Math.round(viewerUsd * 120)} ★ (+20% رصيد إضافي)
          </button>
        </div>

        <div className="metric-card">
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
            رصيد النجوم 3D وعوائد المبدع والصفحات
          </div>
          <div
            className="metric-value tabular-nums"
            style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}
          >
            <span
              style={{
                color: 'var(--text-primary)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
              }}
            >
              <Star3D size={24} />
              <span>{starsBalance.toLocaleString('en-US')}</span>
            </span>
            <span style={{ fontSize: 16, color: 'var(--text-secondary)' }}>|</span>
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              ${formatUsdSmart(creatorUsd)}
            </span>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
              عوائد الصفحات والريلز
            </span>
          </div>

          <div style={{ marginTop: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>
              شحن النجوم يتم حصراً عبر تطبيق إيجي غرام على{' '}
              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>Apple App Store</span> و{' '}
              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>Google Play</span>:
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {STAR_PACKS.map((pack) => (
                <button
                  key={pack.id}
                  type="button"
                  className="btn-gold"
                  onClick={() => onTopUpStars(pack.id, pack.stars, pack.usdLabel, 'paypal')}
                >
                  <Star3D size={15} />
                  <span>
                    {pack.stars.toLocaleString('en-US')} ★ (
                    <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{pack.usdLabel}</span>)
                  </span>
                </button>
              ))}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 8, lineHeight: 1.5 }}>
              جميع مشتريات النجوم وترويج المنشورات والفيديوهات محمية بآلية الشراء داخل التطبيق (<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>In-App Purchase</span>) عبر Apple و Google فقط.
            </div>
          </div>
        </div>
      </div>

      {/* Smart Ads Manager Callout (Confidential Pricing Engine kept Admin-only) */}
      <div className="metric-card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>
              مدير الإعلانات الذكي (6 أهداف تسويقية احترافية)
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              أطلق حملات تحويلات، زيارات، رسائل مباشرة، تجميع عملاء (Leads)، أو تثبيت تطبيقات مع استهداف جغرافي وديموغرافي متقدم وجودة وصول عالية.
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 12,
                fontWeight: 600,
                color: 'var(--accent-green)',
                background: 'var(--accent-green-soft)',
                padding: '6px 12px',
                borderRadius: 999,
              }}
            >
              <ShieldCheckIcon size={15} />
              وصول موثوق للحملات
            </span>
            <button type="button" className="btn-primary" onClick={onOpenAdsManager}>
              <ChartBarIcon size={16} />
              <span>فتح مدير الإعلانات الذكي</span>
            </button>
          </div>
        </div>
      </div>

      {/* Curated Monochrome 3D Gifts Store (66 Gifts) */}
      <div className="metric-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Star3D size={19} />
            <strong style={{ fontSize: 15 }}>متجر الهدايا والمقتنيات 3D ({gifts.length})</strong>
          </div>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            اضغط على أي هدية لمعاينة الدخول والانفجارات 3D
          </span>
        </div>

        <input
          type="search"
          className="form-input"
          placeholder="ابحث بين 71 هدية متحركة (عنقاء، زمردة، قصر، فيراري، لامبورجيني، أسد، تنين...)"
          value={giftSearch}
          onChange={(e) => setGiftSearch(e.target.value)}
          style={{ marginBottom: 10, height: 38, fontSize: 13 }}
        />

        <div className="gift-vault-tabs" style={{ padding: '0 0 12px' }}>
          {GIFT_CATEGORY_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`gift-vault-tab ${giftFilter === t.id ? 'is-active' : ''}`}
              onClick={() => setGiftFilter(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="gifts-3d-modal-grid">
          {visibleGifts.map((gift) => {
            const soldOut = gift.remaining !== undefined && gift.remaining <= 0;
            return (
              <div key={gift.id} className="gift-3d-card">
                <div
                  className="gift-3d-artwork-stage"
                  onClick={() => onPreviewGift?.(gift)}
                  title="اضغط لمعاينة الحركة"
                  style={{ cursor: onPreviewGift ? 'pointer' : 'default' }}
                >
                  {gift.totalEdition ? (
                    <span className="gift-edition-overlay tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                      {gift.remaining ?? 0}/{gift.totalEdition}
                    </span>
                  ) : null}
                  <Gift3DArtwork
                    giftId={gift.id}
                    giftName={gift.name}
                    fillCard
                    interactiveTilt
                  />
                </div>

                <div className="gift-3d-card-name">{gift.name}</div>

                <button
                  type="button"
                  className="gift-price-btn"
                  disabled={soldOut}
                  onClick={() => onSendSelfShowcaseGift(gift.name, gift.starsCost, gift.id)}
                >
                  <Star3D size={15} />
                  <span className="tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    {soldOut ? 'نفدت' : gift.starsCost.toLocaleString('en-US')}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* KYC & Payout Requests */}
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
          <div style={{ fontSize: 15, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <WalletIcon size={18} />
            <span>سحب الأرباح وتوثيق الهوية (KYC Payouts)</span>
          </div>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            الحد الأدنى للسحب <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>$10.00</span>
          </span>
        </div>

        <form onSubmit={(e) => { void handlePayoutForm(e); }} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>المصدر</label>
              <select
                className="form-input"
                value={sourceBucket}
                onChange={(e) => setSourceBucket(e.target.value as 'viewer_usd' | 'creator_usd')}
              >
                <option value="viewer_usd">مكافآت التصفح (${formatUsdSmart(viewerUsd)})</option>
                <option value="creator_usd">أرباح المبدع والصفحات (${formatUsdSmart(creatorUsd)})</option>
              </select>
            </div>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>المبلغ (USD)</label>
              <input
                type="text"
                inputMode="decimal"
                className="form-input tabular-nums"
                dir="ltr"
                lang="en"
                style={{ textAlign: 'left' }}
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                required
              />
            </div>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>وسيلة الاستلام</label>
              <select
                className="form-input"
                value={payoutRail}
                onChange={(e) => setPayoutRail(e.target.value as PayoutRail)}
              >
                {(Object.keys(RAIL_LABELS) as PayoutRail[]).map((rail) => (
                  <option key={rail} value={rail}>
                    {RAIL_LABELS[rail]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>حساب / رقم الاستلام</label>
              <input
                type="text"
                className="form-input"
                dir="ltr"
                placeholder="email@paypal.com / 010xxxxxxx"
                value={payoutDest}
                onChange={(e) => setPayoutDest(e.target.value)}
                required
              />
            </div>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>الاسم الكامل المطابق للهوية (KYC)</label>
              <input
                type="text"
                className="form-input"
                placeholder="الاسم الثلاثي"
                value={kycName}
                onChange={(e) => setKycName(e.target.value)}
                required
              />
            </div>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>آخر 4 أرقام من الهوية / الجواز</label>
              <input
                type="text"
                className="form-input tabular-nums"
                dir="ltr"
                maxLength={4}
                pattern="[0-9A-Za-z]{4}"
                placeholder="1234"
                value={kycLast4}
                onChange={(e) => setKycLast4(e.target.value)}
                required
              />
            </div>
          </div>

          <button type="submit" className="btn-primary" disabled={submittingPayout} style={{ alignSelf: 'flex-start' }}>
            {submittingPayout ? 'جاري تسجيل الطلب...' : 'تقديم طلب سحب وتوثيق KYC'}
          </button>
        </form>

        {(payoutRequests.length > 0 || paymentOrders.length > 0) && (
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {payoutRequests.map((pr) => (
              <div key={pr.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                <span>
                  سحب <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>${pr.amountUsd.toFixed(2)}</span> · {RAIL_LABELS[pr.payoutRail]}
                </span>
                <span style={{ fontWeight: 700, color: 'var(--accent-blue)' }}>
                  {pr.status} · KYC: {pr.kycStatus}
                </span>
              </div>
            ))}
            {paymentOrders.slice(0, 4).map((po) => (
              <div key={po.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                <span>
                  طلب شحن {po.starsAmount > 0 ? `${po.starsAmount} ★` : ''} عبر{' '}
                  <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{po.provider.toUpperCase()}</span> (
                  <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{po.amountLabel}</span>)
                </span>
                <span style={{ fontWeight: 600 }}>
                  {po.status} · {po.createdAt}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Double-Entry Ledger History */}
      <div className="metric-card">
        <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>سجل الحركات المالية الموثّق</div>
        {ledger.length === 0 ? (
          <div className="eg-empty-state" style={{ padding: '18px 12px' }}>
            <strong className="eg-empty-title" style={{ fontSize: 14 }}>لا توجد حركات مالية مسجّلة بعد</strong>
            <span className="eg-empty-en" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              No ledger entries yet — top up Stars or earn rewards to see your verified history.
            </span>
          </div>
        ) : (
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
        )}
      </div>
    </div>
  );
};
