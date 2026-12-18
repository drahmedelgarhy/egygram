import React from 'react';
import { getGiftThemeMeta } from '../data/giftArtworks';
import { GIFT_CATALOG } from '../data/mockData';
import type { GiftItem } from '../types/social';
import { Gift3DArtwork, Star3D } from './Gift3DVisual';
import { CloseIcon, SparklesIcon } from './Icons';

interface GiftModalProps {
  open: boolean;
  targetName: string;
  starsBalance: number;
  giftCatalog?: GiftItem[];
  onClose: () => void;
  onSendGift: (giftName: string, starsCost: number, giftId?: string) => void;
  onPreviewGift?: (gift: GiftItem) => void;
}

export const GiftModal: React.FC<GiftModalProps> = ({
  open,
  targetName,
  starsBalance,
  giftCatalog,
  onClose,
  onSendGift,
  onPreviewGift,
}) => {
  if (!open) return null;
  const gifts = giftCatalog && giftCatalog.length > 0 ? giftCatalog : GIFT_CATALOG;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="إرسال هدية بالنجوم"
    >
      <div
        className="modal-card"
        style={{ maxWidth: 660 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <strong style={{ fontSize: 16 }}>إرسال هدية تفاعلية إلى {targetName}</strong>
            <div
              style={{
                fontSize: 12,
                color: 'var(--text-secondary)',
                marginTop: 4,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span>رصيدك المتاح:</span>
              <Star3D size={16} />
              <span
                style={{ color: 'var(--accent-gold)', fontWeight: 700 }}
                className="tabular-nums"
              >
                {starsBalance.toLocaleString('en-US')} ★
              </span>
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="إغلاق">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div className="gifts-3d-modal-grid">
            {gifts.map((gift) => {
              const affordable = starsBalance >= gift.starsCost;
              const soldOut = gift.remaining !== undefined && gift.remaining <= 0;
              const meta = getGiftThemeMeta(gift.id || gift.name);
              const isPremium = gift.tier === 'limited' || gift.tier === 'premium';
              return (
                <div
                  key={gift.id}
                  className={`gift-3d-card ${isPremium ? 'is-premium-card' : ''}`}
                  style={{ ['--card-accent' as string]: meta.accent }}
                >
                  <div className="gift-3d-card-top">
                    <span className={`gift-tier-pill tier-${gift.tier}`}>
                      {gift.tier === 'premium'
                        ? 'أسطوري متحرك'
                        : gift.tier === 'limited'
                          ? 'إصدار محدود'
                          : 'تفاعلي'}
                    </span>
                    {gift.totalEdition ? (
                      <span className="gift-edition-badge tabular-nums">
                        {gift.remaining ?? 0}/{gift.totalEdition}
                      </span>
                    ) : (
                      <span className="gift-edition-badge">{meta.badgeText}</span>
                    )}
                  </div>

                  <div
                    className="gift-3d-artwork-stage"
                    onClick={() => onPreviewGift?.(gift)}
                    title="اضغط لمعاينة التفاعل الحركي"
                    style={{ cursor: onPreviewGift ? 'pointer' : 'default' }}
                  >
                    <Gift3DArtwork
                      giftId={gift.id}
                      giftName={gift.name}
                      size={78}
                      animated
                    />
                  </div>

                  <div className="gift-3d-card-name">{gift.name}</div>
                  <div className="gift-3d-card-sub">
                    {gift.totalEdition
                      ? 'تحفة مرقمة تُعرض على البروفايل وتُطلق عرضاً تفاعلياً فور الإرسال'
                      : 'هدية متحركة فورية تُظهر احتفالاً حياً للمُستلم وتدعم حسابه'}
                  </div>

                  <div style={{ display: 'flex', gap: 6, marginTop: 'auto' }}>
                    {onPreviewGift && (
                      <button
                        type="button"
                        className="btn-secondary gift-preview-mini-btn"
                        onClick={() => onPreviewGift(gift)}
                        aria-label={`معاينة ${gift.name}`}
                        title="معاينة التفاعل"
                      >
                        <SparklesIcon size={14} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-gold gift-3d-send-btn"
                      disabled={!affordable || soldOut}
                      onClick={() => {
                        onSendGift(gift.name, gift.starsCost, gift.id);
                        onClose();
                      }}
                    >
                      <Star3D size={15} />
                      <span className="tabular-nums">
                        {soldOut ? 'نفدت الكمية' : `${gift.starsCost.toLocaleString('en-US')} ★`}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
