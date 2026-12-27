import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { uploadMediaNative } from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Create'>;
type CreateMode = 'post' | 'reel' | 'story' | 'page';

export const CreateScreen: React.FC<Props> = ({ route, navigation }) => {
  const { colors, userId, activeIdentity, refreshWorkspace, showToast } = useApp();
  const [mode, setMode] = useState<CreateMode>(route.params?.initialMode || 'post');
  const [body, setBody] = useState('');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [pageHandle, setPageHandle] = useState('');
  const [pageCategory, setPageCategory] = useState('علامة تجارية');
  const [mediaUri, setMediaUri] = useState<string | null>(null);
  const [mediaMime, setMediaMime] = useState<string>('image/jpeg');
  const [submitting, setSubmitting] = useState(false);

  const pickMedia = async (fromCamera: boolean) => {
    const isReel = mode === 'reel';
    if (fromCamera) {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        showToast('يرجى السماح بالوصول إلى الكاميرا.');
        return;
      }
      const res = await ImagePicker.launchCameraAsync({
        mediaTypes: isReel ? ['videos'] : ['images'],
        quality: 0.85,
        videoMaxDuration: 60,
      });
      if (!res.canceled && res.assets[0]) {
        setMediaUri(res.assets[0].uri);
        setMediaMime(res.assets[0].mimeType || (isReel ? 'video/mp4' : 'image/jpeg'));
      }
    } else {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showToast('يرجى السماح بالوصول إلى مكتبة الصور.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: isReel ? ['videos', 'images'] : ['images'],
        quality: 0.85,
      });
      if (!res.canceled && res.assets[0]) {
        setMediaUri(res.assets[0].uri);
        setMediaMime(res.assets[0].mimeType || (isReel ? 'video/mp4' : 'image/jpeg'));
      }
    }
  };

  const publish = async () => {
    if (!userId || !activeIdentity || submitting) return;
    setSubmitting(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const authorType = activeIdentity.kind === 'page' ? 'page' : 'profile';

      if (mode === 'post') {
        if (!body.trim() && !mediaUri) {
          showToast('أضف نصاً أو صورة قبل النشر.');
          return;
        }
        let mediaUrls: string[] = [];
        if (mediaUri) {
          const up = await uploadMediaNative('posts', userId, mediaUri, mediaMime);
          if (up.error || !up.url) {
            showToast(up.error || 'تعذر رفع الصورة.');
            return;
          }
          mediaUrls = [up.url];
        }
        const { error } = await supabase.from('posts').insert({
          author_type: authorType,
          author_id: activeIdentity.id,
          author_user_id: userId,
          kind: mediaUrls.length > 0 ? 'photo' : 'text',
          body: body.trim(),
          media_urls: mediaUrls,
          location: location.trim() || null,
        });
        if (error) {
          showToast(error.message);
          return;
        }
        showToast('تم نشر منشورك بنجاح!');
        navigation.goBack();
      } else if (mode === 'story') {
        if (!mediaUri) {
          showToast('اختر صورة لقصتك (24 ساعة).');
          return;
        }
        const up = await uploadMediaNative('stories', userId, mediaUri, mediaMime);
        if (up.error || !up.url) {
          showToast(up.error || 'تعذر رفع القصة.');
          return;
        }
        const { error } = await supabase.from('stories').insert({
          author_type: authorType,
          author_id: activeIdentity.id,
          author_user_id: userId,
          media_url: up.url,
          caption: body.trim(),
        });
        if (error) {
          showToast(error.message);
          return;
        }
        showToast('تم نشر قصتك لمدة 24 ساعة!');
        navigation.goBack();
      } else if (mode === 'reel') {
        if (!mediaUri) {
          showToast('اختر فيديو أو صورة لنشر الريلز.');
          return;
        }
        const isVideo = mediaMime.startsWith('video');
        const up = await uploadMediaNative('reels', userId, mediaUri, mediaMime);
        if (up.error || !up.url) {
          showToast(up.error || 'تعذر رفع الريلز.');
          return;
        }
        const { error } = await supabase.from('reels').insert({
          author_type: authorType,
          author_id: activeIdentity.id,
          author_user_id: userId,
          title: title.trim() || 'ريلز جديد على إيجي غرام',
          caption: body.trim(),
          poster_url: up.url,
          video_url: isVideo ? up.url : null,
          duration_sec: 20,
          creator_rpm_pct: 55,
        });
        if (error) {
          showToast(error.message);
          return;
        }
        showToast('تم نشر الريلز بنجاح!');
        navigation.goBack();
      } else if (mode === 'page') {
        const cleanHandle = pageHandle.trim().toLowerCase().replace(/^@/, '');
        if (!title.trim() || cleanHandle.length < 3) {
          showToast('أدخل اسم الصفحة ومعرّفاً فريداً (3 أحرف على الأقل).');
          return;
        }
        const { error } = await supabase.from('pages').insert({
          owner_id: userId,
          name: title.trim(),
          handle: cleanHandle,
          category: pageCategory.trim() || 'صفحة رسمية',
          bio: body.trim(),
        });
        if (error) {
          showToast(error.message);
          return;
        }
        await refreshWorkspace();
        showToast('تم إنشاء صفحتك الرسمية بنجاح!');
        navigation.goBack();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={[styles.segment, { backgroundColor: colors.bgElevated }]}>
          {(
            [
              { id: 'post', label: 'منشور' },
              { id: 'reel', label: 'ريلز' },
              { id: 'story', label: 'قصة 24س' },
              { id: 'page', label: 'صفحة' },
            ] as const
          ).map((m) => (
            <Pressable
              key={m.id}
              onPress={() => {
                setMode(m.id);
                setMediaUri(null);
              }}
              style={[styles.segBtn, mode === m.id && { backgroundColor: colors.bgSurface }]}
            >
              <Text
                style={[
                  styles.segText,
                  { color: mode === m.id ? colors.textPrimary : colors.textSecondary },
                ]}
              >
                {m.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {mode === 'page' ? (
          <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>اسم الصفحة</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="مثال: استوديو القاهرة للإبداع"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
            />
            <Text style={[styles.label, { color: colors.textSecondary }]}>معرّف الصفحة (@handle)</Text>
            <TextInput
              value={pageHandle}
              onChangeText={setPageHandle}
              autoCapitalize="none"
              placeholder="cairo.studio"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.bgElevated, color: colors.textPrimary, textAlign: 'left' }]}
            />
            <Text style={[styles.label, { color: colors.textSecondary }]}>التصنيف</Text>
            <TextInput
              value={pageCategory}
              onChangeText={setPageCategory}
              placeholder="علامة تجارية / إعلام / متجر"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
            />
            <Text style={[styles.label, { color: colors.textSecondary }]}>نبذة الصفحة</Text>
            <TextInput
              value={body}
              onChangeText={setBody}
              multiline
              placeholder="عرّف جمهورك بصفحتك..."
              placeholderTextColor={colors.textMuted}
              style={[styles.textarea, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
            />
          </View>
        ) : (
          <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
            <Text style={[styles.asText, { color: colors.textMuted }]}>
              النشر باسم: {activeIdentity?.name} (@{activeIdentity?.handle})
            </Text>

            {mode === 'reel' ? (
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="عنوان الريلز..."
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
              />
            ) : null}

            <TextInput
              value={body}
              onChangeText={setBody}
              multiline
              placeholder={
                mode === 'story'
                  ? 'أضف تعليقاً على قصتك...'
                  : mode === 'reel'
                    ? 'اكتب وصف الريلز والهاشتاجات...'
                    : 'شارك فكرة أو لحظة مع مجتمع إيجي غرام...'
              }
              placeholderTextColor={colors.textMuted}
              style={[styles.textarea, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
            />

            {mode === 'post' ? (
              <TextInput
                value={location}
                onChangeText={setLocation}
                placeholder="الموقع (اختياري، مثل: القاهرة)"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
              />
            ) : null}

            <View style={styles.mediaBtns}>
              <Pressable
                onPress={() => void pickMedia(false)}
                style={[styles.mediaBtn, { backgroundColor: colors.bgElevated }]}
              >
                <Text style={[styles.mediaBtnText, { color: colors.textPrimary }]}>
                  {mode === 'reel' ? 'اختيار فيديو من المعرض' : 'اختيار صورة من المعرض'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => void pickMedia(true)}
                style={[styles.mediaBtn, { backgroundColor: colors.bgElevated }]}
              >
                <Text style={[styles.mediaBtnText, { color: colors.textPrimary }]}>الكاميرا</Text>
              </Pressable>
            </View>

            {mediaUri ? (
              <View style={styles.previewWrap}>
                <Image source={{ uri: mediaUri }} style={styles.previewImg} contentFit="cover" />
                <Pressable onPress={() => setMediaUri(null)} style={styles.removeMedia}>
                  <Text style={styles.removeMediaText}>إزالة</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        )}

        <Pressable
          onPress={() => void publish()}
          disabled={submitting}
          style={[styles.publishBtn, { backgroundColor: colors.textPrimary }]}
        >
          {submitting ? (
            <ActivityIndicator color={colors.bgSurface} />
          ) : (
            <Text style={[styles.publishBtnText, { color: colors.bgSurface }]}>
              {mode === 'page' ? 'إنشاء الصفحة' : 'نشر الآن'}
            </Text>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: {
    padding: 16,
    gap: 14,
  },
  segment: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 11,
    alignItems: 'center',
  },
  segText: {
    fontSize: 13,
    fontWeight: '700',
  },
  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 10,
  },
  asText: {
    fontSize: 12,
    fontWeight: '600',
  },
  label: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14.5,
  },
  textarea: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    minHeight: 110,
    textAlignVertical: 'top',
  },
  mediaBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  mediaBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  mediaBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  previewWrap: {
    position: 'relative',
    borderRadius: 14,
    overflow: 'hidden',
  },
  previewImg: {
    width: '100%',
    height: 230,
  },
  removeMedia: {
    position: 'absolute',
    top: 10,
    end: 10,
    backgroundColor: 'rgba(0,0,0,0.68)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  removeMediaText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  publishBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  publishBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
