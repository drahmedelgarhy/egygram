import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { NATIVE_GIFT_CATALOG, type NativeGiftItem } from '../data/gifts';
import { useApp } from '../context/AppContext';
import { CloseIcon, StarIcon } from './Icons';

type GiftFilter = 'all' | 'classic' | 'limited' | 'premium';

export const GiftModal: React.FC = () => {
  const { colors, workspace, giftModal, closeGiftModal, handleSendGift } = useApp();
  const [filter, setFilter] = useState<GiftFilter>('all');
  const [selected, setSelected] = useState<NativeGiftItem>(NATIVE_GIFT_CATALOG[0]);
  const [sending, setSending] = useState(false);

  const starsBalance = workspace?.starsBalance ?? 0;

  const filteredGifts = useMemo(() => {
    if (filter === 'all') return NATIVE_GIFT_CATALOG;
    return NATIVE_GIFT_CATALOG.filter((g) => g.tier === filter);
  }, [filter]);

  const canAfford = starsBalance >= selected.starsCost;

  const onConfirmSend = async () => {
    if (sending) return;
    setSending(true);
    try {
      await handleSendGift(selected);
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      visible={giftModal.open}
      transparent
      animationType="slide"
      onRequestClose={closeGiftModal}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.dismissZone} onPress={closeGiftModal} />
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
            <View style={styles.headerTitleCol}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>
                إرسال هدية ثلاثية الأبعاد
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                إلى {giftModal.targetName || 'المبدع'} · تحفظ كتحفة مرقّمة في ملفه
              </Text>
            </View>
            <Pressable
              onPress={closeGiftModal}
              style={[styles.iconBtn, { backgroundColor: colors.bgElevated }]}
              hitSlop={8}
            >
              <CloseIcon size={18} color={colors.textPrimary} />
            </Pressable>
          </View>

          <View style={styles.balanceRow}>
            <View style={[styles.balancePill, { backgroundColor: colors.accentGoldSoft }]}>
              <StarIcon size={15} color={colors.accentGold} />
              <Text style={[styles.balanceText, { color: colors.textPrimary }]}>
                رصيدك: {starsBalance.toLocaleString('en-US')} نجمة
              </Text>
            </View>
            <View style={styles.filterRow}>
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'classic', label: 'كلاسيك' },
                  { id: 'limited', label: 'محدود' },
                  { id: 'premium', label: 'VIP' },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <Pressable
                    key={tab.id}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setFilter(tab.id);
                    }}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: active ? colors.textPrimary : colors.bgElevated,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterLabel,
                        { color: active ? colors.bgSurface : colors.textSecondary },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <FlatList
            data={filteredGifts}
            keyExtractor={(item) => item.id}
            numColumns={4}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.gridContent}
            columnWrapperStyle={styles.gridRow}
            renderItem={({ item }) => {
              const isSelected = selected.id === item.id;
              return (
                <Pressable
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setSelected(item);
                  }}
                  style={[
                    styles.giftCard,
                    {
                      backgroundColor: isSelected ? colors.accentBlueSoft : colors.bgElevated,
                      borderColor: isSelected ? colors.accentBlue : colors.borderSubtle,
                    },
                  ]}
                >
                  <Image
                    source={item.source}
                    style={styles.giftImg}
                    contentFit="contain"
                    autoplay
                  />
                  <Text
                    style={[styles.giftName, { color: colors.textPrimary }]}
                    numberOfLines={1}
                  >
                    {item.name}
                  </Text>
                  <View style={styles.costRow}>
                    <StarIcon size={11} color={colors.accentGold} />
                    <Text style={[styles.costText, { color: colors.textSecondary }]}>
                      {item.starsCost}
                    </Text>
                  </View>
                </Pressable>
              );
            }}
          />

          <View style={[styles.footer, { borderTopColor: colors.borderSubtle }]}>
            <View style={styles.selectedInfo}>
              <Text style={[styles.selectedName, { color: colors.textPrimary }]}>
                {selected.name} · {selected.burstTag}
              </Text>
              <Text style={[styles.selectedMeta, { color: colors.textSecondary }]}>
                {selected.totalEdition
                  ? `متبقي ${selected.remaining} من ${selected.totalEdition} نسخة مرقّمة`
                  : 'هدية متحركة فورية'}
              </Text>
            </View>
            <Pressable
              onPress={() => void onConfirmSend()}
              disabled={sending}
              style={[
                styles.sendBtn,
                {
                  backgroundColor: canAfford ? colors.textPrimary : colors.bgElevated,
                },
              ]}
            >
              {sending ? (
                <ActivityIndicator
                  size="small"
                  color={canAfford ? colors.bgSurface : colors.textPrimary}
                />
              ) : (
                <Text
                  style={[
                    styles.sendBtnText,
                    { color: canAfford ? colors.bgSurface : colors.textSecondary },
                  ]}
                >
                  إرسال ({selected.starsCost} ★)
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export const GiftBurstOverlay: React.FC = () => {
  const { activeBurst, closeBurst, colors } = useApp();
  if (!activeBurst) return null;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={closeBurst}>
      <Pressable style={styles.burstBackdrop} onPress={closeBurst}>
        <View
          style={[
            styles.burstCard,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.borderHairline,
            },
          ]}
        >
          <Image
            source={activeBurst.gift.source}
            style={styles.burstImg}
            contentFit="contain"
            autoplay
          />
          <Text style={[styles.burstTag, { color: colors.accentGold }]}>
            {activeBurst.gift.burstTag}
          </Text>
          <Text style={[styles.burstTitle, { color: colors.textPrimary }]}>
            {activeBurst.gift.name}
          </Text>
          <Text style={[styles.burstSub, { color: colors.textSecondary }]}>
            أُرسلت إلى {activeBurst.targetName}
            {activeBurst.editionLabel ? ` · ${activeBurst.editionLabel}` : ''}
          </Text>
          <Pressable
            onPress={closeBurst}
            style={[styles.burstBtn, { backgroundColor: colors.textPrimary }]}
          >
            <Text style={[styles.burstBtnText, { color: colors.bgSurface }]}>رائع</Text>
          </Pressable>
        </View>
      </Pressable>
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
    maxHeight: '78%',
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
    marginBottom: 12,
  },
  headerTitleCol: {
    flex: 1,
    paddingEnd: 12,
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
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
    flexWrap: 'wrap',
  },
  balancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  balanceText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  gridContent: {
    paddingBottom: 12,
    gap: 8,
  },
  gridRow: {
    gap: 8,
  },
  giftCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1.2,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  giftImg: {
    width: 52,
    height: 52,
  },
  giftName: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  costRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  costText: {
    fontSize: 11,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  selectedInfo: {
    flex: 1,
  },
  selectedName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  selectedMeta: {
    fontSize: 11.5,
    marginTop: 2,
  },
  sendBtn: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
    minWidth: 120,
    alignItems: 'center',
  },
  sendBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  burstBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  burstCard: {
    width: '100%',
    maxWidth: 320,
    borderRadius: 28,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  burstImg: {
    width: 148,
    height: 148,
  },
  burstTag: {
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 10,
  },
  burstTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 4,
  },
  burstSub: {
    fontSize: 13.5,
    textAlign: 'center',
    marginTop: 6,
  },
  burstBtn: {
    marginTop: 18,
    paddingHorizontal: 32,
    paddingVertical: 11,
    borderRadius: 999,
  },
  burstBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
