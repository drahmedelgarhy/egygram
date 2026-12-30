import React, { useId, useState } from 'react';
import { getGiftThemeMeta } from '../data/giftArtworks';

/**
 * Facebook Stars-inspired crisp circular emblem:
 * Clean Meta Blue circle (#1877F2 -> #0095F6) with sharp white 5-point star.
 * Zero yellow/orange AI glow or muddy shadows.
 */
export const Star3D: React.FC<{ size?: number; className?: string }> = ({
  size = 18,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <span
      className={`star-3d-badge ${className}`}
      style={{
        width: size,
        height: size,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" width={size} height={size} style={{ display: 'block' }}>
        <defs>
          <linearGradient id={`fb-star-bg-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1DA1F2" />
            <stop offset="100%" stopColor="#1877F2" />
          </linearGradient>
        </defs>
        <circle cx="12" cy="12" r="11" fill={`url(#fb-star-bg-${uid})`} />
        <path
          d="M12 5.4l1.92 3.88 4.28.62-3.1 3.02.73 4.26L12 15.16l-3.83 2.02.73-4.26-3.1-3.02 4.28-.62L12 5.4Z"
          fill="#FFFFFF"
        />
      </svg>
    </span>
  );
};

export const Gift3DArtwork: React.FC<{
  giftId?: string;
  giftName?: string;
  size?: number;
  fillCard?: boolean;
  animated?: boolean;
  interactiveTilt?: boolean;
  className?: string;
}> = ({
  giftId,
  giftName,
  size = 84,
  fillCard = false,
  animated = false,
  interactiveTilt = false,
  className = '',
}) => {
  const meta = getGiftThemeMeta(giftId || giftName);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sx: 50, sy: 50, hovering: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLSpanElement>) => {
    if (!interactiveTilt) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 14,
      ry: (x - 0.5) * 16,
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
      className={`gift-3d-frame gift-3d-obsidian ${fillCard ? 'is-card-fill' : ''} ${animated ? 'is-animated' : ''} ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        width: fillCard ? '100%' : size,
        height: fillCard ? undefined : size,
        aspectRatio: fillCard ? '1 / 1' : undefined,
        transform: interactiveTilt
          ? `perspective(720px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tilt.hovering ? 1.03 : 1})`
          : undefined,
      }}
    >
      <img
        src={meta.image}
        alt={giftName || giftId || 'هدية ثلاثية الأبعاد'}
        width={fillCard ? 256 : size}
        height={fillCard ? 256 : size}
        loading="lazy"
        decoding="async"
        fetchPriority="low"
        className="gift-3d-img"
      />
      {interactiveTilt && tilt.hovering ? (
        <span
          className="gift-3d-specular"
          style={{
            background: `radial-gradient(circle at ${tilt.sx}% ${tilt.sy}%, rgba(255,255,255,0.2) 0%, transparent 56%)`,
          }}
          aria-hidden="true"
        />
      ) : null}
    </span>
  );
};
