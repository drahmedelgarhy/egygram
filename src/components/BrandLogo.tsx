import React, { useId } from 'react';

interface MarkProps {
  size?: number;
  variant?: 'color' | 'mono-dark' | 'mono-light';
}

export const EgygramMark: React.FC<MarkProps> = ({ size = 32, variant = 'color' }) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `eg-brand-${uid}`;

  const bgFill =
    variant === 'color'
      ? `url(#${gradId})`
      : variant === 'mono-dark'
        ? '#111111'
        : '#FFFFFF';

  const fgStroke = variant === 'mono-light' ? '#111111' : '#FFFFFF';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Egygram Logo Mark"
      style={{ flexShrink: 0, display: 'block' }}
    >
      {variant === 'color' && (
        <defs>
          <linearGradient id={gradId} x1="8" y1="56" x2="56" y2="8" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF3040" />
            <stop offset="52%" stopColor="#F77737" />
            <stop offset="100%" stopColor="#FCAF45" />
          </linearGradient>
        </defs>
      )}
      <rect x="2" y="2" width="60" height="60" rx="16" fill={bgFill} />
      {/* Camera aperture frame */}
      <rect x="13.5" y="13.5" width="37" height="37" rx="10.5" stroke={fgStroke} strokeWidth="3.5" />
      {/* Broadcast paper-plane pulse */}
      <path d="M23 34.5L41 23L35.2 41.2L30.4 33.4L23 34.5Z" fill={fgStroke} />
      {/* Focal star spark */}
      <circle cx="43.5" cy="20.5" r="2.6" fill={fgStroke} />
    </svg>
  );
};

interface LockupProps {
  size?: 'sm' | 'md' | 'lg';
  showArabicTag?: boolean;
}

export const EgygramLockup: React.FC<LockupProps> = ({ size = 'md', showArabicTag = false }) => {
  const markSize = size === 'lg' ? 40 : size === 'sm' ? 28 : 32;
  const fontSize = size === 'lg' ? 24 : size === 'sm' ? 18 : 21;

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, direction: 'ltr' }}>
      <EgygramMark size={markSize} variant="color" />
      <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.05, textAlign: 'left' }}>
        <span
          style={{
            fontSize,
            fontWeight: 700,
            letterSpacing: '-0.03em',
            color: 'var(--text-primary)',
            fontFamily: 'var(--font-fb)',
          }}
        >
          Egygram
        </span>
        {showArabicTag && (
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: 'var(--text-secondary)',
              marginTop: 2,
              direction: 'rtl',
              textAlign: 'right',
            }}
          >
            إيجي غرام
          </span>
        )}
      </div>
    </div>
  );
};
