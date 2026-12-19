import { MEDIA } from '../data/media';
import { supabase } from '../lib/supabase';
import type { NearbyPersonItem, NearbyRadiusMeters } from '../types/social';

export function formatDistanceBucket(bucketM: number): string {
  if (bucketM <= 100) return 'أقل من 100 م';
  if (bucketM <= 250) return '~250 م';
  if (bucketM <= 500) return '~500 م';
  return '~1 كم';
}

export async function updateMyCloudNearbyPresence(payload: {
  discoverable: boolean;
  radiusM: NearbyRadiusMeters;
  visibility: 'everyone' | 'followers_only';
  lat: number | null;
  lng: number | null;
  areaLabel: string;
  durationHours: 1 | 3 | 0;
}): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'الربط السحابي غير مفعّل' };

  const { data, error } = await supabase.rpc('update_my_nearby_presence' as never, {
    p_discoverable: payload.discoverable,
    p_radius_m: payload.radiusM,
    p_visibility: payload.visibility,
    p_lat: payload.lat,
    p_lng: payload.lng,
    p_area_label: payload.areaLabel,
    p_duration_hours: payload.durationHours,
  } as never);

  if (error) return { ok: false, error: error.message };
  const parsed = data as { ok?: boolean; error?: string } | null;
  if (parsed && parsed.ok === false) {
    return { ok: false, error: parsed.error || 'تعذر تحديث إعدادات القرب' };
  }
  return { ok: true };
}

export async function fetchCloudNearbyPeople(payload: {
  radiusM: NearbyRadiusMeters;
  lat?: number | null;
  lng?: number | null;
}): Promise<NearbyPersonItem[]> {
  if (!supabase) return [];

  const { data, error } = await supabase.rpc('find_nearby_people' as never, {
    p_radius_m: payload.radiusM,
    p_viewer_lat: payload.lat ?? null,
    p_viewer_lng: payload.lng ?? null,
  } as never);

  if (error || !Array.isArray(data)) return [];

  return (
    data as {
      user_id: string;
      full_name: string;
      handle: string;
      avatar_url: string | null;
      verified: boolean;
      bio: string;
      area_label: string;
      distance_bucket_m: number;
      last_active_label: string;
    }[]
  ).map((row, idx) => {
    const bucket = (
      row.distance_bucket_m <= 100
        ? 100
        : row.distance_bucket_m <= 250
          ? 250
          : row.distance_bucket_m <= 500
            ? 500
            : 1000
    ) as 100 | 250 | 500 | 1000;
    return {
      id: row.user_id,
      name: row.full_name,
      handle: row.handle,
      avatar: row.avatar_url || MEDIA.avatarAhmed,
      verified: row.verified,
      bio: row.bio || 'عضو قريب على منصة Egygram',
      areaLabel: row.area_label || 'بالقرب منك',
      distanceMeters: bucket,
      distanceBucketM: bucket,
      lastActiveLabel: row.last_active_label || 'نشط الآن',
      angleDeg: (idx * 67 + 25) % 360,
      following: false,
      isCloud: true,
    };
  });
}
