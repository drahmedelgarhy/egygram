import React, { useCallback, useEffect, useState } from 'react';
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
import { CloseIcon } from '../components/Icons';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import { updateFullProfileNative } from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'PrivacyCenter'>;

interface PersonRow {
  id: string;
  fullName: string;
  handle: string;
  selected: boolean;
}

export const PrivacyCenterScreen: React.FC<Props> = ({ route }) => {
  const { colors, userId, activeIdentity, refreshWorkspace, showToast } = useApp();
  const [section, setSection] = useState<'controls' | 'close_friends' | 'blocked' | 'muted' | 'hidden_words'>(
    route.params?.initialSection || 'controls'
  );

  const [hideLikes, setHideLikes] = useState(Boolean(activeIdentity?.hideLikeCounts));
  const [commentsCtrl, setCommentsCtrl] = useState<'everyone' | 'followers' | 'off'>(
    activeIdentity?.commentsControl || 'everyone'
  );
  const [mentionsCtrl, setMentionsCtrl] = useState<'everyone' | 'followers' | 'off'>(
    activeIdentity?.mentionsControl || 'everyone'
  );
  const [hiddenWords, setHiddenWords] = useState<string[]>(activeIdentity?.hiddenWords || []);
  const [wordDraft, setWordDraft] = useState('');

  const [people, setPeople] = useState<PersonRow[]>([]);
  const [loading, setLoading] = useState(false);

  const loadPeopleList = useCallback(async () => {
    if (!userId || (section !== 'close_friends' && section !== 'blocked' && section !== 'muted')) {
      return;
    }
    setLoading(true);
    try {
      const [{ data: profs }, { data: links }] = await Promise.all([
        supabase.from('profiles').select('id, full_name, handle').neq('id', userId).limit(40),
        section === 'close_friends'
          ? supabase.from('close_friends').select('friend_id').eq('user_id', userId)
          : section === 'blocked'
            ? supabase.from('user_blocks').select('blocked_id').eq('blocker_id', userId)
            : supabase.from('user_mutes').select('muted_id').eq('muter_id', userId),
      ]);
      const setIds = new Set(
        (links || []).map((r: Record<string, string>) => r.friend_id || r.blocked_id || r.muted_id)
      );
      setPeople(
        (profs || []).map((p) => ({
          id: p.id,
          fullName: p.full_name,
          handle: p.handle,
          selected: setIds.has(p.id),
        }))
      );
    } finally {
      setLoading(false);
    }
  }, [section, userId]);

  useEffect(() => {
    void loadPeopleList();
  }, [loadPeopleList]);

  const togglePerson = async (person: PersonRow) => {
    if (!userId) return;
    const next = !person.selected;
    setPeople((prev) => prev.map((p) => (p.id === person.id ? { ...p, selected: next } : p)));
    if (section === 'close_friends') {
      if (next) await supabase.from('close_friends').insert({ user_id: userId, friend_id: person.id });
      else await supabase.from('close_friends').delete().eq('user_id', userId).eq('friend_id', person.id);
    } else if (section === 'blocked') {
      if (next) await supabase.from('user_blocks').insert({ blocker_id: userId, blocked_id: person.id });
      else await supabase.from('user_blocks').delete().eq('blocker_id', userId).eq('blocked_id', person.id);
    } else if (section === 'muted') {
      if (next) await supabase.from('user_mutes').insert({ muter_id: userId, muted_id: person.id });
      else await supabase.from('user_mutes').delete().eq('muter_id', userId).eq('muted_id', person.id);
    }
  };

  const saveControls = async (nextWords = hiddenWords) => {
    if (!userId) return;
    const res = await updateFullProfileNative(userId, {
      hide_like_counts: hideLikes,
      comments_control: commentsCtrl,
      mentions_control: mentionsCtrl,
      hidden_words: nextWords,
    });
    if (res.error) showToast(res.error);
    else {
      await refreshWorkspace();
      showToast('تم حفظ إعدادات الخصوصية والأمان');
    }
  };

  const addHiddenWord = () => {
    const clean = wordDraft.trim();
    if (!clean || hiddenWords.includes(clean)) return;
    const next = [...hiddenWords, clean];
    setHiddenWords(next);
    setWordDraft('');
    void saveControls(next);
  };

  const removeHiddenWord = (word: string) => {
    const next = hiddenWords.filter((w) => w !== word);
    setHiddenWords(next);
    void saveControls(next);
  };

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ maxHeight: 54, backgroundColor: colors.bgSurface }}
        contentContainerStyle={styles.topTabs}
      >
        {(
          [
            { id: 'controls', label: 'التعليقات والإشارات' },
            { id: 'close_friends', label: 'الأصدقاء المقربون' },
            { id: 'hidden_words', label: 'الكلمات المخفية' },
            { id: 'blocked', label: 'المحظورون' },
            { id: 'muted', label: 'المكتومون' },
          ] as const
        ).map((t) => (
          <Pressable
            key={t.id}
            onPress={() => setSection(t.id)}
            style={[
              styles.tabPill,
              { backgroundColor: section === t.id ? colors.textPrimary : colors.bgElevated },
            ]}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: section === t.id ? colors.bgSurface : colors.textPrimary }}>
              {t.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.body}>
        {section === 'controls' ? (
          <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>التحكم في التفاعل</Text>
            <View style={styles.toggleRow}>
              <Text style={{ color: colors.textPrimary, fontWeight: '600', fontSize: 14 }}>
                إخفاء عداد الإعجابات عن الآخرين
              </Text>
              <Switch value={hideLikes} onValueChange={setHideLikes} />
            </View>

            <Text style={[styles.subLabel, { color: colors.textSecondary }]}>من يمكنه التعليق على منشوراتك</Text>
            <View style={styles.optionRow}>
              {([
                { id: 'everyone', label: 'الجميع' },
                { id: 'followers', label: 'المتابعون فقط' },
                { id: 'off', label: 'مغلق' },
              ] as const).map((opt) => (
                <Pressable
                  key={opt.id}
                  onPress={() => setCommentsCtrl(opt.id)}
                  style={[
                    styles.optChip,
                    { backgroundColor: commentsCtrl === opt.id ? colors.textPrimary : colors.bgElevated },
                  ]}
                >
                  <Text style={{ fontWeight: '700', fontSize: 12.5, color: commentsCtrl === opt.id ? colors.bgSurface : colors.textPrimary }}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.subLabel, { color: colors.textSecondary }]}>من يمكنه الإشارة إليك (@Mentions)</Text>
            <View style={styles.optionRow}>
              {([
                { id: 'everyone', label: 'الجميع' },
                { id: 'followers', label: 'المتابعون فقط' },
                { id: 'off', label: 'لا أحد' },
              ] as const).map((opt) => (
                <Pressable
                  key={opt.id}
                  onPress={() => setMentionsCtrl(opt.id)}
                  style={[
                    styles.optChip,
                    { backgroundColor: mentionsCtrl === opt.id ? colors.textPrimary : colors.bgElevated },
                  ]}
                >
                  <Text style={{ fontWeight: '700', fontSize: 12.5, color: mentionsCtrl === opt.id ? colors.bgSurface : colors.textPrimary }}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable onPress={() => void saveControls()} style={[styles.saveBtn, { backgroundColor: colors.textPrimary }]}>
              <Text style={{ color: colors.bgSurface, fontWeight: '700', fontSize: 14.5 }}>حفظ الإعدادات</Text>
            </Pressable>
          </View>
        ) : section === 'hidden_words' ? (
          <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>فلتر الكلمات المخفية (Hidden Words)</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 12.5, lineHeight: 19 }}>
              أضف الكلمات المسيئة التي تريد إخفاء التعليقات التي تحتوي عليها تلقائياً.
            </Text>
            <View style={styles.wordRow}>
              <TextInput
                value={wordDraft}
                onChangeText={setWordDraft}
                placeholder="أضف كلمة لإخفائها..."
                placeholderTextColor={colors.textMuted}
                style={[styles.wordInput, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
              />
              <Pressable onPress={addHiddenWord} style={[styles.addBtn, { backgroundColor: colors.textPrimary }]}>
                <Text style={{ color: colors.bgSurface, fontWeight: '700' }}>إضافة</Text>
              </Pressable>
            </View>
            <View style={styles.chipsWrap}>
              {hiddenWords.map((w) => (
                <Pressable
                  key={w}
                  onPress={() => removeHiddenWord(w)}
                  style={[styles.wordChip, { backgroundColor: colors.bgElevated }]}
                >
                  <Text style={{ color: colors.textPrimary, fontWeight: '600', fontSize: 13 }}>{w}</Text>
                  <CloseIcon size={13} color={colors.textMuted} />
                </Pressable>
              ))}
            </View>
          </View>
        ) : loading ? (
          <ActivityIndicator style={{ marginTop: 32 }} color={colors.textPrimary} />
        ) : (
          <View style={[styles.card, { backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle }]}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {section === 'close_friends'
                ? 'الأصدقاء المقربون (Close Friends)'
                : section === 'blocked'
                  ? 'إدارة الحسابات المحظورة'
                  : 'إدارة الحسابات المكتومة'}
            </Text>
            {people.map((p) => (
              <View key={p.id} style={[styles.personRow, { borderBottomColor: colors.borderSubtle }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 14 }}>{p.fullName}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>@{p.handle}</Text>
                </View>
                <Pressable
                  onPress={() => void togglePerson(p)}
                  style={[
                    styles.toggleBtn,
                    {
                      backgroundColor: p.selected
                        ? section === 'close_friends'
                          ? '#16A34A'
                          : colors.accentRed
                        : colors.bgElevated,
                    },
                  ]}
                >
                  <Text style={{ color: p.selected ? '#FFFFFF' : colors.textPrimary, fontWeight: '700', fontSize: 12.5 }}>
                    {p.selected
                      ? section === 'close_friends'
                        ? 'مقرّب ✓'
                        : section === 'blocked'
                          ? 'محظور'
                          : 'مكتوم'
                      : 'إضافة'}
                  </Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topTabs: { paddingHorizontal: 12, alignItems: 'center', gap: 8 },
  tabPill: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 999 },
  body: { padding: 16, gap: 14 },
  card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 12 },
  title: { fontSize: 16, fontWeight: '800' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  subLabel: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  optionRow: { flexDirection: 'row', gap: 8 },
  optChip: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  saveBtn: { borderRadius: 14, paddingVertical: 13, alignItems: 'center', marginTop: 6 },
  wordRow: { flexDirection: 'row', gap: 8 },
  wordInput: { flex: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  addBtn: { paddingHorizontal: 16, borderRadius: 12, justifyContent: 'center' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  wordChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  toggleBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999 },
});
