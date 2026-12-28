import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { formatTimeAgo } from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'SavedArchive'>;
const CELL = Math.floor((Dimensions.get('window').width - 6) / 3);

export const SavedArchiveScreen: React.FC<Props> = ({ route }) => {
  const { colors, userId } = useApp();
  const [tab, setTab] = useState<'saved' | 'archive' | 'activity'>(
    route.params?.initialTab || 'saved'
  );
  const [loading, setLoading] = useState(true);
  const [savedItems, setSavedItems] = useState<{ id: string; body: string; mediaUrl: string | null }[]>([]);
  const [archivedStories, setArchivedStories] = useState<{ id: string; mediaUrl: string; timeAgo: string }[]>([]);
  const [activityLogs, setActivityLogs] = useState<{ id: string; label: string; timeAgo: string }[]>([]);

  const loadData = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      if (tab === 'saved') {
        const { data: saves } = await supabase
          .from('post_saves')
          .select('post_id')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(45);
        const ids = (saves || []).map((s) => s.post_id);
        if (ids.length > 0) {
          const { data: posts } = await supabase
            .from('posts')
            .select('id, body, media_urls')
            .in('id', ids);
          setSavedItems(
            (posts || []).map((p) => ({
              id: p.id,
              body: p.body || '',
              mediaUrl: Array.isArray(p.media_urls) && p.media_urls[0] ? p.media_urls[0] : null,
            }))
          );
        } else {
          setSavedItems([]);
        }
      } else if (tab === 'archive') {
        const { data: stories } = await supabase
          .from('stories')
          .select('id, media_url, created_at')
          .eq('author_user_id', userId)
          .order('created_at', { ascending: false })
          .limit(45);
        setArchivedStories(
          (stories || []).map((s) => ({
            id: s.id,
            mediaUrl: s.media_url,
            timeAgo: formatTimeAgo(s.created_at),
          }))
        );
      } else {
        const [{ data: likes }, { data: comms }] = await Promise.all([
          supabase.from('post_likes').select('post_id, created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(20),
          supabase.from('comments').select('id, body, created_at').eq('author_id', userId).order('created_at', { ascending: false }).limit(20),
        ]);
        const logs = [
          ...(likes || []).map((l, idx) => ({
            id: `like-${l.post_id}-${idx}`,
            label: 'أعجبت بمنشور على إيجي غرام',
            timeAgo: formatTimeAgo(l.created_at),
          })),
          ...(comms || []).map((c) => ({
            id: `cm-${c.id}`,
            label: `علّقت: "${c.body.slice(0, 60)}"`,
            timeAgo: formatTimeAgo(c.created_at),
          })),
        ];
        setActivityLogs(logs);
      }
    } finally {
      setLoading(false);
    }
  }, [tab, userId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <View style={[styles.tabsWrap, { backgroundColor: colors.bgSurface, borderBottomColor: colors.borderSubtle }]}>
        <View style={[styles.segment, { backgroundColor: colors.bgElevated }]}>
          {(
            [
              { id: 'saved', label: 'المحفوظات' },
              { id: 'archive', label: 'الأرشيف' },
              { id: 'activity', label: 'نشاطك' },
            ] as const
          ).map((t) => (
            <Pressable
              key={t.id}
              onPress={() => setTab(t.id)}
              style={[styles.segBtn, tab === t.id && { backgroundColor: colors.bgSurface }]}
            >
              <Text style={{ fontWeight: '700', fontSize: 13, color: tab === t.id ? colors.textPrimary : colors.textSecondary }}>
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.textPrimary} />
      ) : tab === 'saved' ? (
        <ScrollView contentContainerStyle={styles.grid}>
          {savedItems.length === 0 ? (
            <Text style={[styles.empty, { color: colors.textSecondary }]}>
              لا توجد عناصر محفوظة بعد — اضغط أيقونة الحفظ على أي منشور ليظهر هنا.
            </Text>
          ) : (
            savedItems.map((item) => (
              <View key={item.id} style={[styles.cell, { width: CELL, height: CELL, backgroundColor: colors.bgSurface }]}>
                {item.mediaUrl ? (
                  <Image source={{ uri: item.mediaUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
                ) : (
                  <View style={styles.textBox}>
                    <Text style={{ color: colors.textPrimary, fontSize: 11.5 }} numberOfLines={4}>
                      {item.body}
                    </Text>
                  </View>
                )}
              </View>
            ))
          )}
        </ScrollView>
      ) : tab === 'archive' ? (
        <ScrollView contentContainerStyle={styles.grid}>
          {archivedStories.length === 0 ? (
            <Text style={[styles.empty, { color: colors.textSecondary }]}>
              كل قصصك السابقة سيتم حفظها تلقائياً هنا في الأرشيف.
            </Text>
          ) : (
            archivedStories.map((st) => (
              <View key={st.id} style={[styles.cell, { width: CELL, height: Math.round(CELL * 1.45), backgroundColor: '#000' }]}>
                <Image source={{ uri: st.mediaUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
                <View style={styles.datePill}>
                  <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '700' }}>{st.timeAgo}</Text>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 14, gap: 8 }}>
          {activityLogs.length === 0 ? (
            <Text style={[styles.empty, { color: colors.textSecondary }]}>لا يوجد نشاط مسجّل بعد.</Text>
          ) : (
            activityLogs.map((log) => (
              <View key={log.id} style={[styles.logCard, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
                <Text style={{ color: colors.textPrimary, fontSize: 14, fontWeight: '600' }}>{log.label}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 11.5, marginTop: 3 }}>{log.timeAgo}</Text>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  tabsWrap: { padding: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  segment: { flexDirection: 'row', borderRadius: 12, padding: 3 },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, padding: 1 },
  cell: { overflow: 'hidden', position: 'relative' },
  textBox: { flex: 1, padding: 8, justifyContent: 'center' },
  datePill: {
    position: 'absolute',
    bottom: 6,
    start: 6,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  logCard: { borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, padding: 13 },
  empty: { width: '100%', textAlign: 'center', padding: 40, fontSize: 13.5, lineHeight: 20 },
});
