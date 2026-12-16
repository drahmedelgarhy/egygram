import React, { useState } from 'react';
import type { ChatThread, StatusNoteItem, ThreadKind } from '../types/social';
import {
  ChevronRightIcon,
  EyeIcon,
  GiftIcon,
  LockIcon,
  MegaphoneIcon,
  ShareIcon,
  StarIcon,
  UsersIcon,
  VerifiedBadge,
} from './Icons';

interface LockedPostDraft {
  starsCost: number;
  previewText: string;
  secretBody: string;
}

interface MessagesViewProps {
  threads: ChatThread[];
  activeThreadId: string;
  onSelectThread: (id: string) => void;
  onSendMessage: (
    threadId: string,
    text: string,
    topic?: string,
    lockedConfig?: LockedPostDraft
  ) => void;
  onToggleReaction: (threadId: string, msgId: string, label: string) => void;
  onUnlockStarPost: (threadId: string, msgId: string, cost: number) => void;
  onOpenGiftModal: (targetName: string) => void;
  onOpenCreateGroupOrChannel: () => void;
  isCloudSession?: boolean;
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
  onSelectThread,
  onSendMessage,
  onToggleReaction,
  onUnlockStarPost,
  onOpenGiftModal,
  onOpenCreateGroupOrChannel,
  isCloudSession = false,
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
  const [showDmForm, setShowDmForm] = useState(false);
  const [dmHandle, setDmHandle] = useState('');
  const [noteComposerOpen, setNoteComposerOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [lockEnabled, setLockEnabled] = useState(false);
  const [starsCost, setStarsCost] = useState(25);
  const [secretBody, setSecretBody] = useState('');

  const filteredThreads = threads.filter((t) => folder === 'all' || t.kind === folder);
  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0];

  const handleThreadClick = (id: string) => {
    onSelectThread(id);
    setSelectedTopic('#الكل');
    setMobilePane('chat');
  };

  const handleSend = () => {
    const clean = draft.trim();
    if (!clean || !activeThread) return;
    const topic = activeThread.kind === 'group' && selectedTopic !== '#الكل' ? selectedTopic : '#عام';
    const lockedConfig =
      activeThread.kind === 'channel' && lockEnabled && secretBody.trim()
        ? {
            starsCost: Math.max(1, starsCost),
            previewText: 'محتوى حصري للمشتركين بالنجوم',
            secretBody: secretBody.trim(),
          }
        : undefined;
    onSendMessage(activeThread.id, clean, topic, lockedConfig);
    setDraft('');
    setSecretBody('');
    setLockEnabled(false);
  };

  const handleStartDm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dmHandle.trim() || !onStartDirectChat) return;
    await onStartDirectChat(dmHandle.trim());
    setDmHandle('');
    setShowDmForm(false);
    setMobilePane('chat');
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
          }}
        >
          <strong style={{ fontSize: 16 }}>الرسائل والقنوات</strong>
          <div style={{ display: 'flex', gap: 6 }}>
            {isCloudSession && onStartDirectChat && (
              <button
                type="button"
                className="btn-secondary"
                style={{ fontSize: 12, padding: '5px 9px' }}
                onClick={() => setShowDmForm((v) => !v)}
              >
                + خاص
              </button>
            )}
            <button
              className="btn-secondary"
              style={{ fontSize: 12, padding: '5px 10px' }}
              onClick={onOpenCreateGroupOrChannel}
            >
              + جروب / قناة
            </button>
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

        {/* 24h Status Notes Tray (Instagram Notes style) */}
        <div className="notes-tray-wrap" aria-label="الملاحظات السريعة 24 ساعة">
          <div className="notes-tray-header">
            <span>ملاحظات الأصدقاء (24 ساعة)</span>
            {onPublishStatusNote && (
              <button
                type="button"
                className="notes-add-btn"
                onClick={() => setNoteComposerOpen((o) => !o)}
              >
                {noteComposerOpen ? 'إغلاق' : '+ ملاحظتك'}
              </button>
            )}
          </div>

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
                maxLength={80}
                className="form-input"
                style={{ padding: '5px 9px', fontSize: 12 }}
                placeholder="بماذا تفكر الآن؟ (80 حرفاً)"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                required
              />
              <button type="submit" className="btn-primary" style={{ padding: '5px 10px', fontSize: 12 }}>
                نشر
              </button>
            </form>
          )}

          {statusNotes.length > 0 && (
            <div className="notes-tray-scroll">
              {statusNotes.map((n) => (
                <div key={n.id} className="status-note-card" title={`${n.authorName}: ${n.noteText}`}>
                  <div className="status-note-bubble">{n.noteText}</div>
                  <img
                    src={n.authorAvatar}
                    alt={n.authorName}
                    className="avatar-circle"
                    width={36}
                    height={36}
                    style={{ width: 36, height: 36 }}
                  />
                  <span className="status-note-name">{n.authorName.split(' ')[0]}</span>
                </div>
              ))}
            </div>
          )}
        </div>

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
        {activeThread && (
          <>
            {/* Thread Header */}
            <div
              style={{
                background: 'var(--bg-surface)',
                borderBottom: '1px solid var(--border-hairline)',
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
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
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {activeThread.isCloud && isCloudSession ? (
                      typingUser ? (
                        <span style={{ color: 'var(--accent-blue)', fontWeight: 600 }}>
                          {typingUser} يكتب الآن...
                        </span>
                      ) : (
                        <span>
                          {activeThread.subtitle} · متصل لحظياً ({onlineCount} نشط)
                        </span>
                      )
                    ) : (
                      activeThread.subtitle
                    )}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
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
                <button
                  className="btn-gold"
                  style={{ padding: '5px 10px', fontSize: 12 }}
                  onClick={() => onOpenGiftModal(activeThread.title)}
                >
                  <GiftIcon size={14} />
                  <span>إرسال هدية</span>
                </button>
              </div>
            </div>

            {/* Telegram-Style Group Topics Bar */}
            {activeThread.kind === 'group' && activeThread.topics && (
              <div className="topics-strip">
                {['#الكل', ...activeThread.topics].map((tp) => (
                  <button
                    key={tp}
                    className={`topic-pill ${selectedTopic === tp ? 'is-active' : ''}`}
                    onClick={() => setSelectedTopic(tp)}
                  >
                    {tp}
                  </button>
                ))}
              </div>
            )}

            {/* Messages / Channel Broadcast Feed */}
            <div className="chat-messages-scroll">
              {visibleMessages.map((msg) => {
                if (activeThread.kind === 'channel') {
                  return (
                    <div key={msg.id} className="channel-card">
                      <div style={{ fontSize: 15, lineHeight: 1.4667 }}>{msg.text}</div>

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

                      {/* Channel Reactions + Views */}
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
                        <div style={{ display: 'flex', gap: 6 }}>
                          {msg.reactions?.map((r) => (
                            <button
                              key={r.label}
                              className={`topic-pill ${r.reacted ? 'is-active' : ''}`}
                              onClick={() => onToggleReaction(activeThread.id, msg.id, r.label)}
                            >
                              {r.label} <span className="tabular-nums">{r.count}</span>
                            </button>
                          ))}
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: 'var(--text-secondary)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                          }}
                        >
                          <EyeIcon size={13} />
                          <span className="tabular-nums">{msg.views}</span>
                          <span>·</span>
                          <span>{msg.time}</span>
                        </div>
                      </div>

                      {/* Native Telegram-Style Channel Ad */}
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
                    <div style={{ fontSize: 14, lineHeight: 1.46 }}>{msg.text}</div>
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
                  fontSize: 13,
                  color: 'var(--text-secondary)',
                }}
              >
                <span>وضع المشترك في القناة · يمكنك التفاعل وإرسال النجوم لصاحب القناة</span>
                <button
                  className="btn-gold"
                  style={{ padding: '5px 12px', fontSize: 12 }}
                  onClick={() => onOpenGiftModal(activeThread.title)}
                >
                  <StarIcon size={13} />
                  <span>دعم القناة بالنجوم</span>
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
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <button
                        type="button"
                        className={`topic-pill ${lockEnabled ? 'is-active' : ''}`}
                        onClick={() => setLockEnabled((v) => !v)}
                      >
                        <LockIcon size={12} /> منشور حصري مقفل بالنجوم (★)
                      </button>
                      {lockEnabled && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                          <span>التكلفة:</span>
                          <input
                            type="number"
                            min={1}
                            max={5000}
                            className="form-input tabular-nums"
                            dir="ltr"
                            value={starsCost}
                            onChange={(e) => setStarsCost(Math.max(1, Number(e.target.value) || 1))}
                            style={{ width: 74, padding: '4px 8px', fontSize: 12 }}
                          />
                          <span>★</span>
                        </div>
                      )}
                    </div>
                    {lockEnabled && (
                      <textarea
                        rows={2}
                        className="form-textarea"
                        placeholder="اكتب المحتوى الحصري الذي يظهر فقط بعد دفع النجوم..."
                        value={secretBody}
                        onChange={(e) => setSecretBody(e.target.value)}
                      />
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="text"
                    className="form-input"
                    style={{ padding: '8px 12px', borderRadius: 999 }}
                    placeholder={
                      activeThread.kind === 'channel'
                        ? 'اكتب منشوراً جديداً في القناة...'
                        : activeThread.kind === 'group'
                          ? `اكتب رسالة في موضوع ${selectedTopic}...`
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
                    onClick={handleSend}
                  >
                    <ShareIcon size={16} />
                    <span>{activeThread.kind === 'channel' ? 'نشر' : 'إرسال'}</span>
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
