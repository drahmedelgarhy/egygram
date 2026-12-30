import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from '../lib/supabase';

WebBrowser.maybeCompleteAuthSession();

export interface ProfileLinkItem {
  title: string;
  url: string;
}

export interface MobileIdentity {
  id: string;
  kind: 'personal' | 'page';
  name: string;
  handle: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  verified: boolean;
  bio: string;
  headline?: string;
  location?: string;
  category?: string;
  externalLinks: ProfileLinkItem[];
  pinnedPostIds: string[];
  sleepModeEnabled?: boolean;
  hideLikeCounts?: boolean;
  commentsControl?: 'everyone' | 'followers' | 'off';
  mentionsControl?: 'everyone' | 'followers' | 'off';
  hiddenWords: string[];
  activeNoteText?: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  streakDays: number;
  badges: string[];
  pinnedGiftId?: string;
  platformRole: 'user' | 'moderator' | 'super_admin';
}

export interface MobileHighlightItem {
  id: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  caption: string;
}

export interface MobileHighlight {
  id: string;
  userId: string;
  title: string;
  coverUrl: string;
  items: MobileHighlightItem[];
}

export interface MobileStoryViewer {
  userId: string;
  fullName: string;
  handle: string;
  liked: boolean;
}

export interface MobileVaultMemory {
  id: string;
  storagePath: string;
  signedUrl: string;
  mediaType: 'photo' | 'video';
  caption: string;
  filterId: string;
  albumName: string;
  isSecret: boolean;
  isFavorite: boolean;
  durationSec: number;
  createdAt: string;
}

export interface MobilePoll {
  id: string;
  question: string;
  options: { label: string; votes: number }[];
  votedIndex?: number;
}

export interface MobileComment {
  id: string;
  authorName: string;
  body: string;
  timeAgo: string;
}

export interface MobilePost {
  id: string;
  authorId: string;
  authorUserId: string;
  authorName: string;
  authorHandle: string;
  authorAvatar: string | null;
  authorVerified: boolean;
  isPage: boolean;
  kind: 'photo' | 'text' | 'ad';
  body: string;
  mediaUrls: string[];
  location?: string;
  timeAgo: string;
  likesCount: number;
  likedByMe: boolean;
  savedByMe: boolean;
  repostsCount: number;
  repostedByMe: boolean;
  giftsReceivedStars: number;
  commentsCount: number;
  comments: MobileComment[];
  poll?: MobilePoll;
}

export interface MobileStory {
  id: string;
  authorUserId: string;
  authorName: string;
  authorHandle: string;
  authorAvatar: string | null;
  mediaUrl: string;
  caption: string;
  timeAgo: string;
  seen: boolean;
  likesCount: number;
  likedByMe: boolean;
  viewsCount: number;
  audience: 'everyone' | 'close_friends';
  filterId: string;
  mediaType: 'image' | 'video';
}

export interface MobileReel {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorAvatar: string | null;
  verified: boolean;
  title: string;
  caption: string;
  posterUrl: string;
  videoUrl: string | null;
  likesCount: number;
  likedByMe: boolean;
  commentsCount: number;
  sharesCount: number;
  viewsCount: number;
  starsEarned: number;
}

export interface MobileMessage {
  id: string;
  senderId: string;
  senderName: string;
  isMe: boolean;
  body: string;
  topicSlug?: string;
  timeAgo: string;
  viewsCount: number;
  lockedStarsCost?: number;
  lockedPreviewText?: string;
  unlocked?: boolean;
  unlockedBody?: string;
}

export interface MobileThread {
  id: string;
  kind: 'direct' | 'group' | 'channel';
  title: string;
  subtitle: string;
  avatarUrl: string | null;
  verified: boolean;
  handle?: string;
  isPublic: boolean;
  topics: string[];
  messages: MobileMessage[];
  canPost: boolean;
  isMember: boolean;
}

export interface MobileStatusNote {
  id: string;
  userId: string;
  authorName: string;
  authorHandle: string;
  authorAvatar: string | null;
  noteText: string;
  isMe: boolean;
}

export interface MobileDiscoverPerson {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string | null;
  verified: boolean;
  bio: string;
  followersCount: number;
  following: boolean;
}

export interface MobileNearbyPerson {
  id: string;
  name: string;
  handle: string;
  avatarUrl: string | null;
  verified: boolean;
  bio: string;
  areaLabel: string;
  distanceBucketM: number;
  lastActiveLabel: string;
}

export interface MobileLedgerEntry {
  id: string;
  title: string;
  amountLabel: string;
  isPositive: boolean;
  timeAgo: string;
}

export interface MobileOwnedGift {
  id: string;
  giftId: string;
  giftName: string;
  editionLabel: string;
  starsCost: number;
}

export interface MobileWorkspace {
  identities: MobileIdentity[];
  starsBalance: number;
  viewerUsd: number;
  creatorUsd: number;
  ledger: MobileLedgerEntry[];
  ownedGifts: MobileOwnedGift[];
  privateAccount: boolean;
  onlineStatusVisible: boolean;
  autoSubtitles: boolean;
}

export function formatTimeAgo(iso?: string | null): string {
  if (!iso) return 'الآن';
  const diffMs = Date.now() - new Date(iso).getTime();
  const min = Math.max(0, Math.floor(diffMs / 60_000));
  if (min < 1) return 'الآن';
  if (min < 60) return `منذ ${min} د`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `منذ ${hrs} س`;
  return `منذ ${Math.floor(hrs / 24)} ي`;
}

export function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'البريد الإلكتروني أو كلمة المرور غير صحيحة. إذا أنشأت حسابك عبر Google استخدم زر "المتابعة باستخدام Google" أو الدخول برمز البريد (OTP).';
  }
  if (lower.includes('email not confirmed')) return 'يرجى تأكيد بريدك الإلكتروني أولاً.';
  if (lower.includes('already registered')) return 'هذا البريد مسجّل بالفعل — سجّل الدخول أو استخدم الدخول برمز البريد.';
  if (lower.includes('password should be at least')) return 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.';
  if (lower.includes('phone provider') || lower.includes('sms') && lower.includes('not')) {
    return 'تسجيل الدخول عبر رسائل SMS غير مفعّل بعد على السيرفر — يمكنك الدخول فوراً عبر Google أو Apple أو البريد الإلكتروني.';
  }
  if (lower.includes('otp') && (lower.includes('expired') || lower.includes('invalid'))) {
    return 'رمز التحقق غير صحيح أو انتهت صلاحيته. اطلب رمزاً جديداً.';
  }
  if (lower.includes('rate limit') || lower.includes('security purposes')) {
    return 'يرجى الانتظار دقيقة قبل إعادة المحاولة لحماية حسابك.';
  }
  if (lower.includes('cannot_delete_sole_super_admin')) {
    return 'لا يمكن حذف حساب المدير العام الوحيد قبل تعيين مدير عام آخر.';
  }
  return message;
}

export async function checkHandleAvailable(handle: string): Promise<boolean> {
  const clean = handle.trim().toLowerCase().replace(/^@/, '');
  if (!/^[a-z0-9._]{3,24}$/.test(clean)) return false;
  const { data, error } = await supabase.rpc('check_handle_available', { p_handle: clean });
  if (error) return false;
  return Boolean(data);
}

export async function signInWithEmail(email: string, password: string): Promise<{ error?: string }> {
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  return error ? { error: translateAuthError(error.message) } : {};
}

export async function signUpWithEmail(payload: {
  email: string;
  password: string;
  fullName: string;
  handle: string;
}): Promise<{ needsConfirmation?: boolean; error?: string }> {
  const cleanHandle = payload.handle.trim().toLowerCase().replace(/^@/, '');
  const avail = await checkHandleAvailable(cleanHandle);
  if (!avail) return { error: `المعرّف @${cleanHandle} محجوز بالفعل.` };

  const { data, error } = await supabase.auth.signUp({
    email: payload.email.trim(),
    password: payload.password,
    options: {
      data: {
        full_name: payload.fullName.trim(),
        handle: cleanHandle,
        bio: 'عضو على تطبيق إيجي غرام',
      },
      emailRedirectTo: 'https://egygram.com/',
    },
  });
  if (error) return { error: translateAuthError(error.message) };
  return { needsConfirmation: !data.session };
}

export async function signInWithAppleNative(): Promise<{ error?: string }> {
  try {
    const rawNonce = Crypto.randomUUID();
    const hashedNonce = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      rawNonce
    );

    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
    if (!credential.identityToken) {
      return { error: 'تعذر الحصول على رمز التحقق من Apple.' };
    }
    const { error } = await supabase.auth.signInWithIdToken({
      provider: 'apple',
      token: credential.identityToken,
      nonce: rawNonce,
    });
    if (error) return { error: translateAuthError(error.message) };

    const fullName = [credential.fullName?.givenName, credential.fullName?.familyName]
      .filter(Boolean)
      .join(' ')
      .trim();
    if (fullName) {
      const { data: userRes } = await supabase.auth.getUser();
      if (userRes.user?.id) {
        await supabase.from('profiles').update({ full_name: fullName }).eq('id', userRes.user.id);
      }
    }
    return {};
  } catch (err: unknown) {
    const e = err as { code?: string; message?: string };
    if (e?.code === 'ERR_REQUEST_CANCELED') {
      return { error: 'تم إلغاء تسجيل الدخول عبر Apple.' };
    }
    if (e?.code === 'ERR_REQUEST_UNKNOWN' || (e?.message || '').toLowerCase().includes('unknown reason')) {
      return {
        error:
          'تأكد من تسجيل دخولك بحساب iCloud في إعدادات الجهاز وتفعيل المصادقة الثنائية، أو جرّب المتابعة عبر Google.',
      };
    }
    return { error: e?.message || 'تعذر تسجيل الدخول عبر Apple.' };
  }
}

export async function signInWithGoogleNative(): Promise<{ error?: string }> {
  try {
    const redirectTo = 'egygram://auth/callback';
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        skipBrowserRedirect: true,
        queryParams: {
          prompt: 'select_account',
          access_type: 'offline',
        },
      },
    });
    if (error || !data?.url) {
      return { error: translateAuthError(error?.message || 'تعذر بدء تسجيل الدخول عبر Google.') };
    }

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type === 'cancel' || result.type === 'dismiss') {
      return { error: 'تم إلغاء تسجيل الدخول عبر Google.' };
    }
    if (result.type !== 'success' || !result.url) {
      return { error: 'لم تكتمل مصادقة Google. يرجى المحاولة مرة أخرى.' };
    }

    const callbackUrl = result.url;
    const queryIdx = callbackUrl.indexOf('?');
    const hashIdx = callbackUrl.indexOf('#');
    const queryPart =
      queryIdx !== -1
        ? callbackUrl.slice(queryIdx + 1, hashIdx !== -1 && hashIdx > queryIdx ? hashIdx : undefined)
        : '';
    const hashPart = hashIdx !== -1 ? callbackUrl.slice(hashIdx + 1) : '';
    const qParams = new URLSearchParams(queryPart);
    const hParams = new URLSearchParams(hashPart);

    const errDesc = qParams.get('error_description') || hParams.get('error_description');
    if (errDesc) {
      return { error: translateAuthError(decodeURIComponent(errDesc)) };
    }

    const code = qParams.get('code');
    if (code) {
      const { error: exErr } = await supabase.auth.exchangeCodeForSession(code);
      if (exErr) return { error: translateAuthError(exErr.message) };
      return {};
    }

    const accessToken = hParams.get('access_token');
    const refreshToken = hParams.get('refresh_token');
    if (accessToken && refreshToken) {
      const { error: sesErr } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      if (sesErr) return { error: translateAuthError(sesErr.message) };
      return {};
    }

    return { error: 'تعذر إتمام جلسة Google. يرجى المحاولة مجدداً.' };
  } catch (err: unknown) {
    const e = err as { message?: string };
    return { error: e?.message || 'تعذر الاتصال بخدمة Google.' };
  }
}

export async function sendEmailOtpNative(email: string): Promise<{ error?: string }> {
  const clean = email.trim().toLowerCase();
  if (!clean || !clean.includes('@')) {
    return { error: 'يرجى إدخال بريد إلكتروني صحيح.' };
  }
  const { error } = await supabase.auth.signInWithOtp({
    email: clean,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: 'egygram://auth/callback',
    },
  });
  return error ? { error: translateAuthError(error.message) } : {};
}

export async function verifyEmailOtpNative(
  email: string,
  code: string
): Promise<{ error?: string }> {
  const { error } = await supabase.auth.verifyOtp({
    email: email.trim().toLowerCase(),
    token: code.trim(),
    type: 'email',
  });
  return error ? { error: translateAuthError(error.message) } : {};
}

export async function sendPasswordResetNative(email: string): Promise<{ error?: string }> {
  const clean = email.trim().toLowerCase();
  if (!clean || !clean.includes('@')) {
    return { error: 'أدخل بريدك الإلكتروني أولاً لاستعادة كلمة المرور.' };
  }
  const { error } = await supabase.auth.resetPasswordForEmail(clean, {
    redirectTo: 'https://egygram.com/',
  });
  return error ? { error: translateAuthError(error.message) } : {};
}

export async function sendPhoneOtpNative(e164Phone: string): Promise<{ error?: string }> {
  const clean = e164Phone.replace(/[^\d+]/g, '');
  if (!/^\+\d{9,15}$/.test(clean)) {
    return { error: 'يرجى إدخال رقم هاتف صحيح مع رمز الدولة (مثال: +2010xxxxxxxx).' };
  }
  const { error } = await supabase.auth.signInWithOtp({ phone: clean });
  return error ? { error: translateAuthError(error.message) } : {};
}

export async function verifyPhoneOtpNative(
  e164Phone: string,
  code: string
): Promise<{ error?: string }> {
  const clean = e164Phone.replace(/[^\d+]/g, '');
  const { error } = await supabase.auth.verifyOtp({
    phone: clean,
    token: code.trim(),
    type: 'sms',
  });
  return error ? { error: translateAuthError(error.message) } : {};
}

export async function deleteMyAccountNative(): Promise<{ error?: string }> {
  const { error } = await supabase.rpc('delete_my_account');
  if (error) return { error: translateAuthError(error.message) };
  await supabase.auth.signOut();
  return {};
}

export async function fetchWorkspace(userId: string): Promise<MobileWorkspace | null> {
  const { data: prof } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (!prof || prof.is_deleted) return null;

  const rawLinks = Array.isArray(prof.external_links)
    ? (prof.external_links as { title?: string; url?: string }[])
        .filter((l) => Boolean(l?.url))
        .map((l) => ({ title: String(l.title || l.url || ''), url: String(l.url || '') }))
    : [];

  const { data: myNoteRow } = await supabase
    .from('status_notes')
    .select('note_text')
    .eq('user_id', userId)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  const personal: MobileIdentity = {
    id: prof.id,
    kind: 'personal',
    name: prof.full_name,
    handle: prof.handle,
    avatarUrl: prof.avatar_url || null,
    coverUrl: prof.cover_url || null,
    verified: Boolean(prof.verified),
    bio: prof.bio || '',
    headline: prof.headline || undefined,
    location: prof.location || undefined,
    category: prof.category || '',
    externalLinks: rawLinks,
    pinnedPostIds: Array.isArray(prof.pinned_post_ids) ? (prof.pinned_post_ids as string[]) : [],
    sleepModeEnabled: Boolean(prof.sleep_mode_enabled),
    hideLikeCounts: Boolean(prof.hide_like_counts),
    commentsControl: (prof.comments_control as MobileIdentity['commentsControl']) || 'everyone',
    mentionsControl: (prof.mentions_control as MobileIdentity['mentionsControl']) || 'everyone',
    hiddenWords: Array.isArray(prof.hidden_words) ? (prof.hidden_words as string[]) : [],
    activeNoteText: myNoteRow?.note_text || undefined,
    followersCount: prof.followers_count || 0,
    followingCount: prof.following_count || 0,
    postsCount: prof.posts_count || 0,
    streakDays: prof.streak_days || 1,
    badges: Array.isArray(prof.badges) ? prof.badges : ['رائد مؤسس'],
    pinnedGiftId: prof.pinned_gift_id || undefined,
    platformRole: (prof.platform_role as MobileIdentity['platformRole']) || 'user',
  };

  const [{ data: pages }, { data: wallet }, { data: ledgerRows }, { data: ownedRows }] =
    await Promise.all([
      supabase.from('pages').select('*').eq('owner_id', userId).order('created_at', { ascending: true }),
      supabase.from('wallet_accounts').select('*').eq('user_id', userId).maybeSingle(),
      supabase
        .from('ledger_entries')
        .select('*')
        .eq('account_user_id', userId)
        .order('created_at', { ascending: false })
        .limit(25),
      supabase
        .from('owned_gifts')
        .select('*')
        .eq('owner_user_id', userId)
        .order('created_at', { ascending: false })
        .limit(30),
    ]);

  const pageIdentities: MobileIdentity[] = (pages || []).map((p) => ({
    id: p.id,
    kind: 'page',
    name: p.name,
    handle: p.handle,
    avatarUrl: p.avatar_url || null,
    coverUrl: p.cover_url || null,
    verified: Boolean(p.verified),
    bio: p.bio || '',
    category: p.category || 'صفحة رسمية',
    externalLinks: [],
    pinnedPostIds: [],
    hiddenWords: [],
    followersCount: p.followers_count || 0,
    followingCount: 0,
    postsCount: p.posts_count || 0,
    streakDays: 0,
    badges: [],
    platformRole: 'user',
  }));

  const viewerUsd = Math.max((wallet?.viewer_micro_usd ?? 0) / 1_000_000, (wallet?.viewer_usd_cents ?? 0) / 100);
  const creatorUsd = Math.max((wallet?.creator_micro_usd ?? 0) / 1_000_000, (wallet?.creator_usd_cents ?? 0) / 100);

  return {
    identities: [personal, ...pageIdentities],
    starsBalance: wallet?.stars_balance ?? 50,
    viewerUsd,
    creatorUsd,
    ledger: (ledgerRows || []).map((row) => ({
      id: row.id,
      title: row.description,
      amountLabel:
        row.bucket === 'stars'
          ? `${row.delta_amount >= 0 ? '+' : '-'}${Math.abs(row.delta_amount)} ★`
          : `${row.delta_amount >= 0 ? '+' : '-'}$${(Math.abs(row.delta_amount) / 100).toFixed(2)}`,
      isPositive: row.delta_amount >= 0,
      timeAgo: formatTimeAgo(row.created_at),
    })),
    ownedGifts: (ownedRows || []).map((o) => ({
      id: o.id,
      giftId: o.gift_id,
      giftName: o.gift_name,
      editionLabel: o.edition_label,
      starsCost: o.stars_cost,
    })),
    privateAccount: Boolean(prof.private_account),
    onlineStatusVisible: Boolean(prof.online_status_visible),
    autoSubtitles: Boolean(prof.auto_subtitles),
  };
}

export async function fetchRankedPosts(
  userId: string,
  mood: 'all' | 'following' | 'text' | 'pages' = 'all'
): Promise<MobilePost[]> {
  const { data: rows, error } = await supabase.rpc('get_ranked_feed', {
    p_mood: mood,
    p_limit: 20,
  });

  if (error || !Array.isArray(rows) || rows.length === 0) {
    return [];
  }

  const postIds = rows.map((r: { id: string }) => r.id);
  const profileIds = Array.from(
    new Set(
      rows
        .filter((r: { author_type?: string }) => r.author_type !== 'page')
        .map((r: { author_id: string }) => r.author_id)
    )
  );
  const pageIds = Array.from(
    new Set(
      rows
        .filter((r: { author_type?: string }) => r.author_type === 'page')
        .map((r: { author_id: string }) => r.author_id)
    )
  );

  const [profilesRes, pagesRes, likesRes, savesRes, repostsRes, pollsRes, commentsRes] =
    await Promise.all([
      profileIds.length > 0
        ? supabase.from('profiles').select('id, full_name, handle, avatar_url, verified').in('id', profileIds)
        : Promise.resolve({ data: [] }),
      pageIds.length > 0
        ? supabase.from('pages').select('id, name, handle, avatar_url, verified').in('id', pageIds)
        : Promise.resolve({ data: [] }),
      supabase.from('post_likes').select('post_id').eq('user_id', userId).in('post_id', postIds),
      supabase.from('post_saves').select('post_id').eq('user_id', userId).in('post_id', postIds),
      supabase.from('post_reposts').select('post_id').eq('user_id', userId).in('post_id', postIds),
      supabase.from('post_polls').select('*').in('post_id', postIds),
      supabase
        .from('comments')
        .select('id, post_id, author_id, body, created_at')
        .in('post_id', postIds)
        .eq('is_removed', false)
        .order('created_at', { ascending: true })
        .limit(80),
    ]);

  const profMap = new Map<string, { name: string; handle: string; avatar: string | null; verified: boolean }>();
  for (const p of profilesRes.data || []) {
    profMap.set(p.id, { name: p.full_name, handle: p.handle, avatar: p.avatar_url, verified: p.verified });
  }
  const pageMap = new Map<string, { name: string; handle: string; avatar: string | null; verified: boolean }>();
  for (const pg of pagesRes.data || []) {
    pageMap.set(pg.id, { name: pg.name, handle: pg.handle, avatar: pg.avatar_url, verified: pg.verified });
  }

  const likedSet = new Set((likesRes.data || []).map((l) => l.post_id));
  const savedSet = new Set((savesRes.data || []).map((s) => s.post_id));
  const repostedSet = new Set((repostsRes.data || []).map((rp) => rp.post_id));

  const pollMap = new Map<string, MobilePoll>();
  const pollIds = (pollsRes.data || []).map((p) => p.id);
  const myPollVotes = new Map<string, number>();
  if (pollIds.length > 0) {
    const { data: votes } = await supabase
      .from('post_poll_votes')
      .select('poll_id, option_index')
      .eq('user_id', userId)
      .in('poll_id', pollIds);
    for (const v of votes || []) myPollVotes.set(v.poll_id, v.option_index);
  }
  for (const pl of pollsRes.data || []) {
    const opts = Array.isArray(pl.options)
      ? (pl.options as { label: string; votes: number }[])
      : [];
    pollMap.set(pl.post_id, {
      id: pl.id,
      question: pl.question,
      options: opts,
      votedIndex: myPollVotes.get(pl.id),
    });
  }

  const commentAuthors = Array.from(new Set((commentsRes.data || []).map((c) => c.author_id)));
  const commentAuthorNames = new Map<string, string>();
  if (commentAuthors.length > 0) {
    const { data: cProfs } = await supabase.from('profiles').select('id, full_name').in('id', commentAuthors);
    for (const cp of cProfs || []) commentAuthorNames.set(cp.id, cp.full_name);
  }
  const commentsByPost = new Map<string, MobileComment[]>();
  for (const cm of commentsRes.data || []) {
    const list = commentsByPost.get(cm.post_id) || [];
    list.push({
      id: cm.id,
      authorName: commentAuthorNames.get(cm.author_id) || 'عضو',
      body: cm.body,
      timeAgo: formatTimeAgo(cm.created_at),
    });
    commentsByPost.set(cm.post_id, list);
  }

  return rows.map(
    (r: {
      id: string;
      author_type: string;
      author_id: string;
      author_user_id: string;
      author_name?: string;
      author_handle?: string;
      author_avatar?: string | null;
      author_verified?: boolean;
      kind: 'photo' | 'text' | 'ad';
      body: string;
      media_urls?: string[] | null;
      location?: string | null;
      likes_count?: number;
      liked_by_me?: boolean;
      saved_by_me?: boolean;
      comments_count?: number;
      reposts_count?: number;
      gifts_stars_total?: number;
      gifts_received_stars?: number;
      created_at: string;
    }) => {
      const isPage = r.author_type === 'page';
      const author = isPage ? pageMap.get(r.author_id) : profMap.get(r.author_id);
      return {
        id: r.id,
        authorId: r.author_id,
        authorUserId: r.author_user_id,
        authorName: r.author_name || author?.name || 'عضو إيجي غرام',
        authorHandle: r.author_handle || author?.handle || 'egygram',
        authorAvatar: r.author_avatar ?? author?.avatar ?? null,
        authorVerified: Boolean(r.author_verified ?? author?.verified),
        isPage,
        kind: r.kind || 'text',
        body: r.body || '',
        mediaUrls: Array.isArray(r.media_urls) ? r.media_urls.filter(Boolean) : [],
        location: r.location || undefined,
        timeAgo: formatTimeAgo(r.created_at),
        likesCount: r.likes_count || 0,
        likedByMe: Boolean(r.liked_by_me || likedSet.has(r.id)),
        savedByMe: Boolean(r.saved_by_me || savedSet.has(r.id)),
        repostsCount: r.reposts_count || 0,
        repostedByMe: repostedSet.has(r.id),
        giftsReceivedStars: r.gifts_stars_total ?? r.gifts_received_stars ?? 0,
        commentsCount: r.comments_count || 0,
        comments: commentsByPost.get(r.id) || [],
        poll: pollMap.get(r.id),
      };
    }
  );
}

export async function fetchStories(userId: string): Promise<MobileStory[]> {
  const { data: rows } = await supabase
    .from('stories')
    .select('*')
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(24);
  if (!rows || rows.length === 0) return [];

  const storyIds = rows.map((s) => s.id);
  const authorIds = Array.from(new Set(rows.map((s) => s.author_user_id)));
  const [{ data: profs }, { data: views }, { data: likes }] = await Promise.all([
    supabase.from('profiles').select('id, full_name, handle, avatar_url').in('id', authorIds),
    supabase.from('story_views').select('story_id').eq('viewer_id', userId).in('story_id', storyIds),
    supabase.from('story_likes').select('story_id').eq('user_id', userId).in('story_id', storyIds),
  ]);

  const pMap = new Map((profs || []).map((p) => [p.id, p]));
  const seenSet = new Set((views || []).map((v) => v.story_id));
  const likedSet = new Set((likes || []).map((l) => l.story_id));

  return rows.map((s) => {
    const p = pMap.get(s.author_user_id);
    return {
      id: s.id,
      authorUserId: s.author_user_id,
      authorName: p?.full_name || 'عضو',
      authorHandle: p?.handle || 'user',
      authorAvatar: p?.avatar_url || null,
      mediaUrl: s.media_url,
      caption: s.caption || '',
      timeAgo: formatTimeAgo(s.created_at),
      seen: seenSet.has(s.id),
      likesCount: s.likes_count || 0,
      likedByMe: likedSet.has(s.id),
      viewsCount: s.views_count || 0,
      audience: s.audience === 'close_friends' ? 'close_friends' : 'everyone',
      filterId: s.filter_id || 'normal',
      mediaType: s.media_type === 'video' ? 'video' : 'image',
    };
  });
}

export async function fetchReels(userId: string): Promise<MobileReel[]> {
  const { data: rows } = await supabase
    .from('reels')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(20);
  if (!rows || rows.length === 0) return [];

  const reelIds = rows.map((r) => r.id);
  const authorIds = Array.from(new Set(rows.map((r) => r.author_user_id)));

  const [{ data: profs }, { data: likes }] = await Promise.all([
    supabase.from('profiles').select('id, full_name, handle, avatar_url, verified').in('id', authorIds),
    supabase.from('reel_likes').select('reel_id').eq('user_id', userId).in('reel_id', reelIds),
  ]);

  const pMap = new Map((profs || []).map((p) => [p.id, p]));
  const likedSet = new Set((likes || []).map((l) => l.reel_id));

  return rows.map((r) => {
    const p = pMap.get(r.author_user_id);
    return {
      id: r.id,
      authorId: r.author_user_id,
      authorName: p?.full_name || 'مبدع إيجي غرام',
      authorHandle: p?.handle || 'creator',
      authorAvatar: p?.avatar_url || null,
      verified: Boolean(p?.verified),
      title: r.title || '',
      caption: r.caption || '',
      posterUrl: r.poster_url || '',
      videoUrl: r.video_url || null,
      likesCount: r.likes_count || 0,
      likedByMe: likedSet.has(r.id),
      commentsCount: r.comments_count || 0,
      sharesCount: r.shares_count || 0,
      viewsCount: r.views_count || 0,
      starsEarned: r.stars_earned || 0,
    };
  });
}

export async function fetchThreads(userId: string): Promise<MobileThread[]> {
  const { data: rows } = await supabase
    .from('threads')
    .select('*')
    .order('updated_at', { ascending: false })
    .limit(30);
  if (!rows || rows.length === 0) return [];

  const threadIds = rows.map((t) => t.id);
  const [{ data: msgs }, { data: topics }, { data: members }] = await Promise.all([
    supabase.from('messages').select('*').in('thread_id', threadIds).order('created_at', { ascending: true }).limit(200),
    supabase.from('thread_topics').select('thread_id, slug').in('thread_id', threadIds),
    supabase.from('thread_members').select('thread_id, role').eq('user_id', userId).in('thread_id', threadIds),
  ]);

  const lockedMsgIds = (msgs || []).filter((m) => Boolean(m.locked_stars_cost)).map((m) => m.id);
  const secretMap = new Map<string, string>();
  if (lockedMsgIds.length > 0) {
    const { data: secrets } = await supabase
      .from('message_locked_secrets')
      .select('message_id, secret_body')
      .in('message_id', lockedMsgIds);
    for (const s of secrets || []) secretMap.set(s.message_id, s.secret_body);
  }

  const senderIds = Array.from(new Set((msgs || []).map((m) => m.sender_id)));
  const { data: senders } =
    senderIds.length > 0
      ? await supabase.from('profiles').select('id, full_name').in('id', senderIds)
      : { data: [] };
  const sMap = new Map((senders || []).map((s) => [s.id, s.full_name]));
  const memberRoleMap = new Map((members || []).map((m) => [m.thread_id, m.role]));

  return rows.map((t) => {
    const role = memberRoleMap.get(t.id);
    const isOwner = t.owner_id === userId;
    const tTopics = (topics || []).filter((tp) => tp.thread_id === t.id).map((tp) => tp.slug);
    const tMsgs: MobileMessage[] = (msgs || [])
      .filter((m) => m.thread_id === t.id)
      .map((m) => {
        const secretBody = secretMap.get(m.id);
        return {
          id: m.id,
          senderId: m.sender_id,
          senderName: sMap.get(m.sender_id) || 'عضو',
          isMe: m.sender_id === userId,
          body: m.body,
          topicSlug: m.topic_slug || undefined,
          timeAgo: formatTimeAgo(m.created_at),
          viewsCount: m.views_count || 0,
          lockedStarsCost: m.locked_stars_cost || undefined,
          lockedPreviewText: m.locked_preview_text || undefined,
          unlocked: Boolean(secretBody !== undefined || m.sender_id === userId),
          unlockedBody: secretBody,
        };
      });

    return {
      id: t.id,
      kind: t.kind as MobileThread['kind'],
      title: t.title,
      subtitle: t.description || '',
      avatarUrl: t.avatar_url || null,
      verified: Boolean(t.verified),
      handle: t.handle || undefined,
      isPublic: t.is_public !== false,
      topics: tTopics,
      messages: tMsgs,
      isMember: isOwner || Boolean(role),
      canPost: isOwner || (t.kind === 'channel' ? role === 'moderator' || role === 'owner' : Boolean(role)),
    };
  });
}

export async function fetchStatusNotes(userId: string): Promise<MobileStatusNote[]> {
  const { data: rows } = await supabase
    .from('status_notes')
    .select('*')
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(20);
  if (!rows || rows.length === 0) return [];
  const uids = Array.from(new Set(rows.map((r) => r.user_id)));
  const { data: profs } = await supabase.from('profiles').select('id, full_name, handle, avatar_url').in('id', uids);
  const pMap = new Map((profs || []).map((p) => [p.id, p]));
  return rows.map((n) => {
    const p = pMap.get(n.user_id);
    return {
      id: n.id,
      userId: n.user_id,
      authorName: p?.full_name || 'عضو',
      authorHandle: p?.handle || 'user',
      authorAvatar: p?.avatar_url || null,
      noteText: n.note_text,
      isMe: n.user_id === userId,
    };
  });
}

export async function fetchDiscoverPeople(userId: string): Promise<MobileDiscoverPerson[]> {
  const [{ data: profs }, { data: myFollows }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, handle, avatar_url, verified, bio, followers_count')
      .neq('id', userId)
      .order('followers_count', { ascending: false })
      .limit(24),
    supabase.from('follows').select('target_id').eq('follower_id', userId).eq('target_type', 'profile'),
  ]);
  const fSet = new Set((myFollows || []).map((f) => f.target_id));
  return (profs || []).map((p) => ({
    id: p.id,
    name: p.full_name,
    handle: p.handle,
    avatarUrl: p.avatar_url || null,
    verified: Boolean(p.verified),
    bio: p.bio || '',
    followersCount: p.followers_count || 0,
    following: fSet.has(p.id),
  }));
}

export async function uploadMediaNative(
  bucket: 'posts' | 'reels' | 'stories' | 'avatars',
  userId: string,
  uri: string,
  mimeType = 'image/jpeg'
): Promise<{ url?: string; error?: string }> {
  try {
    const response = await fetch(uri);
    const arrayBuffer = await response.arrayBuffer();
    const ext = mimeType.includes('mp4')
      ? 'mp4'
      : mimeType.includes('quicktime')
        ? 'mov'
        : mimeType.includes('png')
          ? 'png'
          : mimeType.includes('webp')
            ? 'webp'
            : 'jpg';
    const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(path, arrayBuffer, {
      contentType: mimeType,
      upsert: false,
    });
    if (error) return { error: error.message };
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return { url: data.publicUrl };
  } catch (err: unknown) {
    const e = err as { message?: string };
    return { error: e?.message || 'تعذر رفع الملف إلى السحابة.' };
  }
}

export async function sendGiftNative(params: {
  giftId: string;
  recipientUserId?: string;
  postId?: string;
}): Promise<{ newStarsBalance?: number; editionLabel?: string; error?: string }> {
  const { data, error } = await supabase.rpc('send_collectible_gift', {
    p_gift_id: params.giftId,
    p_recipient_user_id: params.recipientUserId ?? undefined,
    p_post_id: params.postId ?? undefined,
  });
  if (error) {
    if (error.message.includes('INSUFFICIENT_STARS')) {
      return { error: 'رصيد النجوم غير كافٍ — يمكنك الشحن عبر App Store أو Google Play.' };
    }
    return { error: error.message };
  }
  const res = data as { new_stars_balance?: number; edition_label?: string } | null;
  return {
    newStarsBalance: res?.new_stars_balance,
    editionLabel: res?.edition_label,
  };
}

// === v10 Pro Profile, Story Interactions, Highlights, Privacy & Snapchat Vault APIs ===

export async function updateFullProfileNative(
  userId: string,
  payload: {
    full_name?: string;
    handle?: string;
    bio?: string;
    category?: string;
    headline?: string;
    location?: string;
    avatar_url?: string | null;
    cover_url?: string | null;
    external_links?: ProfileLinkItem[];
    pinned_post_ids?: string[];
    sleep_mode_enabled?: boolean;
    hide_like_counts?: boolean;
    private_account?: boolean;
    online_status_visible?: boolean;
    comments_control?: 'everyone' | 'followers' | 'off';
    mentions_control?: 'everyone' | 'followers' | 'off';
    hidden_words?: string[];
  }
): Promise<{ error?: string }> {
  const cleanPayload: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(payload)) {
    if (v !== undefined) {
      cleanPayload[k] = v;
    }
  }

  // Enforce NOT NULL defaults on profiles text columns so saving username/bio never fails!
  if ('cover_url' in cleanPayload) {
    cleanPayload.cover_url = typeof cleanPayload.cover_url === 'string' ? cleanPayload.cover_url : '';
  }
  if ('bio' in cleanPayload) {
    cleanPayload.bio = typeof cleanPayload.bio === 'string' ? cleanPayload.bio : '';
  }
  if ('category' in cleanPayload) {
    cleanPayload.category = typeof cleanPayload.category === 'string' ? cleanPayload.category : '';
  }
  if ('headline' in cleanPayload) {
    cleanPayload.headline = typeof cleanPayload.headline === 'string' ? cleanPayload.headline : '';
  }
  if ('location' in cleanPayload) {
    cleanPayload.location = typeof cleanPayload.location === 'string' ? cleanPayload.location : '';
  }
  if (typeof payload.category === 'string' && payload.headline === undefined) {
    cleanPayload.headline = payload.category;
  }
  if (typeof payload.handle === 'string') {
    const clean = payload.handle.trim().toLowerCase().replace(/^@/, '');
    if (!/^[a-z0-9._]{3,24}$/.test(clean)) {
      return { error: 'اسم المستخدم يجب أن يكون 3-24 حرفاً إنجليزياً أو أرقام أو (. _).' };
    }
    cleanPayload.handle = clean;
  }

  const { error } = await supabase.from('profiles').update(cleanPayload).eq('id', userId);
  if (error) {
    if (error.message.includes('duplicate key') || error.message.includes('already taken')) {
      return { error: 'اسم المستخدم هذا محجوز بالفعل — اختر اسماً آخر.' };
    }
    return { error: error.message };
  }
  return {};
}

export async function toggleStoryLikeNative(
  storyId: string,
  userId: string,
  currentlyLiked: boolean
): Promise<void> {
  if (currentlyLiked) {
    await supabase.from('story_likes').delete().eq('story_id', storyId).eq('user_id', userId);
  } else {
    await supabase.from('story_likes').insert({ story_id: storyId, user_id: userId });
  }
}

export async function sendStoryReplyNative(params: {
  storyId: string;
  storyAuthorUserId: string;
  storyAuthorHandle: string;
  senderId: string;
  body: string;
}): Promise<{ error?: string }> {
  const { error } = await supabase.from('story_replies').insert({
    story_id: params.storyId,
    sender_id: params.senderId,
    body: params.body.trim(),
  });
  if (error) return { error: error.message };

  // Also deliver reply into Direct Messages so the author receives it immediately in Chat!
  if (params.storyAuthorUserId !== params.senderId && params.storyAuthorHandle) {
    const { data: threadId } = await supabase.rpc('start_direct_thread', {
      p_target_handle: params.storyAuthorHandle,
    });
    if (threadId) {
      await supabase.from('messages').insert({
        thread_id: String(threadId),
        sender_id: params.senderId,
        body: `رد على قصتك: ${params.body.trim()}`,
      });
    }
  }
  return {};
}

export async function fetchStoryViewersNative(storyId: string): Promise<MobileStoryViewer[]> {
  const [{ data: viewRows }, { data: likeRows }] = await Promise.all([
    supabase.from('story_views').select('viewer_id').eq('story_id', storyId),
    supabase.from('story_likes').select('user_id').eq('story_id', storyId),
  ]);
  const likedSet = new Set((likeRows || []).map((l) => l.user_id));
  const ids = Array.from(
    new Set([
      ...(viewRows || []).map((v) => v.viewer_id),
      ...(likeRows || []).map((l) => l.user_id),
    ])
  );
  if (ids.length === 0) return [];
  const { data: profs } = await supabase
    .from('profiles')
    .select('id, full_name, handle')
    .in('id', ids);
  return (profs || []).map((p) => ({
    userId: p.id,
    fullName: p.full_name,
    handle: p.handle,
    liked: likedSet.has(p.id),
  }));
}

export async function deleteStoryNative(storyId: string): Promise<{ error?: string }> {
  const { error } = await supabase.from('stories').delete().eq('id', storyId);
  return error ? { error: error.message } : {};
}

export async function fetchHighlightsNative(userId: string): Promise<MobileHighlight[]> {
  const { data: hlRows } = await supabase
    .from('story_highlights')
    .select('*')
    .eq('user_id', userId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });
  if (!hlRows || hlRows.length === 0) return [];

  const hlIds = hlRows.map((h) => h.id);
  const { data: itemRows } = await supabase
    .from('story_highlight_items')
    .select('*')
    .in('highlight_id', hlIds)
    .order('created_at', { ascending: true });

  return hlRows.map((h) => ({
    id: h.id,
    userId: h.user_id,
    title: h.title,
    coverUrl: h.cover_url || '',
    items: (itemRows || [])
      .filter((it) => it.highlight_id === h.id)
      .map((it) => ({
        id: it.id,
        mediaUrl: it.media_url,
        mediaType: it.media_type === 'video' ? 'video' : 'image',
        caption: it.caption || '',
      })),
  }));
}

export async function createHighlightNative(params: {
  userId: string;
  title: string;
  coverUrl: string;
  storyId?: string;
  mediaUrl: string;
  caption?: string;
}): Promise<{ error?: string }> {
  const { data: hl, error } = await supabase
    .from('story_highlights')
    .insert({
      user_id: params.userId,
      title: params.title.trim(),
      cover_url: params.coverUrl,
    })
    .select('id')
    .single();
  if (error || !hl) return { error: error?.message || 'تعذر إنشاء أبرز القصص.' };

  await supabase.from('story_highlight_items').insert({
    highlight_id: hl.id,
    story_id: params.storyId || null,
    media_url: params.mediaUrl,
    media_type: 'image',
    caption: params.caption || '',
  });
  return {};
}

// === Memories & Private "Only Me" (أنا فقط) Vault ===

export async function saveToVaultNative(params: {
  userId: string;
  uri: string;
  mimeType: string;
  mediaType: 'photo' | 'video';
  caption?: string;
  filterId?: string;
  isSecret?: boolean;
  albumName?: string;
}): Promise<{ error?: string }> {
  try {
    const response = await fetch(params.uri);
    const arrayBuffer = await response.arrayBuffer();
    const ext = params.mediaType === 'video' ? 'mp4' : params.mimeType.includes('png') ? 'png' : 'jpg';
    const storagePath = `${params.userId}/${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${ext}`;

    const { error: upErr } = await supabase.storage.from('vault').upload(storagePath, arrayBuffer, {
      contentType: params.mimeType || (params.mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
      upsert: false,
    });
    if (upErr) return { error: upErr.message };

    const { error: dbErr } = await supabase.from('vault_memories').insert({
      user_id: params.userId,
      storage_path: storagePath,
      media_type: params.mediaType,
      caption: (params.caption || '').trim(),
      filter_id: params.filterId || 'normal',
      album_name: params.albumName || (params.isSecret ? 'الخزنة السرية' : 'الذكريات'),
      is_secret: Boolean(params.isSecret),
    });
    if (dbErr) return { error: dbErr.message };
    return {};
  } catch (err: unknown) {
    const e = err as { message?: string };
    return { error: e?.message || 'تعذر الحفظ في الخزنة السحابية.' };
  }
}

export async function fetchVaultMemoriesNative(
  userId: string,
  isSecret: boolean
): Promise<MobileVaultMemory[]> {
  const { data: rows } = await supabase
    .from('vault_memories')
    .select('*')
    .eq('user_id', userId)
    .eq('is_secret', isSecret)
    .order('created_at', { ascending: false })
    .limit(80);
  if (!rows || rows.length === 0) return [];

  const paths = rows.map((r) => r.storage_path);
  const { data: signedList } = await supabase.storage.from('vault').createSignedUrls(paths, 3600);
  const urlMap = new Map<string, string>();
  for (const s of signedList || []) {
    if (s.path && s.signedUrl) urlMap.set(s.path, s.signedUrl);
  }

  return rows.map((r) => ({
    id: r.id,
    storagePath: r.storage_path,
    signedUrl: urlMap.get(r.storage_path) || '',
    mediaType: r.media_type === 'video' ? 'video' : 'photo',
    caption: r.caption || '',
    filterId: r.filter_id || 'normal',
    albumName: r.album_name || 'الذكريات',
    isSecret: Boolean(r.is_secret),
    isFavorite: Boolean(r.is_favorite),
    durationSec: r.duration_sec || 0,
    createdAt: formatTimeAgo(r.created_at),
  }));
}

export async function toggleVaultSecretNative(memoryId: string, nextSecret: boolean): Promise<void> {
  await supabase.from('vault_memories').update({ is_secret: nextSecret }).eq('id', memoryId);
}

export async function toggleVaultFavoriteNative(memoryId: string, nextFav: boolean): Promise<void> {
  await supabase.from('vault_memories').update({ is_favorite: nextFav }).eq('id', memoryId);
}

export async function deleteVaultMemoryNative(memoryId: string, storagePath: string): Promise<void> {
  await Promise.all([
    supabase.from('vault_memories').delete().eq('id', memoryId),
    supabase.storage.from('vault').remove([storagePath]),
  ]);
}

// ============================================================================
// Egygram v14 Launch APIs: Notifications, Public Profiles, Reel Comments & UGC Safety
// ============================================================================

export interface MobileNotificationItem {
  id: string;
  actorId: string | null;
  actorName: string;
  actorHandle: string;
  actorAvatar: string | null;
  actorVerified: boolean;
  kind:
    | 'follow'
    | 'like_post'
    | 'comment_post'
    | 'repost_post'
    | 'like_reel'
    | 'comment_reel'
    | 'like_story'
    | 'gift'
    | 'system';
  entityType: 'profile' | 'post' | 'reel' | 'story' | 'gift' | 'system';
  entityId: string | null;
  title: string;
  body: string;
  isRead: boolean;
  createdAtIso: string;
  timeAgo: string;
  followingActor: boolean;
}

export async function fetchUnreadNotificationsCountNative(userId: string): Promise<number> {
  const { count } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('recipient_id', userId)
    .eq('is_read', false);
  return count || 0;
}

export async function fetchNotificationsNative(userId: string): Promise<MobileNotificationItem[]> {
  const { data: rows } = await supabase
    .from('notifications')
    .select('*')
    .eq('recipient_id', userId)
    .order('created_at', { ascending: false })
    .limit(60);

  if (!rows || rows.length === 0) return [];

  const actorIds = Array.from(
    new Set(rows.map((r) => r.actor_id).filter((id): id is string => Boolean(id)))
  );

  const [{ data: actors }, { data: myFollows }] = await Promise.all([
    actorIds.length > 0
      ? supabase.from('profiles').select('id, full_name, handle, avatar_url, verified').in('id', actorIds)
      : Promise.resolve({ data: [] as { id: string; full_name: string; handle: string; avatar_url: string | null; verified: boolean }[] }),
    supabase.from('follows').select('target_id').eq('follower_id', userId).eq('target_type', 'profile'),
  ]);

  const actorMap = new Map((actors || []).map((a) => [a.id, a]));
  const followSet = new Set((myFollows || []).map((f) => f.target_id));

  return rows.map((r) => {
    const actor = r.actor_id ? actorMap.get(r.actor_id) : undefined;
    return {
      id: r.id,
      actorId: r.actor_id || null,
      actorName: actor?.full_name || 'إيجي غرام',
      actorHandle: actor?.handle || 'egygram',
      actorAvatar: actor?.avatar_url || null,
      actorVerified: Boolean(actor?.verified),
      kind: r.kind as MobileNotificationItem['kind'],
      entityType: r.entity_type as MobileNotificationItem['entityType'],
      entityId: r.entity_id || null,
      title: r.title,
      body: r.body || '',
      isRead: Boolean(r.is_read),
      createdAtIso: r.created_at,
      timeAgo: formatTimeAgo(r.created_at),
      followingActor: Boolean(r.actor_id && followSet.has(r.actor_id)),
    };
  });
}

export async function markAllNotificationsReadNative(userId: string): Promise<void> {
  await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('recipient_id', userId)
    .eq('is_read', false);
}

export async function markNotificationReadNative(id: string): Promise<void> {
  await supabase.from('notifications').update({ is_read: true }).eq('id', id);
}

export async function toggleFollowProfileNative(
  followerId: string,
  targetUserId: string,
  nextFollow: boolean
): Promise<void> {
  if (nextFollow) {
    await supabase.from('follows').upsert(
      { follower_id: followerId, target_type: 'profile', target_id: targetUserId },
      { onConflict: 'follower_id,target_type,target_id' }
    );
  } else {
    await supabase
      .from('follows')
      .delete()
      .eq('follower_id', followerId)
      .eq('target_type', 'profile')
      .eq('target_id', targetUserId);
  }
}

export interface MobilePublicProfile {
  id: string;
  fullName: string;
  handle: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  verified: boolean;
  bio: string;
  category: string;
  location: string;
  externalLinks: ProfileLinkItem[];
  followersCount: number;
  followingCount: number;
  postsCount: number;
  isFollowing: boolean;
  isBlocked: boolean;
  posts: MobilePost[];
  reels: MobileReel[];
  gifts: { id: string; giftId: string; giftName: string; editionLabel: string; starsCost: number }[];
}

export async function fetchPublicProfileNative(
  targetUserId: string,
  viewerUserId: string
): Promise<MobilePublicProfile | null> {
  const { data: prof } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', targetUserId)
    .maybeSingle();

  if (!prof) return null;

  const [followRes, blockRes, postsRes, reelsRes, giftsRes] = await Promise.all([
    supabase
      .from('follows')
      .select('target_id')
      .eq('follower_id', viewerUserId)
      .eq('target_type', 'profile')
      .eq('target_id', targetUserId)
      .maybeSingle(),
    supabase
      .from('user_blocks')
      .select('blocked_id')
      .eq('blocker_id', viewerUserId)
      .eq('blocked_id', targetUserId)
      .maybeSingle(),
    supabase
      .from('posts')
      .select('*')
      .eq('author_user_id', targetUserId)
      .eq('is_removed', false)
      .order('created_at', { ascending: false })
      .limit(36),
    supabase
      .from('reels')
      .select('*')
      .eq('author_user_id', targetUserId)
      .order('created_at', { ascending: false })
      .limit(24),
    supabase
      .from('owned_gifts')
      .select('id, gift_id, gift_name, edition_label, stars_cost')
      .eq('owner_user_id', targetUserId)
      .order('created_at', { ascending: false })
      .limit(24),
  ]);

  const rawLinks = Array.isArray(prof.external_links) ? (prof.external_links as ProfileLinkItem[]) : [];

  const posts: MobilePost[] = (postsRes.data || []).map((p) => ({
    id: p.id,
    authorId: p.author_id,
    authorUserId: p.author_user_id,
    authorName: prof.full_name,
    authorHandle: prof.handle,
    authorAvatar: prof.avatar_url || null,
    authorVerified: Boolean(prof.verified),
    isPage: p.author_type === 'page',
    kind: (p.kind as MobilePost['kind']) || 'text',
    body: p.body || '',
    mediaUrls: Array.isArray(p.media_urls) ? p.media_urls.filter(Boolean) : [],
    location: p.location || undefined,
    timeAgo: formatTimeAgo(p.created_at),
    likesCount: p.likes_count || 0,
    likedByMe: false,
    savedByMe: false,
    repostsCount: p.reposts_count || 0,
    repostedByMe: false,
    giftsReceivedStars: p.gifts_stars_total || 0,
    commentsCount: p.comments_count || 0,
    comments: [],
  }));

  const reels: MobileReel[] = (reelsRes.data || []).map((r) => ({
    id: r.id,
    authorId: r.author_user_id,
    authorName: prof.full_name,
    authorHandle: prof.handle,
    authorAvatar: prof.avatar_url || null,
    verified: Boolean(prof.verified),
    title: r.title || '',
    caption: r.caption || '',
    posterUrl: r.poster_url || '',
    videoUrl: r.video_url || null,
    likesCount: r.likes_count || 0,
    likedByMe: false,
    commentsCount: r.comments_count || 0,
    sharesCount: r.shares_count || 0,
    viewsCount: r.views_count || 0,
    starsEarned: r.stars_earned || 0,
  }));

  return {
    id: prof.id,
    fullName: prof.full_name,
    handle: prof.handle,
    avatarUrl: prof.avatar_url || null,
    coverUrl: prof.cover_url || null,
    verified: Boolean(prof.verified),
    bio: prof.bio || '',
    category: prof.category || '',
    location: prof.location || '',
    externalLinks: rawLinks,
    followersCount: prof.followers_count || 0,
    followingCount: prof.following_count || 0,
    postsCount: prof.posts_count || posts.length,
    isFollowing: Boolean(followRes.data),
    isBlocked: Boolean(blockRes.data),
    posts,
    reels,
    gifts: (giftsRes.data || []).map((g) => ({
      id: g.id,
      giftId: g.gift_id,
      giftName: g.gift_name,
      editionLabel: g.edition_label,
      starsCost: g.stars_cost,
    })),
  };
}

export async function fetchSinglePostNative(
  postId: string,
  viewerUserId: string
): Promise<MobilePost | null> {
  const { data: row } = await supabase
    .from('posts')
    .select('*')
    .eq('id', postId)
    .maybeSingle();

  if (!row) return null;

  const [profRes, likeRes, saveRes, repostRes, commentsRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, handle, avatar_url, verified')
      .eq('id', row.author_user_id)
      .maybeSingle(),
    supabase
      .from('post_likes')
      .select('post_id')
      .eq('post_id', postId)
      .eq('user_id', viewerUserId)
      .maybeSingle(),
    supabase
      .from('post_saves')
      .select('post_id')
      .eq('post_id', postId)
      .eq('user_id', viewerUserId)
      .maybeSingle(),
    supabase
      .from('post_reposts')
      .select('post_id')
      .eq('post_id', postId)
      .eq('user_id', viewerUserId)
      .maybeSingle(),
    supabase
      .from('comments')
      .select('id, author_id, body, created_at')
      .eq('post_id', postId)
      .order('created_at', { ascending: true })
      .limit(80),
  ]);

  const cAuthorIds = Array.from(new Set((commentsRes.data || []).map((c) => c.author_id)));
  const cMap = new Map<string, string>();
  if (cAuthorIds.length > 0) {
    const { data: cProfs } = await supabase
      .from('profiles')
      .select('id, full_name')
      .in('id', cAuthorIds);
    for (const cp of cProfs || []) cMap.set(cp.id, cp.full_name);
  }

  return {
    id: row.id,
    authorId: row.author_id,
    authorUserId: row.author_user_id,
    authorName: profRes.data?.full_name || 'عضو إيجي غرام',
    authorHandle: profRes.data?.handle || 'egygram',
    authorAvatar: profRes.data?.avatar_url || null,
    authorVerified: Boolean(profRes.data?.verified),
    isPage: row.author_type === 'page',
    kind: (row.kind as MobilePost['kind']) || 'text',
    body: row.body || '',
    mediaUrls: Array.isArray(row.media_urls) ? row.media_urls.filter(Boolean) : [],
    location: row.location || undefined,
    timeAgo: formatTimeAgo(row.created_at),
    likesCount: row.likes_count || 0,
    likedByMe: Boolean(likeRes.data),
    savedByMe: Boolean(saveRes.data),
    repostsCount: row.reposts_count || 0,
    repostedByMe: Boolean(repostRes.data),
    giftsReceivedStars: row.gifts_stars_total || 0,
    commentsCount: row.comments_count || (commentsRes.data?.length ?? 0),
    comments: (commentsRes.data || []).map((c) => ({
      id: c.id,
      authorName: cMap.get(c.author_id) || 'عضو',
      body: c.body,
      timeAgo: formatTimeAgo(c.created_at),
    })),
  };
}

export async function fetchReelCommentsNative(reelId: string): Promise<MobileComment[]> {
  const { data: rows } = await supabase
    .from('reel_comments')
    .select('id, author_id, body, created_at')
    .eq('reel_id', reelId)
    .order('created_at', { ascending: true })
    .limit(80);

  if (!rows || rows.length === 0) return [];

  const authorIds = Array.from(new Set(rows.map((r) => r.author_id)));
  const { data: profs } = await supabase
    .from('profiles')
    .select('id, full_name')
    .in('id', authorIds);
  const nameMap = new Map((profs || []).map((p) => [p.id, p.full_name]));

  return rows.map((r) => ({
    id: r.id,
    authorName: nameMap.get(r.author_id) || 'عضو',
    body: r.body,
    timeAgo: formatTimeAgo(r.created_at),
  }));
}

export async function addReelCommentNative(
  reelId: string,
  userId: string,
  body: string
): Promise<{ id?: string; error?: string }> {
  const clean = body.trim();
  if (!clean) return { error: 'اكتب تعليقاً أولاً.' };
  const { data, error } = await supabase
    .from('reel_comments')
    .insert({ reel_id: reelId, author_id: userId, body: clean })
    .select('id')
    .single();
  if (error) return { error: error.message };
  return { id: data.id };
}

export type SafetyReportReason = 'threat' | 'spam' | 'scam' | 'harassment' | 'copyright' | 'other';

export async function reportThreadSafetyNative(params: {
  threadId: string;
  reason: SafetyReportReason;
  details?: string;
}): Promise<{ error?: string }> {
  const { error } = await supabase.rpc('report_thread_safety', {
    p_thread_id: params.threadId,
    p_reason: params.reason,
    p_details: (params.details || '').trim().slice(0, 500),
  });
  return error ? { error: error.message } : {};
}

export async function submitContentReportNative(params: {
  reporterId: string;
  targetType: 'post' | 'reel' | 'comment' | 'profile';
  targetId: string;
  targetLabel: string;
  reason: SafetyReportReason;
  details?: string;
}): Promise<{ error?: string }> {
  const { error } = await supabase.from('content_reports').insert({
    reporter_id: params.reporterId,
    target_type: params.targetType,
    target_id: params.targetId,
    target_label: params.targetLabel.slice(0, 120),
    reason: params.reason,
    details: (params.details || '').trim().slice(0, 500),
  });
  return error ? { error: error.message } : {};
}

export async function blockUserNative(blockerId: string, blockedId: string): Promise<{ error?: string }> {
  if (blockerId === blockedId) return { error: 'لا يمكنك حظر نفسك.' };
  const { error } = await supabase
    .from('user_blocks')
    .upsert({ blocker_id: blockerId, blocked_id: blockedId }, { onConflict: 'blocker_id,blocked_id' });
  if (error) return { error: error.message };
  await supabase
    .from('follows')
    .delete()
    .eq('follower_id', blockerId)
    .eq('target_type', 'profile')
    .eq('target_id', blockedId);
  return {};
}

export async function deletePostNative(postId: string): Promise<{ error?: string }> {
  const { error } = await supabase.from('posts').delete().eq('id', postId);
  return error ? { error: error.message } : {};
}

export async function deleteReelNative(reelId: string): Promise<{ error?: string }> {
  const { error } = await supabase.from('reels').delete().eq('id', reelId);
  return error ? { error: error.message } : {};
}

export async function fetchBlockedUserIdsNative(userId: string): Promise<Set<string>> {
  const { data } = await supabase
    .from('user_blocks')
    .select('blocked_id')
    .eq('blocker_id', userId);
  return new Set((data || []).map((r) => r.blocked_id));
}

export async function startOrOpenDirectChatNative(
  myUserId: string,
  targetUserId: string,
  targetName: string,
  targetAvatar?: string | null
): Promise<{ threadId?: string; error?: string }> {
  const { data: myThreads } = await supabase
    .from('thread_members')
    .select('thread_id')
    .eq('user_id', myUserId);

  const myIds = (myThreads || []).map((m) => m.thread_id);
  if (myIds.length > 0) {
    const { data: shared } = await supabase
      .from('thread_members')
      .select('thread_id')
      .eq('user_id', targetUserId)
      .in('thread_id', myIds);

    const sharedIds = (shared || []).map((s) => s.thread_id);
    if (sharedIds.length > 0) {
      const { data: directThread } = await supabase
        .from('threads')
        .select('id')
        .eq('kind', 'direct')
        .in('id', sharedIds)
        .limit(1)
        .maybeSingle();

      if (directThread?.id) return { threadId: directThread.id };
    }
  }

  const { data: created, error } = await supabase
    .from('threads')
    .insert({
      kind: 'direct',
      title: targetName,
      description: 'محادثة مباشرة',
      owner_id: myUserId,
      avatar_url: targetAvatar || null,
      is_public: false,
    })
    .select('id')
    .single();

  if (error || !created) return { error: error?.message || 'تعذر إنشاء المحادثة.' };

  await supabase.from('thread_members').insert([
    { thread_id: created.id, user_id: myUserId, role: 'owner' },
    { thread_id: created.id, user_id: targetUserId, role: 'member' },
  ]);

  return { threadId: created.id };
}
