import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import { FlagIcon, LockIcon, SendIcon, StarIcon } from '../components/Icons';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import {
  fetchThreads,
  formatTimeAgo,
  reportThreadSafetyNative,
  type MobileMessage,
  type MobileThread,
  type SafetyReportReason,
} from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ChatRoom'>;

export const ChatRoomScreen: React.FC<Props> = ({ route, navigation }) => {
  const { threadId, title } = route.params;
  const { colors, userId, activeIdentity, showToast, refreshWorkspace } = useApp();

  const [thread, setThread] = useState<MobileThread | null>(null);
  const [messages, setMessages] = useState<MobileMessage[]>([]);
  const [activeTopic, setActiveTopic] = useState<string>('الكل');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const listRef = useRef<FlatList<MobileMessage>>(null);

  const loadThread = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const all = await fetchThreads(userId);
      const found = all.find((t) => t.id === threadId) || null;
      setThread(found);
      setMessages(found?.messages || []);
      if (found?.title) {
        navigation.setOptions({ title: found.title });
      }
    } finally {
      setLoading(false);
    }
  }, [threadId, userId, navigation]);

  const submitThreadReport = useCallback(
    async (reason: SafetyReportReason, label: string) => {
      const res = await reportThreadSafetyNative({
        threadId,
        reason,
        details: `بلاغ أمان من تطبيق الموبايل (${label})`,
      });
      if (res.error) {
        showToast(res.error);
      } else {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showToast('تم إرسال بلاغ المحادثة لفريق الأمان لمراجعتها بالكامل.');
      }
    },
    [threadId, showToast]
  );

  const openThreadSafetyAlert = useCallback(() => {
    Alert.alert(
      'إبلاغ عن تهديد أو مخالفة',
      'عند الإبلاغ، تُتاح المحادثة المُبلَّغ عنها كاملة لفريق الأمان للتحقق وحمايتك مع تسجيل المراجعة في سجل التدقيق الأمني.',
      [
        {
          text: 'تهديد أو ابتزاز (عاجل)',
          style: 'destructive',
          onPress: () => void submitThreadReport('threat', 'تهديد أو ابتزاز'),
        },
        {
          text: 'تحرش أو إساءة',
          onPress: () => void submitThreadReport('harassment', 'تحرش أو إساءة'),
        },
        {
          text: 'احتيال مالي أو نصب',
          onPress: () => void submitThreadReport('scam', 'احتيال مالي'),
        },
        { text: 'إلغاء', style: 'cancel' },
      ]
    );
  }, [submitThreadReport]);

  useEffect(() => {
    navigation.setOptions({
      ...(title ? { title } : {}),
      headerRight: () => (
        <Pressable
          onPress={openThreadSafetyAlert}
          hitSlop={10}
          accessibilityLabel="إبلاغ عن تهديد أو مخالفة"
          style={{ paddingHorizontal: 6 }}
        >
          <FlagIcon size={19} color={colors.accentRed} />
        </Pressable>
      ),
    });
    void loadThread();
  }, [loadThread, title, navigation, openThreadSafetyAlert, colors.accentRed]);

  // Real-time Supabase WebSocket subscription
  useEffect(() => {
    if (!userId || !threadId) return;
    const channel = supabase
      .channel(`mobile-thread:${threadId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `thread_id=eq.${threadId}`,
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
          setMessages((prev) => {
            if (prev.some((m) => m.id === row.id)) return prev;
            return [
              ...prev,
              {
                id: row.id,
                senderId: row.sender_id,
                senderName: row.sender_id === userId ? activeIdentity?.name || 'أنت' : 'عضو',
                isMe: row.sender_id === userId,
                body: row.body,
                topicSlug: row.topic_slug || undefined,
                timeAgo: formatTimeAgo(row.created_at),
                viewsCount: row.views_count || 0,
                lockedStarsCost: row.locked_stars_cost || undefined,
                lockedPreviewText: row.locked_preview_text || undefined,
                unlocked: row.sender_id === userId,
              },
            ];
          });
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [threadId, userId, activeIdentity?.name]);

  const visibleMessages = useMemo(() => {
    if (!thread || thread.kind !== 'group' || activeTopic === 'الكل') return messages;
    return messages.filter((m) => (m.topicSlug || '#عام') === activeTopic);
  }, [messages, thread, activeTopic]);

  const sendMessage = async () => {
    if (!userId || !draft.trim() || sending) return;
    setSending(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const text = draft.trim();
      setDraft('');
      const { data, error } = await supabase
        .from('messages')
        .insert({
          thread_id: threadId,
          sender_id: userId,
          topic_slug:
            thread?.kind === 'group'
              ? activeTopic === 'الكل'
                ? '#عام'
                : activeTopic
              : null,
          body: text,
        })
        .select('id, created_at')
        .single();
      if (error) {
        showToast('تعذر إرسال الرسالة.');
        setDraft(text);
        return;
      }
      if (data) {
        setMessages((prev) =>
          prev.some((m) => m.id === data.id)
            ? prev
            : [
                ...prev,
                {
                  id: data.id,
                  senderId: userId,
                  senderName: activeIdentity?.name || 'أنت',
                  isMe: true,
                  body: text,
                  topicSlug:
                    thread?.kind === 'group'
                      ? activeTopic === 'الكل'
                        ? '#عام'
                        : activeTopic
                      : undefined,
                  timeAgo: 'الآن',
                  viewsCount: 1,
                  unlocked: true,
                },
              ]
        );
      }
    } finally {
      setSending(false);
    }
  };

  const unlockStarMessage = async (msg: MobileMessage) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const { data, error } = await supabase.rpc('unlock_star_message', {
      p_message_id: msg.id,
    });
    if (error) {
      if (error.message.includes('INSUFFICIENT_STARS')) {
        showToast('رصيد النجوم غير كافٍ — يمكنك الشحن من المحفظة عبر المتجر.');
      } else {
        showToast(error.message);
      }
      return;
    }
    const res = data as { unlocked?: boolean; content?: string } | null;
    if (res?.unlocked) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id ? { ...m, unlocked: true, unlockedBody: res.content } : m
        )
      );
      void refreshWorkspace();
      showToast('تم فتح المحتوى الحصري بالنجوم!');
    }
  };

  const joinThread = async () => {
    if (!userId || !thread) return;
    await supabase.from('thread_members').upsert(
      {
        thread_id: thread.id,
        user_id: userId,
        role: thread.kind === 'channel' ? 'subscriber' : 'member',
      },
      { onConflict: 'thread_id,user_id' }
    );
    showToast(thread.kind === 'channel' ? 'تم الاشتراك في القناة' : 'تم الانضمام للمجموعة');
    void loadThread();
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bgPage }]}>
        <ActivityIndicator color={colors.textPrimary} />
      </View>
    );
  }

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={90}
      >
        {/* Group Topics Bar */}
        {thread?.kind === 'group' && thread.topics.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ maxHeight: 46, backgroundColor: colors.bgSurface }}
            contentContainerStyle={styles.topicsBar}
          >
            {['الكل', ...thread.topics].map((tp) => {
              const active = activeTopic === tp;
              return (
                <Pressable
                  key={tp}
                  onPress={() => setActiveTopic(tp)}
                  style={[
                    styles.topicChip,
                    { backgroundColor: active ? colors.textPrimary : colors.bgElevated },
                  ]}
                >
                  <Text
                    style={[
                      styles.topicText,
                      { color: active ? colors.bgSurface : colors.textSecondary },
                    ]}
                  >
                    {tp}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        <FlatList
          ref={listRef}
          data={visibleMessages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesList}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          renderItem={({ item }) => {
            const isChannel = thread?.kind === 'channel';
            const isLocked = Boolean(item.lockedStarsCost && !item.unlocked);

            return (
              <View
                style={[
                  styles.bubbleWrap,
                  !isChannel && (item.isMe ? styles.alignEnd : styles.alignStart),
                ]}
              >
                <View
                  style={[
                    styles.bubble,
                    isChannel && styles.channelCard,
                    {
                      backgroundColor:
                        !isChannel && item.isMe ? colors.textPrimary : colors.bgSurface,
                      borderColor: colors.borderSubtle,
                    },
                  ]}
                >
                  {!item.isMe || isChannel ? (
                    <Text
                      style={[
                        styles.senderName,
                        { color: isChannel ? colors.accentBlue : colors.textSecondary },
                      ]}
                    >
                      {item.senderName}
                      {item.topicSlug ? ` · ${item.topicSlug}` : ''}
                    </Text>
                  ) : null}

                  <Text
                    style={[
                      styles.msgText,
                      {
                        color: !isChannel && item.isMe ? colors.bgSurface : colors.textPrimary,
                      },
                    ]}
                  >
                    {item.body}
                  </Text>

                  {item.lockedStarsCost ? (
                    isLocked ? (
                      <Pressable
                        onPress={() => void unlockStarMessage(item)}
                        style={[
                          styles.lockedBox,
                          {
                            backgroundColor: colors.accentGoldSoft,
                            borderColor: colors.accentGold,
                          },
                        ]}
                      >
                        <LockIcon size={15} color={colors.accentGold} />
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.lockedTitle, { color: colors.textPrimary }]}>
                            {item.lockedPreviewText || 'محتوى حصري للمشتركين'}
                          </Text>
                          <Text style={[styles.lockedSub, { color: colors.accentGold }]}>
                            اضغط للفتح مقابل {item.lockedStarsCost} نجمة ★
                          </Text>
                        </View>
                      </Pressable>
                    ) : item.unlockedBody ? (
                      <View
                        style={[
                          styles.unlockedBox,
                          { backgroundColor: colors.bgElevated },
                        ]}
                      >
                        <View style={styles.unlockedTag}>
                          <StarIcon size={12} color={colors.accentGold} />
                          <Text style={[styles.unlockedLabel, { color: colors.accentGold }]}>
                            محتوى حصري مفتوح
                          </Text>
                        </View>
                        <Text style={[styles.msgText, { color: colors.textPrimary }]}>
                          {item.unlockedBody}
                        </Text>
                      </View>
                    ) : null
                  ) : null}

                  <Text
                    style={[
                      styles.msgTime,
                      {
                        color:
                          !isChannel && item.isMe
                            ? colors.mode === 'dark'
                              ? 'rgba(0,0,0,0.55)'
                              : 'rgba(255,255,255,0.68)'
                            : colors.textMuted,
                      },
                    ]}
                  >
                    {item.timeAgo}
                    {isChannel ? ` · ${item.viewsCount} مشاهدة` : ''}
                  </Text>
                </View>
              </View>
            );
          }}
        />

        {thread && !thread.isMember ? (
          <View
            style={[
              styles.joinBar,
              { backgroundColor: colors.bgSurface, borderTopColor: colors.borderSubtle },
            ]}
          >
            <Pressable
              onPress={() => void joinThread()}
              style={[styles.joinBtn, { backgroundColor: colors.textPrimary }]}
            >
              <Text style={[styles.joinBtnText, { color: colors.bgSurface }]}>
                {thread.kind === 'channel' ? 'اشتراك في القناة' : 'انضمام للمجموعة'}
              </Text>
            </Pressable>
          </View>
        ) : thread?.canPost !== false ? (
          <View
            style={[
              styles.composerBar,
              { backgroundColor: colors.bgSurface, borderTopColor: colors.borderSubtle },
            ]}
          >
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={
                thread?.kind === 'channel' ? 'اكتب منشوراً للقناة...' : 'اكتب رسالة...'
              }
              placeholderTextColor={colors.textMuted}
              multiline
              style={[
                styles.input,
                { backgroundColor: colors.bgElevated, color: colors.textPrimary },
              ]}
            />
            <Pressable
              onPress={() => void sendMessage()}
              disabled={sending}
              style={[styles.sendBtn, { backgroundColor: colors.textPrimary }]}
            >
              {sending ? (
                <ActivityIndicator size="small" color={colors.bgSurface} />
              ) : (
                <SendIcon size={17} color={colors.bgSurface} />
              )}
            </Pressable>
          </View>
        ) : (
          <View
            style={[
              styles.readOnlyBar,
              { backgroundColor: colors.bgSurface, borderTopColor: colors.borderSubtle },
            ]}
          >
            <Text style={{ color: colors.textMuted, fontSize: 12.5 }}>
              قناة بث — النشر متاح لمشرفي القناة فقط
            </Text>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topicsBar: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    alignItems: 'center',
  },
  topicChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  topicText: {
    fontSize: 12,
    fontWeight: '700',
  },
  messagesList: {
    padding: 14,
    gap: 10,
  },
  bubbleWrap: {
    width: '100%',
  },
  alignEnd: {
    alignItems: 'flex-end',
  },
  alignStart: {
    alignItems: 'flex-start',
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  channelCard: {
    maxWidth: '100%',
    width: '100%',
  },
  senderName: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  msgText: {
    fontSize: 14.5,
    lineHeight: 21,
  },
  lockedBox: {
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  lockedTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  lockedSub: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  unlockedBox: {
    marginTop: 8,
    borderRadius: 12,
    padding: 10,
    gap: 4,
  },
  unlockedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  unlockedLabel: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  msgTime: {
    fontSize: 10.5,
    marginTop: 5,
    textAlign: 'left',
  },
  composerBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 10,
    gap: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxHeight: 110,
    fontSize: 15,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinBar: {
    padding: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  joinBtn: {
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  joinBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  readOnlyBar: {
    padding: 14,
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
