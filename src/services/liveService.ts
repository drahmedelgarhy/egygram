import { supabase } from '../lib/supabase';
import type { LiveMessageItem, LiveStreamItem } from '../types/social';
import { MEDIA } from '../data/media';

interface LiveStreamRow {
  id: string;
  host_id: string;
  host_name: string;
  host_handle: string;
  host_avatar: string | null;
  host_verified: boolean;
  title: string;
  category: string;
  cover_url: string | null;
  status: string;
  viewer_count: number;
  likes_count: number;
  total_stars_earned: number;
  started_at: string;
}

interface LiveMessageRow {
  id: string;
  stream_id: string;
  sender_id: string;
  sender_name: string;
  sender_avatar: string | null;
  message_type: 'chat' | 'gift' | 'join';
  body: string;
  gift_id: string | null;
  gift_name: string | null;
  gift_stars: number;
  combo_count: number;
  created_at: string;
}

function mapStreamRow(row: LiveStreamRow): LiveStreamItem {
  return {
    id: row.id,
    hostId: row.host_id,
    hostName: row.host_name,
    hostHandle: row.host_handle,
    hostAvatar: row.host_avatar || MEDIA.avatarAhmed,
    hostVerified: Boolean(row.host_verified),
    title: row.title,
    category: row.category || 'عام',
    coverUrl: row.cover_url || row.host_avatar || MEDIA.postDesk,
    status: row.status === 'ended' ? 'ended' : 'live',
    viewerCount: row.viewer_count ?? 1,
    likesCount: row.likes_count ?? 0,
    totalStarsEarned: row.total_stars_earned ?? 0,
    startedAt: row.started_at,
    isCloud: true,
  };
}

function mapMessageRow(row: LiveMessageRow): LiveMessageItem {
  return {
    id: row.id,
    streamId: row.stream_id,
    senderId: row.sender_id,
    senderName: row.sender_name,
    senderAvatar: row.sender_avatar || MEDIA.avatarAhmed,
    messageType: row.message_type,
    body: row.body,
    giftId: row.gift_id || undefined,
    giftName: row.gift_name || undefined,
    giftStars: row.gift_stars || 0,
    comboCount: row.combo_count || 1,
    createdAt: row.created_at,
  };
}

export async function fetchActiveLiveStreams(): Promise<LiveStreamItem[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('live_streams')
    .select('*')
    .eq('status', 'live')
    .order('started_at', { ascending: false })
    .limit(24);
  if (error || !data) return [];
  return (data as unknown as LiveStreamRow[]).map(mapStreamRow);
}

export async function startCloudLiveStream(payload: {
  hostId: string;
  hostName: string;
  hostHandle: string;
  hostAvatar?: string;
  hostVerified?: boolean;
  title: string;
  category: string;
}): Promise<{ stream?: LiveStreamItem; error?: string }> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };
  const { data, error } = await supabase
    .from('live_streams')
    .insert({
      host_id: payload.hostId,
      host_name: payload.hostName,
      host_handle: payload.hostHandle,
      host_avatar: payload.hostAvatar || null,
      host_verified: Boolean(payload.hostVerified),
      title: payload.title.trim() || 'بث مباشر على إيجي غرام',
      category: payload.category || 'عام',
      cover_url: payload.hostAvatar || null,
      status: 'live',
      viewer_count: 1,
    })
    .select('*')
    .single();
  if (error || !data) {
    return { error: error?.message || 'تعذر بدء البث المباشر.' };
  }
  return { stream: mapStreamRow(data as unknown as LiveStreamRow) };
}

export async function endCloudLiveStream(streamId: string): Promise<void> {
  if (!supabase) return;
  await supabase
    .from('live_streams')
    .update({ status: 'ended', ended_at: new Date().toISOString() })
    .eq('id', streamId);
}

export async function fetchLiveMessages(streamId: string): Promise<LiveMessageItem[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('live_messages')
    .select('*')
    .eq('stream_id', streamId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error || !data) return [];
  return (data as unknown as LiveMessageRow[]).reverse().map(mapMessageRow);
}

export async function sendLiveChatMessage(payload: {
  streamId: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  body: string;
  messageType?: 'chat' | 'join';
}): Promise<{ message?: LiveMessageItem; error?: string }> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };
  const clean = payload.body.trim().slice(0, 380);
  if (!clean) return { error: 'اكتب رسالة أولاً.' };
  const { data, error } = await supabase
    .from('live_messages')
    .insert({
      stream_id: payload.streamId,
      sender_id: payload.senderId,
      sender_name: payload.senderName,
      sender_avatar: payload.senderAvatar || null,
      message_type: payload.messageType || 'chat',
      body: clean,
    })
    .select('*')
    .single();
  if (error || !data) return { error: error?.message || 'تعذر إرسال الرسالة.' };
  return { message: mapMessageRow(data as unknown as LiveMessageRow) };
}

export async function sendLiveGiftCloud(payload: {
  streamId: string;
  giftId: string;
  comboCount?: number;
}): Promise<{
  ok: boolean;
  starsBalance?: number;
  totalStarsEarned?: number;
  editionLabel?: string;
  error?: string;
}> {
  if (!supabase) return { ok: false, error: 'الربط السحابي غير مفعّل.' };
  const { data, error } = await supabase.rpc('send_live_gift', {
    p_stream_id: payload.streamId,
    p_gift_id: payload.giftId,
    p_combo_count: payload.comboCount ?? 1,
  });
  if (error) return { ok: false, error: error.message };
  const res = (data || {}) as {
    ok?: boolean;
    error?: string;
    stars_balance?: number;
    total_stars_earned?: number;
    edition_label?: string;
  };
  if (!res.ok) return { ok: false, error: res.error || 'تعذر إرسال الهدية.' };
  return {
    ok: true,
    starsBalance: res.stars_balance,
    totalStarsEarned: res.total_stars_earned,
    editionLabel: res.edition_label,
  };
}

export async function likeLiveStreamCloud(streamId: string, delta = 1): Promise<number> {
  if (!supabase) return 0;
  const { data } = await supabase.rpc('like_live_stream', {
    p_stream_id: streamId,
    p_delta: delta,
  });
  return typeof data === 'number' ? data : 0;
}

export function subscribeToLiveRoom(
  streamId: string,
  callbacks: {
    onMessage: (msg: LiveMessageItem) => void;
    onStreamUpdate: (stream: LiveStreamItem) => void;
  }
): () => void {
  if (!supabase) return () => {};
  const channel = supabase
    .channel(`egygram-live-${streamId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'live_messages', filter: `stream_id=eq.${streamId}` },
      (payload) => {
        if (payload.new) {
          callbacks.onMessage(mapMessageRow(payload.new as unknown as LiveMessageRow));
        }
      }
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'live_streams', filter: `id=eq.${streamId}` },
      (payload) => {
        if (payload.new) {
          callbacks.onStreamUpdate(mapStreamRow(payload.new as unknown as LiveStreamRow));
        }
      }
    )
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}
