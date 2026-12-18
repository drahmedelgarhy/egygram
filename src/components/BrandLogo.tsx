import React from 'react';
import pyramidLogo from '../assets/brand/pyramid-icon.jpg?inline';
import wordmarkDark from '../assets/brand/wordmark-dark.png?inline';
import wordmarkLight from '../assets/brand/wordmark-light.png?inline';

interface MarkProps {
  size?: number;
}

export const EgygramMark: React.FC<MarkProps> = ({ size = 32 }) => {
  return (
    <img
      src={pyramidLogo}
      alt="Egygram — الموشور الضوئي العائم"
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        borderRadius: Math.max(6, Math.round(size * 0.24)),
        objectFit: 'cover',
        flexShrink: 0,
        display: 'block',
        border: 'none',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.22)',
        userSelect: 'none',
      }}
    />
  );
};

interface WordmarkProps {
  height?: number;
  theme?: 'light' | 'dark';
}

export const EgygramWordmark: React.FC<WordmarkProps> = ({
  height = 28,
  theme = 'light',
}) => {
  const src = theme === 'dark' ? wordmarkDark : wordmarkLight;
  return (
    <img
      src={src}
      alt="egygram"
      height={height}
      style={{
        height,
        width: 'auto',
        objectFit: 'contain',
        display: 'block',
        flexShrink: 0,
        userSelect: 'none',
        filter:
          theme === 'dark'
            ? 'brightness(1.88) contrast(1.22) saturate(1.15) drop-shadow(0 0 10px rgba(92, 225, 255, 0.42))'
            : 'none',
      }}
    />
  );
};

interface LockupProps {
  size?: 'sm' | 'md' | 'lg';
  theme?: 'light' | 'dark';
  showArabicTag?: boolean;
}

export const EgygramLockup: React.FC<LockupProps> = ({
  size = 'md',
  theme = 'light',
  showArabicTag = false,
}) => {
  const markSize = size === 'lg' ? 44 : size === 'sm' ? 28 : 34;
  const wordHeight = size === 'lg' ? 36 : size === 'sm' ? 23 : 28;
  const gap = size === 'lg' ? 11 : size === 'sm' ? 7 : 9;

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap, direction: 'ltr' }}>
      <EgygramMark size={markSize} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1 }}>
        <EgygramWordmark height={wordHeight} theme={theme} />
        {showArabicTag && (
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: 'var(--text-secondary)',
              marginTop: 4,
              direction: 'rtl',
              textAlign: 'right',
              alignSelf: 'flex-end',
            }}
          >
            إيجي غرام
          </span>
        )}
      </div>
    </div>
  );
};
