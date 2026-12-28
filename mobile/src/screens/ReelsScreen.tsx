import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import {
  CommentIcon,
  GiftIcon,
  HeartIcon,
  MegaphoneIcon,
  PlusSquareIcon,
  ShareIcon,
  VerifiedBadge,
  VolumeIcon,
} from '../components/Icons';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { fetchReels, type MobileReel } from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

const { height: WINDOW_H } = Dimensions.get('window');

interface ReelItemCardProps {
  reel: MobileReel;
  itemHeight: number;
  isActive: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onToggleLike: (reel: MobileReel) => void;
  onOpenGift: (reel: MobileReel) => void;
  onOpenPromote: (reel: MobileReel) => void;
}

const ReelItemCard: React.FC<ReelItemCardProps> = ({
  reel,
  itemHeight,
  isActive,
  muted,
  onToggleMute,
  onToggleLike,
  onOpenGift,
  onOpenPromote,
}) => {
  const insets = useSafeAreaInsets();
  const [paused, setPaused] = useState(false);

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

  const onShare = async () => {
    await Share.share({
      message: `${reel.title || reel.caption}\nشاهد الريلز على إيجي غرام: https://egygram.com/`,
    });
  };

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

      <LinearGradient
        colors={['rgba(0,0,0,0.35)', 'transparent', 'rgba(0,0,0,0.78)']}
        locations={[0, 0.45, 1]}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      />

      {/* Mute pill */}
      <Pressable
        onPress={onToggleMute}
        style={[styles.muteBtn, { top: insets.top + 56 }]}
        hitSlop={10}
      >
        <VolumeIcon size={18} color="#FFFFFF" muted={muted} />
      </Pressable>

      {/* Side vertical Instagram/TikTok action rail */}
      <View style={[styles.actionRail, { bottom: Math.max(insets.bottom, 12) + 82 }]}>
        <Pressable onPress={() => onToggleLike(reel)} style={styles.railBtn}>
          <HeartIcon size={28} color="#FFFFFF" active={reel.likedByMe} />
          <Text style={styles.railCount}>{reel.likesCount}</Text>
        </Pressable>

        <View style={styles.railBtn}>
          <CommentIcon size={26} color="#FFFFFF" />
          <Text style={styles.railCount}>{reel.commentsCount}</Text>
        </View>

        <Pressable onPress={() => onOpenGift(reel)} style={styles.railBtn}>
          <GiftIcon size={26} color="#FFFFFF" />
          <Text style={styles.railCount}>{reel.starsEarned > 0 ? `${reel.starsEarned}★` : 'هدية'}</Text>
        </Pressable>

        <Pressable onPress={() => onOpenPromote(reel)} style={styles.railBtn}>
          <View style={styles.promoteRailCircle}>
            <MegaphoneIcon size={20} color="#FFFFFF" />
          </View>
          <Text style={styles.railCount}>ترويج</Text>
        </Pressable>

        <Pressable onPress={() => void onShare()} style={styles.railBtn}>
          <ShareIcon size={24} color="#FFFFFF" />
          <Text style={styles.railCount}>مشاركة</Text>
        </Pressable>
      </View>

      {/* Bottom author & caption */}
      <View style={[styles.bottomInfo, { bottom: Math.max(insets.bottom, 12) + 78 }]}>
        <View style={styles.creatorRow}>
          {reel.authorAvatar ? (
            <Image source={{ uri: reel.authorAvatar }} style={styles.creatorAvatar} contentFit="cover" />
          ) : (
            <View style={[styles.creatorAvatar, styles.creatorFallback]}>
              <Text style={styles.creatorInitial}>{reel.authorName.slice(0, 1)}</Text>
            </View>
          )}
          <Text style={styles.creatorName}>{reel.authorName}</Text>
          {reel.verified ? <VerifiedBadge size={14} /> : null}
        </View>
        {reel.title ? <Text style={styles.reelTitle}>{reel.title}</Text> : null}
        {reel.caption ? (
          <Text style={styles.reelCaption} numberOfLines={2}>
            {reel.caption}
          </Text>
        ) : null}
        <Text style={styles.viewsText}>{reel.viewsCount.toLocaleString('en-US')} مشاهدة</Text>
      </View>
    </View>
  );
};

export const ReelsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { userId, openGiftModal, openPromoteModal } = useApp();

  const [reels, setReels] = useState<MobileReel[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(false);
  const [containerHeight, setContainerHeight] = useState(WINDOW_H - 80);

  const loadReels = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const list = await fetchReels(userId);
      setReels(list);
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

  return (
    <View
      style={styles.root}
      onLayout={(e) => setContainerHeight(e.nativeEvent.layout.height)}
    >
      {/* Floating Header */}
      <View style={[styles.topOverlay, { top: insets.top + 8 }]}>
        <Text style={styles.screenHeading}>ريلز إيجي غرام</Text>
        <Pressable
          onPress={() => navigation.navigate('Create', { initialMode: 'reel' })}
          style={styles.createBtn}
        >
          <PlusSquareIcon size={22} color="#FFFFFF" />
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator color="#FFFFFF" size="large" />
        </View>
      ) : reels.length === 0 ? (
        <View style={styles.centerBox}>
          <Text style={styles.emptyTitle}>لا توجد ريلز بعد</Text>
          <Text style={styles.emptySub}>
            صوّر أو ارفع أول فيديو 9:16 ليتصدّر شاشة الريلز فوراً.
          </Text>
          <Pressable
            onPress={() => navigation.navigate('Create', { initialMode: 'reel' })}
            style={styles.emptyBtn}
          >
            <Text style={styles.emptyBtnText}>نشر أول ريلز</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={reels}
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
              onToggleMute={() => setMuted((m) => !m)}
              onToggleLike={(r) => void toggleLike(r)}
              onOpenGift={(r) =>
                openGiftModal({
                  targetName: r.authorName,
                  recipientUserId: r.authorId,
                })
              }
              onOpenPromote={(r) => openPromoteModal(r.title || r.authorName, 'reel')}
            />
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
  },
  topOverlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  screenHeading: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
  },
  createBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reelPage: {
    width: '100%',
    backgroundColor: '#000000',
    position: 'relative',
  },
  muteBtn: {
    position: 'absolute',
    end: 16,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 15,
  },
  actionRail: {
    position: 'absolute',
    end: 14,
    alignItems: 'center',
    gap: 18,
    zIndex: 15,
  },
  railBtn: {
    alignItems: 'center',
    gap: 4,
  },
  railCount: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  promoteRailCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(0,149,246,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomInfo: {
    position: 'absolute',
    bottom: 24,
    start: 16,
    end: 82,
    zIndex: 12,
  },
  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  creatorAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  creatorFallback: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  creatorInitial: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  creatorName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  reelTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  reelCaption: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 13.5,
    lineHeight: 19,
  },
  viewsText: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 11.5,
    marginTop: 6,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
  },
  emptySub: {
    color: 'rgba(255,255,255,0.72)',
    fontSize: 13.5,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  emptyBtn: {
    marginTop: 20,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 999,
  },
  emptyBtnText: {
    color: '#000000',
    fontWeight: '700',
    fontSize: 14,
  },
});
