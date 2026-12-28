import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { BrandLogo } from '../components/BrandLogo';
import {
  BookmarkIcon,
  CameraIcon,
  CloseIcon,
  CommentIcon,
  GiftIcon,
  HeartIcon,
  MegaphoneIcon,
  PlusSquareIcon,
  RepostIcon,
  SendIcon,
  ShareIcon,
  StarIcon,
  VaultIcon,
  VerifiedBadge,
} from '../components/Icons';
import { StoryViewerModal } from '../components/StoryViewerModal';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import {
  fetchRankedPosts,
  fetchStories,
  type MobilePost,
  type MobileStory,
} from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

const { width: SCREEN_W } = Dimensions.get('window');

type FeedMood = 'all' | 'following' | 'text' | 'pages';

const MOODS: { id: FeedMood; label: string }[] = [
  { id: 'all', label: 'لك' },
  { id: 'following', label: 'المتابَعون' },
  { id: 'text', label: 'خواطر' },
  { id: 'pages', label: 'الصفحات' },
];

export const FeedScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    colors,
    userId,
    workspace,
    activeIdentity,
    openGiftModal,
    openPromoteModal,
    showToast,
  } = useApp();

  const [mood, setMood] = useState<FeedMood>('all');
  const [posts, setPosts] = useState<MobilePost[]>([]);
  const [stories, setStories] = useState<MobileStory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeStoryIndex, setActiveStoryIndex] = useState<number | null>(null);
  const [commentsPost, setCommentsPost] = useState<MobilePost | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const lastTapRef = useRef<{ postId: string; ts: number }>({ postId: '', ts: 0 });

  const loadData = useCallback(
    async (selectedMood: FeedMood, isRefresh = false) => {
      if (!userId) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const [pList, sList] = await Promise.all([
          fetchRankedPosts(userId, selectedMood),
          fetchStories(userId),
        ]);
        setPosts(pList);
        setStories(sList);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [userId]
  );

  useEffect(() => {
    void loadData(mood, false);
  }, [mood, loadData]);

  const toggleLike = async (post: MobilePost) => {
    if (!userId) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const nextLiked = !post.likedByMe;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === post.id
          ? { ...p, likedByMe: nextLiked, likesCount: Math.max(0, p.likesCount + (nextLiked ? 1 : -1)) }
          : p
      )
    );
    if (nextLiked) {
      await supabase.from('post_likes').insert({ post_id: post.id, user_id: userId });
    } else {
      await supabase.from('post_likes').delete().eq('post_id', post.id).eq('user_id', userId);
    }
  };

  const handleMediaTap = (post: MobilePost) => {
    const now = Date.now();
    if (lastTapRef.current.postId === post.id && now - lastTapRef.current.ts < 300) {
      if (!post.likedByMe) {
        void toggleLike(post);
      } else {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      lastTapRef.current = { postId: '', ts: 0 };
    } else {
      lastTapRef.current = { postId: post.id, ts: now };
    }
  };

  const toggleSave = async (post: MobilePost) => {
    if (!userId) return;
    void Haptics.selectionAsync();
    const nextSaved = !post.savedByMe;
    setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, savedByMe: nextSaved } : p)));
    if (nextSaved) {
      await supabase.from('post_saves').insert({ post_id: post.id, user_id: userId });
      showToast('تم حفظ المنشور في محفوظاتك');
    } else {
      await supabase.from('post_saves').delete().eq('post_id', post.id).eq('user_id', userId);
    }
  };

  const toggleRepost = async (post: MobilePost) => {
    if (!userId) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next = !post.repostedByMe;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === post.id
          ? {
              ...p,
              repostedByMe: next,
              repostsCount: Math.max(0, p.repostsCount + (next ? 1 : -1)),
            }
          : p
      )
    );
    if (next) {
      await supabase.from('post_reposts').insert({ post_id: post.id, user_id: userId });
      showToast('تمت إعادة النشر على ملفك');
    } else {
      await supabase.from('post_reposts').delete().eq('post_id', post.id).eq('user_id', userId);
    }
  };

  const votePoll = async (post: MobilePost, optionIndex: number) => {
    if (!post.poll || post.poll.votedIndex !== undefined) return;
    void Haptics.selectionAsync();
    const updatedOptions = post.poll.options.map((opt, idx) =>
      idx === optionIndex ? { ...opt, votes: opt.votes + 1 } : opt
    );
    setPosts((prev) =>
      prev.map((p) =>
        p.id === post.id && p.poll
          ? { ...p, poll: { ...p.poll, options: updatedOptions, votedIndex: optionIndex } }
          : p
      )
    );
    await supabase.rpc('vote_in_poll', {
      p_poll_id: post.poll.id,
      p_option_index: optionIndex,
    });
  };

  const submitComment = async () => {
    if (!commentsPost || !userId || !commentDraft.trim() || postingComment) return;
    setPostingComment(true);
    try {
      const { data, error } = await supabase
        .from('comments')
        .insert({
          post_id: commentsPost.id,
          author_id: userId,
          body: commentDraft.trim(),
        })
        .select('id, body')
        .single();
      if (!error && data) {
        const newComment = {
          id: data.id,
          authorName: activeIdentity?.name || 'أنت',
          body: data.body,
          timeAgo: 'الآن',
        };
        setPosts((prev) =>
          prev.map((p) =>
            p.id === commentsPost.id
              ? { ...p, commentsCount: p.commentsCount + 1, comments: [...p.comments, newComment] }
              : p
          )
        );
        setCommentsPost((prev) =>
          prev
            ? { ...prev, commentsCount: prev.commentsCount + 1, comments: [...prev.comments, newComment] }
            : null
        );
        setCommentDraft('');
      }
    } finally {
      setPostingComment(false);
    }
  };

  const sharePost = async (post: MobilePost) => {
    await Share.share({
      message: `${post.authorName}: ${post.body.slice(0, 140)}\nhttps://egygram.com/`,
    });
  };

  const markStorySeen = useCallback(
    (storyId: string) => {
      if (!userId) return;
      setStories((prev) => prev.map((s) => (s.id === storyId ? { ...s, seen: true } : s)));
      void supabase
        .from('story_views')
        .upsert({ story_id: storyId, viewer_id: userId }, { onConflict: 'story_id,viewer_id' });
    },
    [userId]
  );

  const renderHeader = () => (
    <View>
      {/* 24h Stories Tray */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[
          styles.storiesTray,
          { borderBottomColor: colors.borderSubtle },
        ]}
      >
        <Pressable
          onPress={() => navigation.navigate('CameraStudio', { initialTarget: 'story' })}
          style={styles.storyItem}
        >
          <View
            style={[
              styles.storyAddCircle,
              { backgroundColor: colors.bgElevated, borderColor: colors.borderHairline },
            ]}
          >
            {activeIdentity?.avatarUrl ? (
              <Image source={{ uri: activeIdentity.avatarUrl }} style={styles.storyAvatarImg} contentFit="cover" />
            ) : (
              <Text style={[styles.avatarInitial, { color: colors.textPrimary }]}>
                {(activeIdentity?.name || 'أ').slice(0, 1)}
              </Text>
            )}
            <View style={[styles.storyPlusBadge, { backgroundColor: colors.accentBlue, borderColor: colors.bgSurface }]}>
              <Text style={styles.storyPlusText}>+</Text>
            </View>
          </View>
          <Text style={[styles.storyName, { color: colors.textSecondary }]} numberOfLines={1}>
            قصتك
          </Text>
        </Pressable>

        {stories.map((st, idx) => (
          <Pressable
            key={st.id}
            onPress={() => setActiveStoryIndex(idx)}
            style={styles.storyItem}
          >
            <LinearGradient
              colors={
                st.seen
                  ? [colors.borderHairline, colors.borderHairline]
                  : [colors.storyRingStart, colors.storyRingEnd]
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.storyRing}
            >
              <View style={[styles.storyInner, { backgroundColor: colors.bgSurface }]}>
                {st.authorAvatar ? (
                  <Image source={{ uri: st.authorAvatar }} style={styles.storyAvatarImg} contentFit="cover" />
                ) : (
                  <Image source={{ uri: st.mediaUrl }} style={styles.storyAvatarImg} contentFit="cover" />
                )}
              </View>
            </LinearGradient>
            <Text style={[styles.storyName, { color: colors.textPrimary }]} numberOfLines={1}>
              {st.authorName}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Mood Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.moodBar}
      >
        {MOODS.map((m) => {
          const active = mood === m.id;
          return (
            <Pressable
              key={m.id}
              onPress={() => {
                void Haptics.selectionAsync();
                setMood(m.id);
              }}
              style={[
                styles.moodChip,
                {
                  backgroundColor: active ? colors.textPrimary : colors.bgElevated,
                },
              ]}
            >
              <Text
                style={[
                  styles.moodLabel,
                  { color: active ? colors.bgSurface : colors.textSecondary },
                ]}
              >
                {m.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  const renderPost = ({ item }: { item: MobilePost }) => {
    const totalPollVotes = item.poll
      ? item.poll.options.reduce((sum, o) => sum + o.votes, 0)
      : 0;

    return (
      <View
        style={[
          styles.postCard,
          {
            backgroundColor: colors.bgSurface,
            borderBottomColor: colors.borderSubtle,
          },
        ]}
      >
        {/* Post Header */}
        <View style={styles.postHeader}>
          <View style={styles.authorLeft}>
            {item.authorAvatar ? (
              <Image source={{ uri: item.authorAvatar }} style={styles.postAvatar} contentFit="cover" />
            ) : (
              <View style={[styles.postAvatar, { backgroundColor: colors.bgElevated, alignItems: 'center', justifyContent: 'center' }]}>
                <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>
                  {item.authorName.slice(0, 1)}
                </Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <View style={styles.authorNameRow}>
                <Text style={[styles.authorName, { color: colors.textPrimary }]} numberOfLines={1}>
                  {item.authorName}
                </Text>
                {item.authorVerified ? <VerifiedBadge size={14} /> : null}
                {item.isPage ? (
                  <View style={[styles.pageTag, { backgroundColor: colors.bgElevated }]}>
                    <Text style={[styles.pageTagText, { color: colors.textSecondary }]}>صفحة</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.postMeta, { color: colors.textMuted }]} numberOfLines={1}>
                @{item.authorHandle} · {item.timeAgo}
                {item.location ? ` · ${item.location}` : ''}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => openPromoteModal(item.body.slice(0, 40) || item.authorName, 'post')}
            style={[styles.promoteChip, { backgroundColor: colors.bgElevated }]}
          >
            <MegaphoneIcon size={14} color={colors.textPrimary} />
            <Text style={[styles.promoteChipText, { color: colors.textPrimary }]}>ترويج</Text>
          </Pressable>
        </View>

        {/* Body Text */}
        {item.body ? (
          <Text style={[styles.postBody, { color: colors.textPrimary }]}>{item.body}</Text>
        ) : null}

        {/* Media Gallery */}
        {item.mediaUrls.length > 0 ? (
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            style={styles.mediaScroll}
          >
            {item.mediaUrls.map((url, idx) => (
              <Pressable key={`${item.id}-${idx}`} onPress={() => handleMediaTap(item)}>
                <Image
                  source={{ uri: url }}
                  style={{ width: SCREEN_W, height: Math.round(SCREEN_W * 1.05) }}
                  contentFit="cover"
                />
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        {/* Poll */}
        {item.poll ? (
          <View style={[styles.pollBox, { backgroundColor: colors.bgElevated, borderColor: colors.borderSubtle }]}>
            <Text style={[styles.pollQ, { color: colors.textPrimary }]}>{item.poll.question}</Text>
            {item.poll.options.map((opt, idx) => {
              const pct = totalPollVotes > 0 ? Math.round((opt.votes / totalPollVotes) * 100) : 0;
              const voted = item.poll?.votedIndex !== undefined;
              const isMine = item.poll?.votedIndex === idx;
              return (
                <Pressable
                  key={`${item.poll?.id}-${idx}`}
                  onPress={() => void votePoll(item, idx)}
                  style={[
                    styles.pollOpt,
                    {
                      backgroundColor: colors.bgSurface,
                      borderColor: isMine ? colors.accentBlue : colors.borderHairline,
                    },
                  ]}
                >
                  {voted ? (
                    <View
                      style={[
                        styles.pollFill,
                        {
                          width: `${pct}%`,
                          backgroundColor: isMine ? colors.accentBlueSoft : colors.bgElevated,
                        },
                      ]}
                    />
                  ) : null}
                  <Text style={[styles.pollOptText, { color: colors.textPrimary }]}>{opt.label}</Text>
                  {voted ? (
                    <Text style={[styles.pollPct, { color: colors.textSecondary }]}>{pct}%</Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {/* Actions Bar */}
        <View style={styles.actionsBar}>
          <View style={styles.actionsLeft}>
            <Pressable onPress={() => void toggleLike(item)} style={styles.actionBtn} hitSlop={6}>
              <HeartIcon size={22} color={colors.textPrimary} active={item.likedByMe} />
              {item.likesCount > 0 ? (
                <Text style={[styles.actionCount, { color: colors.textPrimary }]}>
                  {item.likesCount}
                </Text>
              ) : null}
            </Pressable>

            <Pressable onPress={() => setCommentsPost(item)} style={styles.actionBtn} hitSlop={6}>
              <CommentIcon size={21} color={colors.textPrimary} />
              {item.commentsCount > 0 ? (
                <Text style={[styles.actionCount, { color: colors.textPrimary }]}>
                  {item.commentsCount}
                </Text>
              ) : null}
            </Pressable>

            <Pressable onPress={() => void toggleRepost(item)} style={styles.actionBtn} hitSlop={6}>
              <RepostIcon size={20} color={colors.textPrimary} active={item.repostedByMe} />
              {item.repostsCount > 0 ? (
                <Text style={[styles.actionCount, { color: colors.textPrimary }]}>
                  {item.repostsCount}
                </Text>
              ) : null}
            </Pressable>

            <Pressable
              onPress={() =>
                openGiftModal({
                  targetName: item.authorName,
                  recipientUserId: item.authorUserId,
                  postId: item.id,
                })
              }
              style={styles.actionBtn}
              hitSlop={6}
            >
              <GiftIcon size={21} color={colors.textPrimary} />
              {item.giftsReceivedStars > 0 ? (
                <Text style={[styles.actionCount, { color: colors.accentGold }]}>
                  {item.giftsReceivedStars} ★
                </Text>
              ) : null}
            </Pressable>

            <Pressable onPress={() => void sharePost(item)} style={styles.actionBtn} hitSlop={6}>
              <ShareIcon size={19} color={colors.textPrimary} />
            </Pressable>
          </View>

          <Pressable onPress={() => void toggleSave(item)} hitSlop={8}>
            <BookmarkIcon size={21} color={colors.textPrimary} active={item.savedByMe} />
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.bgSurface }]}>
      {/* Instagram/Threads Top Header */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: colors.bgSurface,
            borderBottomColor: colors.borderSubtle,
          },
        ]}
      >
        <BrandLogo iconSize={28} showWordmark />
        <View style={styles.topActions}>
          <Pressable
            onPress={() => navigation.navigate('Vault')}
            style={styles.topIconBtn}
            hitSlop={8}
          >
            <VaultIcon size={22} color={colors.textPrimary} />
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('CameraStudio', { initialTarget: 'story' })}
            style={styles.topIconBtn}
            hitSlop={8}
          >
            <CameraIcon size={23} color={colors.textPrimary} />
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('Wallet')}
            style={[styles.starsPill, { backgroundColor: colors.bgElevated }]}
          >
            <StarIcon size={14} color={colors.accentGold} />
            <Text style={[styles.starsText, { color: colors.textPrimary }]}>
              {(workspace?.starsBalance ?? 0).toLocaleString('en-US')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('Create', { initialMode: 'post' })}
            style={styles.topIconBtn}
            hitSlop={8}
          >
            <PlusSquareIcon size={24} color={colors.textPrimary} />
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={[styles.skeletonWrap, { backgroundColor: colors.bgPage }]}>
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              style={[styles.skeletonCard, { backgroundColor: colors.bgSurface }]}
            >
              <View style={styles.skelRow}>
                <View style={[styles.skelCircle, { backgroundColor: colors.bgElevated }]} />
                <View style={{ flex: 1, gap: 6 }}>
                  <View style={[styles.skelLine, { width: '42%', backgroundColor: colors.bgElevated }]} />
                  <View style={[styles.skelLine, { width: '26%', backgroundColor: colors.bgElevated }]} />
                </View>
              </View>
              <View style={[styles.skelMedia, { backgroundColor: colors.bgElevated }]} />
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          renderItem={renderPost}
          ListHeaderComponent={renderHeader}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadData(mood, true)}
              tintColor={colors.textPrimary}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                الخلاصة جاهزة لانطلاقتك
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                انشر أول صورة أو خاطرة أو قصة 24 ساعة لتظهر فوراً في مجتمع إيجي غرام.
              </Text>
              <Pressable
                onPress={() => navigation.navigate('Create', { initialMode: 'post' })}
                style={[styles.emptyBtn, { backgroundColor: colors.textPrimary }]}
              >
                <Text style={[styles.emptyBtnText, { color: colors.bgSurface }]}>
                  إنشاء أول منشور
                </Text>
              </Pressable>
            </View>
          }
          style={{ backgroundColor: colors.bgPage }}
          contentContainerStyle={{ paddingBottom: 110 }}
          showsVerticalScrollIndicator={false}
        />
      )}

      <StoryViewerModal
        stories={stories}
        initialIndex={activeStoryIndex}
        onClose={() => setActiveStoryIndex(null)}
        onSeen={markStorySeen}
        onStoryUpdated={() => void loadData(mood, true)}
      />

      {/* Comments Sheet Modal */}
      <Modal
        visible={Boolean(commentsPost)}
        transparent
        animationType="slide"
        onRequestClose={() => setCommentsPost(null)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={{ flex: 1 }} onPress={() => setCommentsPost(null)} />
          <View style={[styles.commentSheet, { backgroundColor: colors.bgSurface }]}>
            <View style={styles.commentHeader}>
              <Text style={[styles.commentTitle, { color: colors.textPrimary }]}>
                التعليقات ({commentsPost?.comments.length ?? 0})
              </Text>
              <Pressable onPress={() => setCommentsPost(null)}>
                <CloseIcon size={20} color={colors.textPrimary} />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 340 }}>
              {commentsPost?.comments.length ? (
                commentsPost.comments.map((cm) => (
                  <View key={cm.id} style={[styles.commentRow, { borderBottomColor: colors.borderSubtle }]}>
                    <Text style={[styles.commentAuthor, { color: colors.textPrimary }]}>
                      {cm.authorName}{' '}
                      <Text style={{ color: colors.textMuted, fontWeight: '400', fontSize: 11.5 }}>
                        · {cm.timeAgo}
                      </Text>
                    </Text>
                    <Text style={[styles.commentBody, { color: colors.textPrimary }]}>{cm.body}</Text>
                  </View>
                ))
              ) : (
                <Text style={[styles.noComments, { color: colors.textSecondary }]}>
                  كن أول من يعلّق على هذا المنشور
                </Text>
              )}
            </ScrollView>
            <View style={[styles.commentInputBar, { borderTopColor: colors.borderSubtle }]}>
              <TextInput
                value={commentDraft}
                onChangeText={setCommentDraft}
                placeholder="أضف تعليقاً..."
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.commentInput,
                  { backgroundColor: colors.bgElevated, color: colors.textPrimary },
                ]}
              />
              <Pressable
                onPress={() => void submitComment()}
                disabled={postingComment}
                style={[styles.commentSendBtn, { backgroundColor: colors.textPrimary }]}
              >
                {postingComment ? (
                  <ActivityIndicator size="small" color={colors.bgSurface} />
                ) : (
                  <SendIcon size={16} color={colors.bgSurface} />
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    height: 52,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  starsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  starsText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  topIconBtn: {
    padding: 2,
  },
  storiesTray: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  storyItem: {
    width: 68,
    alignItems: 'center',
  },
  storyAddCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  storyPlusBadge: {
    position: 'absolute',
    bottom: -2,
    end: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyPlusText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
    lineHeight: 15,
  },
  storyRing: {
    width: 66,
    height: 66,
    borderRadius: 33,
    padding: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyInner: {
    width: '100%',
    height: '100%',
    borderRadius: 31,
    padding: 2,
  },
  storyAvatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: 30,
  },
  avatarInitial: {
    fontSize: 22,
    fontWeight: '700',
  },
  storyName: {
    fontSize: 11.5,
    marginTop: 5,
    fontWeight: '500',
  },
  moodBar: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  moodChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  moodLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  postCard: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 12,
    marginBottom: 6,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 10,
  },
  authorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  postAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  authorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  authorName: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  pageTag: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  pageTagText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  postMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  promoteChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  promoteChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  postBody: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    fontSize: 15,
    lineHeight: 22,
  },
  mediaScroll: {
    marginBottom: 4,
  },
  pollBox: {
    marginHorizontal: 14,
    marginTop: 4,
    marginBottom: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  pollQ: {
    fontSize: 14,
    fontWeight: '700',
  },
  pollOpt: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  pollFill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    start: 0,
  },
  pollOptText: {
    fontSize: 13.5,
    fontWeight: '600',
    zIndex: 1,
  },
  pollPct: {
    fontSize: 12.5,
    fontWeight: '700',
    zIndex: 1,
  },
  actionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  actionsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  actionCount: {
    fontSize: 13,
    fontWeight: '600',
  },
  skeletonWrap: {
    flex: 1,
    padding: 14,
    gap: 14,
  },
  skeletonCard: {
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  skelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  skelCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  skelLine: {
    height: 12,
    borderRadius: 6,
  },
  skelMedia: {
    height: 220,
    borderRadius: 12,
  },
  emptyBox: {
    paddingHorizontal: 28,
    paddingVertical: 56,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  emptySub: {
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
  },
  emptyBtn: {
    marginTop: 18,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
  },
  emptyBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  commentSheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 16,
    paddingBottom: 28,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  commentTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  commentRow: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  commentAuthor: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  commentBody: {
    fontSize: 14,
    marginTop: 3,
    lineHeight: 20,
  },
  noComments: {
    textAlign: 'center',
    paddingVertical: 28,
    fontSize: 13.5,
  },
  commentInputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  commentInput: {
    flex: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  commentSendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
