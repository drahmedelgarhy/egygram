import React, { useEffect, useState } from 'react';
import type { ReelItem } from '../types/social';
import { CommentIcon, EyeIcon, GiftIcon, HeartIcon, ShareIcon, StarIcon, VerifiedBadge } from './Icons';

interface ReelsViewProps {
  reels: ReelItem[];
  onToggleLike: (reelId: string) => void;
  onToggleFollow: (reelId: string) => void;
  onOpenGiftModal: (targetName: string) => void;
}

export const ReelsView: React.FC<ReelsViewProps> = ({
  reels,
  onToggleLike,
  onToggleFollow,
  onOpenGiftModal,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(24);
  const [showAutoSubs, setShowAutoSubs] = useState(true);

  const current = reels[activeIndex] || reels[0];

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : prev + 2));
    }, 180);
    return () => window.clearInterval(timer);
  }, [playing, activeIndex]);

  return (
    <div className="reels-stage">
      {/* Reel Switcher Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {reels.map((r, idx) => (
          <button
            key={r.id}
            className={`mood-chip ${idx === activeIndex ? 'is-active' : ''}`}
            onClick={() => {
              setActiveIndex(idx);
              setProgress(0);
              setPlaying(true);
            }}
          >
            ريلز {idx + 1}: {r.authorName}
          </button>
        ))}
        <button
          className="btn-secondary"
          style={{ fontSize: 12, padding: '6px 10px' }}
          onClick={() => setShowAutoSubs((s) => !s)}
        >
          {showAutoSubs ? 'إخفاء الترجمة التلقائية' : 'إظهار الترجمة التلقائية'}
        </button>
      </div>

      {/* 9:16 Vertical Reel Frame */}
      <div className="reel-frame" onClick={() => setPlaying((p) => !p)} style={{ cursor: 'pointer' }}>
        <img src={current.image} alt={current.title} className="reel-bg-img" />
        <div className="reel-scrim">
          <div>
            <div className="reel-progress-track">
              <div className="reel-progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: 10,
                fontSize: 12,
              }}
            >
              <span
                style={{
                  background: 'rgba(0,0,0,0.52)',
                  padding: '4px 10px',
                  borderRadius: 999,
                  fontWeight: 600,
                }}
              >
                أرباح الإعلانات مفعّلة للمبدع · {current.creatorRpmPct}%
              </span>
              <span
                style={{
                  background: 'rgba(0,0,0,0.52)',
                  padding: '4px 10px',
                  borderRadius: 999,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <EyeIcon size={13} />
                {current.viewsLabel}
              </span>
            </div>
          </div>

          {/* Center Play Indicator when Paused */}
          {!playing && (
            <div
              style={{
                alignSelf: 'center',
                background: 'rgba(0,0,0,0.58)',
                padding: '10px 18px',
                borderRadius: 999,
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              متوقف مؤقتاً — اضغط للاستمرار
            </div>
          )}

          {/* Bottom Info + Right Action Rail */}
          <div className="reel-bottom-row" onClick={(e) => e.stopPropagation()}>
            <div style={{ flex: 1, minWidth: 0 }}>
              {showAutoSubs && (
                <div
                  style={{
                    background: 'rgba(0,0,0,0.62)',
                    padding: '6px 10px',
                    borderRadius: 8,
                    fontSize: 12,
                    marginBottom: 10,
                    lineHeight: 1.4,
                  }}
                >
                  {current.autoSubtitle}
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <img
                  src={current.authorAvatar}
                  alt={current.authorName}
                  className="avatar-circle"
                  width={34}
                  height={34}
                  style={{ width: 34, height: 34, border: '1.5px solid #FFFFFF' }}
                />
                <span style={{ fontWeight: 600, fontSize: 14 }}>{current.authorName}</span>
                {current.verified && <VerifiedBadge size={14} />}
                <button
                  onClick={() => onToggleFollow(current.id)}
                  style={{
                    border: '1px solid rgba(255,255,255,0.7)',
                    borderRadius: 6,
                    padding: '3px 10px',
                    fontSize: 12,
                    fontWeight: 600,
                    color: '#FFFFFF',
                    background: current.following ? 'rgba(255,255,255,0.2)' : 'transparent',
                  }}
                >
                  {current.following ? 'متابَع' : 'متابعة'}
                </button>
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{current.title}</div>
              <div style={{ fontSize: 13, opacity: 0.9, lineHeight: 1.45 }}>{current.caption}</div>
            </div>

            <div className="reel-side-rail">
              <button className="reel-rail-btn" onClick={() => onToggleLike(current.id)}>
                <HeartIcon size={25} active={current.likedByMe} />
                <span className="tabular-nums">{current.likes.toLocaleString('en-US')}</span>
              </button>

              <button className="reel-rail-btn">
                <CommentIcon size={24} />
                <span className="tabular-nums">{current.commentsCount}</span>
              </button>

              <button className="reel-rail-btn">
                <ShareIcon size={23} />
                <span className="tabular-nums">{current.sharesCount}</span>
              </button>

              <button
                className="reel-rail-btn"
                style={{ color: '#F5B82E' }}
                onClick={() => onOpenGiftModal(current.authorName)}
              >
                <GiftIcon size={24} />
                <span className="tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                  {current.starsEarned} <StarIcon size={11} />
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
