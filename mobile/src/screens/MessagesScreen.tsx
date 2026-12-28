import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { CloseIcon, PlusSquareIcon, VerifiedBadge } from '../components/Icons';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabase';
import {
  fetchStatusNotes,
  fetchThreads,
  type MobileStatusNote,
  type MobileThread,
} from '../services/egygramApi';
import type { RootStackParamList } from '../navigation/types';

type FolderFilter = 'all' | 'direct' | 'group' | 'channel';

export const MessagesScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { colors, userId, activeIdentity, showToast } = useApp();

  const [folder, setFolder] = useState<FolderFilter>('all');
  const [threads, setThreads] = useState<MobileThread[]>([]);
  const [notes, setNotes] = useState<MobileStatusNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // New chat / community modal
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [createKind, setCreateKind] = useState<'direct' | 'group' | 'channel'>('direct');
  const [targetHandle, setTargetHandle] = useState('');
  const [communityTitle, setCommunityTitle] = useState('');
  const [communityDesc, setCommunityDesc] = useState('');
  const [creating, setCreating] = useState(false);

  // Note composer modal
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');

  const loadAll = useCallback(
    async (isRefresh = false) => {
      if (!userId) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const [tList, nList] = await Promise.all([
          fetchThreads(userId),
          fetchStatusNotes(userId),
        ]);
        setThreads(tList);
        setNotes(nList);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [userId]
  );

  useEffect(() => {
    void loadAll(false);
  }, [loadAll]);

  const filteredThreads = useMemo(() => {
    if (folder === 'all') return threads;
    return threads.filter((t) => t.kind === folder);
  }, [threads, folder]);

  const onCreateChat = async () => {
    if (!userId || creating) return;
    setCreating(true);
    try {
      if (createKind === 'direct') {
        const clean = targetHandle.trim().toLowerCase().replace(/^@/, '');
        if (!clean) {
          showToast('أدخل اسم المستخدم @handle لبدء المحادثة.');
          return;
        }
        const { data, error } = await supabase.rpc('start_direct_thread', {
          p_target_handle: clean,
        });
        if (error || !data) {
          showToast('لم يتم العثور على هذا المستخدم.');
          return;
        }
        setNewModalOpen(false);
        setTargetHandle('');
        await loadAll(true);
        navigation.navigate('ChatRoom', { threadId: String(data), title: `@${clean}` });
      } else {
        if (!communityTitle.trim()) {
          showToast('أدخل اسم القناة أو المجموعة.');
          return;
        }
        const { data, error } = await supabase
          .from('threads')
          .insert({
            kind: createKind,
            title: communityTitle.trim(),
            description: communityDesc.trim() || 'مجتمع إيجي غرام',
            owner_id: userId,
            verified: true,
          })
          .select('id, title')
          .single();
        if (error || !data) {
          showToast('تعذر إنشاء القناة حالياً.');
          return;
        }
        setNewModalOpen(false);
        setCommunityTitle('');
        setCommunityDesc('');
        await loadAll(true);
        navigation.navigate('ChatRoom', { threadId: data.id, title: data.title });
      }
    } finally {
      setCreating(false);
    }
  };

  const publishNote = async () => {
    if (!userId || !noteDraft.trim()) return;
    await supabase.from('status_notes').delete().eq('user_id', userId);
    const { error } = await supabase.from('status_notes').insert({
      user_id: userId,
      note_text: noteDraft.trim(),
      mood_tag: '',
    });
    if (error) {
      showToast('تعذر حفظ الملاحظة.');
      return;
    }
    setNoteDraft('');
    setNoteModalOpen(false);
    showToast('تم نشر ملاحظتك لمدة 24 ساعة');
    void loadAll(true);
  };

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: colors.bgSurface }]}>
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>الرسائل والقنوات</Text>
        <Pressable
          onPress={() => {
            void Haptics.selectionAsync();
            setNewModalOpen(true);
          }}
          hitSlop={8}
        >
          <PlusSquareIcon size={24} color={colors.textPrimary} />
        </Pressable>
      </View>

      {/* Instagram 24h Status Notes Tray */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.notesTray, { borderBottomColor: colors.borderSubtle }]}
      >
        <Pressable onPress={() => setNoteModalOpen(true)} style={styles.noteItem}>
          <View
            style={[
              styles.noteBubble,
              { backgroundColor: colors.bgElevated, borderColor: colors.borderHairline },
            ]}
          >
            <Text style={[styles.noteBubbleText, { color: colors.textSecondary }]} numberOfLines={2}>
              + ملاحظة 24س
            </Text>
          </View>
          <View style={[styles.noteAvatar, { backgroundColor: colors.bgElevated }]}>
            {activeIdentity?.avatarUrl ? (
              <Image source={{ uri: activeIdentity.avatarUrl }} style={styles.noteAvatarImg} contentFit="cover" />
            ) : (
              <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>
                {(activeIdentity?.name || 'أ').slice(0, 1)}
              </Text>
            )}
          </View>
          <Text style={[styles.noteAuthor, { color: colors.textSecondary }]}>ملاحظتك</Text>
        </Pressable>

        {notes.map((n) => (
          <View key={n.id} style={styles.noteItem}>
            <View
              style={[
                styles.noteBubble,
                { backgroundColor: colors.bgElevated, borderColor: colors.borderSubtle },
              ]}
            >
              <Text style={[styles.noteBubbleText, { color: colors.textPrimary }]} numberOfLines={2}>
                {n.noteText}
              </Text>
            </View>
            <View style={[styles.noteAvatar, { backgroundColor: colors.bgElevated }]}>
              {n.authorAvatar ? (
                <Image source={{ uri: n.authorAvatar }} style={styles.noteAvatarImg} contentFit="cover" />
              ) : (
                <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>
                  {n.authorName.slice(0, 1)}
                </Text>
              )}
            </View>
            <Text style={[styles.noteAuthor, { color: colors.textPrimary }]} numberOfLines={1}>
              {n.authorName}
            </Text>
          </View>
        ))}
      </ScrollView>

      {/* Telegram-style Folders */}
      <View style={styles.foldersRow}>
        {(
          [
            { id: 'all', label: 'الكل' },
            { id: 'direct', label: 'خاص' },
            { id: 'group', label: 'مجموعات' },
            { id: 'channel', label: 'قنوات' },
          ] as const
        ).map((f) => {
          const active = folder === f.id;
          return (
            <Pressable
              key={f.id}
              onPress={() => setFolder(f.id)}
              style={[
                styles.folderChip,
                { backgroundColor: active ? colors.textPrimary : colors.bgElevated },
              ]}
            >
              <Text
                style={[
                  styles.folderText,
                  { color: active ? colors.bgSurface : colors.textSecondary },
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 32 }} color={colors.textPrimary} />
      ) : (
        <FlatList
          data={filteredThreads}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadAll(true)}
              tintColor={colors.textPrimary}
            />
          }
          style={{ backgroundColor: colors.bgPage }}
          contentContainerStyle={{ paddingBottom: 112 }}
          renderItem={({ item }) => {
            const lastMsg = item.messages[item.messages.length - 1];
            return (
              <Pressable
                onPress={() =>
                  navigation.navigate('ChatRoom', { threadId: item.id, title: item.title })
                }
                style={[
                  styles.threadRow,
                  { backgroundColor: colors.bgSurface, borderBottomColor: colors.borderSubtle },
                ]}
              >
                {item.avatarUrl ? (
                  <Image source={{ uri: item.avatarUrl }} style={styles.threadAvatar} contentFit="cover" />
                ) : (
                  <View style={[styles.threadAvatar, { backgroundColor: colors.bgElevated, alignItems: 'center', justifyContent: 'center' }]}>
                    <Text style={{ color: colors.textPrimary, fontWeight: '700', fontSize: 17 }}>
                      {item.title.slice(0, 1)}
                    </Text>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <View style={styles.threadTop}>
                    <View style={styles.titleRow}>
                      <Text style={[styles.threadTitle, { color: colors.textPrimary }]} numberOfLines={1}>
                        {item.title}
                      </Text>
                      {item.verified ? <VerifiedBadge size={14} /> : null}
                      <View style={[styles.kindPill, { backgroundColor: colors.bgElevated }]}>
                        <Text style={[styles.kindText, { color: colors.textSecondary }]}>
                          {item.kind === 'channel'
                            ? 'قناة'
                            : item.kind === 'group'
                              ? 'مجموعة'
                              : 'خاص'}
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.threadTime, { color: colors.textMuted }]}>
                      {lastMsg?.timeAgo || ''}
                    </Text>
                  </View>
                  <Text style={[styles.threadPreview, { color: colors.textSecondary }]} numberOfLines={1}>
                    {lastMsg ? lastMsg.body : item.subtitle || 'ابدأ المحادثة الآن'}
                  </Text>
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                لا توجد محادثات بعد
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                ابدأ محادثة خاصة عبر @handle أو أنشئ قناتك أو مجموعتك الخاصة.
              </Text>
              <Pressable
                onPress={() => setNewModalOpen(true)}
                style={[styles.emptyBtn, { backgroundColor: colors.textPrimary }]}
              >
                <Text style={[styles.emptyBtnText, { color: colors.bgSurface }]}>
                  محادثة أو قناة جديدة
                </Text>
              </Pressable>
            </View>
          }
        />
      )}

      {/* New Chat / Channel Modal */}
      <Modal
        visible={newModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setNewModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={{ flex: 1 }} onPress={() => setNewModalOpen(false)} />
          <View style={[styles.sheet, { backgroundColor: colors.bgSurface }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>
                محادثة أو مجتمع جديد
              </Text>
              <Pressable onPress={() => setNewModalOpen(false)}>
                <CloseIcon size={20} color={colors.textPrimary} />
              </Pressable>
            </View>

            <View style={[styles.segment, { backgroundColor: colors.bgElevated }]}>
              {(
                [
                  { id: 'direct', label: 'رسالة خاصة' },
                  { id: 'group', label: 'مجموعة' },
                  { id: 'channel', label: 'قناة بث' },
                ] as const
              ).map((k) => (
                <Pressable
                  key={k.id}
                  onPress={() => setCreateKind(k.id)}
                  style={[
                    styles.segBtn,
                    createKind === k.id && { backgroundColor: colors.bgSurface },
                  ]}
                >
                  <Text
                    style={[
                      styles.segText,
                      { color: createKind === k.id ? colors.textPrimary : colors.textSecondary },
                    ]}
                  >
                    {k.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {createKind === 'direct' ? (
              <TextInput
                value={targetHandle}
                onChangeText={setTargetHandle}
                autoCapitalize="none"
                placeholder="أدخل @username للعضو..."
                placeholderTextColor={colors.textMuted}
                style={[styles.input, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
              />
            ) : (
              <>
                <TextInput
                  value={communityTitle}
                  onChangeText={setCommunityTitle}
                  placeholder={createKind === 'channel' ? 'اسم القناة الرسمية' : 'اسم المجموعة'}
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
                />
                <TextInput
                  value={communityDesc}
                  onChangeText={setCommunityDesc}
                  placeholder="وصف مختصر (اختياري)"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { backgroundColor: colors.bgElevated, color: colors.textPrimary, marginTop: 10 }]}
                />
              </>
            )}

            <Pressable
              onPress={() => void onCreateChat()}
              disabled={creating}
              style={[styles.submitBtn, { backgroundColor: colors.textPrimary }]}
            >
              {creating ? (
                <ActivityIndicator color={colors.bgSurface} />
              ) : (
                <Text style={[styles.submitBtnText, { color: colors.bgSurface }]}>إنشاء وفتح</Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Status Note Composer */}
      <Modal
        visible={noteModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setNoteModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={{ flex: 1 }} onPress={() => setNoteModalOpen(false)} />
          <View style={[styles.sheet, { backgroundColor: colors.bgSurface }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>
                ملاحظة سريعة (24 ساعة)
              </Text>
              <Pressable onPress={() => setNoteModalOpen(false)}>
                <CloseIcon size={20} color={colors.textPrimary} />
              </Pressable>
            </View>
            <TextInput
              value={noteDraft}
              onChangeText={setNoteDraft}
              maxLength={60}
              placeholder="بماذا تفكر الآن؟ (حتى 60 حرفاً)"
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { backgroundColor: colors.bgElevated, color: colors.textPrimary }]}
            />
            <Pressable
              onPress={() => void publishNote()}
              style={[styles.submitBtn, { backgroundColor: colors.textPrimary }]}
            >
              <Text style={[styles.submitBtnText, { color: colors.bgSurface }]}>نشر الملاحظة</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    height: 52,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
  },
  notesTray: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  noteItem: {
    width: 78,
    alignItems: 'center',
  },
  noteBubble: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginBottom: -8,
    zIndex: 2,
    minHeight: 30,
    justifyContent: 'center',
  },
  noteBubbleText: {
    fontSize: 10.5,
    textAlign: 'center',
  },
  noteAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  noteAvatarImg: {
    width: '100%',
    height: '100%',
  },
  noteAuthor: {
    fontSize: 11.5,
    marginTop: 5,
  },
  foldersRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  folderChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  folderText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  threadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  threadAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  threadTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  threadTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  kindPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  kindText: {
    fontSize: 10,
    fontWeight: '700',
  },
  threadTime: {
    fontSize: 11.5,
  },
  threadPreview: {
    fontSize: 13,
    marginTop: 3,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 54,
    paddingHorizontal: 28,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  emptySub: {
    fontSize: 13.5,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  emptyBtn: {
    marginTop: 16,
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 999,
  },
  emptyBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    paddingBottom: 32,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  segment: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    marginBottom: 14,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  segText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  input: {
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  submitBtn: {
    marginTop: 14,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  submitBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
});
