import React, { useEffect, useRef, useState } from 'react';
import { MEDIA } from '../data/media';
import {
  buildAttributedDestinationUrl,
  reportVerifiedAdEvent,
  serveTargetedAds,
  submitServedAdLead,
  type AdPlacementSlot,
  type ServedTargetedAd,
} from '../services/adDeliveryService';
import { ChevronLeftIcon, ChevronRightIcon, MegaphoneIcon, VerifiedBadge } from './Icons';

interface TargetedPlacementAdSlotProps {
  placement: AdPlacementSlot;
  compact?: boolean;
  includeSelfForTest?: boolean;
  preloadedAd?: ServedTargetedAd | null;
  onEventLogged?: (msg: string) => void;
}

export const TargetedPlacementAdSlot: React.FC<TargetedPlacementAdSlotProps> = ({
  placement,
  compact = false,
  includeSelfForTest = false,
  preloadedAd = null,
  onEventLogged,
}) => {
  const [servedAd, setServedAd] = useState<ServedTargetedAd | null>(preloadedAd);
  const [slideIdx, setSlideIdx] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [dwellMs, setDwellMs] = useState(0);
  const [leadOpen, setLeadOpen] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadSent, setLeadSent] = useState(false);
  const [submittingLead, setSubmittingLead] = useState(false);

  const slotRef = useRef<HTMLDivElement | null>(null);
  const impressionSentForTokenRef = useRef<string>('');

  // Sync preloadedAd when passed from test bench
  const preloadedToken = preloadedAd?.deliveryTokenId || '';
  const [lastPreloadedToken, setLastPreloadedToken] = useState(preloadedToken);
  if (preloadedAd && preloadedToken !== lastPreloadedToken) {
    setLastPreloadedToken(preloadedToken);
    setServedAd(preloadedAd);
    setDwellMs(0);
    setSlideIdx(0);
  }

  useEffect(() => {
    if (preloadedAd) return;
    let cancelled = false;
    void serveTargetedAds({
      placement,
      limit: 1,
      includeSelfForTest,
    }).then((ads) => {
      if (!cancelled) {
        setServedAd(ads[0] || null);
        setDwellMs(0);
        setSlideIdx(0);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [placement, includeSelfForTest, preloadedAd]);

  useEffect(() => {
    const el = slotRef.current;
    if (!el || !servedAd) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsVisible(entry.isIntersecting && entry.intersectionRatio >= 0.45);
        }
      },
      { threshold: [0, 0.45, 0.8] }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [servedAd]);

  useEffect(() => {
    if (!isVisible || !servedAd) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setDwellMs((prev) => Math.min(10_000, prev + 400));
      }
    }, 400);
    return () => window.clearInterval(timer);
  }, [isVisible, servedAd]);

  useEffect(() => {
    if (
      !servedAd ||
      !servedAd.deliveryTokenId ||
      impressionSentForTokenRef.current === servedAd.deliveryTokenId ||
      dwellMs < 1400
    ) {
      return;
    }
    impressionSentForTokenRef.current = servedAd.deliveryTokenId;
    void reportVerifiedAdEvent({
      deliveryTokenId: servedAd.deliveryTokenId,
      deliveryTokenSecret: servedAd.deliveryTokenSecret,
      eventType: 'impression',
      sandboxSelfTest: includeSelfForTest,
    }).then((res) => {
      if (res.ok && !res.deduplicated) {
        onEventLogged?.(`تم توثيق ظهور حقيقي (Impression) على موضع ${placement}`);
      }
    });
  }, [dwellMs, includeSelfForTest, onEventLogged, placement, servedAd]);

  if (!servedAd) return null;

  const mediaItems =
    servedAd.carouselCards.length > 0
      ? servedAd.carouselCards.map((c) => c.imageUrl).filter(Boolean)
      : servedAd.mediaUrls.length > 0
        ? servedAd.mediaUrls
        : servedAd.mediaUrl
          ? [servedAd.mediaUrl]
          : [];

  const activeSlide = Math.min(slideIdx, Math.max(0, mediaItems.length - 1));
  const activeMediaUrl = mediaItems[activeSlide] || '';
  const activeCard = servedAd.carouselCards[activeSlide];

  const handleCtaClick = () => {
    void reportVerifiedAdEvent({
      deliveryTokenId: servedAd.deliveryTokenId,
      deliveryTokenSecret: servedAd.deliveryTokenSecret,
      eventType: 'click',
      sandboxSelfTest: includeSelfForTest,
    }).then((res) => {
      if (res.ok && !res.deduplicated) {
        onEventLogged?.(`تم توثيق نقرة حقيقية (Click) مع تمرير egclid`);
      }
    });

    if (servedAd.campaignGoal === 'leads') {
      setLeadOpen((o) => !o);
      return;
    }

    const rawDest = activeCard?.destinationUrl || servedAd.destinationUrl;
    const attributedUrl = buildAttributedDestinationUrl(
      rawDest,
      servedAd.deliveryTokenId
    );
    if (attributedUrl) {
      window.open(attributedUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleSubmitLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadName.trim() || !leadPhone.trim() || submittingLead) return;
    setSubmittingLead(true);
    const res = await submitServedAdLead({
      campaignId: servedAd.campaignId,
      leadName,
      leadPhone,
      leadEmail,
    });
    setSubmittingLead(false);
    if (res.ok) {
      setLeadSent(true);
      setLeadOpen(false);
      onEventLogged?.('تم إرسال بيانات العميل المحتمل (Lead Conversion) بنجاح');
    }
  };

  return (
    <article
      ref={slotRef}
      className="post-card"
      data-ad-placement={placement}
      style={{
        border: '1px solid var(--border-subtle)',
        padding: compact ? '12px 14px' : undefined,
      }}
    >
      <div
        className="post-header"
        style={compact ? { padding: '0 0 10px 0' } : undefined}
      >
        <div className="post-author-block">
          <img
            src={servedAd.identityAvatar || MEDIA.postDesk}
            alt={servedAd.identityName}
            className="avatar-circle"
            width={compact ? 34 : 38}
            height={compact ? 34 : 38}
            style={{ width: compact ? 34 : 38, height: compact ? 34 : 38 }}
          />
          <div>
            <div className="post-author-name">
              <span>{servedAd.identityName}</span>
              <VerifiedBadge size={13} />
            </div>
            <div className="post-meta-line">
              <span className="ad-sponsored-tag" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <MegaphoneIcon size={11} />
                <span>مُموّل</span>
              </span>
              <span>·</span>
              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                {servedAd.brandDomain}
              </span>
            </div>
          </div>
        </div>
      </div>

      {servedAd.primaryText && (
        <div
          style={{
            padding: compact ? '0 0 10px 0' : '0 14px 10px',
            fontSize: compact ? 13.5 : 14.5,
            lineHeight: 1.55,
          }}
        >
          <span dir="auto" style={{ unicodeBidi: 'isolate' }}>
            {servedAd.primaryText}
          </span>
        </div>
      )}

      {activeMediaUrl && (
        <div
          className="post-media-wrap post-carousel-wrap"
          style={
            compact
              ? { borderRadius: 12, overflow: 'hidden', maxHeight: 220, marginBottom: 10 }
              : undefined
          }
        >
          {servedAd.format === 'video' && /\.(mp4|webm|mov)(\?|$)/i.test(activeMediaUrl) ? (
            <video
              src={activeMediaUrl}
              className="post-media-img"
              muted
              loop
              autoPlay
              playsInline
              controls
            />
          ) : (
            <img
              src={activeMediaUrl}
              alt={servedAd.headline || servedAd.identityName}
              className="post-media-img"
              loading="lazy"
            />
          )}

          {mediaItems.length > 1 && (
            <>
              <span className="post-carousel-counter tabular-nums" dir="ltr">
                {activeSlide + 1} / {mediaItems.length}
              </span>
              {activeSlide > 0 && (
                <button
                  type="button"
                  className="post-carousel-nav is-prev"
                  aria-label="الشريحة السابقة"
                  onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                >
                  <ChevronRightIcon size={15} />
                </button>
              )}
              {activeSlide < mediaItems.length - 1 && (
                <button
                  type="button"
                  className="post-carousel-nav is-next"
                  aria-label="الشريحة التالية"
                  onClick={() => setSlideIdx((i) => Math.min(mediaItems.length - 1, i + 1))}
                >
                  <ChevronLeftIcon size={15} />
                </button>
              )}
            </>
          )}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          padding: compact ? '6px 0 0' : '10px 14px 12px',
          borderTop: '1px solid var(--border-subtle)',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ flex: 1, minWidth: 160 }}>
          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }} dir="ltr">
            <span style={{ unicodeBidi: 'isolate' }}>{servedAd.brandDomain}</span>
          </div>
          <div style={{ fontSize: 14, fontWeight: 700 }}>
            {activeCard?.headline || servedAd.headline || servedAd.identityName}
          </div>
          {(activeCard?.description || servedAd.description) && (
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {activeCard?.description || servedAd.description}
            </div>
          )}
        </div>
        <button
          type="button"
          className="btn-primary"
          style={{ padding: '8px 16px', fontSize: 13 }}
          onClick={handleCtaClick}
        >
          {leadSent ? 'تم التسجيل ✓' : servedAd.ctaLabel}
        </button>
      </div>

      {leadOpen && !leadSent && (
        <form
          onSubmit={(e) => void handleSubmitLead(e)}
          style={{
            padding: compact ? '10px 0 0' : '10px 14px 14px',
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 700 }}>
            {servedAd.leadFormTitle || 'سجّل بياناتك للتواصل السريع'}
          </div>
          <div className="form-grid-2">
            <input
              type="text"
              className="form-input"
              placeholder="الاسم الكامل"
              value={leadName}
              onChange={(e) => setLeadName(e.target.value)}
              required
            />
            <input
              type="tel"
              className="form-input"
              placeholder="رقم الهاتف"
              dir="ltr"
              value={leadPhone}
              onChange={(e) => setLeadPhone(e.target.value)}
              required
            />
          </div>
          <input
            type="email"
            className="form-input"
            placeholder="البريد الإلكتروني (اختياري)"
            dir="ltr"
            value={leadEmail}
            onChange={(e) => setLeadEmail(e.target.value)}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setLeadOpen(false)}
            >
              إلغاء
            </button>
            <button type="submit" className="btn-primary" disabled={submittingLead}>
              {submittingLead ? 'جارٍ الإرسال...' : 'إرسال الطلب'}
            </button>
          </div>
        </form>
      )}
    </article>
  );
};
