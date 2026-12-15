import { MEDIA } from '../data/media';
import { supabase } from '../lib/supabase';
import type { ChatMessage, ChatThread, ThreadKind } from '../types/social';

const DEFAULT_CHANNEL_REACTIONS = ['إعجاب', 'مفيد', 'مميز'];

function formatMessageTime(isoDate: string): string {
  const date = new Date(isoDate);
  const diffMs = Date.now() - date.getTime();
  if (diffMs < 60_000) return 'الآن';
  return date.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
}

function buildReactionsSummary(
  msgKind: ThreadKind,
  reactionRows: { message_id: string; user_id: string; label: string }[],
  msgId: string,
  viewerId?: string | null
): ChatMessage['reactions'] {
  if (msgKind !== 'channel') return undefined;
  const rowsForMsg = reactionRows.filter((r) => r.message_id === msgId);
  const labels = Array.from(
    new Set([...DEFAULT_CHANNEL_REACTIONS, ...rowsForMsg.map((r) => r.label)])
  );

  return labels.map((label) => {
    const matching = rowsForMsg.filter((r) => r.label === label);
    return {
      label,
      count: matching.length,
      reacted: Boolean(viewerId && matching.some((r) => r.user_id === viewerId)),
    };
  });
}

export async function fetchCloudThreads(viewerId?: string | null): Promise<ChatThread[]> {
  if (!supabase) return [];

  const { data: threadRows, error: threadsErr } = await supabase
    .from('threads')
    .select('*')
    .order('updated_at', { ascending: false })
    .limit(30);

  if (threadsErr || !threadRows || threadRows.length === 0) return [];

  const threadIds = threadRows.map((t) => t.id);

  const [{ data: topicRows }, { data: messageRows }, membershipRes] = await Promise.all([
    supabase
      .from('thread_topics')
      .select('id, thread_id, slug')
      .in('thread_id', threadIds)
      .order('created_at', { ascending: true }),
    supabase
      .from('messages')
      .select('*')
      .in('thread_id', threadIds)
      .order('created_at', { ascending: true }),
    viewerId
      ? supabase
          .from('thread_members')
          .select('thread_id, role')
          .eq('user_id', viewerId)
          .in('thread_id', threadIds)
      : Promise.resolve({ data: [] as { thread_id: string; role: string }[] }),
  ]);

  const roleByThread = new Map<string, string>();
  for (const m of membershipRes.data || []) {
    roleByThread.set(m.thread_id, m.role);
  }

  const topicsByThread = new Map<string, string[]>();
  for (const tp of topicRows || []) {
    const list = topicsByThread.get(tp.thread_id) || [];
    list.push(tp.slug);
    topicsByThread.set(tp.thread_id, list);
  }

  const allMessages = messageRows || [];
  const messageIds = allMessages.map((m) => m.id);
  const senderIds = Array.from(new Set(allMessages.map((m) => m.sender_id)));
  const lockedMessageIds = allMessages
    .filter((m) => Boolean(m.locked_stars_cost))
    .map((m) => m.id);

  const senderMap = new Map<string, string>();
  if (senderIds.length > 0) {
    const { data: senderProfiles } = await supabase
      .from('profiles')
      .select('id, full_name')
      .in('id', senderIds);
    for (const sp of senderProfiles || []) {
      senderMap.set(sp.id, sp.full_name);
    }
  }

  let reactionRows: { message_id: string; user_id: string; label: string }[] = [];
  if (messageIds.length > 0) {
    const { data: rRows } = await supabase
      .from('message_reactions')
      .select('message_id, user_id, label')
      .in('message_id', messageIds);
    reactionRows = rRows || [];
  }

  const secretByMessage = new Map<string, string>();
  if (viewerId && lockedMessageIds.length > 0) {
    const { data: secretRows } = await supabase
      .from('message_locked_secrets')
      .select('message_id, secret_body')
      .in('message_id', lockedMessageIds);
    for (const sr of secretRows || []) {
      secretByMessage.set(sr.message_id, sr.secret_body);
    }
  }

  const kindByThread = new Map<string, ThreadKind>();
  for (const t of threadRows) {
    kindByThread.set(t.id, t.kind as ThreadKind);
  }

  const messagesByThread = new Map<string, ChatMessage[]>();
  for (const m of allMessages) {
    const threadKind = kindByThread.get(m.thread_id) || 'direct';
    const secretBody = secretByMessage.get(m.id);
    const isUnlocked = Boolean(m.locked_stars_cost && secretBody !== undefined);

    const mapped: ChatMessage = {
      id: m.id,
      senderId: m.sender_id,
      senderName: senderMap.get(m.sender_id) || 'عضو Egygram',
      isMe: Boolean(viewerId && m.sender_id === viewerId),
      text: m.body,
      time: formatMessageTime(m.created_at),
      topic: m.topic_slug ?? undefined,
      topicId: m.topic_id ?? undefined,
      views: threadKind === 'channel' ? m.views_count.toLocaleString('en-US') : undefined,
      reactions: buildReactionsSummary(threadKind, reactionRows, m.id, viewerId),
      lockedStarsCost: m.locked_stars_cost ?? undefined,
      unlocked: isUnlocked,
      lockedPreviewText: m.locked_preview_text ?? undefined,
      unlockedContent: secretBody,
      isCloud: true,
    };

    const list = messagesByThread.get(m.thread_id) || [];
    list.push(mapped);
    messagesByThread.set(m.thread_id, list);
  }

  return threadRows.map((t) => {
    const kind = t.kind as ThreadKind;
    const role = roleByThread.get(t.id);
    const isOwner = Boolean(viewerId && t.owner_id === viewerId);
    const isMember = Boolean(isOwner || role);
    const canPost = Boolean(
      viewerId &&
        (isOwner ||
          (kind === 'channel' ? role === 'moderator' || role === 'owner' : isMember))
    );

    const fallbackAvatar =
      kind === 'channel' ? MEDIA.postNile : kind === 'group' ? MEDIA.postDesk : MEDIA.avatarSara;

    const subtitle =
      t.description ||
      (kind === 'channel'
        ? `قناة بث · ${t.member_count.toLocaleString('en-US')} مشترك`
        : kind === 'group'
          ? `مجموعة نقاش · ${t.member_count.toLocaleString('en-US')} عضو`
          : 'محادثة خاصة');

    return {
      id: t.id,
      kind,
      title: t.title,
      subtitle,
      avatar: t.avatar_url || fallbackAvatar,
      verified: t.verified,
      unread: 0,
      topics: kind === 'group' ? topicsByThread.get(t.id) || ['#عام', '#أفكار'] : undefined,
      messages: messagesByThread.get(t.id) || [],
      isCloud: true,
      ownerId: t.owner_id,
      canPost,
      isMember,
    };
  });
}

export async function createCloudCommunity(payload: {
  ownerId: string;
  ownerName: string;
  kind: 'group' | 'channel';
  title: string;
  subtitle: string;
  avatarUrl?: string;
}): Promise<{ thread?: ChatThread; error?: string }> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };

  const { data: threadRow, error: threadErr } = await supabase
    .from('threads')
    .insert({
      kind: payload.kind,
      title: payload.title.trim(),
      description: payload.subtitle.trim(),
      avatar_url: payload.avatarUrl || null,
      owner_id: payload.ownerId,
      verified: true,
    })
    .select('*')
    .single();

  if (threadErr || !threadRow) {
    return { error: threadErr?.message || 'تعذر إنشاء المجتمع على السيرفر.' };
  }

  const welcomeBody =
    payload.kind === 'channel'
      ? `مرحباً بكم في ${threadRow.title}! تم تفعيل عدّاد المشاهدات الفعلي ومشاركات النجوم.`
      : `تم تأسيس مجموعة ${threadRow.title} بنجاح! ابدأ النقاش عبر المواضيع.`;

  const { data: welcomeMsg } = await supabase
    .from('messages')
    .insert({
      thread_id: threadRow.id,
      sender_id: payload.ownerId,
      topic_slug: payload.kind === 'group' ? '#عام' : null,
      body: welcomeBody,
    })
    .select('*')
    .single();

  const initialMsg: ChatMessage | undefined = welcomeMsg
    ? {
        id: welcomeMsg.id,
        senderId: payload.ownerId,
        senderName: payload.kind === 'channel' ? threadRow.title : payload.ownerName,
        isMe: payload.kind === 'group',
        text: welcomeMsg.body,
        time: 'الآن',
        topic: payload.kind === 'group' ? '#عام' : undefined,
        views: payload.kind === 'channel' ? '1' : undefined,
        reactions:
          payload.kind === 'channel'
            ? DEFAULT_CHANNEL_REACTIONS.map((label) => ({ label, count: 0, reacted: false }))
            : undefined,
        isCloud: true,
      }
    : undefined;

  return {
    thread: {
      id: threadRow.id,
      kind: payload.kind,
      title: threadRow.title,
      subtitle: threadRow.description || payload.subtitle,
      avatar: threadRow.avatar_url || payload.avatarUrl || MEDIA.postDesk,
      verified: threadRow.verified,
      unread: 0,
      topics: payload.kind === 'group' ? ['#عام', '#أفكار'] : undefined,
      messages: initialMsg ? [initialMsg] : [],
      isCloud: true,
      ownerId: threadRow.owner_id,
      canPost: true,
      isMember: true,
    },
  };
}

export async function startDirectChat(
  targetHandle: string
): Promise<{ threadId?: string; error?: string }> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };
  const clean = targetHandle.trim().toLowerCase().replace(/^@/, '');
  if (!clean) return { error: 'أدخل معرّف المستخدم لبدء المحادثة.' };

  const { data, error } = await supabase.rpc('start_direct_thread', {
    p_target_handle: clean,
  });

  if (error || !data) {
    if (error?.message.includes('TARGET_NOT_FOUND')) {
      return { error: `لم يتم العثور على حساب بالمعرّف @${clean}.` };
    }
    if (error?.message.includes('CANNOT_DM_SELF')) {
      return { error: 'لا يمكنك بدء محادثة خاصة مع نفسك.' };
    }
    return { error: error?.message || 'تعذر بدء المحادثة الخاصة.' };
  }

  return { threadId: data };
}

export async function joinCloudThread(
  threadId: string,
  userId: string,
  kind: ThreadKind
): Promise<{ error?: string }> {
  if (!supabase) return {};
  const role = kind === 'channel' ? 'subscriber' : 'member';
  const { error } = await supabase
    .from('thread_members')
    .upsert({ thread_id: threadId, user_id: userId, role }, { onConflict: 'thread_id,user_id' });
  return error ? { error: error.message } : {};
}

export async function sendCloudMessage(payload: {
  threadId: string;
  senderId: string;
  senderName: string;
  threadKind: ThreadKind;
  text: string;
  topicSlug?: string;
  lockedStarsCost?: number;
  lockedPreviewText?: string;
  lockedSecretBody?: string;
}): Promise<{ message?: ChatMessage; error?: string }> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };

  const hasLock =
    Boolean(payload.lockedStarsCost && payload.lockedStarsCost > 0 && payload.lockedSecretBody?.trim());

  const { data, error } = await supabase
    .from('messages')
    .insert({
      thread_id: payload.threadId,
      sender_id: payload.senderId,
      topic_slug: payload.threadKind === 'group' ? payload.topicSlug || '#عام' : null,
      body: payload.text.trim(),
      locked_stars_cost: hasLock ? payload.lockedStarsCost : null,
      locked_preview_text: hasLock ? payload.lockedPreviewText?.trim() || 'محتوى حصري مقفل بالنجوم' : null,
    })
    .select('*')
    .single();

  if (error || !data) {
    return { error: error?.message || 'تعذر إرسال الرسالة.' };
  }

  if (hasLock && payload.lockedSecretBody) {
    await supabase.from('message_locked_secrets').insert({
      message_id: data.id,
      secret_body: payload.lockedSecretBody.trim(),
    });
  }

  return {
    message: {
      id: data.id,
      senderId: data.sender_id,
      senderName: payload.senderName,
      isMe: true,
      text: data.body,
      time: 'الآن',
      topic: data.topic_slug ?? undefined,
      views: payload.threadKind === 'channel' ? '1' : undefined,
      reactions:
        payload.threadKind === 'channel'
          ? DEFAULT_CHANNEL_REACTIONS.map((label) => ({ label, count: 0, reacted: false }))
          : undefined,
      lockedStarsCost: data.locked_stars_cost ?? undefined,
      unlocked: hasLock,
      lockedPreviewText: data.locked_preview_text ?? undefined,
      unlockedContent: hasLock ? payload.lockedSecretBody?.trim() : undefined,
      isCloud: true,
    },
  };
}

export async function toggleCloudReaction(payload: {
  messageId: string;
  userId: string;
  label: string;
  currentlyReacted: boolean;
}): Promise<{ error?: string }> {
  if (!supabase) return {};

  if (payload.currentlyReacted) {
    const { error } = await supabase
      .from('message_reactions')
      .delete()
      .eq('message_id', payload.messageId)
      .eq('user_id', payload.userId)
      .eq('label', payload.label);
    return error ? { error: error.message } : {};
  }

  const { error } = await supabase.from('message_reactions').insert({
    message_id: payload.messageId,
    user_id: payload.userId,
    label: payload.label,
  });
  return error ? { error: error.message } : {};
}

export async function recordCloudChannelViews(
  messageIds: string[],
  viewerId: string
): Promise<void> {
  if (!supabase || messageIds.length === 0) return;
  const rows = messageIds.map((messageId) => ({
    message_id: messageId,
    viewer_id: viewerId,
  }));
  await supabase
    .from('message_views')
    .upsert(rows, { onConflict: 'message_id,viewer_id', ignoreDuplicates: true });
}

export async function unlockCloudStarMessage(messageId: string): Promise<{
  unlocked: boolean;
  alreadyUnlocked?: boolean;
  content?: string;
  newStarsBalance?: number;
  error?: string;
}> {
  if (!supabase) return { unlocked: false, error: 'الربط السحابي غير مفعّل.' };

  const { data, error } = await supabase.rpc('unlock_star_message', {
    p_message_id: messageId,
  });

  if (error) {
    if (error.message.includes('INSUFFICIENT_STARS')) {
      return { unlocked: false, error: 'رصيد النجوم غير كافٍ لفتح المحتوى.' };
    }
    return { unlocked: false, error: error.message };
  }

  const parsed = data as {
    unlocked?: boolean;
    already_unlocked?: boolean;
    content?: string;
    new_stars_balance?: number;
  } | null;

  return {
    unlocked: Boolean(parsed?.unlocked),
    alreadyUnlocked: parsed?.already_unlocked,
    content: parsed?.content,
    newStarsBalance: parsed?.new_stars_balance,
  };
}

export function subscribeToThreadRealtime(params: {
  threadId: string;
  threadKind: ThreadKind;
  userId: string;
  userName: string;
  onMessageInsert: (msg: ChatMessage) => void;
  onReactionRefresh: () => void;
  onPresenceCount: (count: number) => void;
  onTypingUser: (name: string) => void;
}): { sendTyping: () => void; unsubscribe: () => void } {
  if (!supabase) {
    return { sendTyping: () => {}, unsubscribe: () => {} };
  }

  const client = supabase;
  const channel = client.channel(`thread:${params.threadId}`, {
    config: { presence: { key: params.userId } },
  });

  channel
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `thread_id=eq.${params.threadId}`,
      },
      (payload) => {
        const row = payload.new as {
          id: string;
          sender_id: string;
          body: string;
          topic_slug: string | null;
          views_count: number;
          locked_stars_cost: number | null;
          locked_preview_text: string | null;
          created_at: string;
        };

        void client
          .from('profiles')
          .select('full_name')
          .eq('id', row.sender_id)
          .maybeSingle()
          .then(({ data: profile }) => {
            params.onMessageInsert({
              id: row.id,
              senderId: row.sender_id,
              senderName: profile?.full_name || 'عضو Egygram',
              isMe: row.sender_id === params.userId,
              text: row.body,
              time: formatMessageTime(row.created_at),
              topic: row.topic_slug ?? undefined,
              views:
                params.threadKind === 'channel'
                  ? row.views_count.toLocaleString('en-US')
                  : undefined,
              reactions:
                params.threadKind === 'channel'
                  ? DEFAULT_CHANNEL_REACTIONS.map((label) => ({
                      label,
                      count: 0,
                      reacted: false,
                    }))
                  : undefined,
              lockedStarsCost: row.locked_stars_cost ?? undefined,
              unlocked: false,
              lockedPreviewText: row.locked_preview_text ?? undefined,
              isCloud: true,
            });
          });
      }
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'message_reactions',
      },
      () => {
        params.onReactionRefresh();
      }
    )
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState();
      params.onPresenceCount(Math.max(1, Object.keys(state).length));
    })
    .on('broadcast', { event: 'typing' }, (payload) => {
      const info = payload.payload as { userId?: string; userName?: string } | undefined;
      if (info?.userId && info.userId !== params.userId && info.userName) {
        params.onTypingUser(info.userName);
      }
    })
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        void channel.track({ user_id: params.userId, user_name: params.userName });
      }
    });

  let lastTypingSentAt = 0;
  const sendTyping = () => {
    const now = Date.now();
    if (now - lastTypingSentAt < 1800) return;
    lastTypingSentAt = now;
    void channel.send({
      type: 'broadcast',
      event: 'typing',
      payload: { userId: params.userId, userName: params.userName },
    });
  };

  return {
    sendTyping,
    unsubscribe: () => {
      void client.removeChannel(channel);
    },
  };
}
