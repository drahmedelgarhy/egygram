import React, { useMemo, useState } from 'react';
import { MEDIA } from '../data/media';
import type { Identity, PageMember, PageRole, UserSettings } from '../types/social';
import {
  CheckCircleIcon,
  DownloadIcon,
  LogOutIcon,
  SettingsIcon,
  ShieldCheckIcon,
  UploadIcon,
  UserPlusIcon,
  VerifiedBadge,
} from './Icons';

interface SettingsViewProps {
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
  isCloudSession?: boolean;
  onUploadAvatar?: (file: File) => Promise<string | null>;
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

export const SettingsView: React.FC<SettingsViewProps> = ({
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
  isCloudSession = false,
  onUploadAvatar,
  onRequestVerification,
  canInstallPwa = false,
  onInstallPwa,
  onOpenAdminPanel,
}) => {
  const [tab, setTab] = useState<'identity' | 'roles' | 'privacy'>('identity');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [verifyCategory, setVerifyCategory] = useState('صانع محتوى رقمي');
  const [verifyNote, setVerifyNote] = useState('');
  const [sendingVerify, setSendingVerify] = useState(false);

  // Form drafts keyed around activeIdentity via editable state
  const [editingId, setEditingId] = useState<string>(activeIdentity.id);
  const [draftName, setDraftName] = useState(activeIdentity.name);
  const [draftHandle, setDraftHandle] = useState(activeIdentity.handle);
  const [draftCategory, setDraftCategory] = useState(activeIdentity.category || '');
  const [draftBio, setDraftBio] = useState(activeIdentity.bio);
  const [draftAvatar, setDraftAvatar] = useState(activeIdentity.avatar);

  // Sync draft state synchronously on identity switch event instead of useEffect
  if (editingId !== activeIdentity.id) {
    setEditingId(activeIdentity.id);
    setDraftName(activeIdentity.name);
    setDraftHandle(activeIdentity.handle);
    setDraftCategory(activeIdentity.category || '');
    setDraftBio(activeIdentity.bio);
    setDraftAvatar(activeIdentity.avatar);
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
      (h) => h.toLowerCase() === cleanHandle && h.toLowerCase() !== activeIdentity.handle.toLowerCase()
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
      if (uploadedUrl) {
        setDraftAvatar(uploadedUrl);
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraftAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim() || handleError) return;
    onUpdateIdentity(activeIdentity.id, {
      name: draftName.trim(),
      handle: cleanHandle,
      category: activeIdentity.kind === 'page' ? draftCategory.trim() : activeIdentity.category,
      bio: draftBio.trim(),
      avatar: draftAvatar,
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Settings Header */}
      <div className="metric-card" style={{ padding: '16px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <SettingsIcon size={22} active />
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>إعدادات الحساب والصفحات والأمان</h1>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              تعديل بيانات الملف الشخصي والصفحات، صلاحيات الفريق، والخصوصية
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
          <button
            className={`mood-chip ${tab === 'identity' ? 'is-active' : ''}`}
            onClick={() => setTab('identity')}
          >
            تعديل الحساب / الصفحة
          </button>
          <button
            className={`mood-chip ${tab === 'roles' ? 'is-active' : ''}`}
            onClick={() => setTab('roles')}
          >
            مشرفو وصلاحيات الصفحات ({pages.length})
          </button>
          <button
            className={`mood-chip ${tab === 'privacy' ? 'is-active' : ''}`}
            onClick={() => setTab('privacy')}
          >
            الخصوصية والأمان والجلسة
          </button>
        </div>
      </div>

      {tab === 'identity' && (
        <form className="metric-card" onSubmit={handleSaveIdentity}>
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>
              اختر الهوية المراد تعديلها:
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {identities.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={`page-pill ${item.id === activeIdentity.id ? 'is-active' : ''}`}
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
                  <span>{item.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginBottom: 16 }}>
            <img
              src={draftAvatar}
              alt={draftName}
              className="avatar-circle"
              width={72}
              height={72}
              style={{ width: 72, height: 72 }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label className="btn-secondary" style={{ cursor: 'pointer', fontSize: 12 }}>
                <UploadIcon size={15} />
                <span>{uploadingAvatar ? 'جاري رفع الصورة للسحابة...' : 'تغيير الصورة الشخصية (من جهازك)'}</span>
                <input type="file" accept="image/*" onChange={handleAvatarUpload} hidden disabled={uploadingAvatar} />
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
              <div style={{ fontSize: 12, color: 'var(--accent-red)', fontWeight: 600 }}>{handleError}</div>
            )}
          </div>

          {activeIdentity.kind === 'page' && (
            <div className="form-field">
              <label>تصنيف الصفحة</label>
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

          <button type="submit" className="btn-primary" disabled={Boolean(handleError) || uploadingAvatar}>
            <CheckCircleIcon size={16} />
            <span>حفظ التعديلات على المنصة</span>
          </button>
        </form>
      )}

      {tab === 'roles' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="metric-card">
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
                        <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@{member.handle}</span> · أُضيف {member.addedAgo}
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

          <form className="metric-card" onSubmit={handleAddMemberSubmit}>
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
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
        <div className="metric-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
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
              title: 'مشاركة أرباح مشاهدة الإعلانات (15% للمتصفح)',
              desc: 'احتساب مكافآت حقيقية عند التفاعل البشري الموثّق مع الإعلانات.',
            },
            {
              key: 'twoFactorAuth' as const,
              title: 'تفعيل المصادقة الثنائية (2FA)',
              desc: 'حماية إضافية برمز أمان عند تسجيل الدخول أو سحب الأرباح.',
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
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{opt.desc}</div>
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
                <span className="pill-badge" style={{ color: 'var(--accent-blue)' }}>موثق رسمياً</span>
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
                <button type="submit" className="btn-secondary" disabled={sendingVerify} style={{ alignSelf: 'flex-start' }}>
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
            <button type="button" className="btn-secondary" onClick={onResetDemoData}>
              إعادة ضبط البيانات الافتراضية للمعاينة
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
