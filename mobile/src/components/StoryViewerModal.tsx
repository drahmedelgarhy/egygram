import React, { useEffect, useState } from 'react';
import {
  Dimensions,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { MobileStory } from '../services/egygramApi';
import { CloseIcon } from './Icons';

interface StoryViewerModalProps {
  stories: MobileStory[];
  initialIndex: number | null;
  onClose: () => void;
  onSeen?: (storyId: string) => void;
}

const { width: SCREEN_W } = Dimensions.get('window');

const StoryViewerInner: React.FC<{
  stories: MobileStory[];
  initialIndex: number;
  onClose: () => void;
  onSeen?: (storyId: string) => void;
}> = ({ stories, initialIndex, onClose, onSeen }) => {
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);

  const active = stories[index];

  useEffect(() => {
    if (!active) return;
    onSeen?.(active.id);

    const stepMs = 50;
    const totalMs = 5000;
    const timer = setInterval(() => {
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
  }, [active, index, stories.length, onClose, onSeen]);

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

  return (
    <Modal visible animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.container}>
        <Image source={{ uri: active.mediaUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />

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
                  <Text style={styles.avatarInitial}>
                    {active.authorName.slice(0, 1)}
                  </Text>
                </View>
              )}
              <View>
                <Text style={styles.authorName}>{active.authorName}</Text>
                <Text style={styles.timeAgo}>{active.timeAgo}</Text>
              </View>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={10}>
              <CloseIcon size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        <View style={styles.tapZones}>
          <Pressable style={{ width: SCREEN_W * 0.35, height: '100%' }} onPress={goPrev} />
          <Pressable style={{ width: SCREEN_W * 0.65, height: '100%' }} onPress={goNext} />
        </View>

        {active.caption ? (
          <View style={[styles.captionBox, { paddingBottom: insets.bottom + 24 }]}>
            <Text style={styles.captionText}>{active.caption}</Text>
          </View>
        ) : null}
      </View>
    </Modal>
  );
};

export const StoryViewerModal: React.FC<StoryViewerModalProps> = ({
  stories,
  initialIndex,
  onClose,
  onSeen,
}) => {
  if (initialIndex === null) return null;
  return (
    <StoryViewerInner
      key={initialIndex}
      stories={stories}
      initialIndex={initialIndex}
      onClose={onClose}
      onSeen={onSeen}
    />
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 14,
    zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.28)',
    paddingBottom: 12,
  },
  progressTrackRow: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 12,
  },
  progressBg: {
    flex: 1,
    height: 2.5,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.32)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  authorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  avatarFallback: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  authorName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  timeAgo: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 11.5,
  },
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
  captionBox: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 18,
    paddingTop: 18,
    backgroundColor: 'rgba(0,0,0,0.48)',
    zIndex: 8,
  },
  captionText: {
    color: '#FFFFFF',
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
});
