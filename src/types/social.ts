export type AppTab = 'feed' | 'explore' | 'reels' | 'messages' | 'profile' | 'wallet';

export type FeedMood = 'all' | 'following' | 'text' | 'pages' | 'sponsored';

export interface Identity {
  id: string;
  kind: 'personal' | 'page';
  name: string;
  handle: string;
  avatar: string;
  verified: boolean;
  category?: string;
  bio: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  ownerName?: string;
}

export interface StoryItem {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  seen: boolean;
  isLiveChannel?: boolean;
  media: string;
  caption: string;
  timeAgo: string;
}

export interface PostComment {
  id: string;
  author: string;
  text: string;
  timeAgo: string;
}

export interface PostItem {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorAvatar: string;
  authorVerified: boolean;
  isPage?: boolean;
  pageCategory?: string;
  kind: 'photo' | 'text' | 'ad';
  moodTags: FeedMood[];
  location?: string;
  timeAgo: string;
  text: string;
  image?: string;
  likes: number;
  likedByMe: boolean;
  savedByMe: boolean;
  giftsReceivedStars: number;
  comments: PostComment[];
  adConfig?: {
    ctaLabel: string;
    brandDomain: string;
    viewerRewardUsd: number;
    creatorSharePct: number;
    viewerSharePct: number;
    platformSharePct: number;
    claimedByMe: boolean;
  };
}

export interface ReelItem {
  id: string;
  authorName: string;
  authorHandle: string;
  authorAvatar: string;
  verified: boolean;
  title: string;
  caption: string;
  autoSubtitle: string;
  image: string;
  likes: number;
  likedByMe: boolean;
  commentsCount: number;
  sharesCount: number;
  viewsLabel: string;
  creatorRpmPct: number;
  following: boolean;
  starsEarned: number;
}

export type ThreadKind = 'direct' | 'group' | 'channel';

export interface ChatMessage {
  id: string;
  senderName: string;
  senderRole?: string;
  isMe?: boolean;
  text: string;
  time: string;
  topic?: string;
  views?: string;
  reactions?: { label: string; count: number; reacted?: boolean }[];
  lockedStarsCost?: number;
  unlocked?: boolean;
  lockedPreviewText?: string;
  unlockedContent?: string;
  channelAd?: {
    title: string;
    cta: string;
    ownerShareNote: string;
  };
}

export interface ChatThread {
  id: string;
  kind: ThreadKind;
  title: string;
  subtitle: string;
  avatar: string;
  verified: boolean;
  unread: number;
  topics?: string[];
  messages: ChatMessage[];
}

export interface GiftItem {
  id: string;
  name: string;
  starsCost: number;
  tier: 'classic' | 'limited' | 'premium';
  remaining?: number;
  totalEdition?: number;
  accentColor: string;
}

export interface LedgerEntry {
  id: string;
  title: string;
  source: string;
  amountLabel: string;
  isPositive: boolean;
  timeAgo: string;
}
