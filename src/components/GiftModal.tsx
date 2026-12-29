import React, { useMemo, useState } from 'react';
import { getGiftThemeMeta, type GiftCategory } from '../data/giftArtworks';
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

type FilterKey = 'all' | GiftCategory;

const FILTER_TABS: { id: FilterKey; label: string }[] = [
  { id: 'all', label: 'الكل (16)' },
  { id: 'supercars', label: 'سيارات خارقة' },
  { id: 'mythic', label: 'أساطير المستقبل' },
  { id: 'royal', label: 'ملكي ونادر' },
  { id: 'classic', label: 'كلاسيك فاخر' },
];

export const GiftModal: React.FC<GiftModalProps> = ({
  open,
  targetName,
  starsBalance,
  giftCatalog,
  onClose,
  onSendGift,
  onPreviewGift,
}) => {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [selectedId, setSelectedId] = useState<string>('gift-lamborghini-svj');

  const gifts = useMemo(
    () => (giftCatalog && giftCatalog.length > 0 ? giftCatalog : GIFT_CATALOG),
    [giftCatalog]
  );

  const visibleGifts = useMemo(() => {
    if (filter === 'all') return gifts;
    return gifts.filter((g) => getGiftThemeMeta(g.id).category === filter);
  }, [filter, gifts]);

  if (!open) return null;

  const selectedGift = gifts.find((g) => g.id === selectedId) || visibleGifts[0] || gifts[0];
  const selectedMeta = selectedGift ? getGiftThemeMeta(selectedGift.id) : null;
  const canAffordSelected = selectedGift ? starsBalance >= selectedGift.starsCost : false;
  const isSelectedSoldOut =
    selectedGift?.remaining !== undefined && selectedGift.remaining <= 0;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="خزنة هدايا إيجي غرام الفاخرة"
    >
      <div
        className="modal-card gift-vault-modal"
        style={{ maxWidth: 740 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <strong style={{ fontSize: 16 }}>خزنة هدايا 3D الفاخرة · إلى {targetName}</strong>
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
              <Star3D size={15} />
              <span className="tabular-nums" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                {starsBalance.toLocaleString('en-US')}
              </span>
              <span style={{ opacity: 0.6 }}>· اضغط على أي تحفة لمعاينة العرض السينمائي</span>
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="إغلاق">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="gift-vault-tabs" role="tablist" aria-label="فئات الهدايا">
          {FILTER_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={filter === t.id}
              className={`gift-vault-tab ${filter === t.id ? 'is-active' : ''}`}
              onClick={() => setFilter(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="modal-body" style={{ paddingTop: 12 }}>
          <div className="gifts-3d-modal-grid">
            {visibleGifts.map((gift) => {
              const meta = getGiftThemeMeta(gift.id);
              const affordable = starsBalance >= gift.starsCost;
              const soldOut = gift.remaining !== undefined && gift.remaining <= 0;
              const isSelected = selectedGift?.id === gift.id;

              return (
                <div
                  key={gift.id}
                  className={`gift-3d-card ${isSelected ? 'is-selected' : ''}`}
                  style={{ ['--gift-glow' as string]: meta.accentColor }}
                  onClick={() => setSelectedId(gift.id)}
                >
                  <div className="gift-3d-card-top">
                    <span className="gift-tier-pill">{meta.burstTag}</span>
                    {gift.totalEdition ? (
                      <span
                        className="gift-edition-badge tabular-nums"
                        dir="ltr"
                        style={{ unicodeBidi: 'isolate' }}
                      >
                        {gift.remaining ?? 0}/{gift.totalEdition}
                      </span>
                    ) : null}
                  </div>

                  <div
                    className="gift-3d-artwork-stage"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(gift.id);
                      onPreviewGift?.(gift);
                    }}
                    title="اضغط لمعاينة العرض السينمائي ثلاثي الأبعاد"
                    style={{ cursor: 'pointer' }}
                  >
                    <Gift3DArtwork
                      giftId={gift.id}
                      giftName={gift.name}
                      size={104}
                      animated
                      interactiveTilt
                    />
                  </div>

                  <div className="gift-3d-card-name">{gift.name}</div>

                  <button
                    type="button"
                    className="gift-price-btn"
                    disabled={!affordable || soldOut}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSendGift(gift.name, gift.starsCost, gift.id);
                      onClose();
                    }}
                  >
                    <Star3D size={14} />
                    <span className="tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                      {soldOut ? 'نفدت' : gift.starsCost.toLocaleString('en-US')}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {selectedGift && selectedMeta ? (
          <div className="gift-vault-footer">
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                {selectedGift.name}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                {selectedMeta.subtitle}
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
              {onPreviewGift ? (
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '8px 14px', fontSize: 12.5 }}
                  onClick={() => onPreviewGift(selectedGift)}
                >
                  معاينة 3D
                </button>
              ) : null}
              <button
                type="button"
                className="btn-primary"
                disabled={!canAffordSelected || isSelectedSoldOut}
                style={{
                  padding: '8px 16px',
                  fontSize: 13,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
                onClick={() => {
                  onSendGift(selectedGift.name, selectedGift.starsCost, selectedGift.id);
                  onClose();
                }}
              >
                <span>إرسال</span>
                <Star3D size={14} />
                <span className="tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                  {selectedGift.starsCost.toLocaleString('en-US')}
                </span>
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};
