import React, { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { ShieldIcon, StarIcon } from '../components/Icons';
import { NATIVE_GIFT_CATALOG, STORE_STAR_PACKS } from '../data/gifts';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { purchaseStoreProduct, restoreStorePurchases } from '../services/iapService';

export const WalletScreen: React.FC = () => {
  const { colors, workspace, refreshWorkspace, showToast } = useApp();
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [converting, setConverting] = useState(false);

  const storeName = Platform.OS === 'ios' ? 'Apple App Store' : 'Google Play';

  const onBuyPack = async (productId: string, stars: number) => {
    setBuyingId(productId);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const res = await purchaseStoreProduct(productId);
      if (res.ok) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showToast(`تم شحن ${stars.toLocaleString('en-US')} نجمة بنجاح عبر ${storeName}!`);
        await refreshWorkspace();
      } else if (res.error) {
        showToast(res.error);
      }
    } finally {
      setBuyingId(null);
    }
  };

  const onRestore = async () => {
    setRestoring(true);
    try {
      const res = await restoreStorePurchases();
      showToast(res.ok ? 'تم فحص ومزامنة مشترياتك من المتجر.' : res.error || 'تعذر الاستعادة.');
      await refreshWorkspace();
    } finally {
      setRestoring(false);
    }
  };

  const onConvertRewards = async () => {
    if (!workspace || workspace.viewerUsd < 1) {
      showToast('الحد الأدنى للتحويل إلى نجوم هو $1.00.');
      return;
    }
    setConverting(true);
    try {
      const { data, error } = await supabase.rpc('convert_viewer_usd_to_stars');
      if (error) {
        showToast(error.message);
      } else {
        const res = data as { stars_added?: number } | null;
        showToast(`تم تحويل رصيدك إلى ${res?.stars_added ?? 0} نجمة بمكافأة +20%!`);
        await refreshWorkspace();
      }
    } finally {
      setConverting(false);
    }
  };

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Hero Balance Card */}
        <View
          style={[
            styles.balanceCard,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
          ]}
        >
          <View style={styles.balanceTop}>
            <View style={[styles.starCircle, { backgroundColor: colors.accentGoldSoft }]}>
              <StarIcon size={24} color={colors.accentGold} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.balanceLabel, { color: colors.textSecondary }]}>
                رصيد نجوم إيجي غرام
              </Text>
              <Text style={[styles.balanceValue, { color: colors.textPrimary }]}>
                {(workspace?.starsBalance ?? 0).toLocaleString('en-US')} ★
              </Text>
            </View>
          </View>

          <View style={[styles.subBalances, { borderTopColor: colors.borderSubtle }]}>
            <View style={styles.subCol}>
              <Text style={[styles.subLabel, { color: colors.textMuted }]}>مكافآت التصفح</Text>
              <Text style={[styles.subVal, { color: colors.textPrimary }]}>
                ${(workspace?.viewerUsd ?? 0).toFixed(2)}
              </Text>
            </View>
            <View style={styles.subCol}>
              <Text style={[styles.subLabel, { color: colors.textMuted }]}>أرباح المبدع</Text>
              <Text style={[styles.subVal, { color: colors.textPrimary }]}>
                ${(workspace?.creatorUsd ?? 0).toFixed(2)}
              </Text>
            </View>
          </View>

          {(workspace?.viewerUsd ?? 0) >= 1 ? (
            <Pressable
              onPress={() => void onConvertRewards()}
              disabled={converting}
              style={[styles.convertBtn, { backgroundColor: colors.accentGoldSoft }]}
            >
              {converting ? (
                <ActivityIndicator size="small" color={colors.accentGold} />
              ) : (
                <Text style={[styles.convertText, { color: colors.accentGold }]}>
                  تحويل مكافآت التصفح إلى نجوم (+20% بونص)
                </Text>
              )}
            </Pressable>
          ) : null}
        </View>

        {/* Official Store IAP Star Packs */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          شحن النجوم عبر {storeName}
        </Text>
        <View style={styles.packsList}>
          {STORE_STAR_PACKS.map((pack) => {
            const busy = buyingId === pack.storeProductId;
            return (
              <Pressable
                key={pack.id}
                onPress={() => void onBuyPack(pack.storeProductId, pack.stars)}
                disabled={Boolean(buyingId)}
                style={[
                  styles.packCard,
                  { backgroundColor: colors.bgSurface, borderColor: colors.borderHairline },
                ]}
              >
                <View style={styles.packLeft}>
                  <StarIcon size={20} color={colors.accentGold} />
                  <View>
                    <Text style={[styles.packStars, { color: colors.textPrimary }]}>
                      {pack.stars.toLocaleString('en-US')} نجمة
                    </Text>
                    <Text style={[styles.packMeta, { color: colors.textSecondary }]}>
                      شحن فوري للهدايا والقنوات الحصرية
                    </Text>
                  </View>
                </View>
                <View style={[styles.pricePill, { backgroundColor: colors.textPrimary }]}>
                  {busy ? (
                    <ActivityIndicator size="small" color={colors.bgSurface} />
                  ) : (
                    <Text style={[styles.priceText, { color: colors.bgSurface }]}>
                      {pack.priceUsdLabel}
                    </Text>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.storeBox, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          <ShieldIcon size={16} color={colors.accentGreen} />
          <Text style={[styles.storeText, { color: colors.textSecondary }]}>
            جميع مشتريات النجوم وترويج المحتوى تتم حصرياً وبأمان عبر {storeName}.
          </Text>
        </View>

        {/* Required by Apple App Store Review Guideline 3.1.1 */}
        <Pressable
          onPress={() => void onRestore()}
          disabled={restoring}
          style={[styles.restoreBtn, { borderColor: colors.borderHairline }]}
        >
          {restoring ? (
            <ActivityIndicator size="small" color={colors.textPrimary} />
          ) : (
            <Text style={[styles.restoreText, { color: colors.textPrimary }]}>
              استعادة المشتريات السابقة (Restore Purchases)
            </Text>
          )}
        </Pressable>

        {/* 16 Animated 3D Gifts Showcase */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          متجر الهدايا ثلاثية الأبعاد (16 تحفة متحركة)
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.giftRow}>
          {NATIVE_GIFT_CATALOG.map((g) => (
            <View
              key={g.id}
              style={[
                styles.giftTile,
                { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
              ]}
            >
              <Image source={g.source} style={{ width: 58, height: 58 }} contentFit="contain" autoplay />
              <Text style={[styles.giftName, { color: colors.textPrimary }]} numberOfLines={1}>
                {g.name}
              </Text>
              <Text style={[styles.giftCost, { color: colors.accentGold }]}>{g.starsCost} ★</Text>
            </View>
          ))}
        </ScrollView>

        {/* Ledger */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>سجل العمليات</Text>
        <View style={[styles.ledgerCard, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          {workspace?.ledger.length ? (
            workspace.ledger.map((row) => (
              <View key={row.id} style={[styles.ledgerRow, { borderBottomColor: colors.borderSubtle }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.ledgerTitle, { color: colors.textPrimary }]}>{row.title}</Text>
                  <Text style={[styles.ledgerTime, { color: colors.textMuted }]}>{row.timeAgo}</Text>
                </View>
                <Text
                  style={[
                    styles.ledgerAmt,
                    { color: row.isPositive ? colors.accentGreen : colors.accentRed },
                  ]}
                >
                  {row.amountLabel}
                </Text>
              </View>
            ))
          ) : (
            <Text style={[styles.emptyLedger, { color: colors.textSecondary }]}>
              لا توجد عمليات مسجّلة في محفظتك بعد
            </Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  balanceCard: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 14,
  },
  balanceTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  starCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceLabel: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  balanceValue: {
    fontSize: 28,
    fontWeight: '800',
  },
  subBalances: {
    flexDirection: 'row',
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  subCol: {
    flex: 1,
  },
  subLabel: {
    fontSize: 12,
  },
  subVal: {
    fontSize: 17,
    fontWeight: '700',
    marginTop: 2,
  },
  convertBtn: {
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  convertText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 4,
  },
  packsList: {
    gap: 10,
  },
  packCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
  },
  packLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  packStars: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  packMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  pricePill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    minWidth: 74,
    alignItems: 'center',
  },
  priceText: {
    fontSize: 14,
    fontWeight: '800',
  },
  storeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
  },
  storeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  restoreBtn: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 11,
    alignItems: 'center',
  },
  restoreText: {
    fontSize: 13,
    fontWeight: '700',
  },
  giftRow: {
    gap: 10,
  },
  giftTile: {
    width: 96,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 10,
    alignItems: 'center',
  },
  giftName: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 6,
  },
  giftCost: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 2,
  },
  ledgerCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
  },
  ledgerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  ledgerTitle: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  ledgerTime: {
    fontSize: 11.5,
    marginTop: 2,
  },
  ledgerAmt: {
    fontSize: 14,
    fontWeight: '800',
  },
  emptyLedger: {
    textAlign: 'center',
    paddingVertical: 24,
    fontSize: 13,
  },
});
