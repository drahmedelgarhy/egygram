import React, { useId } from 'react';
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
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.88" />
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
  className?: string;
}> = ({ giftId, giftName, size = 64, animated = true, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const meta = getGiftThemeMeta(giftId || giftName);

  return (
    <span
      className={`gift-3d-frame gift-kind-${meta.kind} ${animated ? 'is-animated' : ''} ${className}`}
      style={{
        width: size,
        height: size,
        ['--gift-glow' as string]: meta.glow,
      }}
      role="img"
      aria-label={giftName || giftId || 'هدية رقمية تفاعلية'}
    >
      <span className="gift-aura-disc" aria-hidden="true" />
      <svg
        viewBox="0 0 120 120"
        width={size}
        height={size}
        className="gift-vector-svg"
      >
        <defs>
          <radialGradient id={`g-glow-${uid}`} cx="50%" cy="48%" r="48%">
            <stop offset="0%" stopColor={meta.accent} stopOpacity="0.4" />
            <stop offset="70%" stopColor={meta.accent} stopOpacity="0.1" />
            <stop offset="100%" stopColor={meta.accent} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`g-gold-${uid}`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#FFF7C2" />
            <stop offset="30%" stopColor="#FCD34D" />
            <stop offset="68%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
          <linearGradient id={`g-silver-${uid}`} x1="10%" y1="0%" x2="90%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="45%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
          <linearGradient id={`g-cyan-${uid}`} x1="15%" y1="5%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#E0F7FF" />
            <stop offset="35%" stopColor="#67E8F9" />
            <stop offset="70%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#1D4ED8" />
          </linearGradient>
          <linearGradient id={`g-ruby-${uid}`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#FFE4E8" />
            <stop offset="32%" stopColor="#FB7185" />
            <stop offset="72%" stopColor="#E11D48" />
            <stop offset="100%" stopColor="#881337" />
          </linearGradient>
          <linearGradient id={`g-royal-${uid}`} x1="15%" y1="5%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#7DD3FC" />
            <stop offset="40%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#0B224E" />
          </linearGradient>
        </defs>

        <circle cx="60" cy="62" r="46" fill={`url(#g-glow-${uid})`} />

        {meta.kind === 'coffee' && (
          <g>
            {/* Animated Steam Curves */}
            <path
              className="gift-anim-steam-1"
              d="M46 38c-4-7 4-13 0-20"
              fill="none"
              stroke="#FDE68A"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              className="gift-anim-steam-2"
              d="M60 35c-4-7 5-14 0-22"
              fill="none"
              stroke="#FFFBEB"
              strokeWidth="3.4"
              strokeLinecap="round"
            />
            <path
              className="gift-anim-steam-3"
              d="M73 39c-3-6 4-11 0-17"
              fill="none"
              stroke="#FDE68A"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            {/* Porcelain Saucer */}
            <ellipse cx="58" cy="92" rx="34" ry="8.5" fill={`url(#g-silver-${uid})`} />
            <ellipse cx="58" cy="90" rx="28" ry="5.5" fill="#F8FAFC" opacity="0.85" />
            {/* Handle */}
            <path
              d="M84 56c10 0 13 18 0 21"
              fill="none"
              stroke={`url(#g-gold-${uid})`}
              strokeWidth="6"
              strokeLinecap="round"
            />
            {/* Cup Body */}
            <path
              d="M32 50h52c0 22-8 38-26 38S32 72 32 50Z"
              fill={`url(#g-gold-${uid})`}
            />
            <ellipse cx="58" cy="50" rx="26" ry="7.5" fill="#FFFBEB" />
            <ellipse cx="58" cy="50.5" rx="21.5" ry="5.2" fill="#78350F" />
            {/* Glossy Latte Heart */}
            <path
              d="M58 53.5c-3-3.2-7-2.2-7 .5 0 2.8 7 5.5 7 5.5s7-2.7 7-5.5c0-2.7-4-3.7-7-.5Z"
              fill="#FEF3C7"
            />
            <ellipse cx="42" cy="65" rx="3.2" ry="11" fill="#FFFFFF" opacity="0.35" transform="rotate(-10 42 65)" />
          </g>
        )}

        {meta.kind === 'lotus' && (
          <g className="gift-anim-breathe">
            {/* Outer Crystalline Petals */}
            <path
              d="M60 88c-22-4-34-18-32-36 13 3 24 12 32 36Z"
              fill={`url(#g-cyan-${uid})`}
              opacity="0.86"
            />
            <path
              d="M60 88c22-4 34-18 32-36-13 3-24 12-32 36Z"
              fill={`url(#g-cyan-${uid})`}
              opacity="0.86"
            />
            {/* Mid Glass Petals */}
            <path
              d="M60 88c-18-10-24-28-14-46 11 10 16 24 14 46Z"
              fill="#A5F3FC"
              opacity="0.9"
            />
            <path
              d="M60 88c18-10 24-28 14-46-11 10-16 24-14 46Z"
              fill="#38BDF8"
              opacity="0.9"
            />
            {/* Center Translucent Crown Petal */}
            <path
              d="M60 22c14 18 16 44 0 66-16-22-14-48 0-66Z"
              fill={`url(#g-cyan-${uid})`}
              stroke="#ECFEFF"
              strokeWidth="1.8"
            />
            {/* Glowing Pearl Core */}
            <circle cx="60" cy="62" r="7" fill="#FFFBEB" />
            <circle cx="60" cy="62" r="11" fill="#FDE047" opacity="0.28" />
            {/* Pedestal Base */}
            <ellipse cx="60" cy="91" rx="22" ry="5" fill={`url(#g-gold-${uid})`} />
            <circle className="gift-anim-twinkle" cx="34" cy="36" r="3" fill="#E0F2FE" />
            <circle className="gift-anim-twinkle-delay" cx="88" cy="38" r="2.6" fill="#FDE68A" />
          </g>
        )}

        {meta.kind === 'heart' && (
          <g className="gift-anim-heartbeat">
            {/* Ambient Orbiting Mini Sparkle */}
            <circle className="gift-anim-twinkle" cx="28" cy="34" r="3.5" fill="#FDA4AF" />
            <circle className="gift-anim-twinkle-delay" cx="92" cy="36" r="2.8" fill="#FDE68A" />
            {/* 3D Sculpted Ruby Glass Heart */}
            <path
              d="M60 95C34 79 20 62 20 44c0-13 10-22 22-22 8 0 14.5 4.5 18 10.5C63.5 26.5 70 22 78 22c12 0 22 9 22 22 0 18-14 35-40 51Z"
              fill={`url(#g-ruby-${uid})`}
              stroke="#FFE4E8"
              strokeWidth="2"
            />
            {/* Inner Bevel Facets */}
            <path
              d="M60 88C40 74 28 60 28 45c0-8.5 6.5-15 14-15 7 0 12.5 5 18 13.5V88Z"
              fill="#FFFFFF"
              opacity="0.16"
            />
            {/* Gloss Specular Reflection */}
            <ellipse
              cx="39"
              cy="40"
              rx="6.5"
              ry="12"
              fill="#FFFFFF"
              opacity="0.62"
              transform="rotate(-24 39 40)"
            />
            <circle cx="46" cy="29" r="3.2" fill="#FFFFFF" opacity="0.85" />
          </g>
        )}

        {meta.kind === 'medallion' && (
          <g className="gift-anim-float">
            {/* Left & Right Sculpted Wings */}
            <path
              d="M44 58C26 52 16 41 14 29c14 3 25 9 33 20l-3 9Z"
              fill={`url(#g-gold-${uid})`}
            />
            <path
              d="M41 66c-15-2-23-9-25-17 11 1 20 5 27 12l-2 5Z"
              fill="#FDE68A"
              opacity="0.85"
            />
            <path
              d="M76 58c18-6 28-17 30-29-14 3-25 9-33 20l3 9Z"
              fill={`url(#g-gold-${uid})`}
            />
            <path
              d="M79 66c15-2 23-9 25-17-11 1-20 5-27 12l2 5Z"
              fill="#FDE68A"
              opacity="0.85"
            />
            {/* Sovereign Golden Emblem Medallion */}
            <circle cx="60" cy="64" r="24" fill={`url(#g-gold-${uid})`} stroke="#FEF3C7" strokeWidth="2.4" />
            <circle cx="60" cy="64" r="18" fill={`url(#g-royal-${uid})`} />
            <path
              d="M60 49l4.2 8.6 9.5 1.4-6.9 6.7 1.6 9.4-8.4-4.5-8.4 4.5 1.6-9.4-6.9-6.7 9.5-1.4L60 49Z"
              fill={`url(#g-gold-${uid})`}
            />
            <circle className="gift-anim-twinkle" cx="60" cy="24" r="3" fill="#FEF08A" />
          </g>
        )}

        {meta.kind === 'crown' && (
          <g className="gift-anim-float">
            {/* Velvet Interior Dome */}
            <path
              d="M28 74c4-22 18-32 32-32s28 10 32 32H28Z"
              fill={`url(#g-royal-${uid})`}
            />
            {/* 24K Gold Crown Silhouette */}
            <path
              d="M22 46 37 64 60 32 83 64 98 46l-7 35H29l-7-35Z"
              fill={`url(#g-gold-${uid})`}
              stroke="#FEF3C7"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Crown Base Band */}
            <rect x="27" y="79" width="66" height="12" rx="6" fill={`url(#g-gold-${uid})`} stroke="#FEF08A" strokeWidth="1.5" />
            {/* Crown Top Pearl & Gem Orbs */}
            <circle cx="22" cy="43" r="4.8" fill="#FEF9C3" />
            <circle cx="60" cy="28" r="6" fill={`url(#g-cyan-${uid})`} stroke="#FFFBEB" strokeWidth="1.5" />
            <circle cx="98" cy="43" r="4.8" fill="#FEF9C3" />
            {/* Band Jewels */}
            <circle cx="43" cy="85" r="3.2" fill={`url(#g-ruby-${uid})`} />
            <circle cx="60" cy="85" r="3.8" fill={`url(#g-cyan-${uid})`} />
            <circle cx="77" cy="85" r="3.2" fill={`url(#g-ruby-${uid})`} />
            {/* Specular Star Glints */}
            <path className="gift-anim-twinkle" d="M88 23l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#FFFBEB" />
            <circle className="gift-anim-twinkle-delay" cx="30" cy="28" r="2.6" fill="#FDE68A" />
          </g>
        )}

        {meta.kind === 'prism' && (
          <g className="gift-anim-float">
            {/* Rotating Light Refraction Aura Ring */}
            <circle
              className="gift-anim-spin-slow"
              cx="60"
              cy="60"
              r="38"
              fill="none"
              stroke="#67E8F9"
              strokeWidth="1.5"
              strokeDasharray="6 10"
              opacity="0.7"
            />
            {/* Left Dark Sapphire Crystal Facet */}
            <path
              d="M60 18 22 86l38 11V18Z"
              fill={`url(#g-royal-${uid})`}
              stroke="#93C5FD"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Right Bright Crystal Facet */}
            <path
              d="M60 18 98 86 60 97V18Z"
              fill={`url(#g-cyan-${uid})`}
              stroke="#E0F2FE"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Floating Solar-Cyan Optical Core */}
            <circle cx="60" cy="63" r="13" fill="#F59E0B" opacity="0.32" />
            <circle className="gift-anim-breathe" cx="60" cy="63" r="8.2" fill="#FFFBEB" />
            <circle cx="60" cy="63" r="4.5" fill="#F59E0B" />
            {/* Sharp Brushed Titanium Frame */}
            <path d="M60 18 22 86l38 11 38-11L60 18Z" fill="none" stroke={`url(#g-silver-${uid})`} strokeWidth="2.6" strokeLinejoin="round" />
            <path className="gift-anim-twinkle" d="M60 10l2.2 4.8L67 17l-4.8 2.2L60 24l-2.2-4.8L53 17l4.8-2.2Z" fill="#E0F2FE" />
          </g>
        )}

        {meta.kind === 'diamond' && (
          <g className="gift-anim-float">
            {/* Faceted Diamond Crown */}
            <polygon
              points="32,32 88,32 103,52 60,97 17,52"
              fill={`url(#g-cyan-${uid})`}
              stroke="#ECFEFF"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Top Table & Side Facets */}
            <polygon points="41,32 79,32 70,52 50,52" fill="#FFFFFF" opacity="0.48" />
            <polygon points="17,52 50,52 60,97" fill="#0284C7" opacity="0.45" />
            <polygon points="103,52 70,52 60,97" fill="#38BDF8" opacity="0.55" />
            <polygon points="50,52 70,52 60,97" fill="#E0F7FF" opacity="0.6" />
            <line x1="17" y1="52" x2="103" y2="52" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.78" />
            {/* Animated Brilliant-Cut Sparkles */}
            <path className="gift-anim-twinkle" d="M29 24l2.5 5.5 5.5 2.5-5.5 2.5-2.5 5.5-2.5-5.5-5.5-2.5 5.5-2.5Z" fill="#FFFFFF" />
            <path className="gift-anim-twinkle-delay" d="M90 68l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2Z" fill="#E0F2FE" />
          </g>
        )}

        {meta.kind === 'pharaoh' && (
          <g className="gift-anim-float">
            {/* Solar Halo Ring */}
            <circle
              className="gift-anim-spin-slow"
              cx="60"
              cy="58"
              r="42"
              fill="none"
              stroke="#FCD34D"
              strokeWidth="1.8"
              strokeDasharray="4 8"
              opacity="0.75"
            />
            {/* Royal Nemes Headdress (Gold & Lapis Stripes) */}
            <path
              d="M60 20c-22 0-34 15-36 39l8 27h14V73h28v13h14l8-27c-2-24-14-39-36-39Z"
              fill={`url(#g-gold-${uid})`}
              stroke="#FEF08A"
              strokeWidth="1.8"
            />
            <path d="M29 44h12M27 56h12M80 44h11M81 56h12" stroke="#1D4ED8" strokeWidth="3.5" strokeLinecap="round" />
            {/* Sculpted Faceplate */}
            <path
              d="M44 42c0-7 7-12 16-12s16 5 16 12v19c0 12-7 21-16 24-9-3-16-12-16-24V42Z"
              fill={`url(#g-gold-${uid})`}
              stroke="#FFFBEB"
              strokeWidth="1.5"
            />
            {/* Sovereign Cobra Crest & Beard */}
            <circle cx="60" cy="28" r="4.5" fill={`url(#g-cyan-${uid})`} stroke="#FFFBEB" strokeWidth="1.2" />
            <path d="M49 52c2-2 5-2 7 0M64 52c2-2 5-2 7 0" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
            <rect x="56" y="79" width="8" height="16" rx="3" fill={`url(#g-royal-${uid})`} stroke="#FCD34D" strokeWidth="1.4" />
            <path className="gift-anim-twinkle" d="M22 25l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#FFFBEB" />
            <path className="gift-anim-twinkle-delay" d="M97 26l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2Z" fill="#FDE68A" />
          </g>
        )}

        {meta.kind === 'star' && (
          <g className="gift-anim-float">
            <path
              d="M60 16 71 42l28 4-20 19 5 28-24-13-24 13 5-28-20-19 28-4Z"
              fill={`url(#g-gold-${uid})`}
              stroke="#FEF9C3"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path className="gift-anim-twinkle" d="M90 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#FFFBEB" />
          </g>
        )}
      </svg>
    </span>
  );
};
