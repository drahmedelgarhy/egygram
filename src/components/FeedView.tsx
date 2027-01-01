import React, { useEffect, useRef, useState } from 'react';
import type { AttentionProof } from '../services/financeService';
import {
  SAVED_COLLECTIONS,
  type FeedMood,
  type PostItem,
  type ReportReason,
  type StoryItem,
} from '../types/social';
import {
  BookOpenIcon,
  BookmarkIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  CommentIcon,
  FlagIcon,
  GiftIcon,
  HeartIcon,
  MegaphoneIcon,
  MoreDotsIcon,
  PageFlagIcon,
  PollIcon,
  RepostIcon,
  ShareIcon,
  VerifiedBadge,
} from './Icons';
import { TargetedPlacementAdSlot } from './TargetedPlacementAdSlot';

interface FeedViewProps {
  stories: StoryItem[];
  posts: PostItem[];
  mood: FeedMood;
  onMoodChange: (m: FeedMood) => void;
  onOpenStory: (story: StoryItem) => void;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string, collectionName?: string) => void;
  onAddComment: (postId: string, text: string, parentCommentId?: string) => void;
  onClaimAdReward: (postId: string, attentionProof?: AttentionProof) => void;
  onSubmitAdLead?: (
    post: PostItem,
    payload: { leadName: string; leadPhone: string; leadEmail: string; leadNote: string }
  ) => Promise<boolean> | void;
  onVotePoll?: (postId: string, optionIndex: number) => void;
  onToggleRepost?: (postId: string) => void;
  onQuotePost?: (post: PostItem, quoteText: string) => void;
  onOpenGiftModal: (targetName: string, postId?: string) => void;
  onOpenPromote?: (title: string, kind: 'post' | 'reel') => void;
  onReportPost?: (post: PostItem, reason: ReportReason, details: string) => void;
  hasMorePosts?: boolean;
  loadingMorePosts?: boolean;
  isLoading?: boolean;
  onLoadMorePosts?: () => void;
  onOpenCreatePost?: () => void;
  onOpenCreateStory?: () => void;
  myAvatar?: string;
}

const SponsoredAdFooter: React.FC<{
  post: PostItem;
  onClaimAdReward: (postId: string, attentionProof?: AttentionProof) => void;
  onSubmitAdLead?: (
    post: PostItem,
    payload: { leadName: string; leadPhone: string; leadEmail: string; leadNote: string }
  ) => Promise<boolean> | void;
}> = ({ post, onClaimAdReward, onSubmitAdLead }) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [dwellMs, setDwellMs] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [humanInteraction, setHumanInteraction] = useState(false);
  const [leadFormOpen, setLeadFormOpen] = useState(false);
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadEmail, setLeadEmail] = useState('');
  const [leadNote, setLeadNote] = useState('');
  const [leadSent, setLeadSent] = useState(false);
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const autoClaimedRef = useRef(false);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || post.adConfig?.claimedByMe) return;

    const markHuman = () => setHumanInteraction(true);
    window.addEventListener('pointerdown', markHuman, { passive: true });
    window.addEventListener('scroll', markHuman, { passive: true });
    window.addEventListener('keydown', markHuman, { passive: true });

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsVisible(entry.isIntersecting && entry.intersectionRatio >= 0.4);
        }
      },
      { threshold: [0, 0.4, 0.8] }
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      window.removeEventListener('pointerdown', markHuman);
      window.removeEventListener('scroll', markHuman);
      window.removeEventListener('keydown', markHuman);
    };
  }, [post.adConfig?.claimedByMe]);

  useEffect(() => {
    if (!isVisible || post.adConfig?.claimedByMe) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setDwellMs((prev) => Math.min(15_000, prev + 500));
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [isVisible, post.adConfig?.claimedByMe]);

  // Silent Proof-of-Attention impression verification in the background
  useEffect(() => {
    if (
      autoClaimedRef.current ||
      !post.adConfig ||
      post.adConfig.claimedByMe ||
      !isVisible ||
      !humanInteraction ||
      dwellMs < 5000
    ) {
      return;
    }
    autoClaimedRef.current = true;
    onClaimAdReward(post.id, {
      viewDurationMs: dwellMs,
      viewportVisible: isVisible,
      humanInteraction,
      webdriver: Boolean(navigator.webdriver),
    });
  }, [dwellMs, humanInteraction, isVisible, onClaimAdReward, post.adConfig, post.id]);

  if (!post.adConfig) return null;

  const triggerSilentProof = () => {
    if (post.adConfig?.claimedByMe || autoClaimedRef.current) return;
    autoClaimedRef.current = true;
    onClaimAdReward(post.id, {
      viewDurationMs: Math.max(5200, dwellMs),
      viewportVisible: true,
      humanInteraction: true,
      webdriver: Boolean(navigator.webdriver),
    });
  };

  const handlePrimaryCta = () => {
    if (post.adConfig?.campaignGoal === 'leads') {
      setLeadFormOpen((prev) => !prev);
      return;
    }
    const targetUrl = post.adConfig?.appStoreUrl || post.adConfig?.destinationUrl;
    if (targetUrl && targetUrl.startsWith('https://')) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
    triggerSilentProof();
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadName.trim() || !leadPhone.trim() || !onSubmitAdLead) return;
    setLeadSubmitting(true);
    const res = await onSubmitAdLead(post, {
      leadName: leadName.trim(),
      leadPhone: leadPhone.trim(),
      leadEmail: leadEmail.trim(),
      leadNote: leadNote.trim(),
    });
    setLeadSubmitting(false);
    if (res !== false) {
      setLeadSent(true);
      setLeadFormOpen(false);
      triggerSilentProof();
    }
  };

  return (
    <div ref={cardRef}>
      <div className="ad-cta-strip">
        <div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{post.adConfig.brandDomain}</span>
            {post.adConfig.campaignGoal === 'leads' && (
              <span className="ads-goal-badge-mini">نموذج تسجيل فوري</span>
            )}
            {post.adConfig.campaignGoal === 'app_installs' && (
              <span className="ads-goal-badge-mini">تثبيت تطبيق</span>
            )}
          </div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>{post.authorName}</div>
        </div>
        <button
          type="button"
          className="btn-primary"
          style={{ padding: '7px 14px', fontSize: 13 }}
          onClick={handlePrimaryCta}
        >
          {leadSent ? 'تم إرسال بياناتك ✓' : post.adConfig.ctaLabel}
        </button>
      </div>

      {leadFormOpen && !leadSent && (
        <form className="lead-form-inline" onSubmit={handleLeadSubmit}>
          <div className="lead-form-inline-head">
            <strong>{post.adConfig.leadFormTitle || 'اطلب عرضاً أو تواصل مباشر'}</strong>
            <span>سيتم إرسال بياناتك بأمان إلى {post.authorName} فقط</span>
          </div>
          <div className="lead-form-inline-grid">
            <input
              type="text"
              className="form-input"
              placeholder="الاسم الكامل *"
              value={leadName}
              onChange={(e) => setLeadName(e.target.value)}
              required
            />
            <input
              type="tel"
              dir="ltr"
              className="form-input"
              placeholder="+20 10..."
              value={leadPhone}
              onChange={(e) => setLeadPhone(e.target.value)}
              required
            />
            <input
              type="email"
              dir="ltr"
              className="form-input"
              placeholder="email@domain.com"
              value={leadEmail}
              onChange={(e) => setLeadEmail(e.target.value)}
            />
            <input
              type="text"
              className="form-input"
              placeholder="ملاحظة مختصرة أو طلبك"
              value={leadNote}
              onChange={(e) => setLeadNote(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '6px 12px', fontSize: 12 }}
              onClick={() => setLeadFormOpen(false)}
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="btn-primary"
              style={{ padding: '6px 14px', fontSize: 12 }}
              disabled={leadSubmitting}
            >
              {leadSubmitting ? 'جاري الإرسال...' : 'إرسال الطلب الفوري'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

const MOOD_TABS: { id: FeedMood; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'following', label: 'المتابَعون' },
  { id: 'text', label: 'منشورات نصية' },
  { id: 'pages', label: 'الصفحات' },
  { id: 'sponsored', label: 'عروض وإعلانات' },
];

export const FeedView: React.FC<FeedViewProps> = ({
  stories,
  posts,
  mood,
  onMoodChange,
  onOpenStory,
  onToggleLike,
  onToggleSave,
  onAddComment,
  onClaimAdReward,
  onSubmitAdLead,
  onVotePoll,
  onToggleRepost,
  onQuotePost,
  onOpenGiftModal,
  onOpenPromote,
  onReportPost,
  hasMorePosts = false,
  loadingMorePosts = false,
  isLoading = false,
  onLoadMorePosts,
  onOpenCreatePost,
  onOpenCreateStory,
  myAvatar,
}) => {
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [replyTarget, setReplyTarget] = useState<
    Record<string, { id: string; author: string } | undefined>
  >({});
  const [carouselIdx, setCarouselIdx] = useState<Record<string, number>>({});
  const [repostMenuPostId, setRepostMenuPostId] = useState<string | null>(null);
  const [quoteDrafts, setQuoteDrafts] = useState<Record<string, string>>({});
  const [collectionMenuPostId, setCollectionMenuPostId] = useState<string | null>(null);
  const [readModePost, setReadModePost] = useState<PostItem | null>(null);
  const [reportMenuPostId, setReportMenuPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>('spam');
  const [reportDetails, setReportDetails] = useState('');
  const [expandedPosts, setExpandedPosts] = useState<Record<string, boolean>>({});

  const getCompactCopy = (postId: string, rawText: string, maxLen = 88) => {
    const clean = rawText.trim();
    const isLong = clean.length > maxLen;
    const isExpanded = Boolean(expandedPosts[postId]);
    if (!isLong || isExpanded) {
      return { text: clean, isLong, isExpanded };
    }
    const sliced = clean.slice(0, maxLen);
    const lastSpace = sliced.lastIndexOf(' ');
    const short = (lastSpace > 45 ? sliced.slice(0, lastSpace) : sliced).trimEnd();
    return { text: `${short}...`, isLong, isExpanded };
  };

  const visiblePosts = posts.filter((p) => mood === 'all' || p.moodTags.includes(mood));

  const submitComment = (postId: string) => {
    const draft = (commentDrafts[postId] || '').trim();
    if (!draft) return;
    const activeReply = replyTarget[postId];
    onAddComment(postId, draft, activeReply?.id);
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    setReplyTarget((prev) => ({ ...prev, [postId]: undefined }));
  };

  return (
    <div className="feed-column">
      {/* Feed Mood Tuner */}
      <div className="mood-tuner" role="tablist" aria-label="تصفية خلاصة المنشورات">
        {MOOD_TABS.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={mood === tab.id}
            className={`mood-chip ${mood === tab.id ? 'is-active' : ''}`}
            onClick={() => onMoodChange(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Stories Tray */}
      {isLoading ? (
        <div className="stories-card" aria-label="جاري تحميل القصص" aria-busy="true">
          {[1, 2, 3, 4, 5].map((idx) => (
            <div key={idx} className="story-item" style={{ pointerEvents: 'none' }}>
              <div className="eg-skeleton eg-skeleton-circle" style={{ width: 62, height: 62 }} />
              <div className="eg-skeleton eg-skeleton-line" style={{ width: 46, height: 10, marginTop: 6 }} />
            </div>
          ))}
        </div>
      ) : (stories.length > 0 || onOpenCreateStory) ? (
        <div className="stories-card" aria-label="القصص">
          {onOpenCreateStory ? (
            <button
              type="button"
              className="story-item"
              onClick={onOpenCreateStory}
              title="إضافة قصة (24 ساعة)"
            >
              <div
                className="story-ring-wrap is-seen"
                style={{ position: 'relative' }}
              >
                <div className="story-ring-inner">
                  {myAvatar ? (
                    <img
                      src={myAvatar}
                      alt="قصتك"
                      className="avatar-circle"
                      width={56}
                      height={56}
                      style={{ width: 56, height: 56 }}
                    />
                  ) : (
                    <span
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: '50%',
                        background: 'var(--bg-elevated)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 22,
                        fontWeight: 700,
                      }}
                    >
                      +
                    </span>
                  )}
                </div>
                <span
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    insetInlineEnd: 0,
                    width: 20,
                    height: 20,
                    borderRadius: '50%',
                    background: 'var(--accent-blue)',
                    color: '#FFFFFF',
                    border: '2px solid var(--bg-surface)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 13,
                    fontWeight: 800,
                    lineHeight: 1,
                  }}
                >
                  +
                </span>
              </div>
              <span className="story-name" style={{ fontWeight: 600 }}>قصتك</span>
            </button>
          ) : null}
          {stories.map((story) => (
            <button
              key={story.id}
              className="story-item"
              onClick={() => onOpenStory(story)}
            >
              <div className={`story-ring-wrap ${story.seen ? 'is-seen' : ''}`}>
                <div className="story-ring-inner">
                  <img
                    src={story.avatar}
                    alt={story.name}
                    className="avatar-circle"
                    width={56}
                    height={56}
                    style={{ width: 56, height: 56 }}
                  />
                </div>
              </div>
              <span className="story-name">{story.name}</span>
            </button>
          ))}
        </div>
      ) : null}

      {/* Loading Skeletons (Production Clean Mode) */}
      {isLoading && visiblePosts.length === 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }} aria-busy="true">
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="post-card eg-skeleton-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="eg-skeleton eg-skeleton-circle" style={{ width: 38, height: 38 }} />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div className="eg-skeleton eg-skeleton-line" style={{ width: '36%', height: 12 }} />
                  <div className="eg-skeleton eg-skeleton-line" style={{ width: '22%', height: 10 }} />
                </div>
              </div>
              <div className="eg-skeleton eg-skeleton-line" style={{ width: '88%', height: 13 }} />
              <div className="eg-skeleton eg-skeleton-line" style={{ width: '64%', height: 13 }} />
              <div className="eg-skeleton eg-skeleton-rect" style={{ width: '100%', height: 220 }} />
            </div>
          ))}
        </div>
      )}

      {/* Clean Bilingual Empty State (Production Clean Mode) */}
      {!isLoading && visiblePosts.length === 0 && (
        <div className="post-card eg-empty-state">
          <strong className="eg-empty-title">لا توجد منشورات في هذا القسم بعد</strong>
          <p className="eg-empty-sub">
            ابدأ بنشر أول فكرة أو صورة أو استطلاع لتظهر هنا لمتابعيك على إيجي غرام.
          </p>
          <span className="eg-empty-en" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
            No posts here yet — publish your first post to kick off the live feed.
          </span>
          {onOpenCreatePost && (
            <button type="button" className="btn-primary" style={{ marginTop: 8 }} onClick={onOpenCreatePost}>
              إنشاء أول منشور
            </button>
          )}
        </div>
      )}

      {/* Targeted Auction Ad Slot for Sponsored Tab or Organic Feed */}
      {(mood === 'all' || mood === 'sponsored') && (
        <TargetedPlacementAdSlot placement="feed" />
      )}

      {/* Posts Feed */}
      {visiblePosts.map((post) => (
        <article key={post.id} className="post-card">
          {/* Header */}
          <div className="post-header">
            <div className="post-author-block">
              <img
                src={post.authorAvatar}
                alt={post.authorName}
                className="avatar-circle"
                width={38}
                height={38}
                style={{ width: 38, height: 38 }}
              />
              <div>
                <div className="post-author-name">
                  <span>{post.authorName}</span>
                  {post.authorVerified && <VerifiedBadge size={14} />}
                  {post.isPage && (
                    <span className="page-type-tag">
                      <PageFlagIcon size={11} /> صفحة
                    </span>
                  )}
                </div>
                <div className="post-meta-line">
                  <span className={post.kind === 'ad' ? 'ad-sponsored-tag' : ''}>
                    {post.timeAgo}
                  </span>
                  {post.location && (
                    <>
                      <span>·</span>
                      <span>{post.location}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div style={{ position: 'relative' }}>
              <button
                className="icon-btn"
                aria-label="خيارات المنشور والإبلاغ"
                onClick={() => {
                  setReportMenuPostId((prev) => (prev === post.id ? null : post.id));
                  setReportDetails('');
                }}
              >
                <MoreDotsIcon size={18} />
              </button>
              {reportMenuPostId === post.id && (
                <div className="report-popover" role="dialog" aria-label="إبلاغ عن المنشور">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 13 }}>
                    <FlagIcon size={14} />
                    <span>إبلاغ عن المحتوى المخالف</span>
                  </div>
                  <select
                    className="form-input"
                    style={{ fontSize: 12, padding: '6px 8px' }}
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value as ReportReason)}
                  >
                    <option value="spam">رسائل مزعجة (Spam)</option>
                    <option value="scam">احتيال أو روابط مضللة</option>
                    <option value="bot_fraud">تلاعب بوتات / إعلانات وهمية</option>
                    <option value="harassment">إساءة أو خطاب كراهية</option>
                    <option value="copyright">انتهاك حقوق الملكية</option>
                    <option value="other">مخالفة أخرى</option>
                  </select>
                  <input
                    className="form-input"
                    style={{ fontSize: 12, padding: '6px 8px' }}
                    placeholder="تفاصيل إضافية (اختياري)..."
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    maxLength={300}
                  />
                  <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: '5px 10px', fontSize: 12 }}
                      onClick={() => setReportMenuPostId(null)}
                    >
                      إلغاء
                    </button>
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ padding: '5px 10px', fontSize: 12 }}
                      onClick={() => {
                        onReportPost?.(post, reportReason, reportDetails);
                        setReportMenuPostId(null);
                        setReportDetails('');
                      }}
                    >
                      إرسال البلاغ
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Text-Only Post Body (100% Facebook Typography) */}
          {post.kind === 'text' && (() => {
            const copy = getCompactCopy(post.id, post.text, 130);
            return (
              <div className="post-text-card-featured">
                <span dir="auto" style={{ unicodeBidi: 'isolate' }}>{copy.text}</span>
                {copy.isLong && (
                  <>
                    {' '}
                    <button
                      type="button"
                      className="post-more-btn"
                      onClick={() =>
                        setExpandedPosts((prev) => ({ ...prev, [post.id]: !copy.isExpanded }))
                      }
                    >
                      {copy.isExpanded ? 'عرض أقل' : 'المزيد'}
                    </button>
                  </>
                )}
              </div>
            );
          })()}

          {/* Read Mode trigger for genuinely long text-only posts */}
          {post.kind === 'text' && post.text.length >= 260 && (
            <div style={{ padding: '0 14px 8px', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="read-mode-pill-btn"
                onClick={() => setReadModePost(post)}
              >
                <BookOpenIcon size={13} />
                <span>وضع القراءة المريح</span>
              </button>
            </div>
          )}

          {/* Quoted Post Card (Threads Quote Style) */}
          {post.quotedPost && (
            <div className="quoted-post-card">
              <div className="quoted-post-head">
                <img
                  src={post.quotedPost.authorAvatar}
                  alt={post.quotedPost.authorName}
                  className="avatar-circle"
                  width={20}
                  height={20}
                  style={{ width: 20, height: 20 }}
                />
                <strong>{post.quotedPost.authorName}</strong>
                {post.quotedPost.authorVerified && <VerifiedBadge size={12} />}
                <span dir="ltr" style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                  @{post.quotedPost.authorHandle}
                </span>
                <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>· {post.quotedPost.timeAgo}</span>
              </div>
              <div className="quoted-post-body">{post.quotedPost.text}</div>
            </div>
          )}

          {/* Multi-Photo Carousel OR Single Media */}
          {(() => {
            const mediaList =
              post.images && post.images.length > 0
                ? post.images
                : post.image
                  ? [post.image]
                  : [];
            if (mediaList.length === 0) return null;
            const curSlide = Math.min(carouselIdx[post.id] || 0, mediaList.length - 1);
            return (
              <div className="post-media-wrap post-carousel-wrap">
                <img
                  src={mediaList[curSlide]}
                  alt={post.authorName}
                  className="post-media-img"
                />
                {mediaList.length > 1 && (
                  <>
                    <span className="post-carousel-counter tabular-nums" dir="ltr">
                      {curSlide + 1} / {mediaList.length}
                    </span>
                    {curSlide > 0 && (
                      <button
                        type="button"
                        className="post-carousel-nav is-prev"
                        aria-label="الصورة السابقة"
                        onClick={() =>
                          setCarouselIdx((prev) => ({ ...prev, [post.id]: curSlide - 1 }))
                        }
                      >
                        <ChevronRightIcon size={16} />
                      </button>
                    )}
                    {curSlide < mediaList.length - 1 && (
                      <button
                        type="button"
                        className="post-carousel-nav is-next"
                        aria-label="الصورة التالية"
                        onClick={() =>
                          setCarouselIdx((prev) => ({ ...prev, [post.id]: curSlide + 1 }))
                        }
                      >
                        <ChevronLeftIcon size={16} />
                      </button>
                    )}
                    <div className="post-carousel-dots">
                      {mediaList.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          aria-label={`شريحة ${idx + 1}`}
                          className={`post-carousel-dot ${idx === curSlide ? 'is-active' : ''}`}
                          onClick={() =>
                            setCarouselIdx((prev) => ({ ...prev, [post.id]: idx }))
                          }
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            );
          })()}

          {/* Interactive Poll Card */}
          {post.poll && (() => {
            const totalVotes = post.poll.options.reduce((acc, o) => acc + o.votes, 0);
            const hasVoted = typeof post.poll.votedIndex === 'number';
            return (
              <div className="poll-card-box">
                <div className="poll-card-question">
                  <PollIcon size={15} />
                  <span>{post.poll.question}</span>
                </div>
                <div className="poll-options-list">
                  {post.poll.options.map((opt, optIdx) => {
                    const pct =
                      totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                    const picked = post.poll?.votedIndex === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        className={`poll-option-btn ${picked ? 'is-voted' : ''}`}
                        onClick={() => onVotePoll?.(post.id, optIdx)}
                      >
                        <span
                          className="poll-option-fill"
                          style={{ width: hasVoted ? `${pct}%` : '0%' }}
                        />
                        <span className="poll-option-label">{opt.label}</span>
                        {hasVoted && (
                          <span className="poll-option-pct tabular-nums">{pct}%</span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="poll-card-meta tabular-nums">
                  <span>{totalVotes.toLocaleString('en-US')} صوت</span>
                  {post.poll.endsAtLabel && <span>· {post.poll.endsAtLabel}</span>}
                </div>
              </div>
            );
          })()}

          {/* Native Ad CTA + Instant Lead Form */}
          {post.kind === 'ad' && post.adConfig && (
            <SponsoredAdFooter
              post={post}
              onClaimAdReward={onClaimAdReward}
              onSubmitAdLead={onSubmitAdLead}
            />
          )}

          {/* Action Toolbar */}
          <div className="post-actions-bar">
            <div className="post-actions-group">
              <button
                className={`post-action-btn ${post.likedByMe ? 'is-liked' : ''}`}
                onClick={() => onToggleLike(post.id)}
                aria-label="إعجاب"
              >
                <HeartIcon size={22} active={post.likedByMe} />
                <span className="tabular-nums">{post.likes.toLocaleString('en-US')}</span>
              </button>

              <button
                className="post-action-btn"
                onClick={() => {
                  const input = document.getElementById(`comment-${post.id}`);
                  input?.focus();
                }}
                aria-label="تعليق"
              >
                <CommentIcon size={21} />
                <span className="tabular-nums">
                  {post.comments.reduce((acc, c) => acc + 1 + (c.replies?.length || 0), 0)}
                </span>
              </button>

              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  className={`post-action-btn ${post.repostedByMe ? 'is-liked' : ''}`}
                  style={post.repostedByMe ? { color: 'var(--accent-green)' } : undefined}
                  aria-label="إعادة نشر أو اقتباس"
                  onClick={() =>
                    setRepostMenuPostId((cur) => (cur === post.id ? null : post.id))
                  }
                >
                  <RepostIcon size={20} active={post.repostedByMe} />
                  {(post.repostsCount ?? 0) > 0 && (
                    <span className="tabular-nums">{(post.repostsCount ?? 0).toLocaleString('en-US')}</span>
                  )}
                </button>

                {repostMenuPostId === post.id && (
                  <div className="repost-popover">
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ width: '100%', justifyContent: 'flex-start', fontSize: 12.5 }}
                      onClick={() => {
                        onToggleRepost?.(post.id);
                        setRepostMenuPostId(null);
                      }}
                    >
                      <RepostIcon size={15} active={post.repostedByMe} />
                      <span>{post.repostedByMe ? 'إلغاء إعادة النشر' : 'إعادة نشر سريعة (Repost)'}</span>
                    </button>
                    {onQuotePost && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
                        <input
                          type="text"
                          className="form-input"
                          style={{ padding: '6px 9px', fontSize: 12 }}
                          placeholder="أضف تعليقك للاقتباس (Quote)..."
                          value={quoteDrafts[post.id] || ''}
                          onChange={(e) =>
                            setQuoteDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ padding: '5px 10px', fontSize: 12 }}
                          disabled={!(quoteDrafts[post.id] || '').trim()}
                          onClick={() => {
                            const txt = (quoteDrafts[post.id] || '').trim();
                            if (!txt) return;
                            onQuotePost(post, txt);
                            setQuoteDrafts((prev) => ({ ...prev, [post.id]: '' }));
                            setRepostMenuPostId(null);
                          }}
                        >
                          نشر مع اقتباس
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button className="post-action-btn" aria-label="مشاركة">
                <ShareIcon size={20} />
              </button>

              <button
                type="button"
                className="post-action-btn post-gift-btn"
                aria-label="إرسال هدية"
                title="إرسال هدية"
                onClick={() => onOpenGiftModal(post.authorName, post.id)}
              >
                <GiftIcon size={21} />
                {post.giftsReceivedStars > 0 && (
                  <span className="tabular-nums">{post.giftsReceivedStars.toLocaleString('en-US')}</span>
                )}
              </button>

              {post.kind !== 'ad' && onOpenPromote && (
                <button
                  type="button"
                  className="post-action-btn"
                  aria-label="ترويج المنشور"
                  title="ترويج المنشور عبر التطبيق"
                  onClick={() => onOpenPromote(post.text || post.authorName, 'post')}
                >
                  <MegaphoneIcon size={18} />
                </button>
              )}
            </div>

            <div style={{ position: 'relative' }}>
              <button
                className="post-action-btn"
                onClick={() => {
                  onToggleSave(post.id);
                  setCollectionMenuPostId((cur) => (cur === post.id ? null : post.id));
                }}
                aria-label="حفظ في المجلدات"
                title={post.savedCollection ? `محفوظ في: ${post.savedCollection}` : 'حفظ في المجلدات'}
              >
                <BookmarkIcon size={21} active={post.savedByMe} />
              </button>

              {collectionMenuPostId === post.id && (
                <div className="save-collections-popover">
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>
                    حفظ في مجلد:
                  </div>
                  {SAVED_COLLECTIONS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      className={`save-col-item ${post.savedCollection === col ? 'is-selected' : ''}`}
                      onClick={() => {
                        onToggleSave(post.id, col);
                        setCollectionMenuPostId(null);
                      }}
                    >
                      {col}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Caption & Comments */}
          <div className="post-caption-area">
            {post.kind !== 'text' && (() => {
              const copy = getCompactCopy(post.id, post.text, 84);
              return (
                <div style={{ marginBottom: 4 }}>
                  <strong style={{ fontWeight: 600, marginInlineEnd: 6, unicodeBidi: 'isolate' }}>
                    {post.authorName}
                  </strong>
                  {' '}
                  <span dir="auto" style={{ unicodeBidi: 'isolate' }}>{copy.text}</span>
                  {copy.isLong && (
                    <>
                      {' '}
                      <button
                        type="button"
                        className="post-more-btn"
                        onClick={() =>
                          setExpandedPosts((prev) => ({ ...prev, [post.id]: !copy.isExpanded }))
                        }
                      >
                        {copy.isExpanded ? 'عرض أقل' : 'المزيد'}
                      </button>
                    </>
                  )}
                </div>
              );
            })()}

            {post.comments.slice(-4).map((c) => (
              <div key={c.id} className="post-comment-preview">
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ color: 'var(--text-primary)', marginInlineEnd: 6, unicodeBidi: 'isolate' }}>
                      {c.author}
                    </strong>
                    {' '}
                    <span dir="auto" style={{ unicodeBidi: 'isolate' }}>{c.text}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setReplyTarget((prev) => ({ ...prev, [post.id]: { id: c.id, author: c.author } }));
                      const input = document.getElementById(`comment-${post.id}`);
                      input?.focus();
                    }}
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      color: 'var(--text-secondary)',
                      flexShrink: 0,
                    }}
                  >
                    رد
                  </button>
                </div>
                {c.replies && c.replies.length > 0 && (
                  <div
                    style={{
                      paddingInlineStart: 12,
                      borderInlineStart: '2px solid var(--border-hairline)',
                      marginTop: 4,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 3,
                    }}
                  >
                    {c.replies.map((rep) => (
                      <div key={rep.id} style={{ fontSize: 12.5 }}>
                        <strong style={{ color: 'var(--text-primary)', marginInlineEnd: 6 }}>{rep.author}</strong>
                        <span>{rep.text}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {replyTarget[post.id] && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '5px 14px',
                fontSize: 12,
                background: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
              }}
            >
              <span>الرد على {replyTarget[post.id]?.author}</span>
              <button
                type="button"
                onClick={() => setReplyTarget((prev) => ({ ...prev, [post.id]: undefined }))}
                style={{ fontWeight: 700, color: 'var(--accent-blue)' }}
              >
                إلغاء
              </button>
            </div>
          )}

          {/* Add Comment Input */}
          <div className="post-comment-box">
            <input
              id={`comment-${post.id}`}
              type="text"
              placeholder={
                replyTarget[post.id]
                  ? `اكتب رداً على ${replyTarget[post.id]?.author}...`
                  : 'أضف تعليقاً...'
              }
              value={commentDrafts[post.id] || ''}
              onChange={(e) =>
                setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitComment(post.id);
              }}
            />
            <button
              style={{
                color: 'var(--accent-blue)',
                fontWeight: 600,
                fontSize: 13,
                opacity: (commentDrafts[post.id] || '').trim() ? 1 : 0.45,
              }}
              onClick={() => submitComment(post.id)}
            >
              نشر
            </button>
          </div>
        </article>
      ))}

      {hasMorePosts && onLoadMorePosts && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '6px 0 12px' }}>
          <button
            type="button"
            className="btn-secondary"
            disabled={loadingMorePosts}
            onClick={onLoadMorePosts}
          >
            {loadingMorePosts ? 'جاري تحميل المزيد...' : 'عرض المزيد من المنشورات'}
          </button>
        </div>
      )}

      {/* Distraction-Free Read Mode Modal */}
      {readModePost && (
        <div
          className="modal-backdrop"
          onClick={() => setReadModePost(null)}
          role="dialog"
          aria-modal="true"
          aria-label="وضع القراءة المريح"
        >
          <div className="modal-card read-mode-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <img
                  src={readModePost.authorAvatar}
                  alt={readModePost.authorName}
                  className="avatar-circle"
                  width={36}
                  height={36}
                />
                <div>
                  <strong style={{ fontSize: 15, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    {readModePost.authorName}
                    {readModePost.authorVerified && <VerifiedBadge size={14} />}
                  </strong>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    وضع القراءة المريح · {readModePost.timeAgo}
                  </div>
                </div>
              </div>
              <button type="button" className="icon-btn" onClick={() => setReadModePost(null)}>
                <CloseIcon size={18} />
              </button>
            </div>
            <div className="modal-body read-mode-body">
              <p className="read-mode-text">{readModePost.text}</p>
              {readModePost.image && (
                <img
                  src={readModePost.image}
                  alt={readModePost.authorName}
                  style={{ width: '100%', borderRadius: 12, marginTop: 14, maxHeight: 380, objectFit: 'cover' }}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
