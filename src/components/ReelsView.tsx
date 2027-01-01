import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MEDIA } from '../data/media';
import {
  buildAttributedDestinationUrl,
  reportVerifiedAdEvent,
  serveTargetedAds,
  type ServedTargetedAd,
} from '../services/adDeliveryService';
import type { ReelItem } from '../types/social';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  BookmarkIcon,
  CloseIcon,
  CommentIcon,
  GiftIcon,
  HeartIcon,
  MegaphoneIcon,
  MusicNoteIcon,
  PlayIcon,
  RepostIcon,
  ShareIcon,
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
  onToggleRepost?: (reelId: string) => void;
  onToggleSave?: (reelId: string) => void;
  onAddReelComment: (reelId: string, text: string) => void;
  onClaimReelReward: (reelId: string) => void;
  onShareReel: (reelTitle: string) => void;
  onOpenGiftModal: (targetName: string) => void;
  onOpenPromote?: (title: string, kind: 'post' | 'reel') => void;
  isLoading?: boolean;
  onOpenCreateReel?: () => void;
}

function formatCompactCount(val: number): string {
  if (val >= 1_000_000) {
    return `${(val / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (val >= 1_000) {
    return `${(val / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return val.toLocaleString('en-US');
}

export const ReelsView: React.FC<ReelsViewProps> = ({
  reels,
  activeIndex,
  onChangeIndex,
  defaultShowSubtitles = true,
  onToggleLike,
  onToggleFollow,
  onToggleRepost,
  onToggleSave,
  onAddReelComment,
  onClaimReelReward: _onClaimReelReward,
  onShareReel,
  onOpenGiftModal,
  onOpenPromote,
  isLoading = false,
  onOpenCreateReel,
}) => {
  const [playing, setPlaying] = useState(true);
  const [soundOn, setSoundOn] = useState(false);
  const [progress, setProgress] = useState(14);
  const [showAutoSubs, setShowAutoSubs] = useState(defaultShowSubtitles);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const [captionExpanded, setCaptionExpanded] = useState(false);
  const [heartBurstKey, setHeartBurstKey] = useState(0);
  const [servedReelAd, setServedReelAd] = useState<ServedTargetedAd | null>(null);
  const trackedReelAdTokenRef = useRef<string>('');

  useEffect(() => {
    let cancelled = false;
    void serveTargetedAds({ placement: 'reels', limit: 1 }).then((ads) => {
      if (!cancelled) setServedReelAd(ads[0] || null);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const effectiveReels = useMemo<ReelItem[]>(() => {
    if (!servedReelAd) return reels;
    const media = servedReelAd.mediaUrl || servedReelAd.mediaUrls[0] || MEDIA.reelCoast;
    const isVid = servedReelAd.format === 'video' && /\.(mp4|webm|mov)(\?|$)/i.test(media);
    const adReel: ReelItem = {
      id: `reel-ad-${servedReelAd.deliveryTokenId}`,
      authorName: servedReelAd.identityName,
      authorHandle: servedReelAd.identityHandle,
      authorAvatar: servedReelAd.identityAvatar || MEDIA.postDesk,
      verified: true,
      title: servedReelAd.headline || servedReelAd.identityName,
      caption: servedReelAd.primaryText,
      autoSubtitle: '',
      image: media,
      videoUrl: isVid ? media : undefined,
      durationSec: 15,
      likes: 0,
      likedByMe: false,
      commentsCount: 0,
      sharesCount: 0,
      viewsLabel: 'مُموّل',
      creatorRpmPct: 0,
      following: false,
      starsEarned: 0,
    };
    if (reels.length === 0) return [adReel];
    const insertAt = Math.min(1, reels.length);
    return [...reels.slice(0, insertAt), adReel, ...reels.slice(insertAt)];
  }, [reels, servedReelAd]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const lastWheelAtRef = useRef<number>(0);
  const lastTapAtRef = useRef<number>(0);
  const singleTapTimerRef = useRef<number | null>(null);

  const safeIndex = Math.min(Math.max(0, activeIndex), Math.max(0, effectiveReels.length - 1));
  const current = effectiveReels[safeIndex] || effectiveReels[0];
  const isCurrentServedAd = Boolean(
    servedReelAd && current?.id === `reel-ad-${servedReelAd.deliveryTokenId}`
  );

  useEffect(() => {
    if (
      !isCurrentServedAd ||
      !servedReelAd ||
      !playing ||
      trackedReelAdTokenRef.current === servedReelAd.deliveryTokenId
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      if (trackedReelAdTokenRef.current === servedReelAd.deliveryTokenId) return;
      trackedReelAdTokenRef.current = servedReelAd.deliveryTokenId;
      void reportVerifiedAdEvent({
        deliveryTokenId: servedReelAd.deliveryTokenId,
        deliveryTokenSecret: servedReelAd.deliveryTokenSecret,
        eventType: 'impression',
      });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [isCurrentServedAd, playing, servedReelAd]);

  const goToReel = (nextIdx: number) => {
    const clamped = Math.min(Math.max(0, nextIdx), effectiveReels.length - 1);
    if (clamped === safeIndex) return;
    onChangeIndex(clamped);
    setProgress(0);
    setPlaying(true);
    setCommentsOpen(false);
    setCaptionExpanded(false);
  };

  const stopAmbientAudio = () => {
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  useEffect(() => {
    if (!soundOn || !playing || !current || current.videoUrl) {
      stopAmbientAudio();
      return;
    }
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.016;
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
  }, [soundOn, playing, current, safeIndex]);

  useEffect(() => {
    if (!playing || !current || current.videoUrl) return;
    const durationMs = (current.durationSec || 18) * 1000;
    const stepMs = 180;
    const increment = (stepMs / durationMs) * 100;
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : +(prev + increment).toFixed(2)));
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [playing, current, safeIndex]);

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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowDown' && safeIndex < effectiveReels.length - 1) {
        e.preventDefault();
        goToReel(safeIndex + 1);
      } else if (e.key === 'ArrowUp' && safeIndex > 0) {
        e.preventDefault();
        goToReel(safeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
      }
    };
  }, []);

  if (isLoading && !current) {
    return (
      <div className="reels-stage" style={{ justifyContent: 'center', alignItems: 'center' }} aria-busy="true">
        <div
          className="eg-skeleton eg-skeleton-rect"
          style={{ width: 340, maxWidth: '92vw', height: '72vh', borderRadius: 18 }}
        />
      </div>
    );
  }

  if (!current) {
    return (
      <div className="metric-card eg-empty-state" style={{ maxWidth: 480, margin: '28px auto' }}>
        <strong className="eg-empty-title">لا توجد مقاطع كليبس منشورة بعد</strong>
        <p className="eg-empty-sub">
          كن أول من يشارك مقطع فيديو كليبس عمودي قصير (9:16) مع مجتمع إيجي غرام.
        </p>
        <span className="eg-empty-en" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
          No Clips published yet — upload the first 9:16 vertical clip.
        </span>
        {onOpenCreateReel && (
          <button type="button" className="btn-primary" style={{ marginTop: 8 }} onClick={onOpenCreateReel}>
            نشر أول مقطع كليبس
          </button>
        )}
      </div>
    );
  }

  const handleStageTap = () => {
    if (commentsOpen) {
      setCommentsOpen(false);
      return;
    }

    const now = Date.now();
    if (now - lastTapAtRef.current < 260) {
      if (singleTapTimerRef.current) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      lastTapAtRef.current = 0;
      if (!current.likedByMe) {
        onToggleLike(current.id);
      }
      setHeartBurstKey((k) => k + 1);
      return;
    }

    lastTapAtRef.current = now;
    singleTapTimerRef.current = window.setTimeout(() => {
      setPlaying((p) => !p);
      singleTapTimerRef.current = null;
    }, 240);
  };

  const handleWheelNav = (e: React.WheelEvent<HTMLDivElement>) => {
    if (commentsOpen) return;
    const now = Date.now();
    if (now - lastWheelAtRef.current < 460) return;
    if (e.deltaY > 36 && safeIndex < effectiveReels.length - 1) {
      lastWheelAtRef.current = now;
      goToReel(safeIndex + 1);
    } else if (e.deltaY < -36 && safeIndex > 0) {
      lastWheelAtRef.current = now;
      goToReel(safeIndex - 1);
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (commentsOpen) return;
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (commentsOpen || touchStartYRef.current === null) return;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    const diff = touchStartYRef.current - endY;
    touchStartYRef.current = null;
    if (diff > 48 && safeIndex < effectiveReels.length - 1) {
      goToReel(safeIndex + 1);
    } else if (diff < -48 && safeIndex > 0) {
      goToReel(safeIndex - 1);
    }
  };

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
    <div className="reels-stage reel-ig-stage">
      <div className="reel-ig-viewport-row">
        <div
          className="reel-frame reel-ig-frame"
          onClick={handleStageTap}
          onWheel={handleWheelNav}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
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

          {/* Double-Tap Animated Heart Burst */}
          {heartBurstKey > 0 && (
            <div key={heartBurstKey} className="reel-ig-heart-burst" aria-hidden="true">
              <HeartIcon size={84} active />
            </div>
          )}

          {/* Minimal Center Play Circle When Paused */}
          {!playing && !commentsOpen && (
            <div className="reel-ig-paused-icon" aria-hidden="true">
              <PlayIcon size={28} />
            </div>
          )}

          <div className="reel-scrim reel-ig-scrim">
            {/* Minimal Top Overlay */}
            <div className="reel-ig-topbar" onClick={(e) => e.stopPropagation()}>
              <div className="reel-ig-title">كليبس · Clips</div>
              <div className="reel-ig-top-actions">
                <button
                  type="button"
                  className={`reel-ig-glass-btn ${showAutoSubs ? 'is-active' : ''}`}
                  onClick={() => setShowAutoSubs((s) => !s)}
                  aria-label={showAutoSubs ? 'إخفاء الترجمة' : 'إظهار الترجمة'}
                  title="الترجمة التلقائية"
                >
                  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.02em' }}>CC</span>
                </button>
                <button
                  type="button"
                  className="reel-ig-glass-btn"
                  onClick={() => setSoundOn((s) => !s)}
                  aria-label={soundOn ? 'كتم الصوت' : 'تشغيل الصوت'}
                  title={soundOn ? 'كتم الصوت' : 'تشغيل الصوت'}
                >
                  {soundOn ? <VolumeOnIcon size={17} /> : <VolumeOffIcon size={17} />}
                </button>
              </div>
            </div>

            {/* Bottom Creator Info + Instagram Vertical Action Rail */}
            <div className="reel-ig-bottom" onClick={(e) => e.stopPropagation()}>
              <div className="reel-ig-meta">
                {showAutoSubs && current.autoSubtitle && (
                  <div className="reel-ig-subtitles">{current.autoSubtitle}</div>
                )}

                <div className="reel-ig-author-row">
                  <img
                    src={current.authorAvatar}
                    alt={current.authorName}
                    className="avatar-circle"
                    width={36}
                    height={36}
                    style={{ width: 36, height: 36, border: '1.5px solid rgba(255,255,255,0.92)' }}
                  />
                  <div className="reel-ig-author-name-wrap">
                    <span className="reel-ig-author-name">{current.authorName}</span>
                    {current.verified && <VerifiedBadge size={14} />}
                    {isCurrentServedAd && (
                      <span className="reel-ig-sponsored-tag">مُموّل</span>
                    )}
                  </div>
                  <button
                    type="button"
                    className={`reel-ig-follow-btn ${current.following ? 'is-following' : ''}`}
                    onClick={() => onToggleFollow(current.id)}
                  >
                    {current.following ? 'متابَع' : 'متابعة'}
                  </button>
                </div>

                <div
                  className={`reel-ig-caption ${captionExpanded ? 'is-expanded' : ''}`}
                  onClick={() => setCaptionExpanded((ex) => !ex)}
                >
                  <strong style={{ fontWeight: 600 }}>{current.title}</strong>
                  {current.caption && (
                    <span style={{ opacity: 0.92 }}> — {current.caption}</span>
                  )}
                </div>

                <div className="reel-ig-audio-line">
                  <MusicNoteIcon size={13} />
                  <span className="reel-ig-audio-text">
                    {isCurrentServedAd && servedReelAd
                      ? `إعلان موثق · ${servedReelAd.brandDomain}`
                      : `الصوت الأصلي · ${current.authorName}`}
                  </span>
                </div>

                {isCurrentServedAd && servedReelAd && (
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ marginTop: 8, width: '100%', justifyContent: 'center', borderRadius: 10, padding: '8px 14px' }}
                    onClick={() => {
                      void reportVerifiedAdEvent({
                        deliveryTokenId: servedReelAd.deliveryTokenId,
                        deliveryTokenSecret: servedReelAd.deliveryTokenSecret,
                        eventType: 'click',
                      });
                      const dest = buildAttributedDestinationUrl(
                        servedReelAd.destinationUrl,
                        servedReelAd.deliveryTokenId
                      );
                      if (dest) window.open(dest, '_blank', 'noopener,noreferrer');
                    }}
                  >
                    {servedReelAd.ctaLabel}
                  </button>
                )}
              </div>

              {/* Instagram Vertical Action Rail */}
              <div className="reel-side-rail reel-ig-rail">
                <button
                  type="button"
                  className={`reel-rail-btn reel-ig-action ${current.likedByMe ? 'is-liked' : ''}`}
                  onClick={() => onToggleLike(current.id)}
                  aria-label="إعجاب"
                >
                  <HeartIcon size={27} active={current.likedByMe} />
                  <span className="tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    {formatCompactCount(current.likes)}
                  </span>
                </button>

                <button
                  type="button"
                  className="reel-rail-btn reel-ig-action"
                  onClick={() => setCommentsOpen((o) => !o)}
                  aria-label="التعليقات"
                >
                  <CommentIcon size={26} />
                  <span className="tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    {formatCompactCount(current.commentsCount)}
                  </span>
                </button>

                <button
                  type="button"
                  className={`reel-rail-btn reel-ig-action ${current.repostedByMe ? 'is-reposted' : ''}`}
                  onClick={() => onToggleRepost?.(current.id)}
                  aria-label="إعادة نشر"
                >
                  <RepostIcon size={25} active={current.repostedByMe} />
                  <span className="tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    {formatCompactCount(current.repostsCount ?? 0)}
                  </span>
                </button>

                <button
                  type="button"
                  className="reel-rail-btn reel-ig-action"
                  onClick={() => onShareReel(current.title)}
                  aria-label="مشاركة"
                >
                  <ShareIcon size={25} />
                  <span className="tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    {formatCompactCount(current.sharesCount)}
                  </span>
                </button>

                <button
                  type="button"
                  className="reel-rail-btn reel-ig-action reel-ig-gift"
                  onClick={() => onOpenGiftModal(current.authorName)}
                  aria-label="إرسال هدية"
                  title="إرسال هدية"
                >
                  <GiftIcon size={25} />
                  {current.starsEarned > 0 && (
                    <span className="tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                      {formatCompactCount(current.starsEarned)}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  className={`reel-rail-btn reel-ig-action ${current.savedByMe ? 'is-saved' : ''}`}
                  onClick={() => onToggleSave?.(current.id)}
                  aria-label="حفظ"
                >
                  <BookmarkIcon size={24} active={current.savedByMe} />
                </button>

                {onOpenPromote && (
                  <button
                    type="button"
                    className="reel-rail-btn reel-ig-action"
                    onClick={() => onOpenPromote(current.title || current.authorName, 'reel')}
                    aria-label="ترويج الفيديو"
                    title="ترويج الفيديو عبر التطبيق"
                  >
                    <MegaphoneIcon size={22} />
                    <span style={{ fontSize: 10, fontWeight: 700 }}>ترويج</span>
                  </button>
                )}

                <div
                  className={`reel-ig-audio-disc ${playing ? 'is-spinning' : ''}`}
                  title={`الصوت الأصلي · ${current.authorName}`}
                >
                  <img
                    src={current.authorAvatar}
                    alt={current.authorName}
                    width={30}
                    height={30}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Flush Edge-to-Edge Hairline Bottom Scrubber */}
          <div
            className="reel-ig-progress-track"
            onClick={handleScrub}
            title="اضغط للتقديم أو الترجيع"
          >
            <div className="reel-ig-progress-fill" style={{ width: `${progress}%` }} />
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
                    كن أول من يعلّق على هذا المقطع في كليبس.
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

        {/* Desktop Subtle Vertical Stepper */}
        <div className="reel-vertical-stepper">
          <button
            type="button"
            className="icon-btn"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}
            disabled={safeIndex === 0}
            onClick={() => goToReel(safeIndex - 1)}
            aria-label="المقطع السابق في كليبس"
          >
            <ArrowUpIcon size={18} />
          </button>
          <span className="tabular-nums" style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 700 }} dir="ltr">
            {safeIndex + 1}/{reels.length}
          </span>
          <button
            type="button"
            className="icon-btn"
            style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-hairline)' }}
            disabled={safeIndex >= reels.length - 1}
            onClick={() => goToReel(safeIndex + 1)}
            aria-label="المقطع التالي في كليبس"
          >
            <ArrowDownIcon size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};
