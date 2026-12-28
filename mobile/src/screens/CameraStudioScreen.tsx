import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import * as MediaLibrary from 'expo-media-library/legacy';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Canvas, ColorMatrix, Image as SkiaImage, useImage } from '@shopify/react-native-skia';
import { captureRef } from 'react-native-view-shot';
import { CameraOverlayRenderer } from '../components/CameraOverlayRenderer';
import {
  CloseIcon,
  FlashIcon,
  FlipCameraIcon,
  LockIcon,
  MusicNoteIcon,
  SparklesIcon,
} from '../components/Icons';
import {
  CAMERA_COLOR_FILTERS,
  CAMERA_FUNNY_OVERLAYS,
  type CameraColorFilter,
  type CameraFunnyOverlay,
} from '../data/cameraFilters';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { saveToVaultNative, uploadMediaNative } from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

type StudioCategory =
  | 'beauty'
  | 'funny'
  | 'cinema'
  | 'frames'
  | 'mood'
  | 'art'
  | 'stamps';

type StudioTargetMode = 'post' | 'story' | 'reel' | 'onlyme';

const CATEGORIES: { id: StudioCategory; label: string }[] = [
  { id: 'beauty', label: 'تجميل (12)' },
  { id: 'funny', label: 'مضحك ووجه (17)' },
  { id: 'cinema', label: 'سينما (16)' },
  { id: 'frames', label: 'إطارات (16)' },
  { id: 'mood', label: 'مزاج (16)' },
  { id: 'art', label: 'فن ونيون (20)' },
  { id: 'stamps', label: 'طوابع (15)' },
];

const STUDIO_MODES: { id: StudioTargetMode; label: string }[] = [
  { id: 'post', label: 'منشور' },
  { id: 'story', label: 'قصة' },
  { id: 'reel', label: 'ريلز' },
  { id: 'onlyme', label: 'أنا فقط' },
];

const SkiaFilteredPhoto: React.FC<{
  uri: string;
  filter: CameraColorFilter;
  width: number;
  height: number;
}> = ({ uri, filter, width, height }) => {
  const skImg = useImage(uri);
  if (!skImg) {
    return (
      <View style={{ width, height, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' }}>
        <Image source={{ uri }} style={{ width, height }} contentFit="cover" />
      </View>
    );
  }
  return (
    <Canvas style={{ width, height }}>
      <SkiaImage image={skImg} x={0} y={0} width={width} height={height} fit="cover">
        <ColorMatrix matrix={filter.matrix} />
      </SkiaImage>
    </Canvas>
  );
};

const CapturedVideoPreview: React.FC<{ uri: string }> = ({ uri }) => {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.play();
  });
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />;
};

export const CameraStudioScreen: React.FC<{
  route?: { params?: { initialTarget?: 'story' | 'vault' | 'reel' | 'post' } };
}> = ({ route }) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { userId, activeIdentity, showToast, colors } = useApp();

  const [camPerm, requestCamPerm] = useCameraPermissions();
  const [micPerm, requestMicPerm] = useMicrophonePermissions();
  const cameraRef = useRef<CameraView>(null);
  const compositeRef = useRef<React.ComponentRef<typeof View>>(null);

  const initialMode: StudioTargetMode =
    route?.params?.initialTarget === 'reel'
      ? 'reel'
      : route?.params?.initialTarget === 'vault'
        ? 'onlyme'
        : route?.params?.initialTarget === 'post'
          ? 'post'
          : 'story';

  const [facing, setFacing] = useState<'front' | 'back'>('front');
  const [torch, setTorch] = useState(false);
  const [beautyBoost, setBeautyBoost] = useState(true);
  const [speedLabel, setSpeedLabel] = useState<'1x' | '0.5x' | '2x'>('1x');
  const [studioMode, setStudioMode] = useState<StudioTargetMode>(initialMode);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const [activeCategory, setActiveCategory] = useState<StudioCategory>('beauty');
  const [selectedFilter, setSelectedFilter] = useState<CameraColorFilter>(CAMERA_COLOR_FILTERS[0]);
  const [selectedOverlay, setSelectedOverlay] = useState<CameraFunnyOverlay>(CAMERA_FUNNY_OVERLAYS[0]);
  const [customText, setCustomText] = useState('');
  const [textModalOpen, setTextModalOpen] = useState(false);
  const [audience, setAudience] = useState<'everyone' | 'close_friends'>('everyone');

  // Instagram-style Recents Gallery Drawer
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [recents, setRecents] = useState<MediaLibrary.Asset[]>([]);

  // Captured / picked media editor state
  const [captured, setCaptured] = useState<{ uri: string; kind: 'photo' | 'video' } | null>(null);
  const [publishing, setPublishing] = useState(false);

  const isVideoMode = studioMode === 'reel';

  useEffect(() => {
    if (!recording) return;
    const interval = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [recording]);

  const loadRecents = async () => {
    const perm = await MediaLibrary.requestPermissionsAsync();
    if (!perm.granted) {
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        quality: 0.9,
      });
      if (!picked.canceled && picked.assets[0]) {
        const isVid = picked.assets[0].type === 'video';
        setCaptured({ uri: picked.assets[0].uri, kind: isVid ? 'video' : 'photo' });
      }
      return;
    }
    const res = await MediaLibrary.getAssetsAsync({
      first: 45,
      mediaType: [MediaLibrary.MediaType.photo, MediaLibrary.MediaType.video],
      sortBy: [[MediaLibrary.SortBy.creationTime, false]],
    });
    setRecents(res.assets);
    setGalleryOpen(true);
  };

  const isColorCategory =
    activeCategory === 'beauty' ||
    activeCategory === 'cinema' ||
    activeCategory === 'mood' ||
    activeCategory === 'art';

  const visibleColorFilters = useMemo(
    () => CAMERA_COLOR_FILTERS.filter((f) => f.category === activeCategory),
    [activeCategory]
  );

  const visibleOverlays = useMemo(
    () =>
      CAMERA_FUNNY_OVERLAYS.filter(
        (o) => o.renderKind === 'none' || o.category === activeCategory
      ),
    [activeCategory]
  );

  const onCloseStudio = () => {
    if (captured) {
      setCaptured(null);
      return;
    }
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('MainTabs');
    }
  };

  const onShutter = async () => {
    if (!cameraRef.current) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (!isVideoMode) {
      try {
        const photo = await cameraRef.current.takePictureAsync({ quality: 0.9 });
        if (photo?.uri) {
          setCaptured({ uri: photo.uri, kind: 'photo' });
        }
      } catch {
        showToast('تعذر التقاط الصورة — حاول مرة أخرى.');
      }
    } else {
      if (recording) {
        cameraRef.current.stopRecording();
        setRecording(false);
        return;
      }
      if (!micPerm?.granted) {
        await requestMicPerm();
      }
      setRecordSeconds(0);
      setRecording(true);
      try {
        const vid = await cameraRef.current.recordAsync({ maxDuration: 60 });
        setRecording(false);
        if (vid?.uri) {
          setCaptured({ uri: vid.uri, kind: 'video' });
        }
      } catch {
        setRecording(false);
        showToast('تعذر تسجيل الفيديو.');
      }
    }
  };

  const bakeFinalPhotoUri = async (): Promise<string | null> => {
    if (!captured) return null;
    if (captured.kind === 'video') return captured.uri;
    try {
      if (compositeRef.current) {
        const baked = await captureRef(compositeRef as Parameters<typeof captureRef>[0], {
          format: 'jpg',
          quality: 0.92,
        });
        if (baked) return baked;
      }
    } catch {
      // Fallback to raw captured URI
    }
    return captured.uri;
  };

  const publishCaptured = async (
    target: 'story' | 'post' | 'reel' | 'vault_memories' | 'vault_onlyme'
  ) => {
    if (!captured || !userId || !activeIdentity || publishing) return;
    setPublishing(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const finalUri = await bakeFinalPhotoUri();
      if (!finalUri) {
        showToast('تعذر تجهيز الملف.');
        return;
      }
      const isVideo = captured.kind === 'video';
      const mime = isVideo ? 'video/mp4' : 'image/jpeg';
      const authorType = activeIdentity.kind === 'page' ? 'page' : 'profile';

      if (target === 'vault_memories' || target === 'vault_onlyme') {
        const res = await saveToVaultNative({
          userId,
          uri: finalUri,
          mimeType: mime,
          mediaType: isVideo ? 'video' : 'photo',
          caption: customText,
          filterId: selectedFilter.id,
          isSecret: target === 'vault_onlyme',
        });
        if (res.error) {
          showToast(res.error);
          return;
        }
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showToast(
          target === 'vault_onlyme'
            ? 'تم الحفظ في خزنة «أنا فقط / Only Me» بنجاح!'
            : 'تم الحفظ في ذكرياتك الخاصة بنجاح!'
        );
        setCaptured(null);
        return;
      }

      if (target === 'story') {
        const up = await uploadMediaNative('stories', userId, finalUri, mime);
        if (up.error || !up.url) {
          showToast(up.error || 'تعذر رفع القصة.');
          return;
        }
        const { error } = await supabase.from('stories').insert({
          author_type: authorType,
          author_id: activeIdentity.id,
          author_user_id: userId,
          media_url: up.url,
          caption: customText.trim(),
          audience,
          filter_id: selectedFilter.id,
          media_type: isVideo ? 'video' : 'image',
        });
        if (error) {
          showToast(error.message);
          return;
        }
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showToast(
          audience === 'close_friends'
            ? 'تم نشر قصتك للأصدقاء المقربين!'
            : 'تم نشر قصتك لمدة 24 ساعة!'
        );
        setCaptured(null);
        return;
      }

      if (target === 'post') {
        const up = await uploadMediaNative('posts', userId, finalUri, mime);
        if (up.error || !up.url) {
          showToast(up.error || 'تعذر رفع الصورة.');
          return;
        }
        const { error } = await supabase.from('posts').insert({
          author_type: authorType,
          author_id: activeIdentity.id,
          author_user_id: userId,
          kind: 'photo',
          body: customText.trim() || `التُقطت بكاميرا إيجي غرام (${selectedFilter.name})`,
          media_urls: [up.url],
        });
        if (error) {
          showToast(error.message);
          return;
        }
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showToast('تم نشر صورتك في الخلاصة والبروفايل!');
        setCaptured(null);
        return;
      }

      if (target === 'reel') {
        const up = await uploadMediaNative('reels', userId, finalUri, mime);
        if (up.error || !up.url) {
          showToast(up.error || 'تعذر رفع الريلز.');
          return;
        }
        const { error } = await supabase.from('reels').insert({
          author_type: authorType,
          author_id: activeIdentity.id,
          author_user_id: userId,
          title: customText.trim() || `ريلز إيجي غرام (${selectedFilter.name})`,
          caption: customText.trim(),
          poster_url: up.url,
          video_url: isVideo ? up.url : null,
          duration_sec: Math.max(5, recordSeconds || 15),
          creator_rpm_pct: 55,
        });
        if (error) {
          showToast(error.message);
          return;
        }
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showToast('تم نشر الريلز بنجاح!');
        setCaptured(null);
      }
    } finally {
      setPublishing(false);
    }
  };

  if (!camPerm?.granted) {
    return (
      <SafeAreaView style={styles.permRoot}>
        <SparklesIcon size={42} color="#FFFFFF" />
        <Text style={styles.permTitle}>استوديو كاميرا إيجي غرام (112 فلتر مجاني)</Text>
        <Text style={styles.permSub}>
          فلاتر تجميل البشرة، فلاتر مضحكة وأقنعة، تصوير فيديو حي، وحفظ مباشر في خزنة «أنا فقط».
        </Text>
        <Pressable onPress={() => void requestCamPerm()} style={styles.permBtn}>
          <Text style={styles.permBtnText}>تفعيل الكاميرا والبدء</Text>
        </Pressable>
        <Pressable onPress={() => void loadRecents()} style={styles.permAltBtn}>
          <Text style={styles.permAltText}>اختيار من معرض الصور</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const activeModeLabel =
    STUDIO_MODES.find((m) => m.id === studioMode)?.label || 'قصة';

  return (
    <View style={styles.root}>
      {/* 100% Edge-to-Edge Live Camera OR Skia GPU Composite Preview */}
      {captured ? (
        <View style={StyleSheet.absoluteFill}>
          <View
            ref={compositeRef}
            collapsable={false}
            style={{ width: SCREEN_W, height: SCREEN_H }}
          >
            {captured.kind === 'photo' ? (
              <SkiaFilteredPhoto
                uri={captured.uri}
                filter={selectedFilter}
                width={SCREEN_W}
                height={SCREEN_H}
              />
            ) : (
              <CapturedVideoPreview uri={captured.uri} />
            )}
            {selectedFilter.previewTint !== 'transparent' && captured.kind === 'video' ? (
              <View
                pointerEvents="none"
                style={[StyleSheet.absoluteFill, { backgroundColor: selectedFilter.previewTint }]}
              />
            ) : null}
            <CameraOverlayRenderer overlay={selectedOverlay} customText={customText} />
          </View>
        </View>
      ) : isFocused ? (
        <View style={StyleSheet.absoluteFill}>
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing={facing}
            enableTorch={torch}
            mode={isVideoMode ? 'video' : 'picture'}
          />
          {selectedFilter.previewTint !== 'transparent' ? (
            <View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, { backgroundColor: selectedFilter.previewTint }]}
            />
          ) : null}
          {beautyBoost ? (
            <View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,244,224,0.06)' }]}
            />
          ) : null}
          <CameraOverlayRenderer overlay={selectedOverlay} customText={customText} />
        </View>
      ) : null}

      {/* Soft top & bottom gradients so UI stays razor-sharp without heavy black boxes */}
      <LinearGradient
        colors={['rgba(0,0,0,0.52)', 'transparent', 'transparent', 'rgba(0,0,0,0.82)']}
        locations={[0, 0.24, 0.56, 1]}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      />

      {/* Exact v11 Top Minimal Bar: [✕] | [Filter Name · 112 فلتر مجاني] | [Flip] */}
      <View style={[styles.topBar, { top: insets.top + 8 }]}>
        <Pressable onPress={onCloseStudio} style={styles.glassCircle}>
          <CloseIcon size={19} color="#FFFFFF" />
        </Pressable>

        <View style={styles.topCenterPill}>
          <Text style={styles.topFilterBadge} numberOfLines={1}>
            {selectedOverlay.renderKind !== 'none'
              ? `${selectedOverlay.name} · 112 فلتر مجاني`
              : `${selectedFilter.name} · 112 فلتر مجاني`}
          </Text>
        </View>

        <Pressable
          onPress={() => setFacing((f) => (f === 'front' ? 'back' : 'front'))}
          style={styles.glassCircle}
        >
          <FlipCameraIcon size={19} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* Exact v11 Snapchat Slim Floating Side Tools Rail */}
      <View style={[styles.sideGlassRail, { top: insets.top + 68 }]}>
        <Pressable onPress={() => setTorch((t) => !t)} style={styles.sideToolBtn}>
          <FlashIcon size={18} color={torch ? '#FDE047' : '#FFFFFF'} off={!torch} />
        </Pressable>

        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            setBeautyBoost((b) => !b);
            showToast(!beautyBoost ? 'تم تفعيل تنعيم البشرة التلقائي' : 'تم إيقاف التنعيم التلقائي');
          }}
          style={[styles.sideToolBtn, beautyBoost && styles.sideToolBtnActive]}
        >
          <SparklesIcon size={17} color="#FFFFFF" />
        </Pressable>

        <Pressable onPress={() => setTextModalOpen(true)} style={styles.sideToolBtn}>
          <Text style={styles.aaText}>Aa</Text>
        </Pressable>

        <Pressable
          onPress={() => showToast('الصوت الأصلي جاهز للتسجيل في الريلز والقصص')}
          style={styles.sideToolBtn}
        >
          <MusicNoteIcon size={17} color="#FFFFFF" />
        </Pressable>

        <Pressable
          onPress={() =>
            setSpeedLabel((s) => (s === '1x' ? '2x' : s === '2x' ? '0.5x' : '1x'))
          }
          style={styles.sideToolBtn}
        >
          <Text style={styles.speedText}>{speedLabel}</Text>
        </Pressable>
      </View>

      {/* Recording Timer Pill */}
      {recording ? (
        <View style={[styles.recTimer, { top: insets.top + 58 }]}>
          <View style={styles.recRedDot} />
          <Text style={styles.recTimerText}>
            00:{String(recordSeconds).padStart(2, '0')}
          </Text>
        </View>
      ) : null}

      {/* Exact v11 Bottom Snapchat Lens Wheel + 3-Action Row + Mode Switcher */}
      <View style={[styles.bottomDock, { paddingBottom: Math.max(insets.bottom, 12) + 6 }]}>
        {/* Category Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catRow}
        >
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setActiveCategory(cat.id);
                }}
                style={[styles.catPill, active && { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' }]}
              >
                <Text style={[styles.catLabel, active && { color: '#000000' }]}>{cat.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Snapchat-Style Circular Lens Wheel */}
        {isColorCategory ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.lensWheelRow}
          >
            {visibleColorFilters.map((flt) => {
              const active = selectedFilter.id === flt.id;
              return (
                <Pressable
                  key={flt.id}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setSelectedFilter(flt);
                  }}
                  style={styles.lensNode}
                >
                  <View
                    style={[
                      styles.lensCircle,
                      { backgroundColor: flt.swatch },
                      active && styles.lensCircleActive,
                    ]}
                  />
                  <Text style={styles.lensName} numberOfLines={1}>
                    {flt.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.lensWheelRow}
          >
            {visibleOverlays.map((ov) => {
              const active = selectedOverlay.id === ov.id;
              return (
                <Pressable
                  key={ov.id}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setSelectedOverlay(ov);
                  }}
                  style={styles.lensNode}
                >
                  <View
                    style={[
                      styles.lensCircle,
                      { backgroundColor: ov.accent },
                      active && styles.lensCircleActive,
                    ]}
                  >
                    <Text style={styles.overlayBadgeText}>{ov.badge}</Text>
                  </View>
                  <Text style={styles.lensName} numberOfLines={1}>
                    {ov.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* Capture Row OR Post-Capture Publish Bar */}
        {!captured ? (
          <View style={styles.captureBlock}>
            <View style={styles.shutterBar}>
              {/* Gallery Recents */}
              <Pressable onPress={() => void loadRecents()} style={styles.sideSquareAction}>
                <View style={styles.galleryTile}>
                  {activeIdentity?.avatarUrl ? (
                    <Image source={{ uri: activeIdentity.avatarUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
                  ) : (
                    <SparklesIcon size={18} color="#FFFFFF" />
                  )}
                </View>
                <Text style={styles.sideSquareLabel}>المعرض</Text>
              </Pressable>

              {/* Center Solid Capture Pill (EXACT 1:1 with Screen #4!) */}
              <Pressable
                onPress={() => void onShutter()}
                style={[
                  styles.capturePillBtn,
                  recording && { backgroundColor: '#EF4444' },
                ]}
              >
                <Text style={[styles.capturePillText, recording && { color: '#FFFFFF' }]}>
                  {recording
                    ? `إيقاف 00:${String(recordSeconds).padStart(2, '0')}`
                    : `التقاط (${activeModeLabel})`}
                </Text>
              </Pressable>

              {/* Direct Only Me Vault Shortcut */}
              <Pressable
                onPress={() => navigation.navigate('Vault', { initialTab: 'onlyme' })}
                style={styles.sideSquareAction}
              >
                <View style={styles.onlyMeTile}>
                  <LockIcon size={18} color="#FFFFFF" />
                </View>
                <Text style={[styles.sideSquareLabel, { fontWeight: '800' }]}>أنا فقط</Text>
              </Pressable>
            </View>

            {/* Bottom Mode Switcher: منشور · قصة · ريلز · أنا فقط */}
            <View style={styles.modeRow}>
              {STUDIO_MODES.map((m) => {
                const active = studioMode === m.id;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setStudioMode(m.id);
                    }}
                  >
                    <Text style={[styles.modeText, active && styles.modeTextActive]}>
                      {m.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : (
          <View style={styles.publishWrap}>
            {publishing ? (
              <ActivityIndicator color="#FFFFFF" size="large" />
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.publishRow}
              >
                <Pressable
                  onPress={() =>
                    void publishCaptured(
                      studioMode === 'onlyme'
                        ? 'vault_onlyme'
                        : studioMode === 'post'
                          ? 'post'
                          : studioMode === 'reel'
                            ? 'reel'
                            : 'story'
                    )
                  }
                  style={[styles.pubBtn, { backgroundColor: '#FFFFFF' }]}
                >
                  <Text style={[styles.pubBtnText, { color: '#000000' }]}>
                    {studioMode === 'onlyme'
                      ? 'حفظ في «أنا فقط»'
                      : studioMode === 'post'
                        ? 'نشر بالخلاصة'
                        : studioMode === 'reel'
                          ? 'نشر كريلز'
                          : 'نشر كقصة 24س'}
                  </Text>
                </Pressable>

                {studioMode !== 'onlyme' ? (
                  <Pressable
                    onPress={() => void publishCaptured('vault_onlyme')}
                    style={[styles.pubBtn, { backgroundColor: '#18181B', borderColor: '#FFFFFF', borderWidth: 1 }]}
                  >
                    <LockIcon size={14} color="#FFFFFF" />
                    <Text style={styles.pubBtnText}>حفظ في «أنا فقط»</Text>
                  </Pressable>
                ) : null}

                <Pressable
                  onPress={() => void publishCaptured('vault_memories')}
                  style={[styles.pubBtn, { backgroundColor: 'rgba(255,255,255,0.2)' }]}
                >
                  <Text style={styles.pubBtnText}>حفظ بالذكريات</Text>
                </Pressable>

                <Pressable
                  onPress={() =>
                    setAudience((a) => (a === 'everyone' ? 'close_friends' : 'everyone'))
                  }
                  style={[
                    styles.pubBtn,
                    { backgroundColor: audience === 'close_friends' ? '#16A34A' : 'rgba(255,255,255,0.16)' },
                  ]}
                >
                  <Text style={styles.pubBtnText}>
                    {audience === 'close_friends' ? 'أصدقاء مقربون ✓' : 'للجميع'}
                  </Text>
                </Pressable>
              </ScrollView>
            )}
          </View>
        )}
      </View>

      {/* Text Caption Modal */}
      <Modal
        visible={textModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setTextModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.textCard, { backgroundColor: colors.bgSurface }]}>
            <Text style={{ color: colors.textPrimary, fontWeight: '800', fontSize: 16 }}>
              إضافة نص على اللقطة
            </Text>
            <TextInput
              value={customText}
              onChangeText={setCustomText}
              placeholder="اكتب جملة تظهر فوق الصورة أو الفيديو..."
              placeholderTextColor={colors.textMuted}
              style={[styles.textInput, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
            />
            <Pressable
              onPress={() => setTextModalOpen(false)}
              style={[styles.doneBtn, { backgroundColor: colors.textPrimary }]}
            >
              <Text style={{ color: colors.bgSurface, fontWeight: '700' }}>تم</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Instagram-style Recents Gallery Drawer */}
      <Modal
        visible={galleryOpen}
        animationType="slide"
        onRequestClose={() => setGalleryOpen(false)}
      >
        <SafeAreaView style={styles.galleryRoot}>
          <View style={styles.galleryHeader}>
            <Pressable onPress={() => setGalleryOpen(false)}>
              <CloseIcon size={22} color="#FFFFFF" />
            </Pressable>
            <Text style={styles.galleryTitle}>أحدث الصور والفيديوهات (Recents)</Text>
            <View style={{ width: 22 }} />
          </View>
          <FlatList
            data={recents}
            keyExtractor={(item) => item.id}
            numColumns={3}
            renderItem={({ item }) => (
              <Pressable
                onPress={async () => {
                  const info = await MediaLibrary.getAssetInfoAsync(item.id);
                  const uri = info.localUri || item.uri;
                  setCaptured({
                    uri,
                    kind: item.mediaType === 'video' ? 'video' : 'photo',
                  });
                  setGalleryOpen(false);
                }}
                style={styles.recentTile}
              >
                <Image source={{ uri: item.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
                {item.mediaType === 'video' ? (
                  <View style={styles.durBadge}>
                    <Text style={styles.durText}>{Math.round(item.duration)}s</Text>
                  </View>
                ) : null}
              </Pressable>
            )}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  permRoot: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
    gap: 12,
  },
  permTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', textAlign: 'center' },
  permSub: { color: 'rgba(255,255,255,0.75)', fontSize: 14, textAlign: 'center', lineHeight: 21 },
  permBtn: { marginTop: 10, backgroundColor: '#FFFFFF', paddingHorizontal: 28, paddingVertical: 14, borderRadius: 999 },
  permBtnText: { color: '#000000', fontWeight: '800', fontSize: 15 },
  permAltBtn: { paddingVertical: 10 },
  permAltText: { color: '#38BDF8', fontWeight: '700', fontSize: 14 },
  topBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 20,
  },
  glassCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(0,0,0,0.44)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCenterPill: {
    backgroundColor: 'rgba(0,0,0,0.48)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    maxWidth: '62%',
  },
  topFilterBadge: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  sideGlassRail: {
    position: 'absolute',
    end: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.38)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 10,
    zIndex: 20,
  },
  sideToolBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideToolBtnActive: { backgroundColor: 'rgba(255,255,255,0.22)' },
  aaText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
  speedText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  recTimer: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(220,38,38,0.9)',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    zIndex: 20,
  },
  recRedDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF' },
  recTimerText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  bottomDock: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    gap: 12,
    zIndex: 20,
  },
  catRow: { paddingHorizontal: 16, gap: 7 },
  catPill: {
    paddingHorizontal: 12,
    paddingVertical: 5.5,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.48)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  catLabel: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' },
  lensWheelRow: { paddingHorizontal: 16, gap: 12, alignItems: 'center', paddingVertical: 4 },
  lensNode: { width: 66, alignItems: 'center', gap: 5 },
  lensCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.52)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lensCircleActive: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 3.5,
    borderColor: '#FFFFFF',
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
  },
  overlayBadgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  lensName: { color: '#FFFFFF', fontSize: 10.5, fontWeight: '700', textAlign: 'center' },
  captureBlock: { gap: 12 },
  shutterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 26,
  },
  sideSquareAction: { alignItems: 'center', gap: 4 },
  galleryTile: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.78)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  onlyMeTile: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.35)',
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideSquareLabel: { color: '#FFFFFF', fontSize: 10.5, fontWeight: '600' },
  capturePillBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  capturePillText: { color: '#000000', fontSize: 13.5, fontWeight: '800' },
  modeRow: { flexDirection: 'row', justifyContent: 'center', gap: 24 },
  modeText: { color: 'rgba(255,255,255,0.56)', fontSize: 13, fontWeight: '600' },
  modeTextActive: { color: '#FFFFFF', fontWeight: '800' },
  publishWrap: { paddingVertical: 8 },
  publishRow: { paddingHorizontal: 16, gap: 10 },
  pubBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 999,
  },
  pubBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 24 },
  textCard: { borderRadius: 20, padding: 18, gap: 12 },
  textInput: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  doneBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  galleryRoot: { flex: 1, backgroundColor: '#000000' },
  galleryHeader: {
    height: 52,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  galleryTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  recentTile: { width: SCREEN_W / 3, height: SCREEN_W / 3, borderWidth: 0.5, borderColor: '#000' },
  durBadge: {
    position: 'absolute',
    bottom: 6,
    end: 6,
    backgroundColor: 'rgba(0,0,0,0.68)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  durText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
});
