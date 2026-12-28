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
import { useVideoPlayer, VideoView } from 'expo-video';
import { Canvas, ColorMatrix, Image as SkiaImage, useImage } from '@shopify/react-native-skia';
import { captureRef } from 'react-native-view-shot';
import { CameraOverlayRenderer } from '../components/CameraOverlayRenderer';
import {
  CloseIcon,
  FlashIcon,
  FlipCameraIcon,
  LockIcon,
  SparklesIcon,
  VaultIcon,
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
  | 'cinema'
  | 'mood'
  | 'art'
  | 'funny'
  | 'frames'
  | 'stamps';

const CATEGORIES: { id: StudioCategory; label: string }[] = [
  { id: 'beauty', label: 'تجميل (12)' },
  { id: 'funny', label: 'مضحك ووجه (17)' },
  { id: 'cinema', label: 'سينما (16)' },
  { id: 'frames', label: 'إطارات (16)' },
  { id: 'mood', label: 'مزاج (16)' },
  { id: 'art', label: 'فن ونيون (20)' },
  { id: 'stamps', label: 'طوابع (15)' },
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

  const [facing, setFacing] = useState<'front' | 'back'>('front');
  const [torch, setTorch] = useState(false);
  const [captureMode, setCaptureMode] = useState<'photo' | 'video'>(
    route?.params?.initialTarget === 'reel' ? 'video' : 'photo'
  );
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

  useEffect(() => {
    if (!recording) return;
    const interval = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [recording]);

  const loadRecents = async () => {
    const perm = await MediaLibrary.requestPermissionsAsync();
    if (!perm.granted) {
      // Fallback to native ImagePicker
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

  const onShutter = async () => {
    if (!cameraRef.current) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (captureMode === 'photo') {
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
    target: 'story' | 'post' | 'reel' | 'vault_memories' | 'vault_secret'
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

      if (target === 'vault_memories' || target === 'vault_secret') {
        const res = await saveToVaultNative({
          userId,
          uri: finalUri,
          mimeType: mime,
          mediaType: isVideo ? 'video' : 'photo',
          caption: customText,
          filterId: selectedFilter.id,
          isSecret: target === 'vault_secret',
        });
        if (res.error) {
          showToast(res.error);
          return;
        }
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        showToast(
          target === 'vault_secret'
            ? 'تم الحفظ في الخزنة السرية (لعيوني فقط) بنجاح!'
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

  // Permission Prompt
  if (!camPerm?.granted) {
    return (
      <SafeAreaView style={styles.permRoot}>
        <SparklesIcon size={42} color="#FFFFFF" />
        <Text style={styles.permTitle}>استوديو كاميرا إيجي غرام (112 فلتر مجاني)</Text>
        <Text style={styles.permSub}>
          فلاتر تجميل البشرة، فلاتر مضحكة وأقنعة، تصوير فيديو حي، وحفظ مباشر في خزنة الذكريات.
        </Text>
        <Pressable
          onPress={() => void requestCamPerm()}
          style={styles.permBtn}
        >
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
      {/* Live Camera OR Captured Skia GPU Composite Preview */}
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
            mode={captureMode === 'video' ? 'video' : 'picture'}
          />
          {selectedFilter.previewTint !== 'transparent' ? (
            <View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, { backgroundColor: selectedFilter.previewTint }]}
            />
          ) : null}
          <CameraOverlayRenderer overlay={selectedOverlay} customText={customText} />
        </View>
      ) : null}

      {/* Top Controls Bar */}
      <View style={[styles.topBar, { top: insets.top + 8 }]}>
        <Pressable
          onPress={() => {
            if (captured) setCaptured(null);
            else if (navigation.canGoBack()) navigation.goBack();
          }}
          style={styles.glassCircle}
        >
          <CloseIcon size={20} color="#FFFFFF" />
        </Pressable>

        <View style={styles.topCenterPill}>
          <Text style={styles.topFilterBadge} numberOfLines={1}>
            {selectedFilter.name}
            {selectedOverlay.renderKind !== 'none' ? ` + ${selectedOverlay.name}` : ''}
          </Text>
        </View>

        <View style={styles.topRightCol}>
          {!captured ? (
            <>
              <Pressable onPress={() => setFacing((f) => (f === 'front' ? 'back' : 'front'))} style={styles.glassCircle}>
                <FlipCameraIcon size={20} color="#FFFFFF" />
              </Pressable>
              <Pressable onPress={() => setTorch((t) => !t)} style={styles.glassCircle}>
                <FlashIcon size={19} color={torch ? '#FDE047' : '#FFFFFF'} off={!torch} />
              </Pressable>
            </>
          ) : null}
          <Pressable onPress={() => setTextModalOpen(true)} style={styles.glassCircle}>
            <Text style={styles.aaText}>Aa</Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate('Vault')} style={styles.glassCircle}>
            <VaultIcon size={19} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* Recording Timer Pill */}
      {recording ? (
        <View style={[styles.recTimer, { top: insets.top + 62 }]}>
          <View style={styles.recRedDot} />
          <Text style={styles.recTimerText}>
            00:{String(recordSeconds).padStart(2, '0')}
          </Text>
        </View>
      ) : null}

      {/* Bottom Studio Dock: 112+ Filter Categories + Tray + Shutter OR Publish Actions */}
      <View style={[styles.bottomDock, { paddingBottom: Math.max(insets.bottom, 14) + 74 }]}>
        {/* Category Tabs */}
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
                style={[
                  styles.catPill,
                  active && { backgroundColor: '#FFFFFF' },
                ]}
              >
                <Text style={[styles.catLabel, active && { color: '#000000' }]}>{cat.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Horizontal Filter / Overlay Carousel */}
        {isColorCategory ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterCarousel}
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
                  style={styles.filterNode}
                >
                  <View
                    style={[
                      styles.filterSwatch,
                      { backgroundColor: flt.swatch },
                      active && styles.filterSwatchActive,
                    ]}
                  />
                  <Text style={styles.filterName} numberOfLines={1}>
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
            contentContainerStyle={styles.filterCarousel}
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
                  style={styles.filterNode}
                >
                  <View
                    style={[
                      styles.overlaySwatch,
                      { borderColor: active ? '#FFFFFF' : 'rgba(255,255,255,0.3)', backgroundColor: ov.accent },
                    ]}
                  >
                    <Text style={styles.overlayBadgeText}>{ov.badge}</Text>
                  </View>
                  <Text style={styles.filterName} numberOfLines={1}>
                    {ov.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* Shutter Row OR Post-Capture Publish Bar */}
        {!captured ? (
          <View style={styles.shutterSection}>
            <View style={styles.modeRow}>
              <Pressable onPress={() => setCaptureMode('photo')}>
                <Text
                  style={[
                    styles.modeText,
                    captureMode === 'photo' && styles.modeTextActive,
                  ]}
                >
                  صورة
                </Text>
              </Pressable>
              <Pressable onPress={() => setCaptureMode('video')}>
                <Text
                  style={[
                    styles.modeText,
                    captureMode === 'video' && styles.modeTextActive,
                  ]}
                >
                  فيديو
                </Text>
              </Pressable>
            </View>

            <View style={styles.shutterBar}>
              <Pressable onPress={() => void loadRecents()} style={styles.galleryBtn}>
                <Text style={styles.galleryBtnText}>المعرض</Text>
              </Pressable>

              <Pressable
                onPress={() => void onShutter()}
                style={[styles.shutterOuter, recording && { borderColor: '#EF4444' }]}
              >
                <View
                  style={[
                    styles.shutterInner,
                    captureMode === 'video' && { backgroundColor: '#EF4444' },
                    recording && { width: 30, height: 30, borderRadius: 8 },
                  ]}
                />
              </Pressable>

              <Pressable
                onPress={() =>
                  setAudience((a) => (a === 'everyone' ? 'close_friends' : 'everyone'))
                }
                style={[
                  styles.audienceBtn,
                  audience === 'close_friends' && { backgroundColor: '#16A34A' },
                ]}
              >
                <Text style={styles.galleryBtnText}>
                  {audience === 'close_friends' ? 'مقربون' : 'الجميع'}
                </Text>
              </Pressable>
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
                  onPress={() => void publishCaptured('story')}
                  style={[styles.pubBtn, { backgroundColor: '#FFFFFF' }]}
                >
                  <Text style={[styles.pubBtnText, { color: '#000000' }]}>نشر كقصة 24س</Text>
                </Pressable>
                <Pressable
                  onPress={() => void publishCaptured('vault_memories')}
                  style={[styles.pubBtn, { backgroundColor: '#0EA5E9' }]}
                >
                  <Text style={styles.pubBtnText}>حفظ بالذكريات</Text>
                </Pressable>
                <Pressable
                  onPress={() => void publishCaptured('vault_secret')}
                  style={[styles.pubBtn, { backgroundColor: '#18181B', borderColor: '#F5B82E', borderWidth: 1 }]}
                >
                  <LockIcon size={14} color="#F5B82E" />
                  <Text style={[styles.pubBtnText, { color: '#F5B82E' }]}>الخزنة السرية</Text>
                </Pressable>
                <Pressable
                  onPress={() => void publishCaptured(captured.kind === 'video' ? 'reel' : 'post')}
                  style={[styles.pubBtn, { backgroundColor: '#16A34A' }]}
                >
                  <Text style={styles.pubBtnText}>
                    {captured.kind === 'video' ? 'نشر كريلز' : 'نشر بالخلاصة'}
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

      {/* Instagram-style Recents Gallery Drawer (like Screenshot #6!) */}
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
  permBtn: {
    marginTop: 10,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 999,
  },
  permBtnText: { color: '#000000', fontWeight: '800', fontSize: 15 },
  permAltBtn: { paddingVertical: 10 },
  permAltText: { color: '#38BDF8', fontWeight: '700', fontSize: 14 },
  topBar: {
    position: 'absolute',
    left: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    zIndex: 20,
  },
  glassCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.48)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aaText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  topCenterPill: {
    backgroundColor: 'rgba(0,0,0,0.48)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    maxWidth: '52%',
  },
  topFilterBadge: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  topRightCol: { gap: 10 },
  recTimer: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(220,38,38,0.88)',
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
    paddingTop: 12,
    backgroundColor: 'rgba(0,0,0,0.42)',
    gap: 10,
    zIndex: 20,
  },
  catRow: { paddingHorizontal: 14, gap: 8 },
  catPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  catLabel: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  filterCarousel: { paddingHorizontal: 14, gap: 12 },
  filterNode: { width: 64, alignItems: 'center', gap: 4 },
  filterSwatch: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  filterSwatchActive: { borderColor: '#FFFFFF', borderWidth: 3.5, transform: [{ scale: 1.08 }] },
  overlaySwatch: {
    width: 50,
    height: 50,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayBadgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  filterName: { color: '#FFFFFF', fontSize: 10.5, fontWeight: '600', textAlign: 'center' },
  shutterSection: { gap: 10, paddingTop: 4 },
  modeRow: { flexDirection: 'row', justifyContent: 'center', gap: 22 },
  modeText: { color: 'rgba(255,255,255,0.6)', fontSize: 13.5, fontWeight: '700' },
  modeTextActive: { color: '#FFFFFF', textDecorationLine: 'underline' },
  shutterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
  },
  galleryBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  audienceBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  galleryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  shutterOuter: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#FFFFFF',
  },
  publishWrap: { paddingVertical: 8 },
  publishRow: { paddingHorizontal: 14, gap: 10 },
  pubBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 999,
  },
  pubBtnText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 24,
  },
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
