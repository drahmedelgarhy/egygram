import React, { useState } from 'react';
import { MEDIA } from '../data/media';
import type { Identity } from '../types/social';
import { CloseIcon } from './Icons';

export type CreateMode = 'post' | 'page' | 'community';

interface CreateModalProps {
  open: boolean;
  initialMode: CreateMode;
  activeIdentity: Identity;
  onClose: () => void;
  onPublishPost: (payload: { text: string; image?: string }) => void;
  onCreatePage: (payload: { name: string; handle: string; category: string; bio: string }) => void;
  onCreateCommunity: (payload: { kind: 'group' | 'channel'; title: string; subtitle: string }) => void;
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
  activeIdentity,
  onClose,
  onPublishPost,
  onCreatePage,
  onCreateCommunity,
}) => {
  const [mode, setMode] = useState<CreateMode>(initialMode);
  const [postText, setPostText] = useState('');
  const [postImage, setPostImage] = useState('');

  const [pageName, setPageName] = useState('');
  const [pageHandle, setPageHandle] = useState('');
  const [pageCategory, setPageCategory] = useState('علامة تجارية وأعمال');
  const [pageBio, setPageBio] = useState('');

  const [commKind, setCommKind] = useState<'group' | 'channel'>('channel');
  const [commTitle, setCommTitle] = useState('');
  const [commDesc, setCommDesc] = useState('');

  React.useEffect(() => {
    setMode(initialMode);
  }, [initialMode, open]);

  if (!open) return null;

  const submitPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!postText.trim()) return;
    onPublishPost({ text: postText.trim(), image: postImage || undefined });
    setPostText('');
    setPostImage('');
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
      bio: pageBio.trim() || 'صفحة رسمية مُدارة عبر حساب أحمد المصري.',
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
          <strong style={{ fontSize: 16 }}>إنشاء جديد على Egygram</strong>
          <button className="icon-btn" onClick={onClose} aria-label="إغلاق">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' }}>
            <button
              className={`mood-chip ${mode === 'post' ? 'is-active' : ''}`}
              onClick={() => setMode('post')}
            >
              منشور أو صورة
            </button>
            <button
              className={`mood-chip ${mode === 'page' ? 'is-active' : ''}`}
              onClick={() => setMode('page')}
            >
              إنشاء صفحة (مثل فيسبوك)
            </button>
            <button
              className={`mood-chip ${mode === 'community' ? 'is-active' : ''}`}
              onClick={() => setMode('community')}
            >
              جروب أو قناة (مثل تليجرام)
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
                <label>إرفاق صورة (اختياري)</label>
                <select
                  className="form-input"
                  value={postImage}
                  onChange={(e) => setPostImage(e.target.value)}
                >
                  {PHOTO_PRESETS.map((opt) => (
                    <option key={opt.label} value={opt.url}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                نشر الآن في الفيد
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
