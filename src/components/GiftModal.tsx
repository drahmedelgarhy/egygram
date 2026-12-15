import React from 'react';
import { GIFT_CATALOG } from '../data/mockData';
import type { GiftItem } from '../types/social';
import { CloseIcon, GiftIcon, StarIcon } from './Icons';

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
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="إرسال هدية بالنجوم">
      <div className="modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <strong style={{ fontSize: 16 }}>إرسال هدية إلى {targetName}</strong>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              رصيدك المتاح:{' '}
              <span style={{ color: 'var(--accent-gold)', fontWeight: 700 }} className="tabular-nums">
                {starsBalance.toLocaleString('en-US')} ★
              </span>
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="إغلاق">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {gifts.map((gift) => {
            const affordable = starsBalance >= gift.starsCost;
            const soldOut = gift.remaining !== undefined && gift.remaining <= 0;
            return (
              <div
                key={gift.id}
                style={{
                  border: '1px solid var(--border-hairline)',
                  borderRadius: 12,
                  padding: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <GiftIcon size={16} />
                    <span>{gift.name}</span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {gift.totalEdition
                      ? `إصدار محدود · متبقي ${gift.remaining ?? 0}/${gift.totalEdition}`
                      : 'دعم فوري بالنجوم يظهر على ملف المستلم'}
                  </div>
                </div>
                <button
                  className="btn-gold"
                  disabled={!affordable || soldOut}
                  onClick={() => {
                    onSendGift(gift.name, gift.starsCost, gift.id);
                    onClose();
                  }}
                >
                  <StarIcon size={13} />
                  <span className="tabular-nums">{soldOut ? 'نفدت' : gift.starsCost}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
