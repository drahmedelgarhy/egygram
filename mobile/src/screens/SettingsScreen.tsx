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
import * as WebBrowser from 'expo-web-browser';
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';

export const SettingsScreen: React.FC = () => {
  const {
    colors,
    themeMode,
    setThemeMode,
    userId,
    workspace,
    activeIdentity,
    refreshWorkspace,
    showToast,
    signOut,
    deleteAccount,
  } = useApp();

  const [fullName, setFullName] = useState(activeIdentity?.name || '');
  const [bio, setBio] = useState(activeIdentity?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [privateAcc, setPrivateAcc] = useState(workspace?.privateAccount ?? false);
  const [onlineVis, setOnlineVis] = useState(workspace?.onlineStatusVisible ?? true);

  // Permanent Account Deletion Modal (Apple Guideline 5.1.1(v))
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);

  const saveProfile = async () => {
    if (!userId || savingProfile) return;
    setSavingProfile(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: fullName.trim() || activeIdentity?.name,
          bio: bio.trim(),
          private_account: privateAcc,
          online_status_visible: onlineVis,
        })
        .eq('id', userId);
      if (error) {
        showToast(error.message);
      } else {
        await refreshWorkspace();
        showToast('تم حفظ إعدادات حسابك بنجاح');
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const openLegal = (hash: string) => {
    void WebBrowser.openBrowserAsync(`https://egygram.com/#/${hash}`);
  };

  const onConfirmDelete = async () => {
    if (deleteConfirm.trim() !== 'حذف' && deleteConfirm.trim().toUpperCase() !== 'DELETE') {
      showToast('اكتب كلمة "حذف" أو "DELETE" لتأكيد الحذف النهائي.');
      return;
    }
    setDeleting(true);
    try {
      const res = await deleteAccount();
      if (res.error) {
        showToast(res.error);
      } else {
        setDeleteOpen(false);
      }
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

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Theme Switcher — EXCLUSIVELY inside Settings per AGENTS.md */}
        <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>المظهر (Theme)</Text>
          <View style={[styles.segment, { backgroundColor: colors.bgElevated }]}>
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setThemeMode('light');
              }}
              style={[
                styles.segBtn,
                themeMode === 'light' && { backgroundColor: colors.bgSurface },
              ]}
            >
              <Text
                style={[
                  styles.segText,
                  { color: themeMode === 'light' ? colors.textPrimary : colors.textSecondary },
                ]}
              >
                نهاري أبيض
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setThemeMode('dark');
              }}
              style={[
                styles.segBtn,
                themeMode === 'dark' && { backgroundColor: colors.bgSurface },
              ]}
            >
              <Text
                style={[
                  styles.segText,
                  { color: themeMode === 'dark' ? colors.textPrimary : colors.textSecondary },
                ]}
              >
                ليلي OLED
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Profile & Privacy */}
        <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>الملف والخصوصية</Text>
          <Text style={[styles.label, { color: colors.textSecondary }]}>الاسم الكامل</Text>
          <TextInput
            value={fullName}
            onChangeText={setFullName}
            style={[styles.input, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
          />
          <Text style={[styles.label, { color: colors.textSecondary }]}>النبذة الشخصية</Text>
          <TextInput
            value={bio}
            onChangeText={setBio}
            multiline
            style={[styles.textarea, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
          />

          <View style={styles.toggleRow}>
            <Text style={[styles.toggleLabel, { color: colors.textPrimary }]}>حساب خاص</Text>
            <Switch value={privateAcc} onValueChange={setPrivateAcc} />
          </View>

          <View style={styles.toggleRow}>
            <Text style={[styles.toggleLabel, { color: colors.textPrimary }]}>
              إظهار حالة الاتصال (نشط الآن)
            </Text>
            <Switch value={onlineVis} onValueChange={setOnlineVis} />
          </View>

          <Pressable
            onPress={() => void saveProfile()}
            disabled={savingProfile}
            style={[styles.saveBtn, { backgroundColor: colors.textPrimary }]}
          >
            {savingProfile ? (
              <ActivityIndicator color={colors.bgSurface} />
            ) : (
              <Text style={[styles.saveBtnText, { color: colors.bgSurface }]}>حفظ التغييرات</Text>
            )}
          </Pressable>
        </View>

        {/* Legal & Support */}
        <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>السياسات والدعم</Text>
          {(
            [
              { label: 'سياسة الخصوصية', hash: 'privacy' },
              { label: 'شروط الاستخدام والمحتوى', hash: 'terms' },
              { label: 'سياسة النجوم والمشتريات', hash: 'refund-policy' },
              { label: 'التواصل والدعم الفني', hash: 'contact' },
            ] as const
          ).map((item) => (
            <Pressable
              key={item.hash}
              onPress={() => openLegal(item.hash)}
              style={[styles.linkRow, { borderBottomColor: colors.borderSubtle }]}
            >
              <Text style={[styles.linkText, { color: colors.textPrimary }]}>{item.label}</Text>
              <Text style={{ color: colors.textMuted }}>↗</Text>
            </Pressable>
          ))}
        </View>

        {/* Account Actions */}
        <Pressable
          onPress={confirmSignOut}
          style={[styles.outlineBtn, { borderColor: colors.borderHairline, backgroundColor: colors.bgSurface }]}
        >
          <Text style={[styles.outlineBtnText, { color: colors.textPrimary }]}>تسجيل الخروج</Text>
        </Pressable>

        {/* Permanent Account Deletion — Required by Apple App Store & Google Play */}
        <Pressable
          onPress={() => setDeleteOpen(true)}
          style={[styles.dangerBtn, { backgroundColor: colors.accentRedSoft }]}
        >
          <Text style={[styles.dangerBtnText, { color: colors.accentRed }]}>
            حذف الحساب وبياناتي نهائياً
          </Text>
        </Pressable>
      </ScrollView>

      <Modal
        visible={deleteOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.bgSurface }]}>
            <Text style={[styles.modalTitle, { color: colors.accentRed }]}>
              تأكيد حذف الحساب نهائياً
            </Text>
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
              <Pressable
                onPress={() => setDeleteOpen(false)}
                style={[styles.modalCancel, { backgroundColor: colors.bgElevated }]}
              >
                <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>إلغاء</Text>
              </Pressable>
              <Pressable
                onPress={() => void onConfirmDelete()}
                disabled={deleting}
                style={[styles.modalDanger, { backgroundColor: colors.accentRed }]}
              >
                {deleting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>حذف نهائي</Text>
                )}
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
  scroll: {
    padding: 16,
    gap: 14,
    paddingBottom: 36,
  },
  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  segment: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  segText: {
    fontSize: 13.5,
    fontWeight: '700',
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
    paddingVertical: 11,
    fontSize: 14.5,
    minHeight: 74,
    textAlignVertical: 'top',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  saveBtn: {
    borderRadius: 13,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  saveBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '600',
  },
  outlineBtn: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 14,
    alignItems: 'center',
  },
  outlineBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  dangerBtn: {
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  dangerBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.58)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 22,
    padding: 20,
    gap: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  modalBody: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  modalBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  modalCancel: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalDanger: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
});
