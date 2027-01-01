import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { StatusBar } from 'expo-status-bar';
import { useVideoPlayer, VideoView } from 'expo-video';
import {
  Canvas,
  ColorMatrix,
  Image as SkiaImage,
  useImage,
  type SkImage,
} from '@shopify/react-native-skia';
import { captureRef } from 'react-native-view-shot';
import { CameraOverlayRenderer } from '../components/CameraOverlayRenderer';
import { LensPreviewIcon } from '../components/LensPreviewIcon';
import {
  CameraIcon,
  CloseIcon,
  ExposureSunIcon,
  FlashIcon,
  FlipCameraIcon,
  GalleryFrameIcon,
  GridLinesIcon,
  LockIcon,
  TimerClockIcon,
} from '../components/Icons';
import {
  CAMERA_COLOR_FILTERS,
  CAMERA_FUNNY_OVERLAYS,
  getLiveViewfinderGradient,
  interpolateColorMatrix,
  type CameraColorFilter,
  type CameraFunnyOverlay,
} from '../data/cameraFilters';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { saveToVaultNative, uploadMediaNative } from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

// Editorial studio portrait fallback for Skia GPU filter lens previews when phone photo permission isn't granted yet
const FILTER_SAMPLE_ASSET = require('../../assets/camera/filter-sample.jpg');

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
  { id: 'reel', label: 'كليبس' },
  { id: 'onlyme', label: 'أنا فقط' },
];

const INTENSITY_STEPS = [0.25, 0.5, 0.75, 1.0] as const;

const SkiaFilteredPhoto: React.FC<{
  uri: string;
  matrix: number[];
  width: number;
  height: number;
}> = ({ uri, matrix, width, height }) => {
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
        <ColorMatrix matrix={matrix} />
      </SkiaImage>
    </Canvas>
  );
};

/**
 * Real GPU-graded circular filter lens thumbnail using ONE shared SkImage handle
 * (VSCO / Instagram / Apple Photographic Styles standard — zero flat paint circles!)
 */
const SkiaLensThumb = React.memo<{
  skImg: SkImage | null;
  fallbackUri: string | null;
  filter: CameraColorFilter;
  active: boolean;
}>(({ skImg, fallbackUri, filter, active }) => {
  const dim = active ? 62 : 48;
  return (
    <View
      style={[
        styles.gpuLensRing,
        {
          width: dim,
          height: dim,
          borderRadius: dim / 2,
          borderWidth: active ? 3 : 1.6,
          borderColor: active ? '#FFFFFF' : 'rgba(255,255,255,0.48)',
        },
        active && styles.gpuLensRingActive,
      ]}
    >
      <View style={styles.gpuLensClip}>
        {skImg ? (
          <Canvas style={{ width: dim, height: dim }}>
            <SkiaImage image={skImg} x={0} y={0} width={dim} height={dim} fit="cover">
              <ColorMatrix matrix={filter.matrix} />
            </SkiaImage>
          </Canvas>
        ) : (
          <>
            <Image
              source={fallbackUri ? { uri: fallbackUri } : FILTER_SAMPLE_ASSET}
              style={{ width: dim, height: dim }}
              contentFit="cover"
            />
            {filter.previewTint !== 'transparent' ? (
              <View
                pointerEvents="none"
                style={[StyleSheet.absoluteFill, { backgroundColor: filter.previewTint }]}
              />
            ) : null}
          </>
        )}
      </View>
    </View>
  );
});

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
  const [skinGlow, setSkinGlow] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [timerSec, setTimerSec] = useState<0 | 3 | 10>(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [zoomStep, setZoomStep] = useState<0 | 1 | 2>(0); // 1x | 1.5x | 2x
  const [studioMode, setStudioMode] = useState<StudioTargetMode>(initialMode);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const [activeCategory, setActiveCategory] = useState<StudioCategory>('beauty');
  const [selectedFilter, setSelectedFilter] = useState<CameraColorFilter>(CAMERA_COLOR_FILTERS[0]);
  const [filterIntensity, setFilterIntensity] = useState<number>(0.85);
  const [selectedOverlay, setSelectedOverlay] = useState<CameraFunnyOverlay>(CAMERA_FUNNY_OVERLAYS[0]);
  const [customText, setCustomText] = useState('');
  const [textModalOpen, setTextModalOpen] = useState(false);
  const [audience, setAudience] = useState<'everyone' | 'close_friends'>('everyone');

  // Real latest photo straight from the user's iPhone Photo Library!
  const [latestPhonePhotoUri, setLatestPhonePhotoUri] = useState<string | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [recents, setRecents] = useState<MediaLibrary.Asset[]>([]);

  // Captured / picked media editor state
  const [captured, setCaptured] = useState<{ uri: string; kind: 'photo' | 'video' } | null>(null);
  const [publishing, setPublishing] = useState(false);

  const isVideoMode = studioMode === 'reel';
  const zoomValue = zoomStep === 0 ? 0 : zoomStep === 1 ? 0.14 : 0.32;
  const zoomLabel = zoomStep === 0 ? '1x' : zoomStep === 1 ? '1.5x' : '2x';

  // Single shared GPU SkImage decoded ONCE for all 64 filter lens previews!
  const sampleSkImg = useImage(FILTER_SAMPLE_ASSET);
  const userLatestSkImg = useImage(latestPhonePhotoUri ?? null);
  const activeLensSkImg = userLatestSkImg || sampleSkImg;

  // Automatically fetch the latest photo from the user's phone on mount (Instagram/Snapchat Gallery tile!)
  const fetchLatestPhoneThumb = useCallback(async () => {
    try {
      let perm = await MediaLibrary.getPermissionsAsync();
      if (!perm.granted && perm.canAskAgain) {
        perm = await MediaLibrary.requestPermissionsAsync();
      }
      if (!perm.granted) return;
      const res = await MediaLibrary.getAssetsAsync({
        first: 1,
        mediaType: [MediaLibrary.MediaType.photo],
        sortBy: [[MediaLibrary.SortBy.creationTime, false]],
      });
      const latest = res.assets[0];
      if (latest) {
        const info = await MediaLibrary.getAssetInfoAsync(latest.id);
        setLatestPhonePhotoUri(info.localUri || latest.uri);
      }
    } catch {
      // Keep graceful GalleryFrameIcon fallback if permission denied
    }
  }, []);

  useEffect(() => {
    if (isFocused) {
      void fetchLatestPhoneThumb();
    }
  }, [isFocused, fetchLatestPhoneThumb]);

  useEffect(() => {
    if (!recording) return;
    const interval = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [recording]);

  const effectiveMatrix = useMemo(
    () => interpolateColorMatrix(selectedFilter.matrix, filterIntensity),
    [selectedFilter.matrix, filterIntensity]
  );

  const liveGradientColors = useMemo(
    () => getLiveViewfinderGradient(selectedFilter, filterIntensity),
    [selectedFilter, filterIntensity]
  );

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
    if (res.assets[0]) {
      const firstInfo = await MediaLibrary.getAssetInfoAsync(res.assets[0].id);
      setLatestPhonePhotoUri(firstInfo.localUri || res.assets[0].uri);
    }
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

  const executeCaptureNow = async () => {
    if (!cameraRef.current) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (!isVideoMode) {
      try {
        const photo = await cameraRef.current.takePictureAsync({ quality: 0.92 });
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

  const onShutter = async () => {
    if (countdown !== null) return;
    if (recording) {
      await executeCaptureNow();
      return;
    }
    if (timerSec > 0) {
      let rem = timerSec;
      setCountdown(rem);
      const tick = setInterval(() => {
        rem -= 1;
        if (rem <= 0) {
          clearInterval(tick);
          setCountdown(null);
          void executeCaptureNow();
        } else {
          void Haptics.selectionAsync();
          setCountdown(rem);
        }
      }, 1000);
      return;
    }
    await executeCaptureNow();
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
          showToast(up.error || 'تعذر رفع مقطع كليبس.');
          return;
        }
        const { error } = await supabase.from('reels').insert({
          author_type: authorType,
          author_id: activeIdentity.id,
          author_user_id: userId,
          title: customText.trim() || `كليبس إيجي غرام (${selectedFilter.name})`,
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
        showToast('تم نشر مقطع كليبس بنجاح!');
        setCaptured(null);
      }
    } finally {
      setPublishing(false);
    }
  };

  if (!camPerm?.granted) {
    return (
      <SafeAreaView style={styles.permRoot}>
        {isFocused ? <StatusBar style="light" /> : null}
        <CameraIcon size={44} color="#FFFFFF" />
        <Text style={styles.permTitle}>استوديو كاميرا إيجي غرام (112 فلتر مجاني)</Text>
        <Text style={styles.permSub}>
          فلاتر تجميل وسينما حقيقية، عدسات مضحكة وأقنعة، تصوير كليبس، وحفظ مباشر في خزنة «أنا فقط».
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

  return (
    <View style={styles.root}>
      {/* Always crisp WHITE iPhone Status Bar (clock, 5G, battery) over dark Camera! */}
      {isFocused ? <StatusBar style="light" /> : null}

      {/* 100% Edge-to-Edge Live Camera OR Full 20-Float Skia GPU Composite Preview */}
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
                matrix={effectiveMatrix}
                width={SCREEN_W}
                height={SCREEN_H}
              />
            ) : (
              <CapturedVideoPreview uri={captured.uri} />
            )}
            {selectedFilter.id !== 'normal' && captured.kind === 'video' ? (
              <LinearGradient
                colors={liveGradientColors}
                pointerEvents="none"
                style={StyleSheet.absoluteFill}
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
            zoom={zoomValue}
            mode={isVideoMode ? 'video' : 'picture'}
          />
          {/* Subtle Photographic Multi-Stop Viewfinder Grade */}
          {selectedFilter.id !== 'normal' ? (
            <LinearGradient
              colors={liveGradientColors}
              start={{ x: 0.1, y: 0 }}
              end={{ x: 0.9, y: 1 }}
              pointerEvents="none"
              style={StyleSheet.absoluteFill}
            />
          ) : null}
          {skinGlow ? (
            <LinearGradient
              colors={['rgba(255,248,236,0.06)', 'transparent', 'rgba(255,244,230,0.04)']}
              pointerEvents="none"
              style={StyleSheet.absoluteFill}
            />
          ) : null}
          {/* Optional Pro 3x3 Rule-of-Thirds Photography Grid */}
          {showGrid ? (
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <View style={[styles.gridLineV, { left: '33.33%' }]} />
              <View style={[styles.gridLineV, { left: '66.66%' }]} />
              <View style={[styles.gridLineH, { top: '33.33%' }]} />
              <View style={[styles.gridLineH, { top: '66.66%' }]} />
            </View>
          ) : null}
          <CameraOverlayRenderer overlay={selectedOverlay} customText={customText} />
        </View>
      ) : null}

      {/* Soft cinematic edge gradients for razor-sharp white controls */}
      <LinearGradient
        colors={['rgba(0,0,0,0.52)', 'transparent', 'transparent', 'rgba(0,0,0,0.84)']}
        locations={[0, 0.22, 0.56, 1]}
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      />

      {/* Big Centered Countdown Overlay when 3s/10s timer active */}
      {countdown !== null ? (
        <View pointerEvents="none" style={styles.countdownOverlay}>
          <Text style={styles.countdownNumber}>{countdown}</Text>
        </View>
      ) : null}

      {/* Top Minimal Pro Camera Bar */}
      <View style={[styles.topBar, { top: insets.top + 8 }]}>
        <Pressable onPress={onCloseStudio} style={styles.glassCircle}>
          <CloseIcon size={19} color="#FFFFFF" />
        </Pressable>

        <View style={styles.topCenterPill}>
          <Text style={styles.topFilterBadge} numberOfLines={1}>
            {selectedOverlay.renderKind !== 'none'
              ? `${selectedOverlay.name} · ${selectedFilter.name}`
              : `${selectedFilter.name} · 112 فلتر`}
          </Text>
        </View>

        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            setFacing((f) => (f === 'front' ? 'back' : 'front'));
          }}
          style={styles.glassCircle}
        >
          <FlipCameraIcon size={19} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* Pro Camera Side Controls Rail (Zero AI icons — authentic Halide/Instagram/Snap tools!) */}
      <View style={[styles.sideGlassRail, { top: insets.top + 68 }]}>
        <Pressable onPress={() => setTorch((t) => !t)} style={styles.sideToolBtn}>
          <FlashIcon size={18} color={torch ? '#FDE047' : '#FFFFFF'} off={!torch} />
        </Pressable>

        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            setSkinGlow((b) => !b);
            showToast(!skinGlow ? 'إشراقة البشرة الطبيعية: مفعّلة' : 'إشراقة البشرة: متوقفة');
          }}
          style={[styles.sideToolBtn, skinGlow && styles.sideToolBtnActive]}
        >
          <ExposureSunIcon size={18} color={skinGlow ? '#FDE68A' : '#FFFFFF'} />
        </Pressable>

        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            setTimerSec((prev) => (prev === 0 ? 3 : prev === 3 ? 10 : 0));
          }}
          style={[styles.sideToolBtn, timerSec > 0 && styles.sideToolBtnActive]}
        >
          {timerSec > 0 ? (
            <Text style={styles.timerValText}>{timerSec}s</Text>
          ) : (
            <TimerClockIcon size={18} color="#FFFFFF" />
          )}
        </Pressable>

        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            setShowGrid((g) => !g);
          }}
          style={[styles.sideToolBtn, showGrid && styles.sideToolBtnActive]}
        >
          <GridLinesIcon size={17} color="#FFFFFF" />
        </Pressable>

        <Pressable onPress={() => setTextModalOpen(true)} style={styles.sideToolBtn}>
          <Text style={styles.aaText}>Aa</Text>
        </Pressable>

        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            setZoomStep((z) => ((z + 1) % 3) as 0 | 1 | 2);
          }}
          style={styles.sideToolBtn}
        >
          <Text style={styles.speedText}>{zoomLabel}</Text>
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

      {/* Bottom Pro Studio Controls: Intensity + Categories + Real GPU Lenses + Iconic Shutter Ring */}
      <View style={[styles.bottomDock, { paddingBottom: Math.max(insets.bottom, 12) + 6 }]}>
        {/* VSCO / Instagram Precision Filter Intensity Bar (shown when a color filter is active) */}
        {isColorCategory && selectedFilter.id !== 'normal' ? (
          <View style={styles.intensityRow}>
            <Text style={styles.intensityLabel}>حدة الفلتر</Text>
            <View style={styles.intensityTrack}>
              {INTENSITY_STEPS.map((val) => {
                const active = Math.abs(filterIntensity - val) < 0.13;
                return (
                  <Pressable
                    key={val}
                    onPress={() => {
                      void Haptics.selectionAsync();
                      setFilterIntensity(val);
                    }}
                    style={[styles.intensityChip, active && styles.intensityChipActive]}
                  >
                    <Text style={[styles.intensityChipText, active && { color: '#000000' }]}>
                      {Math.round(val * 100)}%
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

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

        {/* Real GPU Photo-Graded Lens Carousel (64 Color Filters) OR Bespoke SVG Medallions (48 Lenses) */}
        {isColorCategory ? (
          <FlatList
            horizontal
            data={visibleColorFilters}
            keyExtractor={(item) => item.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.lensWheelRow}
            initialNumToRender={7}
            maxToRenderPerBatch={6}
            windowSize={5}
            renderItem={({ item: flt }) => {
              const active = selectedFilter.id === flt.id;
              return (
                <Pressable
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setSelectedFilter(flt);
                  }}
                  style={styles.lensNode}
                >
                  <SkiaLensThumb
                    skImg={activeLensSkImg}
                    fallbackUri={latestPhonePhotoUri}
                    filter={flt}
                    active={active}
                  />
                  <Text
                    style={[styles.lensName, active && { color: '#FFFFFF', fontWeight: '800' }]}
                    numberOfLines={1}
                  >
                    {flt.name}
                  </Text>
                </Pressable>
              );
            }}
          />
        ) : (
          <FlatList
            horizontal
            data={visibleOverlays}
            keyExtractor={(item) => item.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.lensWheelRow}
            initialNumToRender={7}
            renderItem={({ item: ov }) => {
              const active = selectedOverlay.id === ov.id;
              const dim = active ? 62 : 48;
              return (
                <Pressable
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setSelectedOverlay(ov);
                  }}
                  style={styles.lensNode}
                >
                  <View
                    style={[
                      styles.medallionCircle,
                      {
                        width: dim,
                        height: dim,
                        borderRadius: dim / 2,
                        borderWidth: active ? 3 : 1.5,
                        borderColor: active ? '#FFFFFF' : 'rgba(255,255,255,0.34)',
                      },
                      active && styles.gpuLensRingActive,
                    ]}
                  >
                    <LensPreviewIcon
                      renderKind={ov.renderKind}
                      accent={ov.accent}
                      badge={ov.badge}
                      size={active ? 30 : 24}
                    />
                  </View>
                  <Text
                    style={[styles.lensName, active && { color: '#FFFFFF', fontWeight: '800' }]}
                    numberOfLines={1}
                  >
                    {ov.name}
                  </Text>
                </Pressable>
              );
            }}
          />
        )}

        {/* Capture Row OR Post-Capture Publish Bar */}
        {!captured ? (
          <View style={styles.captureBlock}>
            <View style={styles.shutterBar}>
              {/* Real Latest Phone Photo Thumbnail -> Gallery Recents (Zero AI Sparkles!) */}
              <Pressable onPress={() => void loadRecents()} style={styles.sideSquareAction}>
                <View style={styles.galleryTile}>
                  {latestPhonePhotoUri ? (
                    <Image
                      source={{ uri: latestPhonePhotoUri }}
                      style={StyleSheet.absoluteFill}
                      contentFit="cover"
                    />
                  ) : (
                    <GalleryFrameIcon size={21} color="#FFFFFF" />
                  )}
                </View>
                <Text style={styles.sideSquareLabel}>المعرض</Text>
              </Pressable>

              {/* Iconic Flagship Circular Shutter Ring (Tap Photo / Tap-Record Video for Reels!) */}
              <Pressable
                onPress={() => void onShutter()}
                style={[
                  styles.shutterOuterRing,
                  isVideoMode && { borderColor: '#FCA5A5' },
                  recording && { borderColor: '#EF4444' },
                ]}
              >
                <View
                  style={[
                    styles.shutterInnerCore,
                    isVideoMode && { backgroundColor: '#EF4444' },
                    recording && styles.shutterRecordingStop,
                  ]}
                />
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
                          ? 'نشر في كليبس'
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
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  gridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  countdownOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 35,
  },
  countdownNumber: {
    color: '#FFFFFF',
    fontSize: 96,
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 16,
  },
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
    borderColor: 'rgba(255,255,255,0.2)',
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
    backgroundColor: 'rgba(0,0,0,0.4)',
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
  timerValText: { color: '#FDE68A', fontSize: 11.5, fontWeight: '800' },
  aaText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
  speedText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' },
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
    gap: 10,
    zIndex: 20,
  },
  intensityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 20,
  },
  intensityLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: '700' },
  intensityTrack: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.46)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    padding: 3,
    gap: 4,
  },
  intensityChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  intensityChipActive: { backgroundColor: '#FFFFFF' },
  intensityChipText: { color: '#FFFFFF', fontSize: 10.5, fontWeight: '800' },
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
  lensWheelRow: { paddingHorizontal: 16, gap: 11, alignItems: 'center', paddingVertical: 4 },
  lensNode: { width: 68, alignItems: 'center', gap: 5 },
  gpuLensRing: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111113',
  },
  gpuLensRingActive: {
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
  },
  gpuLensClip: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    borderRadius: 999,
  },
  medallionCircle: {
    backgroundColor: 'rgba(18,18,22,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lensName: { color: 'rgba(255,255,255,0.88)', fontSize: 10.5, fontWeight: '600', textAlign: 'center' },
  captureBlock: { gap: 12 },
  shutterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 28,
  },
  sideSquareAction: { alignItems: 'center', gap: 4 },
  galleryTile: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.8,
    borderColor: 'rgba(255,255,255,0.78)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(24,24,27,0.72)',
  },
  onlyMeTile: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.36)',
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sideSquareLabel: { color: '#FFFFFF', fontSize: 10.5, fontWeight: '600' },
  shutterOuterRing: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  shutterInnerCore: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#FFFFFF',
  },
  shutterRecordingStop: {
    width: 28,
    height: 28,
    borderRadius: 7,
    backgroundColor: '#EF4444',
  },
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
