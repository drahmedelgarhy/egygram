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
import * as Haptics from 'expo-haptics';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'CreatePage'>;

const PAGE_CATEGORIES = [
  'علامة تجارية وأعمال',
  'صانع محتوى',
  'متجر ومنتجات',
  'تقنية وبرمجة',
  'تعليم وتدريب',
  'إعلام وأخبار',
  'مطاعم ومقاهي',
];

export const CreatePageScreen: React.FC<Props> = ({ navigation }) => {
  const { colors, userId, refreshWorkspace, showToast } = useApp();
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [category, setCategory] = useState(PAGE_CATEGORIES[0]);
  const [bio, setBio] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onCreate = async () => {
    if (!userId || submitting) return;
    const cleanHandle = handle.trim().toLowerCase().replace(/^@/, '').replace(/[^a-z0-9._]/g, '');
    if (!name.trim() || cleanHandle.length < 3) {
      showToast('أدخل اسم الصفحة ومعرّفاً فريداً (3 أحرف إنجليزية على الأقل).');
      return;
    }

    setSubmitting(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const { error } = await supabase.from('pages').insert({
        owner_id: userId,
        name: name.trim(),
        handle: cleanHandle,
        category: category.trim() || 'صفحة رسمية',
        bio: bio.trim(),
      });
      if (error) {
        showToast(error.message);
        return;
      }
      await refreshWorkspace();
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast('تم إنشاء صفحتك الرسمية بنجاح!');
      navigation.goBack();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={[styles.lead, { color: colors.textSecondary }]}>
          أنشئ صفحة احترافية لعلامتك التجارية أو مشروعك منفصلة تماماً عن حسابك الشخصي.
        </Text>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle },
          ]}
        >
          <Text style={[styles.label, { color: colors.textSecondary }]}>اسم الصفحة</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="مثال: استوديو القاهرة للإبداع"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>معرّف الصفحة (@handle)</Text>
          <TextInput
            value={handle}
            onChangeText={setHandle}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="cairo.studio"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              { backgroundColor: colors.bgElevated, color: colors.textPrimary, textAlign: 'left' },
            ]}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>تصنيف الصفحة</Text>
          <View style={styles.catGrid}>
            {PAGE_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    setCategory(cat);
                  }}
                  style={[
                    styles.catPill,
                    {
                      backgroundColor: active ? colors.textPrimary : colors.bgElevated,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.catText,
                      { color: active ? colors.bgSurface : colors.textPrimary },
                    ]}
                  >
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.label, { color: colors.textSecondary }]}>نبذة الصفحة</Text>
          <TextInput
            value={bio}
            onChangeText={setBio}
            multiline
            placeholder="عرّف جمهورك بصفحتك وخدماتك..."
            placeholderTextColor={colors.textMuted}
            style={[
              styles.textarea,
              { backgroundColor: colors.bgElevated, color: colors.textPrimary },
            ]}
          />
        </View>

        <Pressable
          onPress={() => void onCreate()}
          disabled={submitting}
          style={[styles.submitBtn, { backgroundColor: colors.textPrimary }]}
        >
          {submitting ? (
            <ActivityIndicator color={colors.bgSurface} />
          ) : (
            <Text style={[styles.submitText, { color: colors.bgSurface }]}>
              إنشاء الصفحة الآن
            </Text>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 14 },
  lead: { fontSize: 13.5, lineHeight: 20 },
  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 10,
  },
  label: { fontSize: 12.5, fontWeight: '700', marginTop: 4 },
  input: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    textAlign: 'right',
  },
  textarea: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    minHeight: 90,
    textAlign: 'right',
    textAlignVertical: 'top',
  },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  catPill: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  catText: { fontSize: 12, fontWeight: '700' },
  submitBtn: {
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitText: { fontSize: 15, fontWeight: '800' },
});
