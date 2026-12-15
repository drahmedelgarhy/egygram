export type AppTab =
  | 'feed'
  | 'explore'
  | 'reels'
  | 'messages'
  | 'notifications'
  | 'ads'
  | 'profile'
  | 'wallet'
  | 'settings';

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
  isCloud?: boolean;
  expiresAt?: string;
}

export interface PostComment {
  id: string;
  author: string;
  text: string;
  timeAgo: string;
  parentId?: string;
  replies?: PostComment[];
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
  isCloud?: boolean;
  rankScore?: number;
  campaignId?: string;
  authorUserId?: string;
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
  videoUrl?: string;
  durationSec?: number;
  comments?: PostComment[];
  adRewardUsd?: number;
  adClaimed?: boolean;
  likes: number;
  likedByMe: boolean;
  commentsCount: number;
  sharesCount: number;
  viewsLabel: string;
  creatorRpmPct: number;
  following: boolean;
  starsEarned: number;
  isCloud?: boolean;
  authorId?: string;
  authorType?: 'profile' | 'page';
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
  isCloud?: boolean;
  senderId?: string;
  topicId?: string;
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
  isCloud?: boolean;
  ownerId?: string;
  canPost?: boolean;
  isMember?: boolean;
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

export type NotificationCategory = 'social' | 'earnings' | 'pages';

export interface NotificationItem {
  id: string;
  category: NotificationCategory;
  title: string;
  detail: string;
  avatar: string;
  timeAgo: string;
  read: boolean;
  targetTab: AppTab;
  actorHandle?: string;
  isFollowingBack?: boolean;
  amountBadge?: string;
}

export type PageRole = 'owner' | 'admin' | 'editor' | 'advertiser';

export interface PageMember {
  id: string;
  pageId: string;
  name: string;
  handle: string;
  avatar: string;
  role: PageRole;
  addedAgo: string;
}

export interface AdCampaign {
  id: string;
  advertiserId: string;
  advertiserName: string;
  advertiserHandle: string;
  advertiserAvatar: string;
  title: string;
  adText: string;
  image?: string;
  brandDomain: string;
  ctaLabel: string;
  objective: 'traffic' | 'reels' | 'channel';
  audienceLocation: string;
  audienceInterest: string;
  placement: 'feed' | 'reels' | 'channels';
  budgetUsd: number;
  spentUsd: number;
  humanViews: number;
  blockedBots: number;
  viewerRewardUsd: number;
  status: 'active' | 'paused';
  createdAt: string;
  isCloud?: boolean;
  postId?: string;
}

export type PaymentProvider = 'paypal' | 'kashier';
export type PayoutRail = 'paypal' | 'kashier_wallet' | 'instapay' | 'bank_transfer';

export interface PayoutRequestItem {
  id: string;
  sourceBucket: 'viewer_usd' | 'creator_usd';
  amountUsd: number;
  payoutRail: PayoutRail;
  payoutDestination: string;
  kycStatus: 'pending_review' | 'verified' | 'rejected';
  status: 'pending' | 'approved' | 'paid' | 'rejected';
  createdAt: string;
}

export interface PaymentOrderItem {
  id: string;
  provider: PaymentProvider;
  purpose: 'stars_topup' | 'ad_credit';
  amountLabel: string;
  starsAmount: number;
  status: 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded';
  createdAt: string;
}

export interface UserSettings {
  privateAccount: boolean;
  twoFactorAuth: boolean;
  adRewardsEnabled: boolean;
  onlineStatusVisible: boolean;
  autoSubtitles: boolean;
}

export interface DiscoverPerson {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  verified: boolean;
  bio: string;
  followersLabel: string;
  following: boolean;
  isCloud?: boolean;
  targetType?: 'profile' | 'page';
}
