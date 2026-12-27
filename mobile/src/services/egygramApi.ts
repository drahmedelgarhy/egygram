import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from '../lib/supabase';

WebBrowser.maybeCompleteAuthSession();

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
  followersCount: number;
  followingCount: number;
  postsCount: number;
  streakDays: number;
  badges: string[];
  pinnedGiftId?: string;
  platformRole: 'user' | 'moderator' | 'super_admin';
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
  authorName: string;
  authorHandle: string;
  authorAvatar: string | null;
  mediaUrl: string;
  caption: string;
  timeAgo: string;
  seen: boolean;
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
    .limit(20);
  if (!rows || rows.length === 0) return [];

  const authorIds = Array.from(new Set(rows.map((s) => s.author_user_id)));
  const [{ data: profs }, { data: views }] = await Promise.all([
    supabase.from('profiles').select('id, full_name, handle, avatar_url').in('id', authorIds),
    supabase.from('story_views').select('story_id').eq('viewer_id', userId),
  ]);

  const pMap = new Map((profs || []).map((p) => [p.id, p]));
  const seenSet = new Set((views || []).map((v) => v.story_id));

  return rows.map((s) => {
    const p = pMap.get(s.author_user_id);
    return {
      id: s.id,
      authorName: p?.full_name || 'عضو',
      authorHandle: p?.handle || 'user',
      authorAvatar: p?.avatar_url || null,
      mediaUrl: s.media_url,
      caption: s.caption || '',
      timeAgo: formatTimeAgo(s.created_at),
      seen: seenSet.has(s.id),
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
