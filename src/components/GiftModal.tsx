import React from 'react';
import { GIFT_CATALOG } from '../data/mockData';
import type { GiftItem } from '../types/social';
import { Gift3DArtwork, Star3D } from './Gift3DVisual';
import { CloseIcon } from './Icons';

interface GiftModalProps {
  open: boolean;
  targetName: string;
  starsBalance: number;
  giftCatalog?: GiftItem[];
  onClose: () => void;
  onSendGift: (giftName: string, starsCost: number, giftId?: string) => void;
}

export const GiftModal: React.FC<GiftModalProps> = ({
  open,
  targetName,
  starsBalance,
  giftCatalog,
  onClose,
  onSendGift,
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
        style={{ maxWidth: 640 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <strong style={{ fontSize: 16 }}>إرسال هدية 3D إلى {targetName}</strong>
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
              const isAnimated = gift.tier === 'limited' || gift.tier === 'premium';
              return (
                <div
                  key={gift.id}
                  className={`gift-3d-card ${isAnimated ? 'is-premium-card' : ''}`}
                >
                  <div className="gift-3d-card-top">
                    <span className={`gift-tier-pill tier-${gift.tier}`}>
                      {gift.tier === 'premium'
                        ? 'أسطوري متحرك'
                        : gift.tier === 'limited'
                          ? 'إصدار محدود 3D'
                          : 'كلاسيكي 3D'}
                    </span>
                    {gift.totalEdition ? (
                      <span className="gift-edition-badge tabular-nums">
                        {gift.remaining ?? 0}/{gift.totalEdition}
                      </span>
                    ) : null}
                  </div>

                  <div className="gift-3d-artwork-stage">
                    <Gift3DArtwork
                      giftId={gift.id}
                      giftName={gift.name}
                      size={74}
                      animated={isAnimated}
                    />
                  </div>

                  <div className="gift-3d-card-name">{gift.name}</div>
                  <div className="gift-3d-card-sub">
                    {gift.totalEdition
                      ? 'تحفة رقمية مرقمة تُعرض على بروفايل المستلم'
                      : 'دعم فوري يرفع ترتيب المحتوى ويُضاف لمحفظة المبدع'}
                  </div>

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
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
