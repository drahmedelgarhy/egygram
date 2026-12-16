import React, { useState } from 'react';
import { MEDIA } from '../data/media';
import type { Identity } from '../types/social';
import { CloseIcon, PollIcon, UploadIcon } from './Icons';

export type CreateMode = 'post' | 'reel' | 'story' | 'page' | 'community';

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
  onCreateCommunity: (payload: { kind: 'group' | 'channel'; title: string; subtitle: string }) => void;
  onUploadMedia?: (bucket: 'posts' | 'stories' | 'reels', file: File) => Promise<string | null>;
}

const PHOTO_PRESETS = [
  { label: 'بدون صورة (منشور نصي فقط)', url: '' },
  { label: 'صورة غروب النيل', url: MEDIA.postNile },
  { label: 'صورة مكتب التصميم', url: MEDIA.postDesk },
  { label: 'صورة القهوة المختصة', url: MEDIA.postCoffee },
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
  const [mode, setMode] = useState<CreateMode>(initialMode);
  const [isUploading, setIsUploading] = useState(false);

  // Post state (with Multi-Photo Carousel + Optional Interactive Poll)
  const [lastInitialText, setLastInitialText] = useState(initialText);
  const [postText, setPostText] = useState(initialText);
  const [postImages, setPostImages] = useState<string[]>([]);
  const [pollEnabled, setPollEnabled] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);

  if (initialText && initialText !== lastInitialText) {
    setLastInitialText(initialText);
    setPostText(initialText);
    setMode('post');
  }

  // Reel state
  const [reelTitle, setReelTitle] = useState('');
  const [reelCaption, setReelCaption] = useState('');
  const [reelImage, setReelImage] = useState(MEDIA.reelCoast);
  const [reelVideoUrl, setReelVideoUrl] = useState<string | undefined>(undefined);

  // Story state
  const [storyCaption, setStoryCaption] = useState('');
  const [storyMedia, setStoryMedia] = useState(MEDIA.postNile);

  // Page state
  const [pageName, setPageName] = useState('');
  const [pageHandle, setPageHandle] = useState('');
  const [pageCategory, setPageCategory] = useState('علامة تجارية وأعمال');
  const [pageBio, setPageBio] = useState('');

  // Community state
  const [commKind, setCommKind] = useState<'group' | 'channel'>('channel');
  const [commTitle, setCommTitle] = useState('');
  const [commDesc, setCommDesc] = useState('');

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
      if (url) {
        onDone(url);
      }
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
    if (!postText.trim()) return;
    const cleanPollOpts = pollOptions.map((o) => o.trim()).filter(Boolean);
    const poll =
      pollEnabled && pollQuestion.trim() && cleanPollOpts.length >= 2
        ? { question: pollQuestion.trim(), options: cleanPollOpts }
        : undefined;

    onPublishPost({
      text: postText.trim(),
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
    if (!reelTitle.trim()) return;
    onPublishReel({
      title: reelTitle.trim(),
      caption: reelCaption.trim() || 'فيديو ريلز جديد على منصة Egygram',
      image: reelImage,
      videoUrl: reelVideoUrl,
    });
    setReelTitle('');
    setReelCaption('');
    setReelVideoUrl(undefined);
    onClose();
  };

  const submitStory = (e: React.FormEvent) => {
    e.preventDefault();
    onPublishStory({
      caption: storyCaption.trim() || `قصة جديدة من ${activeIdentity.name}`,
      media: storyMedia,
    });
    setStoryCaption('');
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
    onCreateCommunity({
      kind: commKind,
      title: commTitle.trim(),
      subtitle: commDesc.trim() || (commKind === 'channel' ? 'قناة جديدة · 1 مشترك' : 'مجموعة جديدة · 1 عضو'),
    });
    setCommTitle('');
    setCommDesc('');
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="إنشاء محتوى جديد">
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <strong style={{ fontSize: 16 }}>استوديو النشر والإنشاء — Egygram</strong>
          <button className="icon-btn" onClick={onClose} aria-label="إغلاق">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`mood-chip ${mode === 'post' ? 'is-active' : ''}`}
              onClick={() => setMode('post')}
            >
              منشور أو صورة
            </button>
            <button
              type="button"
              className={`mood-chip ${mode === 'reel' ? 'is-active' : ''}`}
              onClick={() => setMode('reel')}
            >
              فيديو ريلز
            </button>
            <button
              type="button"
              className={`mood-chip ${mode === 'story' ? 'is-active' : ''}`}
              onClick={() => setMode('story')}
            >
              قصة (24 ساعة)
            </button>
            <button
              type="button"
              className={`mood-chip ${mode === 'page' ? 'is-active' : ''}`}
              onClick={() => setMode('page')}
            >
              إنشاء صفحة
            </button>
            <button
              type="button"
              className={`mood-chip ${mode === 'community' ? 'is-active' : ''}`}
              onClick={() => setMode('community')}
            >
              جروب أو قناة
            </button>
          </div>

          {mode === 'post' && (
            <form onSubmit={submitPost}>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 10 }}>
                النشر بصفتك: <strong style={{ color: 'var(--text-primary)' }}>{activeIdentity.name}</strong>
              </div>
              <div className="form-field">
                <label>نص المنشور (يظهر بخط فيسبوك 15px)</label>
                <textarea
                  rows={4}
                  className="form-textarea"
                  placeholder="بماذا تفكر اليوم؟ اكتب منشوراً أو قصة..."
                  value={postText}
                  onChange={(e) => setPostText(e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label>ألبوم الصور المتعدد (Carousel حتى 6 صور)</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <label className="btn-secondary" style={{ cursor: 'pointer', fontSize: 12 }}>
                    <UploadIcon size={15} />
                    <span>{isUploading ? 'جاري الضغط والرفع...' : 'رفع صور من جهازك'}</span>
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
                            setPostImages((prev) =>
                              prev.length < 6 ? [...prev, url] : prev
                            )
                          );
                        }
                      }}
                    />
                  </label>
                  <select
                    className="form-input"
                    style={{ flex: 1, minWidth: 160 }}
                    value=""
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!val) {
                        setPostImages([]);
                      } else if (postImages.length < 6) {
                        setPostImages((prev) => [...prev, val]);
                      }
                    }}
                  >
                    <option value="">+ إضافة صورة جاهزة للألبوم...</option>
                    {PHOTO_PRESETS.filter((p) => p.url).map((opt) => (
                      <option key={opt.label} value={opt.url}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                {postImages.length > 0 && (
                  <div className="create-carousel-preview">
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
                <button
                  type="button"
                  className={`mood-chip ${pollEnabled ? 'is-active' : ''}`}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={() => setPollEnabled((v) => !v)}
                >
                  <PollIcon size={14} />
                  <span>{pollEnabled ? 'إلغاء التصويت التفاعلي' : '+ إضافة تصويت تفاعلي (Poll)'}</span>
                </button>

                {pollEnabled && (
                  <div className="create-poll-box">
                    <input
                      type="text"
                      className="form-input"
                      placeholder="سؤال التصويت..."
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
              <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={isUploading}>
                نشر الآن في الفيد
              </button>
            </form>
          )}

          {mode === 'reel' && (
            <form onSubmit={submitReel}>
              <div className="form-field">
                <label>عنوان الريلز</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="مثال: جولة تصوير سريعة في وسط البلد"
                  value={reelTitle}
                  onChange={(e) => setReelTitle(e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label>الوصف والتفاصيل</label>
                <textarea
                  rows={2}
                  className="form-textarea"
                  placeholder="أضف وصفاً قصيراً وهاشتاجات..."
                  value={reelCaption}
                  onChange={(e) => setReelCaption(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>ملف الفيديو أو الغلاف (MP4/WebM أو صورة)</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <label className="btn-secondary" style={{ cursor: 'pointer', fontSize: 12 }}>
                    <UploadIcon size={15} />
                    <span>{isUploading ? 'جاري الرفع للسحابة...' : 'رفع فيديو / صورة من جهازك'}</span>
                    <input type="file" accept="video/*,image/*" hidden disabled={isUploading} onChange={handleReelMediaUpload} />
                  </label>
                  <select
                    className="form-input"
                    style={{ flex: 1, minWidth: 150 }}
                    value={reelImage}
                    onChange={(e) => {
                      setReelVideoUrl(undefined);
                      setReelImage(e.target.value);
                    }}
                  >
                    <option value={MEDIA.reelCoast}>معاينة الساحل الشمالي</option>
                    <option value={MEDIA.reelBarista}>معاينة فن اللاتيه</option>
                    <option value={MEDIA.postNile}>معاينة غروب النيل</option>
                  </select>
                </div>
                {reelVideoUrl && (
                  <div style={{ fontSize: 12, color: 'var(--accent-green)', fontWeight: 600, marginTop: 4 }}>
                    تم إرفاق ملف الفيديو بنجاح وجاهز للتشغيل في مشغّل الريلز ✓
                  </div>
                )}
              </div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={isUploading}>
                نشر الريلز في الخلاصة العمودية
              </button>
            </form>
          )}

          {mode === 'story' && (
            <form onSubmit={submitStory}>
              <div className="form-field">
                <label>النص المرافق للقصة (تظهر لمدة 24 ساعة)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="ماذا يحدث الآن؟"
                  value={storyCaption}
                  onChange={(e) => setStoryCaption(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>صورة القصة</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <label className="btn-secondary" style={{ cursor: 'pointer', fontSize: 12 }}>
                    <UploadIcon size={15} />
                    <span>{isUploading ? 'جاري الرفع للسحابة...' : 'رفع صورة للقصة'}</span>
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
                  <select
                    className="form-input"
                    style={{ flex: 1 }}
                    value={storyMedia}
                    onChange={(e) => setStoryMedia(e.target.value)}
                  >
                    <option value={MEDIA.postNile}>غروب النيل</option>
                    <option value={MEDIA.postDesk}>استوديو العمل</option>
                    <option value={MEDIA.postCoffee}>قهوة الزمالك</option>
                    <option value={MEDIA.reelCoast}>الساحل الشمالي</option>
                  </select>
                </div>
                <img
                  src={storyMedia}
                  alt="معاينة القصة"
                  style={{ marginTop: 8, borderRadius: 10, maxHeight: 160, objectFit: 'cover', width: '100%' }}
                />
              </div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={isUploading}>
                نشر القصة الآن
              </button>
            </form>
          )}

          {mode === 'page' && (
            <form onSubmit={submitPage}>
              <div className="form-field">
                <label>اسم الصفحة الجديدة</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="مثال: أكاديمية البرمجة أو متجر النيل"
                  value={pageName}
                  onChange={(e) => setPageName(e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label>المعرّف (Handle)</label>
                <input
                  type="text"
                  className="form-input"
                  dir="ltr"
                  placeholder="nile.academy"
                  value={pageHandle}
                  onChange={(e) => setPageHandle(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>تصنيف الصفحة</label>
                <input
                  type="text"
                  className="form-input"
                  value={pageCategory}
                  onChange={(e) => setPageCategory(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>نبذة الصفحة</label>
                <textarea
                  rows={2}
                  className="form-textarea"
                  placeholder="نبذة مختصرة للزوار..."
                  value={pageBio}
                  onChange={(e) => setPageBio(e.target.value)}
                />
              </div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                إنشاء الصفحة والتبديل إليها فوراً
              </button>
            </form>
          )}

          {mode === 'community' && (
            <form onSubmit={submitCommunity}>
              <div className="form-field">
                <label>النوع</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className={`mood-chip ${commKind === 'channel' ? 'is-active' : ''}`}
                    onClick={() => setCommKind('channel')}
                  >
                    قناة بث (عدد لا محدود)
                  </button>
                  <button
                    type="button"
                    className={`mood-chip ${commKind === 'group' ? 'is-active' : ''}`}
                    onClick={() => setCommKind('group')}
                  >
                    مجموعة دردشة بمواضيع
                  </button>
                </div>
              </div>
              <div className="form-field">
                <label>الاسم</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder={commKind === 'channel' ? 'مثال: قناة أخبار الذكاء والأعمال' : 'مثال: جروب مصممي الواجهات'}
                  value={commTitle}
                  onChange={(e) => setCommTitle(e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label>الوصف المختصر</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="توصيف سريع للأعضاء أو المشتركين..."
                  value={commDesc}
                  onChange={(e) => setCommDesc(e.target.value)}
                />
              </div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                إطلاق {commKind === 'channel' ? 'القناة' : 'المجموعة'} الآن
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
