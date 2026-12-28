import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ChartIcon, MegaphoneIcon, StarIcon } from '../components/Icons';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ProDashboard'>;

export const ProDashboardScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, userId, workspace, activeIdentity, openPromoteModal } = useApp();
  const [metrics, setMetrics] = useState({ totalLikes: 0, totalReelViews: 0, totalStories: 0 });

  useEffect(() => {
    if (!userId || !activeIdentity) return;
    void Promise.all([
      supabase.from('posts').select('likes_count').eq('author_id', activeIdentity.id),
      supabase.from('reels').select('views_count').eq('author_id', activeIdentity.id),
      supabase.from('stories').select('id', { count: 'exact', head: true }).eq('author_user_id', userId),
    ]).then(([pRes, rRes, sRes]) => {
      const totalLikes = (pRes.data || []).reduce((acc, row) => acc + (row.likes_count || 0), 0);
      const totalReelViews = (rRes.data || []).reduce((acc, row) => acc + (row.views_count || 0), 0);
      setMetrics({ totalLikes, totalReelViews, totalStories: sRes.count || 0 });
    });
  }, [userId, activeIdentity]);

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.heroCard, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          <View style={styles.heroHeader}>
            <ChartIcon size={22} color={colors.accentBlue} />
            <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>
              إحصائيات المبدع — @{activeIdentity?.handle}
            </Text>
          </View>
          <View style={styles.kpiGrid}>
            <View style={[styles.kpiBox, { backgroundColor: colors.bgElevated }]}>
              <Text style={[styles.kpiNum, { color: colors.textPrimary }]}>
                {activeIdentity?.followersCount ?? 0}
              </Text>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>المتابعون</Text>
            </View>
            <View style={[styles.kpiBox, { backgroundColor: colors.bgElevated }]}>
              <Text style={[styles.kpiNum, { color: colors.textPrimary }]}>
                {metrics.totalReelViews.toLocaleString('en-US')}
              </Text>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>مشاهدات الريلز</Text>
            </View>
            <View style={[styles.kpiBox, { backgroundColor: colors.bgElevated }]}>
              <Text style={[styles.kpiNum, { color: colors.textPrimary }]}>{metrics.totalLikes}</Text>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>إجمالي الإعجابات</Text>
            </View>
            <View style={[styles.kpiBox, { backgroundColor: colors.bgElevated }]}>
              <Text style={[styles.kpiNum, { color: colors.accentGold }]}>
                {(workspace?.starsBalance ?? 0).toLocaleString('en-US')} ★
              </Text>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>رصيد النجوم</Text>
            </View>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>أدوات النمو والترويج</Text>
          <Pressable
            onPress={() => openPromoteModal(activeIdentity?.name || 'حسابي على إيجي غرام', 'post')}
            style={[styles.toolRow, { borderBottomColor: colors.borderSubtle }]}
          >
            <MegaphoneIcon size={20} color={colors.accentBlue} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.toolTitle, { color: colors.textPrimary }]}>
                ترويج منشور أو ريلز عبر المتجر
              </Text>
              <Text style={[styles.toolSub, { color: colors.textSecondary }]}>
                ضاعف مشاهداتك ومتابعيك بباقات Apple App Store وGoogle Play
              </Text>
            </View>
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('Wallet')}
            style={[styles.toolRow, { borderBottomColor: colors.borderSubtle }]}
          >
            <StarIcon size={20} color={colors.accentGold} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.toolTitle, { color: colors.textPrimary }]}>
                محفظة المبدع والنجوم (${(workspace?.creatorUsd ?? 0).toFixed(2)})
              </Text>
              <Text style={[styles.toolSub, { color: colors.textSecondary }]}>
                أرباح الهدايا ثلاثية الأبعاد ومكافآت المحتوى
              </Text>
            </View>
          </Pressable>
          <Pressable
            onPress={() => navigation.navigate('Create', { initialMode: 'page' })}
            style={styles.toolRow}
          >
            <ChartIcon size={20} color={colors.textPrimary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.toolTitle, { color: colors.textPrimary }]}>
                إنشاء صفحة أعمال أو متجر رسمي
              </Text>
              <Text style={[styles.toolSub, { color: colors.textSecondary }]}>
                أضف صفحتك الرسمية وبدّل بين حسابك الشخصي والصفحات بضغطة زر
              </Text>
            </View>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 14 },
  heroCard: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 14 },
  heroHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroTitle: { fontSize: 16, fontWeight: '800' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiBox: { width: '48%', borderRadius: 14, padding: 14, gap: 4 },
  kpiNum: { fontSize: 22, fontWeight: '800' },
  kpiLabel: { fontSize: 12.5, fontWeight: '600' },
  card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 4 },
  sectionTitle: { fontSize: 15.5, fontWeight: '800', marginBottom: 6 },
  toolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  toolTitle: { fontSize: 14.5, fontWeight: '700' },
  toolSub: { fontSize: 12, marginTop: 2 },
});
