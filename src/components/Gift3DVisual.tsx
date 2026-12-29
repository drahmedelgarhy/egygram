import React, { useId, useState } from 'react';
import { getGiftThemeMeta } from '../data/giftArtworks';

export const Star3D: React.FC<{ size?: number; className?: string }> = ({
  size = 18,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <span
      className={`star-3d-badge ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" width={size} height={size} style={{ display: 'block' }}>
        <defs>
          <linearGradient id={`st-gold-${uid}`} x1="12%" y1="8%" x2="88%" y2="92%">
            <stop offset="0%" stopColor="#FFF4B8" />
            <stop offset="32%" stopColor="#FFD24A" />
            <stop offset="72%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
          <linearGradient id={`st-hi-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M32 5.5c1.5 0 2.9.8 3.6 2.2l5.8 11.7c.5 1 1.4 1.6 2.5 1.8l12.9 1.9c3.1.5 4.4 4.3 2.1 6.5l-9.3 9.1c-.8.8-1.1 1.9-.9 3l2.2 12.8c.5 3.1-2.7 5.5-5.5 4l-11.5-6.1c-1-.5-2.2-.5-3.2 0l-11.5 6.1c-2.8 1.5-6-.9-5.5-4l2.2-12.8c.2-1.1-.2-2.2-.9-3l-9.3-9.1c-2.3-2.2-1-6 2.1-6.5l12.9-1.9c1.1-.2 2-.8 2.5-1.8L28.4 7.7C29.1 6.3 30.5 5.5 32 5.5Z"
          fill={`url(#st-gold-${uid})`}
          stroke="#FDE68A"
          strokeWidth="1.5"
        />
        <path
          d="M32 9.5 26 22.8 12.5 24.8 22.4 34 32 30.2 41.6 34 51.5 24.8 38 22.8Z"
          fill={`url(#st-hi-${uid})`}
        />
      </svg>
    </span>
  );
};

export const Gift3DArtwork: React.FC<{
  giftId?: string;
  giftName?: string;
  size?: number;
  animated?: boolean;
  interactiveTilt?: boolean;
  className?: string;
}> = ({ giftId, giftName, size = 84, animated = false, interactiveTilt = false, className = '' }) => {
  const meta = getGiftThemeMeta(giftId || giftName);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sx: 50, sy: 50, hovering: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLSpanElement>) => {
    if (!interactiveTilt) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 20,
      ry: (x - 0.5) * 24,
      sx: Math.round(x * 100),
      sy: Math.round(y * 100),
      hovering: true,
    });
  };

  const handleMouseLeave = () => {
    if (!interactiveTilt) return;
    setTilt({ rx: 0, ry: 0, sx: 50, sy: 50, hovering: false });
  };

  return (
    <span
      className={`gift-3d-frame gift-3d-obsidian ${animated ? 'is-animated' : ''} ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        width: size,
        height: size,
        ['--gift-glow' as string]: meta.accentColor,
        transform: interactiveTilt
          ? `perspective(720px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tilt.hovering ? 1.07 : 1})`
          : undefined,
      }}
    >
      <img
        src={meta.image}
        alt={giftName || giftId || 'هدية ثلاثية الأبعاد'}
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        fetchPriority="low"
        className="gift-3d-img"
      />
      <span
        className="gift-3d-specular"
        style={{
          background: tilt.hovering
            ? `radial-gradient(circle at ${tilt.sx}% ${tilt.sy}%, rgba(255,255,255,0.28) 0%, transparent 58%)`
            : undefined,
        }}
        aria-hidden="true"
      />
    </span>
  );
};
