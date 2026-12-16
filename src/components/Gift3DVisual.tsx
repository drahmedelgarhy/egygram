import React from 'react';
import { resolveGiftArtwork, STAR_3D_ARTWORK } from '../data/giftArtworks';

export const Star3D: React.FC<{ size?: number; className?: string }> = ({
  size = 18,
  className = '',
}) => (
  <span
    className={`star-3d-badge ${className}`}
    style={{ width: size, height: size }}
    aria-hidden="true"
  >
    <img src={STAR_3D_ARTWORK} alt="3D Star" className="star-3d-img" />
  </span>
);

export const Gift3DArtwork: React.FC<{
  giftId?: string;
  giftName?: string;
  size?: number;
  animated?: boolean;
  className?: string;
}> = ({ giftId, giftName, size = 56, animated = true, className = '' }) => {
  const src = resolveGiftArtwork(giftId || giftName);
  return (
    <span
      className={`gift-3d-frame ${animated ? 'is-animated' : ''} ${className}`}
      style={{ width: size, height: size }}
    >
      <img src={src} alt={giftName || giftId || 'هدية رقمية 3D'} className="gift-3d-img" />
    </span>
  );
};
