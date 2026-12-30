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
  /** When true, renders full-bleed transparent VFX directly over a Live stream without dimming the whole room */
  liveOverlayMode?: boolean;
}

interface GiftBurstOverlayProps {
  burst: ActiveGiftBurst | null;
  starsBalance: number;
  onClose: () => void;
  onComboResend?: (burst: ActiveGiftBurst) => void;
  onReplayPreview?: () => void;
}

interface PhysicsParticle {
  kind: 'spark' | 'smoke' | 'flame' | 'confetti' | 'orbit';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  decay: number;
  gravity: number;
  angle: number;
  spin: number;
  orbitDist?: number;
}

/**
 * Procedural Web Audio FX tailored to every gift choreography:
 * - car-drift: Deep V12 engine growl + turbo blowoff whoosh + nitro crackle
 * - beast-roar: Sub-bass resonant lion/dragon roar + royal brass impact
 * - aerial-soar: Supersonic turbine swoosh + high-altitude harmonic swell
 * - royal-descend: Imperial fanfare arpeggio
 * - cosmic-blast: Ethereal crystalline supernova chord
 * - jewel-pop: Crisp luxury glass bell chime
 */
function playTikTokLiveGiftSound(motion: GiftMotionStyle) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (motion === 'car-drift') {
      // V12 engine rev sweep
      const engine = ctx.createOscillator();
      const engineGain = ctx.createGain();
      engine.type = 'sawtooth';
      engine.frequency.setValueAtTime(68, now);
      engine.frequency.exponentialRampToValueAtTime(240, now + 0.36);
      engine.frequency.exponentialRampToValueAtTime(115, now + 0.62);
      engine.frequency.exponentialRampToValueAtTime(310, now + 0.95);
      engineGain.gain.setValueAtTime(0.001, now);
      engineGain.gain.exponentialRampToValueAtTime(0.06, now + 0.08);
      engineGain.gain.exponentialRampToValueAtTime(0.0005, now + 1.1);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(750, now);
      engine.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engine.start(now);
      engine.stop(now + 1.15);
    } else if (motion === 'beast-roar') {
      // Deep resonant lion/dragon roar sub-bass + harmonic growl
      [58, 86, 116].forEach((baseFreq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(baseFreq * 1.4, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.72, now + 0.9);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(i === 0 ? 0.065 : 0.035, now + 0.09);
        gain.gain.exponentialRampToValueAtTime(0.0005, now + 1.05);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(420, now);
        osc.connect(lp);
        lp.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.1);
      });
    }

    const chord =
      motion === 'car-drift'
        ? [196.0, 293.66, 392.0, 587.33]
        : motion === 'beast-roar'
          ? [146.83, 220.0, 293.66, 440.0, 587.33]
          : motion === 'aerial-soar'
            ? [329.63, 440.0, 659.25, 880.0]
            : motion === 'cosmic-blast'
              ? [261.63, 392.0, 523.25, 659.25, 1046.5]
              : motion === 'royal-descend'
                ? [261.63, 329.63, 392.0, 523.25, 659.25]
                : [523.25, 659.25, 783.99, 1046.5];

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = motion === 'cosmic-blast' ? 'sine' : 'triangle';
      const t0 = now + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.04, t0 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.7);
    });

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1500);
  } catch {
    // Browser autoplay policy may block sound before interaction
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
  const alphaVideoRef = useRef<HTMLVideoElement | null>(null);
  const meta = burst ? getGiftThemeMeta(burst.giftId || burst.giftName) : null;

  useEffect(() => {
    if (!burst || !meta) return;
    playTikTokLiveGiftSound(meta.motion);

    const duration =
      burst.starsCost >= 3000 || meta.motion === 'car-drift' || meta.motion === 'beast-roar'
        ? 5400
        : 4500;
    const timer = window.setTimeout(() => {
      onClose();
    }, duration);
    return () => window.clearTimeout(timer);
  }, [burst, meta, onClose]);

  // 60fps TikTok LIVE Multi-Layer Physics Explosions, Drift Smoke, Turbo Flames & Side-by-Side Alpha Video Engine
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

    const W = () => window.innerWidth;
    const H = () => window.innerHeight;
    const cx = W() / 2;
    const cy = H() * 0.44;
    const particles: PhysicsParticle[] = [];

    const spawnCarDriftWave = () => {
      // Volumetric tire drift smoke plumes
      for (let i = 0; i < 42; i += 1) {
        particles.push({
          kind: 'smoke',
          x: cx + 110 + (Math.random() - 0.5) * 180,
          y: cy + 54 + (Math.random() - 0.5) * 32,
          vx: 1.5 + Math.random() * 5.2,
          vy: -0.6 - Math.random() * 2.2,
          radius: 18 + Math.random() * 36,
          color: i % 3 === 0 ? 'rgba(226,232,240,0.45)' : 'rgba(148,163,184,0.34)',
          alpha: 0.72,
          decay: 0.008 + Math.random() * 0.007,
          gravity: -0.025,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.04,
        });
      }
      // Turbo nitro exhaust flames
      for (let i = 0; i < 55; i += 1) {
        particles.push({
          kind: 'flame',
          x: cx + 65 + Math.random() * 80,
          y: cy + 28 + (Math.random() - 0.5) * 30,
          vx: 5 + Math.random() * 14,
          vy: (Math.random() - 0.5) * 4.5,
          radius: 4 + Math.random() * 9,
          color: i % 4 === 0 ? '#38BDF8' : i % 2 === 0 ? '#F97316' : '#FDE047',
          alpha: 0.96,
          decay: 0.018 + Math.random() * 0.015,
          gravity: -0.04,
          angle: 0,
          spin: 0,
        });
      }
      // High-energy metallic nitro sparks
      for (let i = 0; i < 95; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const sp = 4 + Math.random() * 13;
        particles.push({
          kind: 'spark',
          x: cx + (Math.random() - 0.5) * 90,
          y: cy + (Math.random() - 0.5) * 50,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 2.5,
          radius: 1.8 + Math.random() * 3.2,
          color: meta.particleColors[i % meta.particleColors.length] || '#F97316',
          alpha: 1,
          decay: 0.009 + Math.random() * 0.01,
          gravity: 0.14,
          angle: 0,
          spin: 0,
        });
      }
    };

    const spawnBeastRoarWave = () => {
      // Blazing golden & fire roar shockwave embers
      for (let i = 0; i < 150; i += 1) {
        const a = (Math.PI * 2 * i) / 150 + (Math.random() - 0.5) * 0.25;
        const sp = 3.2 + Math.random() * 14;
        particles.push({
          kind: i % 3 === 0 ? 'flame' : 'spark',
          x: cx + (Math.random() - 0.5) * 44,
          y: cy + (Math.random() - 0.5) * 44,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 1.2,
          radius: i % 3 === 0 ? 4.5 + Math.random() * 8 : 2 + Math.random() * 3.8,
          color: meta.particleColors[i % meta.particleColors.length] || '#F59E0B',
          alpha: 1,
          decay: 0.0075 + Math.random() * 0.011,
          gravity: 0.055,
          angle: a,
          spin: 0,
        });
      }
      // Rising golden roar dust plumes
      for (let i = 0; i < 28; i += 1) {
        particles.push({
          kind: 'smoke',
          x: cx + (Math.random() - 0.5) * 220,
          y: cy + 50 + Math.random() * 60,
          vx: (Math.random() - 0.5) * 3,
          vy: -1.2 - Math.random() * 2.8,
          radius: 16 + Math.random() * 30,
          color: 'rgba(251, 191, 36, 0.26)',
          alpha: 0.65,
          decay: 0.009,
          gravity: -0.02,
          angle: 0,
          spin: 0.02,
        });
      }
    };

    const spawnStandardWave = () => {
      const isCosmic = meta.motion === 'cosmic-blast';
      const isRoyal = meta.motion === 'royal-descend';
      const isAerial = meta.motion === 'aerial-soar';
      const count = burst.starsCost >= 1500 ? 140 : burst.starsCost >= 150 ? 95 : 65;

      for (let i = 0; i < count; i += 1) {
        const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
        const sp = 2.8 + Math.random() * 10.5;
        particles.push({
          kind: isRoyal && i % 2 === 0 ? 'confetti' : isCosmic && i % 3 === 0 ? 'orbit' : isAerial && i % 3 === 0 ? 'flame' : 'spark',
          x: cx + (Math.random() - 0.5) * 40,
          y: cy + (Math.random() - 0.5) * 40,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - (isRoyal ? 3.2 : 1.5),
          radius: isRoyal ? 4.5 + Math.random() * 4 : 2 + Math.random() * 3.8,
          color: meta.particleColors[i % meta.particleColors.length] || '#FBBF24',
          alpha: 1,
          decay: 0.007 + Math.random() * 0.01,
          gravity: isCosmic ? 0.015 : isRoyal ? 0.12 : 0.08,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.2,
          orbitDist: 45 + Math.random() * 140,
        });
      }
    };

    if (meta.motion === 'car-drift') spawnCarDriftWave();
    else if (meta.motion === 'beast-roar') spawnBeastRoarWave();
    else spawnStandardWave();

    // Secondary explosion burst at 420ms for high-tier gifts (TikTok LIVE double-detonation feel!)
    const secondBurstTimer = window.setTimeout(() => {
      if (meta.motion === 'car-drift') spawnCarDriftWave();
      else if (meta.motion === 'beast-roar') spawnBeastRoarWave();
      else if (burst.starsCost >= 500) spawnStandardWave();
    }, 420);

    let rafId = 0;
    let tick = 0;
    const render = () => {
      tick += 1;
      ctx.clearRect(0, 0, W(), H());

      // Optional Side-by-Side Alpha MP4 Video Renderer (TikTok LIVE format: left=RGB, right=Alpha)
      const vid = alphaVideoRef.current;
      if (vid && meta.alphaVideoUrl && vid.readyState >= 2 && !vid.paused) {
        const vw = Math.floor(vid.videoWidth / 2);
        const vh = vid.videoHeight;
        if (vw > 0 && vh > 0) {
          const drawH = Math.min(H() * 0.72, 560);
          const drawW = (vw / vh) * drawH;
          ctx.drawImage(vid, 0, 0, vw, vh, (W() - drawW) / 2, (H() - drawH) / 2, drawW, drawH);
        }
      }

      // Sweeping dual headlight beams on Supercar drift
      if (meta.motion === 'car-drift' && tick < 95) {
        const beamAlpha = Math.max(0, 0.26 * (1 - tick / 95));
        ctx.save();
        const grad = ctx.createLinearGradient(cx - 280, cy + 40, cx + 60, cy - 20);
        grad.addColorStop(0, `rgba(255,250,220,0)`);
        grad.addColorStop(0.65, `rgba(255,248,210,${beamAlpha})`);
        grad.addColorStop(1, `rgba(255,255,255,${beamAlpha * 1.4})`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(cx - 20, cy + 8);
        ctx.lineTo(cx - 340, cy - 70);
        ctx.lineTo(cx - 320, cy + 95);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      let alive = 0;
      for (const p of particles) {
        if (p.alpha <= 0.015) continue;
        alive += 1;

        if (p.kind === 'orbit' && p.orbitDist) {
          p.angle += 0.065;
          p.orbitDist += 1.4;
          p.x = cx + Math.cos(p.angle) * p.orbitDist;
          p.y = cy + Math.sin(p.angle) * p.orbitDist * 0.62;
          p.alpha -= p.decay;
        } else {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += p.gravity;
          p.vx *= p.kind === 'smoke' ? 0.96 : 0.985;
          p.alpha -= p.decay;
          p.angle += p.spin;
          if (p.kind === 'smoke') p.radius += 0.55;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);

        if (p.kind === 'smoke') {
          const rg = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius);
          rg.addColorStop(0, p.color);
          rg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'flame') {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 16;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.radius * 1.6, p.radius * 0.72, Math.atan2(p.vy, p.vx), 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'confetti') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.radius, -p.radius * 0.45, p.radius * 2, p.radius * 0.9);
        } else {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 12;
          ctx.strokeStyle = p.color;
          ctx.fillStyle = p.color;
          ctx.lineWidth = p.radius * 0.85;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 2.5, p.y - p.vy * 2.5);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (alive > 0 || (vid && !vid.paused)) {
        rafId = window.requestAnimationFrame(render);
      }
    };
    rafId = window.requestAnimationFrame(render);

    window.addEventListener('resize', resize);
    return () => {
      window.clearTimeout(secondBurstTimer);
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [burst, meta]);

  if (!burst || !meta) return null;

  const canCombo = !burst.isPreviewOnly && starsBalance >= burst.starsCost && Boolean(onComboResend);
  const isImpactShake =
    meta.motion === 'car-drift' || meta.motion === 'beast-roar' || burst.starsCost >= 2500;

  return (
    <div
      className={`gift-burst-backdrop ${burst.liveOverlayMode ? 'is-live-transparent' : ''} ${isImpactShake ? 'is-screen-shake' : ''}`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={burst.giftName}
    >
      {meta.alphaVideoUrl ? (
        <video
          ref={alphaVideoRef}
          src={meta.alphaVideoUrl}
          autoPlay
          playsInline
          muted
          style={{ display: 'none' }}
        />
      ) : null}

      <canvas ref={canvasRef} className="gift-burst-canvas" aria-hidden="true" />

      <div
        key={burst.burstKey}
        className={`gift-burst-stage gift-motion-${meta.motion} ${burst.liveOverlayMode ? 'is-live-stage' : ''}`}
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

        {/* Volumetric Multi-Ring Shockwaves & Royal Sunbeams */}
        <span className="gift-shockwave-ring ring-1" aria-hidden="true" />
        <span className="gift-shockwave-ring ring-2" aria-hidden="true" />
        <span className="gift-shockwave-ring ring-3" aria-hidden="true" />
        {meta.motion === 'royal-descend' || meta.motion === 'beast-roar' ? (
          <span className="gift-royal-lightbeam" aria-hidden="true" />
        ) : null}

        {/* Hero 100% Transparent Animated 3D Collectible */}
        <div className="gift-burst-hero">
          <Gift3DArtwork
            giftId={burst.giftId}
            giftName={burst.giftName}
            size={240}
            animated
            interactiveTilt
          />
        </div>

        {/* Floating Celebration Banner */}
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
