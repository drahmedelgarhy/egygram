import React, { useCallback, useEffect, useState } from 'react';
import {
  Dimensions,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import * as Haptics from 'expo-haptics';
import {
  ChartIcon,
  CloseIcon,
  GiftIcon,
  GridIcon,
  LinkChainIcon,
  MenuLinesIcon,
  PinIcon,
  PlusSquareIcon,
  ReelsIcon,
  RepostIcon,
  StarIcon,
  VaultIcon,
  VerifiedBadge,
} from '../components/Icons';
import { StoryViewerModal } from '../components/StoryViewerModal';
import { getNativeGiftById } from '../data/gifts';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import {
  fetchHighlightsNative,
  updateFullProfileNative,
  type MobileHighlight,
  type MobileStory,
} from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

const { width: SCREEN_W } = Dimensions.get('window');
const CELL_SIZE = Math.floor((SCREEN_W - 4) / 3);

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

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors, userId, workspace, activeIdentity, switchIdentity, refreshWorkspace, showToast } =
    useApp();

  const [subTab, setSubTab] = useState<'posts' | 'reels' | 'reposts' | 'gifts'>('posts');
  const [myPosts, setMyPosts] = useState<ProfilePostThumb[]>([]);
  const [myReels, setMyReels] = useState<ProfileReelThumb[]>([]);
  const [myReposts, setMyReposts] = useState<ProfilePostThumb[]>([]);
  const [highlights, setHighlights] = useState<MobileHighlight[]>([]);
  const [activeHighlightStories, setActiveHighlightStories] = useState<MobileStory[]>([]);
  const [highlightViewerIdx, setHighlightViewerIdx] = useState<number | null>(null);
  const [linksSheetOpen, setLinksSheetOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadAllProfileData = useCallback(async () => {
    if (!activeIdentity || !userId) return;
    const [{ data: postsData }, { data: reelsData }, { data: repostLinks }, hlList] =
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

  const togglePin = async (postId: string) => {
    if (!userId || !activeIdentity || activeIdentity.kind !== 'personal') return;
    void Haptics.selectionAsync();
    const current = activeIdentity.pinnedPostIds || [];
    const next = current.includes(postId)
      ? current.filter((id) => id !== postId)
      : [postId, ...current].slice(0, 3);
    const res = await updateFullProfileNative(userId, { pinned_post_ids: next });
    if (!res.error) {
      showToast(current.includes(postId) ? 'تم إلغاء تثبيت المنشور' : 'تم تثبيت المنشور في أعلى ملفك');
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

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.bgSurface }]}>
      {/* Instagram Pro Top Bar */}
      <View style={[styles.topBar, { borderBottomColor: colors.borderSubtle }]}>
        <Pressable onPress={() => navigation.navigate('EditProfile')} style={styles.handleTitleBtn}>
          <Text style={[styles.handleHeader, { color: colors.textPrimary }]}>
            {activeIdentity.handle}
          </Text>
          {activeIdentity.verified ? <VerifiedBadge size={16} /> : null}
        </Pressable>

        <View style={styles.topBtns}>
          <Pressable
            onPress={() => navigation.navigate('Vault')}
            style={[styles.iconPill, { backgroundColor: colors.bgElevated }]}
            hitSlop={6}
          >
            <VaultIcon size={17} color={colors.textPrimary} />
            <Text style={[styles.iconPillText, { color: colors.textPrimary }]}>الخزنة</Text>
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('Wallet')}
            style={[styles.iconPill, { backgroundColor: colors.accentGoldSoft }]}
            hitSlop={6}
          >
            <StarIcon size={14} color={colors.accentGold} />
            <Text style={[styles.iconPillText, { color: colors.textPrimary }]}>
              {workspace.starsBalance.toLocaleString('en-US')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('Create', { initialMode: 'post' })}
            hitSlop={8}
          >
            <PlusSquareIcon size={23} color={colors.textPrimary} />
          </Pressable>
          <Pressable onPress={() => navigation.navigate('Settings')} hitSlop={8}>
            <MenuLinesIcon size={23} color={colors.textPrimary} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={{ backgroundColor: colors.bgSurface }}
        contentContainerStyle={{ paddingBottom: 110 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={colors.textPrimary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Optional Cover Banner (only shown if user set a cover image!) */}
        {activeIdentity.coverUrl ? (
          <Image source={{ uri: activeIdentity.coverUrl }} style={styles.coverBanner} contentFit="cover" />
        ) : null}

        <View style={styles.headerBody}>
          {/* Avatar + Floating Note Bubble + Instagram Stats Row */}
          <View style={styles.heroRow}>
            <View style={styles.avatarStack}>
              {activeIdentity.activeNoteText ? (
                <View
                  style={[
                    styles.noteBubble,
                    { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
                  ]}
                >
                  <Text style={[styles.noteBubbleText, { color: colors.textPrimary }]} numberOfLines={2}>
                    {activeIdentity.activeNoteText}
                  </Text>
                </View>
              ) : null}
              <Pressable
                onPress={() => navigation.navigate('EditProfile')}
                style={[styles.avatarCircle, { borderColor: colors.borderSubtle }]}
              >
                {activeIdentity.avatarUrl ? (
                  <Image source={{ uri: activeIdentity.avatarUrl }} style={styles.avatarImg} contentFit="cover" />
                ) : (
                  <View style={[styles.avatarImg, { backgroundColor: colors.bgElevated, alignItems: 'center', justifyContent: 'center' }]}>
                    <Text style={{ color: colors.textPrimary, fontWeight: '800', fontSize: 30 }}>
                      {activeIdentity.name.slice(0, 1)}
                    </Text>
                  </View>
                )}
                <Pressable
                  onPress={() => navigation.navigate('CameraStudio', { initialTarget: 'story' })}
                  style={[styles.avatarPlus, { backgroundColor: colors.textPrimary, borderColor: colors.bgSurface }]}
                >
                  <Text style={{ color: colors.bgSurface, fontWeight: '800', fontSize: 15, lineHeight: 17 }}>
                    +
                  </Text>
                </Pressable>
              </Pressable>
            </View>

            <View style={styles.statsBlock}>
              <Text style={[styles.fullNameText, { color: colors.textPrimary }]} numberOfLines={1}>
                {activeIdentity.name}
              </Text>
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

          {/* Sleep Mode / Streak Pill */}
          <View style={styles.badgesRow}>
            {activeIdentity.sleepModeEnabled ? (
              <View style={[styles.statusPill, { backgroundColor: colors.bgElevated }]}>
                <Text style={[styles.statusPillText, { color: colors.textSecondary }]}>
                  في وضع السكون
                </Text>
              </View>
            ) : null}
            {activeIdentity.streakDays > 0 ? (
              <View style={[styles.statusPill, { backgroundColor: colors.accentGoldSoft }]}>
                <Text style={[styles.statusPillText, { color: colors.accentGold }]}>
                  سلسلة {activeIdentity.streakDays} يوم
                </Text>
              </View>
            ) : null}
          </View>

          {/* Category + Bio */}
          {activeIdentity.category ? (
            <Text style={[styles.categoryText, { color: colors.textMuted }]}>
              {activeIdentity.category}
            </Text>
          ) : null}
          {activeIdentity.bio ? (
            <Text style={[styles.bioText, { color: colors.textPrimary }]}>{activeIdentity.bio}</Text>
          ) : null}

          {/* Multi-Links Line (Instagram style) */}
          {firstLink ? (
            <Pressable
              onPress={() =>
                extraLinksCount > 0
                  ? setLinksSheetOpen(true)
                  : void WebBrowser.openBrowserAsync(firstLink.url)
              }
              style={styles.linkRow}
            >
              <LinkChainIcon size={15} color={colors.accentBlue} />
              <Text style={[styles.linkText, { color: colors.accentBlue }]} numberOfLines={1}>
                {firstLink.url.replace(/^https?:\/\//i, '')}
                {extraLinksCount > 0 ? `  و ${extraLinksCount} روابط أخرى` : ''}
              </Text>
            </Pressable>
          ) : null}

          {/* Identity / Pages Pills */}
          {workspace.identities.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pagesRow}>
              {workspace.identities.map((idObj) => {
                const active = idObj.id === activeIdentity.id;
                return (
                  <Pressable
                    key={idObj.id}
                    onPress={() => switchIdentity(idObj.id)}
                    style={[
                      styles.pageChip,
                      {
                        backgroundColor: active ? colors.textPrimary : colors.bgElevated,
                        borderColor: colors.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12.5,
                        fontWeight: '700',
                        color: active ? colors.bgSurface : colors.textPrimary,
                      }}
                    >
                      {idObj.name} · {idObj.kind === 'page' ? 'صفحة' : 'شخصي'}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}

          {/* Instagram Professional Dashboard Card */}
          <Pressable
            onPress={() => navigation.navigate('ProDashboard')}
            style={[styles.dashboardCard, { backgroundColor: colors.bgElevated }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.dashTitle, { color: colors.textPrimary }]}>
                لوحة التحكم الاحترافية
              </Text>
              <Text style={[styles.dashSub, { color: colors.textSecondary }]}>
                الإحصائيات، أدوات المبدع، النجوم والأرباح، والترويج
              </Text>
            </View>
            <ChartIcon size={20} color={colors.accentBlue} />
          </Pressable>

          {/* Edit Profile & Share Profile Row */}
          <View style={styles.ctaRow}>
            <Pressable
              onPress={() => navigation.navigate('EditProfile')}
              style={[styles.ctaBtn, { backgroundColor: colors.bgElevated }]}
            >
              <Text style={[styles.ctaBtnText, { color: colors.textPrimary }]}>
                تعديل الملف الشخصي
              </Text>
            </Pressable>
            <Pressable
              onPress={() => void onShareProfile()}
              style={[styles.ctaBtn, { backgroundColor: colors.bgElevated }]}
            >
              <Text style={[styles.ctaBtnText, { color: colors.textPrimary }]}>
                مشاركة الملف
              </Text>
            </Pressable>
          </View>

          {/* Story Highlights Tray (Instagram circles) */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.hlTray}
          >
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

        {/* 4 Profile Tabs (Instagram Grid / Reels / Reposts / 3D Gifts) */}
        <View style={[styles.tabBar, { borderTopColor: colors.borderSubtle, borderBottomColor: colors.borderSubtle }]}>
          {(
            [
              { id: 'posts', icon: <GridIcon size={21} color={subTab === 'posts' ? colors.textPrimary : colors.textMuted} /> },
              { id: 'reels', icon: <ReelsIcon size={21} color={subTab === 'reels' ? colors.textPrimary : colors.textMuted} active={subTab === 'reels'} /> },
              { id: 'reposts', icon: <RepostIcon size={21} color={subTab === 'reposts' ? colors.textPrimary : colors.textMuted} /> },
              { id: 'gifts', icon: <GiftIcon size={21} color={subTab === 'gifts' ? colors.textPrimary : colors.textMuted} /> },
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

        {/* Tab Contents */}
        {subTab === 'posts' ? (
          myPosts.length > 0 ? (
            <View style={styles.grid}>
              {myPosts.map((p) => {
                const isPinned = pinnedSet.has(p.id);
                return (
                  <Pressable
                    key={p.id}
                    onLongPress={() => void togglePin(p.id)}
                    style={[
                      styles.gridCell,
                      { width: CELL_SIZE, height: Math.round(CELL_SIZE * 1.2), backgroundColor: colors.bgElevated },
                    ]}
                  >
                    {p.mediaUrl ? (
                      <Image source={{ uri: p.mediaUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
                    ) : (
                      <View style={[styles.editorialTextCell, { backgroundColor: colors.mode === 'dark' ? '#18181B' : '#111827' }]}>
                        <Text style={styles.editorialText} numberOfLines={5}>
                          {p.body}
                        </Text>
                      </View>
                    )}
                    {isPinned ? (
                      <View style={styles.pinBadge}>
                        <PinIcon size={12} color="#FFFFFF" />
                      </View>
                    ) : null}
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
                    { width: CELL_SIZE, height: Math.round(CELL_SIZE * 1.55), backgroundColor: '#000' },
                  ]}
                >
                  <Image source={{ uri: r.posterUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
                  <View style={styles.viewsOverlay}>
                    <Text style={styles.viewsOverlayText}>▶ {r.viewsCount}</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.emptySubCenter, { color: colors.textSecondary }]}>
              لا توجد مقاطع ريلز منشورة بعد
            </Text>
          )
        ) : subTab === 'reposts' ? (
          myReposts.length > 0 ? (
            <View style={styles.grid}>
              {myReposts.map((p) => (
                <View
                  key={p.id}
                  style={[
                    styles.gridCell,
                    { width: CELL_SIZE, height: Math.round(CELL_SIZE * 1.2), backgroundColor: colors.bgElevated },
                  ]}
                >
                  {p.mediaUrl ? (
                    <Image source={{ uri: p.mediaUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
                  ) : (
                    <View style={[styles.editorialTextCell, { backgroundColor: '#1F2937' }]}>
                      <Text style={styles.editorialText} numberOfLines={5}>
                        {p.body}
                      </Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.emptySubCenter, { color: colors.textSecondary }]}>
              المنشورات التي تعيد نشرها ستظهر هنا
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
                    { backgroundColor: colors.bgElevated, borderColor: colors.borderSubtle },
                  ]}
                >
                  <Image source={catalogItem.source} style={{ width: 64, height: 64 }} contentFit="contain" autoplay />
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
                <LinkChainIcon size={18} color={colors.accentBlue} />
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
  safe: { flex: 1 },
  topBar: {
    height: 52,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  handleTitleBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  handleHeader: { fontSize: 18, fontWeight: '800', letterSpacing: -0.2 },
  topBtns: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  iconPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  iconPillText: { fontSize: 12, fontWeight: '700' },
  coverBanner: { height: 110, width: '100%' },
  headerBody: { paddingHorizontal: 16, paddingTop: 14, gap: 8 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  avatarStack: { alignItems: 'center', position: 'relative' },
  noteBubble: {
    position: 'absolute',
    top: -22,
    zIndex: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    maxWidth: 108,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  noteBubbleText: { fontSize: 10.5, fontWeight: '600', textAlign: 'center' },
  avatarCircle: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 1.5,
    position: 'relative',
  },
  avatarImg: { width: '100%', height: '100%', borderRadius: 42 },
  avatarPlus: {
    position: 'absolute',
    bottom: -2,
    end: -2,
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsBlock: { flex: 1, gap: 8 },
  fullNameText: { fontSize: 15.5, fontWeight: '800' },
  statsNums: { flexDirection: 'row', justifyContent: 'space-between', paddingEnd: 10 },
  statCol: { alignItems: 'flex-start' },
  statNum: { fontSize: 16.5, fontWeight: '800' },
  statLabel: { fontSize: 12.5 },
  badgesRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 2 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  statusPillText: { fontSize: 11.5, fontWeight: '700' },
  categoryText: { fontSize: 13, fontWeight: '600' },
  bioText: { fontSize: 14, lineHeight: 20 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  linkText: { fontSize: 13.5, fontWeight: '700', flex: 1 },
  pagesRow: { gap: 8, paddingVertical: 4 },
  pageChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  dashboardCard: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  dashTitle: { fontSize: 14, fontWeight: '800' },
  dashSub: { fontSize: 12, marginTop: 2 },
  ctaRow: { flexDirection: 'row', gap: 8, marginTop: 2 },
  ctaBtn: { flex: 1, borderRadius: 11, paddingVertical: 9.5, alignItems: 'center' },
  ctaBtnText: { fontSize: 13.5, fontWeight: '700' },
  hlTray: { gap: 14, paddingVertical: 10 },
  hlItem: { width: 68, alignItems: 'center', gap: 5 },
  hlCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1.5,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  hlImg: { width: '100%', height: '100%', borderRadius: 30 },
  hlLabel: { fontSize: 11.5, fontWeight: '600' },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  profileTab: { flex: 1, paddingVertical: 12, alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, paddingTop: 2 },
  gridCell: { overflow: 'hidden', position: 'relative' },
  editorialTextCell: { flex: 1, padding: 10, justifyContent: 'center', alignItems: 'center' },
  editorialText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', textAlign: 'center', lineHeight: 17 },
  pinBadge: {
    position: 'absolute',
    top: 6,
    end: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewsOverlay: {
    position: 'absolute',
    bottom: 6,
    start: 6,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  viewsOverlayText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  giftsGrid: { flexDirection: 'row', flexWrap: 'wrap', padding: 12, gap: 10 },
  ownedGiftCard: {
    width: '31%',
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 10,
    alignItems: 'center',
  },
  giftCardName: { fontSize: 11.5, fontWeight: '700', marginTop: 6 },
  giftCardEdition: { fontSize: 10.5, marginTop: 2 },
  emptyWrap: { paddingVertical: 44, paddingHorizontal: 28, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '800' },
  emptySub: { fontSize: 13.5, textAlign: 'center', lineHeight: 20 },
  emptyBtn: { marginTop: 8, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 999 },
  emptySubCenter: { textAlign: 'center', paddingVertical: 44, fontSize: 13.5 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  linksSheet: { borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, paddingBottom: 32 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sheetTitle: { fontSize: 16.5, fontWeight: '800' },
  linkModalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
