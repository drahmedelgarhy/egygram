import { supabase } from '../lib/supabase';

export interface MobileLiveStream {
  id: string;
  hostId: string;
  hostName: string;
  hostHandle: string;
  hostAvatar: string | null;
  hostVerified: boolean;
  title: string;
  category: string;
  status: 'live' | 'ended';
  viewerCount: number;
  likesCount: number;
  totalStarsEarned: number;
  startedAt: string;
}

export interface MobileLiveMessage {
  id: string;
  streamId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string | null;
  messageType: 'chat' | 'gift' | 'join';
  body: string;
  giftId?: string;
  giftName?: string;
  giftStars: number;
  comboCount: number;
  createdAt: string;
}

function mapStream(r: Record<string, unknown>): MobileLiveStream {
  return {
    id: String(r.id || ''),
    hostId: String(r.host_id || ''),
    hostName: String(r.host_name || 'مبدع إيجي غرام'),
    hostHandle: String(r.host_handle || 'egygram'),
    hostAvatar: typeof r.host_avatar === 'string' ? r.host_avatar : null,
    hostVerified: Boolean(r.host_verified),
    title: String(r.title || 'بث مباشر'),
    category: String(r.category || 'عام'),
    status: r.status === 'ended' ? 'ended' : 'live',
    viewerCount: Number(r.viewer_count || 1),
    likesCount: Number(r.likes_count || 0),
    totalStarsEarned: Number(r.total_stars_earned || 0),
    startedAt: String(r.started_at || new Date().toISOString()),
  };
}

function mapMsg(r: Record<string, unknown>): MobileLiveMessage {
  const mt = r.message_type === 'gift' || r.message_type === 'join' ? r.message_type : 'chat';
  return {
    id: String(r.id || ''),
    streamId: String(r.stream_id || ''),
    senderId: String(r.sender_id || ''),
    senderName: String(r.sender_name || 'عضو'),
    senderAvatar: typeof r.sender_avatar === 'string' ? r.sender_avatar : null,
    messageType: mt,
    body: String(r.body || ''),
    giftId: typeof r.gift_id === 'string' ? r.gift_id : undefined,
    giftName: typeof r.gift_name === 'string' ? r.gift_name : undefined,
    giftStars: Number(r.gift_stars || 0),
    comboCount: Number(r.combo_count || 1),
    createdAt: String(r.created_at || new Date().toISOString()),
  };
}

export async function fetchActiveLiveStreamsNative(): Promise<MobileLiveStream[]> {
  const { data } = await supabase
    .from('live_streams')
    .select('*')
    .eq('status', 'live')
    .order('started_at', { ascending: false })
    .limit(24);
  return ((data || []) as Record<string, unknown>[]).map(mapStream);
}

export async function startLiveStreamNative(payload: {
  hostId: string;
  hostName: string;
  hostHandle: string;
  hostAvatar?: string | null;
  hostVerified?: boolean;
  title: string;
  category: string;
}): Promise<{ stream?: MobileLiveStream; error?: string }> {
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
  if (error || !data) return { error: error?.message || 'تعذر تشغيل البث المباشر' };
  return { stream: mapStream(data as Record<string, unknown>) };
}

export async function endLiveStreamNative(streamId: string): Promise<void> {
  await supabase
    .from('live_streams')
    .update({ status: 'ended', ended_at: new Date().toISOString() })
    .eq('id', streamId);
}

export async function fetchLiveMessagesNative(streamId: string): Promise<MobileLiveMessage[]> {
  const { data } = await supabase
    .from('live_messages')
    .select('*')
    .eq('stream_id', streamId)
    .order('created_at', { ascending: false })
    .limit(45);
  return ((data || []) as Record<string, unknown>[]).reverse().map(mapMsg);
}

export async function sendLiveChatNative(payload: {
  streamId: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string | null;
  body: string;
}): Promise<{ message?: MobileLiveMessage; error?: string }> {
  const clean = payload.body.trim().slice(0, 350);
  if (!clean) return { error: 'اكتب تعليقاً أولاً' };
  const { data, error } = await supabase
    .from('live_messages')
    .insert({
      stream_id: payload.streamId,
      sender_id: payload.senderId,
      sender_name: payload.senderName,
      sender_avatar: payload.senderAvatar || null,
      message_type: 'chat',
      body: clean,
    })
    .select('*')
    .single();
  if (error || !data) return { error: error?.message || 'تعذر إرسال الرسالة' };
  return { message: mapMsg(data as Record<string, unknown>) };
}

export async function sendLiveGiftNative(payload: {
  streamId: string;
  giftId: string;
  comboCount?: number;
}): Promise<{ ok: boolean; totalStarsEarned?: number; editionLabel?: string; error?: string }> {
  const { data, error } = await supabase.rpc('send_live_gift', {
    p_stream_id: payload.streamId,
    p_gift_id: payload.giftId,
    p_combo_count: payload.comboCount ?? 1,
  });
  if (error) return { ok: false, error: error.message };
  const res = (data || {}) as { ok?: boolean; error?: string; total_stars_earned?: number; edition_label?: string };
  if (!res.ok) return { ok: false, error: res.error || 'تعذر إرسال الهدية' };
  return { ok: true, totalStarsEarned: res.total_stars_earned, editionLabel: res.edition_label };
}

export async function likeLiveStreamNative(streamId: string, delta = 1): Promise<void> {
  await supabase.rpc('like_live_stream', { p_stream_id: streamId, p_delta: delta });
}

export function subscribeLiveRoomNative(
  streamId: string,
  callbacks: {
    onMessage: (msg: MobileLiveMessage) => void;
    onStreamUpdate: (stream: MobileLiveStream) => void;
  }
): () => void {
  const ch = supabase
    .channel(`mobile-live-${streamId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'live_messages', filter: `stream_id=eq.${streamId}` },
      (payload) => {
        if (payload.new) callbacks.onMessage(mapMsg(payload.new as Record<string, unknown>));
      }
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'live_streams', filter: `id=eq.${streamId}` },
      (payload) => {
        if (payload.new) callbacks.onStreamUpdate(mapStream(payload.new as Record<string, unknown>));
      }
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(ch);
  };
}
