import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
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
import * as WebBrowser from 'expo-web-browser';
import * as Haptics from 'expo-haptics';
import {
  ChevronDownIcon,
  CloseIcon,
  GridIcon,
  LinkChainIcon,
  LockIcon,
  MenuLinesIcon,
  PinIcon,
  PlaySmallIcon,
  PlusSquareIcon,
  ReelsIcon,
  RepostIcon,
  StarIcon,
  VerifiedBadge,
} from '../components/Icons';
import { StoryViewerModal } from '../components/StoryViewerModal';
import { getNativeGiftById } from '../data/gifts';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import {
  fetchHighlightsNative,
  fetchThreads,
  updateFullProfileNative,
  type MobileHighlight,
  type MobileStory,
  type MobileThread,
} from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

const { width: SCREEN_W } = Dimensions.get('window');
const CELL_SIZE = (SCREEN_W - 3) / 3;

interface ProfilePostThumb {
  id: string;
  body: string;
  mediaUrl: string | null;
  likesCount: number;
}

interface ProfileReelThumb {
  id: string;
  title: string;
  posterUrl: string;
  viewsCount: number;
}

/**
 * Egygram Signature Pro Profile (v12):
 * - Crisp Pure Surface Top Bar (100% razor-sharp iOS status bar contrast — zero muddy grey cover)
 * - Direct trigger to Egygram Account Center (Multi-Account Switcher + Pages + Add Another Account)
 * - Balanced Hero Row: Avatar + Floating Note Bubble beside Name/Verified + 3 Tabular Stats (zero dead void)
 * - Optional Editorial Rounded Cover Card (shown only when user uploads a custom cover photo)
 * - Unified Egygram Creator Hub Strip (Pro Dashboard + Stars Wallet) + symmetrical Edit / Share buttons
 */
export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    colors,
    themeMode,
    userId,
    workspace,
    activeIdentity,
    savedAccounts,
    openAccountCenter,
    switchIdentity,
    refreshWorkspace,
    showToast,
  } = useApp();

  const [subTab, setSubTab] = useState<'posts' | 'reels' | 'reposts' | 'gifts'>('posts');
  const [myPosts, setMyPosts] = useState<ProfilePostThumb[]>([]);
  const [myReels, setMyReels] = useState<ProfileReelThumb[]>([]);
  const [myReposts, setMyReposts] = useState<ProfilePostThumb[]>([]);
  const [myChannels, setMyChannels] = useState<MobileThread[]>([]);
  const [highlights, setHighlights] = useState<MobileHighlight[]>([]);
  const [activeHighlightStories, setActiveHighlightStories] = useState<MobileStory[]>([]);
  const [highlightViewerIdx, setHighlightViewerIdx] = useState<number | null>(null);

  const [linksSheetOpen, setLinksSheetOpen] = useState(false);
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadAllProfileData = useCallback(async () => {
    if (!activeIdentity || !userId) return;
    const [{ data: postsData }, { data: reelsData }, { data: repostLinks }, hlList, threads] =
      await Promise.all([
        supabase
          .from('posts')
          .select('id, body, media_urls, likes_count')
          .eq('author_id', activeIdentity.id)
          .order('created_at', { ascending: false })
          .limit(45),
        supabase
          .from('reels')
          .select('id, title, poster_url, views_count')
          .eq('author_id', activeIdentity.id)
          .order('created_at', { ascending: false })
          .limit(36),
        supabase
          .from('post_reposts')
          .select('post_id')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(30),
        fetchHighlightsNative(userId),
        fetchThreads(userId),
      ]);

    const pinned = activeIdentity.pinnedPostIds || [];
    const mappedPosts: ProfilePostThumb[] = (postsData || []).map((p) => ({
      id: p.id,
      body: p.body || '',
      mediaUrl: Array.isArray(p.media_urls) && p.media_urls[0] ? p.media_urls[0] : null,
      likesCount: p.likes_count || 0,
    }));
    mappedPosts.sort((a, b) => {
      const aPin = pinned.includes(a.id) ? 1 : 0;
      const bPin = pinned.includes(b.id) ? 1 : 0;
      return bPin - aPin;
    });
    setMyPosts(mappedPosts);

    setMyReels(
      (reelsData || []).map((r) => ({
        id: r.id,
        title: r.title || '',
        posterUrl: r.poster_url || '',
        viewsCount: r.views_count || 0,
      }))
    );

    const repIds = (repostLinks || []).map((r) => r.post_id);
    if (repIds.length > 0) {
      const { data: repPosts } = await supabase
        .from('posts')
        .select('id, body, media_urls, likes_count')
        .in('id', repIds);
      setMyReposts(
        (repPosts || []).map((p) => ({
          id: p.id,
          body: p.body || '',
          mediaUrl: Array.isArray(p.media_urls) && p.media_urls[0] ? p.media_urls[0] : null,
          likesCount: p.likes_count || 0,
        }))
      );
    } else {
      setMyReposts([]);
    }

    setHighlights(hlList);
    setMyChannels(threads.filter((t) => t.kind === 'channel').slice(0, 3));
  }, [activeIdentity, userId]);

  useEffect(() => {
    void loadAllProfileData();
  }, [loadAllProfileData]);

  useFocusEffect(
    useCallback(() => {
      void loadAllProfileData();
    }, [loadAllProfileData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshWorkspace(), loadAllProfileData()]);
    setRefreshing(false);
  };

  const saveQuickNote = async () => {
    if (!userId || savingNote) return;
    setSavingNote(true);
    try {
      const clean = noteDraft.trim().slice(0, 60);
      await supabase.from('status_notes').delete().eq('user_id', userId);
      if (clean) {
        await supabase.from('status_notes').insert({ user_id: userId, note_text: clean });
      }
      await refreshWorkspace();
      setNoteModalOpen(false);
      showToast(clean ? 'تم تحديث ملاحظتك لمدة 24 ساعة' : 'تمت إزالة الملاحظة');
    } finally {
      setSavingNote(false);
    }
  };

  const togglePin = async (postId: string) => {
    if (!userId || !activeIdentity || activeIdentity.kind !== 'personal') return;
    void Haptics.selectionAsync();
    const current = activeIdentity.pinnedPostIds || [];
    const next = current.includes(postId)
      ? current.filter((id) => id !== postId)
      : [postId, ...current].slice(0, 3);
    const res = await updateFullProfileNative(userId, { pinned_post_ids: next });
    if (!res.error) {
      showToast(current.includes(postId) ? 'تم إلغاء التثبيت' : 'تم تثبيت المنشور في أعلى ملفك');
      await refreshWorkspace();
    }
  };

  const openHighlight = (hl: MobileHighlight) => {
    if (!activeIdentity || hl.items.length === 0) {
      navigation.navigate('CameraStudio', { initialTarget: 'story' });
      return;
    }
    const mapped: MobileStory[] = hl.items.map((it) => ({
      id: it.id,
      authorUserId: activeIdentity.id,
      authorName: activeIdentity.name,
      authorHandle: activeIdentity.handle,
      authorAvatar: activeIdentity.avatarUrl,
      mediaUrl: it.mediaUrl,
      caption: it.caption || hl.title,
      timeAgo: hl.title,
      seen: true,
      likesCount: 0,
      likedByMe: false,
      viewsCount: 0,
      audience: 'everyone',
      filterId: 'normal',
      mediaType: it.mediaType,
    }));
    setActiveHighlightStories(mapped);
    setHighlightViewerIdx(0);
  };

  const onShareProfile = async () => {
    if (!activeIdentity) return;
    await Share.share({
      message: `تابع ${activeIdentity.name} (@${activeIdentity.handle}) على إيجي غرام\nhttps://egygram.com/`,
    });
  };

  if (!activeIdentity || !workspace) return null;

  const pinnedSet = new Set(activeIdentity.pinnedPostIds || []);
  const firstLink = activeIdentity.externalLinks[0];
  const extraLinksCount = Math.max(0, activeIdentity.externalLinks.length - 1);
  const ringColors: [string, string] =
    themeMode === 'dark' ? ['#FFFFFF', '#38BDF8'] : ['#0A0A0A', '#0284C7'];

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: colors.bgSurface }]}>
      {/* 1) Pure Surface Editorial Top Navigation Bar (100% Crisp Status Bar Contrast!) */}
      <View style={[styles.topBar, { backgroundColor: colors.bgSurface }]}>
        <Pressable
          onPress={openAccountCenter}
          style={styles.handleTrigger}
          hitSlop={8}
        >
          <Text style={[styles.handleTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            {activeIdentity.handle}
          </Text>
          <ChevronDownIcon size={16} color={colors.textPrimary} />
          {savedAccounts.length > 1 ? <View style={styles.multiAccountDot} /> : null}
        </Pressable>

        <View style={styles.topIconRow}>
          <Pressable
            onPress={() => navigation.navigate('Vault', { initialTab: 'onlyme' })}
            style={styles.cleanIconBtn}
            hitSlop={8}
            accessibilityLabel="خزنة أنا فقط"
          >
            <LockIcon size={21} color={colors.textPrimary} />
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('CameraStudio', { initialTarget: 'story' })}
            style={styles.cleanIconBtn}
            hitSlop={8}
            accessibilityLabel="إنشاء"
          >
            <PlusSquareIcon size={23} color={colors.textPrimary} />
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('Settings')}
            style={styles.cleanIconBtn}
            hitSlop={8}
            accessibilityLabel="الإعدادات"
          >
            <MenuLinesIcon size={23} color={colors.textPrimary} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={{ backgroundColor: colors.bgSurface }}
        contentContainerStyle={{ paddingBottom: 116 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={colors.textPrimary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Optional Panoramic Cover Card — ONLY shown if user explicitly uploaded a cover */}
        {activeIdentity.coverUrl ? (
          <View style={styles.coverCardWrap}>
            <Image
              source={{ uri: activeIdentity.coverUrl }}
              style={styles.coverCardImg}
              contentFit="cover"
            />
          </View>
        ) : null}

        {/* 2) Perfectly Balanced Pro Identity Header (Zero Awkward Whitespace!) */}
        <View style={styles.headerBody}>
          <View style={styles.heroRow}>
            {/* Avatar Stack + Crisp Floating Note Pill Above */}
            <View style={styles.avatarStack}>
              <Pressable
                onPress={() => {
                  setNoteDraft(activeIdentity.activeNoteText || '');
                  setNoteModalOpen(true);
                }}
                style={[
                  styles.noteBubble,
                  {
                    backgroundColor: colors.bgSurface,
                    borderColor: colors.borderSubtle,
                  },
                ]}
              >
                <Text style={[styles.noteBubbleText, { color: colors.textSecondary }]} numberOfLines={2}>
                  {activeIdentity.activeNoteText || 'أضف ملاحظة...'}
                </Text>
              </Pressable>

              <View style={styles.avatarFrameWrap}>
                <Pressable onPress={() => navigation.navigate('EditProfile')}>
                  <LinearGradient
                    colors={ringColors}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.avatarRing}
                  >
                    <View style={[styles.avatarInner, { backgroundColor: colors.bgSurface }]}>
                      {activeIdentity.avatarUrl ? (
                        <Image
                          source={{ uri: activeIdentity.avatarUrl }}
                          style={styles.avatarImg}
                          contentFit="cover"
                        />
                      ) : (
                        <View
                          style={[
                            styles.avatarImg,
                            {
                              backgroundColor: colors.bgElevated,
                              alignItems: 'center',
                              justifyContent: 'center',
                            },
                          ]}
                        >
                          <Text style={{ color: colors.textPrimary, fontWeight: '800', fontSize: 30 }}>
                            {activeIdentity.name.slice(0, 1).toUpperCase()}
                          </Text>
                        </View>
                      )}
                    </View>
                  </LinearGradient>
                </Pressable>

                <Pressable
                  onPress={() => navigation.navigate('CameraStudio', { initialTarget: 'story' })}
                  style={[
                    styles.avatarPlus,
                    { backgroundColor: colors.textPrimary, borderColor: colors.bgSurface },
                  ]}
                  hitSlop={6}
                >
                  <Text style={{ color: colors.bgSurface, fontWeight: '800', fontSize: 14, lineHeight: 16 }}>
                    +
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Name + Verified + 3 Tabular Stats Stack Beside Avatar */}
            <View style={styles.identityRightCol}>
              <View style={styles.nameRow}>
                <Text style={[styles.fullNameText, { color: colors.textPrimary }]} numberOfLines={1}>
                  {activeIdentity.name}
                </Text>
                {activeIdentity.verified ? <VerifiedBadge size={16} /> : null}
              </View>

              <View style={styles.statsNums}>
                <View style={styles.statCol}>
                  <Text style={[styles.statNum, { color: colors.textPrimary }]}>
                    {myPosts.length || activeIdentity.postsCount}
                  </Text>
                  <Text style={[styles.statLabel, { color: colors.textSecondary }]}>منشور</Text>
                </View>
                <View style={styles.statCol}>
                  <Text style={[styles.statNum, { color: colors.textPrimary }]}>
                    {activeIdentity.followersCount}
                  </Text>
                  <Text style={[styles.statLabel, { color: colors.textSecondary }]}>متابع</Text>
                </View>
                <View style={styles.statCol}>
                  <Text style={[styles.statNum, { color: colors.textPrimary }]}>
                    {activeIdentity.followingCount}
                  </Text>
                  <Text style={[styles.statLabel, { color: colors.textSecondary }]}>يتابع</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Category, Bio & Multi-Links */}
          <View style={styles.bioBlock}>
            {activeIdentity.category || activeIdentity.location ? (
              <Text style={[styles.categoryText, { color: colors.textMuted }]}>
                {[activeIdentity.category, activeIdentity.location].filter(Boolean).join(' · ')}
              </Text>
            ) : null}

            {activeIdentity.bio ? (
              <Text style={[styles.bioText, { color: colors.textPrimary }]}>{activeIdentity.bio}</Text>
            ) : null}

            {firstLink ? (
              <Pressable
                onPress={() =>
                  extraLinksCount > 0
                    ? setLinksSheetOpen(true)
                    : void WebBrowser.openBrowserAsync(firstLink.url)
                }
                style={styles.linkRow}
              >
                <LinkChainIcon size={15} color={colors.textPrimary} />
                <Text style={[styles.linkText, { color: colors.textPrimary }]} numberOfLines={1}>
                  {firstLink.url.replace(/^https?:\/\//i, '')}
                  {extraLinksCount > 0 ? `  و ${extraLinksCount} روابط أخرى` : ''}
                </Text>
              </Pressable>
            ) : null}
          </View>

          {/* Connected Channels & Pages Pills */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.linkedPillsRow}>
            {myChannels.map((ch) => (
              <Pressable
                key={ch.id}
                onPress={() => navigation.navigate('ChatRoom', { threadId: ch.id, title: ch.title })}
                style={[styles.linkedPill, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}
              >
                <Text style={[styles.linkedPillText, { color: colors.textPrimary }]}>{ch.title}</Text>
              </Pressable>
            ))}
            {workspace.identities
              .filter((idObj) => idObj.kind === 'page')
              .map((pg) => (
                <Pressable
                  key={pg.id}
                  onPress={() => switchIdentity(pg.id)}
                  style={[styles.linkedPill, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}
                >
                  <Text style={[styles.linkedPillText, { color: colors.textPrimary }]}>صفحة {pg.name}</Text>
                </Pressable>
              ))}
            <Pressable
              onPress={openAccountCenter}
              style={[styles.linkedPill, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}
            >
              <Text style={[styles.linkedPillText, { color: colors.textSecondary }]}>+ إضافة حساب / صفحة</Text>
            </Pressable>
          </ScrollView>

          {/* 3) Egygram Signature Unified Creator Hub (Pro Dashboard + Stars Wallet) */}
          <View style={[styles.creatorHubCard, { backgroundColor: colors.bgElevated }]}>
            <Pressable
              onPress={() => navigation.navigate('ProDashboard')}
              style={styles.hubPrimaryZone}
            >
              <View style={{ flex: 1 }}>
                <Text style={[styles.dashTitle, { color: colors.textPrimary }]}>لوحة المحترفين</Text>
                <Text style={[styles.dashSub, { color: colors.textSecondary }]} numberOfLines={1}>
                  الأدوات والإحصائيات والترويج متاحة الآن
                </Text>
              </View>
              <View style={styles.dashDot} />
            </Pressable>

            <View style={[styles.hubDivider, { backgroundColor: colors.borderHairline }]} />

            <Pressable
              onPress={() => navigation.navigate('Wallet')}
              style={styles.hubStarsZone}
            >
              <View style={styles.hubStarsRow}>
                <StarIcon size={14} color={colors.accentGold} />
                <Text style={[styles.hubStarsNum, { color: colors.textPrimary }]}>
                  {workspace.starsBalance.toLocaleString('en-US')}
                </Text>
              </View>
              <Text style={[styles.hubStarsLabel, { color: colors.textMuted }]}>محفظة النجوم</Text>
            </Pressable>
          </View>

          {/* 4) Clean Symmetrical Action Row */}
          <View style={styles.ctaRow}>
            <Pressable
              onPress={() => navigation.navigate('EditProfile')}
              style={[styles.ctaBtn, { backgroundColor: colors.bgElevated }]}
            >
              <Text style={[styles.ctaBtnText, { color: colors.textPrimary }]}>تعديل الملف الشخصي</Text>
            </Pressable>
            <Pressable
              onPress={() => void onShareProfile()}
              style={[styles.ctaBtn, { backgroundColor: colors.bgElevated }]}
            >
              <Text style={[styles.ctaBtnText, { color: colors.textPrimary }]}>مشاركة الملف</Text>
            </Pressable>
          </View>

          {/* 5) Story Highlights Circles */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hlTray}>
            <Pressable
              onPress={() => navigation.navigate('CameraStudio', { initialTarget: 'story' })}
              style={styles.hlItem}
            >
              <View style={[styles.hlCircle, { borderColor: colors.borderHairline }]}>
                <Text style={{ fontSize: 26, color: colors.textPrimary, fontWeight: '300' }}>+</Text>
              </View>
              <Text style={[styles.hlLabel, { color: colors.textPrimary }]}>جديد</Text>
            </Pressable>

            {highlights.map((hl) => (
              <Pressable key={hl.id} onPress={() => openHighlight(hl)} style={styles.hlItem}>
                <View style={[styles.hlCircle, { borderColor: colors.borderHairline }]}>
                  {hl.coverUrl ? (
                    <Image source={{ uri: hl.coverUrl }} style={styles.hlImg} contentFit="cover" />
                  ) : null}
                </View>
                <Text style={[styles.hlLabel, { color: colors.textPrimary }]} numberOfLines={1}>
                  {hl.title}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* 6) 4 Crisp Hairline Profile Tabs */}
        <View style={[styles.tabBar, { borderTopColor: colors.borderSubtle, borderBottomColor: colors.borderSubtle }]}>
          {(
            [
              { id: 'posts', icon: <GridIcon size={21} color={subTab === 'posts' ? colors.textPrimary : colors.textMuted} /> },
              { id: 'reels', icon: <ReelsIcon size={21} color={subTab === 'reels' ? colors.textPrimary : colors.textMuted} active={subTab === 'reels'} /> },
              { id: 'reposts', icon: <RepostIcon size={21} color={subTab === 'reposts' ? colors.textPrimary : colors.textMuted} /> },
              { id: 'gifts', icon: <StarIcon size={20} color={subTab === 'gifts' ? colors.textPrimary : colors.textMuted} /> },
            ] as const
          ).map((t) => (
            <Pressable
              key={t.id}
              onPress={() => {
                void Haptics.selectionAsync();
                setSubTab(t.id);
              }}
              style={[
                styles.profileTab,
                subTab === t.id && { borderBottomColor: colors.textPrimary, borderBottomWidth: 2 },
              ]}
            >
              {t.icon}
            </Pressable>
          ))}
        </View>

        {/* 7) Edge-to-Edge 4:5 Portrait Grid / Reels / Threads / 3D Gifts */}
        {subTab === 'posts' ? (
          myPosts.length > 0 ? (
            <View style={styles.grid}>
              {myPosts.map((p) => {
                const isPinned = pinnedSet.has(p.id);
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => navigation.navigate('PostDetail', { postId: p.id })}
                    onLongPress={() => void togglePin(p.id)}
                    style={[
                      styles.gridCell,
                      { width: CELL_SIZE, height: Math.round(CELL_SIZE * 1.25), backgroundColor: colors.bgElevated },
                    ]}
                  >
                    {p.mediaUrl ? (
                      <Image source={{ uri: p.mediaUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
                    ) : (
                      <View style={[styles.editorialTextCell, { backgroundColor: themeMode === 'dark' ? '#18181B' : '#111827' }]}>
                        <Text style={styles.editorialText} numberOfLines={5}>
                          {p.body}
                        </Text>
                      </View>
                    )}
                    <LinearGradient
                      colors={['rgba(0,0,0,0.18)', 'transparent', 'rgba(0,0,0,0.6)']}
                      locations={[0, 0.45, 1]}
                      pointerEvents="none"
                      style={StyleSheet.absoluteFill}
                    />
                    {isPinned ? (
                      <View style={styles.pinBadge}>
                        <PinIcon size={12} color="#FFFFFF" />
                      </View>
                    ) : null}
                    <View style={styles.viewsOverlay}>
                      <PlaySmallIcon size={10} color="#FFFFFF" />
                      <Text style={styles.viewsOverlayText}>{p.likesCount}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <View style={styles.emptyWrap}>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                شارك أول لحظة في بروفايلك
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                افتح كاميرا إيجي غرام بـ 112 فلتر مجاني أو ارفع صورة من معرضك الآن.
              </Text>
              <Pressable
                onPress={() => navigation.navigate('CameraStudio', { initialTarget: 'post' })}
                style={[styles.emptyBtn, { backgroundColor: colors.textPrimary }]}
              >
                <Text style={{ color: colors.bgSurface, fontWeight: '700' }}>فتح الكاميرا والفلاتر</Text>
              </Pressable>
            </View>
          )
        ) : subTab === 'reels' ? (
          myReels.length > 0 ? (
            <View style={styles.grid}>
              {myReels.map((r) => (
                <View
                  key={r.id}
                  style={[
                    styles.gridCell,
                    { width: CELL_SIZE, height: Math.round(CELL_SIZE * 1.5), backgroundColor: '#000' },
                  ]}
                >
                  <Image source={{ uri: r.posterUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
                  <LinearGradient
                    colors={['transparent', 'rgba(0,0,0,0.65)']}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={styles.viewsOverlay}>
                    <PlaySmallIcon size={10} color="#FFFFFF" />
                    <Text style={styles.viewsOverlayText}>{r.viewsCount}</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.emptySubCenter, { color: colors.textSecondary }]}>
              لا توجد مقاطع كليبس منشورة بعد
            </Text>
          )
        ) : subTab === 'reposts' ? (
          myReposts.length > 0 ? (
            <View style={styles.threadsList}>
              {myReposts.map((p) => (
                <View
                  key={p.id}
                  style={[styles.threadRowItem, { borderBottomColor: colors.borderSubtle }]}
                >
                  <Text style={[styles.threadRowHandle, { color: colors.textPrimary }]}>
                    @{activeIdentity.handle}
                  </Text>
                  <Text style={[styles.threadRowBody, { color: colors.textPrimary }]}>{p.body}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.emptySubCenter, { color: colors.textSecondary }]}>
              النقاشات والمنشورات التي تعيد نشرها ستظهر هنا
            </Text>
          )
        ) : workspace.ownedGifts.length > 0 ? (
          <View style={styles.giftsGrid}>
            {workspace.ownedGifts.map((g) => {
              const catalogItem = getNativeGiftById(g.giftId || g.giftName);
              return (
                <View
                  key={g.id}
                  style={[
                    styles.ownedGiftCard,
                    { backgroundColor: colors.bgPage, borderColor: colors.borderSubtle },
                  ]}
                >
                  <View
                    style={{
                      width: 76,
                      height: 76,
                      backgroundColor: 'transparent',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Image
                      source={catalogItem.source}
                      style={{ width: 76, height: 76 }}
                      contentFit="contain"
                      autoplay
                    />
                  </View>
                  <Text style={[styles.giftCardName, { color: colors.textPrimary }]} numberOfLines={1}>
                    {g.giftName}
                  </Text>
                  <Text style={[styles.giftCardEdition, { color: colors.textMuted }]}>
                    {g.editionLabel}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : (
          <Text style={[styles.emptySubCenter, { color: colors.textSecondary }]}>
            ستظهر الهدايا ثلاثية الأبعاد التي تتلقاها هنا كتحف مرقّمة
          </Text>
        )}
      </ScrollView>

      {/* Quick 24h Note Modal */}
      <Modal
        visible={noteModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setNoteModalOpen(false)}
      >
        <View style={styles.centerModalBackdrop}>
          <View style={[styles.noteCard, { backgroundColor: colors.bgSurface }]}>
            <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>ملاحظة البروفايل (24 ساعة)</Text>
            <TextInput
              value={noteDraft}
              onChangeText={setNoteDraft}
              maxLength={60}
              placeholder="شارك فكرة قصيرة تظهر فوق صورتك..."
              placeholderTextColor={colors.textMuted}
              style={[styles.noteInput, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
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

      {/* Multi-Links Modal */}
      <Modal
        visible={linksSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setLinksSheetOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={{ flex: 1 }} onPress={() => setLinksSheetOpen(false)} />
          <View style={[styles.linksSheet, { backgroundColor: colors.bgSurface }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>روابط {activeIdentity.name}</Text>
              <Pressable onPress={() => setLinksSheetOpen(false)}>
                <CloseIcon size={20} color={colors.textPrimary} />
              </Pressable>
            </View>
            {activeIdentity.externalLinks.map((lnk, idx) => (
              <Pressable
                key={`${lnk.url}-${idx}`}
                onPress={() => void WebBrowser.openBrowserAsync(lnk.url)}
                style={[styles.linkModalRow, { borderBottomColor: colors.borderSubtle }]}
              >
                <LinkChainIcon size={18} color="#0284C7" />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 14.5 }}>
                    {lnk.title}
                  </Text>
                  <Text style={{ color: colors.textSecondary, fontSize: 12 }} numberOfLines={1}>
                    {lnk.url}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      <StoryViewerModal
        stories={activeHighlightStories}
        initialIndex={highlightViewerIdx}
        onClose={() => setHighlightViewerIdx(null)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    height: 48,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  handleTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: '62%',
  },
  handleTitle: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  multiAccountDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#EF4444',
  },
  topIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 17,
  },
  cleanIconBtn: {
    padding: 2,
  },
  coverCardWrap: {
    marginHorizontal: 16,
    marginTop: 6,
    marginBottom: 4,
    height: 116,
    borderRadius: 18,
    overflow: 'hidden',
  },
  coverCardImg: { width: '100%', height: '100%' },
  headerBody: {
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 10,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  avatarStack: {
    alignItems: 'center',
  },
  noteBubble: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    maxWidth: 104,
    marginBottom: -10,
    zIndex: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  noteBubbleText: {
    fontSize: 10.5,
    fontWeight: '600',
    textAlign: 'center',
  },
  avatarFrameWrap: {
    position: 'relative',
  },
  avatarRing: {
    width: 84,
    height: 84,
    borderRadius: 42,
    padding: 2.2,
  },
  avatarInner: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
    padding: 2,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: 38,
  },
  avatarPlus: {
    position: 'absolute',
    bottom: -1,
    end: -1,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityRightCol: {
    flex: 1,
    gap: 10,
    paddingTop: 12,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  fullNameText: {
    fontSize: 16.5,
    fontWeight: '800',
  },
  statsNums: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingEnd: 8,
  },
  statCol: {
    alignItems: 'flex-start',
  },
  statNum: {
    fontSize: 16.5,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 12.5,
    marginTop: 1,
  },
  bioBlock: {
    gap: 3,
  },
  categoryText: {
    fontSize: 13,
    fontWeight: '600',
  },
  bioText: {
    fontSize: 14,
    lineHeight: 20,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  linkText: {
    fontSize: 13.5,
    fontWeight: '700',
    flex: 1,
  },
  linkedPillsRow: {
    gap: 8,
    paddingVertical: 1,
  },
  linkedPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  linkedPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  creatorHubCard: {
    borderRadius: 15,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  hubPrimaryZone: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dashTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  dashSub: {
    fontSize: 12,
    marginTop: 2,
  },
  dashDot: {
    width: 7.5,
    height: 7.5,
    borderRadius: 4,
    backgroundColor: '#0EA5E9',
  },
  hubDivider: {
    width: StyleSheet.hairlineWidth,
    height: 30,
  },
  hubStarsZone: {
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  hubStarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  hubStarsNum: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  hubStarsLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 1,
  },
  ctaRow: {
    flexDirection: 'row',
    gap: 8,
  },
  ctaBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 9.5,
    alignItems: 'center',
  },
  ctaBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  hlTray: {
    gap: 14,
    paddingVertical: 6,
  },
  hlItem: {
    width: 64,
    alignItems: 'center',
    gap: 5,
  },
  hlCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 1.4,
    padding: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  hlImg: { width: '100%', height: '100%', borderRadius: 29 },
  hlLabel: { fontSize: 11.5, fontWeight: '600' },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginTop: 4,
  },
  profileTab: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 1.5 },
  gridCell: { position: 'relative', overflow: 'hidden' },
  editorialTextCell: { flex: 1, padding: 10, justifyContent: 'center' },
  editorialText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '600', lineHeight: 16 },
  pinBadge: { position: 'absolute', top: 6, end: 6, zIndex: 3 },
  viewsOverlay: {
    position: 'absolute',
    bottom: 6,
    start: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    zIndex: 3,
  },
  viewsOverlayText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  threadsList: { paddingHorizontal: 16 },
  threadRowItem: { paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, gap: 4 },
  threadRowHandle: { fontSize: 13, fontWeight: '800' },
  threadRowBody: { fontSize: 14, lineHeight: 20 },
  giftsGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 14, gap: 10 },
  ownedGiftCard: {
    width: (SCREEN_W - 48) / 3,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 10,
    alignItems: 'center',
    gap: 4,
  },
  giftCardName: { fontSize: 11.5, fontWeight: '700' },
  giftCardEdition: { fontSize: 10.5 },
  emptyWrap: { padding: 36, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '800' },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  emptySubCenter: { textAlign: 'center', padding: 40, fontSize: 13.5 },
  emptyBtn: { marginTop: 8, paddingHorizontal: 22, paddingVertical: 11, borderRadius: 999 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.48)', justifyContent: 'flex-end' },
  centerModalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 24 },
  noteCard: { borderRadius: 20, padding: 18, gap: 12 },
  noteInput: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14.5 },
  noteBtn: { flex: 1, borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  linksSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, paddingBottom: 34, gap: 6 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sheetTitle: { fontSize: 16, fontWeight: '800' },
  linkModalRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
});
