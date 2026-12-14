import React from 'react';
import { GIFT_CATALOG } from '../data/mockData';
import { CloseIcon, GiftIcon, StarIcon } from './Icons';

interface GiftModalProps {
  open: boolean;
  targetName: string;
  starsBalance: number;
  onClose: () => void;
  onSendGift: (giftName: string, starsCost: number) => void;
}

export const GiftModal: React.FC<GiftModalProps> = ({
  open,
  targetName,
  starsBalance,
  onClose,
  onSendGift,
}) => {
  if (!open) return null;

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
          {GIFT_CATALOG.map((gift) => {
            const affordable = starsBalance >= gift.starsCost;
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
                    {gift.remaining
                      ? `إصدار محدود · متبقي ${gift.remaining}/${gift.totalEdition}`
                      : 'دعم فوري بالنجوم يظهر على ملف المستلم'}
                  </div>
                </div>
                <button
                  className="btn-gold"
                  disabled={!affordable}
                  onClick={() => {
                    onSendGift(gift.name, gift.starsCost);
                    onClose();
                  }}
                >
                  <StarIcon size={13} />
                  <span className="tabular-nums">{gift.starsCost}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
