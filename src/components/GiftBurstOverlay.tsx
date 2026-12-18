import React, { useEffect } from 'react';
import { getGiftThemeMeta } from '../data/giftArtworks';
import { Gift3DArtwork, Star3D } from './Gift3DVisual';
import { CloseIcon } from './Icons';

export interface ActiveGiftBurst {
  burstKey: number;
  giftId?: string;
  giftName: string;
  starsCost: number;
  senderName: string;
  targetName: string;
  combo: number;
  isPreviewOnly?: boolean;
}

interface GiftBurstOverlayProps {
  burst: ActiveGiftBurst | null;
  starsBalance: number;
  onClose: () => void;
  onComboResend?: (burst: ActiveGiftBurst) => void;
  onReplayPreview?: () => void;
}

const BURST_PARTICLES = [
  { x: '-118px', y: '-128px', delay: '0s', size: 6 },
  { x: '112px', y: '-118px', delay: '0.06s', size: 5 },
  { x: '-142px', y: '-30px', delay: '0.1s', size: 5 },
  { x: '144px', y: '-34px', delay: '0.08s', size: 6 },
  { x: '-90px', y: '88px', delay: '0.12s', size: 5 },
  { x: '96px', y: '96px', delay: '0.04s', size: 5 },
  { x: '0px', y: '-148px', delay: '0.05s', size: 7 },
  { x: '-52px', y: '-136px', delay: '0.14s', size: 4 },
  { x: '56px', y: '-132px', delay: '0.11s', size: 4 },
];

export const GiftBurstOverlay: React.FC<GiftBurstOverlayProps> = ({
  burst,
  starsBalance,
  onClose,
  onComboResend,
  onReplayPreview,
}) => {
  useEffect(() => {
    if (!burst) return;
    const timer = window.setTimeout(() => {
      onClose();
    }, 3900);
    return () => window.clearTimeout(timer);
  }, [burst, onClose]);

  if (!burst) return null;

  const meta = getGiftThemeMeta(burst.giftId || burst.giftName);
  const canCombo = !burst.isPreviewOnly && starsBalance >= burst.starsCost && Boolean(onComboResend);

  return (
    <div
      className="gift-burst-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={burst.giftName}
    >
      <div
        key={burst.burstKey}
        className="gift-burst-stage"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="gift-burst-close"
          onClick={onClose}
          aria-label="إغلاق العرض"
        >
          <CloseIcon size={17} />
        </button>

        {BURST_PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="gift-burst-particle"
            style={{
              width: p.size,
              height: p.size,
              animationDelay: p.delay,
              ['--px' as string]: p.x,
              ['--py' as string]: p.y,
            }}
            aria-hidden="true"
          />
        ))}

        {/* Hero 3D Animated Gift */}
        <div className="gift-burst-hero">
          <Gift3DArtwork
            giftId={burst.giftId}
            giftName={burst.giftName}
            size={168}
            animated
          />
        </div>

        {/* Clean Monochrome Apple / Telegram Celebration Ribbon */}
        <div className="gift-burst-banner">
          <div className="gift-burst-tag">{meta.burstTag}</div>
          <div className="gift-burst-title">
            {burst.isPreviewOnly ? (
              <span>{burst.giftName}</span>
            ) : (
              <span>
                {burst.senderName} أهدى {burst.targetName}
              </span>
            )}
          </div>
          <div className="gift-burst-sub">
            <span>{burst.giftName}</span>
            {burst.combo > 1 && (
              <span className="gift-burst-combo tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                ×{burst.combo}
              </span>
            )}
          </div>
        </div>

        {/* Clean Monochrome Interactive Footer */}
        <div className="gift-burst-actions">
          {canCombo ? (
            <button
              type="button"
              className="gift-burst-combo-btn"
              onClick={() => onComboResend?.(burst)}
            >
              <Star3D size={15} />
              <span>إرسال مجدداً (×{burst.combo + 1})</span>
              <span className="tabular-nums" dir="ltr" style={{ opacity: 0.75 }}>
                {burst.starsCost.toLocaleString('en-US')}
              </span>
            </button>
          ) : (
            <button
              type="button"
              className="gift-burst-combo-btn"
              onClick={() => onReplayPreview?.()}
            >
              <span>إعادة عرض الحركة</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
