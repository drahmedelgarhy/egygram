import { MEDIA } from '../data/media';
import { sanitizeTextInput } from '../lib/security';
import { supabase } from '../lib/supabase';
import type {
  PageShopItem,
  PostPoll,
  StatusNoteItem,
  WeeklyChallengeItem,
} from '../types/social';

function formatTimeAgo(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const diffMin = Math.max(0, Math.floor(diffMs / 60_000));
  if (diffMin < 1) return 'الآن';
  if (diffMin < 60) return `منذ ${diffMin} دقيقة`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;
  return `منذ ${Math.floor(diffHours / 24)} يوم`;
}

export async function toggleCloudRepost(
  postId: string,
  userId: string,
  currentlyReposted: boolean
): Promise<{ error?: string }> {
  if (!supabase) return {};
  if (currentlyReposted) {
    const { error } = await supabase
      .from('post_reposts')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId);
    return error ? { error: error.message } : {};
  }
  const { error } = await supabase
    .from('post_reposts')
    .insert({ post_id: postId, user_id: userId });
  return error ? { error: error.message } : {};
}

export async function createCloudPoll(params: {
  postId: string;
  question: string;
  options: string[];
}): Promise<{ poll?: PostPoll; error?: string }> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };
  const optionObjs = params.options
    .map((label) => sanitizeTextInput(label, 80))
    .filter(Boolean)
    .slice(0, 6)
    .map((label) => ({ label, votes: 0 }));

  if (optionObjs.length < 2) {
    return { error: 'أضف خيارين على الأقل للتصويت.' };
  }

  const { data, error } = await supabase
    .from('post_polls')
    .insert({
      post_id: params.postId,
      question: sanitizeTextInput(params.question, 140),
      options: optionObjs,
    })
    .select('*')
    .single();

  if (error || !data) {
    return { error: error?.message || 'تعذر إنشاء التصويت.' };
  }

  return {
    poll: {
      id: data.id,
      question: data.question,
      options: optionObjs,
      endsAtLabel: 'مفتوح 7 أيام',
    },
  };
}

export async function voteCloudPoll(
  pollId: string,
  optionIndex: number
): Promise<{
  options?: { label: string; votes: number }[];
  votedIndex?: number;
  error?: string;
}> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };
  const { data, error } = await supabase.rpc('vote_in_poll', {
    p_poll_id: pollId,
    p_option_index: optionIndex,
  });
  if (error) return { error: error.message };
  const payload = data as {
    options?: { label: string; votes: number }[];
    voted_index?: number;
  } | null;
  return {
    options: payload?.options,
    votedIndex: payload?.voted_index,
  };
}

export async function updateCloudSaveCollection(
  postId: string,
  userId: string,
  collectionName: string
): Promise<{ error?: string }> {
  if (!supabase) return {};
  const cleanCol = sanitizeTextInput(collectionName, 50) || 'العناصر المحفوظة';
  const { error } = await supabase
    .from('post_saves')
    .upsert(
      { post_id: postId, user_id: userId, collection_name: cleanCol },
      { onConflict: 'post_id,user_id' }
    );
  return error ? { error: error.message } : {};
}

export async function fetchActiveStatusNotes(currentUserId?: string | null): Promise<StatusNoteItem[]> {
  if (!supabase) return [];
  const { data: rows, error } = await supabase
    .from('status_notes')
    .select('id, user_id, note_text, mood_tag, created_at')
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(24);

  if (error || !rows || rows.length === 0) return [];

  const userIds = Array.from(new Set(rows.map((r) => r.user_id)));
  const profileMap = new Map<string, { full_name: string; handle: string; avatar_url: string | null }>();

  if (userIds.length > 0) {
    const { data: profs } = await supabase
      .from('profiles')
      .select('id, full_name, handle, avatar_url')
      .in('id', userIds);
    for (const p of profs || []) {
      profileMap.set(p.id, {
        full_name: p.full_name,
        handle: p.handle,
        avatar_url: p.avatar_url,
      });
    }
  }

  return rows.map((r) => {
    const prof = profileMap.get(r.user_id);
    return {
      id: r.id,
      userId: r.user_id,
      authorName: prof?.full_name || 'عضو إيجي غرام',
      authorHandle: prof?.handle || 'member',
      authorAvatar: prof?.avatar_url || MEDIA.avatarAhmed,
      noteText: r.note_text,
      moodTag: r.mood_tag || undefined,
      timeAgo: formatTimeAgo(r.created_at),
      isMe: currentUserId ? r.user_id === currentUserId : false,
    };
  });
}

export async function upsertCloudStatusNote(params: {
  userId: string;
  noteText: string;
  moodTag?: string;
}): Promise<{ id?: string; error?: string }> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };
  const cleanText = sanitizeTextInput(params.noteText, 80);
  if (!cleanText) return { error: 'اكتب ملاحظة قصيرة قبل النشر.' };

  await supabase.from('status_notes').delete().eq('user_id', params.userId);
  const { data, error } = await supabase
    .from('status_notes')
    .insert({
      user_id: params.userId,
      note_text: cleanText,
      mood_tag: sanitizeTextInput(params.moodTag || '', 24),
    })
    .select('id')
    .single();

  if (error || !data) return { error: error?.message || 'تعذر نشر الملاحظة.' };
  return { id: data.id };
}

export async function recordCloudDailyCheckin(): Promise<{
  streakDays?: number;
  badges?: string[];
}> {
  if (!supabase) return {};
  const { data, error } = await supabase.rpc('record_daily_checkin');
  if (error || !data) return {};
  const res = data as { streak_days?: number; badges?: string[] };
  return {
    streakDays: res.streak_days,
    badges: res.badges,
  };
}

export async function fetchCloudPageShopItems(pageId?: string): Promise<PageShopItem[]> {
  if (!supabase) return [];
  let query = supabase
    .from('page_shop_items')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(50);

  if (pageId) {
    query = query.eq('page_id', pageId);
  }

  const { data, error } = await query;
  if (error || !data) return [];

  return data.map((row) => ({
    id: row.id,
    pageId: row.page_id,
    title: row.title,
    description: row.description,
    priceLabel: row.price_label,
    imageUrl: row.image_url || undefined,
    category: row.category,
  }));
}

export async function createCloudPageShopItem(payload: {
  pageId: string;
  title: string;
  description: string;
  priceLabel: string;
  imageUrl?: string;
  category: string;
}): Promise<{ item?: PageShopItem; error?: string }> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };
  const { data, error } = await supabase
    .from('page_shop_items')
    .insert({
      page_id: payload.pageId,
      title: sanitizeTextInput(payload.title, 100),
      description: sanitizeTextInput(payload.description, 300),
      price_label: sanitizeTextInput(payload.priceLabel, 40),
      image_url: payload.imageUrl || '',
      category: sanitizeTextInput(payload.category, 50) || 'منتجات وخدمات',
    })
    .select('*')
    .single();

  if (error || !data) return { error: error?.message || 'تعذر إضافة المنتج للصفحة.' };

  return {
    item: {
      id: data.id,
      pageId: data.page_id,
      title: data.title,
      description: data.description,
      priceLabel: data.price_label,
      imageUrl: data.image_url || undefined,
      category: data.category,
    },
  };
}

export async function fetchActiveChallenges(): Promise<WeeklyChallengeItem[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('weekly_challenges')
    .select('*')
    .eq('is_active', true)
    .order('entries_count', { ascending: false });

  if (error || !data) return [];

  return data.map((c) => {
    const daysLeft = Math.max(
      1,
      Math.ceil((new Date(c.ends_at).getTime() - Date.now()) / (24 * 60 * 60 * 1000))
    );
    return {
      id: c.id,
      title: c.title,
      hashtag: c.hashtag,
      description: c.description,
      prizeGiftId: c.prize_gift_id,
      prizeLabel: c.prize_label,
      entriesCount: c.entries_count,
      endsLabel: `ينتهي خلال ${daysLeft} أيام`,
    };
  });
}
