import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import * as Haptics from 'expo-haptics';
import {
  GridIcon,
  LinkChainIcon,
  MoreDotsIcon,
  PlaySmallIcon,
  ReelsIcon,
  StarIcon,
  VerifiedBadge,
} from '../components/Icons';
import { getNativeGiftById } from '../data/gifts';
import { useApp } from '../context/AppContext';
import {
  blockUserNative,
  fetchPublicProfileNative,
  startOrOpenDirectChatNative,
  submitContentReportNative,
  toggleFollowProfileNative,
  type MobilePublicProfile,
} from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

const { width: SCREEN_W } = Dimensions.get('window');
const CELL_W = Math.floor((SCREEN_W - 4) / 3);
const CELL_H = Math.round(CELL_W * 1.25);

export const PublicProfileScreen: React.FC<{
  route: { params: { userId: string } };
}> = ({ route }) => {
  const targetUserId = route.params.userId;
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors, userId, openGiftModal, showToast } = useApp();

  const [profile, setProfile] = useState<MobilePublicProfile | null>(null);
  const [tab, setTab] = useState<'posts' | 'reels' | 'gifts'>('posts');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [messaging, setMessaging] = useState(false);

  const isMe = targetUserId === userId;

  const load = useCallback(
    async (isRefresh = false) => {
      if (!userId) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const data = await fetchPublicProfileNative(targetUserId, userId);
        setProfile(data);
        if (data) {
          navigation.setOptions({ title: `@${data.handle}` });
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [navigation, targetUserId, userId]
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  const handleToggleFollow = async () => {
    if (!userId || !profile || isMe) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next = !profile.isFollowing;
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            isFollowing: next,
            followersCount: Math.max(0, prev.followersCount + (next ? 1 : -1)),
          }
        : null
    );
    await toggleFollowProfileNative(userId, profile.id, next);
  };

  const handleOpenChat = async () => {
    if (!userId || !profile || messaging) return;
    setMessaging(true);
    try {
      const res = await startOrOpenDirectChatNative(
        userId,
        profile.id,
        profile.fullName,
        profile.avatarUrl
      );
      if (res.threadId) {
        navigation.navigate('ChatRoom', { threadId: res.threadId, title: profile.fullName });
      } else {
        showToast(res.error || 'تعذر فتح المحادثة.');
      }
    } finally {
      setMessaging(false);
    }
  };

  const openSafetyMenu = () => {
    if (!userId || !profile || isMe) return;
    Alert.alert(`خيارات @${profile.handle}`, 'أمان المجتمع والخصوصية', [
      {
        text: 'إبلاغ عن هذا الحساب',
        onPress: async () => {
          const res = await submitContentReportNative({
            reporterId: userId,
            targetType: 'profile',
            targetId: profile.id,
            targetLabel: `@${profile.handle}`,
            reason: 'harassment',
            details: 'بلاغ مباشر من الملف الشخصي العام',
          });
          showToast(res.error || 'تم استلام البلاغ وسيُراجع من فريق الأمان.');
        },
      },
      {
        text: 'حظر المستخدم',
        style: 'destructive',
        onPress: () => {
          Alert.alert(
            `حظر ${profile.fullName}؟`,
            'لن يظهر لك محتوى هذا المستخدم بعد الآن ويمكنك إلغاء الحظر من مركز الخصوصية.',
            [
              { text: 'إلغاء', style: 'cancel' },
              {
                text: 'تأكيد الحظر',
                style: 'destructive',
                onPress: async () => {
                  const res = await blockUserNative(userId, profile.id);
                  if (res.error) {
                    showToast(res.error);
                  } else {
                    showToast(`تم حظر @${profile.handle}`);
                    navigation.goBack();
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

  if (loading) {
    return (
      <View style={[styles.centerBox, { backgroundColor: colors.bgPage }]}>
        <ActivityIndicator size="large" color={colors.textPrimary} />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={[styles.centerBox, { backgroundColor: colors.bgPage }]}>
        <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
          تعذر العثور على هذا الملف الشخصي
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.bgPage }]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void load(true)}
          tintColor={colors.textPrimary}
        />
      }
    >
      <View style={[styles.headerCard, { backgroundColor: colors.bgSurface, borderBottomColor: colors.borderSubtle }]}>
        <View style={styles.heroRow}>
          {profile.avatarUrl ? (
            <Image source={{ uri: profile.avatarUrl }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={[styles.avatar, { backgroundColor: colors.bgElevated, alignItems: 'center', justifyContent: 'center' }]}>
              <Text style={{ color: colors.textPrimary, fontSize: 28, fontWeight: '800' }}>
                {profile.fullName.slice(0, 1).toUpperCase()}
              </Text>
            </View>
          )}

          <View style={styles.statsCol}>
            <View style={styles.nameRow}>
              <Text style={[styles.fullName, { color: colors.textPrimary }]} numberOfLines={1}>
                {profile.fullName}
              </Text>
              {profile.verified ? <VerifiedBadge size={16} /> : null}
              {!isMe ? (
                <Pressable onPress={openSafetyMenu} hitSlop={10} style={{ marginStart: 'auto' }}>
                  <MoreDotsIcon size={20} color={colors.textSecondary} />
                </Pressable>
              ) : null}
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={[styles.statNum, { color: colors.textPrimary }]}>{profile.postsCount}</Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>منشور</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statNum, { color: colors.textPrimary }]}>{profile.followersCount}</Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>متابع</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statNum, { color: colors.textPrimary }]}>{profile.followingCount}</Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>يتابع</Text>
              </View>
            </View>
          </View>
        </View>

        {profile.category || profile.location ? (
          <Text style={[styles.metaLine, { color: colors.textMuted }]}>
            {[profile.category, profile.location].filter(Boolean).join(' · ')}
          </Text>
        ) : null}

        {profile.bio ? (
          <Text style={[styles.bio, { color: colors.textPrimary }]}>{profile.bio}</Text>
        ) : null}

        {profile.externalLinks[0] ? (
          <Pressable
            onPress={() => void WebBrowser.openBrowserAsync(profile.externalLinks[0].url)}
            style={styles.linkRow}
          >
            <LinkChainIcon size={14} color={colors.accentBlue} />
            <Text style={[styles.linkText, { color: colors.accentBlue }]} numberOfLines={1}>
              {profile.externalLinks[0].url.replace(/^https?:\/\//i, '')}
            </Text>
          </Pressable>
        ) : null}

        {!isMe ? (
          <View style={styles.ctaRow}>
            <Pressable
              onPress={() => void handleToggleFollow()}
              style={[
                styles.primaryCta,
                {
                  backgroundColor: profile.isFollowing ? colors.bgElevated : colors.textPrimary,
                },
              ]}
            >
              <Text
                style={[
                  styles.ctaText,
                  { color: profile.isFollowing ? colors.textPrimary : colors.bgSurface },
                ]}
              >
                {profile.isFollowing ? 'متابَع ✓' : 'متابعة'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => void handleOpenChat()}
              disabled={messaging}
              style={[styles.secondaryCta, { backgroundColor: colors.bgElevated }]}
            >
              <Text style={[styles.ctaText, { color: colors.textPrimary }]}>
                {messaging ? '...' : 'رسالة'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                openGiftModal({
                  targetName: profile.fullName,
                  recipientUserId: profile.id,
                })
              }
              style={[styles.giftCta, { backgroundColor: colors.accentGoldSoft }]}
            >
              <StarIcon size={15} color={colors.accentGold} />
              <Text style={[styles.ctaText, { color: colors.textPrimary }]}>هدية 3D</Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {/* Tabs */}
      <View style={[styles.tabBar, { backgroundColor: colors.bgSurface, borderBottomColor: colors.borderSubtle }]}>
        {(
          [
            { id: 'posts', label: 'المنشورات', icon: <GridIcon size={17} color={tab === 'posts' ? colors.textPrimary : colors.textMuted} /> },
            { id: 'reels', label: 'كليبس', icon: <ReelsIcon size={17} color={tab === 'reels' ? colors.textPrimary : colors.textMuted} active={tab === 'reels'} /> },
            { id: 'gifts', label: `الهدايا (${profile.gifts.length})`, icon: <StarIcon size={15} color={tab === 'gifts' ? colors.accentGold : colors.textMuted} /> },
          ] as const
        ).map((t) => (
          <Pressable
            key={t.id}
            onPress={() => setTab(t.id)}
            style={[
              styles.tabItem,
              tab === t.id && { borderBottomWidth: 2, borderBottomColor: colors.textPrimary },
            ]}
          >
            {t.icon}
            <Text style={[styles.tabLabel, { color: tab === t.id ? colors.textPrimary : colors.textMuted }]}>
              {t.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Grid Content */}
      {tab === 'posts' ? (
        profile.posts.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>لا توجد منشورات بعد</Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {profile.posts.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => navigation.navigate('PostDetail', { postId: p.id })}
                style={[styles.tile, { backgroundColor: colors.bgElevated }]}
              >
                {p.mediaUrls[0] ? (
                  <Image source={{ uri: p.mediaUrls[0] }} style={StyleSheet.absoluteFill} contentFit="cover" />
                ) : (
                  <View style={styles.textTile}>
                    <Text style={[styles.textTileBody, { color: colors.textPrimary }]} numberOfLines={4}>
                      {p.body}
                    </Text>
                  </View>
                )}
              </Pressable>
            ))}
          </View>
        )
      ) : tab === 'reels' ? (
        profile.reels.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>لا توجد مقاطع كليبس بعد</Text>
          </View>
        ) : (
          <View style={styles.grid}>
            {profile.reels.map((r) => (
              <Pressable
                key={r.id}
                onPress={() => navigation.navigate('MainTabs')}
                style={[styles.tile, { backgroundColor: '#000' }]}
              >
                {r.posterUrl ? (
                  <Image source={{ uri: r.posterUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
                ) : null}
                <View style={styles.reelPlayBadge}>
                  <PlaySmallIcon size={10} color="#FFFFFF" />
                  <Text style={styles.reelViewsText}>{r.viewsCount}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        )
      ) : profile.gifts.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>
            لم يستلم هدايا 3D بعد — كن أول من يهديه تحفة فاخرة!
          </Text>
        </View>
      ) : (
        <View style={styles.giftsGrid}>
          {profile.gifts.map((g) => {
            const meta = getNativeGiftById(g.giftId || g.giftName);
            return (
              <View
                key={g.id}
                style={[
                  styles.giftShowcaseCard,
                  { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
                ]}
              >
                <View style={styles.giftImgBox}>
                  <Image source={meta.source} style={StyleSheet.absoluteFill} contentFit="contain" autoplay />
                </View>
                <Text style={[styles.giftName, { color: colors.textPrimary }]} numberOfLines={1}>
                  {g.giftName}
                </Text>
                <Text style={[styles.giftEdition, { color: colors.textMuted }]} numberOfLines={1}>
                  {g.editionLabel}
                </Text>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  headerCard: {
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 82, height: 82, borderRadius: 41 },
  statsCol: { flex: 1, gap: 10 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fullName: { fontSize: 17, fontWeight: '800', flexShrink: 1 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', paddingEnd: 8 },
  statItem: { alignItems: 'center' },
  statNum: { fontSize: 16, fontWeight: '800' },
  statLabel: { fontSize: 11.5, marginTop: 1 },
  metaLine: { fontSize: 12, marginTop: 10 },
  bio: { fontSize: 13.5, lineHeight: 20, marginTop: 6 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  linkText: { fontSize: 12.5, fontWeight: '600' },
  ctaRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  primaryCta: { flex: 1.2, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  secondaryCta: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  giftCta: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  ctaText: { fontSize: 13, fontWeight: '700' },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
  },
  tabLabel: { fontSize: 12.5, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, paddingTop: 2, paddingBottom: 32 },
  tile: { width: CELL_W, height: CELL_H, overflow: 'hidden' },
  textTile: { flex: 1, padding: 10, justifyContent: 'center' },
  textTileBody: { fontSize: 11.5, lineHeight: 16 },
  reelPlayBadge: {
    position: 'absolute',
    bottom: 6,
    start: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  reelViewsText: { color: '#FFFFFF', fontSize: 10.5, fontWeight: '700' },
  giftsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 12,
    gap: 10,
  },
  giftShowcaseCard: {
    width: Math.floor((SCREEN_W - 44) / 3),
    borderRadius: 16,
    borderWidth: 1,
    padding: 8,
    alignItems: 'center',
  },
  giftImgBox: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  giftName: { fontSize: 11.5, fontWeight: '700', marginTop: 6 },
  giftEdition: { fontSize: 10, marginTop: 2 },
  emptyBox: { paddingVertical: 48, paddingHorizontal: 24, alignItems: 'center' },
  emptyTitle: { fontSize: 14, textAlign: 'center', fontWeight: '600' },
});
