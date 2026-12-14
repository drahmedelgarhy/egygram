import React from 'react';
import { getLogoById } from '../data/logos';

interface MarkProps {
  size?: number;
  logoId?: number;
}

export const EgygramMark: React.FC<MarkProps> = ({ size = 32, logoId = 2 }) => {
  const concept = getLogoById(logoId);

  return (
    <img
      src={concept.image}
      alt={`Egygram — ${concept.name}`}
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        borderRadius: Math.max(6, Math.round(size * 0.24)),
        objectFit: 'cover',
        flexShrink: 0,
        display: 'block',
        border: '1px solid rgba(255, 255, 255, 0.14)',
        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.16)',
      }}
    />
  );
};

interface LockupProps {
  size?: 'sm' | 'md' | 'lg';
  showArabicTag?: boolean;
  logoId?: number;
}

export const EgygramLockup: React.FC<LockupProps> = ({
  size = 'md',
  showArabicTag = false,
  logoId = 2,
}) => {
  const markSize = size === 'lg' ? 42 : size === 'sm' ? 28 : 34;
  const fontSize = size === 'lg' ? 24 : size === 'sm' ? 18 : 21;

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, direction: 'ltr' }}>
      <EgygramMark size={markSize} logoId={logoId} />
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
