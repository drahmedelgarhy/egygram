import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import {
  ArchiveIcon,
  BanIcon,
  BookmarkIcon,
  ChartIcon,
  LockIcon,
  PlusSquareIcon,
  ShieldIcon,
  StarIcon,
  UserIcon,
  VaultIcon,
} from '../components/Icons';
import { useApp } from '../context/AppContext';
import { updateFullProfileNative } from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const {
    colors,
    themeMode,
    setThemeMode,
    userId,
    workspace,
    savedAccounts,
    openAccountCenter,
    openAddAccount,
    refreshWorkspace,
    showToast,
    signOut,
    deleteAccount,
  } = useApp();

  const [privateAcc, setPrivateAcc] = useState(workspace?.privateAccount ?? false);
  const [onlineVis, setOnlineVis] = useState(workspace?.onlineStatusVisible ?? true);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);

  const updateToggle = async (field: 'private_account' | 'online_status_visible', val: boolean) => {
    if (!userId) return;
    if (field === 'private_account') setPrivateAcc(val);
    else setOnlineVis(val);
    const res = await updateFullProfileNative(userId, { [field]: val });
    if (res.error) showToast(res.error);
    else await refreshWorkspace();
  };

  const onConfirmDelete = async () => {
    if (deleteConfirm.trim() !== 'حذف' && deleteConfirm.trim().toUpperCase() !== 'DELETE') {
      showToast('اكتب كلمة "حذف" أو "DELETE" لتأكيد الحذف النهائي.');
      return;
    }
    setDeleting(true);
    try {
      const res = await deleteAccount();
      if (res.error) showToast(res.error);
      else setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const confirmSignOut = () => {
    Alert.alert('تسجيل الخروج', 'هل تريد تسجيل الخروج من حسابك على هذا الجهاز؟', [
      { text: 'إلغاء', style: 'cancel' },
      { text: 'خروج', style: 'destructive', onPress: () => void signOut() },
    ]);
  };

  const RowItem: React.FC<{
    icon: React.ReactNode;
    label: string;
    value?: string;
    onPress: () => void;
    last?: boolean;
  }> = ({ icon, label, value, onPress, last }) => (
    <Pressable
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      style={[
        styles.rowItem,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle },
      ]}
    >
      <View style={styles.rowIcon}>{icon}</View>
      <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>{label}</Text>
      {value ? <Text style={[styles.rowVal, { color: colors.textMuted }]}>{value}</Text> : null}
      <Text style={{ color: colors.textMuted, fontSize: 16 }}>‹</Text>
    </Pressable>
  );

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Section 1: How you use Egygram (Instagram Style) */}
        <Text style={[styles.groupHeader, { color: colors.textSecondary }]}>استخدامك لإيجي غرام</Text>
        <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          <RowItem
            icon={<BookmarkIcon size={19} color={colors.textPrimary} />}
            label="المحفوظات والمجموعات (Saved)"
            onPress={() => navigation.navigate('SavedArchive', { initialTab: 'saved' })}
          />
          <RowItem
            icon={<ArchiveIcon size={19} color={colors.textPrimary} />}
            label="أرشيف القصص والمنشورات (Archive)"
            onPress={() => navigation.navigate('SavedArchive', { initialTab: 'archive' })}
          />
          <RowItem
            icon={<ChartIcon size={19} color={colors.textPrimary} />}
            label="نشاطك وسجل التفاعل (Your Activity)"
            onPress={() => navigation.navigate('SavedArchive', { initialTab: 'activity' })}
          />
          <RowItem
            icon={<VaultIcon size={19} color={colors.textPrimary} />}
            label="الذكريات وخزنة «أنا فقط» (Only Me · Face ID)"
            onPress={() => navigation.navigate('Vault')}
            last
          />
        </View>

        {/* Section 2: Creator Insights & Account Tools */}
        <Text style={[styles.groupHeader, { color: colors.textSecondary }]}>أدوات المبدع والملف الشخصي</Text>
        <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          <RowItem
            icon={<UserIcon size={19} color={colors.textPrimary} />}
            label="تعديل الملف الشخصي (الصورة، الغلاف، @username، الروابط)"
            onPress={() => navigation.navigate('EditProfile')}
          />
          <RowItem
            icon={<ChartIcon size={19} color={colors.accentBlue} />}
            label="لوحة التحكم الاحترافية (Professional Dashboard)"
            onPress={() => navigation.navigate('ProDashboard')}
          />
          <RowItem
            icon={<StarIcon size={19} color={colors.accentGold} />}
            label="محفظة النجوم ومشتريات المتجر"
            value={`${(workspace?.starsBalance ?? 0).toLocaleString('en-US')} ★`}
            onPress={() => navigation.navigate('Wallet')}
          />
          <RowItem
            icon={<PlusSquareIcon size={19} color={colors.textPrimary} />}
            label="إنشاء صفحة أعمال رسمية"
            onPress={() => navigation.navigate('Create', { initialMode: 'page' })}
            last
          />
        </View>

        {/* Section 3: Who can see your content & Privacy */}
        <Text style={[styles.groupHeader, { color: colors.textSecondary }]}>الخصوصية ومن يتفاعل معك</Text>
        <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          <View style={[styles.toggleRow, { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle }]}>
            <View style={styles.rowIcon}>
              <LockIcon size={18} color={colors.textPrimary} />
            </View>
            <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>حساب خاص (Private Account)</Text>
            <Switch value={privateAcc} onValueChange={(v) => void updateToggle('private_account', v)} />
          </View>
          <View style={[styles.toggleRow, { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.borderSubtle }]}>
            <View style={styles.rowIcon}>
              <ShieldIcon size={18} color={colors.textPrimary} />
            </View>
            <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>إظهار حالة الاتصال (نشط الآن)</Text>
            <Switch value={onlineVis} onValueChange={(v) => void updateToggle('online_status_visible', v)} />
          </View>
          <RowItem
            icon={<StarIcon size={18} color="#16A34A" />}
            label="الأصدقاء المقربون (Close Friends)"
            onPress={() => navigation.navigate('PrivacyCenter', { initialSection: 'close_friends' })}
          />
          <RowItem
            icon={<ShieldIcon size={18} color={colors.textPrimary} />}
            label="التعليقات والإشارات وعداد الإعجابات"
            onPress={() => navigation.navigate('PrivacyCenter', { initialSection: 'controls' })}
          />
          <RowItem
            icon={<BanIcon size={18} color={colors.textPrimary} />}
            label="الكلمات المخفية (Hidden Words)"
            onPress={() => navigation.navigate('PrivacyCenter', { initialSection: 'hidden_words' })}
          />
          <RowItem
            icon={<BanIcon size={18} color={colors.accentRed} />}
            label="الحسابات المحظورة والمكتومة"
            onPress={() => navigation.navigate('PrivacyCenter', { initialSection: 'blocked' })}
            last
          />
        </View>

        {/* Section 4: Appearance (Theme Switcher — EXCLUSIVELY inside Settings per AGENTS.md) */}
        <Text style={[styles.groupHeader, { color: colors.textSecondary }]}>المظهر (Theme)</Text>
        <View style={[styles.themeCard, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          <View style={[styles.segment, { backgroundColor: colors.bgElevated }]}>
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setThemeMode('light');
              }}
              style={[styles.segBtn, themeMode === 'light' && { backgroundColor: colors.bgSurface }]}
            >
              <Text style={[styles.segText, { color: themeMode === 'light' ? colors.textPrimary : colors.textSecondary }]}>
                نهاري أبيض
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setThemeMode('dark');
              }}
              style={[styles.segBtn, themeMode === 'dark' && { backgroundColor: colors.bgSurface }]}
            >
              <Text style={[styles.segText, { color: themeMode === 'dark' ? colors.textPrimary : colors.textSecondary }]}>
                ليلي OLED
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Section 5: Native In-App Legal & Support (ZERO browser exit!) */}
        <Text style={[styles.groupHeader, { color: colors.textSecondary }]}>المعلومات والدعم (داخل التطبيق)</Text>
        <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          <RowItem
            icon={<ShieldIcon size={18} color={colors.textSecondary} />}
            label="سياسة الخصوصية"
            onPress={() => navigation.navigate('NativeLegal', { page: 'privacy' })}
          />
          <RowItem
            icon={<ShieldIcon size={18} color={colors.textSecondary} />}
            label="شروط الاستخدام والمحتوى"
            onPress={() => navigation.navigate('NativeLegal', { page: 'terms' })}
          />
          <RowItem
            icon={<StarIcon size={18} color={colors.textSecondary} />}
            label="سياسة النجوم والمشتريات"
            onPress={() => navigation.navigate('NativeLegal', { page: 'refund' })}
          />
          <RowItem
            icon={<ShieldIcon size={18} color={colors.textSecondary} />}
            label="الدعم الفني والتواصل"
            onPress={() => navigation.navigate('NativeLegal', { page: 'contact' })}
          />
          <RowItem
            icon={<ShieldIcon size={18} color={colors.textSecondary} />}
            label="عن إيجي غرام"
            value="v1.0"
            onPress={() => navigation.navigate('NativeLegal', { page: 'about' })}
            last
          />
        </View>

        {/* Account Switching & Actions */}
        <Text style={[styles.groupHeader, { color: colors.textSecondary }]}>الحسابات والجلسات</Text>
        <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          <RowItem
            icon={<UserIcon size={19} color={colors.textPrimary} />}
            label="مركز الحسابات والتبديل الفوري"
            value={`${Math.max(1, savedAccounts.length)} حساب`}
            onPress={openAccountCenter}
          />
          <RowItem
            icon={<PlusSquareIcon size={19} color={colors.accentBlue} />}
            label="إضافة حساب إيجي غرام آخر"
            onPress={() => void openAddAccount()}
            last
          />
        </View>

        <Pressable
          onPress={confirmSignOut}
          style={[styles.outlineBtn, { borderColor: colors.borderHairline, backgroundColor: colors.bgSurface }]}
        >
          <Text style={[styles.outlineBtnText, { color: colors.textPrimary }]}>تسجيل الخروج من الحساب الحالي</Text>
        </Pressable>

        <Pressable
          onPress={() => setDeleteOpen(true)}
          style={[styles.dangerBtn, { backgroundColor: colors.accentRedSoft }]}
        >
          <Text style={[styles.dangerBtnText, { color: colors.accentRed }]}>
            حذف الحساب وبياناتي نهائياً
          </Text>
        </Pressable>
      </ScrollView>

      <Modal visible={deleteOpen} transparent animationType="fade" onRequestClose={() => setDeleteOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.bgSurface }]}>
            <Text style={[styles.modalTitle, { color: colors.accentRed }]}>تأكيد حذف الحساب نهائياً</Text>
            <Text style={[styles.modalBody, { color: colors.textSecondary }]}>
              سيتم إخفاء ملفك الشخصي وإزالة ظهورك في رادار القريبين وإنهاء جميع جلساتك بشكل دائم.
              اكتب كلمة "حذف" للمتابعة:
            </Text>
            <TextInput
              value={deleteConfirm}
              onChangeText={setDeleteConfirm}
              placeholder="اكتب: حذف"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
            />
            <View style={styles.modalBtns}>
              <Pressable onPress={() => setDeleteOpen(false)} style={[styles.modalCancel, { backgroundColor: colors.bgElevated }]}>
                <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>إلغاء</Text>
              </Pressable>
              <Pressable onPress={() => void onConfirmDelete()} disabled={deleting} style={[styles.modalDanger, { backgroundColor: colors.accentRed }]}>
                {deleting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>حذف نهائي</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 10, paddingBottom: 40 },
  groupHeader: { fontSize: 12.5, fontWeight: '700', paddingHorizontal: 4, marginTop: 6 },
  card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  themeCard: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 12 },
  rowItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 14, gap: 11 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11, gap: 11 },
  rowIcon: { width: 24, alignItems: 'center' },
  rowLabel: { flex: 1, fontSize: 14.5, fontWeight: '600' },
  rowVal: { fontSize: 12.5, fontWeight: '600', marginEnd: 4 },
  segment: { flexDirection: 'row', borderRadius: 12, padding: 4 },
  segBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  segText: { fontSize: 13.5, fontWeight: '700' },
  outlineBtn: { borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  outlineBtnText: { fontSize: 14.5, fontWeight: '700' },
  dangerBtn: { borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  dangerBtnText: { fontSize: 14.5, fontWeight: '700' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.58)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  modalCard: { width: '100%', maxWidth: 360, borderRadius: 22, padding: 20, gap: 12 },
  modalTitle: { fontSize: 17, fontWeight: '800' },
  modalBody: { fontSize: 13.5, lineHeight: 20 },
  input: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14.5 },
  modalBtns: { flexDirection: 'row', gap: 10, marginTop: 6 },
  modalCancel: { flex: 1, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  modalDanger: { flex: 1, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
});
