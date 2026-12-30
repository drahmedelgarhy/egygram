import { MEDIA } from '../data/media';
import { supabase } from '../lib/supabase';
import type {
  DiscoverPerson,
  FeedMood,
  Identity,
  PostComment,
  PostItem,
  PostPoll,
  QuotedPostPreview,
  ReelItem,
  StoryItem,
} from '../types/social';

export interface FeedCursor {
  score: number;
  id: string;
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

function buildNestedComments(
  rawComments: {
    id: string;
    post_id: string;
    parent_comment_id: string | null;
    author_id: string;
    body: string;
    created_at: string;
  }[],
  authorMap: Map<string, string>
): Map<string, PostComment[]> {
  const byPost = new Map<string, PostComment[]>();
  const commentById = new Map<string, PostComment>();
  const pendingReplies: { postId: string; parentId: string; item: PostComment }[] = [];

  for (const row of rawComments) {
    const item: PostComment = {
      id: row.id,
      author: authorMap.get(row.author_id) || 'عضو Egygram',
      text: row.body,
      timeAgo: formatTimeAgo(row.created_at),
      parentId: row.parent_comment_id ?? undefined,
      replies: [],
    };
    commentById.set(row.id, item);

    if (row.parent_comment_id) {
      pendingReplies.push({ postId: row.post_id, parentId: row.parent_comment_id, item });
    } else {
      const list = byPost.get(row.post_id) || [];
      list.push(item);
      byPost.set(row.post_id, list);
    }
  }

  for (const rep of pendingReplies) {
    const parent = commentById.get(rep.parentId);
    if (parent) {
      parent.replies = [...(parent.replies || []), rep.item];
    } else {
      const list = byPost.get(rep.postId) || [];
      list.push(rep.item);
      byPost.set(rep.postId, list);
    }
  }

  return byPost;
}

export async function fetchRankedPostsPage(params: {
  mood: FeedMood;
  limit?: number;
  cursor?: FeedCursor | null;
}): Promise<{ posts: PostItem[]; hasMore: boolean; nextCursor: FeedCursor | null }> {
  if (!supabase) return { posts: [], hasMore: false, nextCursor: null };

  const pageSize = params.limit ?? 10;
  const { data, error } = await supabase.rpc('get_ranked_feed', {
    p_mood: params.mood,
    p_limit: pageSize + 1,
    p_cursor_score: params.cursor ? params.cursor.score : undefined,
    p_cursor_id: params.cursor ? params.cursor.id : undefined,
  });

  if (error || !data) {
    return { posts: [], hasMore: false, nextCursor: null };
  }

  const hasMore = data.length > pageSize;
  const pageRows = data.slice(0, pageSize);
  const postIds = pageRows.map((r) => r.id);

  let commentsByPost = new Map<string, PostComment[]>();
  if (postIds.length > 0) {
    const { data: commentRows } = await supabase
      .from('comments')
      .select('id, post_id, parent_comment_id, author_id, body, created_at')
      .in('post_id', postIds)
      .order('created_at', { ascending: true });

    const commentAuthors = Array.from(new Set((commentRows || []).map((c) => c.author_id)));
    const authorMap = new Map<string, string>();
    if (commentAuthors.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', commentAuthors);
      for (const p of profiles || []) {
        authorMap.set(p.id, p.full_name);
      }
    }

    commentsByPost = buildNestedComments(commentRows || [], authorMap);
  }

  const campaignIds = Array.from(
    new Set(pageRows.map((r) => r.campaign_id).filter((id): id is string => Boolean(id)))
  );
  const campaignMap = new Map<
    string,
    {
      ctaLabel: string;
      brandDomain: string;
      viewerRewardUsd: number;
      campaignGoal?: 'conversions' | 'traffic' | 'messages' | 'leads' | 'app_installs' | 'awareness';
      destinationUrl?: string;
      appStoreUrl?: string;
      leadFormTitle?: string;
    }
  >();
  const claimedCampaignIds = new Set<string>();

  if (campaignIds.length > 0) {
    const [{ data: campRows }, { data: authData }] = await Promise.all([
      supabase
        .from('ad_campaigns')
        .select(
          'id, cta_label, brand_domain, viewer_reward_cents, campaign_goal, destination_url, app_store_url, lead_form_title'
        )
        .in('id', campaignIds),
      supabase.auth.getUser(),
    ]);

    for (const c of campRows || []) {
      campaignMap.set(c.id, {
        ctaLabel: c.cta_label,
        brandDomain: c.brand_domain,
        viewerRewardUsd: 0.00005,
        campaignGoal: (c.campaign_goal as
          | 'conversions'
          | 'traffic'
          | 'messages'
          | 'leads'
          | 'app_installs'
          | 'awareness') || 'traffic',
        destinationUrl: c.destination_url || undefined,
        appStoreUrl: c.app_store_url || undefined,
        leadFormTitle: c.lead_form_title || undefined,
      });
    }

    const uid = authData.user?.id;
    if (uid) {
      const todayKey = new Date().toISOString().slice(0, 10);
      const { data: viewRows } = await supabase
        .from('ad_verified_views')
        .select('campaign_id')
        .eq('viewer_id', uid)
        .eq('view_window_key', todayKey)
        .in('campaign_id', campaignIds);
      for (const v of viewRows || []) claimedCampaignIds.add(v.campaign_id);
    }
  }

  // Hydrate v4 retention fields (Polls, Reposts, Quoted Posts, Saved Collections)
  const postMetaMap = new Map<string, { repostsCount: number; quotedPostId: string | null }>();
  const pollMap = new Map<string, PostPoll>();
  const myRepostedSet = new Set<string>();
  const mySaveCollectionMap = new Map<string, string>();
  const quotedMap = new Map<string, QuotedPostPreview>();

  if (postIds.length > 0) {
    const [{ data: metaRows }, { data: pollRows }, { data: authState }] = await Promise.all([
      supabase.from('posts').select('id, reposts_count, quoted_post_id').in('id', postIds),
      supabase.from('post_polls').select('id, post_id, question, options').in('post_id', postIds),
      supabase.auth.getUser(),
    ]);

    for (const m of metaRows || []) {
      postMetaMap.set(m.id, { repostsCount: m.reposts_count ?? 0, quotedPostId: m.quoted_post_id });
    }

    const pollIds: string[] = [];
    for (const pl of pollRows || []) {
      pollIds.push(pl.id);
      const rawOpts = Array.isArray(pl.options)
        ? (pl.options as { label?: string; votes?: number }[])
        : [];
      pollMap.set(pl.post_id, {
        id: pl.id,
        question: pl.question,
        options: rawOpts.map((o) => ({
          label: String(o.label || ''),
          votes: Number(o.votes || 0),
        })),
        endsAtLabel: 'تصويت نشط',
      });
    }

    const uid = authState.user?.id;
    if (uid) {
      const [{ data: repRows }, { data: saveRows }, voteRes] = await Promise.all([
        supabase.from('post_reposts').select('post_id').eq('user_id', uid).in('post_id', postIds),
        supabase.from('post_saves').select('post_id, collection_name').eq('user_id', uid).in('post_id', postIds),
        pollIds.length > 0
          ? supabase.from('post_poll_votes').select('poll_id, option_index').eq('user_id', uid).in('poll_id', pollIds)
          : Promise.resolve({ data: [] as { poll_id: string; option_index: number }[] }),
      ]);

      for (const r of repRows || []) myRepostedSet.add(r.post_id);
      for (const s of saveRows || []) mySaveCollectionMap.set(s.post_id, s.collection_name);
      for (const vt of voteRes.data || []) {
        for (const pObj of pollMap.values()) {
          if (pObj.id === vt.poll_id) pObj.votedIndex = vt.option_index;
        }
      }
    }

    const quotedIds = Array.from(
      new Set(
        (metaRows || [])
          .map((m) => m.quoted_post_id)
          .filter((qid): qid is string => Boolean(qid))
      )
    );
    if (quotedIds.length > 0) {
      const { data: qPosts } = await supabase
        .from('posts')
        .select('id, author_type, author_id, author_user_id, body, media_urls, created_at')
        .in('id', quotedIds);

      const qProfIds = Array.from(new Set((qPosts || []).map((q) => q.author_user_id)));
      const qProfMap = new Map<string, { full_name: string; handle: string; avatar_url: string | null; verified: boolean }>();
      if (qProfIds.length > 0) {
        const { data: profs } = await supabase
          .from('profiles')
          .select('id, full_name, handle, avatar_url, verified')
          .in('id', qProfIds);
        for (const pr of profs || []) qProfMap.set(pr.id, pr);
      }

      for (const qp of qPosts || []) {
        const pr = qProfMap.get(qp.author_user_id);
        quotedMap.set(qp.id, {
          id: qp.id,
          authorName: pr?.full_name || 'عضو إيجي غرام',
          authorHandle: pr?.handle || 'member',
          authorAvatar: pr?.avatar_url || MEDIA.avatarAhmed,
          authorVerified: Boolean(pr?.verified),
          text: qp.body,
          image: qp.media_urls?.[0] || undefined,
          timeAgo: formatTimeAgo(qp.created_at),
        });
      }
    }
  }

  const posts: PostItem[] = pageRows.map((row) => {
    const moodTags: FeedMood[] = ['all'];
    if (row.kind === 'text') moodTags.push('text');
    if (row.author_type === 'page') moodTags.push('pages');
    if (row.kind === 'ad') moodTags.push('sponsored');
    if (params.mood === 'following') moodTags.push('following');

    const fallbackAvatar = row.author_type === 'page' ? MEDIA.postDesk : MEDIA.avatarAhmed;
    const campCfg = row.campaign_id ? campaignMap.get(row.campaign_id) : undefined;
    const meta = postMetaMap.get(row.id);

    return {
      id: row.id,
      authorId: row.author_id,
      authorUserId: row.author_user_id,
      authorName: row.author_name,
      authorHandle: row.author_handle,
      authorAvatar: row.author_avatar || fallbackAvatar,
      authorVerified: row.author_verified,
      isPage: row.author_type === 'page',
      pageCategory: row.page_category ?? undefined,
      kind: row.kind === 'photo' || row.kind === 'ad' ? row.kind : 'text',
      moodTags,
      location: row.location ?? undefined,
      timeAgo: formatTimeAgo(row.created_at),
      text: row.body,
      image: row.media_urls[0] || undefined,
      images: row.media_urls.length > 0 ? row.media_urls : undefined,
      likes: row.likes_count,
      likedByMe: row.liked_by_me,
      savedByMe: row.saved_by_me,
      savedCollection: mySaveCollectionMap.get(row.id),
      repostsCount: meta?.repostsCount ?? 0,
      repostedByMe: myRepostedSet.has(row.id),
      quotedPost: meta?.quotedPostId ? quotedMap.get(meta.quotedPostId) : undefined,
      poll: pollMap.get(row.id),
      giftsReceivedStars: row.gifts_stars_total,
      comments: commentsByPost.get(row.id) || [],
      isCloud: true,
      rankScore: row.rank_score,
      campaignId: row.campaign_id ?? undefined,
      adConfig: campCfg
        ? {
            ...campCfg,
            claimedByMe: row.campaign_id ? claimedCampaignIds.has(row.campaign_id) : false,
          }
        : undefined,
    };
  });

  const lastRow = pageRows[pageRows.length - 1];
  const nextCursor =
    hasMore && lastRow ? { score: lastRow.rank_score, id: lastRow.id } : null;

  return { posts, hasMore, nextCursor };
}

export async function createCloudPost(payload: {
  activeIdentity: Identity;
  userId: string;
  text: string;
  image?: string;
  mediaUrls?: string[];
  quotedPostId?: string;
  location?: string;
}): Promise<{ post?: PostItem; error?: string }> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };

  const authorType = payload.activeIdentity.kind === 'page' ? 'page' : 'profile';
  const mediaUrls =
    payload.mediaUrls && payload.mediaUrls.length > 0
      ? payload.mediaUrls
      : payload.image
        ? [payload.image]
        : [];
  const kind = mediaUrls.length > 0 ? 'photo' : 'text';

  const { data, error } = await supabase
    .from('posts')
    .insert({
      author_type: authorType,
      author_id: payload.activeIdentity.id,
      author_user_id: payload.userId,
      kind,
      body: payload.text.trim(),
      media_urls: mediaUrls,
      quoted_post_id: payload.quotedPostId || null,
      location: payload.location || null,
    })
    .select('*')
    .single();

  if (error || !data) {
    return { error: error?.message || 'تعذر حفظ المنشور في قاعدة البيانات.' };
  }

  const moodTags: FeedMood[] = ['all', 'following'];
  if (kind === 'text') moodTags.push('text');
  if (authorType === 'page') moodTags.push('pages');

  return {
    post: {
      id: data.id,
      authorId: data.author_id,
      authorName: payload.activeIdentity.name,
      authorHandle: payload.activeIdentity.handle,
      authorAvatar: payload.activeIdentity.avatar,
      authorVerified: payload.activeIdentity.verified,
      isPage: authorType === 'page',
      pageCategory: payload.activeIdentity.category,
      kind,
      moodTags,
      location: data.location ?? undefined,
      timeAgo: 'الآن',
      text: data.body,
      image: data.media_urls[0] || undefined,
      images: data.media_urls.length > 0 ? data.media_urls : undefined,
      likes: data.likes_count,
      likedByMe: false,
      savedByMe: false,
      repostsCount: 0,
      repostedByMe: false,
      giftsReceivedStars: data.gifts_stars_total,
      comments: [],
      isCloud: true,
    },
  };
}

export async function toggleCloudPostLike(
  postId: string,
  userId: string,
  currentlyLiked: boolean
): Promise<{ error?: string }> {
  if (!supabase) return {};
  if (currentlyLiked) {
    const { error } = await supabase
      .from('post_likes')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId);
    return error ? { error: error.message } : {};
  }
  const { error } = await supabase
    .from('post_likes')
    .insert({ post_id: postId, user_id: userId });
  return error ? { error: error.message } : {};
}

export async function toggleCloudPostSave(
  postId: string,
  userId: string,
  currentlySaved: boolean
): Promise<{ error?: string }> {
  if (!supabase) return {};
  if (currentlySaved) {
    const { error } = await supabase
      .from('post_saves')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId);
    return error ? { error: error.message } : {};
  }
  const { error } = await supabase
    .from('post_saves')
    .insert({ post_id: postId, user_id: userId });
  return error ? { error: error.message } : {};
}

export async function addCloudPostComment(payload: {
  postId: string;
  authorId: string;
  authorName: string;
  body: string;
  parentCommentId?: string;
}): Promise<{ comment?: PostComment; error?: string }> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };

  const { data, error } = await supabase
    .from('comments')
    .insert({
      post_id: payload.postId,
      author_id: payload.authorId,
      body: payload.body.trim(),
      parent_comment_id: payload.parentCommentId || null,
    })
    .select('*')
    .single();

  if (error || !data) {
    return { error: error?.message || 'تعذر إضافة التعليق.' };
  }

  return {
    comment: {
      id: data.id,
      author: payload.authorName,
      text: data.body,
      timeAgo: 'الآن',
      parentId: data.parent_comment_id ?? undefined,
      replies: [],
    },
  };
}

async function resolveAuthorsMap(
  rows: { author_type: string; author_id: string }[]
): Promise<Map<string, { name: string; handle: string; avatar: string; verified: boolean }>> {
  const result = new Map<string, { name: string; handle: string; avatar: string; verified: boolean }>();
  if (!supabase || rows.length === 0) return result;

  const profileIds = Array.from(
    new Set(rows.filter((r) => r.author_type === 'profile').map((r) => r.author_id))
  );
  const pageIds = Array.from(
    new Set(rows.filter((r) => r.author_type === 'page').map((r) => r.author_id))
  );

  if (profileIds.length > 0) {
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, handle, avatar_url, verified')
      .in('id', profileIds);
    for (const p of data || []) {
      result.set(`profile:${p.id}`, {
        name: p.full_name,
        handle: p.handle,
        avatar: p.avatar_url || MEDIA.avatarAhmed,
        verified: p.verified,
      });
    }
  }

  if (pageIds.length > 0) {
    const { data } = await supabase
      .from('pages')
      .select('id, name, handle, avatar_url, verified')
      .in('id', pageIds);
    for (const pg of data || []) {
      result.set(`page:${pg.id}`, {
        name: pg.name,
        handle: pg.handle,
        avatar: pg.avatar_url || MEDIA.postDesk,
        verified: pg.verified,
      });
    }
  }

  return result;
}

export async function fetchActiveCloudStories(viewerId?: string | null): Promise<StoryItem[]> {
  if (!supabase) return [];

  const { data: storyRows } = await supabase
    .from('stories')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(20);

  if (!storyRows || storyRows.length === 0) return [];

  const authorMap = await resolveAuthorsMap(storyRows);
  const seenIds = new Set<string>();
  const likedIds = new Set<string>();

  if (viewerId) {
    const storyIds = storyRows.map((s) => s.id);
    const [{ data: viewRows }, { data: likeRows }] = await Promise.all([
      supabase.from('story_views').select('story_id').eq('viewer_id', viewerId).in('story_id', storyIds),
      supabase.from('story_likes').select('story_id').eq('user_id', viewerId).in('story_id', storyIds),
    ]);
    for (const v of viewRows || []) seenIds.add(v.story_id);
    for (const l of (likeRows || []) as { story_id: string }[]) likedIds.add(l.story_id);
  }

  return storyRows.map((s) => {
    const author = authorMap.get(`${s.author_type}:${s.author_id}`);
    const sExt = s as typeof s & { likes_count?: number; views_count?: number };
    return {
      id: s.id,
      authorUserId: s.author_user_id,
      name: author?.name || 'عضو Egygram',
      handle: author?.handle || 'egygram.user',
      avatar: author?.avatar || MEDIA.avatarAhmed,
      seen: seenIds.has(s.id),
      media: s.media_url,
      caption: s.caption,
      timeAgo: formatTimeAgo(s.created_at),
      viewsCount: sExt.views_count ?? 0,
      likesCount: sExt.likes_count ?? 0,
      likedByMe: likedIds.has(s.id),
      isCloud: true,
      expiresAt: s.expires_at,
    };
  });
}

export async function createCloudStory(payload: {
  activeIdentity: Identity;
  userId: string;
  mediaUrl: string;
  caption: string;
}): Promise<{ story?: StoryItem; error?: string }> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };

  const authorType = payload.activeIdentity.kind === 'page' ? 'page' : 'profile';
  const { data, error } = await supabase
    .from('stories')
    .insert({
      author_type: authorType,
      author_id: payload.activeIdentity.id,
      author_user_id: payload.userId,
      media_url: payload.mediaUrl,
      caption: payload.caption.trim(),
    })
    .select('*')
    .single();

  if (error || !data) {
    return { error: error?.message || 'تعذر نشر القصة على السيرفر.' };
  }

  return {
    story: {
      id: data.id,
      authorUserId: data.author_user_id,
      name: payload.activeIdentity.name,
      handle: payload.activeIdentity.handle,
      avatar: payload.activeIdentity.avatar,
      seen: false,
      media: data.media_url,
      caption: data.caption,
      timeAgo: 'الآن',
      viewsCount: 0,
      likesCount: 0,
      likedByMe: false,
      isCloud: true,
      expiresAt: data.expires_at,
    },
  };
}

export async function markCloudStoryViewed(storyId: string, viewerId: string): Promise<void> {
  if (!supabase) return;
  await supabase
    .from('story_views')
    .upsert({ story_id: storyId, viewer_id: viewerId }, { onConflict: 'story_id,viewer_id' });
}

export async function toggleCloudStoryLike(
  storyId: string,
  userId: string,
  nextLiked: boolean
): Promise<{ error?: string }> {
  if (!supabase) return {};
  if (nextLiked) {
    const { error } = await supabase
      .from('story_likes')
      .upsert({ story_id: storyId, user_id: userId }, { onConflict: 'story_id,user_id' });
    return error ? { error: error.message } : {};
  }
  const { error } = await supabase
    .from('story_likes')
    .delete()
    .eq('story_id', storyId)
    .eq('user_id', userId);
  return error ? { error: error.message } : {};
}

export async function sendCloudStoryReply(
  storyId: string,
  senderId: string,
  body: string
): Promise<{ error?: string }> {
  if (!supabase) return {};
  const clean = body.trim().slice(0, 500);
  if (!clean) return { error: 'اكتب رداً أولاً.' };
  const { error } = await supabase
    .from('story_replies')
    .insert({ story_id: storyId, sender_id: senderId, body: clean });
  return error ? { error: error.message } : {};
}

export async function deleteCloudStory(storyId: string): Promise<{ error?: string }> {
  if (!supabase) return {};
  const { error } = await supabase.from('stories').delete().eq('id', storyId);
  return error ? { error: error.message } : {};
}

export async function fetchCloudReels(viewerId?: string | null): Promise<ReelItem[]> {
  if (!supabase) return [];

  const { data: reelRows } = await supabase
    .from('reels')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(20);

  if (!reelRows || reelRows.length === 0) return [];

  const authorMap = await resolveAuthorsMap(reelRows);
  const reelIds = reelRows.map((r) => r.id);

  const likedIds = new Set<string>();
  const followedKeys = new Set<string>();

  if (viewerId) {
    const [{ data: likeRows }, { data: followRows }] = await Promise.all([
      supabase.from('reel_likes').select('reel_id').eq('user_id', viewerId).in('reel_id', reelIds),
      supabase.from('follows').select('target_type, target_id').eq('follower_id', viewerId),
    ]);
    for (const l of likeRows || []) likedIds.add(l.reel_id);
    for (const f of followRows || []) followedKeys.add(`${f.target_type}:${f.target_id}`);
  }

  const { data: commentRows } = await supabase
    .from('reel_comments')
    .select('id, reel_id, author_id, body, created_at')
    .in('reel_id', reelIds)
    .order('created_at', { ascending: true });

  const commentAuthors = Array.from(new Set((commentRows || []).map((c) => c.author_id)));
  const commentAuthorMap = new Map<string, string>();
  if (commentAuthors.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, full_name')
      .in('id', commentAuthors);
    for (const p of profiles || []) commentAuthorMap.set(p.id, p.full_name);
  }

  const commentsByReel = new Map<string, PostComment[]>();
  for (const c of commentRows || []) {
    const list = commentsByReel.get(c.reel_id) || [];
    list.push({
      id: c.id,
      author: commentAuthorMap.get(c.author_id) || 'عضو Egygram',
      text: c.body,
      timeAgo: formatTimeAgo(c.created_at),
    });
    commentsByReel.set(c.reel_id, list);
  }

  return reelRows.map((r) => {
    const author = authorMap.get(`${r.author_type}:${r.author_id}`);
    return {
      id: r.id,
      authorName: author?.name || 'مبدع Egygram',
      authorHandle: author?.handle || 'creator',
      authorAvatar: author?.avatar || MEDIA.avatarAhmed,
      verified: author?.verified ?? false,
      title: r.title,
      caption: r.caption,
      autoSubtitle: `ترجمة تلقائية: "${r.title}"`,
      image: r.poster_url,
      videoUrl: r.video_url ?? undefined,
      durationSec: r.duration_sec,
      comments: commentsByReel.get(r.id) || [],
      likes: r.likes_count,
      likedByMe: likedIds.has(r.id),
      commentsCount: r.comments_count,
      sharesCount: r.shares_count,
      viewsLabel: `${r.views_count.toLocaleString('en-US')} مشاهدة`,
      creatorRpmPct: r.creator_rpm_pct,
      following: followedKeys.has(`${r.author_type}:${r.author_id}`),
      starsEarned: r.stars_earned,
      isCloud: true,
      authorId: r.author_id,
      authorType: r.author_type === 'page' ? 'page' : 'profile',
    };
  });
}

export async function createCloudReel(payload: {
  activeIdentity: Identity;
  userId: string;
  title: string;
  caption: string;
  posterUrl: string;
  videoUrl?: string;
}): Promise<{ reel?: ReelItem; error?: string }> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };

  const authorType = payload.activeIdentity.kind === 'page' ? 'page' : 'profile';
  const { data, error } = await supabase
    .from('reels')
    .insert({
      author_type: authorType,
      author_id: payload.activeIdentity.id,
      author_user_id: payload.userId,
      title: payload.title.trim(),
      caption: payload.caption.trim(),
      poster_url: payload.posterUrl,
      video_url: payload.videoUrl || null,
      duration_sec: 20,
      creator_rpm_pct: 55,
    })
    .select('*')
    .single();

  if (error || !data) {
    return { error: error?.message || 'تعذر نشر الريلز على السيرفر.' };
  }

  return {
    reel: {
      id: data.id,
      authorName: payload.activeIdentity.name,
      authorHandle: payload.activeIdentity.handle,
      authorAvatar: payload.activeIdentity.avatar,
      verified: payload.activeIdentity.verified,
      title: data.title,
      caption: data.caption,
      autoSubtitle: `ترجمة تلقائية: "${data.title}"`,
      image: data.poster_url,
      videoUrl: data.video_url ?? undefined,
      durationSec: data.duration_sec,
      comments: [],
      likes: data.likes_count,
      likedByMe: false,
      commentsCount: data.comments_count,
      sharesCount: data.shares_count,
      viewsLabel: '1 مشاهدة',
      creatorRpmPct: data.creator_rpm_pct,
      following: true,
      starsEarned: data.stars_earned,
      isCloud: true,
      authorId: data.author_id,
      authorType,
    },
  };
}

export async function toggleCloudReelLike(
  reelId: string,
  userId: string,
  currentlyLiked: boolean
): Promise<{ error?: string }> {
  if (!supabase) return {};
  if (currentlyLiked) {
    const { error } = await supabase
      .from('reel_likes')
      .delete()
      .eq('reel_id', reelId)
      .eq('user_id', userId);
    return error ? { error: error.message } : {};
  }
  const { error } = await supabase
    .from('reel_likes')
    .insert({ reel_id: reelId, user_id: userId });
  return error ? { error: error.message } : {};
}

export async function addCloudReelComment(payload: {
  reelId: string;
  authorId: string;
  authorName: string;
  body: string;
}): Promise<{ comment?: PostComment; error?: string }> {
  if (!supabase) return { error: 'الربط السحابي غير مفعّل.' };

  const { data, error } = await supabase
    .from('reel_comments')
    .insert({
      reel_id: payload.reelId,
      author_id: payload.authorId,
      body: payload.body.trim(),
    })
    .select('*')
    .single();

  if (error || !data) {
    return { error: error?.message || 'تعذر إضافة التعليق على الريلز.' };
  }

  return {
    comment: {
      id: data.id,
      author: payload.authorName,
      text: data.body,
      timeAgo: 'الآن',
    },
  };
}

export async function fetchCloudDiscoverPeople(
  viewerId?: string | null
): Promise<DiscoverPerson[]> {
  if (!supabase) return [];

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, handle, avatar_url, verified, bio, followers_count')
    .order('created_at', { ascending: false })
    .limit(12);

  if (!profiles || profiles.length === 0) return [];

  const followedIds = new Set<string>();
  if (viewerId) {
    const { data: followRows } = await supabase
      .from('follows')
      .select('target_id')
      .eq('follower_id', viewerId)
      .eq('target_type', 'profile');
    for (const f of followRows || []) followedIds.add(f.target_id);
  }

  return profiles
    .filter((p) => p.id !== viewerId)
    .map((p) => ({
      id: p.id,
      name: p.full_name,
      handle: p.handle,
      avatar: p.avatar_url || MEDIA.avatarSara,
      verified: p.verified,
      bio: p.bio || 'عضو على منصة Egygram',
      followersLabel: `${p.followers_count.toLocaleString('en-US')} متابع`,
      following: followedIds.has(p.id),
      isCloud: true,
      targetType: 'profile',
    }));
}

export async function toggleCloudFollow(
  followerId: string,
  targetType: 'profile' | 'page',
  targetId: string,
  currentlyFollowing: boolean
): Promise<{ error?: string }> {
  if (!supabase) return {};
  if (currentlyFollowing) {
    const { error } = await supabase
      .from('follows')
      .delete()
      .eq('follower_id', followerId)
      .eq('target_type', targetType)
      .eq('target_id', targetId);
    return error ? { error: error.message } : {};
  }
  const { error } = await supabase
    .from('follows')
    .insert({ follower_id: followerId, target_type: targetType, target_id: targetId });
  return error ? { error: error.message } : {};
}
