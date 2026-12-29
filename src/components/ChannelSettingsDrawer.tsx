import React, { useState } from 'react';
import type { ChatThread, SlowModeSeconds } from '../types/social';
import {
  CloseIcon,
  CopyIcon,
  LinkIcon,
  LockIcon,
  RefreshIcon,
  ShieldCheckIcon,
  TimerIcon,
  TrashIcon,
  UsersIcon,
  VerifiedBadge,
} from './Icons';

interface ChannelSettingsDrawerProps {
  thread: ChatThread;
  open: boolean;
  onClose: () => void;
  onSaveSettings: (threadId: string, patch: Partial<ChatThread> & { regenerateInvite?: boolean }) => void;
  onAddTopic: (threadId: string, slug: string) => void;
  onRemoveTopic: (threadId: string, slug: string) => void;
  onAddModerator: (threadId: string, name: string, handle: string, role: 'admin' | 'moderator') => void;
  onCopyLink: (url: string, label: string) => void;
  onOpenDirectLink: (hashPath: string) => void;
}

const CATEGORIES = [
  'تقنية وأعمال',
  'تصميم وإبداع',
  'سياحة وتصوير',
  'أخبار واقتصاد',
  'تعليم وتطوير',
  'رياضة وترفيه',
  'ريادة أعمال',
  'عام',
];

const SLOW_MODE_OPTIONS: { value: SlowModeSeconds; label: string }[] = [
  { value: 0, label: 'متوقف' },
  { value: 10, label: '10 ثوانٍ' },
  { value: 30, label: '30 ثانية' },
  { value: 60, label: 'دقيقة' },
  { value: 300, label: '5 دقائق' },
];

export const ChannelSettingsDrawer: React.FC<ChannelSettingsDrawerProps> = ({
  thread,
  open,
  onClose,
  onSaveSettings,
  onAddTopic,
  onRemoveTopic,
  onAddModerator,
  onCopyLink,
  onOpenDirectLink,
}) => {
  const [tab, setTab] = useState<'info' | 'permissions' | 'team'>('info');
  const [lastId, setLastId] = useState(thread.id);
  const [title, setTitle] = useState(thread.title);
  const [subtitle, setSubtitle] = useState(thread.subtitle);
  const [category, setCategory] = useState(thread.category || 'عام');
  const [handle, setHandle] = useState(thread.handle || '');
  const [isPublic, setIsPublic] = useState(thread.isPublic ?? true);
  const [requiresApproval, setRequiresApproval] = useState(Boolean(thread.requiresApproval));

  const [newTopic, setNewTopic] = useState('');
  const [modName, setModName] = useState('');
  const [modHandle, setModHandle] = useState('');
  const [modRole, setModRole] = useState<'admin' | 'moderator'>('moderator');

  if (lastId !== thread.id) {
    setLastId(thread.id);
    setTitle(thread.title);
    setSubtitle(thread.subtitle);
    setCategory(thread.category || 'عام');
    setHandle(thread.handle || '');
    setIsPublic(thread.isPublic ?? true);
    setRequiresApproval(Boolean(thread.requiresApproval));
  }

  if (!open) return null;

  const baseOrigin =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://egygram.app/';
  const publicHash = `#/c/${handle.trim().toLowerCase().replace(/^@/, '') || thread.id.slice(0, 8)}`;
  const inviteCode = thread.inviteCode || `eg_${thread.id.slice(0, 8)}`;
  const inviteHash = `#/invite/${inviteCode}`;
  const fullPublicUrl = `${baseOrigin}${publicHash}`;
  const fullInviteUrl = `${baseOrigin}${inviteHash}`;

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanHandle = handle.trim().toLowerCase().replace(/^@/, '').replace(/[^a-z0-9._]/g, '');
    onSaveSettings(thread.id, {
      title: title.trim() || thread.title,
      subtitle: subtitle.trim() || thread.subtitle,
      category,
      handle: isPublic ? cleanHandle || thread.handle : thread.handle,
      isPublic,
      requiresApproval: isPublic ? false : requiresApproval,
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="إعدادات القناة والمجموعة">
      <div className="modal-card channel-settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <img
              src={thread.avatar}
              alt={thread.title}
              className="avatar-circle"
              width={38}
              height={38}
              style={{ width: 38, height: 38 }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {thread.title}
                </span>
                {thread.verified && <VerifiedBadge size={14} />}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                {thread.kind === 'channel' ? 'إدارة وتخصيص قناة البث' : 'إدارة وتخصيص المجموعة'}
              </div>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="إغلاق">
            <CloseIcon size={20} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Compact Metrics Strip */}
          <div className="channel-stats-strip">
            <div>
              <strong className="tabular-nums">{(thread.memberCount ?? 1).toLocaleString('en-US')}</strong>
              <span>{thread.kind === 'channel' ? 'مشترك' : 'عضو'}</span>
            </div>
            <div>
              <strong className="tabular-nums">{thread.messages.length}</strong>
              <span>{thread.kind === 'channel' ? 'منشور' : 'رسالة'}</span>
            </div>
            <div>
              <strong>{thread.isPublic !== false ? 'عامة' : 'خاصة'}</strong>
              <span>الخصوصية</span>
            </div>
          </div>

          {/* Drawer Tabs */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`mood-chip ${tab === 'info' ? 'is-active' : ''}`}
              onClick={() => setTab('info')}
            >
              الرابط والهوية
            </button>
            <button
              type="button"
              className={`mood-chip ${tab === 'permissions' ? 'is-active' : ''}`}
              onClick={() => setTab('permissions')}
            >
              الصلاحيات والأمان
            </button>
            <button
              type="button"
              className={`mood-chip ${tab === 'team' ? 'is-active' : ''}`}
              onClick={() => setTab('team')}
            >
              {thread.kind === 'group' ? 'المواضيع والفريق' : 'فريق الإدارة'}
            </button>
          </div>

          {tab === 'info' && (
            <form onSubmit={handleSaveIdentity} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {/* Direct Link Card */}
              <div className="channel-link-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    {isPublic ? <LinkIcon size={14} /> : <LockIcon size={14} />}
                    <span>{isPublic ? 'الرابط المباشر العام' : 'رابط الدعوة السري'}</span>
                  </span>
                  {!isPublic && (
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ fontSize: 11, padding: '3px 8px' }}
                      onClick={() => onSaveSettings(thread.id, { regenerateInvite: true })}
                    >
                      <RefreshIcon size={12} />
                      <span>تجديد</span>
                    </button>
                  )}
                </div>

                <div className="channel-link-value" dir="ltr">
                  {isPublic ? fullPublicUrl : fullInviteUrl}
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ fontSize: 12, padding: '6px 12px', flex: 1 }}
                    onClick={() =>
                      onCopyLink(
                        isPublic ? fullPublicUrl : fullInviteUrl,
                        isPublic ? 'الرابط المباشر' : 'رابط الدعوة السري'
                      )
                    }
                  >
                    <CopyIcon size={14} />
                    <span>نسخ الرابط</span>
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: 12, padding: '6px 12px' }}
                    onClick={() => {
                      onOpenDirectLink(isPublic ? publicHash : inviteHash);
                      onClose();
                    }}
                  >
                    فتح الرابط
                  </button>
                </div>
              </div>

              <div className="form-field" style={{ marginBottom: 0 }}>
                <label>الاسم</label>
                <input
                  type="text"
                  className="form-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-field" style={{ marginBottom: 0 }}>
                <label>الوصف المختصر</label>
                <textarea
                  rows={2}
                  className="form-textarea"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label>التصنيف</label>
                  <select className="form-input" value={category} onChange={(e) => setCategory(e.target.value)}>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label>الخصوصية</label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className={`mood-chip ${isPublic ? 'is-active' : ''}`}
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => setIsPublic(true)}
                    >
                      عامة
                    </button>
                    <button
                      type="button"
                      className={`mood-chip ${!isPublic ? 'is-active' : ''}`}
                      style={{ flex: 1, justifyContent: 'center' }}
                      onClick={() => setIsPublic(false)}
                    >
                      خاصة
                    </button>
                  </div>
                </div>
              </div>

              {isPublic ? (
                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label>المعرّف الدائم للرابط (Handle)</label>
                  <div className="community-link-input-wrap" dir="ltr">
                    <span>#/c/</span>
                    <input
                      type="text"
                      value={handle}
                      onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, ''))}
                      placeholder="egypt_tech"
                    />
                  </div>
                </div>
              ) : (
                <div className="settings-toggle-row">
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>موافقة الإدارة قبل الدخول</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                      راجع طلبات المنضمين عبر الرابط السري يدوياً.
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={requiresApproval}
                    className={`toggle-switch ${requiresApproval ? 'is-on' : ''}`}
                    onClick={() => setRequiresApproval((v) => !v)}
                  >
                    <span className="toggle-knob" />
                  </button>
                </div>
              )}

              <button type="submit" className="btn-primary" style={{ width: '100%' }}>
                حفظ التغييرات والرابط
              </button>
            </form>
          )}

          {tab === 'permissions' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(
                [
                  {
                    key: 'allowComments' as const,
                    title: thread.kind === 'channel' ? 'الردود المترابطة أسفل المنشورات' : 'السماح بالردود داخل المواضيع',
                    desc: 'ميزة هجينة تجمع نقاء العرض وتنظيم النقاشات المترابطة دون تشويش البث.',
                    val: thread.allowComments ?? true,
                  },
                  {
                    key: 'allowReactions' as const,
                    title: 'تفعيل التفاعلات السريعة (Reactions)',
                    desc: 'السماح للأعضاء بالتفاعل مع المنشورات بنقرة واحدة.',
                    val: thread.allowReactions ?? true,
                  },
                  {
                    key: 'showAdminSignature' as const,
                    title: 'إظهار اسم المشرف أسفل منشورات القناة',
                    desc: 'يعرض توقيع الكاتب عند وجود أكثر من محرر أو مشرف.',
                    val: Boolean(thread.showAdminSignature),
                  },
                  {
                    key: 'contentProtection' as const,
                    title: 'حماية المحتوى (منع النسخ وإعادة التوجيه)',
                    desc: 'يحمي المنشورات الحصرية والمدفوعة من التحديد والنسخ العشوائي.',
                    val: Boolean(thread.contentProtection),
                  },
                  ...(thread.kind === 'channel'
                    ? [
                        {
                          key: 'starReactionsEnabled' as const,
                          title: 'تفعيل دعم النجوم السريع على المنشورات (★)',
                          desc: 'يتيح للمشتركين دعم كل منشور مباشرة بالنجوم والهدايا الفاخرة.',
                          val: thread.starReactionsEnabled ?? true,
                        },
                      ]
                    : []),
                ] as const
              ).map((item) => (
                <div key={item.key} className="settings-toggle-row">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                      {item.key === 'contentProtection' && <ShieldCheckIcon size={14} />}
                      <span>{item.title}</span>
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                      {item.desc}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.val}
                    className={`toggle-switch ${item.val ? 'is-on' : ''}`}
                    onClick={() => onSaveSettings(thread.id, { [item.key]: !item.val })}
                  >
                    <span className="toggle-knob" />
                  </button>
                </div>
              ))}

              {/* Slow Mode for Groups */}
              {thread.kind === 'group' && (
                <div className="channel-link-card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 700 }}>
                    <TimerIcon size={15} />
                    <span>الوضع البطيء لمنع السبام (Slow Mode)</span>
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    يحدد الفاصل الزمني بين كل رسالة يرسلها العضو داخل المجموعة:
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                    {SLOW_MODE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className={`mood-chip ${(thread.slowModeSec ?? 0) === opt.value ? 'is-active' : ''}`}
                        onClick={() => onSaveSettings(thread.id, { slowModeSec: opt.value })}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'team' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {thread.kind === 'group' && (
                <div className="channel-link-card">
                  <strong style={{ fontSize: 13.5 }}>مواضيع المجموعة (#Topics)</strong>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {(thread.topics || ['#عام']).map((tp) => (
                      <span
                        key={tp}
                        className="topic-pill"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                      >
                        <span>{tp}</span>
                        {tp !== '#عام' && (
                          <button
                            type="button"
                            onClick={() => onRemoveTopic(thread.id, tp)}
                            aria-label={`حذف ${tp}`}
                            style={{ color: 'var(--text-muted)', display: 'inline-flex' }}
                          >
                            <TrashIcon size={12} />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="موضوع جديد مثل: برمجة أو إعلانات"
                      value={newTopic}
                      onChange={(e) => setNewTopic(e.target.value)}
                      style={{ padding: '6px 10px', fontSize: 12.5 }}
                    />
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ fontSize: 12, padding: '6px 12px', whiteSpace: 'nowrap' }}
                      onClick={() => {
                        if (!newTopic.trim()) return;
                        onAddTopic(thread.id, newTopic.trim());
                        setNewTopic('');
                      }}
                    >
                      + إضافة
                    </button>
                  </div>
                </div>
              )}

              <div className="channel-link-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, fontWeight: 700 }}>
                  <UsersIcon size={15} />
                  <span>المشرفون والمديرون ({(thread.moderators || []).length || 1})</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {(thread.moderators && thread.moderators.length > 0
                    ? thread.moderators
                    : [{ name: 'أنت (المالك)', handle: 'owner', role: 'owner' as const }]
                  ).map((m, idx) => (
                    <div
                      key={`${m.handle}-${idx}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: 13,
                        padding: '6px 8px',
                        borderRadius: 8,
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div>
                        <strong>{m.name}</strong>{' '}
                        <span dir="ltr" style={{ fontSize: 11.5, color: 'var(--text-secondary)', unicodeBidi: 'isolate' }}>
                          @{m.handle}
                        </span>
                      </div>
                      <span className="pill-badge">
                        {m.role === 'owner' ? 'مالك' : m.role === 'admin' ? 'مدير' : 'مشرف'}
                      </span>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 6, marginTop: 6 }}>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="اسم المشرف"
                    value={modName}
                    onChange={(e) => setModName(e.target.value)}
                    style={{ padding: '6px 9px', fontSize: 12 }}
                  />
                  <input
                    type="text"
                    dir="ltr"
                    className="form-input"
                    placeholder="@handle"
                    value={modHandle}
                    onChange={(e) => setModHandle(e.target.value)}
                    style={{ padding: '6px 9px', fontSize: 12 }}
                  />
                  <select
                    className="form-input"
                    value={modRole}
                    onChange={(e) => setModRole(e.target.value as 'admin' | 'moderator')}
                    style={{ padding: '6px 8px', fontSize: 12 }}
                  >
                    <option value="moderator">مشرف</option>
                    <option value="admin">مدير</option>
                  </select>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: 12, padding: '6px 12px', alignSelf: 'flex-start' }}
                  onClick={() => {
                    if (!modName.trim() || !modHandle.trim()) return;
                    onAddModerator(thread.id, modName.trim(), modHandle.trim().replace(/^@/, ''), modRole);
                    setModName('');
                    setModHandle('');
                  }}
                >
                  + تعيين مشرف جديد
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
