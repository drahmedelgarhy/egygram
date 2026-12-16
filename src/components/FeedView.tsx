import React, { useEffect, useRef, useState } from 'react';
import type { AttentionProof } from '../services/financeService';
import type { FeedMood, PostItem, ReportReason, StoryItem } from '../types/social';
import { Gift3DArtwork, Star3D } from './Gift3DVisual';
import {
  BookmarkIcon,
  CommentIcon,
  FlagIcon,
  HeartIcon,
  MoreDotsIcon,
  PageFlagIcon,
  ShareIcon,
  ShieldCheckIcon,
  VerifiedBadge,
} from './Icons';

function formatMicroReward(usd: number): string {
  if (usd <= 0) return '0.00';
  if (usd < 0.01) return usd.toFixed(5).replace(/0+$/, '');
  return usd.toFixed(2);
}

interface FeedViewProps {
  stories: StoryItem[];
  posts: PostItem[];
  mood: FeedMood;
  onMoodChange: (m: FeedMood) => void;
  onOpenStory: (story: StoryItem) => void;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onAddComment: (postId: string, text: string, parentCommentId?: string) => void;
  onClaimAdReward: (postId: string, attentionProof?: AttentionProof) => void;
  onSubmitAdLead?: (
    post: PostItem,
    payload: { leadName: string; leadPhone: string; leadEmail: string; leadNote: string }
  ) => Promise<boolean> | void;
  onOpenGiftModal: (targetName: string, postId?: string) => void;
  onReportPost?: (post: PostItem, reason: ReportReason, details: string) => void;
  hasMorePosts?: boolean;
  loadingMorePosts?: boolean;
  onLoadMorePosts?: () => void;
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

  if (!post.adConfig) return null;

  const remainingSec = Math.max(0, Math.ceil((5000 - dwellMs) / 1000));
  const waitingForDwell = Boolean(post.isCloud && !post.adConfig.claimedByMe && dwellMs < 5000);

  const handleClaim = () => {
    onClaimAdReward(post.id, {
      viewDurationMs: post.isCloud ? dwellMs : Math.max(5200, dwellMs),
      viewportVisible: post.isCloud ? isVisible : true,
      humanInteraction: post.isCloud ? humanInteraction : true,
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
    if (!waitingForDwell && !post.adConfig?.claimedByMe) {
      handleClaim();
    }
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
      if (!post.adConfig?.claimedByMe && !waitingForDwell) {
        handleClaim();
      }
    }
  };

  const rewardStr = formatMicroReward(post.adConfig.viewerRewardUsd);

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
          disabled={post.adConfig.campaignGoal !== 'leads' && waitingForDwell}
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

      <div className="ad-reward-bar">
        <div className="ad-reward-info">
          <ShieldCheckIcon size={16} />
          <span>إعلان موثّق بنظام إثبات التفاعل البشري (Anti-Bot)</span>
        </div>
        <button
          className={`ad-claim-btn ${post.adConfig.claimedByMe ? 'is-claimed' : ''}`}
          onClick={handleClaim}
          disabled={post.adConfig.claimedByMe || waitingForDwell}
        >
          {post.adConfig.claimedByMe ? (
            <>
              تم احتساب مكافأتك <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>+${rewardStr}</span>
            </>
          ) : waitingForDwell ? (
            `تحقق بشري (${remainingSec}ث)...`
          ) : (
            <>
              تأكيد تفاعل موثّق (<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>+${rewardStr}</span>)
            </>
          )}
        </button>
      </div>
    </div>
  );
};

const MOOD_TABS: { id: FeedMood; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'following', label: 'المتابَعون' },
  { id: 'text', label: 'منشورات نصية' },
  { id: 'pages', label: 'الصفحات' },
  { id: 'sponsored', label: 'إعلانات بمكافأة' },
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
  onOpenGiftModal,
  onReportPost,
  hasMorePosts = false,
  loadingMorePosts = false,
  onLoadMorePosts,
}) => {
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [replyTarget, setReplyTarget] = useState<
    Record<string, { id: string; author: string } | undefined>
  >({});
  const [reportMenuPostId, setReportMenuPostId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>('spam');
  const [reportDetails, setReportDetails] = useState('');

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
      <div className="stories-card" aria-label="القصص والبث المباشر">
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
          {post.kind === 'text' && (
            <div className="post-text-card-featured">{post.text}</div>
          )}

          {/* Photo / Ad Media */}
          {post.image && (
            <div className="post-media-wrap">
              <img src={post.image} alt={post.authorName} className="post-media-img" />
            </div>
          )}

          {/* Native Ad CTA + Anti-Bot Proof-of-Attention + Instant Lead Form */}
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

              <button className="post-action-btn" aria-label="مشاركة">
                <ShareIcon size={20} />
              </button>

              <button
                className="btn-gold"
                style={{ padding: '4px 10px', fontSize: 12 }}
                onClick={() => onOpenGiftModal(post.authorName, post.id)}
              >
                <Gift3DArtwork giftId="gift-royal-crown" size={18} animated />
                <span>هدية 3D</span>
                {post.giftsReceivedStars > 0 && (
                  <span className="tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    · {post.giftsReceivedStars} <Star3D size={13} />
                  </span>
                )}
              </button>
            </div>

            <button
              className="post-action-btn"
              onClick={() => onToggleSave(post.id)}
              aria-label="حفظ"
            >
              <BookmarkIcon size={21} active={post.savedByMe} />
            </button>
          </div>

          {/* Caption & Comments */}
          <div className="post-caption-area">
            {post.kind !== 'text' && (
              <div>
                <span style={{ fontWeight: 600, marginInlineEnd: 6 }}>{post.authorName}</span>
                <span>{post.text}</span>
              </div>
            )}

            {post.comments.slice(-4).map((c) => (
              <div key={c.id} className="post-comment-preview">
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
                  <div>
                    <strong style={{ color: 'var(--text-primary)', marginInlineEnd: 6 }}>{c.author}</strong>
                    <span>{c.text}</span>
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
    </div>
  );
};
