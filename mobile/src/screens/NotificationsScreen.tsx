import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import {
  BellIcon,
  CommentIcon,
  HeartIcon,
  RepostIcon,
  StarIcon,
  UserIcon,
  VerifiedBadge,
} from '../components/Icons';
import { useApp } from '../context/AppContext';
import {
  fetchNotificationsNative,
  markAllNotificationsReadNative,
  markNotificationReadNative,
  toggleFollowProfileNative,
  type MobileNotificationItem,
} from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

export const NotificationsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors, userId, showToast } = useApp();

  const [items, setItems] = useState<MobileNotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (isRefresh = false) => {
      if (!userId) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const list = await fetchNotificationsNative(userId);
        setItems(list);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [userId]
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      void load(false);
    }, [load])
  );

  const unreadCount = useMemo(() => items.filter((n) => !n.isRead).length, [items]);

  const sections = useMemo(() => {
    const now = Date.now();
    const today: MobileNotificationItem[] = [];
    const thisWeek: MobileNotificationItem[] = [];
    const earlier: MobileNotificationItem[] = [];

    for (const item of items) {
      const ageHrs = (now - new Date(item.createdAtIso).getTime()) / 3_600_000;
      if (ageHrs <= 24) today.push(item);
      else if (ageHrs <= 24 * 7) thisWeek.push(item);
      else earlier.push(item);
    }

    const res: { title: string; data: MobileNotificationItem[] }[] = [];
    if (today.length > 0) res.push({ title: 'اليوم', data: today });
    if (thisWeek.length > 0) res.push({ title: 'هذا الأسبوع', data: thisWeek });
    if (earlier.length > 0) res.push({ title: 'سابقاً', data: earlier });
    return res;
  }, [items]);

  const handleMarkAllRead = async () => {
    if (!userId || unreadCount === 0) return;
    void Haptics.selectionAsync();
    setItems((prev) => prev.map((i) => ({ ...i, isRead: true })));
    await markAllNotificationsReadNative(userId);
    showToast('تم تحديد جميع الإشعارات كمقروءة');
  };

  const handleFollowBack = async (item: MobileNotificationItem) => {
    if (!userId || !item.actorId) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next = !item.followingActor;
    setItems((prev) =>
      prev.map((n) => (n.actorId === item.actorId ? { ...n, followingActor: next } : n))
    );
    await toggleFollowProfileNative(userId, item.actorId, next);
    showToast(next ? `تمت متابعة ${item.actorName}` : `تم إلغاء متابعة ${item.actorName}`);
  };

  const handleOpen = (item: MobileNotificationItem) => {
    void Haptics.selectionAsync();
    if (!item.isRead) {
      setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
      void markNotificationReadNative(item.id);
    }
    if (item.entityType === 'post' && item.entityId) {
      navigation.navigate('PostDetail', { postId: item.entityId });
      return;
    }
    if (item.kind === 'gift') {
      navigation.navigate('Wallet');
      return;
    }
    if (item.actorId) {
      navigation.navigate('PublicProfile', { userId: item.actorId });
    }
  };

  const renderBadgeIcon = (kind: MobileNotificationItem['kind']) => {
    if (kind === 'gift') return <StarIcon size={13} color="#F5B82E" />;
    if (kind === 'like_post' || kind === 'like_reel' || kind === 'like_story') {
      return <HeartIcon size={13} color="#ED4956" active />;
    }
    if (kind === 'comment_post' || kind === 'comment_reel') {
      return <CommentIcon size={13} color="#0095F6" />;
    }
    if (kind === 'repost_post') {
      return <RepostIcon size={13} color="#16A34A" active />;
    }
    return <UserIcon size={13} color="#0A0A0A" active />;
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bgPage }]}>
      {unreadCount > 0 ? (
        <View
          style={[
            styles.unreadBar,
            { backgroundColor: colors.bgSurface, borderBottomColor: colors.borderSubtle },
          ]}
        >
          <Text style={[styles.unreadLabel, { color: colors.textSecondary }]}>
            لديك {unreadCount} إشعار غير مقروء
          </Text>
          <Pressable onPress={() => void handleMarkAllRead()}>
            <Text style={[styles.markAllText, { color: colors.accentBlue }]}>
              تحديد الكل كمقروء
            </Text>
          </Pressable>
        </View>
      ) : null}

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={colors.textPrimary} />
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void load(true)}
              tintColor={colors.textPrimary}
            />
          }
          renderSectionHeader={({ section }) => (
            <View style={[styles.sectionHead, { backgroundColor: colors.bgPage }]}>
              <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                {section.title}
              </Text>
            </View>
          )}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => handleOpen(item)}
              style={[
                styles.row,
                {
                  backgroundColor: item.isRead ? colors.bgSurface : colors.accentBlueSoft,
                  borderBottomColor: colors.borderSubtle,
                },
              ]}
            >
              <Pressable
                onPress={() => {
                  if (item.actorId) navigation.navigate('PublicProfile', { userId: item.actorId });
                }}
                style={styles.avatarWrap}
              >
                {item.actorAvatar ? (
                  <Image source={{ uri: item.actorAvatar }} style={styles.avatar} contentFit="cover" />
                ) : (
                  <View style={[styles.avatar, { backgroundColor: colors.bgElevated, alignItems: 'center', justifyContent: 'center' }]}>
                    <Text style={{ color: colors.textPrimary, fontWeight: '800', fontSize: 16 }}>
                      {item.actorName.slice(0, 1)}
                    </Text>
                  </View>
                )}
                <View style={[styles.kindDot, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
                  {renderBadgeIcon(item.kind)}
                </View>
              </Pressable>

              <View style={styles.bodyCol}>
                <View style={styles.titleRow}>
                  <Text style={[styles.rowTitle, { color: colors.textPrimary }]} numberOfLines={2}>
                    {item.title}
                  </Text>
                  {item.actorVerified ? <VerifiedBadge size={13} /> : null}
                </View>
                {item.body ? (
                  <Text style={[styles.rowBody, { color: colors.textSecondary }]} numberOfLines={2}>
                    {item.body}
                  </Text>
                ) : null}
                <Text style={[styles.rowTime, { color: colors.textMuted }]}>{item.timeAgo}</Text>
              </View>

              {item.kind === 'follow' && item.actorId ? (
                <Pressable
                  onPress={() => void handleFollowBack(item)}
                  style={[
                    styles.followBackBtn,
                    {
                      backgroundColor: item.followingActor ? colors.bgElevated : colors.textPrimary,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.followBackText,
                      { color: item.followingActor ? colors.textPrimary : colors.bgSurface },
                    ]}
                  >
                    {item.followingActor ? 'متابَع ✓' : 'رد المتابعة'}
                  </Text>
                </Pressable>
              ) : null}
            </Pressable>
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <View style={[styles.emptyIcon, { backgroundColor: colors.bgElevated }]}>
                <BellIcon size={28} color={colors.textSecondary} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                لا توجد إشعارات جديدة بعد
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                ستظهر هنا فوراً كل الإعجابات والتعليقات والمتابعات وهدايا 3D الفاخرة من متابعيك.
              </Text>
            </View>
          }
          contentContainerStyle={{ paddingBottom: 32 }}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  unreadBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  unreadLabel: { fontSize: 12.5, fontWeight: '600' },
  markAllText: { fontSize: 12.5, fontWeight: '700' },
  sectionHead: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 },
  sectionTitle: { fontSize: 12.5, fontWeight: '700' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 11,
  },
  avatarWrap: { position: 'relative' },
  avatar: { width: 46, height: 46, borderRadius: 23 },
  kindDot: {
    position: 'absolute',
    bottom: -2,
    end: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyCol: { flex: 1, gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rowTitle: { fontSize: 13.5, fontWeight: '700', flexShrink: 1 },
  rowBody: { fontSize: 12.5, lineHeight: 18 },
  rowTime: { fontSize: 11, marginTop: 2 },
  followBackBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  followBackText: { fontSize: 12, fontWeight: '700' },
  emptyBox: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingTop: 72,
    gap: 10,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 17, fontWeight: '800', textAlign: 'center' },
  emptySub: { fontSize: 13.5, lineHeight: 20, textAlign: 'center' },
});
