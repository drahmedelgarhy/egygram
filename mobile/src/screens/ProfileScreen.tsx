import React, { useCallback, useEffect, useState } from 'react';
import {
  Dimensions,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import {
  PlusSquareIcon,
  SettingsIcon,
  StarIcon,
  VerifiedBadge,
} from '../components/Icons';
import { getNativeGiftById } from '../data/gifts';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import type { RootStackParamList } from '../navigation/types';

const { width: SCREEN_W } = Dimensions.get('window');
const CELL_SIZE = Math.floor((SCREEN_W - 4) / 3);

interface UserPostThumb {
  id: string;
  body: string;
  mediaUrl: string | null;
}

export const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors, workspace, activeIdentity, switchIdentity, refreshWorkspace } = useApp();
  const [subTab, setSubTab] = useState<'posts' | 'gifts'>('posts');
  const [myPosts, setMyPosts] = useState<UserPostThumb[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadMyPosts = useCallback(async () => {
    if (!activeIdentity) return;
    const { data } = await supabase
      .from('posts')
      .select('id, body, media_urls')
      .eq('author_id', activeIdentity.id)
      .order('created_at', { ascending: false })
      .limit(36);
    setMyPosts(
      (data || []).map((p) => ({
        id: p.id,
        body: p.body || '',
        mediaUrl: Array.isArray(p.media_urls) && p.media_urls[0] ? p.media_urls[0] : null,
      }))
    );
  }, [activeIdentity]);

  useEffect(() => {
    void loadMyPosts();
  }, [loadMyPosts]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refreshWorkspace(), loadMyPosts()]);
    setRefreshing(false);
  };

  if (!activeIdentity || !workspace) return null;

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.bgSurface }]}>
      {/* Top Bar */}
      <View style={[styles.topBar, { borderBottomColor: colors.borderSubtle }]}>
        <Text style={[styles.handleHeader, { color: colors.textPrimary }]}>
          @{activeIdentity.handle}
        </Text>
        <View style={styles.topBtns}>
          <Pressable
            onPress={() => navigation.navigate('Wallet')}
            style={[styles.walletPill, { backgroundColor: colors.bgElevated }]}
          >
            <StarIcon size={14} color={colors.accentGold} />
            <Text style={[styles.walletPillText, { color: colors.textPrimary }]}>
              {workspace.starsBalance.toLocaleString('en-US')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('Create', { initialMode: 'page' })}
            hitSlop={8}
          >
            <PlusSquareIcon size={23} color={colors.textPrimary} />
          </Pressable>
          <Pressable onPress={() => navigation.navigate('Settings')} hitSlop={8}>
            <SettingsIcon size={22} color={colors.textPrimary} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={{ backgroundColor: colors.bgPage }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={colors.textPrimary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Facebook-style Cover + Overlapping Avatar */}
        <View style={[styles.coverBox, { backgroundColor: colors.bgElevated }]}>
          {activeIdentity.coverUrl ? (
            <Image source={{ uri: activeIdentity.coverUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : null}
        </View>

        <View style={[styles.profileCard, { backgroundColor: colors.bgSurface }]}>
          <View style={styles.avatarRow}>
            <View style={[styles.avatarRing, { backgroundColor: colors.bgSurface }]}>
              {activeIdentity.avatarUrl ? (
                <Image source={{ uri: activeIdentity.avatarUrl }} style={styles.avatar} contentFit="cover" />
              ) : (
                <View style={[styles.avatar, { backgroundColor: colors.bgElevated, alignItems: 'center', justifyContent: 'center' }]}>
                  <Text style={{ color: colors.textPrimary, fontWeight: '800', fontSize: 28 }}>
                    {activeIdentity.name.slice(0, 1)}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statCol}>
                <Text style={[styles.statNum, { color: colors.textPrimary }]}>
                  {activeIdentity.postsCount}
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

          <View style={styles.nameRow}>
            <Text style={[styles.name, { color: colors.textPrimary }]}>{activeIdentity.name}</Text>
            {activeIdentity.verified ? <VerifiedBadge size={16} /> : null}
            {activeIdentity.streakDays > 0 ? (
              <View style={[styles.streakBadge, { backgroundColor: colors.accentGoldSoft }]}>
                <Text style={[styles.streakText, { color: colors.accentGold }]}>
                  سلسلة {activeIdentity.streakDays} يوم
                </Text>
              </View>
            ) : null}
          </View>

          {activeIdentity.bio ? (
            <Text style={[styles.bio, { color: colors.textSecondary }]}>{activeIdentity.bio}</Text>
          ) : null}

          {/* Personal <-> Page Identity Switcher */}
          {workspace.identities.length > 1 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.switcherRow}
            >
              {workspace.identities.map((idObj) => {
                const active = idObj.id === activeIdentity.id;
                return (
                  <Pressable
                    key={idObj.id}
                    onPress={() => switchIdentity(idObj.id)}
                    style={[
                      styles.switchPill,
                      {
                        backgroundColor: active ? colors.textPrimary : colors.bgElevated,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.switchText,
                        { color: active ? colors.bgSurface : colors.textPrimary },
                      ]}
                    >
                      {idObj.name} ({idObj.kind === 'page' ? 'صفحة' : 'شخصي'})
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}

          <View style={styles.profileBtns}>
            <Pressable
              onPress={() => navigation.navigate('Wallet')}
              style={[styles.actionBtn, { backgroundColor: colors.textPrimary }]}
            >
              <Text style={[styles.actionBtnText, { color: colors.bgSurface }]}>
                محفظة النجوم والهدايا
              </Text>
            </Pressable>
            <Pressable
              onPress={() => navigation.navigate('Settings')}
              style={[styles.actionBtn, { backgroundColor: colors.bgElevated }]}
            >
              <Text style={[styles.actionBtnText, { color: colors.textPrimary }]}>
                الإعدادات والمظهر
              </Text>
            </Pressable>
          </View>

          <View style={[styles.subTabs, { borderTopColor: colors.borderSubtle }]}>
            <Pressable
              onPress={() => setSubTab('posts')}
              style={[
                styles.subTabBtn,
                subTab === 'posts' && { borderBottomColor: colors.textPrimary, borderBottomWidth: 2 },
              ]}
            >
              <Text
                style={[
                  styles.subTabText,
                  { color: subTab === 'posts' ? colors.textPrimary : colors.textMuted },
                ]}
              >
                المنشورات ({myPosts.length})
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setSubTab('gifts')}
              style={[
                styles.subTabBtn,
                subTab === 'gifts' && { borderBottomColor: colors.textPrimary, borderBottomWidth: 2 },
              ]}
            >
              <Text
                style={[
                  styles.subTabText,
                  { color: subTab === 'gifts' ? colors.textPrimary : colors.textMuted },
                ]}
              >
                التحف والهدايا ({workspace.ownedGifts.length})
              </Text>
            </Pressable>
          </View>
        </View>

        {subTab === 'posts' ? (
          myPosts.length > 0 ? (
            <View style={styles.grid}>
              {myPosts.map((p) => (
                <View
                  key={p.id}
                  style={[
                    styles.gridCell,
                    { width: CELL_SIZE, height: CELL_SIZE, backgroundColor: colors.bgSurface },
                  ]}
                >
                  {p.mediaUrl ? (
                    <Image source={{ uri: p.mediaUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
                  ) : (
                    <View style={styles.textCell}>
                      <Text style={[styles.textCellBody, { color: colors.textPrimary }]} numberOfLines={4}>
                        {p.body}
                      </Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          ) : (
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              لم تنشر أي محتوى بعد — اضغط (+) لبدء أول منشور.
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
                    { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
                  ]}
                >
                  <Image
                    source={catalogItem.source}
                    style={{ width: 64, height: 64 }}
                    contentFit="contain"
                    autoplay
                  />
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
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            ستظهر الهدايا ثلاثية الأبعاد التي تتلقاها هنا كتحف مرقّمة.
          </Text>
        )}
      </ScrollView>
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
  handleHeader: {
    fontSize: 16,
    fontWeight: '800',
  },
  topBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  walletPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  walletPillText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  coverBox: {
    height: 112,
    width: '100%',
  },
  profileCard: {
    paddingHorizontal: 16,
    paddingBottom: 2,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: -36,
    marginBottom: 10,
  },
  avatarRing: {
    width: 84,
    height: 84,
    borderRadius: 42,
    padding: 3,
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 22,
    paddingBottom: 8,
  },
  statCol: {
    alignItems: 'center',
  },
  statNum: {
    fontSize: 16,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 12,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  name: {
    fontSize: 18,
    fontWeight: '800',
  },
  streakBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  streakText: {
    fontSize: 11,
    fontWeight: '700',
  },
  bio: {
    fontSize: 13.5,
    lineHeight: 20,
    marginTop: 6,
  },
  switcherRow: {
    gap: 8,
    paddingTop: 12,
  },
  switchPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  switchText: {
    fontSize: 12,
    fontWeight: '700',
  },
  profileBtns: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  actionBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  subTabs: {
    flexDirection: 'row',
    marginTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  subTabBtn: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  subTabText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
    paddingTop: 2,
  },
  gridCell: {
    overflow: 'hidden',
  },
  textCell: {
    flex: 1,
    padding: 8,
    justifyContent: 'center',
  },
  textCellBody: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  giftsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 12,
    gap: 10,
  },
  ownedGiftCard: {
    width: '31%',
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 10,
    alignItems: 'center',
  },
  giftCardName: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 6,
  },
  giftCardEdition: {
    fontSize: 10.5,
    marginTop: 2,
  },
  emptyText: {
    textAlign: 'center',
    paddingVertical: 44,
    paddingHorizontal: 24,
    fontSize: 13.5,
  },
});
