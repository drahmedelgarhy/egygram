import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useVideoPlayer, VideoView } from 'expo-video';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import {
  CameraIcon,
  CommentIcon,
  HeartIcon,
  MusicNoteIcon,
  RepostIcon,
  StarIcon,
  VerifiedBadge,
  VolumeIcon,
} from '../components/Icons';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { fetchReels, type MobileReel } from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

const { height: WINDOW_H } = Dimensions.get('window');

type ReelsScope = 'for_you' | 'following' | 'nearby';

interface ReelItemCardProps {
  reel: MobileReel;
  itemHeight: number;
  isActive: boolean;
  muted: boolean;
  followingAuthor: boolean;
  onToggleMute: () => void;
  onToggleLike: (reel: MobileReel) => void;
  onToggleFollow: (authorId: string) => void;
  onOpenGift: (reel: MobileReel) => void;
  onOpenPromote: (reel: MobileReel) => void;
  onToast: (msg: string) => void;
}

const ReelItemCard: React.FC<ReelItemCardProps> = ({
  reel,
  itemHeight,
  isActive,
  muted,
  followingAuthor,
  onToggleMute,
  onToggleLike,
  onToggleFollow,
  onOpenGift,
  onOpenPromote,
  onToast,
}) => {
  const insets = useSafeAreaInsets();
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0.35);

  const player = useVideoPlayer(reel.videoUrl || '', (p) => {
    p.loop = true;
    p.muted = muted;
  });

  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);

  useEffect(() => {
    if (!reel.videoUrl) return;
    if (isActive && !paused) {
      player.play();
    } else {
      player.pause();
    }
  }, [isActive, paused, player, reel.videoUrl]);

  useEffect(() => {
    if (!isActive || paused || !reel.videoUrl) return;
    const timer = setInterval(() => {
      const dur = player.duration || 0;
      const cur = player.currentTime || 0;
      if (dur > 0) {
        setProgress(Math.min(1, Math.max(0.05, cur / dur)));
      }
    }, 350);
    return () => clearInterval(timer);
  }, [isActive, paused, player, reel.videoUrl]);

  const onShare = async () => {
    await Share.share({
      message: `${reel.title || reel.caption}\nشاهد الريلز على إيجي غرام: https://egygram.com/`,
    });
  };

  const dockClearance = Math.max(insets.bottom, 12) + 88;
  const scrubBottom = Math.max(insets.bottom, 12) + 74;

  return (
    <View style={[styles.reelPage, { height: itemHeight }]}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={() => setPaused((p) => !p)}
      >
        {reel.videoUrl ? (
          <VideoView
            player={player}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            nativeControls={false}
          />
        ) : (
          <Image
            source={{ uri: reel.posterUrl }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
        )}
      </Pressable>

      {/* Subtle cinema gradient for crisp text contrast */}
      <LinearGradient
        colors={['rgba(0,0,0,0.52)', 'transparent', 'transparent', 'rgba(0,0,0,0.84)']}
        locations={[0, 0.28, 0.58, 1]}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      />

      {/* Mute Pill */}
      <Pressable
        onPress={onToggleMute}
        style={[styles.muteBtn, { top: insets.top + 56 }]}
        hitSlop={10}
      >
        <VolumeIcon size={17} color="#FFFFFF" muted={muted} />
      </Pressable>

      {/* Exact v11 Floating Translucent Glass Action Rail */}
      <View style={[styles.glassRailWrap, { bottom: dockClearance }]}>
        {Platform.OS === 'ios' ? (
          <BlurView
            tint="dark"
            intensity={45}
            style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.28)' }]}
          />
        ) : null}

        <Pressable onPress={() => onToggleLike(reel)} style={styles.railBtn}>
          <HeartIcon size={24} color="#FFFFFF" active={reel.likedByMe} />
          <Text style={styles.railCount}>{reel.likesCount}</Text>
        </Pressable>

        <Pressable
          onPress={() => onToast(`التعليقات على هذا الريلز (${reel.commentsCount})`)}
          style={styles.railBtn}
        >
          <CommentIcon size={23} color="#FFFFFF" />
          <Text style={styles.railCount}>{reel.commentsCount}</Text>
        </Pressable>

        <Pressable onPress={() => void onShare()} style={styles.railBtn}>
          <RepostIcon size={22} color="#FFFFFF" />
          <Text style={styles.railCount}>{reel.sharesCount || 0}</Text>
        </Pressable>

        {/* Golden Highlighted 3D Gift Button */}
        <Pressable onPress={() => onOpenGift(reel)} style={styles.goldGiftBtn}>
          <StarIcon size={20} color="#FCD34D" />
          <Text style={styles.goldGiftText}>
            {reel.starsEarned > 0 ? `${reel.starsEarned}★` : 'هدية'}
          </Text>
        </Pressable>

        {/* Creator Audio Disc */}
        <View style={styles.audioDisc}>
          {reel.authorAvatar ? (
            <Image source={{ uri: reel.authorAvatar }} style={styles.audioDiscImg} contentFit="cover" />
          ) : (
            <Text style={styles.creatorInitial}>{reel.authorName.slice(0, 1)}</Text>
          )}
        </View>
      </View>

      {/* Bottom Creator Info Overlay + Audio Pill + Promote Pill */}
      <View style={[styles.bottomInfo, { bottom: dockClearance }]}>
        <View style={styles.creatorRow}>
          {reel.authorAvatar ? (
            <Image source={{ uri: reel.authorAvatar }} style={styles.creatorAvatar} contentFit="cover" />
          ) : (
            <View style={[styles.creatorAvatar, styles.creatorFallback]}>
              <Text style={styles.creatorInitial}>{reel.authorName.slice(0, 1)}</Text>
            </View>
          )}
          <Text style={styles.creatorHandle} numberOfLines={1}>
            @{reel.authorHandle}
          </Text>
          {reel.verified ? <VerifiedBadge size={14} /> : null}
          <Pressable
            onPress={() => onToggleFollow(reel.authorId)}
            style={[
              styles.followPill,
              followingAuthor && { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
            ]}
          >
            <Text style={[styles.followPillText, followingAuthor && { color: '#000000' }]}>
              {followingAuthor ? 'متابَع ✓' : 'متابعة'}
            </Text>
          </Pressable>
        </View>

        {reel.caption || reel.title ? (
          <Text style={styles.reelCaption} numberOfLines={2}>
            {reel.caption || reel.title}
          </Text>
        ) : null}

        <View style={styles.metaPillsRow}>
          <View style={styles.audioPill}>
            <MusicNoteIcon size={12} color="#FFFFFF" />
            <Text style={styles.audioPillText} numberOfLines={1}>
              الصوت الأصلي · {reel.authorName}
            </Text>
          </View>
          <Pressable
            onPress={() => onOpenPromote(reel)}
            style={styles.promoteWhitePill}
          >
            <Text style={styles.promoteWhiteText}>ترويج</Text>
          </Pressable>
        </View>
      </View>

      {/* Ultra-Thin 2.5px Live Scrub Bar Above Floating Liquid-Glass Dock */}
      <View style={[styles.scrubTrack, { bottom: scrubBottom }]}>
        <View style={[styles.scrubFill, { width: `${Math.round(progress * 100)}%` }]} />
      </View>
    </View>
  );
};

export const ReelsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { userId, openGiftModal, openPromoteModal, showToast } = useApp();

  const [scope, setScope] = useState<ReelsScope>('for_you');
  const [reels, setReels] = useState<MobileReel[]>([]);
  const [followingSet, setFollowingSet] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(false);
  const [containerHeight, setContainerHeight] = useState(WINDOW_H);

  const loadReels = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const [list, followsRes] = await Promise.all([
        fetchReels(userId),
        supabase
          .from('follows')
          .select('target_id')
          .eq('follower_id', userId)
          .eq('target_type', 'profile'),
      ]);
      setReels(list);
      setFollowingSet(new Set((followsRes.data || []).map((f) => f.target_id)));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadReels();
  }, [loadReels]);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
      const first = viewableItems[0];
      if (first && typeof first.index === 'number') {
        setActiveIndex(first.index);
      }
    }
  ).current;

  const toggleLike = async (reel: MobileReel) => {
    if (!userId) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const next = !reel.likedByMe;
    setReels((prev) =>
      prev.map((r) =>
        r.id === reel.id
          ? { ...r, likedByMe: next, likesCount: Math.max(0, r.likesCount + (next ? 1 : -1)) }
          : r
      )
    );
    if (next) {
      await supabase.from('reel_likes').insert({ reel_id: reel.id, user_id: userId });
    } else {
      await supabase.from('reel_likes').delete().eq('reel_id', reel.id).eq('user_id', userId);
    }
  };

  const toggleFollow = async (authorId: string) => {
    if (!userId || authorId === userId) return;
    void Haptics.selectionAsync();
    const isFollowing = followingSet.has(authorId);
    setFollowingSet((prev) => {
      const next = new Set(prev);
      if (isFollowing) next.delete(authorId);
      else next.add(authorId);
      return next;
    });
    if (isFollowing) {
      await supabase
        .from('follows')
        .delete()
        .eq('follower_id', userId)
        .eq('target_id', authorId)
        .eq('target_type', 'profile');
    } else {
      await supabase.from('follows').insert({
        follower_id: userId,
        target_id: authorId,
        target_type: 'profile',
      });
    }
  };

  const visibleReels =
    scope === 'following'
      ? reels.filter((r) => followingSet.has(r.authorId) || r.authorId === userId)
      : reels;

  return (
    <View
      style={styles.root}
      onLayout={(e) => setContainerHeight(e.nativeEvent.layout.height)}
    >
      {isFocused ? <StatusBar style="light" /> : null}
      {/* Exact v11 Transparent Top Tabs: لك | متابَعون | قريبون + Camera */}
      <View style={[styles.topOverlay, { top: insets.top + 8 }]}>
        <View style={styles.scopeTabs}>
          {(
            [
              { id: 'for_you', label: 'لك' },
              { id: 'following', label: 'متابَعون' },
              { id: 'nearby', label: 'قريبون' },
            ] as const
          ).map((t) => {
            const active = scope === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setScope(t.id);
                }}
                style={[styles.scopeTabBtn, active && styles.scopeTabBtnActive]}
              >
                <Text style={[styles.scopeTabText, active && styles.scopeTabTextActive]}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={() => navigation.navigate('CameraStudio', { initialTarget: 'reel' })}
          style={styles.cameraGlassBtn}
          accessibilityLabel="تصوير ريلز"
        >
          <CameraIcon size={18} color="#FFFFFF" />
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator color="#FFFFFF" size="large" />
        </View>
      ) : visibleReels.length === 0 ? (
        <View style={styles.centerBox}>
          <Text style={styles.emptyTitle}>لا توجد مقاطع ريلز هنا بعد</Text>
          <Text style={styles.emptySub}>
            صوّر أول ريلز 9:16 باستخدام 112 فلتر مجاني مباشرة من استوديو كاميرا إيجي غرام.
          </Text>
          <Pressable
            onPress={() => navigation.navigate('CameraStudio', { initialTarget: 'reel' })}
            style={styles.emptyBtn}
          >
            <Text style={styles.emptyBtnText}>تصوير أول ريلز</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={visibleReels}
          keyExtractor={(item) => item.id}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          snapToInterval={containerHeight}
          decelerationRate="fast"
          viewabilityConfig={{ itemVisiblePercentThreshold: 70 }}
          onViewableItemsChanged={onViewableItemsChanged}
          renderItem={({ item, index }) => (
            <ReelItemCard
              reel={item}
              itemHeight={containerHeight}
              isActive={isFocused && index === activeIndex}
              muted={muted}
              followingAuthor={followingSet.has(item.authorId)}
              onToggleMute={() => setMuted((m) => !m)}
              onToggleLike={(r) => void toggleLike(r)}
              onToggleFollow={(aid) => void toggleFollow(aid)}
              onOpenGift={(r) =>
                openGiftModal({
                  targetName: r.authorName,
                  recipientUserId: r.authorId,
                })
              }
              onOpenPromote={(r) => openPromoteModal(r.title || r.authorName, 'reel')}
              onToast={showToast}
            />
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  topOverlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scopeTabs: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  scopeTabBtn: { paddingBottom: 4 },
  scopeTabBtnActive: { borderBottomWidth: 2, borderBottomColor: '#FFFFFF' },
  scopeTabText: { color: 'rgba(255,255,255,0.68)', fontSize: 15, fontWeight: '600' },
  scopeTabTextActive: { color: '#FFFFFF', fontWeight: '800' },
  cameraGlassBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reelPage: { width: '100%', backgroundColor: '#000000', position: 'relative' },
  muteBtn: {
    position: 'absolute',
    end: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.42)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 15,
  },
  glassRailWrap: {
    position: 'absolute',
    end: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    backgroundColor: Platform.OS === 'ios' ? 'transparent' : 'rgba(0,0,0,0.45)',
    overflow: 'hidden',
    paddingVertical: 13,
    paddingHorizontal: 9,
    alignItems: 'center',
    gap: 15,
    zIndex: 15,
  },
  railBtn: { alignItems: 'center', gap: 3 },
  railCount: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  goldGiftBtn: {
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 7,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: 'rgba(251,191,36,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(252,211,77,0.48)',
  },
  goldGiftText: { color: '#FCD34D', fontSize: 10.5, fontWeight: '800' },
  audioDisc: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.7)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  audioDiscImg: { width: '100%', height: '100%' },
  bottomInfo: {
    position: 'absolute',
    start: 16,
    end: 82,
    zIndex: 12,
    gap: 8,
  },
  creatorRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  creatorAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.75)',
  },
  creatorFallback: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  creatorInitial: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  creatorHandle: { color: '#FFFFFF', fontSize: 14, fontWeight: '800', maxWidth: 145 },
  followPill: {
    paddingHorizontal: 11,
    paddingVertical: 4.5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.42)',
  },
  followPillText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' },
  reelCaption: { color: 'rgba(255,255,255,0.94)', fontSize: 13.5, lineHeight: 19.5 },
  metaPillsRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  audioPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    maxWidth: '72%',
  },
  audioPillText: { color: '#FFFFFF', fontSize: 11, fontWeight: '600' },
  promoteWhitePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  promoteWhiteText: { color: '#000000', fontSize: 11.5, fontWeight: '800' },
  scrubTrack: {
    position: 'absolute',
    left: 20,
    right: 20,
    height: 2.5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.28)',
    overflow: 'hidden',
    zIndex: 15,
  },
  scrubFill: { height: '100%', backgroundColor: '#FFFFFF', borderRadius: 999 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  emptyTitle: { color: '#FFFFFF', fontSize: 19, fontWeight: '800' },
  emptySub: { color: 'rgba(255,255,255,0.72)', fontSize: 13.5, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  emptyBtn: { marginTop: 20, backgroundColor: '#FFFFFF', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 999 },
  emptyBtnText: { color: '#000000', fontWeight: '800', fontSize: 14 },
});
