import React from 'react';
import pyramidLogo from '../assets/logos/logo-02.jpg?inline';
import { CustomWordmark } from './CustomWordmarks';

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
        border: '1px solid rgba(255, 255, 255, 0.14)',
        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.16)',
      }}
    />
  );
};

interface LockupProps {
  size?: 'sm' | 'md' | 'lg';
  wordmarkId?: number;
  showArabicTag?: boolean;
}

export const EgygramLockup: React.FC<LockupProps> = ({
  size = 'md',
  wordmarkId = 1,
  showArabicTag = false,
}) => {
  const markSize = size === 'lg' ? 42 : size === 'sm' ? 27 : 33;
  const wordHeight = size === 'lg' ? 32 : size === 'sm' ? 21 : 25;

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 9, direction: 'ltr' }}>
      <EgygramMark size={markSize} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1 }}>
        <CustomWordmark id={wordmarkId} height={wordHeight} />
        {showArabicTag && (
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: 'var(--text-secondary)',
              marginTop: 3,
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
