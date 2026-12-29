import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import {
  NATIVE_GIFT_CATALOG,
  type GiftCategory,
  type NativeGiftItem,
} from '../data/gifts';
import { useApp } from '../context/AppContext';
import { CloseIcon, StarIcon } from './Icons';

type GiftFilter = 'all' | GiftCategory;

const GIFT_FILTERS: { id: GiftFilter; label: string }[] = [
  { id: 'all', label: 'الكل (16)' },
  { id: 'supercars', label: 'سيارات خارقة' },
  { id: 'mythic', label: 'أساطير المستقبل' },
  { id: 'royal', label: 'ملكي ونادر' },
  { id: 'classic', label: 'كلاسيك فاخر' },
];

export const GiftModal: React.FC = () => {
  const { colors, workspace, giftModal, closeGiftModal, handleSendGift } = useApp();
  const [filter, setFilter] = useState<GiftFilter>('all');
  const [selected, setSelected] = useState<NativeGiftItem>(NATIVE_GIFT_CATALOG[10]); // Lamborghini SVJ default spotlight
  const [previewGift, setPreviewGift] = useState<NativeGiftItem | null>(null);
  const [sending, setSending] = useState(false);

  const starsBalance = workspace?.starsBalance ?? 0;

  const filteredGifts = useMemo(() => {
    if (filter === 'all') return NATIVE_GIFT_CATALOG;
    return NATIVE_GIFT_CATALOG.filter((g) => g.category === filter);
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
    <>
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
                  خزنة هدايا 3D الفاخرة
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
                <StarIcon size={14} color={colors.accentGold} />
                <Text style={[styles.balanceText, { color: colors.textPrimary }]}>
                  رصيدك: {starsBalance.toLocaleString('en-US')} ★
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  setPreviewGift(selected);
                }}
                style={[styles.previewPill, { backgroundColor: colors.bgElevated }]}
              >
                <Text style={[styles.previewPillText, { color: colors.textPrimary }]}>
                  معاينة الحركة 3D
                </Text>
              </Pressable>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterScroll}
              style={{ flexGrow: 0, marginBottom: 10 }}
            >
              {GIFT_FILTERS.map((tab) => {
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
            </ScrollView>

            <FlatList
              data={filteredGifts}
              keyExtractor={(item) => item.id}
              numColumns={3}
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
                    onLongPress={() => {
                      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                      setSelected(item);
                      setPreviewGift(item);
                    }}
                    style={[
                      styles.giftCard,
                      {
                        backgroundColor: colors.bgElevated,
                        borderColor: isSelected ? item.accentColor : colors.borderSubtle,
                        borderWidth: isSelected ? 1.8 : 1,
                      },
                    ]}
                  >
                    <View style={styles.obsidianThumb}>
                      <Image
                        source={item.source}
                        style={styles.giftImg}
                        contentFit="cover"
                      />
                    </View>
                    <Text
                      style={[styles.giftName, { color: colors.textPrimary }]}
                      numberOfLines={1}
                    >
                      {item.name}
                    </Text>
                    <View style={styles.costRow}>
                      <StarIcon size={11} color={colors.accentGold} />
                      <Text style={[styles.costText, { color: colors.textSecondary }]}>
                        {item.starsCost.toLocaleString('en-US')}
                      </Text>
                    </View>
                  </Pressable>
                );
              }}
            />

            <View style={[styles.footer, { borderTopColor: colors.borderSubtle }]}>
              <View style={styles.selectedInfo}>
                <Text style={[styles.selectedName, { color: colors.textPrimary }]} numberOfLines={1}>
                  {selected.name} · {selected.burstTag}
                </Text>
                <Text style={[styles.selectedMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                  {selected.subtitle}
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
                    إرسال ({selected.starsCost.toLocaleString('en-US')} ★)
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {previewGift ? (
        <CinematicGiftBurstModal
          gift={previewGift}
          targetName={giftModal.targetName || 'معاينة سينمائية 3D'}
          isPreview
          onClose={() => setPreviewGift(null)}
        />
      ) : null}
    </>
  );
};

const SPARK_ANGLES = Array.from({ length: 12 }, (_, idx) => (idx * Math.PI * 2) / 12);

const CinematicGiftBurstModal: React.FC<{
  gift: NativeGiftItem;
  targetName: string;
  editionLabel?: string;
  isPreview?: boolean;
  onClose: () => void;
}> = ({ gift, targetName, editionLabel, isPreview, onClose }) => {
  const entrance = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;
  const shockwave = useRef(new Animated.Value(0)).current;
  const sparks = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // High-energy multi-pulse iOS haptic choreography
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    const h1 = setTimeout(() => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }, 180);
    const h2 = setTimeout(() => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }, 390);

    Animated.parallel([
      Animated.spring(entrance, {
        toValue: 1,
        friction: 6,
        tension: 62,
        useNativeDriver: true,
      }),
      Animated.timing(shockwave, {
        toValue: 1,
        duration: 1250,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(sparks, {
        toValue: 1,
        duration: 1150,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();

    return () => {
      clearTimeout(h1);
      clearTimeout(h2);
      loop.stop();
    };
  }, [entrance, floatAnim, shockwave, sparks]);

  // Tier-specific 3D entrance transform
  const heroTranslateX =
    gift.motion === 'drive-in'
      ? entrance.interpolate({ inputRange: [0, 1], outputRange: [210, 0] })
      : gift.motion === 'soar-in'
        ? entrance.interpolate({ inputRange: [0, 1], outputRange: [-150, 0] })
        : 0;

  const heroTranslateY =
    gift.motion === 'descend-crown'
      ? entrance.interpolate({ inputRange: [0, 1], outputRange: [-130, 0] })
      : gift.motion === 'soar-in'
        ? entrance.interpolate({ inputRange: [0, 1], outputRange: [110, 0] })
        : floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });

  const heroScale = entrance.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [0.38, 1.09, 1],
  });

  const heroRotate =
    gift.motion === 'soar-in'
      ? entrance.interpolate({ inputRange: [0, 1], outputRange: ['-16deg', '0deg'] })
      : gift.motion === 'drive-in'
        ? entrance.interpolate({ inputRange: [0, 1], outputRange: ['-6deg', '0deg'] })
        : '0deg';

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.burstBackdrop} onPress={onClose}>
        <View
          style={[
            styles.burstCard,
            {
              borderColor: `${gift.accentColor}66`,
              shadowColor: gift.accentColor,
            },
          ]}
        >
          {gift.motion === 'descend-crown' ? (
            <LinearGradient
              colors={[`${gift.accentColor}44`, 'transparent']}
              style={styles.crownBeam}
              pointerEvents="none"
            />
          ) : null}

          {/* Expanding Volumetric Shockwave Ring */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.shockwaveRing,
              {
                borderColor: gift.accentColor,
                opacity: shockwave.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.85, 0] }),
                transform: [
                  {
                    scale: shockwave.interpolate({ inputRange: [0, 1], outputRange: [0.45, 2.5] }),
                  },
                ],
              },
            ]}
          />

          {/* 12 Animated Metallic Spark Particles */}
          {SPARK_ANGLES.map((angle, idx) => {
            const dist = 105 + (idx % 3) * 24;
            const tx = sparks.interpolate({
              inputRange: [0, 1],
              outputRange: [0, Math.cos(angle) * dist],
            });
            const ty = sparks.interpolate({
              inputRange: [0, 1],
              outputRange: [0, Math.sin(angle) * dist],
            });
            return (
              <Animated.View
                key={idx}
                pointerEvents="none"
                style={[
                  styles.sparkDot,
                  {
                    backgroundColor: idx % 2 === 0 ? gift.accentColor : '#FFFFFF',
                    opacity: sparks.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 1, 0] }),
                    transform: [{ translateX: tx }, { translateY: ty }],
                  },
                ]}
              />
            );
          })}

          <Animated.View
            style={[
              styles.burstHeroFrame,
              {
                borderColor: `${gift.accentColor}55`,
                transform: [
                  { translateX: heroTranslateX },
                  { translateY: heroTranslateY },
                  { scale: heroScale },
                  { rotate: heroRotate },
                ],
              },
            ]}
          >
            <Image source={gift.source} style={styles.burstImg} contentFit="cover" />
          </Animated.View>

          <View style={[styles.burstTagPill, { backgroundColor: `${gift.accentColor}24` }]}>
            <Text style={[styles.burstTag, { color: gift.accentColor }]}>{gift.burstTag}</Text>
          </View>

          <Text style={styles.burstTitle}>{gift.name}</Text>
          <Text style={styles.burstSubtitle}>{gift.subtitle}</Text>
          <Text style={styles.burstSub}>
            {isPreview
              ? `قيمة التحفة: ${gift.starsCost.toLocaleString('en-US')} ★`
              : `أُرسلت إلى ${targetName}${editionLabel ? ` · ${editionLabel}` : ''}`}
          </Text>

          <Pressable onPress={onClose} style={styles.burstBtn}>
            <Text style={styles.burstBtnText}>{isPreview ? 'إغلاق المعاينة' : 'رائع'}</Text>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
};

export const GiftBurstOverlay: React.FC = () => {
  const { activeBurst, closeBurst } = useApp();
  if (!activeBurst) return null;

  return (
    <CinematicGiftBurstModal
      gift={activeBurst.gift}
      targetName={activeBurst.targetName}
      editionLabel={activeBurst.editionLabel}
      onClose={closeBurst}
    />
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.62)',
    justifyContent: 'flex-end',
  },
  dismissZone: {
    flex: 1,
  },
  sheet: {
    maxHeight: '84%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 28,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 99,
    alignSelf: 'center',
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  headerTitleCol: {
    flex: 1,
    paddingEnd: 12,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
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
    marginBottom: 10,
    gap: 8,
  },
  balancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  balanceText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  previewPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  previewPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  filterScroll: {
    gap: 7,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  gridContent: {
    paddingBottom: 12,
    gap: 9,
  },
  gridRow: {
    gap: 9,
  },
  giftCard: {
    flex: 1,
    borderRadius: 16,
    padding: 7,
    alignItems: 'center',
  },
  obsidianThumb: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: '#000000',
    overflow: 'hidden',
  },
  giftImg: {
    width: '100%',
    height: '100%',
  },
  giftName: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 6,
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
    minWidth: 128,
    alignItems: 'center',
  },
  sendBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  burstBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.86)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  burstCard: {
    width: '100%',
    maxWidth: 344,
    borderRadius: 30,
    borderWidth: 1.2,
    backgroundColor: '#0A0A0C',
    padding: 26,
    alignItems: 'center',
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.45,
    shadowRadius: 32,
    elevation: 18,
  },
  crownBeam: {
    position: 'absolute',
    top: 0,
    left: 60,
    right: 60,
    height: 220,
  },
  shockwaveRing: {
    position: 'absolute',
    top: 86,
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 2,
  },
  sparkDot: {
    position: 'absolute',
    top: 132,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  burstHeroFrame: {
    width: 196,
    height: 196,
    borderRadius: 24,
    borderWidth: 1.5,
    backgroundColor: '#000000',
    overflow: 'hidden',
    marginBottom: 14,
  },
  burstImg: {
    width: '100%',
    height: '100%',
  },
  burstTagPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  burstTag: {
    fontSize: 12,
    fontWeight: '800',
  },
  burstTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 8,
    textAlign: 'center',
  },
  burstSubtitle: {
    fontSize: 12.5,
    color: 'rgba(255,255,255,0.72)',
    textAlign: 'center',
    marginTop: 4,
  },
  burstSub: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.88)',
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 8,
  },
  burstBtn: {
    marginTop: 20,
    paddingHorizontal: 36,
    paddingVertical: 11,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  burstBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0A0A0A',
  },
});
