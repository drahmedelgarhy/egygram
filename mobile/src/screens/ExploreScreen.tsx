import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import {
  LocationPinIcon,
  MessagesIcon,
  SearchIcon,
  ShieldIcon,
  VerifiedBadge,
} from '../components/Icons';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import {
  fetchDiscoverPeople,
  type MobileDiscoverPerson,
  type MobileNearbyPerson,
} from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

type TabMode = 'discover' | 'nearby';
type RadiusMeters = 100 | 500 | 1000;

function formatDistanceBucket(m: number): string {
  if (m <= 100) return 'أقل من 100 م';
  if (m <= 250) return '~250 م';
  if (m <= 500) return '~500 م';
  return '~1 كم';
}

export const ExploreScreen: React.FC<{
  route?: { params?: { initialTab?: 'people' | 'nearby' | 'hashtags' } };
}> = ({ route }) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors, userId, showToast } = useApp();

  const [tab, setTab] = useState<TabMode>(
    route?.params?.initialTab === 'nearby' ? 'nearby' : 'discover'
  );
  const [query, setQuery] = useState('');
  const [people, setPeople] = useState<MobileDiscoverPerson[]>([]);
  const [loading, setLoading] = useState(true);

  // Privacy-First People Nearby state
  const [discoverable, setDiscoverable] = useState(false);
  const [radiusM, setRadiusM] = useState<RadiusMeters>(500);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyPeople, setNearbyPeople] = useState<MobileNearbyPerson[]>([]);

  const loadPeople = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const list = await fetchDiscoverPeople(userId);
      setPeople(list);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadPeople();
  }, [loadPeople]);

  const filteredPeople = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return people;
    return people.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.handle.toLowerCase().includes(q) ||
        p.bio.toLowerCase().includes(q)
    );
  }, [people, query]);

  const toggleFollow = async (person: MobileDiscoverPerson) => {
    if (!userId) return;
    void Haptics.selectionAsync();
    const next = !person.following;
    setPeople((prev) =>
      prev.map((p) =>
        p.id === person.id
          ? { ...p, following: next, followersCount: Math.max(0, p.followersCount + (next ? 1 : -1)) }
          : p
      )
    );
    if (next) {
      await supabase.from('follows').insert({
        follower_id: userId,
        target_type: 'profile',
        target_id: person.id,
      });
    } else {
      await supabase
        .from('follows')
        .delete()
        .eq('follower_id', userId)
        .eq('target_type', 'profile')
        .eq('target_id', person.id);
    }
  };

  const openDirectChat = async (handle: string, name: string) => {
    const { data, error } = await supabase.rpc('start_direct_thread', {
      p_target_handle: handle,
    });
    if (error || !data) {
      showToast('تعذر فتح المحادثة المباشرة حالياً.');
      return;
    }
    navigation.navigate('ChatRoom', { threadId: String(data), title: name });
  };

  const toggleNearbyRadar = async (nextActive: boolean, nextRadius: RadiusMeters = radiusM) => {
    setNearbyLoading(true);
    try {
      if (!nextActive) {
        await supabase.rpc('update_my_nearby_presence', {
          p_discoverable: false,
          p_radius_m: nextRadius,
          p_visibility: 'everyone',
          p_lat: null,
          p_lng: null,
          p_area_label: 'مخفي',
          p_duration_hours: 0,
        });
        setDiscoverable(false);
        setNearbyPeople([]);
        showToast('تم إخفاء ظهورك من رادار القريبين فوراً.');
        return;
      }

      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        showToast('يلزم منح إذن الموقع التقريبي لتفعيل رادار القريبين.');
        return;
      }

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = pos.coords;

      await supabase.rpc('update_my_nearby_presence', {
        p_discoverable: true,
        p_radius_m: nextRadius,
        p_visibility: 'everyone',
        p_lat: latitude,
        p_lng: longitude,
        p_area_label: 'بالقرب منك',
        p_duration_hours: 1,
      });

      const { data } = await supabase.rpc('find_nearby_people', {
        p_radius_m: nextRadius,
        p_viewer_lat: latitude,
        p_viewer_lng: longitude,
      });

      const mapped: MobileNearbyPerson[] = Array.isArray(data)
        ? data.map(
            (row: {
              user_id: string;
              full_name: string;
              handle: string;
              avatar_url: string | null;
              verified: boolean;
              bio: string;
              area_label: string;
              distance_bucket_m: number;
              last_active_label: string;
            }) => ({
              id: row.user_id,
              name: row.full_name,
              handle: row.handle,
              avatarUrl: row.avatar_url,
              verified: Boolean(row.verified),
              bio: row.bio || 'عضو قريب على إيجي غرام',
              areaLabel: row.area_label || 'بالقرب منك',
              distanceBucketM: row.distance_bucket_m || 500,
              lastActiveLabel: row.last_active_label || 'نشط الآن',
            })
          )
        : [];

      setDiscoverable(true);
      setNearbyPeople(mapped);
    } finally {
      setNearbyLoading(false);
    }
  };

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: colors.bgSurface }]}>
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>استكشاف وقريبون</Text>
        <View style={[styles.tabs, { backgroundColor: colors.bgElevated }]}>
          <Pressable
            onPress={() => setTab('discover')}
            style={[styles.tabBtn, tab === 'discover' && { backgroundColor: colors.bgSurface }]}
          >
            <Text
              style={[
                styles.tabText,
                { color: tab === 'discover' ? colors.textPrimary : colors.textSecondary },
              ]}
            >
              بحث وحسابات
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab('nearby')}
            style={[styles.tabBtn, tab === 'nearby' && { backgroundColor: colors.bgSurface }]}
          >
            <Text
              style={[
                styles.tabText,
                { color: tab === 'nearby' ? colors.textPrimary : colors.textSecondary },
              ]}
            >
              رادار القريبين
            </Text>
          </Pressable>
        </View>
      </View>

      {tab === 'discover' ? (
        <View style={[styles.body, { backgroundColor: colors.bgPage }]}>
          <View
            style={[
              styles.searchWrap,
              { backgroundColor: colors.bgElevated, borderColor: colors.borderSubtle },
            ]}
          >
            <SearchIcon size={18} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="ابحث بالاسم أو @username..."
              placeholderTextColor={colors.textMuted}
              style={[styles.searchInput, { color: colors.textPrimary }]}
            />
          </View>

          {loading ? (
            <ActivityIndicator style={{ marginTop: 32 }} color={colors.textPrimary} />
          ) : (
            <FlatList
              data={filteredPeople}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listPad}
              renderItem={({ item }) => (
                <View
                  style={[
                    styles.personCard,
                    { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
                  ]}
                >
                  <Pressable
                    onPress={() => navigation.navigate('PublicProfile', { userId: item.id })}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}
                  >
                    {item.avatarUrl ? (
                      <Image source={{ uri: item.avatarUrl }} style={styles.avatar} contentFit="cover" />
                    ) : (
                      <View style={[styles.avatar, { backgroundColor: colors.bgElevated, alignItems: 'center', justifyContent: 'center' }]}>
                        <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>
                          {item.name.slice(0, 1)}
                        </Text>
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <View style={styles.nameRow}>
                        <Text style={[styles.personName, { color: colors.textPrimary }]} numberOfLines={1}>
                          {item.name}
                        </Text>
                        {item.verified ? <VerifiedBadge size={14} /> : null}
                      </View>
                      <Text style={[styles.handleText, { color: colors.textMuted }]}>
                        @{item.handle} · {item.followersCount} متابع
                      </Text>
                      {item.bio ? (
                        <Text style={[styles.bioText, { color: colors.textSecondary }]} numberOfLines={1}>
                          {item.bio}
                        </Text>
                      ) : null}
                    </View>
                  </Pressable>
                  <View style={styles.personActions}>
                    <Pressable
                      onPress={() => void openDirectChat(item.handle, item.name)}
                      style={[styles.msgBtn, { backgroundColor: colors.bgElevated }]}
                    >
                      <MessagesIcon size={17} color={colors.textPrimary} />
                    </Pressable>
                    <Pressable
                      onPress={() => void toggleFollow(item)}
                      style={[
                        styles.followBtn,
                        {
                          backgroundColor: item.following ? colors.bgElevated : colors.textPrimary,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.followText,
                          { color: item.following ? colors.textPrimary : colors.bgSurface },
                        ]}
                      >
                        {item.following ? 'متابَع' : 'متابعة'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              )}
              ListEmptyComponent={
                <Text style={[styles.emptyMsg, { color: colors.textSecondary }]}>
                  لا توجد نتائج مطابقة للبحث حالياً
                </Text>
              }
            />
          )}
        </View>
      ) : (
        <View style={[styles.body, { backgroundColor: colors.bgPage, padding: 14 }]}>
          <View
            style={[
              styles.radarCard,
              { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
            ]}
          >
            <View style={styles.radarTop}>
              <View style={[styles.radarBadge, { backgroundColor: colors.accentBlueSoft }]}>
                <LocationPinIcon size={20} color={colors.accentBlue} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.radarTitle, { color: colors.textPrimary }]}>
                  رادار الأشخاص القريبين (اختياري)
                </Text>
                <Text style={[styles.radarSub, { color: colors.textSecondary }]}>
                  يعرض المسافة التقريبية فقط دون كشف موقعك الدقيق أبداً.
                </Text>
              </View>
            </View>

            <View style={styles.radiusRow}>
              {([100, 500, 1000] as RadiusMeters[]).map((r) => {
                const active = radiusM === r;
                return (
                  <Pressable
                    key={r}
                    onPress={() => {
                      setRadiusM(r);
                      if (discoverable) void toggleNearbyRadar(true, r);
                    }}
                    style={[
                      styles.radiusChip,
                      {
                        backgroundColor: active ? colors.textPrimary : colors.bgElevated,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.radiusText,
                        { color: active ? colors.bgSurface : colors.textSecondary },
                      ]}
                    >
                      {r === 1000 ? '1 كم' : `${r} م`}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={() => void toggleNearbyRadar(!discoverable)}
              disabled={nearbyLoading}
              style={[
                styles.radarBtn,
                { backgroundColor: discoverable ? colors.accentRedSoft : colors.textPrimary },
              ]}
            >
              {nearbyLoading ? (
                <ActivityIndicator color={discoverable ? colors.accentRed : colors.bgSurface} />
              ) : (
                <Text
                  style={[
                    styles.radarBtnText,
                    { color: discoverable ? colors.accentRed : colors.bgSurface },
                  ]}
                >
                  {discoverable ? 'إخفاء ظهوري الآن' : 'تفعيل الرادار والبحث حولي'}
                </Text>
              )}
            </Pressable>

            <View style={styles.privacyRow}>
              <ShieldIcon size={14} color={colors.accentGreen} />
              <Text style={[styles.privacyText, { color: colors.textMuted }]}>
                ينتهي ظهورك تلقائياً بعد ساعة واحدة ويمكنك إيقافه بضغطة زر.
              </Text>
            </View>
          </View>

          <FlatList
            data={nearbyPeople}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingTop: 12, gap: 10 }}
            renderItem={({ item }) => (
              <View
                style={[
                  styles.personCard,
                  { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
                ]}
              >
                {item.avatarUrl ? (
                  <Image source={{ uri: item.avatarUrl }} style={styles.avatar} contentFit="cover" />
                ) : (
                  <View style={[styles.avatar, { backgroundColor: colors.bgElevated, alignItems: 'center', justifyContent: 'center' }]}>
                    <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>
                      {item.name.slice(0, 1)}
                    </Text>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <View style={styles.nameRow}>
                    <Text style={[styles.personName, { color: colors.textPrimary }]}>{item.name}</Text>
                    {item.verified ? <VerifiedBadge size={14} /> : null}
                  </View>
                  <Text style={[styles.handleText, { color: colors.accentBlue }]}>
                    {formatDistanceBucket(item.distanceBucketM)} · {item.lastActiveLabel}
                  </Text>
                </View>
                <Pressable
                  onPress={() => void openDirectChat(item.handle, item.name)}
                  style={[styles.followBtn, { backgroundColor: colors.textPrimary }]}
                >
                  <Text style={[styles.followText, { color: colors.bgSurface }]}>رسالة</Text>
                </Pressable>
              </View>
            )}
            ListEmptyComponent={
              discoverable && !nearbyLoading ? (
                <Text style={[styles.emptyMsg, { color: colors.textSecondary }]}>
                  لا يوجد مستخدمون مفعّلون للرادار في نطاق {radiusM === 1000 ? '1 كم' : `${radiusM} م`} حالياً.
                </Text>
              ) : undefined
            }
          />
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
  },
  tabs: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
  },
  body: {
    flex: 1,
  },
  searchWrap: {
    margin: 14,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14.5,
  },
  listPad: {
    paddingHorizontal: 14,
    paddingBottom: 112,
    gap: 10,
  },
  personCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  personName: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  handleText: {
    fontSize: 12,
    marginTop: 2,
  },
  bioText: {
    fontSize: 12,
    marginTop: 2,
  },
  personActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  msgBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  followBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  followText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  emptyMsg: {
    textAlign: 'center',
    marginTop: 40,
    fontSize: 13.5,
    paddingHorizontal: 24,
  },
  radarCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 12,
  },
  radarTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  radarBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarTitle: {
    fontSize: 15.5,
    fontWeight: '700',
  },
  radarSub: {
    fontSize: 12.5,
    marginTop: 2,
    lineHeight: 18,
  },
  radiusRow: {
    flexDirection: 'row',
    gap: 8,
  },
  radiusChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    alignItems: 'center',
  },
  radiusText: {
    fontSize: 13,
    fontWeight: '700',
  },
  radarBtn: {
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  radarBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  privacyText: {
    fontSize: 11.5,
    flex: 1,
  },
});
