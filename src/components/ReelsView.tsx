import React, { useEffect, useRef, useState } from 'react';
import type { ReelItem } from '../types/social';
import { Star3D } from './Gift3DVisual';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CloseIcon,
  CommentIcon,
  EyeIcon,
  GiftIcon,
  HeartIcon,
  PauseIcon,
  PlayIcon,
  ShareIcon,
  ShieldCheckIcon,
  VerifiedBadge,
  VolumeOffIcon,
  VolumeOnIcon,
} from './Icons';

interface ReelsViewProps {
  reels: ReelItem[];
  activeIndex: number;
  onChangeIndex: (idx: number) => void;
  defaultShowSubtitles?: boolean;
  onToggleLike: (reelId: string) => void;
  onToggleFollow: (reelId: string) => void;
  onAddReelComment: (reelId: string, text: string) => void;
  onClaimReelReward: (reelId: string) => void;
  onShareReel: (reelTitle: string) => void;
  onOpenGiftModal: (targetName: string) => void;
}

export const ReelsView: React.FC<ReelsViewProps> = ({
  reels,
  activeIndex,
  onChangeIndex,
  defaultShowSubtitles = true,
  onToggleLike,
  onToggleFollow,
  onAddReelComment,
  onClaimReelReward,
  onShareReel,
  onOpenGiftModal,
}) => {
  const [playing, setPlaying] = useState(true);
  const [soundOn, setSoundOn] = useState(false);
  const [progress, setProgress] = useState(16);
  const [showAutoSubs, setShowAutoSubs] = useState(defaultShowSubtitles);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const safeIndex = Math.min(Math.max(0, activeIndex), Math.max(0, reels.length - 1));
  const current = reels[safeIndex] || reels[0];

  const stopAmbientAudio = () => {
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  // Gentle synthesized ambient chord audio when user unmutes photography reels
  useEffect(() => {
    if (!soundOn || !playing || current.videoUrl) {
      stopAmbientAudio();
      return;
    }
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.018;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 460;
      filter.connect(masterGain);
      masterGain.connect(ctx.destination);

      const freqs = [196, 246.94, 293.66];
      const oscs = freqs.map((f) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f;
        osc.connect(filter);
        osc.start();
        return osc;
      });
      audioCtxRef.current = ctx;

      return () => {
        oscs.forEach((o) => {
          try {
            o.stop();
          } catch {
            // ignore
          }
        });
        ctx.close().catch(() => {});
        audioCtxRef.current = null;
      };
    } catch {
      return undefined;
    }
  }, [soundOn, playing, current.videoUrl, safeIndex]);

  // Playback progress timer for image-based reels
  useEffect(() => {
    if (!playing || current.videoUrl) return;
    const durationMs = (current.durationSec || 18) * 1000;
    const stepMs = 180;
    const increment = (stepMs / durationMs) * 100;
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : +(prev + increment).toFixed(2)));
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [playing, current.videoUrl, current.durationSec, safeIndex]);

  // Video play/pause & mute sync
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !soundOn;
    if (playing) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [playing, soundOn, safeIndex]);

  // Keyboard ArrowUp / ArrowDown navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowDown' && safeIndex < reels.length - 1) {
        e.preventDefault();
        onChangeIndex(safeIndex + 1);
        setProgress(0);
      } else if (e.key === 'ArrowUp' && safeIndex > 0) {
        e.preventDefault();
        onChangeIndex(safeIndex - 1);
        setProgress(0);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [safeIndex, reels.length, onChangeIndex]);

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    setProgress(Math.round(ratio * 100));
    if (videoRef.current && videoRef.current.duration) {
      videoRef.current.currentTime = ratio * videoRef.current.duration;
    }
  };

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentDraft.trim()) return;
    onAddReelComment(current.id, commentDraft.trim());
    setCommentDraft('');
  };

  const reelComments = current.comments || [];

  return (
    <div className="reels-stage">
      {/* Reel Switcher Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
        {reels.map((r, idx) => (
          <button
            key={r.id}
            className={`mood-chip ${idx === safeIndex ? 'is-active' : ''}`}
            onClick={() => {
              onChangeIndex(idx);
              setProgress(0);
              setPlaying(true);
              setCommentsOpen(false);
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

      {/* Player + Vertical Stepper Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%', justifyContent: 'center' }}>
        <div
          className="reel-frame"
          onClick={() => {
            if (commentsOpen) {
              setCommentsOpen(false);
              return;
            }
            setPlaying((p) => !p);
          }}
          style={{ cursor: 'pointer' }}
        >
          {current.videoUrl ? (
            <video
              ref={videoRef}
              src={current.videoUrl}
              className="reel-bg-img"
              loop
              playsInline
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                if (v.duration) setProgress((v.currentTime / v.duration) * 100);
              }}
            />
          ) : (
            <img
              src={current.image}
              alt={current.title}
              className={`reel-bg-img ${playing ? 'reel-kenburns-active' : ''}`}
            />
          )}

          <div className="reel-scrim">
            {/* Top Interactive Progress Scrubber & Audio/Earnings Controls */}
            <div>
              <div
                className="reel-progress-track"
                onClick={handleScrub}
                title="اضغط للتقديم أو الترجيع"
                style={{ cursor: 'pointer', height: 5 }}
              >
                <div className="reel-progress-fill" style={{ width: `${progress}%` }} />
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: 10,
                  gap: 6,
                  fontSize: 12,
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    className="reel-control-pill"
                    onClick={() => setPlaying((p) => !p)}
                    aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}
                  >
                    {playing ? <PauseIcon size={14} /> : <PlayIcon size={14} />}
                  </button>
                  <button
                    type="button"
                    className="reel-control-pill"
                    onClick={() => setSoundOn((s) => !s)}
                    aria-label={soundOn ? 'كتم الصوت' : 'تفعيل الصوت'}
                  >
                    {soundOn ? <VolumeOnIcon size={15} /> : <VolumeOffIcon size={15} />}
                    <span>{soundOn ? 'الصوت يعمل' : 'مكتوم'}</span>
                  </button>
                </div>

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

              {/* Sponsored Reel Viewer Reward Pill OR Creator Revenue Share Pill */}
              <div style={{ marginTop: 8 }} onClick={(e) => e.stopPropagation()}>
                {current.adRewardUsd ? (
                  <button
                    type="button"
                    onClick={() => onClaimReelReward(current.id)}
                    disabled={Boolean(current.adClaimed)}
                    style={{
                      background: current.adClaimed ? 'rgba(30, 158, 84, 0.85)' : 'rgba(229, 160, 13, 0.92)',
                      color: '#FFFFFF',
                      padding: '5px 11px',
                      borderRadius: 999,
                      fontSize: 12,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    <ShieldCheckIcon size={14} />
                    <span>
                      {current.adClaimed ? (
                        'تم استلام مكافأة المشاهدة ✓'
                      ) : (
                        <>
                          ريلز مموّل · مكافأة تفاعل{' '}
                          <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                            +{current.adRewardUsd < 0.01 ? current.adRewardUsd.toFixed(5).replace(/0+$/, '') : current.adRewardUsd.toFixed(2)}
                          </span>
                        </>
                      )}
                    </span>
                  </button>
                ) : (
                  <span
                    style={{
                      background: 'rgba(0,0,0,0.52)',
                      padding: '4px 10px',
                      borderRadius: 999,
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    محتوى ريلز موثّق · يدعم الهدايا والنجوم 3D
                  </span>
                )}
              </div>
            </div>

            {/* Center Play Indicator when Paused */}
            {!playing && !commentsOpen && (
              <div
                style={{
                  alignSelf: 'center',
                  background: 'rgba(0,0,0,0.62)',
                  padding: '10px 18px',
                  borderRadius: 999,
                  fontSize: 13,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <PlayIcon size={16} />
                <span>متوقف مؤقتاً — اضغط للاستمرار</span>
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
                    type="button"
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
                <button type="button" className="reel-rail-btn" onClick={() => onToggleLike(current.id)}>
                  <HeartIcon size={25} active={current.likedByMe} />
                  <span className="tabular-nums">{current.likes.toLocaleString('en-US')}</span>
                </button>

                <button
                  type="button"
                  className="reel-rail-btn"
                  onClick={() => setCommentsOpen((o) => !o)}
                  aria-label="تعليقات الريلز"
                >
                  <CommentIcon size={24} />
                  <span className="tabular-nums">{current.commentsCount}</span>
                </button>

                <button
                  type="button"
                  className="reel-rail-btn"
                  onClick={() => onShareReel(current.title)}
                >
                  <ShareIcon size={23} />
                  <span className="tabular-nums">{current.sharesCount}</span>
                </button>

                <button
                  type="button"
                  className="reel-rail-btn"
                  style={{ color: '#F5B82E' }}
                  onClick={() => onOpenGiftModal(current.authorName)}
                >
                  <GiftIcon size={24} />
                  <span className="tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    {current.starsEarned} <Star3D size={13} />
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Slide-Up Interactive Comments Drawer */}
          {commentsOpen && (
            <div className="reel-comments-drawer" onClick={(e) => e.stopPropagation()}>
              <div className="reel-drawer-head">
                <strong style={{ fontSize: 14 }}>التعليقات ({current.commentsCount})</strong>
                <button
                  type="button"
                  className="icon-btn"
                  style={{ width: 28, height: 28 }}
                  onClick={() => setCommentsOpen(false)}
                  aria-label="إغلاق التعليقات"
                >
                  <CloseIcon size={16} />
                </button>
              </div>

              <div className="reel-drawer-list">
                {reelComments.length === 0 ? (
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', textAlign: 'center', padding: 16 }}>
                    كن أول من يعلّق على هذا الريلز.
                  </div>
                ) : (
                  reelComments.map((c) => (
                    <div key={c.id} style={{ fontSize: 13, lineHeight: 1.4 }}>
                      <strong style={{ marginInlineEnd: 6 }}>{c.author}</strong>
                      <span>{c.text}</span>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{c.timeAgo}</div>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleSubmitComment} className="reel-drawer-form">
                <input
                  type="text"
                  className="form-input"
                  style={{ padding: '7px 10px', fontSize: 13 }}
                  placeholder="أضف تعليقك..."
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                />
                <button type="submit" className="btn-primary" style={{ padding: '7px 12px', fontSize: 12 }}>
                  إرسال
                </button>
              </form>
            </div>
          )}
        </div>

        {/* Up/Down Stepper Buttons beside Player */}
        <div className="reel-vertical-stepper">
          <button
            type="button"
            className="icon-btn"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}
            disabled={safeIndex === 0}
            onClick={() => {
              onChangeIndex(Math.max(0, safeIndex - 1));
              setProgress(0);
              setCommentsOpen(false);
            }}
            aria-label="الريلز السابق"
          >
            <ArrowUpIcon size={18} />
          </button>
          <span className="tabular-nums" style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 700 }}>
            {safeIndex + 1}/{reels.length}
          </span>
          <button
            type="button"
            className="icon-btn"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}
            disabled={safeIndex >= reels.length - 1}
            onClick={() => {
              onChangeIndex(Math.min(reels.length - 1, safeIndex + 1));
              setProgress(0);
              setCommentsOpen(false);
            }}
            aria-label="الريلز التالي"
          >
            <ArrowDownIcon size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};
