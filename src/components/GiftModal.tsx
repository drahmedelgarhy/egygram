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
        style={{ maxWidth: 680 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <strong style={{ fontSize: 16 }}>إرسال هدية إلى {targetName}</strong>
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
              <span>رصيدك:</span>
              <Star3D size={15} />
              <span className="tabular-nums" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                {starsBalance.toLocaleString('en-US')}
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
              return (
                <div key={gift.id} className="gift-3d-card">
                  <div className="gift-3d-card-top">
                    {gift.totalEdition ? (
                      <span className="gift-edition-badge tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                        {gift.remaining ?? 0}/{gift.totalEdition}
                      </span>
                    ) : (
                      <span />
                    )}
                  </div>

                  <div
                    className="gift-3d-artwork-stage"
                    onClick={() => onPreviewGift?.(gift)}
                    title={onPreviewGift ? 'اضغط لمعاينة الحركة' : undefined}
                    style={{ cursor: onPreviewGift ? 'pointer' : 'default' }}
                  >
                    <Gift3DArtwork
                      giftId={gift.id}
                      giftName={gift.name}
                      size={88}
                      animated
                    />
                  </div>

                  <div className="gift-3d-card-name">{gift.name}</div>

                  <button
                    type="button"
                    className="gift-price-btn"
                    disabled={!affordable || soldOut}
                    onClick={() => {
                      onSendGift(gift.name, gift.starsCost, gift.id);
                      onClose();
                    }}
                  >
                    <Star3D size={14} />
                    <span className="tabular-nums">
                      {soldOut ? 'نفدت' : gift.starsCost.toLocaleString('en-US')}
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
