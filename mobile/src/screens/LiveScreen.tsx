import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { useApp } from '../context/AppContext';
import {
  NATIVE_FEATURED_GIFT_IDS,
  NATIVE_GIFT_CATALOG,
  NATIVE_GIFT_CATEGORIES,
  getNativeGiftById,
  type NativeGiftFilterTab,
  type NativeGiftItem,
} from '../data/gifts';
import {
  endLiveStreamNative,
  fetchActiveLiveStreamsNative,
  fetchLiveMessagesNative,
  likeLiveStreamNative,
  sendLiveChatNative,
  sendLiveGiftNative,
  startLiveStreamNative,
  subscribeLiveRoomNative,
  type MobileLiveMessage,
  type MobileLiveStream,
} from '../services/liveService';
import {
  CloseIcon,
  HeartIcon,
  StarIcon,
  VerifiedBadge,
} from '../components/Icons';

const LIVE_CATEGORIES = ['عام', 'تحديات PK', 'موسيقى', 'دردشة', 'ألعاب', 'تقنية'];

export const LiveScreen: React.FC = () => {
  const navigation = useNavigation();
  const {
    colors,
    userId,
    workspace,
    activeIdentity,
    refreshWorkspace,
    triggerBurst,
    showToast,
  } = useApp();

  const [permission, requestPermission] = useCameraPermissions();
  const [streams, setStreams] = useState<MobileLiveStream[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeRoom, setActiveRoom] = useState<MobileLiveStream | null>(null);
  const [isHosting, setIsHosting] = useState(false);
  const [facing, setFacing] = useState<'front' | 'back'>('front');

  // Go Live composer
  const [setupOpen, setSetupOpen] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [categoryDraft, setCategoryDraft] = useState('عام');
  const [starting, setStarting] = useState(false);

  // Room chat & 66-gift tray
  const [messages, setMessages] = useState<MobileLiveMessage[]>([]);
  const [chatDraft, setChatDraft] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [trayOpen, setTrayOpen] = useState(false);
  const [giftFilter, setGiftFilter] = useState<NativeGiftFilterTab>('featured');
  const [lastCombo, setLastCombo] = useState<{ gift: NativeGiftItem; combo: number } | null>(null);
  const comboTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const starsBalance = workspace?.starsBalance ?? 0;

  const spotlightGifts = useMemo(
    () =>
      [
        'gift-mythic-phoenix',
        'gift-royal-emerald',
        'gift-imperial-palace',
        'gift-lamborghini-svj',
        'gift-ferrari-gt',
        'gift-golden-lion',
        'gift-pharaoh-chariot',
        'gift-arabian-horse',
        'gift-golden-dragon',
        'gift-space-rocket',
      ]
        .map((id) => NATIVE_GIFT_CATALOG.find((g) => g.id === id))
        .filter((g): g is NativeGiftItem => Boolean(g)),
    []
  );

  const filteredGifts = useMemo(() => {
    if (giftFilter === 'featured') {
      return NATIVE_GIFT_CATALOG.filter((g) => NATIVE_FEATURED_GIFT_IDS.has(g.id));
    }
    if (giftFilter === 'all') return NATIVE_GIFT_CATALOG;
    return NATIVE_GIFT_CATALOG.filter((g) => g.category === giftFilter);
  }, [giftFilter]);

  const loadStreams = useCallback(async () => {
    setLoading(true);
    const list = await fetchActiveLiveStreamsNative();
    setStreams(list);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadStreams();
  }, [loadStreams]);

  useEffect(() => {
    return () => {
      if (comboTimerRef.current) clearTimeout(comboTimerRef.current);
    };
  }, []);

  // Realtime chat & incoming gift explosion listener
  useEffect(() => {
    if (!activeRoom) return;
    let alive = true;
    void fetchLiveMessagesNative(activeRoom.id).then((rows) => {
      if (alive) setMessages(rows);
    });

    const unsub = subscribeLiveRoomNative(activeRoom.id, {
      onMessage: (msg) => {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev.slice(-49), msg]));
        if (msg.messageType === 'gift' && msg.giftId && msg.senderId !== userId) {
          const gift = getNativeGiftById(msg.giftId);
          triggerBurst({
            gift,
            targetName: activeRoom.hostName,
            editionLabel: `من ${msg.senderName}${msg.comboCount > 1 ? ` ×${msg.comboCount}` : ''}`,
            liveTransparent: true,
          });
        }
      },
      onStreamUpdate: (updated) => {
        setActiveRoom((curr) => (curr && curr.id === updated.id ? updated : curr));
      },
    });

    return () => {
      alive = false;
      unsub();
    };
  }, [activeRoom, triggerBurst, userId]);

  const handleStartLive = async () => {
    if (!userId || !activeIdentity || starting) return;
    if (!permission?.granted) {
      await requestPermission();
    }
    setStarting(true);
    try {
      const res = await startLiveStreamNative({
        hostId: userId,
        hostName: activeIdentity.name,
        hostHandle: activeIdentity.handle,
        hostAvatar: activeIdentity.avatarUrl,
        hostVerified: activeIdentity.verified,
        title: titleDraft.trim() || `بث مباشر مع ${activeIdentity.name}`,
        category: categoryDraft,
      });
      if (res.error || !res.stream) {
        showToast(res.error || 'تعذر بدء البث المباشر');
        return;
      }
      setStreams((prev) => [res.stream!, ...prev]);
      setActiveRoom(res.stream);
      setIsHosting(true);
      setSetupOpen(false);
      setTitleDraft('');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } finally {
      setStarting(false);
    }
  };

  const handleLeaveRoom = async () => {
    const closing = activeRoom;
    setActiveRoom(null);
    setTrayOpen(false);
    if (isHosting && closing) {
      await endLiveStreamNative(closing.id);
      setStreams((prev) => prev.filter((s) => s.id !== closing.id));
    }
    setIsHosting(false);
  };

  const handleSendChat = async () => {
    const clean = chatDraft.trim();
    if (!clean || !activeRoom || !userId || !activeIdentity || sendingChat) return;
    setSendingChat(true);
    setChatDraft('');
    try {
      const res = await sendLiveChatNative({
        streamId: activeRoom.id,
        senderId: userId,
        senderName: activeIdentity.name,
        senderAvatar: activeIdentity.avatarUrl,
        body: clean,
      });
      if (res.message) {
        setMessages((prev) =>
          prev.some((m) => m.id === res.message!.id) ? prev : [...prev.slice(-49), res.message!]
        );
      }
    } finally {
      setSendingChat(false);
    }
  };

  const handleSendGiftInLive = async (gift: NativeGiftItem, previewOnly = false) => {
    if (!activeRoom) return;
    const nextCombo = lastCombo && lastCombo.gift.id === gift.id ? lastCombo.combo + 1 : 1;

    if (!previewOnly) {
      if (starsBalance < gift.starsCost) {
        showToast(`رصيدك لا يكفي (${gift.starsCost} ★) — تم تشغيل معاينة الانفجار 3D`);
        previewOnly = true;
      } else {
        const res = await sendLiveGiftNative({
          streamId: activeRoom.id,
          giftId: gift.id,
          comboCount: nextCombo,
        });
        if (!res.ok) {
          showToast(res.error || 'تعذر إرسال الهدية');
          return;
        }
        if (typeof res.totalStarsEarned === 'number') {
          setActiveRoom((curr) => (curr ? { ...curr, totalStarsEarned: res.totalStarsEarned! } : curr));
        }
        void refreshWorkspace();
      }
    }

    setLastCombo({ gift, combo: nextCombo });
    if (comboTimerRef.current) clearTimeout(comboTimerRef.current);
    comboTimerRef.current = setTimeout(() => setLastCombo(null), 6500);

    setTrayOpen(false);
    triggerBurst({
      gift,
      targetName: activeRoom.hostName,
      editionLabel: nextCombo > 1 ? `كومبو ×${nextCombo}` : undefined,
      isPreview: previewOnly,
      liveTransparent: true,
    });
  };

  // ==================== FULL-SCREEN NATIVE LIVE CAMERA ROOM ====================
  if (activeRoom) {
    return (
      <View style={styles.roomRoot}>
        {isHosting && permission?.granted ? (
          <CameraView style={StyleSheet.absoluteFill} facing={facing} />
        ) : (
          <View style={styles.viewerBg}>
            {activeRoom.hostAvatar ? (
              <Image
                source={{ uri: activeRoom.hostAvatar }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                blurRadius={26}
              />
            ) : null}
            <View style={styles.viewerCenter}>
              {activeRoom.hostAvatar ? (
                <Image source={{ uri: activeRoom.hostAvatar }} style={styles.viewerHostAvatar} contentFit="cover" />
              ) : null}
              <Text style={styles.viewerHostName}>{activeRoom.hostName}</Text>
              <Text style={styles.viewerRoomTitle}>{activeRoom.title}</Text>
            </View>
          </View>
        )}

        <LinearGradient
          colors={['rgba(0,0,0,0.68)', 'transparent', 'rgba(0,0,0,0.84)']}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        <SafeAreaView style={styles.roomOverlay} edges={['top', 'bottom']}>
          {/* Top HUD */}
          <View style={styles.roomTopBar}>
            <View style={styles.hostPill}>
              {activeRoom.hostAvatar ? (
                <Image source={{ uri: activeRoom.hostAvatar }} style={styles.hostMiniAvatar} contentFit="cover" />
              ) : null}
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Text style={styles.hostPillName} numberOfLines={1}>
                    {activeRoom.hostName}
                  </Text>
                  {activeRoom.hostVerified ? <VerifiedBadge size={12} /> : null}
                </View>
                <Text style={styles.hostPillStats}>
                  ★ {activeRoom.totalStarsEarned.toLocaleString('en-US')} · ♥ {activeRoom.likesCount}
                </Text>
              </View>
              <View style={styles.liveTag}>
                <Text style={styles.liveTagText}>LIVE</Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {isHosting ? (
                <Pressable
                  onPress={() => setFacing((f) => (f === 'front' ? 'back' : 'front'))}
                  style={styles.glassIconBtn}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800' }}>↻</Text>
                </Pressable>
              ) : null}
              <Pressable onPress={() => void handleLeaveRoom()} style={styles.glassIconBtn}>
                <CloseIcon size={18} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>

          {/* Bottom Chat + 1-Tap Supercar/Lion VFX Strip + Controls */}
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.roomBottom}
          >
            <ScrollView
              style={styles.chatBox}
              contentContainerStyle={{ gap: 6, paddingBottom: 4 }}
              showsVerticalScrollIndicator={false}
            >
              {messages.map((m) => (
                <View
                  key={m.id}
                  style={[
                    styles.chatBubble,
                    m.messageType === 'gift' && styles.chatBubbleGift,
                  ]}
                >
                  <Text style={styles.chatText}>
                    <Text style={{ fontWeight: '800' }}>{m.senderName}: </Text>
                    {m.body}
                  </Text>
                </View>
              ))}
            </ScrollView>

            {/* Quick 1-Tap Explosion Bar (Lamborghini / Ferrari / Lion / Dragon / Galaxy) */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 7, paddingVertical: 6 }}
              style={{ flexGrow: 0 }}
            >
              {spotlightGifts.map((g) => (
                <Pressable
                  key={g.id}
                  onPress={() => void handleSendGiftInLive(g, starsBalance < g.starsCost)}
                  style={styles.quickVfxChip}
                >
                  <Image source={g.source} style={{ width: 26, height: 26 }} contentFit="contain" autoplay />
                  <Text style={styles.quickVfxText}>{g.name}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.bottomActionsRow}>
              <TextInput
                value={chatDraft}
                onChangeText={setChatDraft}
                placeholder="أضف تعليقاً في البث..."
                placeholderTextColor="rgba(255,255,255,0.7)"
                onSubmitEditing={() => void handleSendChat()}
                returnKeyType="send"
                style={styles.chatInput}
              />

              {lastCombo ? (
                <Pressable
                  onPress={() => void handleSendGiftInLive(lastCombo.gift, starsBalance < lastCombo.gift.starsCost)}
                  style={styles.comboBtn}
                >
                  <Text style={styles.comboBtnText}>×{lastCombo.combo + 1}</Text>
                </Pressable>
              ) : null}

              <Pressable
                onPress={() => {
                  void Haptics.selectionAsync();
                  setTrayOpen(true);
                }}
                style={[styles.circleAction, { backgroundColor: '#1877F2' }]}
              >
                <StarIcon size={20} color="#FFFFFF" />
              </Pressable>

              <Pressable
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setActiveRoom((c) => (c ? { ...c, likesCount: c.likesCount + 1 } : c));
                  void likeLiveStreamNative(activeRoom.id, 1);
                }}
                style={styles.circleAction}
              >
                <HeartIcon size={20} color="#FF3040" active />
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>

        {/* Live 66-Gift Slide-up Sheet */}
        <Modal visible={trayOpen} transparent animationType="slide" onRequestClose={() => setTrayOpen(false)}>
          <View style={styles.trayBackdrop}>
            <Pressable style={{ flex: 1 }} onPress={() => setTrayOpen(false)} />
            <View style={styles.traySheet}>
              <View style={styles.trayHeader}>
                <Text style={styles.trayTitle}>
                  هدايا البث المباشر (71 هدية 3D) · ★ {starsBalance.toLocaleString('en-US')}
                </Text>
                <Pressable onPress={() => setTrayOpen(false)} style={styles.glassIconBtn}>
                  <CloseIcon size={16} color="#FFFFFF" />
                </Pressable>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 7, paddingBottom: 10 }}
                style={{ flexGrow: 0 }}
              >
                {NATIVE_GIFT_CATEGORIES.map((tab) => {
                  const active = giftFilter === tab.id;
                  return (
                    <Pressable
                      key={tab.id}
                      onPress={() => setGiftFilter(tab.id)}
                      style={[
                        styles.catChip,
                        { backgroundColor: active ? '#FFFFFF' : 'rgba(255,255,255,0.12)' },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#0A0A0A' : '#FFFFFF' }}>
                        {tab.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <FlatList
                data={filteredGifts}
                keyExtractor={(item) => item.id}
                numColumns={4}
                columnWrapperStyle={{ gap: 8 }}
                contentContainerStyle={{ gap: 8, paddingBottom: 20 }}
                renderItem={({ item }) => (
                  <Pressable
                    onPress={() => void handleSendGiftInLive(item, starsBalance < item.starsCost)}
                    style={styles.trayGiftTile}
                  >
                    <Image source={item.source} style={styles.trayGiftImg} contentFit="contain" autoplay />
                    <Text style={styles.trayGiftName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.trayGiftCost}>
                      ★ {item.starsCost.toLocaleString('en-US')}
                    </Text>
                  </Pressable>
                )}
              />
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  // ==================== EGYGRAM LIVE LOBBY ====================
  return (
    <SafeAreaView style={[styles.lobbyRoot, { backgroundColor: colors.bgPage }]} edges={['top', 'bottom']}>
      <View style={[styles.lobbyHeader, { borderBottomColor: colors.borderSubtle }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.lobbyBackBtn}>
          <CloseIcon size={20} color={colors.textPrimary} />
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={styles.liveTag}>
            <Text style={styles.liveTagText}>LIVE</Text>
          </View>
          <Text style={[styles.lobbyTitle, { color: colors.textPrimary }]}>إيجي غرام لايف</Text>
        </View>
        <Pressable onPress={() => setSetupOpen(true)} style={styles.goLivePill}>
          <Text style={styles.goLivePillText}>ابدأ بث</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        {/* 1-Tap 3D Explosion Demo Showcase */}
        <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            جرّب دخول السيارات والأسد والانفجارات 3D
          </Text>
          <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
            اضغط على أي تحفة لمشاهدة حركة الدخول والانفجارات والاهتزاز فوق الشاشة:
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, marginTop: 12 }}>
            {spotlightGifts.map((g) => (
              <Pressable
                key={g.id}
                onPress={() =>
                  triggerBurst({
                    gift: g,
                    targetName: activeIdentity?.name || 'إيجي غرام',
                    isPreview: true,
                  })
                }
                style={[styles.demoGiftCard, { backgroundColor: colors.bgElevated, borderColor: colors.borderSubtle }]}
              >
                <Image source={g.source} style={{ width: 72, height: 72 }} contentFit="contain" autoplay />
                <Text style={[styles.demoGiftName, { color: colors.textPrimary }]} numberOfLines={1}>
                  {g.name}
                </Text>
                <Text style={[styles.demoGiftCost, { color: colors.textSecondary }]}>
                  ★ {g.starsCost.toLocaleString('en-US')}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* Active Live Rooms */}
        <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              الغرف المباشرة الآن ({streams.length})
            </Text>
            <Pressable onPress={() => void loadStreams()}>
              <Text style={{ color: colors.accentBlue, fontSize: 13, fontWeight: '700' }}>تحديث</Text>
            </Pressable>
          </View>

          {loading ? (
            <ActivityIndicator size="small" color={colors.textPrimary} style={{ marginVertical: 20 }} />
          ) : streams.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: 22, gap: 10 }}>
              <Text style={[styles.cardSub, { color: colors.textSecondary, textAlign: 'center' }]}>
                لا توجد بثوث نشطة حالياً — افتح بثك المباشر الآن وجرّب الهدايا 3D فوق الكاميرا الحية!
              </Text>
              <Pressable onPress={() => setSetupOpen(true)} style={styles.bigGoLiveBtn}>
                <Text style={styles.bigGoLiveText}>ابدأ بث مباشر الآن</Text>
              </Pressable>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              {streams.map((st) => (
                <Pressable
                  key={st.id}
                  onPress={() => {
                    setIsHosting(st.hostId === userId);
                    setActiveRoom(st);
                  }}
                  style={[styles.streamRow, { backgroundColor: colors.bgElevated, borderColor: colors.borderSubtle }]}
                >
                  <View style={styles.liveTag}>
                    <Text style={styles.liveTagText}>LIVE</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.streamTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                      {st.title}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      {st.hostName} · {st.category} · ★ {st.totalStarsEarned}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Go Live Setup Sheet */}
      <Modal visible={setupOpen} transparent animationType="slide" onRequestClose={() => setSetupOpen(false)}>
        <View style={styles.trayBackdrop}>
          <Pressable style={{ flex: 1 }} onPress={() => setSetupOpen(false)} />
          <View style={[styles.setupSheet, { backgroundColor: colors.bgSurface }]}>
            <Text style={[styles.cardTitle, { color: colors.textPrimary, marginBottom: 12 }]}>
              إعداد البث المباشر (Egygram LIVE)
            </Text>
            <TextInput
              value={titleDraft}
              onChangeText={setTitleDraft}
              placeholder="عنوان البث المباشر..."
              placeholderTextColor={colors.textMuted}
              style={[
                styles.setupInput,
                { backgroundColor: colors.bgElevated, color: colors.textPrimary, borderColor: colors.borderSubtle },
              ]}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7, marginVertical: 12 }}>
              {LIVE_CATEGORIES.map((c) => {
                const active = categoryDraft === c;
                return (
                  <Pressable
                    key={c}
                    onPress={() => setCategoryDraft(c)}
                    style={[
                      styles.catChip,
                      { backgroundColor: active ? colors.textPrimary : colors.bgElevated },
                    ]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: active ? colors.bgSurface : colors.textSecondary }}>
                      {c}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Pressable
              onPress={() => void handleStartLive()}
              disabled={starting}
              style={[styles.bigGoLiveBtn, { width: '100%' }]}
            >
              {starting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.bigGoLiveText}>انطلاق البث المباشر (Go Live)</Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  lobbyRoot: { flex: 1 },
  lobbyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  lobbyBackBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  lobbyTitle: { fontSize: 17, fontWeight: '800' },
  goLivePill: { backgroundColor: '#FF3040', paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999 },
  goLivePillText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },
  card: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: 14 },
  cardTitle: { fontSize: 15.5, fontWeight: '800' },
  cardSub: { fontSize: 12.5, marginTop: 4, lineHeight: 19 },
  demoGiftCard: { width: 104, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 8, alignItems: 'center', gap: 4 },
  demoGiftName: { fontSize: 12, fontWeight: '700' },
  demoGiftCost: { fontSize: 11, fontWeight: '700' },
  bigGoLiveBtn: { backgroundColor: '#FF3040', borderRadius: 999, paddingHorizontal: 26, paddingVertical: 12, alignItems: 'center' },
  bigGoLiveText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  streamRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth },
  streamTitle: { fontSize: 14, fontWeight: '700' },
  liveTag: { backgroundColor: '#FF3040', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  liveTagText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  roomRoot: { flex: 1, backgroundColor: '#070709' },
  viewerBg: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  viewerCenter: { alignItems: 'center', padding: 24 },
  viewerHostAvatar: { width: 92, height: 92, borderRadius: 46, borderWidth: 3, borderColor: '#FF3040' },
  viewerHostName: { color: '#FFFFFF', fontSize: 19, fontWeight: '800', marginTop: 12 },
  viewerRoomTitle: { color: 'rgba(255,255,255,0.82)', fontSize: 13.5, marginTop: 4 },
  roomOverlay: { flex: 1, justifyContent: 'space-between', paddingHorizontal: 12 },
  roomTopBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 6, gap: 8 },
  hostPill: {
    flex: 1,
    maxWidth: '72%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.52)',
  },
  hostMiniAvatar: { width: 32, height: 32, borderRadius: 16 },
  hostPillName: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },
  hostPillStats: { color: 'rgba(255,255,255,0.8)', fontSize: 10.5 },
  glassIconBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.52)', alignItems: 'center', justifyContent: 'center' },
  roomBottom: { gap: 6, paddingBottom: 8 },
  chatBox: { maxHeight: 165 },
  chatBubble: { alignSelf: 'flex-start', backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5, maxWidth: '88%' },
  chatBubbleGift: { backgroundColor: 'rgba(24,119,242,0.72)' },
  chatText: { color: '#FFFFFF', fontSize: 12.5, lineHeight: 18 },
  quickVfxChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0,0,0,0.56)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  quickVfxText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' },
  bottomActionsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chatInput: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.26)',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
    color: '#FFFFFF',
    fontSize: 13,
    textAlign: 'right',
  },
  comboBtn: { backgroundColor: 'rgba(253,224,71,0.24)', borderWidth: 1.5, borderColor: '#FDE047', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 9 },
  comboBtnText: { color: '#FDE047', fontWeight: '900', fontSize: 13 },
  circleAction: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
  trayBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.58)', justifyContent: 'flex-end' },
  traySheet: { maxHeight: '72%', backgroundColor: '#101014', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 14 },
  trayHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  trayTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  catChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  trayGiftTile: { flex: 1, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 14, padding: 6, alignItems: 'center', gap: 3 },
  trayGiftImg: { width: 52, height: 52 },
  trayGiftName: { color: '#FFFFFF', fontSize: 10.5, fontWeight: '700' },
  trayGiftCost: { color: '#FDE047', fontSize: 10, fontWeight: '800' },
  setupSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, paddingBottom: 32 },
  setupInput: { borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, textAlign: 'right' },
});
