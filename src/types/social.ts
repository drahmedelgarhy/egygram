export type AppTab =
  | 'feed'
  | 'explore'
  | 'reels'
  | 'live'
  | 'messages'
  | 'notifications'
  | 'ads'
  | 'profile'
  | 'wallet'
  | 'settings'
  | 'admin';

export type FeedMood = 'all' | 'following' | 'text' | 'pages' | 'sponsored';

export interface SocialLinks {
  website?: string;
  instagram?: string;
  x?: string;
  youtube?: string;
  tiktok?: string;
  linkedin?: string;
  telegram?: string;
  whatsapp?: string;
}

export const SAVED_COLLECTIONS = [
  'العناصر المحفوظة',
  'تصميم وإلهام',
  'سفر ومطاعم',
  'مشاريع وأفكار',
] as const;

export interface PostPollOption {
  label: string;
  votes: number;
}

export interface PostPoll {
  id: string;
  question: string;
  options: PostPollOption[];
  votedIndex?: number;
  endsAtLabel?: string;
}

export interface QuotedPostPreview {
  id: string;
  authorName: string;
  authorHandle: string;
  authorAvatar: string;
  authorVerified: boolean;
  text: string;
  image?: string;
  timeAgo: string;
}

export interface StatusNoteItem {
  id: string;
  userId: string;
  authorName: string;
  authorHandle: string;
  authorAvatar: string;
  noteText: string;
  moodTag?: string;
  timeAgo: string;
  isMe?: boolean;
}

export interface PageShopItem {
  id: string;
  pageId: string;
  title: string;
  description: string;
  priceLabel: string;
  imageUrl?: string;
  category: string;
}

export interface WeeklyChallengeItem {
  id: string;
  title: string;
  hashtag: string;
  description: string;
  prizeGiftId: string;
  prizeLabel: string;
  entriesCount: number;
  endsLabel: string;
}

export interface Identity {
  id: string;
  kind: 'personal' | 'page';
  name: string;
  handle: string;
  avatar: string;
  coverUrl?: string;
  verified: boolean;
  category?: string;
  headline?: string;
  location?: string;
  bio: string;
  socialLinks?: SocialLinks;
  pinnedGiftId?: string;
  streakDays?: number;
  badges?: string[];
  followersCount: number;
  followingCount: number;
  postsCount: number;
  ownerName?: string;
  platformRole?: 'user' | 'moderator' | 'super_admin';
}

export interface LiveStreamItem {
  id: string;
  hostId: string;
  hostName: string;
  hostHandle: string;
  hostAvatar: string;
  hostVerified: boolean;
  title: string;
  category: string;
  coverUrl: string;
  status: 'live' | 'ended';
  viewerCount: number;
  likesCount: number;
  totalStarsEarned: number;
  startedAt: string;
  isCloud?: boolean;
}

export interface LiveMessageItem {
  id: string;
  streamId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  messageType: 'chat' | 'gift' | 'join';
  body: string;
  giftId?: string;
  giftName?: string;
  giftStars?: number;
  comboCount?: number;
  createdAt: string;
}

export interface StoryItem {
  id: string;
  authorUserId?: string;
  name: string;
  handle: string;
  avatar: string;
  seen: boolean;
  isLiveChannel?: boolean;
  media: string;
  caption: string;
  timeAgo: string;
  viewsCount?: number;
  likesCount?: number;
  likedByMe?: boolean;
  isCloud?: boolean;
  expiresAt?: string;
  sponsoredAd?: {
    deliveryTokenId: string;
    deliveryTokenSecret: string;
    campaignId: string;
    ctaLabel: string;
    destinationUrl: string;
    brandDomain: string;
  };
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
  images?: string[];
  likes: number;
  likedByMe: boolean;
  savedByMe: boolean;
  savedCollection?: string;
  repostsCount?: number;
  repostedByMe?: boolean;
  quotedPost?: QuotedPostPreview;
  poll?: PostPoll;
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
    campaignGoal?: AdObjective;
    destinationUrl?: string;
    appStoreUrl?: string;
    leadFormTitle?: string;
    leadSubmittedByMe?: boolean;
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
  repostsCount?: number;
  repostedByMe?: boolean;
  savedByMe?: boolean;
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

export interface ChannelReply {
  id: string;
  authorName: string;
  text: string;
  time: string;
}

export interface ChannelPoll {
  question: string;
  options: { label: string; votes: number }[];
  myVote?: number;
}

export interface ThreadModerator {
  name: string;
  handle: string;
  role: 'owner' | 'admin' | 'moderator';
}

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
  replies?: ChannelReply[];
  poll?: ChannelPoll;
  starLikes?: number;
  starLikedByMe?: boolean;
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

export type SlowModeSeconds = 0 | 10 | 30 | 60 | 300;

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
  // Hybrid Channel/Group Settings
  handle?: string;
  isPublic?: boolean;
  inviteCode?: string;
  category?: string;
  requiresApproval?: boolean;
  allowComments?: boolean;
  allowReactions?: boolean;
  showAdminSignature?: boolean;
  contentProtection?: boolean;
  slowModeSec?: SlowModeSeconds;
  starReactionsEnabled?: boolean;
  memberCount?: number;
  moderators?: ThreadModerator[];
}

export type NearbyRadiusMeters = 100 | 500 | 1000;

export interface NearbyPersonItem {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  verified: boolean;
  bio: string;
  areaLabel: string;
  distanceMeters: number;
  distanceBucketM: 100 | 250 | 500 | 1000;
  lastActiveLabel: string;
  angleDeg: number;
  following: boolean;
  isCloud?: boolean;
}

export interface NearbyPrivacyState {
  discoverable: boolean;
  radiusM: NearbyRadiusMeters;
  visibility: 'everyone' | 'followers_only';
  durationHours: 1 | 3 | 0; // 0 = until manually turned off
  areaLabel: string;
  lat: number | null;
  lng: number | null;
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

export type AdObjective =
  | 'conversions'
  | 'traffic'
  | 'messages'
  | 'leads'
  | 'app_installs'
  | 'awareness';

export interface AdLeadItem {
  id: string;
  campaignId: string;
  campaignTitle: string;
  leadName: string;
  leadPhone: string;
  leadEmail: string;
  leadNote: string;
  status: 'new' | 'contacted' | 'qualified' | 'archived';
  createdAt: string;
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
  objective: 'traffic' | 'reels' | 'channel' | AdObjective;
  campaignGoal?: AdObjective;
  budgetType?: 'daily' | 'lifetime';
  bidStrategy?: 'auto_lowest_cost' | 'cost_cap' | 'bid_cap';
  audienceLocation: string;
  targetCountries?: string[];
  ageRange?: string;
  genderTarget?: 'all' | 'male' | 'female';
  deviceTarget?: 'all' | 'mobile' | 'desktop';
  audienceInterest: string;
  placement: 'feed' | 'reels' | 'channels';
  placements?: string[];
  destinationUrl?: string;
  appStoreUrl?: string;
  leadFormTitle?: string;
  budgetUsd: number;
  spentUsd: number;
  humanViews: number;
  blockedBots: number;
  clicksCount?: number;
  leadsCount?: number;
  conversionsCount?: number;
  reachCount?: number;
  budgetStrategy?: 'cbo' | 'abo';
  abTestEnabled?: boolean;
  attributionSetting?: string;
  deliveryNote?: string;
  viewerRewardUsd: number;
  status: 'draft' | 'active' | 'paused' | 'error';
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
  personalizedAdsConsent?: boolean;
  adCountryCode?: string;
  adCity?: string;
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

export type ReportReason = 'threat' | 'spam' | 'scam' | 'harassment' | 'bot_fraud' | 'copyright' | 'other';

export interface ContentReportItem {
  id: string;
  reporterHandle: string;
  targetType: 'post' | 'reel' | 'comment' | 'profile' | 'page' | 'message' | 'thread' | 'ad_campaign';
  targetId: string;
  targetLabel: string;
  reason: ReportReason;
  details: string;
  status: 'open' | 'resolved' | 'dismissed';
  resolutionNote: string;
  createdAt: string;
}

export interface ReportedThreadEvidence {
  reportId: string;
  reason: string;
  details: string;
  thread: {
    id: string;
    kind: string;
    title: string;
    createdAt: string;
  };
  participants: {
    id: string;
    fullName: string;
    handle: string;
    verified: boolean;
    isSuspended: boolean;
    role: string;
  }[];
  messages: {
    id: string;
    senderId: string;
    senderName: string;
    senderHandle: string;
    body: string;
    mediaUrl?: string | null;
    topicSlug?: string | null;
    createdAt: string;
  }[];
}

export interface VerificationRequestItem {
  id: string;
  requesterId: string;
  targetType: 'profile' | 'page';
  targetId: string;
  targetName: string;
  targetHandle: string;
  category: string;
  proofNote: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewNote: string;
  createdAt: string;
}

export interface AdminAuditLogItem {
  id: string;
  actorHandle: string;
  action: string;
  targetType: string;
  targetId: string;
  createdAt: string;
}

export interface AdminCampaignRow {
  id: string;
  advertiserName: string;
  advertiserHandle: string;
  title: string;
  brandDomain: string;
  placement: string;
  campaignGoal?: AdObjective;
  budgetUsd: number;
  spentUsd: number;
  humanViews: number;
  blockedBots: number;
  clicksCount?: number;
  leadsCount?: number;
  conversionsCount?: number;
  status: 'draft' | 'pending_review' | 'active' | 'paused' | 'exhausted' | 'rejected' | 'error';
  createdAt: string;
}

export interface AdminPayoutRow {
  id: string;
  userId: string;
  userName: string;
  userHandle: string;
  sourceBucket: 'viewer_usd' | 'creator_usd';
  amountUsd: number;
  payoutRail: PayoutRail;
  payoutDestination: string;
  kycFullName: string;
  kycDocumentLast4: string;
  kycStatus: 'pending_review' | 'verified' | 'rejected';
  status: 'pending' | 'approved' | 'paid' | 'rejected';
  createdAt: string;
}

export interface AdminUserRow {
  id: string;
  fullName: string;
  handle: string;
  avatar: string;
  verified: boolean;
  platformRole: 'user' | 'moderator' | 'super_admin';
  isSuspended: boolean;
  followersCount: number;
  postsCount: number;
  starsBalance?: number;
  viewerMicroUsd?: number;
  creatorMicroUsd?: number;
  createdAt?: string;
}

export interface AdminPricingConfig {
  baseCpmMicroUsd: number;
  cpcMicroUsd: number;
  cplMicroUsd: number;
  cpiMicroUsd: number;
  viewerShareBps: number;
  creatorShareBps: number;
  autoModKeywords: string[];
  featureFlags: Record<string, boolean>;
}

export interface AdminLeadRow {
  id: string;
  campaignId: string;
  campaignTitle: string;
  leadName: string;
  leadPhone: string;
  leadEmail: string;
  status: string;
  createdAt: string;
}

export interface AdminPageRow {
  id: string;
  ownerHandle: string;
  name: string;
  handle: string;
  category: string;
  avatar: string;
  verified: boolean;
  followersCount: number;
  postsCount: number;
  createdAt: string;
}

export interface AdminPaymentOrderRow {
  id: string;
  userHandle: string;
  provider: PaymentProvider;
  purpose: 'stars_topup' | 'ad_credit';
  amountCents: number;
  currency: 'USD' | 'EGP';
  starsAmount: number;
  status: 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded';
  createdAt: string;
}

export interface AdminPostRow {
  id: string;
  authorName: string;
  authorHandle: string;
  kind: string;
  bodyPreview: string;
  mediaPreview: string;
  likesCount: number;
  commentsCount: number;
  isRemoved: boolean;
  createdAt: string;
}

export interface AdminDailyMetric {
  dayLabel: string;
  usersCount: number;
  postsCount: number;
  viewsCount: number;
  rewardCents: number;
}

export interface PlatformSettingsConfig {
  creatorSharePct: number;
  viewerSharePct: number;
  platformSharePct: number;
  starsConversionBonusPct: number;
  minPayoutCents: number;
  usdToEgpRate: number;
  maintenanceMode: boolean;
  broadcastBanner: string;
}

export interface AdminGiftCatalogRow {
  id: string;
  name: string;
  starsCost: number;
  tier: 'classic' | 'limited' | 'premium';
  totalEdition: number | null;
  remainingStock: number | null;
  accentColor: string;
}

export interface AdminSnapshot {
  treasury: {
    platformRevenueUsd: number;
    totalVerifiedViews: number;
    totalBlockedBots: number;
  };
  counts: {
    users: number;
    pages: number;
    posts: number;
    openReports: number;
    pendingPayouts: number;
    pendingVerifications: number;
    activeCampaigns: number;
    paidOrdersUsd: number;
  };
  campaigns: AdminCampaignRow[];
  payouts: AdminPayoutRow[];
  reports: ContentReportItem[];
  verifications: VerificationRequestItem[];
  auditLogs: AdminAuditLogItem[];
  recentUsers: AdminUserRow[];
  pages: AdminPageRow[];
  paymentOrders: AdminPaymentOrderRow[];
  giftCatalog: AdminGiftCatalogRow[];
  recentPosts: AdminPostRow[];
  platformSettings: PlatformSettingsConfig;
  dailyMetrics: AdminDailyMetric[];
  pricingConfig?: AdminPricingConfig;
  recentLeads?: AdminLeadRow[];
}
