import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import * as Haptics from 'expo-haptics';
import { useVideoPlayer, VideoView } from 'expo-video';
import {
  ChevronBackIcon,
  CloseIcon,
  FaceIdIcon,
  LockIcon,
  PlusSquareIcon,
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

const { width: SCREEN_W } = Dimensions.get('window');
const GRID_CELL = Math.floor((SCREEN_W - 44) / 3);
const VAULT_PIN_KEY = 'egygram_vault_pin_v1';

const VaultVideoPlayer: React.FC<{ uri: string }> = ({ uri }) => {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.play();
  });
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls />;
};

export const VaultScreen: React.FC<{
  route?: { params?: { initialTab?: 'memories' | 'onlyme' } };
}> = ({ route }) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors, userId, showToast } = useApp();

  const [tab, setTab] = useState<'memories' | 'onlyme'>(
    route?.params?.initialTab || 'onlyme'
  );
  const [onlyMeUnlocked, setOnlyMeUnlocked] = useState(false);
  const [showPinForm, setShowPinForm] = useState(false);
  const [savedPin, setSavedPin] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState('');

  const [publicMemories, setPublicMemories] = useState<MobileVaultMemory[]>([]);
  const [onlyMeItems, setOnlyMeItems] = useState<MobileVaultMemory[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selected, setSelected] = useState<MobileVaultMemory | null>(null);

  useEffect(() => {
    void SecureStore.getItemAsync(VAULT_PIN_KEY).then(setSavedPin).catch(() => {});
  }, []);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!userId) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const [memList, secList] = await Promise.all([
          fetchVaultMemoriesNative(userId, false),
          onlyMeUnlocked ? fetchVaultMemoriesNative(userId, true) : Promise.resolve([]),
        ]);
        setPublicMemories(memList);
        if (onlyMeUnlocked) setOnlyMeItems(secList);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [userId, onlyMeUnlocked]
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      void loadData(false);
    }, [loadData])
  );

  const tryBiometricUnlock = async () => {
    const hasHw = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (hasHw && enrolled) {
      const res = await LocalAuthentication.authenticateAsync({
        promptMessage: 'فتح خزنة «أنا فقط / Only Me»',
        cancelLabel: 'استخدام الرمز السري',
        fallbackLabel: 'رمز الجهاز',
      });
      if (res.success) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setOnlyMeUnlocked(true);
        setShowPinForm(false);
        showToast('تم فتح خزنة «أنا فقط / Only Me»');
        return;
      }
    }
    setShowPinForm(true);
    showToast('أدخل الرمز السري المكون من 4 أرقام لفتح «أنا فقط».');
  };

  const submitPin = async () => {
    if (pinInput.trim().length < 4) {
      showToast('أدخل 4 أرقام على الأقل.');
      return;
    }
    if (!savedPin) {
      await SecureStore.setItemAsync(VAULT_PIN_KEY, pinInput.trim());
      setSavedPin(pinInput.trim());
      setOnlyMeUnlocked(true);
      setShowPinForm(false);
      setPinInput('');
      showToast('تم تفعيل رمز خزنة «أنا فقط» بنجاح!');
      return;
    }
    if (pinInput.trim() === savedPin) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setOnlyMeUnlocked(true);
      setShowPinForm(false);
      setPinInput('');
    } else {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      showToast('الرمز السري غير صحيح.');
    }
  };

  const importFromLibrary = async (targetOnlyMe: boolean) => {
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
        isSecret: targetOnlyMe,
      });
      if (saveRes.error) {
        showToast(saveRes.error);
      } else {
        showToast(targetOnlyMe ? 'تم الحفظ في «أنا فقط / Only Me»!' : 'تمت الإضافة إلى الذكريات!');
        await loadData(false);
      }
    } finally {
      setUploading(false);
    }
  };

  const onMoveVault = async (item: MobileVaultMemory) => {
    const nextSecret = !item.isSecret;
    await toggleVaultSecretNative(item.id, nextSecret);
    showToast(nextSecret ? 'نُقلت إلى خزنة «أنا فقط / Only Me»' : 'نُقلت إلى الذكريات');
    setSelected(null);
    await loadData(false);
  };

  const onToggleFav = async (item: MobileVaultMemory) => {
    const nextFav = !item.isFavorite;
    await toggleVaultFavoriteNative(item.id, nextFav);
    setPublicMemories((prev) => prev.map((m) => (m.id === item.id ? { ...m, isFavorite: nextFav } : m)));
    setOnlyMeItems((prev) => prev.map((m) => (m.id === item.id ? { ...m, isFavorite: nextFav } : m)));
    setSelected((prev) => (prev ? { ...prev, isFavorite: nextFav } : null));
  };

  const onDeleteItem = (item: MobileVaultMemory) => {
    Alert.alert('حذف نهائي', 'هل تريد حذف هذا الملف نهائياً من السحابة؟', [
      { text: 'إلغاء', style: 'cancel' },
      {
        text: 'حذف نهائي',
        style: 'destructive',
        onPress: async () => {
          await deleteVaultMemoryNative(item.id, item.storagePath);
          setSelected(null);
          showToast('تم الحذف بنجاح');
          await loadData(false);
        },
      },
    ]);
  };

  const heroMemory = publicMemories[0];

  const renderMemoriesBlock = (compactPreview: boolean) => (
    <View style={styles.sectionBlock}>
      <View style={styles.sectionHead}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          {compactPreview ? 'ذكرياتك الأخيرة (Memories)' : 'كل الذكريات المحفوظة'}
        </Text>
        <Pressable
          onPress={() => void importFromLibrary(false)}
          disabled={uploading}
          style={styles.inlineActionBtn}
        >
          {uploading ? (
            <ActivityIndicator size="small" color={colors.textPrimary} />
          ) : (
            <>
              <PlusSquareIcon size={15} color={colors.textSecondary} />
              <Text style={[styles.sectionMeta, { color: colors.textSecondary }]}>استيراد</Text>
            </>
          )}
        </Pressable>
      </View>

      {heroMemory ? (
        <>
          {/* Flashback Hero Card (EXACT 1:1 with Screen #5!) */}
          <Pressable
            onPress={() => setSelected(heroMemory)}
            style={styles.heroMemoryCard}
          >
            <Image source={{ uri: heroMemory.signedUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.78)']}
              style={StyleSheet.absoluteFill}
            />
            <View style={styles.heroMemoryText}>
              <Text style={styles.heroMemorySub}>ذكرياتك الخاصة · {heroMemory.createdAt}</Text>
              <Text style={styles.heroMemoryTitle} numberOfLines={1}>
                {heroMemory.caption || 'أحدث لحظة محفوظة على السحابة'}
              </Text>
            </View>
          </Pressable>

          {/* 3-Column Rounded Grid */}
          <View style={styles.tileGrid}>
            {(compactPreview ? publicMemories.slice(0, 6) : publicMemories).map((item) => (
              <Pressable
                key={item.id}
                onPress={() => setSelected(item)}
                style={[styles.tile, { width: GRID_CELL, height: Math.round(GRID_CELL * 1.15), backgroundColor: colors.bgElevated }]}
              >
                {item.signedUrl ? (
                  <Image source={{ uri: item.signedUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
                ) : null}
                {item.isFavorite ? (
                  <View style={styles.favBadge}>
                    <StarIcon size={11} color="#F5B82E" />
                  </View>
                ) : null}
                {item.mediaType === 'video' ? (
                  <View style={styles.vidBadge}>
                    <Text style={styles.vidBadgeText}>▶</Text>
                  </View>
                ) : null}
              </Pressable>
            ))}
          </View>
        </>
      ) : (
        <View style={[styles.emptyMemoriesCard, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          <Text style={[styles.emptyMemTitle, { color: colors.textPrimary }]}>
            ذكرياتك فارغة بعد
          </Text>
          <Text style={[styles.emptyMemSub, { color: colors.textSecondary }]}>
            التقط صوراً وفيديوهات بكاميرا إيجي غرام أو استورد من معرض جهازك لحفظها بأمان هنا.
          </Text>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      {/* Exact v11 Header: الذكريات و«أنا فقط» + [+ التقط جديد] */}
      <View
        style={[
          styles.topHeader,
          { backgroundColor: colors.bgSurface, borderBottomColor: colors.borderSubtle },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
          {navigation.canGoBack() ? (
            <Pressable
              onPress={() => navigation.goBack()}
              hitSlop={10}
              accessibilityLabel="العودة"
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: colors.bgElevated,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ChevronBackIcon size={20} color={colors.textPrimary} />
            </Pressable>
          ) : null}
          <View style={{ flex: 1 }}>
            <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              الذكريات و«أنا فقط»
            </Text>
            <Text style={[styles.headerSub, { color: colors.textMuted }]} numberOfLines={1}>
              Memories & Only Me Vault
            </Text>
          </View>
        </View>
        <Pressable
          onPress={() => navigation.navigate('CameraStudio', { initialTarget: 'vault' })}
          style={[styles.captureCtaPill, { backgroundColor: colors.textPrimary }]}
        >
          <Text style={[styles.captureCtaText, { color: colors.bgSurface }]}>+ التقط جديد</Text>
        </Pressable>
      </View>

      {/* Clean 2-Tab Segmented Row */}
      <View
        style={[
          styles.segBar,
          { backgroundColor: colors.bgSurface, borderBottomColor: colors.borderSubtle },
        ]}
      >
        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            setTab('memories');
          }}
          style={[
            styles.segBtn,
            { backgroundColor: tab === 'memories' ? colors.textPrimary : colors.bgElevated },
          ]}
        >
          <Text
            style={[
              styles.segText,
              { color: tab === 'memories' ? colors.bgSurface : colors.textPrimary },
            ]}
          >
            الذكريات
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            setTab('onlyme');
          }}
          style={[
            styles.segBtn,
            { backgroundColor: tab === 'onlyme' ? colors.textPrimary : colors.bgElevated },
          ]}
        >
          <LockIcon
            size={13}
            color={tab === 'onlyme' ? colors.bgSurface : colors.textPrimary}
          />
          <Text
            style={[
              styles.segText,
              { color: tab === 'onlyme' ? colors.bgSurface : colors.textPrimary },
            ]}
          >
            أنا فقط (Only Me)
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 116 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadData(true)}
            tintColor={colors.textPrimary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {tab === 'onlyme' ? (
          !onlyMeUnlocked ? (
            <>
              {/* Exact v11 Apple-Native Face ID Lock Card */}
              <View style={styles.lockCardWrap}>
                <View
                  style={[
                    styles.lockCard,
                    { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
                  ]}
                >
                  <View style={[styles.faceIdBox, { backgroundColor: colors.bgElevated }]}>
                    <FaceIdIcon size={34} color={colors.textPrimary} />
                  </View>

                  <Text style={[styles.lockTitle, { color: colors.textPrimary }]}>
                    خزنة «أنا فقط / Only Me»
                  </Text>
                  <Text style={[styles.lockSub, { color: colors.textSecondary }]}>
                    محمية بـ Face ID · مشفّرة سحابياً · مخفية تماماً عن معرض الهاتف والملف الشخصي العام.
                  </Text>

                  <Pressable
                    onPress={() => void tryBiometricUnlock()}
                    style={[styles.faceIdCtaBtn, { backgroundColor: colors.textPrimary }]}
                  >
                    <Text style={[styles.faceIdCtaText, { color: colors.bgSurface }]}>
                      فتح عبر Face ID
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setShowPinForm((v) => !v)}
                    style={{ paddingVertical: 6 }}
                  >
                    <Text style={[styles.pinToggleText, { color: colors.textMuted }]}>
                      {showPinForm ? 'إخفاء الرمز السري' : 'استخدام الرقم السري الاحتياطي (Keychain)'}
                    </Text>
                  </Pressable>

                  {showPinForm ? (
                    <View style={styles.pinFormRow}>
                      <TextInput
                        value={pinInput}
                        onChangeText={setPinInput}
                        keyboardType="number-pad"
                        secureTextEntry
                        maxLength={6}
                        placeholder="••••"
                        placeholderTextColor={colors.textMuted}
                        style={[
                          styles.pinInput,
                          {
                            backgroundColor: colors.bgElevated,
                            color: colors.textPrimary,
                            borderColor: colors.borderHairline,
                          },
                        ]}
                      />
                      <Pressable
                        onPress={() => void submitPin()}
                        style={[styles.pinSubmitBtn, { backgroundColor: colors.textPrimary }]}
                      >
                        <Text style={{ color: colors.bgSurface, fontWeight: '800', fontSize: 13 }}>
                          {savedPin ? 'فتح' : 'حفظ وفتح'}
                        </Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              </View>

              {/* Recent Memories Preview Below Lock Card (EXACT 1:1 with Screen #5!) */}
              {loading ? (
                <ActivityIndicator style={{ marginTop: 20 }} color={colors.textPrimary} />
              ) : (
                renderMemoriesBlock(true)
              )}
            </>
          ) : (
            <View style={styles.sectionBlock}>
              {/* Unlocked Only Me Security Banner */}
              <View
                style={[
                  styles.unlockedBar,
                  { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={styles.greenDot} />
                  <Text style={[styles.unlockedTitle, { color: colors.textPrimary }]}>
                    أنا فقط · مفتوحة لك وحدك
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Pressable
                    onPress={() => void importFromLibrary(true)}
                    style={[styles.smallBarBtn, { backgroundColor: colors.bgElevated }]}
                  >
                    <Text style={{ color: colors.textPrimary, fontSize: 11.5, fontWeight: '700' }}>
                      + استيراد
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setOnlyMeUnlocked(false);
                      showToast('تم قفل خزنة «أنا فقط»');
                    }}
                    style={[styles.smallBarBtn, { backgroundColor: colors.textPrimary }]}
                  >
                    <Text style={{ color: colors.bgSurface, fontSize: 11.5, fontWeight: '700' }}>
                      قفل الآن
                    </Text>
                  </Pressable>
                </View>
              </View>

              {onlyMeItems.length > 0 ? (
                <View style={styles.tileGrid}>
                  {onlyMeItems.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() => setSelected(item)}
                      style={[
                        styles.tile,
                        { width: GRID_CELL, height: Math.round(GRID_CELL * 1.2), backgroundColor: colors.bgElevated },
                      ]}
                    >
                      {item.signedUrl ? (
                        <Image source={{ uri: item.signedUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
                      ) : null}
                      <View style={styles.lockTileBadge}>
                        <LockIcon size={10} color="#FFFFFF" />
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : (
                <View style={[styles.emptyMemoriesCard, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
                  <Text style={[styles.emptyMemTitle, { color: colors.textPrimary }]}>
                    خزنة «أنا فقط» فارغة حالياً
                  </Text>
                  <Text style={[styles.emptyMemSub, { color: colors.textSecondary }]}>
                    اضغط «+ التقط جديد» أو «+ استيراد» لإضافة صورك وفيديوهاتك الخاصة المحمية بـ Face ID.
                  </Text>
                </View>
              )}
            </View>
          )
        ) : loading ? (
          <ActivityIndicator style={{ marginTop: 40 }} color={colors.textPrimary} />
        ) : (
          renderMemoriesBlock(false)
        )}
      </ScrollView>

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
                <LockIcon size={15} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>
                  {selected.isSecret ? 'نقل إلى الذكريات' : 'نقل إلى «أنا فقط»'}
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
  topHeader: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: { fontSize: 17, fontWeight: '800' },
  headerSub: { fontSize: 11, marginTop: 1 },
  captureCtaPill: { paddingHorizontal: 14, paddingVertical: 7.5, borderRadius: 999 },
  captureCtaText: { fontSize: 12, fontWeight: '800' },
  segBar: {
    flexDirection: 'row',
    gap: 9,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  segBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9.5,
    borderRadius: 12,
  },
  segText: { fontSize: 12.5, fontWeight: '800' },
  lockCardWrap: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 10 },
  lockCard: {
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  faceIdBox: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  lockTitle: { fontSize: 16.5, fontWeight: '800' },
  lockSub: { fontSize: 12.5, textAlign: 'center', lineHeight: 19 },
  faceIdCtaBtn: {
    width: '100%',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  faceIdCtaText: { fontSize: 13.5, fontWeight: '800' },
  pinToggleText: { fontSize: 11.5, fontWeight: '600' },
  pinFormRow: { flexDirection: 'row', gap: 8, width: '100%', marginTop: 4 },
  pinInput: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 18,
    letterSpacing: 8,
    fontWeight: '800',
  },
  pinSubmitBtn: { paddingHorizontal: 18, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  sectionBlock: { paddingHorizontal: 16, paddingTop: 12, gap: 10 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 13.5, fontWeight: '800' },
  inlineActionBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sectionMeta: { fontSize: 12, fontWeight: '600' },
  heroMemoryCard: {
    height: 138,
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#111',
  },
  heroMemoryText: { position: 'absolute', bottom: 12, left: 14, right: 14 },
  heroMemorySub: { color: 'rgba(255,255,255,0.85)', fontSize: 10.5, fontWeight: '700' },
  heroMemoryTitle: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '800', marginTop: 2 },
  tileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tile: { borderRadius: 12, overflow: 'hidden', position: 'relative' },
  favBadge: {
    position: 'absolute',
    top: 6,
    end: 6,
    backgroundColor: 'rgba(0,0,0,0.58)',
    padding: 4,
    borderRadius: 99,
  },
  lockTileBadge: {
    position: 'absolute',
    top: 6,
    end: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.62)',
    alignItems: 'center',
    justifyContent: 'center',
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
  vidBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  unlockedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  greenDot: { width: 9, height: 9, borderRadius: 4.5, backgroundColor: '#10B981' },
  unlockedTitle: { fontSize: 12.5, fontWeight: '800' },
  smallBarBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  emptyMemoriesCard: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  emptyMemTitle: { fontSize: 15, fontWeight: '800' },
  emptyMemSub: { fontSize: 12.5, textAlign: 'center', lineHeight: 19 },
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
