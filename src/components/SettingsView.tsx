import React, { useMemo, useState } from 'react';
import { MEDIA } from '../data/media';
import { GIFT_CATALOG } from '../data/mockData';
import type { Identity, PageMember, PageRole, SocialLinks, UserSettings } from '../types/social';
import { Gift3DArtwork, Star3D } from './Gift3DVisual';
import type { LegalPageRoute } from './LegalPagesView';
import {
  CheckCircleIcon,
  CloseIcon,
  DownloadIcon,
  GlobeIcon,
  LogOutIcon,
  MoonIcon,
  SettingsIcon,
  ShieldCheckIcon,
  SunIcon,
  TrashIcon,
  UploadIcon,
  UserPlusIcon,
  VerifiedBadge,
} from './Icons';

interface SettingsViewProps {
  theme: 'light' | 'dark';
  onChangeTheme: (next: 'light' | 'dark') => void;
  identities: Identity[];
  activeIdentity: Identity;
  onSwitchIdentity: (id: string) => void;
  onUpdateIdentity: (id: string, patch: Partial<Identity>) => void;
  existingHandles: string[];
  pageMembers: PageMember[];
  onAddPageMember: (pageId: string, name: string, handle: string, role: PageRole) => void;
  onUpdatePageMemberRole: (memberId: string, role: PageRole) => void;
  onRemovePageMember: (memberId: string) => void;
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onSignOutToAuth: () => void;
  onResetDemoData: () => void;
  onDeleteAccount?: () => Promise<{ error?: string }>;
  onOpenLegalPage?: (page: LegalPageRoute) => void;
  isDemoMode?: boolean;
  isCloudSession?: boolean;
  onUploadAvatar?: (file: File) => Promise<string | null>;
  onUploadCover?: (file: File) => Promise<string | null>;
  onRequestVerification?: (category: string, proofNote: string) => Promise<void> | void;
  canInstallPwa?: boolean;
  onInstallPwa?: () => void;
  onOpenAdminPanel?: () => void;
}

const ROLE_LABELS: Record<PageRole, string> = {
  owner: 'مالك (Owner)',
  admin: 'مدير كامل (Admin)',
  editor: 'محرر محتوى (Editor)',
  advertiser: 'مُعلن (Advertiser)',
};

const AVATAR_PRESETS = [
  { label: 'أحمد', url: MEDIA.avatarAhmed },
  { label: 'سارة', url: MEDIA.avatarSara },
  { label: 'استوديو', url: MEDIA.postDesk },
  { label: 'مقهى', url: MEDIA.postCoffee },
];

const COVER_PRESETS = [
  { label: 'غروب النيل', url: MEDIA.postNile },
  { label: 'مكتب عصري', url: MEDIA.postDesk },
  { label: 'الساحل', url: MEDIA.reelCoast },
  { label: 'قهوة مختصة', url: MEDIA.postCoffee },
];

const SOCIAL_FIELDS: { key: keyof SocialLinks; label: string; placeholder: string }[] = [
  { key: 'website', label: 'الموقع الإلكتروني (Website)', placeholder: 'https://egygram.com' },
  { key: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/username' },
  { key: 'x', label: 'X (Twitter)', placeholder: 'https://x.com/username' },
  { key: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@channel' },
  { key: 'tiktok', label: 'TikTok', placeholder: 'https://tiktok.com/@username' },
  { key: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/username' },
  { key: 'telegram', label: 'Telegram', placeholder: 'https://t.me/channel' },
  { key: 'whatsapp', label: 'WhatsApp', placeholder: 'https://wa.me/201000000000' },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  theme,
  onChangeTheme,
  identities,
  activeIdentity,
  onSwitchIdentity,
  onUpdateIdentity,
  existingHandles,
  pageMembers,
  onAddPageMember,
  onUpdatePageMemberRole,
  onRemovePageMember,
  settings,
  onUpdateSettings,
  onSignOutToAuth,
  onResetDemoData,
  onDeleteAccount,
  onOpenLegalPage,
  isDemoMode = false,
  isCloudSession = false,
  onUploadAvatar,
  onUploadCover,
  onRequestVerification,
  canInstallPwa = false,
  onInstallPwa,
  onOpenAdminPanel,
}) => {
  const [tab, setTab] = useState<'identity' | 'social' | 'roles' | 'privacy'>('identity');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [verifyCategory, setVerifyCategory] = useState('صانع محتوى رقمي');
  const [verifyNote, setVerifyNote] = useState('');
  const [sendingVerify, setSendingVerify] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Form drafts synced cleanly during render when activeIdentity changes
  const [editingId, setEditingId] = useState<string>(activeIdentity.id);
  const [draftName, setDraftName] = useState(activeIdentity.name);
  const [draftHandle, setDraftHandle] = useState(activeIdentity.handle);
  const [draftCategory, setDraftCategory] = useState(activeIdentity.category || '');
  const [draftHeadline, setDraftHeadline] = useState(activeIdentity.headline || '');
  const [draftLocation, setDraftLocation] = useState(activeIdentity.location || '');
  const [draftBio, setDraftBio] = useState(activeIdentity.bio);
  const [draftAvatar, setDraftAvatar] = useState(activeIdentity.avatar);
  const [draftCover, setDraftCover] = useState(activeIdentity.coverUrl || MEDIA.postNile);
  const [draftSocial, setDraftSocial] = useState<SocialLinks>(activeIdentity.socialLinks || {});
  const [draftPinnedGift, setDraftPinnedGift] = useState(
    activeIdentity.pinnedGiftId || 'gift-royal-crown'
  );

  if (editingId !== activeIdentity.id) {
    setEditingId(activeIdentity.id);
    setDraftName(activeIdentity.name);
    setDraftHandle(activeIdentity.handle);
    setDraftCategory(activeIdentity.category || '');
    setDraftHeadline(activeIdentity.headline || '');
    setDraftLocation(activeIdentity.location || '');
    setDraftBio(activeIdentity.bio);
    setDraftAvatar(activeIdentity.avatar);
    setDraftCover(activeIdentity.coverUrl || MEDIA.postNile);
    setDraftSocial(activeIdentity.socialLinks || {});
    setDraftPinnedGift(activeIdentity.pinnedGiftId || 'gift-royal-crown');
  }

  const pages = identities.filter((i) => i.kind === 'page');
  const [selectedPageId, setSelectedPageId] = useState<string>(pages[0]?.id || '');
  const [memberName, setMemberName] = useState('');
  const [memberHandle, setMemberHandle] = useState('');
  const [memberRole, setMemberRole] = useState<PageRole>('editor');

  const cleanHandle = draftHandle.trim().toLowerCase().replace(/^@/, '');
  const handleError = useMemo(() => {
    if (!cleanHandle) return 'أدخل معرّفاً صالحاً';
    if (!/^[a-z0-9._]{3,24}$/.test(cleanHandle)) {
      return 'المعرّف يجب أن يحتوي أحرفاً إنجليزية أو أرقاماً أو (. / _) فقط.';
    }
    const taken = existingHandles.some(
      (h) =>
        h.toLowerCase() === cleanHandle &&
        h.toLowerCase() !== activeIdentity.handle.toLowerCase()
    );
    if (taken) return 'هذا المعرّف مستخدم لدى حساب أو صفحة أخرى.';
    return '';
  }, [cleanHandle, existingHandles, activeIdentity.handle]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (onUploadAvatar) {
      setUploadingAvatar(true);
      const uploadedUrl = await onUploadAvatar(file);
      setUploadingAvatar(false);
      if (uploadedUrl) setDraftAvatar(uploadedUrl);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setDraftAvatar(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (onUploadCover || onUploadAvatar) {
      setUploadingCover(true);
      const uploader = onUploadCover || onUploadAvatar;
      const uploadedUrl = uploader ? await uploader(file) : null;
      setUploadingCover(false);
      if (uploadedUrl) setDraftCover(uploadedUrl);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setDraftCover(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim() || handleError) return;
    const cleanedLinks: SocialLinks = {};
    for (const field of SOCIAL_FIELDS) {
      const val = (draftSocial[field.key] || '').trim();
      if (val) cleanedLinks[field.key] = val;
    }

    onUpdateIdentity(activeIdentity.id, {
      name: draftName.trim(),
      handle: cleanHandle,
      category: activeIdentity.kind === 'page' ? draftCategory.trim() : activeIdentity.category,
      headline: draftHeadline.trim(),
      location: draftLocation.trim(),
      bio: draftBio.trim(),
      avatar: draftAvatar,
      coverUrl: draftCover,
      socialLinks: cleanedLinks,
      pinnedGiftId: draftPinnedGift,
    });
  };

  const handleAddMemberSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPageId || !memberName.trim() || !memberHandle.trim()) return;
    onAddPageMember(
      selectedPageId,
      memberName.trim(),
      memberHandle.trim().toLowerCase().replace(/^@/, ''),
      memberRole
    );
    setMemberName('');
    setMemberHandle('');
  };

  const currentPageMembers = pageMembers.filter((m) => m.pageId === selectedPageId);

  return (
    <div className="settings-v3-shell">
      {/* Left Meta-style Accounts Center Sidebar */}
      <aside className="settings-v3-nav" aria-label="أقسام مركز الحساب">
        <div className="settings-v3-nav-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <SettingsIcon size={20} active />
            <strong style={{ fontSize: 15 }}>مركز الحسابات والإعدادات</strong>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
            تحكّم كامل بالهوية، المظهر، روابط التواصل، وفريق الصفحات.
          </div>
          <div className="settings-quick-theme">
            <button
              type="button"
              className={`settings-quick-theme-btn ${theme === 'light' ? 'is-active' : ''}`}
              onClick={() => onChangeTheme('light')}
            >
              <SunIcon size={14} />
              <span>نهاري</span>
            </button>
            <button
              type="button"
              className={`settings-quick-theme-btn ${theme === 'dark' ? 'is-active' : ''}`}
              onClick={() => onChangeTheme('dark')}
            >
              <MoonIcon size={14} />
              <span>ليلي</span>
            </button>
          </div>
        </div>

        <div className="settings-v3-nav-list">
          <button
            type="button"
            className={`settings-v3-nav-btn ${tab === 'identity' ? 'is-active' : ''}`}
            onClick={() => setTab('identity')}
          >
            <SettingsIcon size={17} />
            <span>الهوية والغلاف والنبذة</span>
          </button>
          <button
            type="button"
            className={`settings-v3-nav-btn ${tab === 'social' ? 'is-active' : ''}`}
            onClick={() => setTab('social')}
          >
            <GlobeIcon size={17} />
            <span>روابط التواصل والشارة 3D</span>
          </button>
          <button
            type="button"
            className={`settings-v3-nav-btn ${tab === 'roles' ? 'is-active' : ''}`}
            onClick={() => setTab('roles')}
          >
            <UserPlusIcon size={17} />
            <span>فريق الصفحات ({pages.length})</span>
          </button>
          <button
            type="button"
            className={`settings-v3-nav-btn ${tab === 'privacy' ? 'is-active' : ''}`}
            onClick={() => setTab('privacy')}
          >
            <ShieldCheckIcon size={17} />
            <span>المظهر والخصوصية والأمان</span>
          </button>
        </div>

        <div className="settings-v3-identity-box">
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>
            الهوية قيد التعديل:
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {identities.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`page-pill ${item.id === activeIdentity.id ? 'is-active' : ''}`}
                style={{ width: '100%', justifyContent: 'flex-start' }}
                onClick={() => onSwitchIdentity(item.id)}
              >
                <img
                  src={item.avatar}
                  alt={item.name}
                  className="avatar-circle"
                  width={20}
                  height={20}
                  style={{ width: 20, height: 20 }}
                />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {item.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="settings-v3-panel">
        {tab === 'identity' && (
          <form className="metric-card settings-v3-card" onSubmit={handleSaveIdentity}>
            <div className="settings-v3-section-head">
              <h2>الهوية المرئية والغلاف والنبذة</h2>
              <span>تظهر مباشرة على ملفك الشخصي في الخلاصة ونتائج البحث</span>
            </div>

            {/* Cover Photo Editor */}
            <div className="settings-cover-editor">
              <img src={draftCover} alt="معاينة الغلاف" className="settings-cover-preview" />
              <div className="settings-cover-overlay">
                <label className="btn-secondary" style={{ cursor: 'pointer', fontSize: 12 }}>
                  <UploadIcon size={14} />
                  <span>{uploadingCover ? 'جاري رفع الغلاف...' : 'تغيير صورة الغلاف'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    hidden
                    disabled={uploadingCover}
                  />
                </label>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {COVER_PRESETS.map((c) => (
                    <button
                      type="button"
                      key={c.label}
                      className="mood-chip"
                      style={{ padding: '4px 9px', fontSize: 11 }}
                      onClick={() => setDraftCover(c.url)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Avatar Editor */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginBottom: 16 }}>
              <img
                src={draftAvatar}
                alt={draftName}
                className="avatar-circle"
                width={76}
                height={76}
                style={{ width: 76, height: 76 }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label className="btn-secondary" style={{ cursor: 'pointer', fontSize: 12 }}>
                  <UploadIcon size={15} />
                  <span>{uploadingAvatar ? 'جاري رفع الصورة للسحابة...' : 'تغيير الصورة الشخصية'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    hidden
                    disabled={uploadingAvatar}
                  />
                </label>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {AVATAR_PRESETS.map((p) => (
                    <button
                      type="button"
                      key={p.label}
                      className="mood-chip"
                      style={{ padding: '4px 9px', fontSize: 11 }}
                      onClick={() => setDraftAvatar(p.url)}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field">
                <label>الاسم المعروض</label>
                <input
                  type="text"
                  className="form-input"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  required
                />
              </div>

              <div className="form-field">
                <label>المعرّف الفريد (@handle)</label>
                <input
                  type="text"
                  className="form-input"
                  dir="ltr"
                  value={draftHandle}
                  onChange={(e) => setDraftHandle(e.target.value)}
                  required
                />
                {handleError && (
                  <div style={{ fontSize: 12, color: 'var(--accent-red)', fontWeight: 600 }}>
                    {handleError}
                  </div>
                )}
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field">
                <label>العنوان المهني / التخصص (Headline)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="مثال: مؤسس ومدير منتجات رقمية"
                  value={draftHeadline}
                  onChange={(e) => setDraftHeadline(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label>المدينة / الموقع الجغرافي</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="مثال: القاهرة، مصر"
                  value={draftLocation}
                  onChange={(e) => setDraftLocation(e.target.value)}
                />
              </div>
            </div>

            {activeIdentity.kind === 'page' && (
              <div className="form-field">
                <label>تصنيف الصفحة الرسمي</label>
                <input
                  type="text"
                  className="form-input"
                  value={draftCategory}
                  onChange={(e) => setDraftCategory(e.target.value)}
                />
              </div>
            )}

            <div className="form-field">
              <label>النبذة التعريفية (Bio)</label>
              <textarea
                rows={3}
                className="form-textarea"
                value={draftBio}
                onChange={(e) => setDraftBio(e.target.value)}
              />
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={Boolean(handleError) || uploadingAvatar || uploadingCover}
            >
              <CheckCircleIcon size={16} />
              <span>حفظ بيانات الهوية والغلاف</span>
            </button>
          </form>
        )}

        {tab === 'social' && (
          <form className="metric-card settings-v3-card" onSubmit={handleSaveIdentity}>
            <div className="settings-v3-section-head">
              <h2>روابط السوشيال ميديا والشارة المقتناة 3D</h2>
              <span>تظهر كروابط موثقة أسفل البايو بجانب الشارة التفاعلية على صورتك</span>
            </div>

            <div className="form-grid-2" style={{ marginBottom: 16 }}>
              {SOCIAL_FIELDS.map((field) => (
                <div key={field.key} className="form-field" style={{ marginBottom: 0 }}>
                  <label>{field.label}</label>
                  <input
                    type="url"
                    dir="ltr"
                    className="form-input"
                    placeholder={field.placeholder}
                    value={draftSocial[field.key] || ''}
                    onChange={(e) =>
                      setDraftSocial((prev) => ({
                        ...prev,
                        [field.key]: e.target.value,
                      }))
                    }
                  />
                </div>
              ))}
            </div>

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 14, marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
                <Star3D size={18} />
                <strong style={{ fontSize: 14 }}>اختر شارة 3D المقتناة للعرض بجانب صورتك:</strong>
              </div>
              <div className="pinned-gift-selector-grid">
                {GIFT_CATALOG.map((gift) => {
                  const selected = draftPinnedGift === gift.id;
                  return (
                    <button
                      type="button"
                      key={gift.id}
                      className={`pinned-gift-option ${selected ? 'is-selected' : ''}`}
                      onClick={() => setDraftPinnedGift(gift.id)}
                    >
                      <Gift3DArtwork
                        giftId={gift.id}
                        size={42}
                        animated={gift.tier !== 'classic'}
                      />
                      <span style={{ fontSize: 11, fontWeight: 600 }}>{gift.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button type="submit" className="btn-primary">
              <CheckCircleIcon size={16} />
              <span>حفظ الروابط والشارة على البروفايل</span>
            </button>
          </form>
        )}

        {tab === 'roles' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="metric-card settings-v3-card">
              <div className="form-field" style={{ marginBottom: 12 }}>
                <label>اختر الصفحة لإدارة فريقها وصلاحياتها:</label>
                <select
                  className="form-input"
                  value={selectedPageId}
                  onChange={(e) => setSelectedPageId(e.target.value)}
                >
                  {pages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (@{p.handle})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>
                أعضاء الفريق الحاليون ({currentPageMembers.length})
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {currentPageMembers.map((member) => (
                  <div
                    key={member.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: 'var(--bg-elevated)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <img
                        src={member.avatar}
                        alt={member.name}
                        className="avatar-circle"
                        width={36}
                        height={36}
                        style={{ width: 36, height: 36 }}
                      />
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>{member.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                            @{member.handle}
                          </span>{' '}
                          · أُضيف {member.addedAgo}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <select
                        className="form-input"
                        style={{ padding: '5px 8px', fontSize: 12, width: 'auto' }}
                        value={member.role}
                        disabled={member.role === 'owner'}
                        onChange={(e) => onUpdatePageMemberRole(member.id, e.target.value as PageRole)}
                      >
                        {(Object.keys(ROLE_LABELS) as PageRole[]).map((roleKey) => (
                          <option key={roleKey} value={roleKey}>
                            {ROLE_LABELS[roleKey]}
                          </option>
                        ))}
                      </select>
                      {member.role !== 'owner' && (
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ fontSize: 12, padding: '5px 10px', color: 'var(--accent-red)' }}
                          onClick={() => onRemovePageMember(member.id)}
                        >
                          إزالة
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <form className="metric-card settings-v3-card" onSubmit={handleAddMemberSubmit}>
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  marginBottom: 12,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <UserPlusIcon size={17} />
                <span>تعيين مشرف أو محرر جديد للصفحة</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
                <div className="form-field">
                  <label>الاسم</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="مثال: كريم نبيل"
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-field">
                  <label>المعرّف (@handle)</label>
                  <input
                    type="text"
                    className="form-input"
                    dir="ltr"
                    placeholder="kareem.ads"
                    value={memberHandle}
                    onChange={(e) => setMemberHandle(e.target.value)}
                    required
                  />
                </div>
                <div className="form-field">
                  <label>الصلاحية</label>
                  <select
                    className="form-input"
                    value={memberRole}
                    onChange={(e) => setMemberRole(e.target.value as PageRole)}
                  >
                    <option value="admin">مدير كامل (Admin)</option>
                    <option value="editor">محرر محتوى (Editor)</option>
                    <option value="advertiser">مُعلن (Advertiser)</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="btn-primary">
                إضافة المشرف وتفعيل الصلاحيات
              </button>
            </form>
          </div>
        )}

        {tab === 'privacy' && (
          <div className="metric-card settings-v3-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Personal Theme Switcher (Only inside User Settings) */}
            <div className="settings-appearance-box">
              <div>
                <div style={{ fontSize: 15, fontWeight: 700 }}>مظهر العرض الشخصي</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  اختر بين الوضع النهاري المشرق أو الوضع الليلي الكامل (OLED Dark) لحسابك.
                </div>
              </div>
              <div className="settings-theme-grid">
                <button
                  type="button"
                  className={`settings-theme-option ${theme === 'light' ? 'is-active' : ''}`}
                  onClick={() => onChangeTheme('light')}
                >
                  <SunIcon size={18} />
                  <span>الوضع النهاري (Light)</span>
                </button>
                <button
                  type="button"
                  className={`settings-theme-option ${theme === 'dark' ? 'is-active' : ''}`}
                  onClick={() => onChangeTheme('dark')}
                >
                  <MoonIcon size={18} />
                  <span>الوضع الليلي (OLED Dark)</span>
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldCheckIcon size={18} />
                <span>خيارات الخصوصية وحماية الحساب</span>
              </div>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: 999,
                  background: 'var(--bg-elevated)',
                  color: isCloudSession ? 'var(--accent-green)' : 'var(--text-secondary)',
                }}
              >
                {isCloudSession ? 'متصل بسحابة Egygram (Supabase)' : 'وضع المعاينة المحلية'}
              </span>
            </div>

            {[
              {
                key: 'adRewardsEnabled' as const,
                title: 'حماية التجربة والحد من الإعلانات المزعجة',
                desc: 'تخصيص تصفحك لإظهار العروض والإعلانات الموثّقة الملائمة لاهتماماتك فقط.',
              },
              {
                key: 'twoFactorAuth' as const,
                title: 'تفعيل المصادقة الثنائية (2FA)',
                desc: 'حماية إضافية برمز أمان عند تسجيل الدخول أو إجراء أي تغييرات حساسة على الحساب.',
              },
              {
                key: 'privateAccount' as const,
                title: 'حساب شخصي خاص',
                desc: 'تظهر منشورات حسابك الشخصي للمتابعين المُعتمدين فقط (لا يشمل الصفحات العامة).',
              },
              {
                key: 'onlineStatusVisible' as const,
                title: 'إظهار حالة الاتصال في الرسائل والمجموعات',
                desc: 'السماح لأصدقائك وأعضاء الجروبات برؤية آخر ظهور لك.',
              },
              {
                key: 'autoSubtitles' as const,
                title: 'تفعيل الترجمة التلقائية في الريلز',
                desc: 'عرض النصوص التوضيحية التلقائية فوق مقاطع الفيديو القصيرة.',
              },
            ].map((opt) => (
              <div key={opt.key} className="settings-toggle-row">
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600 }}>{opt.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                    {opt.desc}
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings[opt.key]}
                  className={`toggle-switch ${settings[opt.key] ? 'is-on' : ''}`}
                  onClick={() => onUpdateSettings({ [opt.key]: !settings[opt.key] })}
                >
                  <span className="toggle-knob" />
                </button>
              </div>
            ))}

            <div
              style={{
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 700 }}>
                  <VerifiedBadge size={16} />
                  <span>الشارة الزرقاء للهوية الحالية ({activeIdentity.name})</span>
                </div>
                {activeIdentity.verified && (
                  <span className="pill-badge" style={{ color: 'var(--accent-blue)' }}>
                    موثق رسمياً
                  </span>
                )}
              </div>
              {!activeIdentity.verified && onRequestVerification && (
                <form
                  style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    setSendingVerify(true);
                    Promise.resolve(onRequestVerification(verifyCategory, verifyNote)).finally(() => {
                      setSendingVerify(false);
                      setVerifyNote('');
                    });
                  }}
                >
                  <div className="form-grid-2">
                    <input
                      className="form-input"
                      value={verifyCategory}
                      onChange={(e) => setVerifyCategory(e.target.value)}
                      placeholder="التصنيف (مثال: علامة تجارية، إعلام، تقنية)"
                      required
                    />
                    <input
                      className="form-input"
                      value={verifyNote}
                      onChange={(e) => setVerifyNote(e.target.value)}
                      placeholder="رابط الموقع أو نبذة إثبات الهوية"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn-secondary"
                    disabled={sendingVerify}
                    style={{ alignSelf: 'flex-start' }}
                  >
                    {sendingVerify ? 'جارٍ إرسال الطلب...' : 'تقديم طلب التوثيق الأزرق'}
                  </button>
                </form>
              )}
            </div>

            <div
              style={{
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 14,
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <div>
                <div style={{ fontSize: 14, fontWeight: 700 }}>تطبيق الويب التقدمي (PWA) ولوحة الإدارة</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  تثبيت إيجي غرام كتطبيق مستقل أو فتح بوابة الإشراف{' '}
                  <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>/admin</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {canInstallPwa && onInstallPwa && (
                  <button type="button" className="btn-primary" onClick={onInstallPwa}>
                    <DownloadIcon size={15} />
                    <span>تثبيت التطبيق الآن</span>
                  </button>
                )}
                {onOpenAdminPanel && (
                  <button type="button" className="btn-secondary" onClick={onOpenAdminPanel}>
                    <ShieldCheckIcon size={15} />
                    <span>فتح لوحة الإدارة</span>
                  </button>
                )}
              </div>
            </div>

            <div
              style={{
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 14,
                display: 'flex',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <button type="button" className="btn-primary" onClick={onSignOutToAuth}>
                <LogOutIcon size={16} />
                <span>تسجيل الخروج والانتقال لبوابة الحسابات</span>
              </button>
              {isDemoMode && (
                <button type="button" className="btn-secondary" onClick={onResetDemoData}>
                  إعادة ضبط البيانات الافتراضية للمعاينة
                </button>
              )}
            </div>

            {/* Danger Zone: Permanent Account & Data Deletion */}
            {onDeleteAccount && (
              <div className="settings-danger-zone">
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--accent-red)' }}>
                    حذف الحساب وبياناتي نهائياً
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3, lineHeight: 1.55 }}>
                    إخفاء ملفك الشخصي وحذف حضورك في رادار القريبين والملاحظات والقصص وإنهاء جميع الجلسات فوراً. تُحفظ قيود الدفتر المحاسبي المجهّلة فقط وفق متطلبات القانون.
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-danger-outline"
                  onClick={() => {
                    setDeleteConfirmInput('');
                    setDeleteError('');
                    setDeleteModalOpen(true);
                  }}
                >
                  <TrashIcon size={15} />
                  <span>حذف الحساب وبياناتي نهائياً</span>
                </button>
              </div>
            )}

            {/* Legal & Compliance Footer Links */}
            <div className="legal-footer-bar" style={{ justifyContent: 'flex-start', paddingTop: 12 }}>
              <a
                href="#/privacy"
                onClick={(e) => {
                  if (!onOpenLegalPage) return;
                  e.preventDefault();
                  onOpenLegalPage('privacy');
                }}
              >
                سياسة الخصوصية
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="#/terms"
                onClick={(e) => {
                  if (!onOpenLegalPage) return;
                  e.preventDefault();
                  onOpenLegalPage('terms');
                }}
              >
                شروط الاستخدام
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="#/refund-policy"
                onClick={(e) => {
                  if (!onOpenLegalPage) return;
                  e.preventDefault();
                  onOpenLegalPage('refund-policy');
                }}
              >
                سياسة النجوم والاسترجاع
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="#/contact"
                onClick={(e) => {
                  if (!onOpenLegalPage) return;
                  e.preventDefault();
                  onOpenLegalPage('contact');
                }}
              >
                الدعم والتواصل
              </a>
            </div>
          </div>
        )}
      </div>

      {/* Permanent Account Deletion Confirmation Modal */}
      {deleteModalOpen && onDeleteAccount && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (!deletingAccount) setDeleteModalOpen(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد حذف الحساب نهائياً"
        >
          <div className="modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <strong style={{ fontSize: 16, color: 'var(--accent-red)' }}>
                تأكيد حذف الحساب نهائياً
              </strong>
              <button
                type="button"
                className="icon-btn"
                disabled={deletingAccount}
                onClick={() => setDeleteModalOpen(false)}
                aria-label="إغلاق"
              >
                <CloseIcon size={18} />
              </button>
            </div>
            <form
              className="modal-body"
              onSubmit={async (e) => {
                e.preventDefault();
                const personalHandle = (
                  identities.find((i) => i.kind === 'personal')?.handle || activeIdentity.handle
                ).toLowerCase();
                const typed = deleteConfirmInput.trim().toLowerCase().replace(/^@/, '');
                if (typed !== personalHandle && typed !== 'حذف' && typed !== 'delete') {
                  setDeleteError(
                    `يرجى كتابة معرّفك (@${personalHandle}) أو كلمة "حذف" لتأكيد العملية.`
                  );
                  return;
                }
                setDeleteError('');
                setDeletingAccount(true);
                const res = await onDeleteAccount();
                setDeletingAccount(false);
                if (res.error) {
                  setDeleteError(res.error);
                  return;
                }
                setDeleteModalOpen(false);
              }}
            >
              <p style={{ fontSize: 13.5, lineHeight: 1.6, margin: '0 0 12px', color: 'var(--text-primary)' }}>
                هذا الإجراء <strong>نهائي ولا يمكن التراجع عنه</strong>. سيتم فوراً:
              </p>
              <ul style={{ fontSize: 12.5, lineHeight: 1.65, color: 'var(--text-secondary)', margin: '0 0 14px', paddingInlineStart: 18 }}>
                <li>إخفاء وتعطيل ملفك الشخصي وإزالة صورتك ونبذتك وروابطك وتحرير معرّفك.</li>
                <li>حذف بيانات الموقع التقريبي في رادار القريبين والملاحظات والقصص وإنهاء جلساتك.</li>
                <li>إخفاء منشوراتك وتعليقاتك العامة مع الاحتفاظ بالقيود المحاسبية المجهّلة قانونياً.</li>
              </ul>

              {deleteError && (
                <div
                  style={{
                    background: 'rgba(237, 73, 86, 0.1)',
                    color: 'var(--accent-red)',
                    borderRadius: 10,
                    padding: '9px 12px',
                    fontSize: 12.5,
                    fontWeight: 600,
                    marginBottom: 12,
                  }}
                >
                  {deleteError}
                </div>
              )}

              <div className="form-field">
                <label>
                  اكتب{' '}
                  <span dir="ltr" style={{ unicodeBidi: 'isolate', fontWeight: 700 }}>
                    @{identities.find((i) => i.kind === 'personal')?.handle || activeIdentity.handle}
                  </span>{' '}
                  أو كلمة <strong>حذف</strong> للتأكيد
                </label>
                <input
                  type="text"
                  className="form-input"
                  dir="auto"
                  placeholder="حذف"
                  value={deleteConfirmInput}
                  onChange={(e) => setDeleteConfirmInput(e.target.value)}
                  disabled={deletingAccount}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={deletingAccount}
                  onClick={() => setDeleteModalOpen(false)}
                >
                  تراجع
                </button>
                <button
                  type="submit"
                  className="btn-danger-solid"
                  disabled={deletingAccount}
                >
                  <TrashIcon size={15} />
                  <span>{deletingAccount ? 'جاري حذف الحساب...' : 'تأكيد الحذف النهائي'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
