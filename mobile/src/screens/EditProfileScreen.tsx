import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import * as Haptics from 'expo-haptics';
import { CameraIcon, CloseIcon, LinkChainIcon } from '../components/Icons';
import { useApp } from '../context/AppContext';
import {
  checkHandleAvailable,
  updateFullProfileNative,
  uploadMediaNative,
  type ProfileLinkItem,
} from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'EditProfile'>;

const CATEGORIES = [
  'صانع محتوى',
  'مبدع كليبس',
  'شخصية عامة',
  'رائد أعمال',
  'مدرب ومؤثر',
  'مصور وفنان',
  'تقنية وبرمجة',
  'علامة تجارية',
];

export const EditProfileScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, userId, activeIdentity, refreshWorkspace, showToast } = useApp();

  const [fullName, setFullName] = useState(activeIdentity?.name || '');
  const [handle, setHandle] = useState(activeIdentity?.handle || '');
  const [handleState, setHandleState] = useState<'same' | 'checking' | 'ok' | 'taken'>('same');
  const [category, setCategory] = useState(activeIdentity?.category || '');
  const [bio, setBio] = useState(activeIdentity?.bio || '');
  const [location, setLocation] = useState(activeIdentity?.location || '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(activeIdentity?.avatarUrl || null);
  const [coverUrl, setCoverUrl] = useState<string | null>(activeIdentity?.coverUrl || null);
  const [links, setLinks] = useState<ProfileLinkItem[]>(activeIdentity?.externalLinks || []);
  const [newLinkTitle, setNewLinkTitle] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [sleepMode, setSleepMode] = useState(Boolean(activeIdentity?.sleepModeEnabled));
  const [uploading, setUploading] = useState<'none' | 'avatar' | 'cover'>('none');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const clean = handle.trim().toLowerCase().replace(/^@/, '');
    if (clean === (activeIdentity?.handle || '').toLowerCase()) {
      setHandleState('same');
      return;
    }
    if (clean.length < 3) {
      setHandleState('taken');
      return;
    }
    const timer = setTimeout(() => {
      setHandleState('checking');
      void checkHandleAvailable(clean).then((ok) => setHandleState(ok ? 'ok' : 'taken'));
    }, 380);
    return () => clearTimeout(timer);
  }, [handle, activeIdentity?.handle]);

  const pickAndUpload = async (kind: 'avatar' | 'cover') => {
    if (!userId || uploading !== 'none') return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast('يرجى السماح بالوصول إلى مكتبة الصور.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: kind === 'avatar' ? [1, 1] : [16, 6],
      quality: 0.85,
    });
    if (res.canceled || !res.assets[0]) return;

    setUploading(kind);
    try {
      const targetW = kind === 'avatar' ? 600 : 1200;
      const manipulated = await ImageManipulator.manipulateAsync(
        res.assets[0].uri,
        [{ resize: { width: targetW } }],
        { compress: 0.82, format: ImageManipulator.SaveFormat.JPEG }
      );
      const up = await uploadMediaNative('avatars', userId, manipulated.uri, 'image/jpeg');
      if (up.error || !up.url) {
        showToast(up.error || 'تعذر رفع الصورة.');
        return;
      }
      if (kind === 'avatar') setAvatarUrl(up.url);
      else setCoverUrl(up.url);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(kind === 'avatar' ? 'تم تجهيز الصورة الشخصية — اضغط حفظ' : 'تم تجهيز صورة الغلاف — اضغط حفظ');
    } finally {
      setUploading('none');
    }
  };

  const addLink = () => {
    const raw = newLinkUrl.trim();
    if (!raw) return;
    const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const title = newLinkTitle.trim() || url.replace(/^https?:\/\//i, '').slice(0, 28);
    setLinks((prev) => [...prev.slice(0, 4), { title, url }]);
    setNewLinkTitle('');
    setNewLinkUrl('');
  };

  const removeLink = (idx: number) => {
    setLinks((prev) => prev.filter((_, i) => i !== idx));
  };

  const onSave = async () => {
    if (!userId || saving) return;
    const normalizedHandle = handle.trim().toLowerCase().replace(/^@/, '');
    if (!/^[a-z0-9._]{3,24}$/.test(normalizedHandle)) {
      showToast('اسم المستخدم يجب أن يكون 3-24 حرفاً إنجليزياً أو أرقام أو (. _).');
      return;
    }
    if (handleState === 'taken') {
      showToast('اسم المستخدم غير متاح — اختر اسماً آخر.');
      return;
    }
    setSaving(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const res = await updateFullProfileNative(userId, {
        full_name: fullName.trim() || activeIdentity?.name || 'عضو إيجي غرام',
        handle: normalizedHandle,
        category: category.trim(),
        bio: bio.trim(),
        location: location.trim(),
        ...(avatarUrl ? { avatar_url: avatarUrl } : {}),
        cover_url: coverUrl || '',
        external_links: links,
        sleep_mode_enabled: sleepMode,
      });
      if (res.error) {
        showToast(res.error);
        return;
      }
      await refreshWorkspace();
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('تم حفظ تحديثات ملفك الشخصي بنجاح!');
      navigation.goBack();
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Cover & Avatar Editor */}
        <View style={[styles.mediaCard, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          <Pressable
            onPress={() => void pickAndUpload('cover')}
            style={[styles.coverPick, { backgroundColor: colors.bgElevated }]}
          >
            {coverUrl ? (
              <Image source={{ uri: coverUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : null}
            <View style={styles.coverOverlay}>
              {uploading === 'cover' ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <CameraIcon size={18} color="#FFFFFF" />
                  <Text style={styles.overlayText}>تغيير صورة الغلاف</Text>
                </>
              )}
            </View>
          </Pressable>

          <View style={styles.avatarCenter}>
            <Pressable
              onPress={() => void pickAndUpload('avatar')}
              style={[styles.avatarWrap, { backgroundColor: colors.bgSurface, borderColor: colors.bgSurface }]}
            >
              {avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={styles.avatarImg} contentFit="cover" />
              ) : (
                <View style={[styles.avatarImg, { backgroundColor: colors.bgElevated, alignItems: 'center', justifyContent: 'center' }]}>
                  <Text style={{ fontSize: 32, fontWeight: '800', color: colors.textPrimary }}>
                    {(fullName || 'A').slice(0, 1)}
                  </Text>
                </View>
              )}
              <View style={[styles.camBadge, { backgroundColor: colors.accentBlue }]}>
                {uploading === 'avatar' ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <CameraIcon size={15} color="#FFFFFF" />
                )}
              </View>
            </Pressable>
            <Pressable onPress={() => void pickAndUpload('avatar')}>
              <Text style={[styles.changePhotoText, { color: colors.accentBlue }]}>
                تغيير الصورة الشخصية
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Identity Fields */}
        <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>الاسم الظاهر</Text>
          <TextInput
            value={fullName}
            onChangeText={setFullName}
            placeholder="مثال: د. أحمد الجارحي"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
          />

          <View style={styles.rowBetween}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>اسم المستخدم (@username)</Text>
            {handleState === 'checking' ? (
              <Text style={{ fontSize: 12, color: colors.textMuted }}>جارٍ الفحص...</Text>
            ) : handleState === 'ok' ? (
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.accentGreen }}>متاح ✓</Text>
            ) : handleState === 'taken' ? (
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.accentRed }}>غير متاح</Text>
            ) : null}
          </View>
          <TextInput
            value={handle}
            onChangeText={setHandle}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="dr.ahmed.elgarhy"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { backgroundColor: colors.bgElevated, color: colors.textPrimary, textAlign: 'left' }]}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>التصنيف / التخصص</Text>
          <TextInput
            value={category}
            onChangeText={setCategory}
            placeholder="مثال: Reel Creator · صانع محتوى"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
            {CATEGORIES.map((cat) => (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                style={[
                  styles.catChip,
                  { backgroundColor: category === cat ? colors.textPrimary : colors.bgElevated },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: category === cat ? colors.bgSurface : colors.textSecondary,
                  }}
                >
                  {cat}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <Text style={[styles.label, { color: colors.textSecondary }]}>السيرة الذاتية (Bio)</Text>
          <TextInput
            value={bio}
            onChangeText={setBio}
            multiline
            maxLength={200}
            placeholder="اكتب نبذة مميزة تظهر في بروفايلك..."
            placeholderTextColor={colors.textMuted}
            style={[styles.textarea, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>المدينة / الدولة</Text>
          <TextInput
            value={location}
            onChangeText={setLocation}
            placeholder="القاهرة، مصر"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
          />
        </View>

        {/* Multi-Links Manager (up to 5 links like Instagram) */}
        <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              روابط البروفايل ({links.length}/5)
            </Text>
            <LinkChainIcon size={17} color={colors.accentBlue} />
          </View>

          {links.map((item, idx) => (
            <View
              key={`${item.url}-${idx}`}
              style={[styles.linkChip, { backgroundColor: colors.bgElevated }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 13.5 }}>
                  {item.title}
                </Text>
                <Text style={{ color: colors.accentBlue, fontSize: 12 }} numberOfLines={1}>
                  {item.url}
                </Text>
              </View>
              <Pressable onPress={() => removeLink(idx)} hitSlop={8}>
                <CloseIcon size={17} color={colors.textMuted} />
              </Pressable>
            </View>
          ))}

          {links.length < 5 ? (
            <View style={{ gap: 8, marginTop: 6 }}>
              <TextInput
                value={newLinkTitle}
                onChangeText={setNewLinkTitle}
                placeholder="عنوان الرابط (مثال: تيك توك / موقعي)"
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
              />
              <TextInput
                value={newLinkUrl}
                onChangeText={setNewLinkUrl}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="https://..."
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.bgElevated, color: colors.textPrimary, textAlign: 'left' }]}
              />
              <Pressable
                onPress={addLink}
                style={[styles.addLinkBtn, { backgroundColor: colors.bgElevated }]}
              >
                <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 13.5 }}>
                  + إضافة رابط للبروفايل
                </Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        {/* Quiet / Sleep Mode */}
        <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, paddingEnd: 10 }}>
              <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 14.5 }}>
                وضع السكون (Sleep Mode)
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                يظهر شارة "في وضع السكون" على ملفك ويهدّئ الإشعارات
              </Text>
            </View>
            <Switch value={sleepMode} onValueChange={setSleepMode} />
          </View>
        </View>

        <Pressable
          onPress={() => void onSave()}
          disabled={saving}
          style={[styles.saveBtn, { backgroundColor: colors.textPrimary }]}
        >
          {saving ? (
            <ActivityIndicator color={colors.bgSurface} />
          ) : (
            <Text style={[styles.saveBtnText, { color: colors.bgSurface }]}>حفظ كافة التغييرات</Text>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 36 },
  mediaCard: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden', paddingBottom: 16 },
  coverPick: { height: 126, width: '100%', justifyContent: 'center', alignItems: 'center' },
  coverOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  overlayText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' },
  avatarCenter: { alignItems: 'center', marginTop: -46, gap: 8 },
  avatarWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 4,
    position: 'relative',
  },
  avatarImg: { width: '100%', height: '100%', borderRadius: 46 },
  camBadge: {
    position: 'absolute',
    bottom: 0,
    end: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  changePhotoText: { fontSize: 14, fontWeight: '700' },
  card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 8 },
  sectionTitle: { fontSize: 15.5, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { fontSize: 12.5, fontWeight: '600', marginTop: 4 },
  input: { borderRadius: 13, paddingHorizontal: 14, paddingVertical: 11, fontSize: 15 },
  textarea: { borderRadius: 13, paddingHorizontal: 14, paddingVertical: 11, fontSize: 15, minHeight: 88, textAlignVertical: 'top' },
  chipsRow: { gap: 6, paddingVertical: 4 },
  catChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  linkChip: { flexDirection: 'row', alignItems: 'center', padding: 11, borderRadius: 12, gap: 10 },
  addLinkBtn: { borderRadius: 12, paddingVertical: 11, alignItems: 'center' },
  saveBtn: { borderRadius: 27, height: 54, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  saveBtnText: { fontSize: 15.5, fontWeight: '700' },
});
