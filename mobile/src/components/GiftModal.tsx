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
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import {
  NATIVE_FEATURED_GIFT_IDS,
  NATIVE_GIFT_CATALOG,
  NATIVE_GIFT_CATEGORIES,
  type NativeGiftFilterTab,
  type NativeGiftItem,
} from '../data/gifts';
import { useApp } from '../context/AppContext';
import { CloseIcon, StarIcon } from './Icons';

type GiftFilter = NativeGiftFilterTab;

export const GiftModal: React.FC = () => {
  const { colors, workspace, giftModal, closeGiftModal, handleSendGift } = useApp();
  const [filter, setFilter] = useState<GiftFilter>('featured');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<NativeGiftItem>(
    NATIVE_GIFT_CATALOG.find((g) => g.id === 'gift-mythic-phoenix') || NATIVE_GIFT_CATALOG[0]
  );
  const [previewGift, setPreviewGift] = useState<NativeGiftItem | null>(null);
  const [sending, setSending] = useState(false);

  const starsBalance = workspace?.starsBalance ?? 0;

  const filteredGifts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return NATIVE_GIFT_CATALOG.filter((g) => {
      if (q) return g.name.toLowerCase().includes(q) || g.subtitle.toLowerCase().includes(q);
      if (filter === 'featured') return NATIVE_FEATURED_GIFT_IDS.has(g.id);
      if (filter !== 'all' && g.category !== filter) return false;
      return true;
    });
  }, [filter, search]);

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
                  خزنة الهدايا 3D ({NATIVE_GIFT_CATALOG.length})
                </Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  إلى {giftModal.targetName || 'المبدع'} · اضغط مطولاً لمعاينة الدخول والانفجارات 3D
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
              <View style={[styles.balancePill, { backgroundColor: colors.bgElevated }]}>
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
                  معاينة 3D
                </Text>
              </Pressable>
            </View>

            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="ابحث بين 71 هدية متحركة (عنقاء، زمردة، قصر، لامبورجيني، أسد...)"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.searchInput,
                {
                  backgroundColor: colors.bgElevated,
                  color: colors.textPrimary,
                  borderColor: colors.borderSubtle,
                },
              ]}
            />

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterScroll}
              style={{ flexGrow: 0, marginBottom: 10 }}
            >
              {NATIVE_GIFT_CATEGORIES.map((tab) => {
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
                        borderColor: isSelected ? colors.accentBlue : colors.borderSubtle,
                        borderWidth: isSelected ? 1.8 : 1,
                      },
                    ]}
                  >
                    <View style={styles.floatingGiftStage}>
                      <Image
                        source={item.source}
                        style={styles.giftImg}
                        contentFit="contain"
                        autoplay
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

const SPARK_ANGLES = Array.from({ length: 20 }, (_, idx) => (idx * Math.PI * 2) / 20);
const SMOKE_PUFFS = [0, 1, 2, 3, 4, 5];

export const CinematicGiftBurstModal: React.FC<{
  gift: NativeGiftItem;
  targetName: string;
  editionLabel?: string;
  isPreview?: boolean;
  liveTransparent?: boolean;
  onClose: () => void;
}> = ({ gift, targetName, editionLabel, isPreview, liveTransparent, onClose }) => {
  const entrance = useRef(new Animated.Value(0)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;
  const shockwave1 = useRef(new Animated.Value(0)).current;
  const shockwave2 = useRef(new Animated.Value(0)).current;
  const sparks = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const smoke = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Choreographed TikTok LIVE multi-pulse haptic rumble (V12 rev / Lion roar impact!)
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    const h1 = setTimeout(() => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy), 150);
    const h2 = setTimeout(() => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium), 310);
    const h3 = setTimeout(() => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success), 520);

    const isHeavyImpact =
      gift.motion === 'car-drift' || gift.motion === 'beast-roar' || gift.starsCost >= 1500;

    Animated.parallel([
      Animated.spring(entrance, {
        toValue: 1,
        friction: gift.motion === 'car-drift' ? 5 : 6,
        tension: gift.motion === 'beast-roar' ? 76 : 64,
        useNativeDriver: true,
      }),
      Animated.timing(shockwave1, {
        toValue: 1,
        duration: 1200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(220),
        Animated.timing(shockwave2, {
          toValue: 1,
          duration: 1300,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(sparks, {
        toValue: 1,
        duration: 1350,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(smoke, {
        toValue: 1,
        duration: 1650,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      ...(isHeavyImpact
        ? [
            Animated.sequence([
              Animated.delay(140),
              Animated.timing(shake, { toValue: 1, duration: 55, useNativeDriver: true }),
              Animated.timing(shake, { toValue: -1, duration: 55, useNativeDriver: true }),
              Animated.timing(shake, { toValue: 0.7, duration: 55, useNativeDriver: true }),
              Animated.timing(shake, { toValue: -0.6, duration: 55, useNativeDriver: true }),
              Animated.timing(shake, { toValue: 0, duration: 70, useNativeDriver: true }),
            ]),
          ]
        : []),
    ]).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();

    const autoClose = liveTransparent ? setTimeout(onClose, 4400) : null;

    return () => {
      clearTimeout(h1);
      clearTimeout(h2);
      clearTimeout(h3);
      if (autoClose) clearTimeout(autoClose);
      loop.stop();
    };
  }, [entrance, floatAnim, gift.motion, gift.starsCost, liveTransparent, onClose, shake, shockwave1, shockwave2, smoke, sparks]);

  const heroTranslateX =
    gift.motion === 'car-drift'
      ? entrance.interpolate({ inputRange: [0, 0.7, 1], outputRange: [300, -18, 0] })
      : gift.motion === 'aerial-soar'
        ? entrance.interpolate({ inputRange: [0, 1], outputRange: [-210, 0] })
        : 0;

  const heroTranslateY =
    gift.motion === 'royal-descend'
      ? entrance.interpolate({ inputRange: [0, 1], outputRange: [-170, 0] })
      : gift.motion === 'aerial-soar'
        ? entrance.interpolate({ inputRange: [0, 1], outputRange: [130, 0] })
        : floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });

  const heroScale =
    gift.motion === 'beast-roar'
      ? entrance.interpolate({ inputRange: [0, 0.62, 0.84, 1], outputRange: [0.25, 1.32, 0.98, 1.08] })
      : entrance.interpolate({ inputRange: [0, 0.72, 1], outputRange: [0.35, 1.14, 1.02] });

  const heroRotate =
    gift.motion === 'aerial-soar'
      ? entrance.interpolate({ inputRange: [0, 1], outputRange: ['-18deg', '0deg'] })
      : gift.motion === 'car-drift'
        ? entrance.interpolate({ inputRange: [0, 0.7, 1], outputRange: ['-10deg', '4deg', '0deg'] })
        : '0deg';

  const shakeX = shake.interpolate({ inputRange: [-1, 1], outputRange: [-9, 9] });

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={[
          styles.burstBackdrop,
          liveTransparent && { backgroundColor: 'rgba(0,0,0,0.34)' },
        ]}
        onPress={onClose}
      >
        <Animated.View
          style={[
            styles.burstCard,
            liveTransparent && styles.burstCardLive,
            {
              borderColor: liveTransparent ? 'transparent' : 'rgba(255,255,255,0.16)',
              transform: [{ translateX: shakeX }],
            },
          ]}
        >
          {gift.motion === 'royal-descend' || gift.motion === 'beast-roar' ? (
            <LinearGradient
              colors={[`${gift.accentColor}52`, 'transparent']}
              style={styles.crownBeam}
              pointerEvents="none"
            />
          ) : null}

          {/* Drift Tire Smoke & Nitro Plumes for Supercars */}
          {gift.motion === 'car-drift'
            ? SMOKE_PUFFS.map((i) => (
                <Animated.View
                  key={i}
                  pointerEvents="none"
                  style={[
                    styles.driftSmokePuff,
                    {
                      right: 26 + i * 16,
                      top: 155 + (i % 2) * 14,
                      backgroundColor: i % 2 === 0 ? 'rgba(249,115,22,0.45)' : 'rgba(226,232,240,0.34)',
                      opacity: smoke.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0, 0.85, 0] }),
                      transform: [
                        { translateX: smoke.interpolate({ inputRange: [0, 1], outputRange: [0, 70 + i * 14] }) },
                        { translateY: smoke.interpolate({ inputRange: [0, 1], outputRange: [0, -26 - i * 5] }) },
                        { scale: smoke.interpolate({ inputRange: [0, 1], outputRange: [0.4, 2.2] }) },
                      ],
                    },
                  ]}
                />
              ))
            : null}

          {/* Dual Expanding Volumetric Shockwave Rings */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.shockwaveRing,
              {
                borderColor: gift.accentColor,
                opacity: shockwave1.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.9, 0] }),
                transform: [{ scale: shockwave1.interpolate({ inputRange: [0, 1], outputRange: [0.4, 2.8] }) }],
              },
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[
              styles.shockwaveRing,
              {
                borderColor: '#FFFFFF',
                opacity: shockwave2.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.65, 0] }),
                transform: [{ scale: shockwave2.interpolate({ inputRange: [0, 1], outputRange: [0.35, 3.1] }) }],
              },
            ]}
          />

          {/* 20 Multi-Layer Explosion Sparks */}
          {SPARK_ANGLES.map((angle, idx) => {
            const dist = 110 + (idx % 4) * 26;
            const tx = sparks.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(angle) * dist] });
            const ty = sparks.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(angle) * dist] });
            return (
              <Animated.View
                key={idx}
                pointerEvents="none"
                style={[
                  styles.sparkDot,
                  {
                    width: idx % 3 === 0 ? 9 : 6,
                    height: idx % 3 === 0 ? 9 : 6,
                    borderRadius: 5,
                    backgroundColor: idx % 3 === 0 ? '#FDE047' : idx % 2 === 0 ? gift.accentColor : '#FFFFFF',
                    opacity: sparks.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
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
                transform: [
                  { translateX: heroTranslateX },
                  { translateY: heroTranslateY },
                  { scale: heroScale },
                  { rotate: heroRotate },
                ],
              },
            ]}
          >
            <Image source={gift.source} style={styles.burstImg} contentFit="contain" autoplay />
          </Animated.View>

          <View style={[styles.burstTagPill, { backgroundColor: `${gift.accentColor}2E` }]}>
            <Text style={[styles.burstTag, { color: gift.accentColor }]}>{gift.burstTag}</Text>
          </View>

          <Text style={styles.burstTitle}>{gift.name}</Text>
          <Text style={styles.burstSubtitle}>{gift.subtitle}</Text>
          <Text style={styles.burstSub}>
            {isPreview
              ? `قيمة الهدية: ${gift.starsCost.toLocaleString('en-US')} ★`
              : `أُرسلت إلى ${targetName}${editionLabel ? ` · ${editionLabel}` : ''}`}
          </Text>

          {!liveTransparent ? (
            <Pressable onPress={onClose} style={styles.burstBtn}>
              <Text style={styles.burstBtnText}>{isPreview ? 'إغلاق المعاينة' : 'رائع'}</Text>
            </Pressable>
          ) : null}
        </Animated.View>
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
      isPreview={activeBurst.isPreview}
      liveTransparent={activeBurst.liveTransparent}
      onClose={closeBurst}
    />
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.62)', justifyContent: 'flex-end' },
  dismissZone: { flex: 1 },
  sheet: {
    maxHeight: '86%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 28,
  },
  handle: { width: 40, height: 4, borderRadius: 99, alignSelf: 'center', marginBottom: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  headerTitleCol: { flex: 1, paddingEnd: 12 },
  title: { fontSize: 17, fontWeight: '800' },
  subtitle: { fontSize: 11.5, marginTop: 2 },
  iconBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  balanceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, gap: 8 },
  balancePill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999 },
  balanceText: { fontSize: 12.5, fontWeight: '700' },
  previewPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  previewPillText: { fontSize: 12, fontWeight: '700' },
  searchInput: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    marginBottom: 8,
    textAlign: 'right',
  },
  filterScroll: { gap: 7, paddingVertical: 2 },
  filterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  filterLabel: { fontSize: 12, fontWeight: '700' },
  gridContent: { paddingBottom: 12, gap: 9 },
  gridRow: { gap: 9 },
  giftCard: { flex: 1, borderRadius: 16, padding: 7, alignItems: 'center' },
  floatingGiftStage: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  giftImg: { width: '100%', height: '100%' },
  giftName: { fontSize: 11.5, fontWeight: '700', marginTop: 5 },
  costRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 },
  costText: { fontSize: 11, fontWeight: '700' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, gap: 10 },
  selectedInfo: { flex: 1 },
  selectedName: { fontSize: 13.5, fontWeight: '700' },
  selectedMeta: { fontSize: 11.5, marginTop: 2 },
  sendBtn: { paddingHorizontal: 18, paddingVertical: 11, borderRadius: 999, minWidth: 128, alignItems: 'center' },
  sendBtnText: { fontSize: 13.5, fontWeight: '700' },
  burstBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.84)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  burstCard: {
    width: '100%',
    maxWidth: 356,
    borderRadius: 30,
    borderWidth: 1.2,
    backgroundColor: '#0A0A0C',
    padding: 26,
    alignItems: 'center',
    overflow: 'hidden',
  },
  burstCardLive: {
    backgroundColor: 'transparent',
    overflow: 'visible',
  },
  crownBeam: { position: 'absolute', top: 0, left: 60, right: 60, height: 240 },
  driftSmokePuff: { position: 'absolute', width: 44, height: 44, borderRadius: 22 },
  shockwaveRing: { position: 'absolute', top: 88, width: 120, height: 120, borderRadius: 60, borderWidth: 2.2 },
  sparkDot: { position: 'absolute', top: 140 },
  burstHeroFrame: { width: 228, height: 228, backgroundColor: 'transparent', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  burstImg: { width: '100%', height: '100%' },
  burstTagPill: { paddingHorizontal: 13, paddingVertical: 4, borderRadius: 999 },
  burstTag: { fontSize: 12, fontWeight: '800' },
  burstTitle: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', marginTop: 8, textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 8 },
  burstSubtitle: { fontSize: 12.5, color: 'rgba(255,255,255,0.8)', textAlign: 'center', marginTop: 4 },
  burstSub: { fontSize: 13, color: 'rgba(255,255,255,0.9)', fontWeight: '600', textAlign: 'center', marginTop: 8 },
  burstBtn: { marginTop: 20, paddingHorizontal: 36, paddingVertical: 11, borderRadius: 999, backgroundColor: '#FFFFFF' },
  burstBtnText: { fontSize: 14, fontWeight: '800', color: '#0A0A0A' },
});
