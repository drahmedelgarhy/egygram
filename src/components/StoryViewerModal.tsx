import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MEDIA } from '../data/media';
import {
  buildAttributedDestinationUrl,
  reportVerifiedAdEvent,
  serveTargetedAds,
} from '../services/adDeliveryService';
import type { StoryItem } from '../types/social';
import { EgygramLockup } from './BrandLogo';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  EyeIcon,
  GiftIcon,
  HeartIcon,
  ShareIcon,
  TrashIcon,
} from './Icons';

interface StoryViewerModalProps {
  stories: StoryItem[];
  activeStory: StoryItem | null;
  currentUserId?: string | null;
  onSelectStory: (story: StoryItem) => void;
  onClose: () => void;
  onToggleLike?: (story: StoryItem) => void;
  onSendReply?: (story: StoryItem, text: string) => Promise<void> | void;
  onOpenGift?: (story: StoryItem) => void;
  onDeleteStory?: (story: StoryItem) => Promise<void> | void;
  onNotify?: (msg: string) => void;
}

const STORY_DURATION_MS = 6500;

export const StoryViewerModal: React.FC<StoryViewerModalProps> = ({
  stories,
  activeStory,
  currentUserId,
  onSelectStory,
  onClose,
  onToggleLike,
  onSendReply,
  onOpenGift,
  onDeleteStory,
  onNotify,
}) => {
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [replyDraft, setReplyDraft] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [sponsoredStory, setSponsoredStory] = useState<StoryItem | null>(null);
  const trackedStoryAdTokensRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!activeStory) return;
    let cancelled = false;
    void serveTargetedAds({ placement: 'stories', limit: 1 }).then((ads) => {
      if (cancelled || !ads[0]) return;
      const ad = ads[0];
      const media = ad.mediaUrl || ad.mediaUrls[0] || MEDIA.postNile;
      setSponsoredStory({
        id: `story-ad-${ad.deliveryTokenId}`,
        name: ad.identityName,
        handle: ad.identityHandle,
        avatar: ad.identityAvatar || MEDIA.postDesk,
        seen: false,
        media,
        caption: ad.primaryText || ad.headline,
        timeAgo: 'مُموّل',
        sponsoredAd: {
          deliveryTokenId: ad.deliveryTokenId,
          deliveryTokenSecret: ad.deliveryTokenSecret,
          campaignId: ad.campaignId,
          ctaLabel: ad.ctaLabel,
          destinationUrl: ad.destinationUrl,
          brandDomain: ad.brandDomain,
        },
      });
    });
    return () => {
      cancelled = true;
    };
  }, [activeStory]);

  const effectiveStories = useMemo(() => {
    if (!sponsoredStory) return stories;
    if (stories.some((s) => s.id === sponsoredStory.id)) return stories;
    return [...stories, sponsoredStory];
  }, [stories, sponsoredStory]);

  const activeIndex = activeStory ? effectiveStories.findIndex((s) => s.id === activeStory.id) : -1;
  const current = activeIndex >= 0 ? effectiveStories[activeIndex] : activeStory;
  const prevStory = activeIndex > 0 ? effectiveStories[activeIndex - 1] : null;
  const nextStory = activeIndex >= 0 && activeIndex < effectiveStories.length - 1 ? effectiveStories[activeIndex + 1] : null;

  const goNext = useCallback(() => {
    if (nextStory) {
      setProgress(0);
      onSelectStory(nextStory);
    } else {
      onClose();
    }
  }, [nextStory, onSelectStory, onClose]);

  const goPrev = useCallback(() => {
    if (prevStory) {
      setProgress(0);
      onSelectStory(prevStory);
    } else {
      setProgress(0);
    }
  }, [prevStory, onSelectStory]);

  // Reset progress cleanly when switching story
  const currentId = current?.id || '';
  const [lastStoryId, setLastStoryId] = useState(currentId);
  if (currentId !== lastStoryId) {
    setLastStoryId(currentId);
    setProgress(0);
    setReplyDraft('');
  }

  // Smooth live progress bar tick
  useEffect(() => {
    if (!current || paused) return;
    const stepMs = 50;
    const delta = (stepMs / STORY_DURATION_MS) * 100;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev + delta >= 100) {
          window.clearInterval(timer);
          window.setTimeout(() => goNext(), 20);
          return 100;
        }
        return prev + delta;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [current, paused, goNext]);

  // Keyboard navigation (Escape, ArrowLeft/Right, Space)
  useEffect(() => {
    if (!current) return;
    const onKey = (e: KeyboardEvent) => {
      if (document.activeElement?.tagName === 'INPUT') {
        if (e.key === 'Escape') onClose();
        return;
      }
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') goNext(); // RTL: Left moves forward
      else if (e.key === 'ArrowRight') goPrev(); // RTL: Right moves back
      else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current, onClose, goNext, goPrev]);

  // Verified server impression after 1.5s dwell on a sponsored story
  useEffect(() => {
    const sp = current?.sponsoredAd;
    if (!sp || paused || trackedStoryAdTokensRef.current.has(sp.deliveryTokenId)) return;
    const t = window.setTimeout(() => {
      if (trackedStoryAdTokensRef.current.has(sp.deliveryTokenId)) return;
      trackedStoryAdTokensRef.current.add(sp.deliveryTokenId);
      void reportVerifiedAdEvent({
        deliveryTokenId: sp.deliveryTokenId,
        deliveryTokenSecret: sp.deliveryTokenSecret,
        eventType: 'impression',
      });
    }, 1500);
    return () => window.clearTimeout(t);
  }, [current, paused]);

  if (!current) return null;

  const isOwnStory = Boolean(currentUserId && current.authorUserId && current.authorUserId === currentUserId);

  const handleSubmitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = replyDraft.trim();
    if (!clean || !onSendReply || sendingReply) return;
    setSendingReply(true);
    try {
      await onSendReply(current, clean);
      setReplyDraft('');
      setPaused(false);
    } finally {
      setSendingReply(false);
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/`;
    if (navigator.share) {
      await navigator.share({ title: `قصة ${current.name}`, text: current.caption || current.name, url: shareUrl }).catch(() => {});
      return;
    }
    await navigator.clipboard?.writeText(shareUrl).catch(() => {});
    onNotify?.('تم نسخ رابط القصة للمشاركة');
  };

  return (
    <div
      className="story-theater-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`قصة ${current.name}`}
    >
      {/* Top Cinema Bar (Instagram Web Exact Structure) */}
      <div className="story-theater-topbar" onClick={(e) => e.stopPropagation()}>
        <EgygramLockup size="sm" theme="dark" />
        <button
          type="button"
          className="story-theater-close"
          onClick={onClose}
          aria-label="إغلاق عرض القصص"
        >
          <CloseIcon size={22} />
        </button>
      </div>

      {/* Main Theater Row: [Prev Preview] <- [Active 9:16 Stage] -> [Next Preview] */}
      <div className="story-theater-row" onClick={(e) => e.stopPropagation()}>
        {/* Right-side Previous Story Card (RTL) */}
        <div className="story-side-slot">
          {prevStory ? (
            <button
              type="button"
              className="story-side-preview"
              onClick={goPrev}
              aria-label={`القصة السابقة: ${prevStory.name}`}
            >
              <img src={prevStory.media} alt={prevStory.name} className="story-side-bg" />
              <div className="story-side-overlay">
                <img src={prevStory.avatar} alt="" className="avatar-circle" width={46} height={46} style={{ width: 46, height: 46, border: '2px solid #FFFFFF' }} />
                <span className="story-side-name">{prevStory.name}</span>
                <span className="story-side-time">{prevStory.timeAgo}</span>
              </div>
            </button>
          ) : null}
        </div>

        {/* Prev Arrow */}
        <button
          type="button"
          className="story-nav-arrow"
          onClick={goPrev}
          disabled={!prevStory}
          style={{ opacity: prevStory ? 1 : 0.25 }}
          aria-label="القصة السابقة"
        >
          <ChevronRightIcon size={20} />
        </button>

        {/* Active 9:16 Instagram Cinema Story Stage */}
        <div
          className="story-active-stage"
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('button, input, form')) return;
            setPaused(true);
          }}
          onPointerUp={() => setPaused(false)}
        >
          {/* Ambient Blurred Fill + Crisp Uncropped Media */}
          <img src={current.media} alt="" aria-hidden="true" className="story-media-ambient" />
          <img src={current.media} alt={current.name} className="story-media-main" />

          {/* Protective Top Scrim Gradient (Guarantees Crisp White Text Over Bright Photos!) */}
          <div className="story-scrim-top">
            {/* Multi-Segment Live Progress Bars */}
            <div className="story-segments-row">
              {(effectiveStories.length > 0 ? effectiveStories : [current]).map((st, idx) => {
                const fill =
                  idx < activeIndex ? 100 : idx === activeIndex ? Math.min(100, Math.max(0, progress)) : 0;
                return (
                  <div key={st.id} className="story-segment-track">
                    <div className="story-segment-fill" style={{ width: `${fill}%` }} />
                  </div>
                );
              })}
            </div>

            {/* Author Row + Controls */}
            <div className="story-header-bar">
              <div className="story-author-info">
                <img
                  src={current.avatar}
                  alt={current.name}
                  className="avatar-circle"
                  width={36}
                  height={36}
                  style={{ width: 36, height: 36, border: '1.5px solid rgba(255,255,255,0.85)' }}
                />
                <div style={{ minWidth: 0 }}>
                  <div className="story-author-name">{current.name}</div>
                  <div className="story-author-meta">
                    <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@{current.handle}</span>
                    <span>·</span>
                    <span>{current.timeAgo}</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  className="story-glass-pill-btn"
                  onClick={() => setPaused((p) => !p)}
                  aria-label={paused ? 'تشغيل' : 'إيقاف مؤقت'}
                  title={paused ? 'تشغيل' : 'إيقاف مؤقت'}
                >
                  {paused ? '▶' : '❚❚'}
                </button>
                {isOwnStory && onDeleteStory ? (
                  <button
                    type="button"
                    className="story-glass-pill-btn"
                    disabled={deleting}
                    onClick={async () => {
                      setDeleting(true);
                      try {
                        await onDeleteStory(current);
                      } finally {
                        setDeleting(false);
                      }
                    }}
                    aria-label="حذف قصتك"
                    title="حذف القصة"
                  >
                    <TrashIcon size={15} />
                  </button>
                ) : null}
              </div>
            </div>
          </div>

          {/* Invisible Left/Right Tap Zones (Mobile-Friendly Story Switching) */}
          <button
            type="button"
            className="story-tap-zone is-prev"
            onClick={goPrev}
            aria-label="السابق"
          />
          <button
            type="button"
            className="story-tap-zone is-next"
            onClick={goNext}
            aria-label="التالي"
          />

          {/* Protective Bottom Scrim + Caption + Interactive Reply / Like / Gift Bar */}
          <div className="story-scrim-bottom">
            {current.caption ? (
              <div className="story-caption-box">{current.caption}</div>
            ) : null}

            {current.sponsoredAd ? (
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ width: '100%', justifyContent: 'center', padding: '10px 18px', borderRadius: 999 }}
                  onClick={() => {
                    const sp = current.sponsoredAd;
                    if (!sp) return;
                    void reportVerifiedAdEvent({
                      deliveryTokenId: sp.deliveryTokenId,
                      deliveryTokenSecret: sp.deliveryTokenSecret,
                      eventType: 'click',
                    });
                    const dest = buildAttributedDestinationUrl(sp.destinationUrl, sp.deliveryTokenId);
                    if (dest) window.open(dest, '_blank', 'noopener,noreferrer');
                  }}
                >
                  <span>{current.sponsoredAd.ctaLabel}</span>
                  <span dir="ltr" style={{ fontSize: 11, opacity: 0.85, unicodeBidi: 'isolate' }}>
                    ({current.sponsoredAd.brandDomain})
                  </span>
                </button>
              </div>
            ) : null}

            <div className="story-footer-bar">
              {isOwnStory ? (
                <div className="story-owner-stats">
                  <EyeIcon size={16} />
                  <span className="tabular-nums">{current.viewsCount ?? 0} مشاهدة</span>
                  <span>·</span>
                  <HeartIcon size={15} active />
                  <span className="tabular-nums">{current.likesCount ?? 0} إعجاب</span>
                </div>
              ) : (
                <form className="story-reply-form" onSubmit={(e) => void handleSubmitReply(e)}>
                  <input
                    type="text"
                    className="story-reply-input"
                    placeholder={`رد على ${current.name}...`}
                    value={replyDraft}
                    onFocus={() => setPaused(true)}
                    onBlur={() => {
                      if (!replyDraft.trim()) setPaused(false);
                    }}
                    onChange={(e) => setReplyDraft(e.target.value)}
                  />
                  {replyDraft.trim() ? (
                    <button type="submit" className="story-reply-send" disabled={sendingReply}>
                      إرسال
                    </button>
                  ) : null}
                </form>
              )}

              <div className="story-footer-actions">
                {onToggleLike ? (
                  <button
                    type="button"
                    className={`story-action-circle ${current.likedByMe ? 'is-liked' : ''}`}
                    onClick={() => onToggleLike(current)}
                    aria-label="إعجاب بالقصة"
                  >
                    <HeartIcon size={20} active={current.likedByMe} />
                  </button>
                ) : null}
                {onOpenGift && !isOwnStory ? (
                  <button
                    type="button"
                    className="story-action-circle"
                    onClick={() => {
                      setPaused(true);
                      onOpenGift(current);
                    }}
                    aria-label="إرسال هدية 3D"
                    title="إرسال هدية 3D"
                  >
                    <GiftIcon size={19} />
                  </button>
                ) : null}
                <button
                  type="button"
                  className="story-action-circle"
                  onClick={() => void handleShare()}
                  aria-label="مشاركة القصة"
                  title="مشاركة"
                >
                  <ShareIcon size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Next Arrow */}
        <button
          type="button"
          className="story-nav-arrow"
          onClick={goNext}
          disabled={!nextStory}
          style={{ opacity: nextStory ? 1 : 0.25 }}
          aria-label="القصة التالية"
        >
          <ChevronLeftIcon size={20} />
        </button>

        {/* Left-side Next Story Preview Card (RTL) */}
        <div className="story-side-slot">
          {nextStory ? (
            <button
              type="button"
              className="story-side-preview"
              onClick={goNext}
              aria-label={`القصة التالية: ${nextStory.name}`}
            >
              <img src={nextStory.media} alt={nextStory.name} className="story-side-bg" />
              <div className="story-side-overlay">
                <img src={nextStory.avatar} alt="" className="avatar-circle" width={46} height={46} style={{ width: 46, height: 46, border: '2px solid #FFFFFF' }} />
                <span className="story-side-name">{nextStory.name}</span>
                <span className="story-side-time">{nextStory.timeAgo}</span>
              </div>
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
};
