import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { BrandLogo } from '../components/BrandLogo';
import {
  BellIcon,
  BookmarkIcon,
  CloseIcon,
  CommentIcon,
  HeartIcon,
  LocationPinIcon,
  MegaphoneIcon,
  MoreDotsIcon,
  RepostIcon,
  SearchIcon,
  SendIcon,
  ShareIcon,
  StarIcon,
  VerifiedBadge,
} from '../components/Icons';
import { StoryViewerModal } from '../components/StoryViewerModal';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import {
  blockUserNative,
  deletePostNative,
  fetchBlockedUserIdsNative,
  fetchDiscoverPeople,
  fetchRankedPosts,
  fetchStories,
  fetchThreads,
  fetchUnreadNotificationsCountNative,
  submitContentReportNative,
  toggleFollowProfileNative,
  type MobileDiscoverPerson,
  type MobilePost,
  type MobileStory,
  type MobileThread,
} from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

const { width: SCREEN_W } = Dimensions.get('window');

type FolderFilter = 'all' | 'following' | 'text' | 'channels' | 'nearby';

const FOLDER_PILLS: { id: FolderFilter; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'following', label: 'متابَعون' },
  { id: 'text', label: 'نقاشات' },
  { id: 'channels', label: 'قنوات' },
  { id: 'nearby', label: 'قريبون' },
];

export const FeedScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    colors,
    themeMode,
    userId,
    activeIdentity,
    refreshWorkspace,
    openGiftModal,
    openPromoteModal,
    showToast,
  } = useApp();

  const [folder, setFolder] = useState<FolderFilter>('all');
  const [posts, setPosts] = useState<MobilePost[]>([]);
  const [stories, setStories] = useState<MobileStory[]>([]);
  const [channels, setChannels] = useState<MobileThread[]>([]);
  const [suggestedPeople, setSuggestedPeople] = useState<MobileDiscoverPerson[]>([]);
  const [unreadThreadsCount, setUnreadThreadsCount] = useState(0);
  const [unreadNotifsCount, setUnreadNotifsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [activeStoryIndex, setActiveStoryIndex] = useState<number | null>(null);
  const [commentsPost, setCommentsPost] = useState<MobilePost | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [postingComment, setPostingComment] = useState(false);

  // Quick 24h Note modal
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState(activeIdentity?.activeNoteText || '');
  const [savingNote, setSavingNote] = useState(false);

  const lastTapRef = useRef<{ postId: string; ts: number }>({ postId: '', ts: 0 });

  const loadData = useCallback(
    async (selectedFolder: FolderFilter, isRefresh = false) => {
      if (!userId) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const apiMood =
          selectedFolder === 'following'
            ? 'following'
            : selectedFolder === 'text'
              ? 'text'
              : 'all';

        const [pList, sList, tList, discoverList, blockedSet, unreadNotifs] = await Promise.all([
          selectedFolder === 'channels' || selectedFolder === 'nearby'
            ? Promise.resolve<MobilePost[]>([])
            : fetchRankedPosts(userId, apiMood),
          fetchStories(userId),
          fetchThreads(userId),
          fetchDiscoverPeople(userId),
          fetchBlockedUserIdsNative(userId),
          fetchUnreadNotificationsCountNative(userId),
        ]);

        setPosts(pList.filter((p) => !blockedSet.has(p.authorUserId)));
        setStories(sList.filter((s) => !blockedSet.has(s.authorUserId)));
        setSuggestedPeople(
          discoverList.filter((u) => !blockedSet.has(u.id)).slice(0, 12)
        );
        const chs = tList.filter((t) => t.kind === 'channel');
        setChannels(chs);
        setUnreadThreadsCount(Math.min(9, tList.length));
        setUnreadNotifsCount(unreadNotifs);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [userId]
  );

  useEffect(() => {
    void loadData(folder, false);
  }, [folder, loadData]);

  useFocusEffect(
    useCallback(() => {
      if (!userId) return;
      void fetchUnreadNotificationsCountNative(userId).then(setUnreadNotifsCount);
    }, [userId])
  );

  const toggleSuggestedFollow = async (person: MobileDiscoverPerson) => {
    if (!userId) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next = !person.following;
    setSuggestedPeople((prev) =>
      prev.map((u) => (u.id === person.id ? { ...u, following: next } : u))
    );
    await toggleFollowProfileNative(userId, person.id, next);
  };

  const openPostSafetyMenu = (post: MobilePost) => {
    if (!userId) return;
    if (post.authorUserId === userId) {
      Alert.alert('خيارات منشورك', 'إدارة المنشور', [
        {
          text: 'حذف المنشور نهائياً',
          style: 'destructive',
          onPress: async () => {
            const res = await deletePostNative(post.id);
            if (res.error) showToast(res.error);
            else {
              setPosts((prev) => prev.filter((p) => p.id !== post.id));
              showToast('تم حذف المنشور');
            }
          },
        },
        { text: 'إلغاء', style: 'cancel' },
      ]);
      return;
    }

    Alert.alert('خيارات المحتوى والأمان', 'أمان مجتمع إيجي غرام', [
      {
        text: 'إبلاغ عن محتوى مخالف',
        onPress: async () => {
          const res = await submitContentReportNative({
            reporterId: userId,
            targetType: 'post',
            targetId: post.id,
            targetLabel: post.body.slice(0, 60) || post.authorName,
            reason: 'spam',
            details: 'بلاغ مباشر من الخلاصة الرئيسية',
          });
          showToast(res.error || 'تم استلام البلاغ وسيُراجع من فريق الأمان.');
        },
      },
      {
        text: `حظر @${post.authorHandle}`,
        style: 'destructive',
        onPress: () => {
          Alert.alert(
            `حظر ${post.authorName}؟`,
            'لن ترى منشورات هذا المستخدم مرة أخرى ويمكنك إدارة الحظر من الإعدادات.',
            [
              { text: 'إلغاء', style: 'cancel' },
              {
                text: 'تأكيد الحظر',
                style: 'destructive',
                onPress: async () => {
                  const res = await blockUserNative(userId, post.authorUserId);
                  if (res.error) showToast(res.error);
                  else {
                    setPosts((prev) => prev.filter((p) => p.authorUserId !== post.authorUserId));
                    setStories((prev) => prev.filter((s) => s.authorUserId !== post.authorUserId));
                    setSuggestedPeople((prev) => prev.filter((u) => u.id !== post.authorUserId));
                    showToast(`تم حظر @${post.authorHandle}`);
                  }
                },
              },
            ]
          );
        },
      },
      { text: 'إلغاء', style: 'cancel' },
    ]);
  };

  const saveQuickNote = async () => {
    if (!userId || savingNote) return;
    setSavingNote(true);
    try {
      const clean = noteDraft.trim().slice(0, 60);
      await supabase.from('status_notes').delete().eq('user_id', userId);
      if (clean) {
        await supabase.from('status_notes').insert({
          user_id: userId,
          note_text: clean,
        });
      }
      await refreshWorkspace();
      setNoteModalOpen(false);
      showToast(clean ? 'تم تحديث ملاحظتك لمدة 24 ساعة' : 'تمت إزالة الملاحظة');
    } finally {
      setSavingNote(false);
    }
  };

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
      if (!post.likedByMe) void toggleLike(post);
      else void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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
      showToast('تم الحفظ في مجموعاتك');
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
      showToast('تمت إعادة النشر في بروفايلك');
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

  const ringColors: [string, string] =
    themeMode === 'dark' ? ['#FFFFFF', '#38BDF8'] : ['#0A0A0A', '#0284C7'];

  const renderFeedTop = () => (
    <View style={{ backgroundColor: colors.bgSurface }}>
      {/* 1) Quick Folder Filter Pills Strip */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[
          styles.folderStrip,
          { borderBottomColor: colors.borderSubtle },
        ]}
      >
        {FOLDER_PILLS.map((pill) => {
          const active = folder === pill.id;
          return (
            <Pressable
              key={pill.id}
              onPress={() => {
                void Haptics.selectionAsync();
                setFolder(pill.id);
              }}
              style={[
                styles.folderPill,
                {
                  backgroundColor: active ? colors.textPrimary : colors.bgElevated,
                },
              ]}
            >
              <Text
                style={[
                  styles.folderLabel,
                  { color: active ? colors.bgSurface : colors.textPrimary },
                ]}
              >
                {pill.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* 2) Stories & Live Note Strip */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[
          styles.storiesTray,
          { borderBottomColor: colors.borderSubtle },
        ]}
      >
        {/* Own Story + Floating Note Pill */}
        <View style={styles.storyItem}>
          <Pressable
            onPress={() => {
              setNoteDraft(activeIdentity?.activeNoteText || '');
              setNoteModalOpen(true);
            }}
            style={[
              styles.floatingNotePill,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
            ]}
          >
            <Text style={[styles.floatingNoteText, { color: colors.textPrimary }]} numberOfLines={1}>
              {activeIdentity?.activeNoteText || 'ملاحظة...'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => navigation.navigate('CameraStudio', { initialTarget: 'story' })}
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
            <View
              style={[
                styles.storyPlusBadge,
                { backgroundColor: colors.textPrimary, borderColor: colors.bgSurface },
              ]}
            >
              <Text style={[styles.storyPlusText, { color: colors.bgSurface }]}>+</Text>
            </View>
          </Pressable>
          <Text style={[styles.storyName, { color: colors.textPrimary, fontWeight: '600' }]} numberOfLines={1}>
            قصتك
          </Text>
        </View>

        {stories.map((st, idx) => (
          <Pressable
            key={st.id}
            onPress={() => setActiveStoryIndex(idx)}
            style={[styles.storyItem, { paddingTop: 14 }]}
          >
            <LinearGradient
              colors={
                st.audience === 'close_friends'
                  ? ['#16A34A', '#22C55E']
                  : st.seen
                    ? [colors.borderHairline, colors.borderHairline]
                    : ringColors
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.storyRing}
            >
              <View style={[styles.storyInner, { backgroundColor: colors.bgSurface }]}>
                <Image
                  source={{ uri: st.authorAvatar || st.mediaUrl }}
                  style={styles.storyAvatarImg}
                  contentFit="cover"
                />
              </View>
            </LinearGradient>
            <Text style={[styles.storyName, { color: colors.textPrimary }]} numberOfLines={1}>
              {st.authorName}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Inline Nearby Radar Banner when 'قريبون' folder is active */}
      {folder === 'nearby' ? (
        <View
          style={[
            styles.nearbyCard,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <View style={styles.nearbyHead}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <LocationPinIcon size={17} color={colors.textPrimary} />
              <Text style={[styles.nearbyTitle, { color: colors.textPrimary }]}>
                رادار القريبين منك (نطاق 500م)
              </Text>
            </View>
            <View style={[styles.softBadge, { backgroundColor: colors.bgElevated }]}>
              <Text style={[styles.softBadgeText, { color: colors.textSecondary }]}>خصوصية كاملة</Text>
            </View>
          </View>
          <Text style={[styles.nearbyDesc, { color: colors.textSecondary }]}>
            لا نشارك موقعك الدقيق أبداً — يظهر فقط المسافة التقريبية لمن فعّل الرادار اختيارياً.
          </Text>
          <Pressable
            onPress={() => navigation.navigate('Explore', { initialTab: 'nearby' })}
            style={[styles.nearbyCta, { backgroundColor: colors.textPrimary }]}
          >
            <Text style={[styles.nearbyCtaText, { color: colors.bgSurface }]}>
              تفعيل واستكشاف القريبين الآن
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* Suggested Creators Horizontal Carousel (مقترحون للمتابعة) */}
      {folder === 'all' && suggestedPeople.length > 0 ? (
        <View
          style={[
            styles.suggestedSection,
            { backgroundColor: colors.bgSurface, borderBottomColor: colors.borderSubtle },
          ]}
        >
          <View style={styles.suggestedHead}>
            <Text style={[styles.suggestedTitle, { color: colors.textPrimary }]}>
              مقترحون للمتابعة
            </Text>
            <Pressable onPress={() => navigation.navigate('Explore', { initialTab: 'people' })}>
              <Text style={[styles.suggestedSeeAll, { color: colors.accentBlue }]}>عرض الكل</Text>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.suggestedRow}
          >
            {suggestedPeople.map((person) => (
              <View
                key={person.id}
                style={[
                  styles.suggestedCard,
                  { backgroundColor: colors.bgPage, borderColor: colors.borderSubtle },
                ]}
              >
                <Pressable
                  onPress={() => navigation.navigate('PublicProfile', { userId: person.id })}
                  style={{ alignItems: 'center', width: '100%' }}
                >
                  {person.avatarUrl ? (
                    <Image source={{ uri: person.avatarUrl }} style={styles.suggestedAvatar} contentFit="cover" />
                  ) : (
                    <View
                      style={[
                        styles.suggestedAvatar,
                        { backgroundColor: colors.bgElevated, alignItems: 'center', justifyContent: 'center' },
                      ]}
                    >
                      <Text style={{ color: colors.textPrimary, fontWeight: '800', fontSize: 18 }}>
                        {person.name.slice(0, 1).toUpperCase()}
                      </Text>
                    </View>
                  )}
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 7 }}>
                    <Text style={[styles.suggestedName, { color: colors.textPrimary }]} numberOfLines={1}>
                      {person.name}
                    </Text>
                    {person.verified ? <VerifiedBadge size={12} /> : null}
                  </View>
                  <Text style={[styles.suggestedHandle, { color: colors.textMuted }]} numberOfLines={1}>
                    @{person.handle}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => void toggleSuggestedFollow(person)}
                  style={[
                    styles.suggestedFollowBtn,
                    {
                      backgroundColor: person.following ? colors.bgElevated : colors.textPrimary,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.suggestedFollowText,
                      { color: person.following ? colors.textPrimary : colors.bgSurface },
                    ]}
                  >
                    {person.following ? 'متابَع ✓' : 'متابعة'}
                  </Text>
                </Pressable>
              </View>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {/* Inline Hybrid Channels List when 'قنوات' folder is active */}
      {folder === 'channels' ? (
        <View style={{ paddingBottom: 12 }}>
          {channels.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                لا توجد قنوات عامة حالياً
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                افتح قسم الرسائل والقنوات لإنشاء أول قناة بث أو الانضمام للقنوات المميزة.
              </Text>
              <Pressable
                onPress={() => navigation.navigate('Messages')}
                style={[styles.emptyBtn, { backgroundColor: colors.textPrimary }]}
              >
                <Text style={[styles.emptyBtnText, { color: colors.bgSurface }]}>
                  فتح القنوات والرسائل
                </Text>
              </Pressable>
            </View>
          ) : (
            channels.map((ch) => {
              const lastMsg = ch.messages[ch.messages.length - 1];
              return (
                <Pressable
                  key={ch.id}
                  onPress={() => navigation.navigate('ChatRoom', { threadId: ch.id, title: ch.title })}
                  style={[
                    styles.channelCard,
                    { backgroundColor: colors.bgSurface, borderBottomColor: colors.borderSubtle },
                  ]}
                >
                  <View style={styles.channelHeader}>
                    <View style={styles.authorLeft}>
                      {ch.avatarUrl ? (
                        <Image source={{ uri: ch.avatarUrl }} style={styles.channelAvatar} contentFit="cover" />
                      ) : (
                        <View
                          style={[
                            styles.channelAvatar,
                            { backgroundColor: colors.textPrimary, alignItems: 'center', justifyContent: 'center' },
                          ]}
                        >
                          <Text style={{ color: colors.bgSurface, fontWeight: '800', fontSize: 15 }}>
                            {ch.title.slice(0, 1)}
                          </Text>
                        </View>
                      )}
                      <View style={{ flex: 1 }}>
                        <View style={styles.authorNameRow}>
                          <Text style={[styles.authorName, { color: colors.textPrimary }]} numberOfLines={1}>
                            {ch.title}
                          </Text>
                          {ch.verified ? <VerifiedBadge size={14} /> : null}
                        </View>
                        <Text style={[styles.postMeta, { color: colors.textMuted }]} numberOfLines={1}>
                          قناة عامة {ch.handle ? `· @${ch.handle}` : ''} · {ch.messages.length} منشور
                        </Text>
                      </View>
                    </View>
                    <View style={[styles.softBadge, { backgroundColor: colors.bgElevated }]}>
                      <Text style={[styles.softBadgeText, { color: colors.textPrimary }]}>
                        {ch.isMember ? 'منضم ✓' : 'عرض'}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.channelBody, { color: colors.textPrimary }]} numberOfLines={3}>
                    {lastMsg?.body || ch.subtitle || 'اضغط للدخول إلى القناة ومشاهدة التحديثات.'}
                  </Text>
                </Pressable>
              );
            })
          )}
        </View>
      ) : null}
    </View>
  );

  const renderPost = ({ item }: { item: MobilePost }) => {
    const isThreadCard = item.mediaUrls.length === 0 && !item.poll;
    const totalPollVotes = item.poll
      ? item.poll.options.reduce((sum, o) => sum + o.votes, 0)
      : 0;

    // 2) Threads-Inspired Connected Discussion Card (when text-only)
    if (isThreadCard) {
      const latestReply = item.comments[item.comments.length - 1];
      return (
        <View
          style={[
            styles.threadCard,
            { backgroundColor: colors.bgSurface, borderBottomColor: colors.borderSubtle },
          ]}
        >
          <View style={styles.threadRail}>
            <Pressable onPress={() => navigation.navigate('PublicProfile', { userId: item.authorUserId })}>
              {item.authorAvatar ? (
                <Image source={{ uri: item.authorAvatar }} style={styles.postAvatar} contentFit="cover" />
              ) : (
                <View style={[styles.postAvatar, { backgroundColor: colors.bgElevated, alignItems: 'center', justifyContent: 'center' }]}>
                  <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>
                    {item.authorName.slice(0, 1)}
                  </Text>
                </View>
              )}
            </Pressable>
            <View style={[styles.threadLine, { backgroundColor: colors.borderHairline }]} />
            <View style={[styles.threadMiniDot, { backgroundColor: colors.bgElevated, borderColor: colors.borderHairline }]}>
              <Text style={{ color: colors.textSecondary, fontSize: 10, fontWeight: '700' }}>
                {latestReply ? latestReply.authorName.slice(0, 1) : '↵'}
              </Text>
            </View>
          </View>

          <View style={styles.threadMain}>
            <View style={styles.threadHeadRow}>
              <Pressable
                onPress={() => navigation.navigate('PublicProfile', { userId: item.authorUserId })}
                style={styles.authorNameRow}
              >
                <Text style={[styles.authorName, { color: colors.textPrimary }]} numberOfLines={1}>
                  @{item.authorHandle}
                </Text>
                {item.authorVerified ? <VerifiedBadge size={13} /> : null}
                <View style={[styles.softBadge, { backgroundColor: colors.bgElevated }]}>
                  <Text style={[styles.softBadgeText, { color: colors.textSecondary }]}>نقاش</Text>
                </View>
              </Pressable>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={[styles.postMeta, { color: colors.textMuted }]}>{item.timeAgo}</Text>
                <Pressable onPress={() => openPostSafetyMenu(item)} hitSlop={8}>
                  <MoreDotsIcon size={17} color={colors.textMuted} />
                </Pressable>
              </View>
            </View>

            <Text style={[styles.threadBody, { color: colors.textPrimary }]}>{item.body}</Text>

            <View style={styles.threadActions}>
              <Pressable onPress={() => void toggleLike(item)} style={styles.actionBtn} hitSlop={6}>
                <HeartIcon size={20} color={colors.textPrimary} active={item.likedByMe} />
                {item.likesCount > 0 ? (
                  <Text style={[styles.actionCount, { color: colors.textSecondary }]}>{item.likesCount}</Text>
                ) : null}
              </Pressable>
              <Pressable onPress={() => setCommentsPost(item)} style={styles.actionBtn} hitSlop={6}>
                <CommentIcon size={19} color={colors.textPrimary} />
                {item.commentsCount > 0 ? (
                  <Text style={[styles.actionCount, { color: colors.textSecondary }]}>{item.commentsCount}</Text>
                ) : null}
              </Pressable>
              <Pressable onPress={() => void toggleRepost(item)} style={styles.actionBtn} hitSlop={6}>
                <RepostIcon size={19} color={colors.textPrimary} active={item.repostedByMe} />
                {item.repostsCount > 0 ? (
                  <Text style={[styles.actionCount, { color: colors.textSecondary }]}>{item.repostsCount}</Text>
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
                style={[styles.giftPillBtn, { backgroundColor: colors.bgElevated }]}
              >
                <StarIcon size={12} color={colors.accentGold} />
                <Text style={[styles.giftPillText, { color: colors.textPrimary }]}>هدية 3D</Text>
              </Pressable>
            </View>

            {latestReply ? (
              <Pressable onPress={() => setCommentsPost(item)} style={styles.threadReplyPreview}>
                <Text style={[styles.threadReplyText, { color: colors.textSecondary }]} numberOfLines={2}>
                  <Text style={{ fontWeight: '700', color: colors.textPrimary }}>{latestReply.authorName} </Text>
                  {latestReply.body}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      );
    }

    // 1) Instagram 4:5 Editorial Photo / Carousel / Poll Post
    return (
      <View
        style={[
          styles.postCard,
          { backgroundColor: colors.bgSurface, borderBottomColor: colors.borderSubtle },
        ]}
      >
        <View style={styles.postHeader}>
          <Pressable
            onPress={() => navigation.navigate('PublicProfile', { userId: item.authorUserId })}
            style={styles.authorLeft}
          >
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
                  <View style={[styles.softBadge, { backgroundColor: colors.bgElevated }]}>
                    <Text style={[styles.softBadgeText, { color: colors.textSecondary }]}>صفحة</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.postMeta, { color: colors.textMuted }]} numberOfLines={1}>
                {item.location ? `${item.location} · ` : ''}
                {item.timeAgo}
              </Text>
            </View>
          </Pressable>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable
              onPress={() => openPromoteModal(item.body.slice(0, 40) || item.authorName, 'post')}
              style={[styles.promoteChip, { backgroundColor: colors.bgElevated }]}
            >
              <MegaphoneIcon size={13} color={colors.textPrimary} />
              <Text style={[styles.promoteChipText, { color: colors.textPrimary }]}>ترويج</Text>
            </Pressable>
            <Pressable
              onPress={() => openPostSafetyMenu(item)}
              hitSlop={8}
              accessibilityLabel="خيارات المنشور والإبلاغ"
            >
              <MoreDotsIcon size={19} color={colors.textSecondary} />
            </Pressable>
          </View>
        </View>

        {/* Edge-to-Edge 4:5 Media */}
        {item.mediaUrls.length > 0 ? (
          <View style={{ position: 'relative' }}>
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
                    style={{ width: SCREEN_W, height: Math.round(SCREEN_W * 1.15) }}
                    contentFit="cover"
                  />
                </Pressable>
              ))}
            </ScrollView>
            {item.mediaUrls.length > 1 ? (
              <View style={styles.carouselBadge}>
                <Text style={styles.carouselBadgeText}>1 / {item.mediaUrls.length}</Text>
              </View>
            ) : null}
          </View>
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

        {/* Crisp Action Row with Prominent ★ 3D Gift Pill */}
        <View style={styles.actionsBar}>
          <View style={styles.actionsLeft}>
            <Pressable onPress={() => void toggleLike(item)} style={styles.actionBtn} hitSlop={6}>
              <HeartIcon size={22} color={colors.textPrimary} active={item.likedByMe} />
              {item.likesCount > 0 ? (
                <Text style={[styles.actionCount, { color: item.likedByMe ? '#ED4956' : colors.textPrimary }]}>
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
              style={[styles.giftPillBtn, { backgroundColor: colors.bgElevated }]}
            >
              <StarIcon size={12} color={colors.accentGold} />
              <Text style={[styles.giftPillText, { color: colors.textPrimary }]}>
                {item.giftsReceivedStars > 0 ? `${item.giftsReceivedStars} ★` : 'هدية 3D'}
              </Text>
            </Pressable>

            <Pressable onPress={() => void sharePost(item)} style={styles.actionBtn} hitSlop={6}>
              <ShareIcon size={19} color={colors.textPrimary} />
            </Pressable>
          </View>

          <Pressable onPress={() => void toggleSave(item)} hitSlop={8}>
            <BookmarkIcon size={21} color={colors.textPrimary} active={item.savedByMe} />
          </Pressable>
        </View>

        {item.body ? (
          <Text style={[styles.postCaption, { color: colors.textPrimary }]}>
            <Text style={{ fontWeight: '800' }}>{item.authorHandle} </Text>
            {item.body}
          </Text>
        ) : null}
      </View>
    );
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.bgSurface }]}>
      {/* Exact v11 Top Brand Header: Logo + [Search, Bell, Messages] */}
      <View
        style={[
          styles.topBar,
          { backgroundColor: colors.bgSurface, borderBottomColor: colors.borderSubtle },
        ]}
      >
        <BrandLogo iconSize={28} showWordmark />
        <View style={styles.topActions}>
          <Pressable
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              navigation.navigate('Live');
            }}
            style={{
              backgroundColor: '#FF3040',
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: 999,
              marginEnd: 2,
            }}
            hitSlop={6}
            accessibilityLabel="إيجي غرام لايف"
          >
            <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>LIVE</Text>
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('Explore')}
            style={styles.topIconBtn}
            hitSlop={8}
          >
            <SearchIcon size={22} color={colors.textPrimary} />
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('Notifications')}
            style={styles.topIconBtn}
            hitSlop={8}
            accessibilityLabel="الإشعارات والتفاعلات"
          >
            <BellIcon size={22} color={colors.textPrimary} />
            {unreadNotifsCount > 0 ? (
              <View style={styles.msgCountBadge}>
                <Text style={styles.msgCountText}>
                  {unreadNotifsCount > 9 ? '9+' : unreadNotifsCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('Messages')}
            style={styles.topIconBtn}
            hitSlop={8}
          >
            <SendIcon size={21} color={colors.textPrimary} />
            {unreadThreadsCount > 0 ? (
              <View style={styles.msgCountBadge}>
                <Text style={styles.msgCountText}>{unreadThreadsCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={[styles.skeletonWrap, { backgroundColor: colors.bgPage }]}>
          {[0, 1].map((i) => (
            <View key={i} style={[styles.skeletonCard, { backgroundColor: colors.bgSurface }]}>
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
          ListHeaderComponent={renderFeedTop}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadData(folder, true)}
              tintColor={colors.textPrimary}
            />
          }
          ListEmptyComponent={
            folder === 'channels' || folder === 'nearby' ? undefined : (
              <View style={styles.emptyBox}>
                <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                  الخلاصة جاهزة لانطلاقتك
                </Text>
                <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                  انشر أول صورة 4:5 أو نقاش أو قصة 24 ساعة من الكاميرا الآن.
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
            )
          }
          style={{ backgroundColor: colors.bgPage }}
          contentContainerStyle={{ paddingBottom: 112 }}
          showsVerticalScrollIndicator={false}
        />
      )}

      <StoryViewerModal
        stories={stories}
        initialIndex={activeStoryIndex}
        onClose={() => setActiveStoryIndex(null)}
        onSeen={markStorySeen}
        onStoryUpdated={() => void loadData(folder, true)}
      />

      {/* Quick 24h Note Composer Modal */}
      <Modal
        visible={noteModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setNoteModalOpen(false)}
      >
        <View style={styles.centerModalBackdrop}>
          <View style={[styles.noteCard, { backgroundColor: colors.bgSurface }]}>
            <Text style={[styles.commentTitle, { color: colors.textPrimary }]}>ملاحظتك لمدة 24 ساعة</Text>
            <TextInput
              value={noteDraft}
              onChangeText={setNoteDraft}
              maxLength={60}
              placeholder="شارك فكرة سريعة تظهر فوق صورتك..."
              placeholderTextColor={colors.textMuted}
              style={[styles.commentInput, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                onPress={() => setNoteModalOpen(false)}
                style={[styles.noteBtn, { backgroundColor: colors.bgElevated }]}
              >
                <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>إلغاء</Text>
              </Pressable>
              <Pressable
                onPress={() => void saveQuickNote()}
                disabled={savingNote}
                style={[styles.noteBtn, { backgroundColor: colors.textPrimary }]}
              >
                {savingNote ? (
                  <ActivityIndicator size="small" color={colors.bgSurface} />
                ) : (
                  <Text style={{ color: colors.bgSurface, fontWeight: '700' }}>حفظ</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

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
                style={[styles.commentInput, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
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
    height: 50,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  topIconBtn: {
    padding: 2,
    position: 'relative',
  },
  redDot: {
    position: 'absolute',
    top: 1,
    end: 1,
    width: 7.5,
    height: 7.5,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  msgCountBadge: {
    position: 'absolute',
    top: -4,
    start: -6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  msgCountText: { color: '#FFFFFF', fontSize: 9.5, fontWeight: '800' },
  folderStrip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  folderPill: {
    paddingHorizontal: 14,
    paddingVertical: 6.5,
    borderRadius: 999,
  },
  folderLabel: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  storiesTray: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  storyItem: {
    width: 68,
    alignItems: 'center',
    position: 'relative',
  },
  floatingNotePill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: -8,
    zIndex: 4,
    maxWidth: 74,
  },
  floatingNoteText: { fontSize: 9.5, fontWeight: '700' },
  storyAddCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  storyPlusBadge: {
    position: 'absolute',
    bottom: -2,
    end: -2,
    width: 21,
    height: 21,
    borderRadius: 10.5,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyPlusText: { fontWeight: '800', fontSize: 13, lineHeight: 15 },
  storyRing: {
    width: 62,
    height: 62,
    borderRadius: 31,
    padding: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyInner: {
    width: '100%',
    height: '100%',
    borderRadius: 29,
    padding: 2,
  },
  storyAvatarImg: { width: '100%', height: '100%', borderRadius: 28 },
  avatarInitial: { fontSize: 22, fontWeight: '800' },
  storyName: { fontSize: 11, marginTop: 5, textAlign: 'center' },
  nearbyCard: {
    margin: 14,
    padding: 16,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  nearbyHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  nearbyTitle: { fontSize: 14, fontWeight: '800' },
  nearbyDesc: { fontSize: 12.5, lineHeight: 19 },
  nearbyCta: { borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  nearbyCtaText: { fontSize: 13.5, fontWeight: '800' },
  channelCard: {
    paddingHorizontal: 15,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  channelHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  channelAvatar: { width: 38, height: 38, borderRadius: 12 },
  channelBody: { fontSize: 14, lineHeight: 20 },
  postCard: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 12,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  authorLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  postAvatar: { width: 36, height: 36, borderRadius: 18 },
  authorNameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  authorName: { fontSize: 13.5, fontWeight: '800' },
  postMeta: { fontSize: 11.5, marginTop: 1 },
  softBadge: { paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 999 },
  softBadgeText: { fontSize: 10.5, fontWeight: '700' },
  promoteChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  promoteChipText: { fontSize: 11.5, fontWeight: '700' },
  mediaScroll: { width: SCREEN_W },
  carouselBadge: {
    position: 'absolute',
    top: 12,
    end: 12,
    backgroundColor: 'rgba(0,0,0,0.62)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  carouselBadgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  pollBox: {
    marginHorizontal: 14,
    marginVertical: 8,
    padding: 13,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  pollQ: { fontSize: 14.5, fontWeight: '700' },
  pollOpt: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  pollFill: { position: 'absolute', top: 0, bottom: 0, start: 0 },
  pollOptText: { fontSize: 13.5, fontWeight: '600', zIndex: 1 },
  pollPct: { fontSize: 12.5, fontWeight: '700', zIndex: 1 },
  actionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6,
  },
  actionsLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actionCount: { fontSize: 12.5, fontWeight: '700' },
  giftPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: 999,
  },
  giftPillText: { fontSize: 11.5, fontWeight: '800' },
  postCaption: {
    paddingHorizontal: 14,
    fontSize: 13.8,
    lineHeight: 20,
  },
  threadCard: {
    flexDirection: 'row',
    gap: 11,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  threadRail: { alignItems: 'center', width: 38 },
  threadLine: { width: 2, flex: 1, minHeight: 22, marginVertical: 5, borderRadius: 1 },
  threadMiniDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  threadMain: { flex: 1, gap: 6 },
  threadHeadRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  threadBody: { fontSize: 14.5, lineHeight: 21.5 },
  threadActions: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 2 },
  threadReplyPreview: { paddingTop: 2 },
  threadReplyText: { fontSize: 12.5, lineHeight: 18 },
  skeletonWrap: { flex: 1, paddingTop: 8, gap: 12 },
  skeletonCard: { padding: 14, gap: 12 },
  skelRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  skelCircle: { width: 40, height: 40, borderRadius: 20 },
  skelLine: { height: 11, borderRadius: 6 },
  skelMedia: { height: 260, borderRadius: 14 },
  emptyBox: { padding: 40, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '800' },
  emptySub: { fontSize: 13.5, textAlign: 'center', lineHeight: 20 },
  emptyBtn: { marginTop: 8, paddingHorizontal: 22, paddingVertical: 11, borderRadius: 999 },
  emptyBtnText: { fontSize: 13.5, fontWeight: '800' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.48)', justifyContent: 'flex-end' },
  centerModalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 24 },
  noteCard: { borderRadius: 20, padding: 18, gap: 12 },
  noteBtn: { flex: 1, borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  commentSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, paddingBottom: 32, gap: 10 },
  commentHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  commentTitle: { fontSize: 16, fontWeight: '800' },
  commentRow: { paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, gap: 3 },
  commentAuthor: { fontSize: 13, fontWeight: '700' },
  commentBody: { fontSize: 14, lineHeight: 19 },
  noComments: { textAlign: 'center', paddingVertical: 28, fontSize: 13.5 },
  commentInputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  commentInput: { flex: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14 },
  commentSendBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  suggestedSection: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  suggestedHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  suggestedTitle: { fontSize: 14, fontWeight: '800' },
  suggestedSeeAll: { fontSize: 12.5, fontWeight: '700' },
  suggestedRow: { paddingHorizontal: 12, gap: 10 },
  suggestedCard: {
    width: 132,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  suggestedAvatar: { width: 54, height: 54, borderRadius: 27 },
  suggestedName: { fontSize: 12.5, fontWeight: '700', maxWidth: 96 },
  suggestedHandle: { fontSize: 11, marginTop: 1, maxWidth: 110 },
  suggestedFollowBtn: {
    marginTop: 9,
    width: '100%',
    paddingVertical: 6.5,
    borderRadius: 999,
    alignItems: 'center',
  },
  suggestedFollowText: { fontSize: 11.5, fontWeight: '700' },
});
