import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import {
  BookmarkIcon,
  CommentIcon,
  HeartIcon,
  MoreDotsIcon,
  RepostIcon,
  SendIcon,
  ShareIcon,
  StarIcon,
  VerifiedBadge,
} from '../components/Icons';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import {
  blockUserNative,
  deletePostNative,
  fetchSinglePostNative,
  submitContentReportNative,
  type MobilePost,
} from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

const { width: SCREEN_W } = Dimensions.get('window');

export const PostDetailScreen: React.FC<{
  route: { params: { postId: string } };
}> = ({ route }) => {
  const { postId } = route.params;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors, userId, activeIdentity, openGiftModal, showToast } = useApp();

  const [post, setPost] = useState<MobilePost | null>(null);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const p = await fetchSinglePostNative(postId, userId);
      setPost(p);
    } finally {
      setLoading(false);
    }
  }, [postId, userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleLike = async () => {
    if (!userId || !post) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next = !post.likedByMe;
    setPost((prev) =>
      prev
        ? { ...prev, likedByMe: next, likesCount: Math.max(0, prev.likesCount + (next ? 1 : -1)) }
        : null
    );
    if (next) await supabase.from('post_likes').insert({ post_id: post.id, user_id: userId });
    else await supabase.from('post_likes').delete().eq('post_id', post.id).eq('user_id', userId);
  };

  const toggleSave = async () => {
    if (!userId || !post) return;
    void Haptics.selectionAsync();
    const next = !post.savedByMe;
    setPost((prev) => (prev ? { ...prev, savedByMe: next } : null));
    if (next) {
      await supabase.from('post_saves').insert({ post_id: post.id, user_id: userId });
      showToast('تم الحفظ');
    } else {
      await supabase.from('post_saves').delete().eq('post_id', post.id).eq('user_id', userId);
    }
  };

  const toggleRepost = async () => {
    if (!userId || !post) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next = !post.repostedByMe;
    setPost((prev) =>
      prev
        ? { ...prev, repostedByMe: next, repostsCount: Math.max(0, prev.repostsCount + (next ? 1 : -1)) }
        : null
    );
    if (next) await supabase.from('post_reposts').insert({ post_id: post.id, user_id: userId });
    else await supabase.from('post_reposts').delete().eq('post_id', post.id).eq('user_id', userId);
  };

  const sendComment = async () => {
    if (!userId || !post || !draft.trim() || sending) return;
    setSending(true);
    try {
      const { data, error } = await supabase
        .from('comments')
        .insert({ post_id: post.id, author_id: userId, body: draft.trim() })
        .select('id, body')
        .single();
      if (!error && data) {
        setPost((prev) =>
          prev
            ? {
                ...prev,
                commentsCount: prev.commentsCount + 1,
                comments: [
                  ...prev.comments,
                  {
                    id: data.id,
                    authorName: activeIdentity?.name || 'أنت',
                    body: data.body,
                    timeAgo: 'الآن',
                  },
                ],
              }
            : null
        );
        setDraft('');
      }
    } finally {
      setSending(false);
    }
  };

  const openSafetyMenu = () => {
    if (!userId || !post) return;
    const isMine = post.authorUserId === userId;
    if (isMine) {
      Alert.alert('إدارة منشورك', 'اختر الإجراء المطلوب', [
        {
          text: 'حذف المنشور نهائياً',
          style: 'destructive',
          onPress: async () => {
            const res = await deletePostNative(post.id);
            if (res.error) showToast(res.error);
            else {
              showToast('تم حذف المنشور');
              navigation.goBack();
            }
          },
        },
        { text: 'إلغاء', style: 'cancel' },
      ]);
      return;
    }

    Alert.alert('خيارات المحتوى والأمان', 'ساعدنا في إبقاء مجتمع إيجي غرام آمناً', [
      {
        text: 'إبلاغ عن محتوى مخالف',
        onPress: async () => {
          const res = await submitContentReportNative({
            reporterId: userId,
            targetType: 'post',
            targetId: post.id,
            targetLabel: post.body.slice(0, 60) || post.authorName,
            reason: 'spam',
            details: 'بلاغ مباشر من صفحة المنشور',
          });
          showToast(res.error || 'تم استلام البلاغ بنجاح وسيُراجع من فريق الأمان.');
        },
      },
      {
        text: `حظر @${post.authorHandle}`,
        style: 'destructive',
        onPress: async () => {
          const res = await blockUserNative(userId, post.authorUserId);
          if (res.error) showToast(res.error);
          else {
            showToast(`تم حظر @${post.authorHandle}`);
            navigation.goBack();
          }
        },
      },
      { text: 'إلغاء', style: 'cancel' },
    ]);
  };

  if (loading) {
    return (
      <View style={[styles.centerBox, { backgroundColor: colors.bgPage }]}>
        <ActivityIndicator size="large" color={colors.textPrimary} />
      </View>
    );
  }

  if (!post) {
    return (
      <View style={[styles.centerBox, { backgroundColor: colors.bgPage }]}>
        <Text style={{ color: colors.textSecondary, fontSize: 14 }}>المنشور غير متاح حالياً.</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.bgPage }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={[styles.card, { backgroundColor: colors.bgSurface, borderBottomColor: colors.borderSubtle }]}>
          <View style={styles.header}>
            <Pressable
              onPress={() => navigation.navigate('PublicProfile', { userId: post.authorUserId })}
              style={styles.authorRow}
            >
              {post.authorAvatar ? (
                <Image source={{ uri: post.authorAvatar }} style={styles.avatar} contentFit="cover" />
              ) : (
                <View style={[styles.avatar, { backgroundColor: colors.bgElevated, alignItems: 'center', justifyContent: 'center' }]}>
                  <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>
                    {post.authorName.slice(0, 1)}
                  </Text>
                </View>
              )}
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Text style={[styles.authorName, { color: colors.textPrimary }]}>{post.authorName}</Text>
                  {post.authorVerified ? <VerifiedBadge size={14} /> : null}
                </View>
                <Text style={[styles.meta, { color: colors.textMuted }]}>
                  @{post.authorHandle} · {post.timeAgo}
                </Text>
              </View>
            </Pressable>

            <Pressable onPress={openSafetyMenu} hitSlop={10}>
              <MoreDotsIcon size={20} color={colors.textSecondary} />
            </Pressable>
          </View>

          {post.mediaUrls.length > 0 ? (
            <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}>
              {post.mediaUrls.map((uri, i) => (
                <Image
                  key={i}
                  source={{ uri }}
                  style={{ width: SCREEN_W, height: Math.round(SCREEN_W * 1.15) }}
                  contentFit="cover"
                />
              ))}
            </ScrollView>
          ) : null}

          {post.body ? (
            <Text style={[styles.body, { color: colors.textPrimary }]}>{post.body}</Text>
          ) : null}

          <View style={[styles.actionsRow, { borderTopColor: colors.borderSubtle }]}>
            <View style={styles.actionsLeft}>
              <Pressable onPress={() => void toggleLike()} style={styles.actBtn}>
                <HeartIcon size={22} color={colors.textPrimary} active={post.likedByMe} />
                <Text style={[styles.actCount, { color: colors.textPrimary }]}>{post.likesCount}</Text>
              </Pressable>
              <View style={styles.actBtn}>
                <CommentIcon size={20} color={colors.textPrimary} />
                <Text style={[styles.actCount, { color: colors.textPrimary }]}>{post.commentsCount}</Text>
              </View>
              <Pressable onPress={() => void toggleRepost()} style={styles.actBtn}>
                <RepostIcon size={20} color={colors.textPrimary} active={post.repostedByMe} />
                <Text style={[styles.actCount, { color: colors.textPrimary }]}>{post.repostsCount}</Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  openGiftModal({
                    targetName: post.authorName,
                    recipientUserId: post.authorUserId,
                    postId: post.id,
                  })
                }
                style={[styles.giftPill, { backgroundColor: colors.accentGoldSoft }]}
              >
                <StarIcon size={13} color={colors.accentGold} />
                <Text style={[styles.giftText, { color: colors.textPrimary }]}>هدية 3D</Text>
              </Pressable>
            </View>
            <View style={styles.actionsLeft}>
              <Pressable
                onPress={() =>
                  void Share.share({
                    message: `${post.authorName}: ${post.body.slice(0, 120)}\nhttps://egygram.com/`,
                  })
                }
                hitSlop={8}
              >
                <ShareIcon size={20} color={colors.textPrimary} />
              </Pressable>
              <Pressable onPress={() => void toggleSave()} hitSlop={8}>
                <BookmarkIcon size={21} color={colors.textPrimary} active={post.savedByMe} />
              </Pressable>
            </View>
          </View>
        </View>

        <View style={styles.commentsSection}>
          <Text style={[styles.commentsHeading, { color: colors.textSecondary }]}>
            التعليقات ({post.comments.length})
          </Text>
          {post.comments.length === 0 ? (
            <Text style={[styles.noComments, { color: colors.textMuted }]}>
              لا توجد تعليقات بعد — ابدأ النقاش الآن.
            </Text>
          ) : (
            post.comments.map((c) => (
              <View
                key={c.id}
                style={[styles.commentBubble, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}
              >
                <View style={styles.commentHead}>
                  <Text style={[styles.commentAuthor, { color: colors.textPrimary }]}>{c.authorName}</Text>
                  <Text style={[styles.commentTime, { color: colors.textMuted }]}>{c.timeAgo}</Text>
                </View>
                <Text style={[styles.commentBody, { color: colors.textPrimary }]}>{c.body}</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <View
        style={[
          styles.composerBar,
          { backgroundColor: colors.bgSurface, borderTopColor: colors.borderSubtle },
        ]}
      >
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="أضف تعليقاً..."
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
        />
        <Pressable
          onPress={() => void sendComment()}
          disabled={sending || !draft.trim()}
          style={[styles.sendBtn, { backgroundColor: colors.textPrimary, opacity: draft.trim() ? 1 : 0.45 }]}
        >
          <SendIcon size={17} color={colors.bgSurface} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { borderBottomWidth: StyleSheet.hairlineWidth },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
  },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  avatar: { width: 42, height: 42, borderRadius: 21 },
  authorName: { fontSize: 14.5, fontWeight: '700' },
  meta: { fontSize: 12, marginTop: 1 },
  body: { fontSize: 15, lineHeight: 23, paddingHorizontal: 14, paddingVertical: 12 },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionsLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  actBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actCount: { fontSize: 13, fontWeight: '600' },
  giftPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  giftText: { fontSize: 12, fontWeight: '700' },
  commentsSection: { padding: 14, gap: 10 },
  commentsHeading: { fontSize: 13, fontWeight: '700' },
  noComments: { fontSize: 13, paddingVertical: 12 },
  commentBubble: { padding: 12, borderRadius: 14, borderWidth: 1, gap: 4 },
  commentHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  commentAuthor: { fontSize: 13, fontWeight: '700' },
  commentTime: { fontSize: 11 },
  commentBody: { fontSize: 13.5, lineHeight: 20 },
  composerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    textAlign: 'right',
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
