import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import * as Haptics from 'expo-haptics';
import { useVideoPlayer, VideoView } from 'expo-video';
import {
  CameraIcon,
  CloseIcon,
  LockIcon,
  PlusSquareIcon,
  ShieldIcon,
  StarIcon,
} from '../components/Icons';
import { useApp } from '../context/AppContext';
import {
  deleteVaultMemoryNative,
  fetchVaultMemoriesNative,
  saveToVaultNative,
  toggleVaultFavoriteNative,
  toggleVaultSecretNative,
  type MobileVaultMemory,
} from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Vault'>;
const { width: SCREEN_W } = Dimensions.get('window');
const CELL = Math.floor((SCREEN_W - 6) / 3);
const VAULT_PIN_KEY = 'egygram_vault_pin_v1';

const VaultVideoPlayer: React.FC<{ uri: string }> = ({ uri }) => {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.play();
  });
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls />;
};

export const VaultScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, userId, showToast } = useApp();
  const [tab, setTab] = useState<'memories' | 'secret'>('memories');
  const [secretUnlocked, setSecretUnlocked] = useState(false);
  const [savedPin, setSavedPin] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [memories, setMemories] = useState<MobileVaultMemory[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selected, setSelected] = useState<MobileVaultMemory | null>(null);

  useEffect(() => {
    void SecureStore.getItemAsync(VAULT_PIN_KEY).then(setSavedPin).catch(() => {});
  }, []);

  const loadMemories = useCallback(
    async (isSecret: boolean) => {
      if (!userId) return;
      setLoading(true);
      try {
        const list = await fetchVaultMemoriesNative(userId, isSecret);
        setMemories(list);
      } finally {
        setLoading(false);
      }
    },
    [userId]
  );

  useEffect(() => {
    if (tab === 'memories') {
      void loadMemories(false);
    } else if (secretUnlocked) {
      void loadMemories(true);
    }
  }, [tab, secretUnlocked, loadMemories]);

  const tryBiometricUnlock = async () => {
    const hasHw = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (hasHw && enrolled) {
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: 'افتح خزنة إيجي غرام السرية (لعيوني فقط)',
        cancelLabel: 'استخدام الرمز السري',
        fallbackLabel: 'رمز الجهاز',
      });
      if (res.success) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setSecretUnlocked(true);
        return;
      }
    }
    showToast('أدخل الرمز السري المكون من 4 أرقام لفتح الخزنة.');
  };

  const onSwitchToSecret = async () => {
    setTab('secret');
    if (!secretUnlocked) {
      await tryBiometricUnlock();
    }
  };

  const submitPin = async () => {
    if (pinInput.trim().length < 4) {
      showToast('أدخل 4 أرقام على الأقل.');
      return;
    }
    if (!savedPin) {
      await SecureStore.setItemAsync(VAULT_PIN_KEY, pinInput.trim());
      setSavedPin(pinInput.trim());
      setSecretUnlocked(true);
      setPinInput('');
      showToast('تم تفعيل رمز الخزنة السرية بنجاح!');
      return;
    }
    if (pinInput.trim() === savedPin) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSecretUnlocked(true);
      setPinInput('');
    } else {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast('الرمز السري غير صحيح.');
    }
  };

  const importFromLibrary = async () => {
    if (!userId || uploading) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast('يرجى السماح بالوصول إلى الصور.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      quality: 0.9,
    });
    if (res.canceled || !res.assets[0]) return;
    const asset = res.assets[0];
    setUploading(true);
    try {
      const isVid = asset.type === 'video';
      const saveRes = await saveToVaultNative({
        userId,
        uri: asset.uri,
        mimeType: asset.mimeType || (isVid ? 'video/mp4' : 'image/jpeg'),
        mediaType: isVid ? 'video' : 'photo',
        isSecret: tab === 'secret',
      });
      if (saveRes.error) {
        showToast(saveRes.error);
      } else {
        showToast(tab === 'secret' ? 'تم الحفظ في الخزنة السرية!' : 'تمت الإضافة إلى الذكريات!');
        await loadMemories(tab === 'secret');
      }
    } finally {
      setUploading(false);
    }
  };

  const onMoveVault = async (item: MobileVaultMemory) => {
    const nextSecret = !item.isSecret;
    await toggleVaultSecretNative(item.id, nextSecret);
    showToast(nextSecret ? 'نُقلت إلى الخزنة السرية (لعيوني فقط)' : 'نُقلت إلى الذكريات العامة');
    setSelected(null);
    await loadMemories(tab === 'secret');
  };

  const onToggleFav = async (item: MobileVaultMemory) => {
    const nextFav = !item.isFavorite;
    await toggleVaultFavoriteNative(item.id, nextFav);
    setMemories((prev) => prev.map((m) => (m.id === item.id ? { ...m, isFavorite: nextFav } : m)));
    setSelected((prev) => (prev ? { ...prev, isFavorite: nextFav } : null));
  };

  const onDeleteItem = (item: MobileVaultMemory) => {
    Alert.alert('حذف من الخزنة', 'هل تريد حذف هذا الملف نهائياً من خزنتك السحابية؟', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'حذف نهائي',
        style: 'destructive',
        onPress: async () => {
          await deleteVaultMemoryNative(item.id, item.storagePath);
          setSelected(null);
          showToast('تم الحذف من الخزنة');
          await loadMemories(tab === 'secret');
        },
      },
    ]);
  };

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      {/* Snapchat Memories / My Eyes Only Tabs */}
      <View style={[styles.topHeader, { backgroundColor: colors.bgSurface, borderBottomColor: colors.borderSubtle }]}>
        <View style={[styles.segment, { backgroundColor: colors.bgElevated }]}>
          <Pressable
            onPress={() => setTab('memories')}
            style={[styles.segBtn, tab === 'memories' && { backgroundColor: colors.bgSurface }]}
          >
            <Text style={[styles.segText, { color: tab === 'memories' ? colors.textPrimary : colors.textSecondary }]}>
              الذكريات (Memories)
            </Text>
          </Pressable>
          <Pressable
            onPress={() => void onSwitchToSecret()}
            style={[styles.segBtn, tab === 'secret' && { backgroundColor: colors.bgSurface }]}
          >
            <LockIcon size={13} color={tab === 'secret' ? colors.accentGold : colors.textSecondary} />
            <Text style={[styles.segText, { color: tab === 'secret' ? colors.textPrimary : colors.textSecondary }]}>
              لعيوني فقط
            </Text>
          </Pressable>
        </View>

        <View style={styles.actionsBar}>
          <Pressable
            onPress={() => navigation.navigate('CameraStudio', { initialTarget: 'vault' })}
            style={[styles.topActionBtn, { backgroundColor: colors.textPrimary }]}
          >
            <CameraIcon size={17} color={colors.bgSurface} />
            <Text style={{ color: colors.bgSurface, fontWeight: '700', fontSize: 13 }}>
              تصوير بفلاتر
            </Text>
          </Pressable>
          <Pressable
            onPress={() => void importFromLibrary()}
            disabled={uploading}
            style={[styles.topActionBtn, { backgroundColor: colors.bgElevated }]}
          >
            {uploading ? (
              <ActivityIndicator size="small" color={colors.textPrimary} />
            ) : (
              <>
                <PlusSquareIcon size={17} color={colors.textPrimary} />
                <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 13 }}>
                  استيراد صورة/فيديو
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </View>

      {/* Locked My Eyes Only Gate */}
      {tab === 'secret' && !secretUnlocked ? (
        <View style={styles.lockGate}>
          <View style={[styles.lockCircle, { backgroundColor: colors.accentGoldSoft }]}>
            <LockIcon size={30} color={colors.accentGold} />
          </View>
          <Text style={[styles.lockTitle, { color: colors.textPrimary }]}>
            الخزنة السرية (My Eyes Only)
          </Text>
          <Text style={[styles.lockSub, { color: colors.textSecondary }]}>
            {savedPin
              ? 'افتح خزنتك بـ Face ID أو أدخل الرمز السري الخاص بك.'
              : 'أنشئ رمزاً سرياً (4 أرقام) لحماية صورك وفيديوهاتك الخاصة مع Face ID.'}
          </Text>
          <TextInput
            value={pinInput}
            onChangeText={setPinInput}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={6}
            placeholder="••••"
            placeholderTextColor={colors.textMuted}
            style={[styles.pinInput, { backgroundColor: colors.bgSurface, color: colors.textPrimary, borderColor: colors.borderHairline }]}
          />
          <Pressable
            onPress={() => void submitPin()}
            style={[styles.unlockBtn, { backgroundColor: colors.textPrimary }]}
          >
            <Text style={{ color: colors.bgSurface, fontWeight: '800', fontSize: 14.5 }}>
              {savedPin ? 'فتح بالرمز السري' : 'حفظ الرمز وفتح الخزنة'}
            </Text>
          </Pressable>
          <Pressable onPress={() => void tryBiometricUnlock()} style={{ paddingVertical: 10 }}>
            <Text style={{ color: colors.accentBlue, fontWeight: '700', fontSize: 14 }}>
              استخدام Face ID / Touch ID
            </Text>
          </Pressable>
        </View>
      ) : loading ? (
        <ActivityIndicator style={{ marginTop: 48 }} color={colors.textPrimary} />
      ) : (
        <FlatList
          data={memories}
          keyExtractor={(item) => item.id}
          numColumns={3}
          ListHeaderComponent={
            <View style={styles.privacyBanner}>
              <ShieldIcon size={15} color={colors.accentGreen} />
              <Text style={{ color: colors.textSecondary, fontSize: 12, flex: 1 }}>
                {tab === 'secret'
                  ? 'ملفاتك هنا مخزّنة في مساحة معزولة بروابط موقّعة خاصة بك وحدك.'
                  : 'احفظ لقطاتك وذكرياتك في السحابة وانشرها متى شئت أو انقلها للخزنة السرية.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              onPress={() => setSelected(item)}
              style={[styles.tile, { width: CELL, height: Math.round(CELL * 1.28), backgroundColor: colors.bgElevated }]}
            >
              {item.signedUrl ? (
                <Image source={{ uri: item.signedUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
              ) : null}
              {item.isFavorite ? (
                <View style={styles.favBadge}>
                  <StarIcon size={12} color="#F5B82E" />
                </View>
              ) : null}
              {item.mediaType === 'video' ? (
                <View style={styles.vidBadge}>
                  <Text style={{ color: '#FFFFFF', fontSize: 10.5, fontWeight: '700' }}>▶ فيديو</Text>
                </View>
              ) : null}
            </Pressable>
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                {tab === 'secret' ? 'الخزنة السرية فارغة' : 'ذكرياتك فارغة بعد'}
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                التقط صوراً وفيديوهات بـ 112 فلتر أو استورد من جهازك لحفظها بأمان هنا.
              </Text>
            </View>
          }
        />
      )}

      {/* Full-Screen Vault Item Viewer */}
      <Modal
        visible={Boolean(selected)}
        animationType="fade"
        onRequestClose={() => setSelected(null)}
      >
        {selected ? (
          <SafeAreaView style={styles.viewerRoot}>
            <View style={styles.viewerTop}>
              <Pressable onPress={() => setSelected(null)} style={styles.viewerBtn}>
                <CloseIcon size={20} color="#FFFFFF" />
              </Pressable>
              <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>{selected.createdAt}</Text>
              <Pressable onPress={() => void onToggleFav(selected)} style={styles.viewerBtn}>
                <StarIcon size={20} color={selected.isFavorite ? '#F5B82E' : '#FFFFFF'} />
              </Pressable>
            </View>

            <View style={{ flex: 1 }}>
              {selected.mediaType === 'video' ? (
                <VaultVideoPlayer uri={selected.signedUrl} />
              ) : (
                <Image source={{ uri: selected.signedUrl }} style={StyleSheet.absoluteFill} contentFit="contain" />
              )}
            </View>

            <View style={styles.viewerFooter}>
              <Pressable
                onPress={() => void onMoveVault(selected)}
                style={[styles.vAction, { backgroundColor: '#1F2937' }]}
              >
                <LockIcon size={15} color="#F5B82E" />
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>
                  {selected.isSecret ? 'نقل للذكريات' : 'نقل للخزنة السرية'}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => onDeleteItem(selected)}
                style={[styles.vAction, { backgroundColor: '#DC2626' }]}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>حذف نهائي</Text>
              </Pressable>
            </View>
          </SafeAreaView>
        ) : null}
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topHeader: { padding: 14, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  segment: { flexDirection: 'row', borderRadius: 13, padding: 4 },
  segBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderRadius: 10,
  },
  segText: { fontSize: 13, fontWeight: '700' },
  actionsBar: { flexDirection: 'row', gap: 8 },
  topActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  privacyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  tile: { margin: 1, overflow: 'hidden', position: 'relative' },
  favBadge: {
    position: 'absolute',
    top: 6,
    end: 6,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 5,
    borderRadius: 99,
  },
  vidBadge: {
    position: 'absolute',
    bottom: 6,
    start: 6,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  lockGate: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 12 },
  lockCircle: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center' },
  lockTitle: { fontSize: 20, fontWeight: '800' },
  lockSub: { fontSize: 13.5, textAlign: 'center', lineHeight: 20 },
  pinInput: {
    width: 180,
    height: 54,
    borderRadius: 16,
    borderWidth: 1.2,
    textAlign: 'center',
    fontSize: 24,
    letterSpacing: 10,
    fontWeight: '800',
  },
  unlockBtn: { width: '100%', maxWidth: 260, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
  emptyBox: { padding: 48, alignItems: 'center', gap: 6 },
  emptyTitle: { fontSize: 17, fontWeight: '800' },
  emptySub: { fontSize: 13.5, textAlign: 'center', lineHeight: 20 },
  viewerRoot: { flex: 1, backgroundColor: '#000000' },
  viewerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  viewerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewerFooter: { flexDirection: 'row', gap: 10, padding: 16 },
  vAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 14,
  },
});
