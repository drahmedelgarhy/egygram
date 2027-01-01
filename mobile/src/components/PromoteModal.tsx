import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { STORE_PROMOTE_PACKS, type StorePromotePack } from '../data/gifts';
import { purchaseStoreProduct } from '../services/iapService';
import { useApp } from '../context/AppContext';
import { CloseIcon, MegaphoneIcon, ShieldIcon } from './Icons';

type PromoteGoal = 'views' | 'followers' | 'messages' | 'visits';

const GOALS: { id: PromoteGoal; label: string; desc: string }[] = [
  { id: 'views', label: 'زيادة المشاهدات', desc: 'وصول أوسع في الخلاصة وكليبس' },
  { id: 'followers', label: 'زيادة المتابعين', desc: 'جذب متابعين جدد لحسابك أو صفحتك' },
  { id: 'messages', label: 'رسائل مباشرة', desc: 'تواصل فوري مع العملاء المهتمين' },
  { id: 'visits', label: 'زيارات الملف', desc: 'رفع التفاعل على ملفك ومتجرك' },
];

export const PromoteModal: React.FC = () => {
  const { colors, promoteModal, closePromoteModal, showToast } = useApp();
  const [goal, setGoal] = useState<PromoteGoal>('views');
  const [selectedPack, setSelectedPack] = useState<StorePromotePack>(STORE_PROMOTE_PACKS[1]);
  const [purchasing, setPurchasing] = useState(false);

  const storeName = Platform.OS === 'ios' ? 'Apple App Store' : 'Google Play';

  const onPay = async () => {
    if (purchasing) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setPurchasing(true);
    try {
      const res = await purchaseStoreProduct(selectedPack.storeProductId);
      if (res.ok) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showToast(`تم تفعيل ترويج المحتوى (${selectedPack.priceUsdLabel}) بنجاح!`);
        closePromoteModal();
      } else if (res.error) {
        showToast(res.error);
      }
    } finally {
      setPurchasing(false);
    }
  };

  return (
    <Modal
      visible={promoteModal.open}
      transparent
      animationType="slide"
      onRequestClose={closePromoteModal}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.dismissZone} onPress={closePromoteModal} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.borderHairline,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.borderHairline }]} />

          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={[styles.badgeIcon, { backgroundColor: colors.accentBlueSoft }]}>
                <MegaphoneIcon size={18} color={colors.accentBlue} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: colors.textPrimary }]}>
                  ترويج {promoteModal.targetKind === 'reel' ? 'مقطع كليبس' : 'المنشور'}
                </Text>
                <Text
                  style={[styles.subtitle, { color: colors.textSecondary }]}
                  numberOfLines={1}
                >
                  {promoteModal.targetTitle || 'محتواك على إيجي غرام'}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={closePromoteModal}
              style={[styles.iconBtn, { backgroundColor: colors.bgElevated }]}
              hitSlop={8}
            >
              <CloseIcon size={18} color={colors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>
              1. اختر هدف الترويج
            </Text>
            <View style={styles.goalsGrid}>
              {GOALS.map((g) => {
                const active = goal === g.id;
                return (
                  <Pressable
                    key={g.id}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setGoal(g.id);
                    }}
                    style={[
                      styles.goalCard,
                      {
                        backgroundColor: active ? colors.accentBlueSoft : colors.bgElevated,
                        borderColor: active ? colors.accentBlue : colors.borderSubtle,
                      },
                    ]}
                  >
                    <Text style={[styles.goalTitle, { color: colors.textPrimary }]}>
                      {g.label}
                    </Text>
                    <Text style={[styles.goalDesc, { color: colors.textSecondary }]}>
                      {g.desc}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.sectionLabel, { color: colors.textPrimary, marginTop: 16 }]}>
              2. اختر باقة الميزانية
            </Text>
            <View style={styles.packsList}>
              {STORE_PROMOTE_PACKS.map((pack) => {
                const active = selectedPack.id === pack.id;
                return (
                  <Pressable
                    key={pack.id}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setSelectedPack(pack);
                    }}
                    style={[
                      styles.packRow,
                      {
                        backgroundColor: active ? colors.accentBlueSoft : colors.bgElevated,
                        borderColor: active ? colors.accentBlue : colors.borderSubtle,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <View style={styles.packTitleRow}>
                        <Text style={[styles.packViews, { color: colors.textPrimary }]}>
                          {pack.estViewsLabel}
                        </Text>
                        {pack.popular ? (
                          <View style={[styles.popTag, { backgroundColor: colors.accentBlue }]}>
                            <Text style={styles.popTagText}>الأكثر اختياراً</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={[styles.packDuration, { color: colors.textSecondary }]}>
                        المدة التقديرية: {pack.durationLabel}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.packPrice,
                        { color: active ? colors.accentBlue : colors.textPrimary },
                      ]}
                    >
                      {pack.priceUsdLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={[styles.storeNote, { backgroundColor: colors.bgElevated }]}>
              <ShieldIcon size={16} color={colors.accentGreen} />
              <Text style={[styles.storeNoteText, { color: colors.textSecondary }]}>
                الدفع محمي وحصري عبر {storeName} داخل التطبيق بدون إدخال بطاقات خارجية.
              </Text>
            </View>
          </ScrollView>

          <Pressable
            onPress={() => void onPay()}
            disabled={purchasing}
            style={[styles.payBtn, { backgroundColor: colors.textPrimary }]}
          >
            {purchasing ? (
              <ActivityIndicator color={colors.bgSurface} />
            ) : (
              <Text style={[styles.payBtnText, { color: colors.bgSurface }]}>
                ادفع {selectedPack.priceUsdLabel} عبر {storeName} وابدأ الترويج
              </Text>
            )}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  dismissZone: {
    flex: 1,
  },
  sheet: {
    maxHeight: '86%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 26,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 99,
    alignSelf: 'center',
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingEnd: 10,
  },
  badgeIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12.5,
    marginTop: 2,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  goalsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  goalCard: {
    width: '48.5%',
    borderRadius: 14,
    borderWidth: 1.2,
    padding: 11,
  },
  goalTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  goalDesc: {
    fontSize: 11.5,
    marginTop: 3,
    lineHeight: 16,
  },
  packsList: {
    gap: 8,
  },
  packRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1.2,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  packTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  packViews: {
    fontSize: 14,
    fontWeight: '700',
  },
  popTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  popTagText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '700',
  },
  packDuration: {
    fontSize: 12,
    marginTop: 3,
  },
  packPrice: {
    fontSize: 16,
    fontWeight: '800',
  },
  storeNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    padding: 11,
    marginTop: 14,
    marginBottom: 14,
  },
  storeNoteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  payBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
});
