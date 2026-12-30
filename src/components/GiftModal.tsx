import React, { useMemo, useState } from 'react';
import {
  FEATURED_SIGNATURE_GIFT_IDS,
  GIFT_CATEGORY_TABS,
  getGiftThemeMeta,
  MASTER_GIFT_CATALOG_66,
  type GiftFilterTab,
} from '../data/giftArtworks';
import type { GiftItem } from '../types/social';
import { Gift3DArtwork, Star3D } from './Gift3DVisual';
import { CloseIcon, SearchIcon } from './Icons';

interface GiftModalProps {
  open: boolean;
  targetName: string;
  starsBalance: number;
  giftCatalog?: GiftItem[];
  onClose: () => void;
  onSendGift: (giftName: string, starsCost: number, giftId?: string) => void;
  onPreviewGift?: (gift: GiftItem) => void;
}

type FilterKey = GiftFilterTab;

export const GiftModal: React.FC<GiftModalProps> = ({
  open,
  targetName,
  starsBalance,
  giftCatalog,
  onClose,
  onSendGift,
  onPreviewGift,
}) => {
  const [filter, setFilter] = useState<FilterKey>('featured');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>('gift-mythic-phoenix');

  const gifts = useMemo(() => {
    const map = new Map<string, GiftItem>();
    for (const g of MASTER_GIFT_CATALOG_66) map.set(g.id, g);
    for (const g of giftCatalog || []) {
      if (map.has(g.id)) {
        map.set(g.id, { ...map.get(g.id)!, ...g });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.starsCost - b.starsCost);
  }, [giftCatalog]);

  const visibleGifts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return gifts.filter((g) => {
      const meta = getGiftThemeMeta(g.id);
      if (q) {
        return (
          g.name.toLowerCase().includes(q) ||
          meta.subtitle.toLowerCase().includes(q) ||
          meta.burstTag.toLowerCase().includes(q)
        );
      }
      if (filter === 'featured') return FEATURED_SIGNATURE_GIFT_IDS.has(g.id);
      if (filter !== 'all' && meta.category !== filter) return false;
      return true;
    });
  }, [filter, gifts, query]);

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
        style={{ maxWidth: 800 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <strong style={{ fontSize: 16 }}>خزنة الهدايا 3D ({gifts.length}) · إلى {targetName}</strong>
            <div
              style={{
                fontSize: 12,
                color: 'var(--text-secondary)',
                marginTop: 4,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                flexWrap: 'wrap',
              }}
            >
              <span>رصيدك المتاح:</span>
              <Star3D size={15} />
              <span className="tabular-nums" style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                {starsBalance.toLocaleString('en-US')}
              </span>
              <span style={{ opacity: 0.6 }}>· اضغط على أي هدية لمعاينة الدخول والانفجارات 3D</span>
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="إغلاق">
            <CloseIcon size={20} />
          </button>
        </div>

        <div style={{ padding: '10px 18px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ position: 'relative' }}>
            <span
              style={{
                position: 'absolute',
                insetInlineStart: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
                display: 'inline-flex',
              }}
            >
              <SearchIcon size={15} />
            </span>
            <input
              type="search"
              className="form-input"
              placeholder="ابحث بين 71 هدية متحركة (عنقاء، زمردة، قصر، لامبورجيني، أسد، جعران...)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ paddingInlineStart: 36, height: 38, fontSize: 13 }}
            />
          </div>

          <div className="gift-vault-tabs" style={{ padding: 0 }} role="tablist" aria-label="فئات الهدايا">
            {GIFT_CATEGORY_TABS.map((t) => (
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
        </div>

        <div className="modal-body" style={{ paddingTop: 12, maxHeight: '56vh', overflowY: 'auto' }}>
          <div className="gifts-3d-modal-grid">
            {visibleGifts.map((gift) => {
              const affordable = starsBalance >= gift.starsCost;
              const soldOut = gift.remaining !== undefined && gift.remaining <= 0;
              const isSelected = selectedGift?.id === gift.id;

              return (
                <div
                  key={gift.id}
                  className={`gift-3d-card ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => setSelectedId(gift.id)}
                >
                  <div
                    className="gift-3d-artwork-stage"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(gift.id);
                      onPreviewGift?.(gift);
                    }}
                    title="اضغط لمعاينة الدخول والانفجارات 3D"
                    style={{ cursor: 'pointer' }}
                  >
                    {gift.totalEdition ? (
                      <span
                        className="gift-edition-overlay tabular-nums"
                        dir="ltr"
                        style={{ unicodeBidi: 'isolate' }}
                      >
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
                    disabled={!affordable || soldOut}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSendGift(gift.name, gift.starsCost, gift.id);
                      onClose();
                    }}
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

        {selectedGift && selectedMeta ? (
          <div className="gift-vault-footer">
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                {selectedGift.name} · {selectedMeta.burstTag}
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
