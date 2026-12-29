import React, { useEffect, useRef } from 'react';
import { getGiftThemeMeta, type GiftMotionStyle } from '../data/giftArtworks';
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

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  decay: number;
  gravity: number;
  trail: boolean;
}

function playLuxuryGiftChime(motion: GiftMotionStyle) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes =
      motion === 'drive-in'
        ? [130.81, 196.0, 261.63, 392.0]
        : motion === 'soar-in'
          ? [329.63, 440.0, 587.33, 880.0]
          : motion === 'descend-crown'
            ? [261.63, 329.63, 392.0, 523.25, 659.25]
            : [392.0, 523.25, 659.25, 783.99];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = motion === 'drive-in' && idx === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.045, now + idx * 0.055 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.6);
    });

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1100);
  } catch {
    // Audio playback silently skipped if browser blocks autoplay
  }
}

export const GiftBurstOverlay: React.FC<GiftBurstOverlayProps> = ({
  burst,
  starsBalance,
  onClose,
  onComboResend,
  onReplayPreview,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const meta = burst ? getGiftThemeMeta(burst.giftId || burst.giftName) : null;

  useEffect(() => {
    if (!burst || !meta) return;
    playLuxuryGiftChime(meta.motion);

    const timer = window.setTimeout(() => {
      onClose();
    }, 4800);
    return () => window.clearTimeout(timer);
  }, [burst, meta, onClose]);

  // High-energy 60fps Canvas Particle & Ember Physics Engine
  useEffect(() => {
    if (!burst || !meta) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const cx = window.innerWidth / 2;
    const cy = window.innerHeight * 0.44;
    const count = burst.starsCost >= 1000 ? 115 : burst.starsCost >= 150 ? 80 : 52;
    const particles: SparkParticle[] = [];

    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed =
        meta.motion === 'drive-in'
          ? 4 + Math.random() * 11
          : meta.motion === 'soar-in'
            ? 3.5 + Math.random() * 9.5
            : 2.5 + Math.random() * 8.5;
      particles.push({
        x: cx + (Math.random() - 0.5) * 32,
        y: cy + (Math.random() - 0.5) * 32,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (meta.motion === 'descend-crown' ? 2.6 : 1.4),
        radius: 1.6 + Math.random() * 3.4,
        color: meta.particleColors[i % meta.particleColors.length] || '#FBBF24',
        alpha: 1,
        decay: 0.0085 + Math.random() * 0.011,
        gravity: meta.motion === 'prism-pulse' ? 0.03 : 0.11,
        trail: i % 3 === 0,
      });
    }

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      let alive = 0;
      for (const p of particles) {
        if (p.alpha <= 0.02) continue;
        alive += 1;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= 0.985;
        p.alpha -= p.decay;

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;

        if (p.trail) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 2.4, p.y - p.vy * 2.4);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.radius * 0.85;
          ctx.lineCap = 'round';
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      if (alive > 0) {
        rafId = window.requestAnimationFrame(render);
      }
    };
    rafId = window.requestAnimationFrame(render);

    window.addEventListener('resize', resize);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [burst, meta]);

  if (!burst || !meta) return null;

  const canCombo = !burst.isPreviewOnly && starsBalance >= burst.starsCost && Boolean(onComboResend);

  return (
    <div
      className="gift-burst-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={burst.giftName}
    >
      <canvas ref={canvasRef} className="gift-burst-canvas" aria-hidden="true" />

      <div
        key={burst.burstKey}
        className={`gift-burst-stage gift-motion-${meta.motion}`}
        style={{ ['--gift-glow' as string]: meta.accentColor }}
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

        {/* Volumetric Radial Shockwaves & Crown Beam */}
        <span className="gift-shockwave-ring ring-1" aria-hidden="true" />
        <span className="gift-shockwave-ring ring-2" aria-hidden="true" />
        {meta.motion === 'descend-crown' ? (
          <span className="gift-royal-lightbeam" aria-hidden="true" />
        ) : null}

        {/* Hero Ultra-Luxury 3D CGI Collectible */}
        <div className="gift-burst-hero">
          <Gift3DArtwork
            giftId={burst.giftId}
            giftName={burst.giftName}
            size={212}
            animated
            interactiveTilt
          />
        </div>

        {/* Sleek Spatial Glass Celebration Ribbon */}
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
          <div className="gift-burst-desc">{meta.subtitle}</div>
          <div className="gift-burst-sub">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Star3D size={15} />
              <span className="tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate', fontWeight: 700 }}>
                {burst.starsCost.toLocaleString('en-US')}
              </span>
            </span>
            {burst.combo > 1 && (
              <span
                className="gift-burst-combo tabular-nums"
                dir="ltr"
                style={{ unicodeBidi: 'isolate' }}
              >
                ×{burst.combo}
              </span>
            )}
          </div>
        </div>

        <div className="gift-burst-actions">
          {canCombo ? (
            <button
              type="button"
              className="gift-burst-combo-btn"
              onClick={() => onComboResend?.(burst)}
            >
              <Star3D size={15} />
              <span>إرسال مجدداً (×{burst.combo + 1})</span>
              <span className="tabular-nums" dir="ltr" style={{ opacity: 0.78 }}>
                {burst.starsCost.toLocaleString('en-US')}
              </span>
            </button>
          ) : (
            <button
              type="button"
              className="gift-burst-combo-btn"
              onClick={() => onReplayPreview?.()}
            >
              <span>إعادة العرض السينمائي 3D</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
