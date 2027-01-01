import { MEDIA } from '../data/media';
import { supabase } from '../lib/supabase';
import type { Identity, LedgerEntry, PageMember, PageRole, SocialLinks, UserSettings } from '../types/social';

export interface CloudWorkspaceData {
  identities: Identity[];
  pageMembers: PageMember[];
  userSettings: UserSettings;
  viewerUsd: number;
  creatorUsd: number;
  starsBalance: number;
  ledger: LedgerEntry[];
}

function formatTimeAgo(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const diffMin = Math.max(0, Math.floor(diffMs / 60_000));
  if (diffMin < 1) return 'الآن';
  if (diffMin < 60) return `منذ ${diffMin} دقيقة`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `منذ ${diffHours} ساعة`;
  const diffDays = Math.floor(diffHours / 24);
  return `منذ ${diffDays} يوم`;
}

function formatLedgerAmount(bucket: string, delta: number): string {
  const sign = delta >= 0 ? '+' : '-';
  const abs = Math.abs(delta);
  if (bucket === 'stars') {
    return `${sign}${abs} ★`;
  }
  return `${sign}$${(abs / 100).toFixed(2)}`;
}

function asSocialLinks(raw: unknown): SocialLinks | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  return raw as SocialLinks;
}

async function fetchProfileWithRetry(userId: string) {
  if (!supabase) return null;
  const first = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (first.data) return first.data;

  await new Promise((resolve) => window.setTimeout(resolve, 450));
  const second = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  return second.data;
}

export async function fetchCloudWorkspace(userId: string): Promise<CloudWorkspaceData | null> {
  if (!supabase) return null;

  const profile = await fetchProfileWithRetry(userId);
  if (!profile || profile.is_deleted) return null;

  const profileExtra = profile as typeof profile & { category?: string | null };
  const personalIdentity: Identity = {
    id: profile.id,
    kind: 'personal',
    name: profile.full_name,
    handle: profile.handle,
    avatar: profile.avatar_url || MEDIA.avatarAhmed,
    coverUrl: profile.cover_url || undefined,
    verified: profile.verified,
    category: profileExtra.category || undefined,
    headline: profile.headline || profileExtra.category || undefined,
    location: profile.location || undefined,
    bio: profile.bio || 'عضو على منصة Egygram',
    socialLinks: asSocialLinks(profile.social_links),
    pinnedGiftId: profile.pinned_gift_id || undefined,
    streakDays: profile.streak_days ?? 1,
    badges: profile.badges ?? ['رائد مؤسس'],
    followersCount: profile.followers_count,
    followingCount: profile.following_count,
    postsCount: profile.posts_count,
    platformRole: (profile.platform_role as Identity['platformRole']) || 'user',
  };

  const userSettings: UserSettings = {
    privateAccount: profile.private_account,
    twoFactorAuth: profile.two_factor_enabled,
    adRewardsEnabled: profile.ad_rewards_enabled,
    onlineStatusVisible: profile.online_status_visible,
    autoSubtitles: profile.auto_subtitles,
    personalizedAdsConsent: Boolean(profile.personalized_ads_consent),
    adCountryCode: profile.country_code || 'EG',
    adCity: profile.city || '',
  };

  const { data: myMemberships } = await supabase
    .from('page_members')
    .select('page_id')
    .eq('user_id', userId);

  const memberPageIds = (myMemberships || []).map((m) => m.page_id);

  const { data: ownedPages } = await supabase
    .from('pages')
    .select('*')
    .eq('owner_id', userId)
    .order('created_at', { ascending: true });

  const extraIds = memberPageIds.filter(
    (pid) => !(ownedPages || []).some((op) => op.id === pid)
  );

  let managedPages = ownedPages || [];
  if (extraIds.length > 0) {
    const { data: extraPages } = await supabase
      .from('pages')
      .select('*')
      .in('id', extraIds);
    if (extraPages) {
      managedPages = [...managedPages, ...extraPages];
    }
  }

  const pageIdentities: Identity[] = managedPages.map((p) => ({
    id: p.id,
    kind: 'page',
    name: p.name,
    handle: p.handle,
    avatar: p.avatar_url || MEDIA.postDesk,
    coverUrl: p.cover_url || undefined,
    verified: p.verified,
    category: p.category,
    headline: p.headline || undefined,
    location: p.location || undefined,
    bio: p.bio,
    socialLinks: asSocialLinks(p.social_links),
    pinnedGiftId: p.pinned_gift_id || undefined,
    followersCount: p.followers_count,
    followingCount: 0,
    postsCount: p.posts_count,
    ownerName: p.owner_id === profile.id ? `يديرها: ${profile.full_name}` : 'صفحة مشتركة الإدارة',
  }));

  const allPageIds = managedPages.map((p) => p.id);
  let pageMembers: PageMember[] = [];

  if (allPageIds.length > 0) {
    const { data: rawMembers } = await supabase
      .from('page_members')
      .select('*')
      .in('page_id', allPageIds)
      .order('created_at', { ascending: true });

    const memberUserIds = Array.from(new Set((rawMembers || []).map((m) => m.user_id)));
    const profileMap = new Map<string, { full_name: string; handle: string; avatar_url: string | null }>();

    if (memberUserIds.length > 0) {
      const { data: memberProfiles } = await supabase
        .from('profiles')
        .select('id, full_name, handle, avatar_url')
        .in('id', memberUserIds);

      for (const mp of memberProfiles || []) {
        profileMap.set(mp.id, {
          full_name: mp.full_name,
          handle: mp.handle,
          avatar_url: mp.avatar_url,
        });
      }
    }

    pageMembers = (rawMembers || []).map((m) => {
      const mp = profileMap.get(m.user_id);
      return {
        id: m.id,
        pageId: m.page_id,
        name: mp?.full_name || 'عضو فريق',
        handle: mp?.handle || 'member',
        avatar: mp?.avatar_url || MEDIA.avatarOmar,
        role: m.role as PageRole,
        addedAgo: formatTimeAgo(m.created_at),
      };
    });
  }

  const { data: wallet } = await supabase
    .from('wallet_accounts')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  const { data: ledgerRows } = await supabase
    .from('ledger_entries')
    .select('*')
    .eq('account_user_id', userId)
    .order('created_at', { ascending: false })
    .limit(30);

  const ledger: LedgerEntry[] = (ledgerRows || []).map((entry) => ({
    id: entry.id,
    title: entry.description,
    source: entry.reference_type === 'welcome_bonus' ? 'بوابة الحسابات — Egygram' : 'الدفتر المالي السحابي',
    amountLabel: formatLedgerAmount(entry.bucket, entry.delta_amount),
    isPositive: entry.delta_amount >= 0,
    timeAgo: formatTimeAgo(entry.created_at),
  }));

  const viewerMicroUsd = wallet?.viewer_micro_usd ?? 0;
  const creatorMicroUsd = wallet?.creator_micro_usd ?? 0;
  const viewerCentsUsd = (wallet?.viewer_usd_cents ?? 0) / 100;
  const creatorCentsUsd = (wallet?.creator_usd_cents ?? 0) / 100;

  return {
    identities: [personalIdentity, ...pageIdentities],
    pageMembers,
    userSettings,
    viewerUsd: Math.max(viewerMicroUsd / 1_000_000, viewerCentsUsd),
    creatorUsd: Math.max(creatorMicroUsd / 1_000_000, creatorCentsUsd),
    starsBalance: wallet?.stars_balance ?? 50,
    ledger,
  };
}

export async function createCloudPage(
  ownerId: string,
  ownerName: string,
  ownerHandle: string,
  ownerAvatar: string,
  payload: { name: string; handle: string; category: string; bio: string }
): Promise<{ identity?: Identity; ownerMember?: PageMember; error?: string }> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };

  const cleanHandle = payload.handle.trim().toLowerCase().replace(/^@/, '');
  if (!/^[a-z0-9._]{3,24}$/.test(cleanHandle)) {
    return { error: 'معرّف الصفحة يجب أن يكون من 3 إلى 24 حرفاً إنجليزياً أو أرقاماً أو (. / _).' };
  }

  const { data, error } = await supabase
    .from('pages')
    .insert({
      owner_id: ownerId,
      name: payload.name.trim(),
      handle: cleanHandle,
      category: payload.category.trim() || 'صفحة عامة',
      bio: payload.bio.trim(),
    })
    .select('*')
    .single();

  if (error || !data) {
    if (error?.message.toLowerCase().includes('duplicate') || error?.message.toLowerCase().includes('already taken')) {
      return { error: `المعرّف @${cleanHandle} محجوز بالفعل.` };
    }
    return { error: error?.message || 'تعذر إنشاء الصفحة على السيرفر.' };
  }

  const identity: Identity = {
    id: data.id,
    kind: 'page',
    name: data.name,
    handle: data.handle,
    avatar: data.avatar_url || MEDIA.postDesk,
    verified: data.verified,
    category: data.category,
    ownerName: `يديرها: ${ownerName}`,
    bio: data.bio,
    followersCount: data.followers_count,
    followingCount: 0,
    postsCount: data.posts_count,
  };

  const ownerMember: PageMember = {
    id: `pm-owner-${data.id}`,
    pageId: data.id,
    name: ownerName,
    handle: ownerHandle,
    avatar: ownerAvatar,
    role: 'owner',
    addedAgo: 'الآن',
  };

  return { identity, ownerMember };
}

export async function updateCloudIdentity(
  identity: Identity,
  patch: Partial<Identity>
): Promise<{ error?: string }> {
  if (!supabase) return {};

  if (identity.kind === 'personal') {
    const updateData: {
      full_name?: string;
      handle?: string;
      bio?: string;
      avatar_url?: string | null;
      cover_url?: string;
      headline?: string;
      location?: string;
      social_links?: Record<string, string>;
      pinned_gift_id?: string;
    } = {};

    if (patch.name !== undefined) updateData.full_name = patch.name;
    if (patch.handle !== undefined) updateData.handle = patch.handle.toLowerCase().replace(/^@/, '');
    if (patch.bio !== undefined) updateData.bio = patch.bio;
    if (patch.avatar !== undefined) updateData.avatar_url = patch.avatar;
    if (patch.coverUrl !== undefined) updateData.cover_url = patch.coverUrl || '';
    if (patch.headline !== undefined) updateData.headline = patch.headline;
    if (patch.location !== undefined) updateData.location = patch.location;
    if (patch.socialLinks !== undefined) {
      updateData.social_links = patch.socialLinks as Record<string, string>;
    }
    if (patch.pinnedGiftId !== undefined) updateData.pinned_gift_id = patch.pinnedGiftId || '';

    const { error } = await supabase
      .from('profiles')
      .update(updateData)
      .eq('id', identity.id);

    if (error) {
      return { error: error.message.includes('duplicate') || error.message.includes('already taken') ? 'هذا المعرّف محجوز بالفعل.' : error.message };
    }
    return {};
  }

  const updateData: {
    name?: string;
    handle?: string;
    category?: string;
    bio?: string;
    avatar_url?: string | null;
    cover_url?: string;
    headline?: string;
    location?: string;
    social_links?: Record<string, string>;
    pinned_gift_id?: string;
  } = {};

  if (patch.name !== undefined) updateData.name = patch.name;
  if (patch.handle !== undefined) updateData.handle = patch.handle.toLowerCase().replace(/^@/, '');
  if (patch.category !== undefined) updateData.category = patch.category;
  if (patch.bio !== undefined) updateData.bio = patch.bio;
  if (patch.avatar !== undefined) updateData.avatar_url = patch.avatar;
  if (patch.coverUrl !== undefined) updateData.cover_url = patch.coverUrl || '';
  if (patch.headline !== undefined) updateData.headline = patch.headline;
  if (patch.location !== undefined) updateData.location = patch.location;
  if (patch.socialLinks !== undefined) {
    updateData.social_links = patch.socialLinks as Record<string, string>;
  }
  if (patch.pinnedGiftId !== undefined) updateData.pinned_gift_id = patch.pinnedGiftId || '';

  const { error } = await supabase
    .from('pages')
    .update(updateData)
    .eq('id', identity.id);

  if (error) {
    return { error: error.message.includes('duplicate') || error.message.includes('already taken') ? 'هذا المعرّف محجوز بالفعل.' : error.message };
  }
  return {};
}

export async function updateCloudSettings(
  userId: string,
  patch: Partial<UserSettings>
): Promise<{ error?: string }> {
  if (!supabase) return {};

  const updateData: {
    private_account?: boolean;
    two_factor_enabled?: boolean;
    ad_rewards_enabled?: boolean;
    online_status_visible?: boolean;
    auto_subtitles?: boolean;
    personalized_ads_consent?: boolean;
    personalized_ads_consented_at?: string | null;
    country_code?: string;
    city?: string;
  } = {};

  if (patch.privateAccount !== undefined) updateData.private_account = patch.privateAccount;
  if (patch.twoFactorAuth !== undefined) updateData.two_factor_enabled = patch.twoFactorAuth;
  if (patch.adRewardsEnabled !== undefined) {
    updateData.ad_rewards_enabled = patch.adRewardsEnabled;
    if (patch.personalizedAdsConsent === undefined) {
      updateData.personalized_ads_consent = patch.adRewardsEnabled;
      updateData.personalized_ads_consented_at = patch.adRewardsEnabled
        ? new Date().toISOString()
        : null;
    }
  }
  if (patch.personalizedAdsConsent !== undefined) {
    updateData.personalized_ads_consent = patch.personalizedAdsConsent;
    updateData.personalized_ads_consented_at = patch.personalizedAdsConsent
      ? new Date().toISOString()
      : null;
  }
  if (patch.adCountryCode !== undefined) updateData.country_code = patch.adCountryCode;
  if (patch.adCity !== undefined) updateData.city = patch.adCity;
  if (patch.onlineStatusVisible !== undefined) updateData.online_status_visible = patch.onlineStatusVisible;
  if (patch.autoSubtitles !== undefined) updateData.auto_subtitles = patch.autoSubtitles;

  const { error } = await supabase.from('profiles').update(updateData).eq('id', userId);
  if (error) return { error: error.message };
  return {};
}

export async function addCloudPageMember(
  pageId: string,
  handle: string,
  role: PageRole
): Promise<{ member?: PageMember; error?: string }> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };
  if (role === 'owner') {
    return { error: 'لا يمكن تعيين مالك إضافي عبر هذه النافذة.' };
  }

  const cleanHandle = handle.trim().toLowerCase().replace(/^@/, '');
  const { data: found, error: findErr } = await supabase.rpc('find_profile_by_handle', {
    p_handle: cleanHandle,
  });

  if (findErr) return { error: findErr.message };
  const targetProfile = found?.[0];
  if (!targetProfile) {
    return { error: `لم يتم العثور على مستخدم مسجّل بالمعرّف @${cleanHandle}.` };
  }

  const { data: inserted, error: insertErr } = await supabase
    .from('page_members')
    .insert({
      page_id: pageId,
      user_id: targetProfile.id,
      role,
    })
    .select('*')
    .single();

  if (insertErr || !inserted) {
    if (insertErr?.message.toLowerCase().includes('duplicate')) {
      return { error: `المستخدم @${cleanHandle} مضاف بالفعل لفريق هذه الصفحة.` };
    }
    return { error: insertErr?.message || 'تعذر إضافة المشرف.' };
  }

  return {
    member: {
      id: inserted.id,
      pageId: inserted.page_id,
      name: targetProfile.full_name,
      handle: targetProfile.handle,
      avatar: targetProfile.avatar_url || MEDIA.avatarOmar,
      role: inserted.role as PageRole,
      addedAgo: 'الآن',
    },
  };
}

export async function updateCloudPageMemberRole(
  memberId: string,
  role: PageRole
): Promise<{ error?: string }> {
  if (!supabase) return {};
  const { error } = await supabase
    .from('page_members')
    .update({ role })
    .eq('id', memberId);
  if (error) return { error: error.message };
  return {};
}

export async function removeCloudPageMember(memberId: string): Promise<{ error?: string }> {
  if (!supabase) return {};
  const { error } = await supabase.from('page_members').delete().eq('id', memberId);
  if (error) return { error: error.message };
  return {};
}
