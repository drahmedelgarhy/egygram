import React, { useEffect, useState } from 'react';
import type { ChatThread, ReportReason, StatusNoteItem, ThreadKind } from '../types/social';
import { ChannelSettingsDrawer } from './ChannelSettingsDrawer';
import { TargetedPlacementAdSlot } from './TargetedPlacementAdSlot';
import {
  ChevronRightIcon,
  CloseIcon,
  CommentIcon,
  EyeIcon,
  FlagIcon,
  GiftIcon,
  LinkIcon,
  LocationPinIcon,
  LockIcon,
  MegaphoneIcon,
  PollIcon,
  SettingsIcon,
  ShareIcon,
  ShieldCheckIcon,
  StarIcon,
  TimerIcon,
  UsersIcon,
  VerifiedBadge,
} from './Icons';

interface LockedPostDraft {
  starsCost: number;
  previewText: string;
  secretBody: string;
}

interface PollPostDraft {
  question: string;
  options: string[];
}

interface MessagesViewProps {
  threads: ChatThread[];
  activeThreadId: string;
  myAvatar?: string;
  onSelectThread: (id: string) => void;
  onSendMessage: (
    threadId: string,
    text: string,
    topic?: string,
    lockedConfig?: LockedPostDraft,
    pollConfig?: PollPostDraft
  ) => void;
  onToggleReaction: (threadId: string, msgId: string, label: string) => void;
  onUnlockStarPost: (threadId: string, msgId: string, cost: number) => void;
  onVoteChannelPoll?: (threadId: string, msgId: string, optionIdx: number) => void;
  onAddChannelReply?: (threadId: string, msgId: string, replyText: string) => void;
  onToggleChannelStarLike?: (threadId: string, msgId: string) => void;
  onUpdateThreadSettings?: (
    threadId: string,
    patch: Partial<ChatThread> & { regenerateInvite?: boolean }
  ) => void;
  onAddThreadTopic?: (threadId: string, slug: string) => void;
  onRemoveThreadTopic?: (threadId: string, slug: string) => void;
  onAddThreadModerator?: (
    threadId: string,
    name: string,
    handle: string,
    role: 'admin' | 'moderator'
  ) => void;
  onCopyThreadLink?: (url: string, label: string) => void;
  onOpenDirectLink?: (hashPath: string) => void;
  onOpenNearbyRadar?: () => void;
  onOpenGiftModal: (targetName: string) => void;
  onOpenCreateGroupOrChannel: () => void;
  onReportThread?: (thread: ChatThread, reason: ReportReason, details: string) => Promise<void> | void;
  isCloudSession?: boolean;
  isLoading?: boolean;
  onlineCount?: number;
  typingUser?: string | null;
  onTyping?: () => void;
  onStartDirectChat?: (handle: string) => Promise<void> | void;
  onJoinThread?: (threadId: string) => void;
  statusNotes?: StatusNoteItem[];
  onPublishStatusNote?: (noteText: string) => void;
}

export const MessagesView: React.FC<MessagesViewProps> = ({
  threads,
  activeThreadId,
  myAvatar,
  onSelectThread,
  onSendMessage,
  onToggleReaction,
  onUnlockStarPost,
  onVoteChannelPoll,
  onAddChannelReply,
  onToggleChannelStarLike,
  onUpdateThreadSettings,
  onAddThreadTopic,
  onRemoveThreadTopic,
  onAddThreadModerator,
  onCopyThreadLink,
  onOpenDirectLink,
  onOpenNearbyRadar,
  onOpenGiftModal,
  onOpenCreateGroupOrChannel,
  onReportThread,
  isCloudSession = false,
  isLoading = false,
  onlineCount = 1,
  typingUser = null,
  onTyping,
  onStartDirectChat,
  onJoinThread,
  statusNotes = [],
  onPublishStatusNote,
}) => {
  const [folder, setFolder] = useState<'all' | ThreadKind>('all');
  const [mobilePane, setMobilePane] = useState<'list' | 'chat'>('list');
  const [selectedTopic, setSelectedTopic] = useState<string>('#الكل');
  const [draft, setDraft] = useState('');
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const [showDmForm, setShowDmForm] = useState(false);
  const [dmHandle, setDmHandle] = useState('');
  const [noteComposerOpen, setNoteComposerOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [lockEnabled, setLockEnabled] = useState(false);
  const [starsCost, setStarsCost] = useState(25);
  const [secretBody, setSecretBody] = useState('');
  const [pollEnabled, setPollEnabled] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOpt1, setPollOpt1] = useState('');
  const [pollOpt2, setPollOpt2] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('threat');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [openRepliesMsgId, setOpenRepliesMsgId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [slowModeLeft, setSlowModeLeft] = useState(0);

  useEffect(() => {
    if (slowModeLeft <= 0) return;
    const t = window.setTimeout(() => setSlowModeLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [slowModeLeft]);

  const filteredThreads = threads.filter((t) => folder === 'all' || t.kind === folder);
  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0];

  const myActiveNote = statusNotes.find((n) => n.isMe);
  const friendNotes = statusNotes.filter((n) => !n.isMe);
  const showNotesTray = folder === 'all' || folder === 'direct';

  const handleThreadClick = (id: string) => {
    onSelectThread(id);
    setSelectedTopic('#الكل');
    setSettingsOpen(false);
    setOpenRepliesMsgId(null);
    setMobilePane('chat');
  };

  const handleSend = () => {
    const clean = draft.trim();
    if (!clean || !activeThread) return;
    if (activeThread.kind === 'group' && slowModeLeft > 0) return;

    const topic = activeThread.kind === 'group' && selectedTopic !== '#الكل' ? selectedTopic : '#عام';
    const lockedConfig =
      activeThread.kind === 'channel' && lockEnabled && secretBody.trim()
        ? {
            starsCost: Math.max(1, starsCost),
            previewText: 'محتوى حصري للمشتركين بالنجوم',
            secretBody: secretBody.trim(),
          }
        : undefined;
    const pollConfig =
      activeThread.kind === 'channel' && pollEnabled && pollQuestion.trim() && pollOpt1.trim() && pollOpt2.trim()
        ? {
            question: pollQuestion.trim(),
            options: [pollOpt1.trim(), pollOpt2.trim()],
          }
        : undefined;

    onSendMessage(activeThread.id, clean, topic, lockedConfig, pollConfig);
    setDraft('');
    setSecretBody('');
    setLockEnabled(false);
    setPollEnabled(false);
    setPollQuestion('');
    setPollOpt1('');
    setPollOpt2('');

    if (activeThread.kind === 'group' && (activeThread.slowModeSec ?? 0) > 0) {
      setSlowModeLeft(activeThread.slowModeSec ?? 0);
    }
  };

  const handleStartDm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dmHandle.trim() || !onStartDirectChat) return;
    await onStartDirectChat(dmHandle.trim());
    setDmHandle('');
    setShowDmForm(false);
    setMobilePane('chat');
  };

  const buildDirectUrl = (th: ChatThread) => {
    const origin =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://egygram.app/';
    return th.isPublic === false && th.inviteCode
      ? `${origin}#/invite/${th.inviteCode}`
      : `${origin}#/c/${th.handle || th.id.slice(0, 8)}`;
  };

  const visibleMessages =
    activeThread?.kind === 'group' && selectedTopic !== '#الكل'
      ? activeThread.messages.filter((m) => m.topic === selectedTopic)
      : activeThread?.messages || [];

  return (
    <div className="messages-shell">
      {/* Threads Sidebar Pane */}
      <div className={`thread-list-pane ${mobilePane === 'chat' ? 'is-hidden-mobile' : ''}`}>
        <div
          style={{
            padding: '12px 14px',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 6,
            flexWrap: 'wrap',
          }}
        >
          <strong style={{ fontSize: 16 }}>الرسائل والقنوات</strong>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {onOpenNearbyRadar && (
              <button
                type="button"
                className="btn-secondary"
                style={{ fontSize: 11.5, padding: '5px 9px' }}
                onClick={onOpenNearbyRadar}
                title="الأشخاص القريبون منك"
              >
                <LocationPinIcon size={14} />
                <span>القريبون</span>
              </button>
            )}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ fontSize: 12, padding: '5px 11px', fontWeight: 700 }}
                onClick={() => setNewMenuOpen((o) => !o)}
                aria-expanded={newMenuOpen}
                aria-haspopup="menu"
              >
                + جديد
              </button>
              {newMenuOpen && (
                <div
                  role="menu"
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    insetInlineEnd: 0,
                    minWidth: 205,
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                    borderRadius: 14,
                    boxShadow: 'var(--shadow-md)',
                    padding: 6,
                    zIndex: 40,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 3,
                  }}
                >
                  {isCloudSession && onStartDirectChat ? (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setNewMenuOpen(false);
                        setShowDmForm((v) => !v);
                      }}
                      style={{
                        textAlign: 'start',
                        padding: '8px 10px',
                        borderRadius: 9,
                        fontSize: 13,
                        fontWeight: 600,
                      }}
                      className="nav-item"
                    >
                      محادثة خاصة جديدة
                    </button>
                  ) : null}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setNewMenuOpen(false);
                      onOpenCreateGroupOrChannel();
                    }}
                    style={{
                      textAlign: 'start',
                      padding: '8px 10px',
                      borderRadius: 9,
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                    className="nav-item"
                  >
                    قناة بث جديدة
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setNewMenuOpen(false);
                      onOpenCreateGroupOrChannel();
                    }}
                    style={{
                      textAlign: 'start',
                      padding: '8px 10px',
                      borderRadius: 9,
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                    className="nav-item"
                  >
                    مجموعة جديدة (جروب)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {showDmForm && isCloudSession && (
          <form
            onSubmit={(e) => {
              void handleStartDm(e);
            }}
            style={{
              padding: '8px 12px',
              borderBottom: '1px solid var(--border-subtle)',
              display: 'flex',
              gap: 6,
              background: 'var(--bg-elevated)',
            }}
          >
            <input
              type="text"
              className="form-input"
              dir="ltr"
              placeholder="@username"
              value={dmHandle}
              onChange={(e) => setDmHandle(e.target.value)}
              style={{ padding: '6px 10px', fontSize: 12 }}
              required
            />
            <button type="submit" className="btn-primary" style={{ padding: '6px 12px', fontSize: 12 }}>
              بدء
            </button>
          </form>
        )}

        {/* Polished Instagram-Style Notes Tray (Shown ONLY on All & Direct folders) */}
        {showNotesTray && (
          <div className="notes-tray-wrap" aria-label="ملاحظات الأصدقاء 24 ساعة">
            {noteComposerOpen && onPublishStatusNote && (
              <form
                className="notes-composer-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!noteDraft.trim()) return;
                  onPublishStatusNote(noteDraft.trim());
                  setNoteDraft('');
                  setNoteComposerOpen(false);
                }}
              >
                <input
                  type="text"
                  maxLength={60}
                  className="form-input"
                  style={{ padding: '6px 10px', fontSize: 12 }}
                  placeholder="شارك ملاحظة قصيرة (60 حرفاً)..."
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  required
                />
                <button type="submit" className="btn-primary" style={{ padding: '6px 12px', fontSize: 12 }}>
                  نشر
                </button>
              </form>
            )}

            <div className="notes-tray-scroll">
              {/* Self Note Circle First (Exact Instagram Notes UX) */}
              {onPublishStatusNote && (
                <button
                  type="button"
                  className="status-note-card is-self"
                  onClick={() => setNoteComposerOpen((o) => !o)}
                  title="اضغط لإضافة أو تحديث ملاحظتك"
                >
                  <div className={`status-note-bubble ${myActiveNote ? '' : 'is-placeholder'}`}>
                    <span className="status-note-text">
                      {myActiveNote ? myActiveNote.noteText : 'ملاحظتك...'}
                    </span>
                  </div>
                  <div className="status-note-avatar-wrap">
                    <img
                      src={myActiveNote?.authorAvatar || myAvatar || friendNotes[0]?.authorAvatar}
                      alt="ملاحظتك"
                      className="avatar-circle"
                      width={46}
                      height={46}
                      style={{ width: 46, height: 46 }}
                    />
                    <span className="status-note-plus">+</span>
                  </div>
                  <span className="status-note-name">ملاحظتك</span>
                </button>
              )}

              {friendNotes.map((n) => (
                <div key={n.id} className="status-note-card" title={`${n.authorName}: ${n.noteText}`}>
                  <div className="status-note-bubble">
                    <span className="status-note-text">{n.noteText}</span>
                  </div>
                  <div className="status-note-avatar-wrap">
                    <img
                      src={n.authorAvatar}
                      alt={n.authorName}
                      className="avatar-circle"
                      width={46}
                      height={46}
                      style={{ width: 46, height: 46 }}
                    />
                  </div>
                  <span className="status-note-name">{n.authorName.split(' ')[0]}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Folder Filter Tabs */}
        <div className="folder-tabs">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'direct', label: 'خاص' },
              { id: 'group', label: 'جروبات' },
              { id: 'channel', label: 'قنوات' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              className={`folder-tab ${folder === tab.id ? 'is-active' : ''}`}
              onClick={() => setFolder(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ flex: 1, overflowY: 'auto' }}>
          {isLoading && filteredThreads.length === 0 ? (
            <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }} aria-busy="true">
              {[1, 2, 3, 4].map((idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="eg-skeleton eg-skeleton-circle" style={{ width: 44, height: 44 }} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div className="eg-skeleton eg-skeleton-line" style={{ width: '52%', height: 12 }} />
                    <div className="eg-skeleton eg-skeleton-line" style={{ width: '74%', height: 10 }} />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredThreads.length === 0 ? (
            <div className="eg-empty-state" style={{ padding: '28px 16px' }}>
              <strong className="eg-empty-title" style={{ fontSize: 14 }}>لا توجد محادثات أو قنوات بعد</strong>
              <span className="eg-empty-sub" style={{ fontSize: 12 }}>
                ابدأ محادثة خاصة عبر @handle أو أنشئ قناة بث أو مجموعة نقاش جديدة.
              </span>
              <span className="eg-empty-en" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                No conversations or channels yet.
              </span>
            </div>
          ) : null}
          {filteredThreads.map((thread) => (
            <button
              key={thread.id}
              className={`thread-item ${thread.id === activeThread?.id ? 'is-active' : ''}`}
              onClick={() => handleThreadClick(thread.id)}
            >
              <img
                src={thread.avatar}
                alt={thread.title}
                className="avatar-circle"
                width={44}
                height={44}
                style={{ width: 44, height: 44 }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {thread.title}
                  </span>
                  {thread.verified && <VerifiedBadge size={13} />}
                  {thread.kind !== 'direct' && thread.isPublic === false && (
                    <LockIcon size={11} />
                  )}
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    marginTop: 2,
                  }}
                >
                  {thread.kind === 'channel' && <MegaphoneIcon size={12} />}
                  {thread.kind === 'group' && <UsersIcon size={12} />}
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {thread.subtitle}
                  </span>
                </div>
              </div>
              {thread.unread > 0 && <span className="sidebar-badge-dot tabular-nums">{thread.unread}</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Active Conversation / Channel / Group Pane */}
      <div className={`thread-chat-pane ${mobilePane === 'list' ? 'is-hidden-mobile' : ''}`}>
        {!activeThread && (
          <div className="eg-empty-state" style={{ margin: 'auto', maxWidth: 400 }}>
            <strong className="eg-empty-title">صندوق الرسائل والمجتمعات جاهز</strong>
            <p className="eg-empty-sub">
              اختر محادثة من القائمة، أو أنشئ مجموعة بمواضيع منظمة أو قناة بث برابط مباشر.
            </p>
            <span className="eg-empty-en" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              Select a thread or create your first Egygram Group or Channel.
            </span>
            <button
              type="button"
              className="btn-primary"
              style={{ marginTop: 8 }}
              onClick={onOpenCreateGroupOrChannel}
            >
              إنشاء مجموعة أو قناة جديدة
            </button>
          </div>
        )}
        {activeThread && (
          <>
            {/* Thread Header */}
            <div
              style={{
                background: 'var(--bg-surface)',
                borderBottom: '1px solid var(--border-hairline)',
                padding: '10px 12px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                <button
                  className="icon-btn"
                  style={{ width: 30, height: 30 }}
                  onClick={() => setMobilePane('list')}
                  aria-label="العودة للقائمة"
                >
                  <ChevronRightIcon size={18} />
                </button>
                <img
                  src={activeThread.avatar}
                  alt={activeThread.title}
                  className="avatar-circle"
                  width={36}
                  height={36}
                  style={{ width: 36, height: 36 }}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {activeThread.title}
                    </span>
                    {activeThread.verified && <VerifiedBadge size={13} />}
                    {activeThread.contentProtection && (
                      <span title="محتوى محمي ضد النسخ" style={{ display: 'inline-flex', color: 'var(--text-secondary)' }}>
                        <ShieldCheckIcon size={13} />
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                    {activeThread.isCloud && isCloudSession ? (
                      typingUser ? (
                        <span style={{ color: 'var(--accent-blue)', fontWeight: 600 }}>
                          {typingUser} يكتب الآن...
                        </span>
                      ) : (
                        <span>
                          {activeThread.subtitle} · متصل لحظياً ({onlineCount})
                        </span>
                      )
                    ) : (
                      <span>
                        {activeThread.subtitle}
                        {activeThread.handle && activeThread.isPublic !== false && (
                          <span dir="ltr" style={{ unicodeBidi: 'isolate', marginInlineStart: 6 }}>
                            · #/c/{activeThread.handle}
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
                {activeThread.isCloud && isCloudSession && activeThread.isMember === false && onJoinThread && (
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ padding: '5px 10px', fontSize: 12 }}
                    onClick={() => onJoinThread(activeThread.id)}
                  >
                    {activeThread.kind === 'channel' ? 'اشتراك' : 'انضمام'}
                  </button>
                )}
                {activeThread.kind !== 'direct' && (
                  <>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 32, height: 32 }}
                      onClick={() =>
                        onCopyThreadLink?.(
                          buildDirectUrl(activeThread),
                          activeThread.isPublic === false ? 'رابط الدعوة السري' : 'الرابط المباشر'
                        )
                      }
                      aria-label="نسخ رابط القناة"
                      title="نسخ الرابط المباشر"
                    >
                      <LinkIcon size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 32, height: 32 }}
                      onClick={() => setSettingsOpen(true)}
                      aria-label="إعدادات وتخصيص"
                      title="إعدادات القناة / المجموعة"
                    >
                      <SettingsIcon size={17} />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="icon-btn"
                  style={{ width: 32, height: 32 }}
                  onClick={() => onOpenGiftModal(activeThread.title)}
                  aria-label="إرسال هدية"
                  title="إرسال هدية"
                >
                  <GiftIcon size={17} />
                </button>
                {onReportThread ? (
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 32, height: 32, color: 'var(--accent-red)' }}
                    onClick={() => {
                      setReportReason('threat');
                      setReportDetails('');
                      setReportModalOpen(true);
                    }}
                    aria-label="إبلاغ عن تهديد أو مخالفة في المحادثة"
                    title="إبلاغ عن تهديد أو مخالفة"
                  >
                    <FlagIcon size={16} />
                  </button>
                ) : null}
              </div>
            </div>

            {/* Organized Group Topics Bar + Slow Mode Pill */}
            {activeThread.kind === 'group' && (
              <div className="topics-strip">
                {['#الكل', ...(activeThread.topics || ['#عام'])].map((tp) => (
                  <button
                    key={tp}
                    className={`topic-pill ${selectedTopic === tp ? 'is-active' : ''}`}
                    onClick={() => setSelectedTopic(tp)}
                  >
                    {tp}
                  </button>
                ))}
                {(activeThread.slowModeSec ?? 0) > 0 && (
                  <span className="slow-mode-badge" title="الوضع البطيء مفعّل لتقليل السبام">
                    <TimerIcon size={12} />
                    <span>{activeThread.slowModeSec} ث</span>
                  </span>
                )}
              </div>
            )}

            {/* Messages / Channel Broadcast Feed */}
            <div className="chat-messages-scroll">
              {activeThread.kind !== 'direct' && (
                <TargetedPlacementAdSlot
                  placement={activeThread.kind === 'channel' ? 'channels' : 'groups'}
                  compact
                />
              )}
              {visibleMessages.map((msg) => {
                if (activeThread.kind === 'channel') {
                  const totalPollVotes = msg.poll
                    ? msg.poll.options.reduce((s, o) => s + o.votes, 0)
                    : 0;
                  const repliesOpen = openRepliesMsgId === msg.id;
                  const replyCount = msg.replies?.length || 0;

                  return (
                    <div
                      key={msg.id}
                      className="channel-card"
                      style={activeThread.contentProtection ? { userSelect: 'none' } : undefined}
                      onCopy={(e) => {
                        if (activeThread.contentProtection) {
                          e.preventDefault();
                        }
                      }}
                    >
                      {activeThread.contentProtection && (
                        <div className="channel-protected-flag">
                          <ShieldCheckIcon size={12} />
                          <span>محتوى محمي ضد النسخ وإعادة التوجيه</span>
                        </div>
                      )}

                      <div style={{ fontSize: 15, lineHeight: 1.4667 }}>{msg.text}</div>

                      {/* Broadcast Channel Poll (Hybrid IG + TG) */}
                      {msg.poll && (
                        <div className="post-poll-box" style={{ marginTop: 10 }}>
                          <div className="post-poll-question">{msg.poll.question}</div>
                          {msg.poll.options.map((opt, idx) => {
                            const pct = totalPollVotes > 0 ? Math.round((opt.votes / totalPollVotes) * 100) : 0;
                            const isMine = msg.poll?.myVote === idx;
                            return (
                              <button
                                key={idx}
                                type="button"
                                className={`post-poll-option ${isMine ? 'is-voted' : ''}`}
                                onClick={() => onVoteChannelPoll?.(activeThread.id, msg.id, idx)}
                              >
                                <span
                                  className="post-poll-fill"
                                  style={{ width: `${msg.poll?.myVote !== undefined ? pct : 0}%` }}
                                />
                                <span className="post-poll-label">{opt.label}</span>
                                {msg.poll?.myVote !== undefined && (
                                  <span className="post-poll-pct tabular-nums">{pct}%</span>
                                )}
                              </button>
                            );
                          })}
                          <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
                            {totalPollVotes.toLocaleString('en-US')} صوت
                          </div>
                        </div>
                      )}

                      {/* Pay-to-Unlock Star Post */}
                      {msg.lockedStarsCost && (
                        <div className="locked-star-box">
                          {msg.unlocked ? (
                            <div style={{ textAlign: 'start', width: '100%' }}>
                              <div
                                style={{
                                  fontSize: 12,
                                  fontWeight: 700,
                                  color: 'var(--accent-green)',
                                  marginBottom: 4,
                                }}
                              >
                                تم فتح المحتوى بالنجوم ✓
                              </div>
                              <div style={{ fontSize: 14, lineHeight: 1.48 }}>{msg.unlockedContent}</div>
                            </div>
                          ) : (
                            <>
                              <LockIcon size={20} />
                              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                                {msg.lockedPreviewText}
                              </div>
                              <button
                                className="btn-gold"
                                onClick={() =>
                                  onUnlockStarPost(activeThread.id, msg.id, msg.lockedStarsCost!)
                                }
                              >
                                <StarIcon size={14} />
                                <span>افتح المحتوى مقابل {msg.lockedStarsCost} نجمة</span>
                              </button>
                            </>
                          )}
                        </div>
                      )}

                      {/* Channel Actions: Reactions + Star Appreciation + Threaded Replies + Views */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginTop: 10,
                          flexWrap: 'wrap',
                          gap: 8,
                        }}
                      >
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                          {activeThread.allowReactions !== false &&
                            msg.reactions?.map((r) => (
                              <button
                                key={r.label}
                                className={`topic-pill ${r.reacted ? 'is-active' : ''}`}
                                onClick={() => onToggleReaction(activeThread.id, msg.id, r.label)}
                              >
                                {r.label} <span className="tabular-nums">{r.count}</span>
                              </button>
                            ))}

                          {activeThread.starReactionsEnabled !== false && (
                            <button
                              type="button"
                              className={`topic-pill ${msg.starLikedByMe ? 'is-active' : ''}`}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                              onClick={() => onToggleChannelStarLike?.(activeThread.id, msg.id)}
                              title="دعم سريع بالنجوم"
                            >
                              <StarIcon size={12} active={msg.starLikedByMe} />
                              <span className="tabular-nums">{msg.starLikes ?? 0}</span>
                            </button>
                          )}

                          {activeThread.allowComments !== false && (
                            <button
                              type="button"
                              className={`topic-pill ${repliesOpen ? 'is-active' : ''}`}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                              onClick={() =>
                                setOpenRepliesMsgId((cur) => (cur === msg.id ? null : msg.id))
                              }
                            >
                              <CommentIcon size={12} />
                              <span className="tabular-nums">{replyCount > 0 ? `${replyCount} رد` : 'رد'}</span>
                            </button>
                          )}
                        </div>

                        <div
                          style={{
                            fontSize: 11.5,
                            color: 'var(--text-secondary)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                          }}
                        >
                          {activeThread.showAdminSignature && msg.senderRole && (
                            <span>{msg.senderRole} ·</span>
                          )}
                          <EyeIcon size={13} />
                          <span className="tabular-nums">{msg.views}</span>
                          <span>·</span>
                          <span>{msg.time}</span>
                        </div>
                      </div>

                      {/* Inline Instagram-Style Broadcast Replies Thread */}
                      {repliesOpen && activeThread.allowComments !== false && (
                        <div className="channel-replies-panel">
                          {(msg.replies || []).length === 0 ? (
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                              لا توجد ردود بعد — كن أول من يشارك برأيه.
                            </div>
                          ) : (
                            (msg.replies || []).map((rep) => (
                              <div key={rep.id} className="channel-reply-row">
                                <strong>{rep.authorName}</strong>{' '}
                                <span dir="auto" style={{ unicodeBidi: 'isolate' }}>{rep.text}</span>
                                <span className="channel-reply-time">{rep.time}</span>
                              </div>
                            ))
                          )}
                          <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                            <input
                              type="text"
                              className="form-input"
                              style={{ padding: '5px 10px', fontSize: 12, borderRadius: 999 }}
                              placeholder="اكتب رداً مترابطاً..."
                              value={replyDrafts[msg.id] || ''}
                              onChange={(e) =>
                                setReplyDrafts((prev) => ({ ...prev, [msg.id]: e.target.value }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && (replyDrafts[msg.id] || '').trim()) {
                                  onAddChannelReply?.(activeThread.id, msg.id, replyDrafts[msg.id].trim());
                                  setReplyDrafts((prev) => ({ ...prev, [msg.id]: '' }));
                                }
                              }}
                            />
                            <button
                              type="button"
                              className="btn-primary"
                              style={{ padding: '5px 12px', fontSize: 12, borderRadius: 999 }}
                              onClick={() => {
                                const txt = (replyDrafts[msg.id] || '').trim();
                                if (!txt) return;
                                onAddChannelReply?.(activeThread.id, msg.id, txt);
                                setReplyDrafts((prev) => ({ ...prev, [msg.id]: '' }));
                              }}
                            >
                              إرسال
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Native Channel Partner Card */}
                      {msg.channelAd && (
                        <div
                          style={{
                            marginTop: 12,
                            padding: 10,
                            borderRadius: 8,
                            background: 'var(--bg-elevated)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 10,
                            flexWrap: 'wrap',
                          }}
                        >
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600 }}>{msg.channelAd.title}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
                              {msg.channelAd.ownerShareNote}
                            </div>
                          </div>
                          <button className="btn-primary" style={{ padding: '5px 12px', fontSize: 12 }}>
                            {msg.channelAd.cta}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className={`chat-bubble ${msg.isMe ? 'is-me' : ''}`}>
                    {!msg.isMe && activeThread.kind === 'group' && (
                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          marginBottom: 3,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <span>{msg.senderName}</span>
                        {msg.senderRole && (
                          <span
                            style={{
                              fontSize: 10,
                              background: 'var(--accent-blue-soft)',
                              color: 'var(--accent-blue)',
                              padding: '1px 6px',
                              borderRadius: 4,
                            }}
                          >
                            {msg.senderRole}
                          </span>
                        )}
                        {msg.topic && (
                          <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 500 }}>
                            {msg.topic}
                          </span>
                        )}
                      </div>
                    )}
                    <div dir="auto" style={{ fontSize: 14, lineHeight: 1.46, unicodeBidi: 'isolate' }}>
                      {msg.text}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        opacity: 0.72,
                        marginTop: 4,
                        textAlign: 'end',
                      }}
                    >
                      {msg.time}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Composer */}
            {activeThread.kind === 'channel' && !activeThread.canPost ? (
              <div
                style={{
                  background: 'var(--bg-surface)',
                  borderTop: '1px solid var(--border-hairline)',
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  fontSize: 12.5,
                  color: 'var(--text-secondary)',
                }}
              >
                <span>وضع المشترك · يمكنك التفاعل والرد المترابط وإرسال الهدايا</span>
                <button
                  className="btn-secondary"
                  style={{ padding: '5px 11px', fontSize: 12 }}
                  onClick={() => onOpenGiftModal(activeThread.title)}
                >
                  <GiftIcon size={14} />
                  <span>دعم</span>
                </button>
              </div>
            ) : (
              <div
                style={{
                  background: 'var(--bg-surface)',
                  borderTop: '1px solid var(--border-hairline)',
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                {activeThread.kind === 'channel' && activeThread.canPost && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className={`topic-pill ${lockEnabled ? 'is-active' : ''}`}
                        onClick={() => setLockEnabled((v) => !v)}
                      >
                        <LockIcon size={12} /> منشور بالنجوم
                      </button>
                      <button
                        type="button"
                        className={`topic-pill ${pollEnabled ? 'is-active' : ''}`}
                        onClick={() => setPollEnabled((v) => !v)}
                      >
                        <PollIcon size={12} /> استفتاء سريع
                      </button>
                      {lockEnabled && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12 }}>
                          <input
                            type="number"
                            min={1}
                            max={5000}
                            className="form-input tabular-nums"
                            dir="ltr"
                            value={starsCost}
                            onChange={(e) => setStarsCost(Math.max(1, Number(e.target.value) || 1))}
                            style={{ width: 68, padding: '3px 7px', fontSize: 12 }}
                          />
                          <span>★</span>
                        </div>
                      )}
                    </div>
                    {lockEnabled && (
                      <textarea
                        rows={2}
                        className="form-textarea"
                        placeholder="المحتوى الحصري بعد فتح النجوم..."
                        value={secretBody}
                        onChange={(e) => setSecretBody(e.target.value)}
                      />
                    )}
                    {pollEnabled && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <input
                          type="text"
                          className="form-input"
                          style={{ padding: '5px 10px', fontSize: 12 }}
                          placeholder="سؤال الاستفتاء..."
                          value={pollQuestion}
                          onChange={(e) => setPollQuestion(e.target.value)}
                        />
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                          <input
                            type="text"
                            className="form-input"
                            style={{ padding: '5px 10px', fontSize: 12 }}
                            placeholder="الخيار الأول"
                            value={pollOpt1}
                            onChange={(e) => setPollOpt1(e.target.value)}
                          />
                          <input
                            type="text"
                            className="form-input"
                            style={{ padding: '5px 10px', fontSize: 12 }}
                            placeholder="الخيار الثاني"
                            value={pollOpt2}
                            onChange={(e) => setPollOpt2(e.target.value)}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="text"
                    className="form-input"
                    style={{ padding: '8px 12px', borderRadius: 999 }}
                    disabled={activeThread.kind === 'group' && slowModeLeft > 0}
                    placeholder={
                      activeThread.kind === 'group' && slowModeLeft > 0
                        ? `الوضع البطيء مفعّل — انتظر ${slowModeLeft} ثانية`
                        : activeThread.kind === 'channel'
                          ? 'اكتب منشوراً جديداً في القناة...'
                          : activeThread.kind === 'group'
                            ? `اكتب رسالة في ${selectedTopic}...`
                            : 'اكتب رسالة خاصة...'
                    }
                    value={draft}
                    onChange={(e) => {
                      setDraft(e.target.value);
                      onTyping?.();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSend();
                    }}
                  />
                  <button
                    className="btn-primary"
                    style={{ borderRadius: 999, padding: '8px 14px' }}
                    disabled={activeThread.kind === 'group' && slowModeLeft > 0}
                    onClick={handleSend}
                  >
                    <ShareIcon size={16} />
                    <span>{activeThread.kind === 'channel' ? 'نشر' : 'إرسال'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Channel/Group Settings Drawer */}
            {activeThread.kind !== 'direct' && (
              <ChannelSettingsDrawer
                thread={activeThread}
                open={settingsOpen}
                onClose={() => setSettingsOpen(false)}
                onSaveSettings={(tid, patch) => onUpdateThreadSettings?.(tid, patch)}
                onAddTopic={(tid, slug) => onAddThreadTopic?.(tid, slug)}
                onRemoveTopic={(tid, slug) => onRemoveThreadTopic?.(tid, slug)}
                onAddModerator={(tid, name, handle, role) =>
                  onAddThreadModerator?.(tid, name, handle, role)
                }
                onCopyLink={(url, label) => onCopyThreadLink?.(url, label)}
                onOpenDirectLink={(hashPath) => onOpenDirectLink?.(hashPath)}
              />
            )}

            {/* Report Conversation / Threat Modal (Trust & Safety) */}
            {reportModalOpen && onReportThread && (
              <div
                className="modal-backdrop"
                onClick={() => setReportModalOpen(false)}
                role="dialog"
                aria-modal="true"
                aria-label="إبلاغ عن محادثة لفريق الأمان"
              >
                <div className="modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
                  <div className="modal-head">
                    <strong style={{ fontSize: 15, display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                      <FlagIcon size={16} />
                      <span>إبلاغ عن تهديد أو مخالفة — {activeThread.title}</span>
                    </strong>
                    <button type="button" className="icon-btn" onClick={() => setReportModalOpen(false)} aria-label="إغلاق">
                      <CloseIcon size={19} />
                    </button>
                  </div>
                  <form
                    className="modal-body"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setSubmittingReport(true);
                      try {
                        await onReportThread(activeThread, reportReason, reportDetails);
                        setReportModalOpen(false);
                      } finally {
                        setSubmittingReport(false);
                      }
                    }}
                  >
                    <div
                      style={{
                        fontSize: 12.5,
                        color: 'var(--text-secondary)',
                        background: 'var(--bg-elevated)',
                        padding: '10px 12px',
                        borderRadius: 10,
                        marginBottom: 14,
                        lineHeight: 1.55,
                      }}
                    >
                      عند تقديم بلاغ أمان، يُتاح لفريق الأمان مراجعة <strong>المحادثة المُبلَّغ عنها كاملة</strong> للتحقق من الواقعة وحمايتك مع تسجيل المراجعة تلقائياً في سجل التدقيق الأمني وفق سياسة الخصوصية.
                    </div>
                    <div className="form-field">
                      <label>سبب البلاغ</label>
                      <select
                        className="form-input"
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value as ReportReason)}
                      >
                        <option value="threat">تهديد أو ابتزاز (عاجل)</option>
                        <option value="harassment">تحرش أو إساءة لفظية</option>
                        <option value="scam">احتيال مالي أو نصب</option>
                        <option value="spam">رسائل مزعجة (Spam)</option>
                        <option value="other">مخالفة أمنية أخرى</option>
                      </select>
                    </div>
                    <div className="form-field">
                      <label>تفاصيل إضافية تساعد فريق الأمان (اختياري)</label>
                      <textarea
                        rows={3}
                        className="form-textarea"
                        placeholder="اشرح بإيجاز ما حدث أو التهديد الذي تعرضت له..."
                        value={reportDetails}
                        onChange={(e) => setReportDetails(e.target.value)}
                      />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                      <button type="button" className="btn-secondary" onClick={() => setReportModalOpen(false)}>
                        إلغاء
                      </button>
                      <button
                        type="submit"
                        className="btn-primary"
                        style={{ background: 'var(--accent-red)' }}
                        disabled={submittingReport}
                      >
                        {submittingReport ? 'جاري إرسال البلاغ...' : 'إرسال البلاغ لفريق الأمان'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
