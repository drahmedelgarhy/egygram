import React, { useState } from 'react';
import { MEDIA } from '../data/media';
import type { Identity } from '../types/social';
import { CloseIcon, LinkIcon, LockIcon, PollIcon, UploadIcon } from './Icons';

export type CreateMode = 'post' | 'reel' | 'story' | 'page' | 'community';
type ContentSubMode = 'post' | 'reel' | 'story';

export interface CreateCommunityPayload {
  kind: 'group' | 'channel';
  title: string;
  subtitle: string;
  avatarUrl?: string;
  handle?: string;
  isPublic: boolean;
  category: string;
  requiresApproval: boolean;
  allowComments: boolean;
  contentProtection: boolean;
  topics?: string[];
}

interface CreateModalProps {
  open: boolean;
  initialMode: CreateMode;
  initialText?: string;
  activeIdentity: Identity;
  onClose: () => void;
  onPublishPost: (payload: {
    text: string;
    image?: string;
    images?: string[];
    poll?: { question: string; options: string[] };
  }) => void;
  onPublishReel: (payload: { title: string; caption: string; image: string; videoUrl?: string }) => void;
  onPublishStory: (payload: { caption: string; media: string }) => void;
  onCreatePage: (payload: { name: string; handle: string; category: string; bio: string }) => void;
  onCreateCommunity: (payload: CreateCommunityPayload) => void;
  onUploadMedia?: (bucket: 'posts' | 'stories' | 'reels', file: File) => Promise<string | null>;
}

const PAGE_CATEGORIES = [
  'علامة تجارية وأعمال',
  'صانع محتوى وفنان',
  'متجر ومنتجات',
  'تقنية وبرمجة',
  'تعليم وتدريب',
  'إعلام وأخبار',
  'مطاعم ومقاهي',
  'صفحة عامة',
];

const COMMUNITY_CATEGORIES = [
  'تقنية وأعمال',
  'تصميم وإبداع',
  'سياحة وتصوير',
  'أخبار واقتصاد',
  'تعليم وتطوير',
  'رياضة وترفيه',
  'عام',
];

export const CreateModal: React.FC<CreateModalProps> = ({
  open,
  initialMode,
  initialText = '',
  activeIdentity,
  onClose,
  onPublishPost,
  onPublishReel,
  onPublishStory,
  onCreatePage,
  onCreateCommunity,
  onUploadMedia,
}) => {
  // Strictly separate the 3 independent creation domains:
  // 1) Content Studio (Instagram flow: Post / Reel / Story ONLY)
  // 2) Professional Page Studio (Facebook/Instagram Pages ONLY)
  // 3) Messaging Community Studio (Channels & Groups ONLY)
  const isPageDialog = initialMode === 'page';
  const isCommunityDialog = initialMode === 'community';

  const [contentMode, setContentMode] = useState<ContentSubMode>(
    initialMode === 'reel' || initialMode === 'story' ? initialMode : 'post'
  );
  const [isUploading, setIsUploading] = useState(false);

  // Post state (Instagram-clean drag/upload carousel + optional Poll)
  const [lastInitialText, setLastInitialText] = useState(initialText);
  const [postText, setPostText] = useState(initialText);
  const [postImages, setPostImages] = useState<string[]>([]);
  const [pollEnabled, setPollEnabled] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);

  if (initialText && initialText !== lastInitialText) {
    setLastInitialText(initialText);
    setPostText(initialText);
    setContentMode('post');
  }

  // Reel state
  const [reelTitle, setReelTitle] = useState('');
  const [reelCaption, setReelCaption] = useState('');
  const [reelImage, setReelImage] = useState('');
  const [reelVideoUrl, setReelVideoUrl] = useState<string | undefined>(undefined);

  // Story state
  const [storyCaption, setStoryCaption] = useState('');
  const [storyMedia, setStoryMedia] = useState('');

  // Page state (Dedicated Page Wizard)
  const [pageName, setPageName] = useState('');
  const [pageHandle, setPageHandle] = useState('');
  const [pageCategory, setPageCategory] = useState(PAGE_CATEGORIES[0]);
  const [pageBio, setPageBio] = useState('');

  // Community state (Dedicated Messaging Group / Channel Wizard)
  const [commKind, setCommKind] = useState<'group' | 'channel'>('channel');
  const [commTitle, setCommTitle] = useState('');
  const [commDesc, setCommDesc] = useState('');
  const [commAvatar, setCommAvatar] = useState(activeIdentity.avatar || MEDIA.postNile);
  const [commIsPublic, setCommIsPublic] = useState(true);
  const [commHandle, setCommHandle] = useState('');
  const [commCategory, setCommCategory] = useState(COMMUNITY_CATEGORIES[0]);
  const [commApproval, setCommApproval] = useState(false);
  const [commComments, setCommComments] = useState(true);
  const [commProtection, setCommProtection] = useState(false);
  const [commTopicsText, setCommTopicsText] = useState('عام, نقاش, فرص-عمل');

  if (!open) return null;

  const readImageFile = (file: File, onDone: (dataUrl: string) => void) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onDone(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadOrLocal = async (
    bucket: 'posts' | 'stories',
    file: File,
    onDone: (url: string) => void
  ) => {
    if (onUploadMedia) {
      setIsUploading(true);
      const url = await onUploadMedia(bucket, file);
      setIsUploading(false);
      if (url) onDone(url);
      return;
    }
    readImageFile(file, onDone);
  };

  const handleReelMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (onUploadMedia) {
      setIsUploading(true);
      const url = await onUploadMedia('reels', file);
      setIsUploading(false);
      if (!url) return;
      if (file.type.startsWith('video/')) {
        setReelVideoUrl(url);
      } else {
        setReelVideoUrl(undefined);
        setReelImage(url);
      }
      return;
    }

    if (file.type.startsWith('video/')) {
      setReelVideoUrl(URL.createObjectURL(file));
    } else {
      setReelVideoUrl(undefined);
      readImageFile(file, setReelImage);
    }
  };

  const submitPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!postText.trim() && postImages.length === 0) return;
    const cleanPollOpts = pollOptions.map((o) => o.trim()).filter(Boolean);
    const poll =
      pollEnabled && pollQuestion.trim() && cleanPollOpts.length >= 2
        ? { question: pollQuestion.trim(), options: cleanPollOpts }
        : undefined;

    onPublishPost({
      text: postText.trim() || ' ',
      image: postImages[0] || undefined,
      images: postImages.length > 0 ? postImages : undefined,
      poll,
    });
    setPostText('');
    setPostImages([]);
    setPollEnabled(false);
    setPollQuestion('');
    setPollOptions(['', '']);
    onClose();
  };

  const submitReel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reelTitle.trim() && !reelVideoUrl && !reelImage) return;
    onPublishReel({
      title: reelTitle.trim() || 'مقطع كليبس جديد',
      caption: reelCaption.trim(),
      image: reelImage || activeIdentity.avatar || MEDIA.reelCoast,
      videoUrl: reelVideoUrl,
    });
    setReelTitle('');
    setReelCaption('');
    setReelImage('');
    setReelVideoUrl(undefined);
    onClose();
  };

  const submitStory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storyMedia) return;
    onPublishStory({
      caption: storyCaption.trim(),
      media: storyMedia,
    });
    setStoryCaption('');
    setStoryMedia('');
    onClose();
  };

  const submitPage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pageName.trim()) return;
    const cleanHandle = (pageHandle.trim() || pageName.trim().toLowerCase().replace(/\s+/g, '.')).replace(/^@/, '');
    onCreatePage({
      name: pageName.trim(),
      handle: cleanHandle,
      category: pageCategory.trim() || 'صفحة عامة',
      bio: pageBio.trim() || `صفحة رسمية مُدارة عبر ${activeIdentity.name}.`,
    });
    setPageName('');
    setPageHandle('');
    setPageBio('');
    onClose();
  };

  const submitCommunity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commTitle.trim()) return;
    const cleanHandle = commHandle
      .trim()
      .toLowerCase()
      .replace(/^@/, '')
      .replace(/[^a-z0-9._]/g, '');
    const parsedTopics =
      commKind === 'group'
        ? commTopicsText
            .split(/[,،\n]/)
            .map((t) => t.trim())
            .filter(Boolean)
            .map((t) => (t.startsWith('#') ? t.replace(/\s+/g, '-') : `#${t.replace(/\s+/g, '-')}`))
        : undefined;

    onCreateCommunity({
      kind: commKind,
      title: commTitle.trim(),
      subtitle:
        commDesc.trim() ||
        (commKind === 'channel'
          ? `${commCategory} · قناة جديدة · 1 مشترك`
          : `${commCategory} · مجموعة جديدة · 1 عضو`),
      avatarUrl: commAvatar,
      handle: commIsPublic ? cleanHandle || undefined : undefined,
      isPublic: commIsPublic,
      category: commCategory,
      requiresApproval: commIsPublic ? false : commApproval,
      allowComments: commComments,
      contentProtection: commProtection,
      topics: parsedTopics && parsedTopics.length > 0 ? Array.from(new Set(parsedTopics)) : undefined,
    });
    setCommTitle('');
    setCommDesc('');
    setCommHandle('');
    setCommProtection(false);
    setCommApproval(false);
    onClose();
  };

  const dialogTitle = isPageDialog
    ? 'إنشاء صفحة جديدة'
    : isCommunityDialog
      ? commKind === 'channel'
        ? 'إنشاء قناة بث جديدة'
        : 'إنشاء مجموعة جديدة'
      : contentMode === 'reel'
        ? 'إنشاء مقطع كليبس جديد (Clips)'
        : contentMode === 'story'
          ? 'إضافة قصة (24 ساعة)'
          : 'إنشاء منشور جديد';

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={dialogTitle}>
      <div className="modal-card" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <strong style={{ fontSize: 16 }}>{dialogTitle}</strong>
          <button className="icon-btn" onClick={onClose} aria-label="إغلاق">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="modal-body">
          {/* 1) CONTENT CREATION STUDIO (Instagram Flow — Strictly Post / Reel / Story ONLY) */}
          {!isPageDialog && !isCommunityDialog && (
            <>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 6,
                  marginBottom: 16,
                  padding: 4,
                  borderRadius: 12,
                  background: 'var(--bg-elevated)',
                }}
              >
                {(
                  [
                    { id: 'post', label: 'منشور' },
                    { id: 'reel', label: 'كليبس' },
                    { id: 'story', label: 'قصة (24 ساعة)' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setContentMode(t.id)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 9,
                      fontSize: 13,
                      fontWeight: contentMode === t.id ? 700 : 500,
                      background: contentMode === t.id ? 'var(--bg-surface)' : 'transparent',
                      color: contentMode === t.id ? 'var(--text-primary)' : 'var(--text-secondary)',
                      boxShadow: contentMode === t.id ? 'var(--shadow-xs)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {contentMode === 'post' && (
                <form onSubmit={submitPost}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 12 }}>
                    <img
                      src={activeIdentity.avatar}
                      alt={activeIdentity.name}
                      className="avatar-circle"
                      width={34}
                      height={34}
                      style={{ width: 34, height: 34 }}
                    />
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                      {activeIdentity.name}
                      <span
                        dir="ltr"
                        style={{
                          unicodeBidi: 'isolate',
                          fontWeight: 500,
                          color: 'var(--text-secondary)',
                          marginInlineStart: 6,
                          fontSize: 12,
                        }}
                      >
                        @{activeIdentity.handle}
                      </span>
                    </div>
                  </div>

                  {/* Clean Instagram-Style Drag / Upload Media Dropzone */}
                  <div className="form-field">
                    <label
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        padding: postImages.length > 0 ? '14px' : '28px 16px',
                        borderRadius: 14,
                        border: '1.5px dashed var(--border-strong)',
                        background: 'var(--bg-page)',
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      <UploadIcon size={22} />
                      <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                        {isUploading
                          ? 'جاري معالجة ورفع الصور...'
                          : postImages.length > 0
                            ? `إضافة صور أخرى (${postImages.length}/6)`
                            : 'اختر صوراً من جهازك (حتى 6 صور)'}
                      </span>
                      <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                        يدعم JPG · PNG · WebP بدقة عالية
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        hidden
                        disabled={isUploading}
                        onChange={(e) => {
                          const files = Array.from(e.target.files || []).slice(
                            0,
                            Math.max(1, 6 - postImages.length)
                          );
                          for (const f of files) {
                            void handleUploadOrLocal('posts', f, (url) =>
                              setPostImages((prev) => (prev.length < 6 ? [...prev, url] : prev))
                            );
                          }
                        }}
                      />
                    </label>

                    {postImages.length > 0 && (
                      <div className="create-carousel-preview" style={{ marginTop: 10 }}>
                        {postImages.map((imgUrl, idx) => (
                          <div key={`${imgUrl}-${idx}`} className="create-carousel-thumb">
                            <img src={imgUrl} alt={`صورة ${idx + 1}`} />
                            <button
                              type="button"
                              aria-label="حذف الصورة"
                              onClick={() =>
                                setPostImages((prev) => prev.filter((_, i) => i !== idx))
                              }
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="form-field">
                    <label>الوصف أو النص</label>
                    <textarea
                      rows={3}
                      className="form-textarea"
                      placeholder="اكتب تعليقاً أو شارك فكرة مع متابعيك..."
                      value={postText}
                      onChange={(e) => setPostText(e.target.value)}
                      required={postImages.length === 0}
                    />
                  </div>

                  <div className="form-field">
                    <button
                      type="button"
                      className={`mood-chip ${pollEnabled ? 'is-active' : ''}`}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                      onClick={() => setPollEnabled((v) => !v)}
                    >
                      <PollIcon size={14} />
                      <span>{pollEnabled ? 'إلغاء التصويت' : '+ إضافة استطلاع رأي'}</span>
                    </button>

                    {pollEnabled && (
                      <div className="create-poll-box">
                        <input
                          type="text"
                          className="form-input"
                          placeholder="سؤال الاستطلاع..."
                          value={pollQuestion}
                          onChange={(e) => setPollQuestion(e.target.value)}
                          required
                        />
                        {pollOptions.map((optVal, i) => (
                          <input
                            key={i}
                            type="text"
                            className="form-input"
                            placeholder={`الخيار ${i + 1}`}
                            value={optVal}
                            onChange={(e) =>
                              setPollOptions((prev) =>
                                prev.map((old, idx) => (idx === i ? e.target.value : old))
                              )
                            }
                            required={i < 2}
                          />
                        ))}
                        {pollOptions.length < 4 && (
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ fontSize: 12, padding: '5px 10px', alignSelf: 'flex-start' }}
                            onClick={() => setPollOptions((prev) => [...prev, ''])}
                          >
                            + خيار إضافي
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="btn-primary"
                    style={{ width: '100%' }}
                    disabled={isUploading || (!postText.trim() && postImages.length === 0)}
                  >
                    مشاركة المنشور
                  </button>
                </form>
              )}

              {contentMode === 'reel' && (
                <form onSubmit={submitReel}>
                  <div className="form-field">
                    <label
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        padding: '28px 16px',
                        borderRadius: 14,
                        border: '1.5px dashed var(--border-strong)',
                        background: 'var(--bg-page)',
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      <UploadIcon size={22} />
                      <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                        {isUploading
                          ? 'جاري رفع الفيديو...'
                          : reelVideoUrl
                            ? 'تم إرفاق الفيديو بنجاح — اضغط للاستبدال'
                            : 'اختر فيديو كليبس عمودي 9:16 من جهازك'}
                      </span>
                      <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                        يدعم MP4 · WebM · MOV
                      </span>
                      <input
                        type="file"
                        accept="video/*,image/*"
                        hidden
                        disabled={isUploading}
                        onChange={handleReelMediaUpload}
                      />
                    </label>
                    {reelVideoUrl && (
                      <div style={{ fontSize: 12, color: 'var(--accent-green)', fontWeight: 600, marginTop: 6 }}>
                        ملف الفيديو جاهز للنشر في كليبس ✓
                      </div>
                    )}
                  </div>

                  <div className="form-field">
                    <label>عنوان مقطع كليبس</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="أضف عنواناً قصيراً..."
                      value={reelTitle}
                      onChange={(e) => setReelTitle(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-field">
                    <label>الوصف والهاشتاجات</label>
                    <textarea
                      rows={2}
                      className="form-textarea"
                      placeholder="اكتب وصفاً قصيراً..."
                      value={reelCaption}
                      onChange={(e) => setReelCaption(e.target.value)}
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn-primary"
                    style={{ width: '100%' }}
                    disabled={isUploading || (!reelVideoUrl && !reelImage)}
                  >
                    نشر في كليبس
                  </button>
                </form>
              )}

              {contentMode === 'story' && (
                <form onSubmit={submitStory}>
                  <div className="form-field">
                    <label
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                        padding: storyMedia ? '14px' : '32px 16px',
                        borderRadius: 14,
                        border: '1.5px dashed var(--border-strong)',
                        background: 'var(--bg-page)',
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      <UploadIcon size={22} />
                      <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--text-primary)' }}>
                        {isUploading
                          ? 'جاري رفع القصة...'
                          : storyMedia
                            ? 'تغيير صورة القصة'
                            : 'اختر صورة لقصتك (تظهر لمدة 24 ساعة)'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        disabled={isUploading}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleUploadOrLocal('stories', f, setStoryMedia);
                        }}
                      />
                    </label>
                    {storyMedia ? (
                      <img
                        src={storyMedia}
                        alt="معاينة القصة"
                        style={{
                          marginTop: 10,
                          borderRadius: 12,
                          maxHeight: 220,
                          objectFit: 'cover',
                          width: '100%',
                        }}
                      />
                    ) : null}
                  </div>

                  <div className="form-field">
                    <label>تعليق على القصة (اختياري)</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="أضف تعليقاً يظهر أسفل القصة..."
                      value={storyCaption}
                      onChange={(e) => setStoryCaption(e.target.value)}
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn-primary"
                    style={{ width: '100%' }}
                    disabled={isUploading || !storyMedia}
                  >
                    مشاركة في قصتك
                  </button>
                </form>
              )}
            </>
          )}

          {/* 2) DEDICATED PAGE CREATION WIZARD (Opened strictly from Profile / Pages / Settings) */}
          {isPageDialog && (
            <form onSubmit={submitPage}>
              <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 14, lineHeight: 1.5 }}>
                أنشئ صفحة رسمية لنشاطك التجاري أو علامتك أو مشروعك، مع إمكانية إدارة الصلاحيات والفريق ومتجر الصفحة.
              </div>
              <div className="form-field">
                <label>اسم الصفحة</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="مثال: استوديو النيل أو متجر القاهرة"
                  value={pageName}
                  onChange={(e) => setPageName(e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label>معرّف الصفحة (@handle)</label>
                <input
                  type="text"
                  className="form-input"
                  dir="ltr"
                  placeholder="nile.studio"
                  value={pageHandle}
                  onChange={(e) => setPageHandle(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>التصنيف</label>
                <select
                  className="form-input"
                  value={pageCategory}
                  onChange={(e) => setPageCategory(e.target.value)}
                >
                  {PAGE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label>نبذة عن الصفحة</label>
                <textarea
                  rows={3}
                  className="form-textarea"
                  placeholder="عرّف الزوار بخدماتك أو محتوى صفحتك..."
                  value={pageBio}
                  onChange={(e) => setPageBio(e.target.value)}
                />
              </div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                إنشاء الصفحة والتبديل إليها
              </button>
            </form>
          )}

          {/* 3) DEDICATED COMMUNITY / CHANNEL STUDIO (Opened strictly from Messages) */}
          {isCommunityDialog && (
            <form onSubmit={submitCommunity} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 6,
                  padding: 4,
                  borderRadius: 12,
                  background: 'var(--bg-elevated)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setCommKind('channel')}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 9,
                    fontSize: 13,
                    fontWeight: commKind === 'channel' ? 700 : 500,
                    background: commKind === 'channel' ? 'var(--bg-surface)' : 'transparent',
                    color: commKind === 'channel' ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  قناة بث
                </button>
                <button
                  type="button"
                  onClick={() => setCommKind('group')}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 9,
                    fontSize: 13,
                    fontWeight: commKind === 'group' ? 700 : 500,
                    background: commKind === 'group' ? 'var(--bg-surface)' : 'transparent',
                    color: commKind === 'group' ? 'var(--text-primary)' : 'var(--text-secondary)',
                  }}
                >
                  مجموعة بمواضيع
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <img
                  src={commAvatar}
                  alt="صورة المجتمع"
                  className="avatar-circle"
                  width={54}
                  height={54}
                  style={{ width: 54, height: 54, border: '1px solid var(--border-hairline)' }}
                />
                <label className="btn-secondary" style={{ cursor: 'pointer', fontSize: 12 }}>
                  <UploadIcon size={14} />
                  <span>{isUploading ? 'جاري الرفع...' : 'رفع صورة من جهازك'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    disabled={isUploading}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadOrLocal('posts', f, setCommAvatar);
                    }}
                  />
                </label>
              </div>

              <div className="form-field" style={{ marginBottom: 0 }}>
                <label>{commKind === 'channel' ? 'اسم القناة' : 'اسم المجموعة'}</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder={commKind === 'channel' ? 'مثال: أخبار التقنية والأعمال' : 'مثال: مجتمع مصممي الواجهات'}
                  value={commTitle}
                  onChange={(e) => setCommTitle(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label>التصنيف</label>
                  <select
                    className="form-input"
                    value={commCategory}
                    onChange={(e) => setCommCategory(e.target.value)}
                  >
                    {COMMUNITY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label>الخصوصية</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className={`mood-chip ${commIsPublic ? 'is-active' : ''}`}
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => setCommIsPublic(true)}
                    >
                      عامة
                    </button>
                    <button
                      type="button"
                      className={`mood-chip ${!commIsPublic ? 'is-active' : ''}`}
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => setCommIsPublic(false)}
                    >
                      خاصة
                    </button>
                  </div>
                </div>
              </div>

              {commIsPublic ? (
                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label>الرابط المباشر الدائم</label>
                  <div className="community-link-input-wrap" dir="ltr">
                    <LinkIcon size={14} />
                    <span>egygram.com/#/c/</span>
                    <input
                      type="text"
                      placeholder="cairo_tech"
                      value={commHandle}
                      onChange={(e) => setCommHandle(e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, ''))}
                    />
                  </div>
                </div>
              ) : (
                <div className="community-private-note">
                  <LockIcon size={15} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600 }}>سيتم توليد رابط دعوة خاص قابل للتجديد</div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, fontSize: 12, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={commApproval}
                        onChange={(e) => setCommApproval(e.target.checked)}
                      />
                      <span>طلب موافقة الإدارة قبل دخول العضو</span>
                    </label>
                  </div>
                </div>
              )}

              <div className="form-field" style={{ marginBottom: 0 }}>
                <label>الوصف</label>
                <textarea
                  rows={2}
                  className="form-textarea"
                  placeholder="وصف واضح لمحتوى القناة أو قواعد المجموعة..."
                  value={commDesc}
                  onChange={(e) => setCommDesc(e.target.value)}
                />
              </div>

              {commKind === 'group' && (
                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label>مواضيع البداية (مفصولة بفاصلة)</label>
                  <input
                    type="text"
                    className="form-input"
                    value={commTopicsText}
                    onChange={(e) => setCommTopicsText(e.target.value)}
                    placeholder="عام, تصميم, فرص-عمل"
                  />
                </div>
              )}

              <div className="community-launch-toggles">
                <label>
                  <input
                    type="checkbox"
                    checked={commComments}
                    onChange={(e) => setCommComments(e.target.checked)}
                  />
                  <span>{commKind === 'channel' ? 'السماح بالردود أسفل المنشورات' : 'السماح بردود الأعضاء'}</span>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={commProtection}
                    onChange={(e) => setCommProtection(e.target.checked)}
                  />
                  <span>حماية المحتوى (منع النسخ وإعادة التوجيه)</span>
                </label>
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={isUploading}>
                إنشاء {commKind === 'channel' ? 'القناة' : 'المجموعة'} الآن
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
