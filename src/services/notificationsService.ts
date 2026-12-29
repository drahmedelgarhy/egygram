import { MEDIA } from '../data/media';
import { supabase } from '../lib/supabase';
import type { AppTab, NotificationCategory, NotificationItem } from '../types/social';

interface RawNotificationRow {
  id: string;
  recipient_id: string;
  actor_id: string | null;
  kind: string;
  entity_type: string;
  entity_id: string | null;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

interface ActorProfileSnippet {
  id: string;
  full_name: string;
  handle: string;
  avatar_url: string | null;
}

function formatTimeAgo(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const diffMin = Math.max(0, Math.floor(diffMs / 60_000));
  if (diffMin < 1) return 'الآن';
  if (diffMin < 60) return `منذ ${diffMin} د`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `منذ ${diffHours} س`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `منذ ${diffDays} ي`;
  return `منذ ${Math.floor(diffDays / 7)} أسبوع`;
}

function mapKindToCategory(kind: string): NotificationCategory {
  if (kind === 'gift') return 'earnings';
  if (kind === 'system') return 'pages';
  return 'social';
}

function mapEntityToTab(entityType: string, kind: string): AppTab {
  if (kind === 'gift') return 'wallet';
  if (entityType === 'reel') return 'reels';
  if (entityType === 'profile') return 'explore';
  return 'feed';
}

export async function fetchCloudNotifications(userId: string): Promise<NotificationItem[]> {
  if (!supabase || !userId) return [];

  const { data: rows, error } = await supabase
    .from('notifications')
    .select('id, recipient_id, actor_id, kind, entity_type, entity_id, title, body, is_read, created_at')
    .eq('recipient_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error || !rows || rows.length === 0) return [];

  const typedRows = rows as RawNotificationRow[];
  const actorIds = Array.from(
    new Set(typedRows.map((r) => r.actor_id).filter((id): id is string => Boolean(id)))
  );

  const actorMap = new Map<string, ActorProfileSnippet>();
  if (actorIds.length > 0) {
    const { data: actors } = await supabase
      .from('profiles')
      .select('id, full_name, handle, avatar_url')
      .in('id', actorIds);

    for (const a of (actors || []) as ActorProfileSnippet[]) {
      actorMap.set(a.id, a);
    }
  }

  return typedRows.map((row) => {
    const actor = row.actor_id ? actorMap.get(row.actor_id) : undefined;
    return {
      id: row.id,
      category: mapKindToCategory(row.kind),
      title: row.title,
      detail: row.body,
      avatar: actor?.avatar_url || MEDIA.avatarAhmed,
      timeAgo: formatTimeAgo(row.created_at),
      read: row.is_read,
      targetTab: mapEntityToTab(row.entity_type, row.kind),
      actorHandle: actor?.handle,
      amountBadge: row.kind === 'gift' ? 'هدية 3D' : undefined,
    };
  });
}

export async function markAllCloudNotificationsRead(userId: string): Promise<void> {
  if (!supabase || !userId) return;
  await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('recipient_id', userId)
    .eq('is_read', false);
}

export async function markCloudNotificationRead(notificationId: string): Promise<void> {
  if (!supabase || !notificationId) return;
  await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId);
}
