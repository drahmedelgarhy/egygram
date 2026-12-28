import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import {
  createHighlightNative,
  deleteStoryNative,
  fetchStoryViewersNative,
  sendStoryReplyNative,
  toggleStoryLikeNative,
  type MobileStory,
  type MobileStoryViewer,
} from '../services/egygramApi';
import {
  CloseIcon,
  EyeSmallIcon,
  GiftIcon,
  HeartIcon,
  SendIcon,
  ShareIcon,
  StarIcon,
} from './Icons';

interface StoryViewerModalProps {
  stories: MobileStory[];
  initialIndex: number | null;
  onClose: () => void;
  onSeen?: (storyId: string) => void;
  onStoryUpdated?: () => void;
}

const { width: SCREEN_W } = Dimensions.get('window');
const QUICK_REACTIONS = ['رائع!', 'مبدع', 'أحسنت', 'نار', 'ممتاز'];

const StoryViewerInner: React.FC<{
  stories: MobileStory[];
  initialIndex: number;
  onClose: () => void;
  onSeen?: (storyId: string) => void;
  onStoryUpdated?: () => void;
}> = ({ stories, initialIndex, onClose, onSeen, onStoryUpdated }) => {
  const insets = useSafeAreaInsets();
  const { userId, openGiftModal, showToast, colors } = useApp();

  const [index, setIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);

  const [likedMap, setLikedMap] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const s of stories) init[s.id] = Boolean(s.likedByMe);
    return init;
  });
  const [likesCountMap, setLikesCountMap] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const s of stories) init[s.id] = s.likesCount || 0;
    return init;
  });

  const [replyDraft, setReplyDraft] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const [viewersOpen, setViewersOpen] = useState(false);
  const [viewers, setViewers] = useState<MobileStoryViewer[]>([]);
  const [loadingViewers, setLoadingViewers] = useState(false);

  const [highlightModalOpen, setHighlightModalOpen] = useState(false);
  const [highlightTitle, setHighlightTitle] = useState('');
  const [savingHighlight, setSavingHighlight] = useState(false);

  const active = stories[index];
  const isOwner = Boolean(active && userId && active.authorUserId === userId);
  const isLiked = active ? Boolean(likedMap[active.id]) : false;
  const likesCount = active ? likesCountMap[active.id] || 0 : 0;

  useEffect(() => {
    if (!active) return;
    onSeen?.(active.id);

    const stepMs = 50;
    const totalMs = 6000;
    const timer = setInterval(() => {
      if (paused || viewersOpen || highlightModalOpen || replyDraft.length > 0) return;
      setProgress((prev) => {
        const next = prev + stepMs / totalMs;
        if (next >= 1) {
          if (index + 1 < stories.length) {
            setIndex((curr) => curr + 1);
            return 0;
          }
          onClose();
          return 1;
        }
        return next;
      });
    }, stepMs);

    return () => clearInterval(timer);
  }, [active, index, stories.length, onClose, onSeen, paused, viewersOpen, highlightModalOpen, replyDraft]);

  if (!active) return null;

  const goPrev = () => {
    if (index > 0) {
      setIndex(index - 1);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const goNext = () => {
    if (index + 1 < stories.length) {
      setIndex(index + 1);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const onToggleLike = async () => {
    if (!userId) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const next = !isLiked;
    setLikedMap((prev) => ({ ...prev, [active.id]: next }));
    setLikesCountMap((prev) => ({
      ...prev,
      [active.id]: Math.max(0, (prev[active.id] || 0) + (next ? 1 : -1)),
    }));
    await toggleStoryLikeNative(active.id, userId, !next);
  };

  const onSendReply = async (textOverride?: string) => {
    const body = (textOverride ?? replyDraft).trim();
    if (!userId || !body || sendingReply) return;
    setSendingReply(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      const res = await sendStoryReplyNative({
        storyId: active.id,
        storyAuthorUserId: active.authorUserId,
        storyAuthorHandle: active.authorHandle,
        senderId: userId,
        body,
      });
      if (res.error) {
        showToast(res.error);
      } else {
        setReplyDraft('');
        showToast('تم إرسال ردك على القصة');
      }
    } finally {
      setSendingReply(false);
    }
  };

  const onShareStory = async () => {
    setPaused(true);
    await Share.share({
      message: `شاهد قصة ${active.authorName} (@${active.authorHandle}) على إيجي غرام\nhttps://egygram.com/`,
    });
    setPaused(false);
  };

  const openViewers = async () => {
    setViewersOpen(true);
    setLoadingViewers(true);
    try {
      const list = await fetchStoryViewersNative(active.id);
      setViewers(list);
    } finally {
      setLoadingViewers(false);
    }
  };

  const saveToHighlight = async () => {
    if (!userId || !highlightTitle.trim() || savingHighlight) return;
    setSavingHighlight(true);
    try {
      const res = await createHighlightNative({
        userId,
        title: highlightTitle.trim(),
        coverUrl: active.mediaUrl,
        storyId: active.id,
        mediaUrl: active.mediaUrl,
        caption: active.caption,
      });
      if (res.error) {
        showToast(res.error);
      } else {
        setHighlightTitle('');
        setHighlightModalOpen(false);
        showToast('تمت إضافة القصة إلى أبرز القصص (Highlights) على ملفك!');
        onStoryUpdated?.();
      }
    } finally {
      setSavingHighlight(false);
    }
  };

  const onDelete = async () => {
    if (!isOwner) return;
    const res = await deleteStoryNative(active.id);
    if (res.error) {
      showToast(res.error);
    } else {
      showToast('تم حذف القصة');
      onStoryUpdated?.();
      onClose();
    }
  };

  return (
    <Modal visible animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <Image source={{ uri: active.mediaUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />

        {/* Top Progress + Author Bar */}
        <View style={[styles.topOverlay, { paddingTop: insets.top + 10 }]}>
          <View style={styles.progressTrackRow}>
            {stories.map((st, idx) => (
              <View key={st.id} style={styles.progressBg}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width:
                        idx < index
                          ? '100%'
                          : idx === index
                            ? `${Math.min(100, Math.round(progress * 100))}%`
                            : '0%',
                    },
                  ]}
                />
              </View>
            ))}
          </View>

          <View style={styles.authorRow}>
            <View style={styles.authorInfo}>
              {active.authorAvatar ? (
                <Image source={{ uri: active.authorAvatar }} style={styles.avatar} contentFit="cover" />
              ) : (
                <View style={[styles.avatar, styles.avatarFallback]}>
                  <Text style={styles.avatarInitial}>{active.authorName.slice(0, 1)}</Text>
                </View>
              )}
              <View>
                <View style={styles.nameBadgeRow}>
                  <Text style={styles.authorName}>{active.authorName}</Text>
                  {active.audience === 'close_friends' ? (
                    <View style={styles.cfBadge}>
                      <Text style={styles.cfBadgeText}>أصدقاء مقربون</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.timeAgo}>
                  @{active.authorHandle} · {active.timeAgo}
                </Text>
              </View>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={10}>
              <CloseIcon size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Tap Zones + Hold to Pause */}
        <View style={styles.tapZones}>
          <Pressable
            style={{ width: SCREEN_W * 0.35, height: '100%' }}
            onPress={goPrev}
            onPressIn={() => setPaused(true)}
            onPressOut={() => setPaused(false)}
          />
          <Pressable
            style={{ width: SCREEN_W * 0.65, height: '100%' }}
            onPress={goNext}
            onPressIn={() => setPaused(true)}
            onPressOut={() => setPaused(false)}
          />
        </View>

        {/* Bottom Caption & Full Interactive Controls */}
        <View style={[styles.bottomOverlay, { paddingBottom: Math.max(insets.bottom, 14) + 8 }]}>
          {active.caption ? <Text style={styles.captionText}>{active.caption}</Text> : null}

          {!isOwner ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickRow}
            >
              {QUICK_REACTIONS.map((label) => (
                <Pressable
                  key={label}
                  onPress={() => void onSendReply(label)}
                  style={styles.quickPill}
                >
                  <Text style={styles.quickPillText}>{label}</Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : null}

          {isOwner ? (
            <View style={styles.ownerBar}>
              <Pressable onPress={() => void openViewers()} style={styles.ownerStatBtn}>
                <EyeSmallIcon size={16} color="#FFFFFF" />
                <Text style={styles.ownerStatText}>
                  المشاهدات ({active.viewsCount || 0}) · الإعجابات ({likesCount})
                </Text>
              </Pressable>

              <View style={styles.ownerActions}>
                <Pressable
                  onPress={() => setHighlightModalOpen(true)}
                  style={styles.ownerChip}
                >
                  <StarIcon size={14} color="#F5B82E" />
                  <Text style={styles.ownerChipText}>حفظ في أبرز القصص</Text>
                </Pressable>
                <Pressable onPress={() => void onShareStory()} style={styles.circleBtn}>
                  <ShareIcon size={18} color="#FFFFFF" />
                </Pressable>
                <Pressable onPress={() => void onDelete()} style={styles.deleteChip}>
                  <Text style={styles.deleteChipText}>حذف</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={styles.replyRow}>
              <TextInput
                value={replyDraft}
                onChangeText={setReplyDraft}
                placeholder="أرسل رداً على القصة..."
                placeholderTextColor="rgba(255,255,255,0.65)"
                style={styles.replyInput}
              />
              {replyDraft.trim().length > 0 ? (
                <Pressable
                  onPress={() => void onSendReply()}
                  disabled={sendingReply}
                  style={styles.sendCircle}
                >
                  {sendingReply ? (
                    <ActivityIndicator size="small" color="#000000" />
                  ) : (
                    <SendIcon size={17} color="#000000" />
                  )}
                </Pressable>
              ) : (
                <>
                  <Pressable onPress={() => void onToggleLike()} style={styles.circleBtn}>
                    <HeartIcon size={22} color="#FFFFFF" active={isLiked} />
                    {likesCount > 0 ? <Text style={styles.miniCount}>{likesCount}</Text> : null}
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      onClose();
                      openGiftModal({
                        targetName: active.authorName,
                        recipientUserId: active.authorUserId,
                      });
                    }}
                    style={styles.circleBtn}
                  >
                    <GiftIcon size={21} color="#FFFFFF" />
                  </Pressable>
                  <Pressable onPress={() => void onShareStory()} style={styles.circleBtn}>
                    <ShareIcon size={20} color="#FFFFFF" />
                  </Pressable>
                </>
              )}
            </View>
          )}
        </View>

        {/* Story Viewers Sheet (Owner Only) */}
        <Modal
          visible={viewersOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setViewersOpen(false)}
        >
          <View style={styles.sheetBackdrop}>
            <Pressable style={{ flex: 1 }} onPress={() => setViewersOpen(false)} />
            <View style={[styles.sheet, { backgroundColor: colors.bgSurface }]}>
              <View style={styles.sheetHeader}>
                <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>
                  مشاهدو القصة ({viewers.length})
                </Text>
                <Pressable onPress={() => setViewersOpen(false)}>
                  <CloseIcon size={20} color={colors.textPrimary} />
                </Pressable>
              </View>
              {loadingViewers ? (
                <ActivityIndicator style={{ marginVertical: 24 }} color={colors.textPrimary} />
              ) : viewers.length === 0 ? (
                <Text style={[styles.emptySheet, { color: colors.textSecondary }]}>
                  لم يشاهد قصتك أحد بعد
                </Text>
              ) : (
                <ScrollView style={{ maxHeight: 320 }}>
                  {viewers.map((v) => (
                    <View
                      key={v.userId}
                      style={[styles.viewerRow, { borderBottomColor: colors.borderSubtle }]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.viewerName, { color: colors.textPrimary }]}>
                          {v.fullName}
                        </Text>
                        <Text style={{ color: colors.textMuted, fontSize: 12 }}>@{v.handle}</Text>
                      </View>
                      {v.liked ? <HeartIcon size={18} color="#ED4956" active /> : null}
                    </View>
                  ))}
                </ScrollView>
              )}
            </View>
          </View>
        </Modal>

        {/* Add to Highlights Modal */}
        <Modal
          visible={highlightModalOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setHighlightModalOpen(false)}
        >
          <View style={styles.sheetBackdrop}>
            <Pressable style={{ flex: 1 }} onPress={() => setHighlightModalOpen(false)} />
            <View style={[styles.sheet, { backgroundColor: colors.bgSurface }]}>
              <View style={styles.sheetHeader}>
                <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>
                  إضافة إلى أبرز القصص (Highlights)
                </Text>
                <Pressable onPress={() => setHighlightModalOpen(false)}>
                  <CloseIcon size={20} color={colors.textPrimary} />
                </Pressable>
              </View>
              <TextInput
                value={highlightTitle}
                onChangeText={setHighlightTitle}
                maxLength={24}
                placeholder="مثال: سفرياتي / أعمالي / لحظات"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.hlInput,
                  { backgroundColor: colors.bgElevated, color: colors.textPrimary },
                ]}
              />
              <Pressable
                onPress={() => void saveToHighlight()}
                disabled={savingHighlight}
                style={[styles.hlSaveBtn, { backgroundColor: colors.textPrimary }]}
              >
                {savingHighlight ? (
                  <ActivityIndicator color={colors.bgSurface} />
                ) : (
                  <Text style={{ color: colors.bgSurface, fontWeight: '700', fontSize: 14.5 }}>
                    حفظ على البروفايل
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export const StoryViewerModal: React.FC<StoryViewerModalProps> = ({
  stories,
  initialIndex,
  onClose,
  onSeen,
  onStoryUpdated,
}) => {
  if (initialIndex === null) return null;
  return (
    <StoryViewerInner
      key={initialIndex}
      stories={stories}
      initialIndex={initialIndex}
      onClose={onClose}
      onSeen={onSeen}
      onStoryUpdated={onStoryUpdated}
    />
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 14,
    zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.3)',
    paddingBottom: 12,
  },
  progressTrackRow: { flexDirection: 'row', gap: 4, marginBottom: 12 },
  progressBg: {
    flex: 1,
    height: 2.5,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.32)',
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: '#FFFFFF' },
  authorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  authorInfo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 36, height: 36, borderRadius: 18 },
  avatarFallback: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  nameBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  authorName: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  cfBadge: {
    backgroundColor: '#16A34A',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  cfBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  timeAgo: { color: 'rgba(255,255,255,0.78)', fontSize: 11.5 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0,0,0,0.42)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tapZones: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'row',
    zIndex: 5,
  },
  bottomOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 14,
    paddingTop: 14,
    backgroundColor: 'rgba(0,0,0,0.52)',
    zIndex: 12,
    gap: 10,
  },
  captionText: { color: '#FFFFFF', fontSize: 14.5, lineHeight: 21, textAlign: 'center' },
  quickRow: { gap: 8, paddingVertical: 2 },
  quickPill: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderColor: 'rgba(255,255,255,0.28)',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  quickPillText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  replyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  replyInput: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    paddingHorizontal: 16,
    color: '#FFFFFF',
    fontSize: 14,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  circleBtn: {
    height: 42,
    minWidth: 42,
    paddingHorizontal: 8,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.16)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  miniCount: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  sendCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ownerBar: { gap: 10 },
  ownerStatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingVertical: 9,
    borderRadius: 12,
  },
  ownerStatText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  ownerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ownerChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingVertical: 10,
    borderRadius: 12,
  },
  ownerChipText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  deleteChip: {
    backgroundColor: 'rgba(239,68,68,0.85)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  deleteChipText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, paddingBottom: 32, gap: 12 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { fontSize: 16.5, fontWeight: '800' },
  emptySheet: { textAlign: 'center', paddingVertical: 24, fontSize: 13.5 },
  viewerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  viewerName: { fontSize: 14, fontWeight: '700' },
  hlInput: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  hlSaveBtn: { borderRadius: 14, paddingVertical: 13, alignItems: 'center' },
});
