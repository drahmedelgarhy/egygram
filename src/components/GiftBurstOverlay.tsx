import React, { useEffect } from 'react';
import { getGiftThemeMeta } from '../data/giftArtworks';
import { Gift3DArtwork, Star3D } from './Gift3DVisual';
import { CloseIcon, SparklesIcon } from './Icons';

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
  { x: '-115px', y: '-135px', delay: '0s', size: 10 },
  { x: '110px', y: '-125px', delay: '0.06s', size: 9 },
  { x: '-145px', y: '-35px', delay: '0.1s', size: 8 },
  { x: '148px', y: '-40px', delay: '0.08s', size: 11 },
  { x: '-90px', y: '95px', delay: '0.12s', size: 8 },
  { x: '98px', y: '105px', delay: '0.04s', size: 9 },
  { x: '0px', y: '-160px', delay: '0.05s', size: 12 },
  { x: '-48px', y: '-140px', delay: '0.14s', size: 7 },
  { x: '52px', y: '-138px', delay: '0.11s', size: 7 },
  { x: '-122px', y: '48px', delay: '0.09s', size: 9 },
  { x: '128px', y: '55px', delay: '0.13s', size: 8 },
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
        style={{
          ['--burst-accent' as string]: meta.accent,
          ['--burst-glow' as string]: meta.glow,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="gift-burst-close"
          onClick={onClose}
          aria-label="إغلاق العرض"
        >
          <CloseIcon size={18} />
        </button>

        {/* Radial Pulse Ring + Animated Burst Particles */}
        <div className="gift-burst-aura" aria-hidden="true" />
        <div className="gift-burst-ring" aria-hidden="true" />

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
            size={146}
            animated
          />
        </div>

        {/* TikTok LIVE Style Floating Sender + Combo Ribbon */}
        <div className="gift-burst-banner">
          <div className="gift-burst-tag">{meta.badgeText}</div>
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
            <span className="gift-burst-combo tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              ×{burst.combo}
            </span>
          </div>
        </div>

        {/* Interactive Action Footer */}
        <div className="gift-burst-actions">
          {canCombo ? (
            <button
              type="button"
              className="gift-burst-combo-btn"
              onClick={() => onComboResend?.(burst)}
            >
              <Star3D size={16} />
              <span>أرسل مجدداً (Combo ×{burst.combo + 1})</span>
              <span className="tabular-nums" dir="ltr" style={{ opacity: 0.9 }}>
                {burst.starsCost} ★
              </span>
            </button>
          ) : (
            <button
              type="button"
              className="gift-burst-combo-btn"
              onClick={() => {
                onReplayPreview?.();
              }}
            >
              <SparklesIcon size={16} />
              <span>إعادة تشغيل التفاعل الحركي</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
