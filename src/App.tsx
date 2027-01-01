import { useCallback, useEffect, useRef, useState } from 'react';
import pyramidLogo from './assets/brand/pyramid-icon.jpg?inline';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AdsLandingView } from './components/AdsLandingView';
import { AdsManagerView } from './components/AdsManagerView';
import type { SmartCampaignLaunchPayload } from './components/AdsManagerView';
import { AuthScreen } from './components/AuthScreen';
import { BrandIdentityModal } from './components/BrandIdentityModal';
import { EgygramLockup, EgygramMark } from './components/BrandLogo';
import { CreateModal } from './components/CreateModal';
import type { CreateCommunityPayload, CreateMode } from './components/CreateModal';
import { ExploreView } from './components/ExploreView';
import { FeedView } from './components/FeedView';
import { Star3D } from './components/Gift3DVisual';
import { GiftBurstOverlay } from './components/GiftBurstOverlay';
import type { ActiveGiftBurst } from './components/GiftBurstOverlay';
import { GiftModal } from './components/GiftModal';
import {
  BellIcon,
  ChartBarIcon,
  DesktopIcon,
  HomeIcon,
  LiveBroadcastIcon,
  LogOutIcon,
  MessagesIcon,
  PageFlagIcon,
  PaletteIcon,
  PhoneIcon,
  PlusSquareIcon,
  ReelsIcon,
  SearchIcon,
  SettingsIcon,
  ShieldCheckIcon,
  VerifiedBadge,
  WalletIcon,
} from './components/Icons';
import { LiveStreamsView } from './components/LiveStreamsView';
import { MessagesView } from './components/MessagesView';
import { LegalPagesView } from './components/LegalPagesView';
import type { LegalPageRoute } from './components/LegalPagesView';
import { NotificationsView } from './components/NotificationsView';
import { ProfileView } from './components/ProfileView';
import { PublicPermalinkView } from './components/PublicPermalinkView';
import { PromoteModal } from './components/PromoteModal';
import type { PromoteGoalId, PromotePackage } from './components/PromoteModal';
import { ReelsView } from './components/ReelsView';
import { SettingsView } from './components/SettingsView';
import { StoryViewerModal } from './components/StoryViewerModal';
import { WalletAdsView } from './components/WalletAdsView';
import type { StarPackId } from './components/WalletAdsView';
import {
  LEGAL_TO_PATH,
  SITE_ORIGIN,
  TAB_TO_PATH,
  isAdsManagerDedicatedHost,
  isMainEgygramProductionHost,
  parseAppLocation,
  syncDocumentSeo,
  type PublicDiscoveryRoute,
} from './lib/seo';
import { MEDIA } from './data/media';
import {
  DISCOVER_PEOPLE,
  GIFT_CATALOG,
  INITIAL_CAMPAIGNS,
  INITIAL_CHALLENGES,
  INITIAL_IDENTITIES,
  INITIAL_LEDGER,
  INITIAL_NEARBY_PEOPLE,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAGE_MEMBERS,
  INITIAL_POSTS,
  INITIAL_REELS,
  INITIAL_SHOP_ITEMS,
  INITIAL_STATUS_NOTES,
  INITIAL_STORIES,
  INITIAL_THREADS,
} from './data/mockData';
import type { ConfirmationResult } from 'firebase/auth';
import { isFirebaseConfigured } from './lib/firebase';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  fetchPublicPlatformSettings,
  reportThreadSafetyCloud,
  submitContentReport,
  submitVerificationRequest,
} from './services/adminService';
import {
  bridgeFirebaseTokenToSupabase,
  confirmPhoneOtpFirebase,
  createPhoneRecaptcha,
  resetPasswordFirebase,
  sendPhoneOtpFirebase,
  signInWithEmailFirebase,
  signInWithGoogleFirebase,
  signOutFirebase,
  signUpWithEmailFirebase,
} from './services/firebaseAuthService';
import {
  checkHandleAvailableRemote,
  deleteMyAccountCloud,
  requestPasswordReset,
  signInAccount,
  signOutAccount,
  signUpAccount,
  verifyRecoveryOtpAndUpdatePassword,
} from './services/authService';
import {
  fetchCloudNotifications,
  markAllCloudNotificationsRead,
  markCloudNotificationRead,
} from './services/notificationsService';
import {
  addCloudThreadTopic,
  createCloudCommunity,
  fetchCloudThreads,
  joinCloudThread,
  recordCloudChannelViews,
  sendCloudMessage,
  startDirectChat,
  subscribeToThreadRealtime,
  toggleCloudReaction,
  unlockCloudStarMessage,
  updateCloudThreadSettings,
} from './services/chatService';
import {
  fetchCloudNearbyPeople,
  updateMyCloudNearbyPresence,
} from './services/nearbyService';
import {
  addCloudPageMember,
  createCloudPage,
  fetchCloudWorkspace,
  removeCloudPageMember,
  updateCloudIdentity,
  updateCloudPageMemberRole,
  updateCloudSettings,
} from './services/identityService';
import {
  addCloudPostComment,
  addCloudReelComment,
  createCloudPost,
  createCloudReel,
  createCloudStory,
  deleteCloudStory,
  fetchActiveCloudStories,
  fetchCloudDiscoverPeople,
  fetchCloudReels,
  fetchRankedPostsPage,
  markCloudStoryViewed,
  sendCloudStoryReply,
  toggleCloudFollow,
  toggleCloudPostLike,
  toggleCloudPostSave,
  toggleCloudReelLike,
  toggleCloudStoryLike,
} from './services/contentService';
import type { FeedCursor } from './services/contentService';
import {
  convertCloudViewerToStars,
  createSmartCloudCampaign,
  fetchCloudFinanceData,
  fetchMyAdLeads,
  recordCloudAdView,
  sendCloudGift,
  submitCloudAdLead,
  submitCloudPayoutRequest,
  toggleCloudCampaignStatus,
} from './services/financeService';
import type { AttentionProof } from './services/financeService';
import { uploadToCloudStorage } from './services/storageService';
import type { StorageBucket } from './services/storageService';
import {
  createCloudPageShopItem,
  createCloudPoll,
  fetchActiveChallenges,
  fetchActiveStatusNotes,
  fetchCloudPageShopItems,
  recordCloudDailyCheckin,
  toggleCloudRepost,
  updateCloudSaveCollection,
  upsertCloudStatusNote,
  voteCloudPoll,
} from './services/retentionService';
import type {
  AdCampaign,
  AdLeadItem,
  AppTab,
  ChatThread,
  ContentReportItem,
  DiscoverPerson,
  FeedMood,
  GiftItem,
  Identity,
  LedgerEntry,
  NearbyPersonItem,
  NearbyPrivacyState,
  NotificationItem,
  PageMember,
  PageRole,
  PageShopItem,
  PaymentOrderItem,
  PaymentProvider,
  PayoutRail,
  PayoutRequestItem,
  PlatformSettingsConfig,
  PostComment,
  PostItem,
  ReelItem,
  ReportReason,
  StatusNoteItem,
  StoryItem,
  UserSettings,
  VerificationRequestItem,
  WeeklyChallengeItem,
} from './types/social';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const STORAGE_KEY = 'egygram_v4_super_state_v1';

function formatMicroCash(usd: number): string {
  if (usd <= 0) return '0.00';
  if (usd < 0.01) return usd.toFixed(5).replace(/0+$/, '');
  return usd.toFixed(2);
}

interface PersistedState {
  theme?: 'light' | 'dark';
  identities?: Identity[];
  activeIdentityId?: string;
  viewerUsd?: number;
  starsBalance?: number;
  notifications?: NotificationItem[];
  campaigns?: AdCampaign[];
  pageMembers?: PageMember[];
  userSettings?: UserSettings;
}

function loadSavedState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as PersistedState;
  } catch {
    return {};
  }
}

const DEFAULT_SETTINGS: UserSettings = {
  privateAccount: false,
  twoFactorAuth: true,
  adRewardsEnabled: true,
  onlineStatusVisible: true,
  autoSubtitles: true,
};

const GUEST_IDENTITY: Identity = {
  id: 'guest',
  kind: 'personal',
  name: 'عضو إيجي غرام',
  handle: 'egygram.user',
  avatar: MEDIA.avatarAhmed,
  verified: false,
  bio: '',
  followersCount: 0,
  followingCount: 0,
  postsCount: 0,
  platformRole: 'user',
};

function getInitialAppRoute() {
  if (typeof window === 'undefined') {
    return {
      tab: 'feed' as AppTab,
      legalPage: null as LegalPageRoute | null,
      exploreSubView: 'search' as 'search' | 'nearby',
      canonicalPath: '/',
    };
  }
  return parseAppLocation(window.location.pathname, window.location.hash, window.location.search);
}

export function App() {
  const isDemoMode =
    !isSupabaseConfigured ||
    (typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('demo') === '1');

  const [saved] = useState<PersistedState>(() => loadSavedState());
  const [initialRoute] = useState(() => getInitialAppRoute());

  const [legalPage, setLegalPage] = useState<LegalPageRoute | null>(initialRoute.legalPage);
  const [publicRoute, setPublicRoute] = useState<PublicDiscoveryRoute | null>(
    initialRoute.publicRoute ?? null
  );
  const [softAuthRequested, setSoftAuthRequested] = useState<boolean>(false);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(() => !isDemoMode);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => isDemoMode);
  const [deviceMode, setDeviceMode] = useState<'desktop' | 'mobile'>('desktop');
  const [theme, setTheme] = useState<'light' | 'dark'>(saved.theme || 'light');
  const [activeTab, setActiveTab] = useState<AppTab>(initialRoute.tab);
  const [feedMood, setFeedMood] = useState<FeedMood>('all');
  const [globalSearchQuery, setGlobalSearchQuery] = useState<string>('');
  const [searchFocused, setSearchFocused] = useState<boolean>(false);

  const [identities, setIdentities] = useState<Identity[]>(() =>
    isDemoMode
      ? saved.identities && saved.identities.length > 0
        ? saved.identities
        : INITIAL_IDENTITIES
      : []
  );
  const [activeIdentityId, setActiveIdentityId] = useState<string>(() =>
    isDemoMode ? saved.activeIdentityId || INITIAL_IDENTITIES[0].id : ''
  );

  const [stories, setStories] = useState<StoryItem[]>(() => (isDemoMode ? INITIAL_STORIES : []));
  const [activeStory, setActiveStory] = useState<StoryItem | null>(null);

  const [posts, setPosts] = useState<PostItem[]>(() => (isDemoMode ? INITIAL_POSTS : []));
  const [reels, setReels] = useState<ReelItem[]>(() => (isDemoMode ? INITIAL_REELS : []));
  const [activeReelIndex, setActiveReelIndex] = useState<number>(0);

  const [threads, setThreads] = useState<ChatThread[]>(() => (isDemoMode ? INITIAL_THREADS : []));
  const [activeThreadId, setActiveThreadId] = useState<string>(() =>
    isDemoMode ? INITIAL_THREADS[0].id : ''
  );

  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    isDemoMode
      ? saved.notifications && saved.notifications.length > 0
        ? saved.notifications
        : INITIAL_NOTIFICATIONS
      : []
  );
  const [pageMembers, setPageMembers] = useState<PageMember[]>(() =>
    isDemoMode
      ? saved.pageMembers && saved.pageMembers.length > 0
        ? saved.pageMembers
        : INITIAL_PAGE_MEMBERS
      : []
  );
  const [campaigns, setCampaigns] = useState<AdCampaign[]>(() =>
    isDemoMode
      ? saved.campaigns && saved.campaigns.length > 0
        ? saved.campaigns
        : INITIAL_CAMPAIGNS
      : []
  );
  const [discoverPeople, setDiscoverPeople] = useState<DiscoverPerson[]>(() =>
    isDemoMode ? DISCOVER_PEOPLE : []
  );
  const [userSettings, setUserSettings] = useState<UserSettings>(() =>
    isDemoMode ? saved.userSettings || DEFAULT_SETTINGS : DEFAULT_SETTINGS
  );

  const [cloudUserId, setCloudUserId] = useState<string | null>(null);
  const [loadingFeed, setLoadingFeed] = useState<boolean>(() => !isDemoMode);
  const [loadingMedia, setLoadingMedia] = useState<boolean>(() => !isDemoMode);
  const [loadingThreads, setLoadingThreads] = useState<boolean>(() => !isDemoMode);
  const [feedCursor, setFeedCursor] = useState<FeedCursor | null>(null);
  const [hasMoreCloudPosts, setHasMoreCloudPosts] = useState<boolean>(false);
  const [loadingMorePosts, setLoadingMorePosts] = useState<boolean>(false);
  const [threadOnlineCount, setThreadOnlineCount] = useState<number>(1);
  const [threadTypingUser, setThreadTypingUser] = useState<string | null>(null);
  const sendTypingRef = useRef<() => void>(() => {});
  const typingTimerRef = useRef<number | null>(null);
  const isCloudSession = isSupabaseConfigured && Boolean(cloudUserId);
  const showStudioTopbar =
    import.meta.env.VITE_SHOW_DEVICE_SIM === 'true' ||
    (typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('studio') === '1');

  const [viewerUsd, setViewerUsd] = useState<number>(() =>
    isDemoMode ? (typeof saved.viewerUsd === 'number' ? saved.viewerUsd : 14.8) : 0
  );
  const [creatorUsd, setCreatorUsd] = useState<number>(() => (isDemoMode ? 182.4 : 0));
  const [starsBalance, setStarsBalance] = useState<number>(() =>
    isDemoMode ? (typeof saved.starsBalance === 'number' ? saved.starsBalance : 640) : 0
  );
  const [ledger, setLedger] = useState<LedgerEntry[]>(() => (isDemoMode ? INITIAL_LEDGER : []));
  const [ownedGifts, setOwnedGifts] = useState<{ name: string; edition: string; stars: number }[]>(
    () =>
      isDemoMode
        ? [
            { name: 'تاج الملوك الذهبي (متحرك)', edition: '#042 / 500', stars: 250 },
            { name: 'قهوة القاهرة الذهبية', edition: '#118', stars: 15 },
          ]
        : []
  );
  const [giftCatalog, setGiftCatalog] = useState<GiftItem[]>(GIFT_CATALOG);
  const [adLeads, setAdLeads] = useState<AdLeadItem[]>([]);
  const [statusNotes, setStatusNotes] = useState<StatusNoteItem[]>(() =>
    isDemoMode ? INITIAL_STATUS_NOTES : []
  );
  const [exploreSubView, setExploreSubView] = useState<'search' | 'nearby'>(
    initialRoute.exploreSubView
  );
  const [adsSurface, setAdsSurface] = useState<'landing' | 'manager'>(
    initialRoute.adsSurface ?? 'manager'
  );
  const [nearbyState, setNearbyState] = useState<NearbyPrivacyState>({
    discoverable: false,
    radiusM: 500,
    visibility: 'everyone',
    durationHours: 3,
    areaLabel: 'القاهرة، مصر',
    lat: null,
    lng: null,
  });
  const [nearbyPeople, setNearbyPeople] = useState<NearbyPersonItem[]>(() =>
    isDemoMode ? INITIAL_NEARBY_PEOPLE : []
  );
  const [isLoadingGps, setIsLoadingGps] = useState<boolean>(false);
  const [shopItems, setShopItems] = useState<PageShopItem[]>(() =>
    isDemoMode ? INITIAL_SHOP_ITEMS : []
  );
  const [challenges, setChallenges] = useState<WeeklyChallengeItem[]>(() =>
    isDemoMode ? INITIAL_CHALLENGES : []
  );
  const [payoutRequests, setPayoutRequests] = useState<PayoutRequestItem[]>([]);
  const [paymentOrders, setPaymentOrders] = useState<PaymentOrderItem[]>([]);
  const [localReports, setLocalReports] = useState<ContentReportItem[]>([]);
  const [localVerifications, setLocalVerifications] = useState<VerificationRequestItem[]>([]);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettingsConfig>({
    creatorSharePct: 50,
    viewerSharePct: 15,
    platformSharePct: 35,
    starsConversionBonusPct: 20,
    minPayoutCents: 1000,
    usdToEgpRate: 50,
    maintenanceMode: false,
    broadcastBanner: '',
  });
  const phoneConfirmationRef = useRef<ConfirmationResult | null>(null);
  const returnToAdminRef = useRef<boolean>(false);

  const [brandModalOpen, setBrandModalOpen] = useState<boolean>(false);
  const [createModalState, setCreateModalState] = useState<{
    open: boolean;
    mode: CreateMode;
    initialText?: string;
  }>({
    open: false,
    mode: 'post',
  });
  const [giftModalState, setGiftModalState] = useState<{ open: boolean; targetName: string; postId?: string }>({
    open: false,
    targetName: '',
  });
  const [promoteModalState, setPromoteModalState] = useState<{
    open: boolean;
    targetTitle: string;
    targetKind: 'post' | 'reel';
  }>({
    open: false,
    targetTitle: '',
    targetKind: 'post',
  });
  const [activeGiftBurst, setActiveGiftBurst] = useState<ActiveGiftBurst | null>(null);
  const [toast, setToast] = useState<string>('');

  const activeIdentity =
    identities.find((i) => i.id === activeIdentityId) || identities[0] || GUEST_IDENTITY;
  const totalUnreadMessages = threads.reduce((acc, t) => acc + t.unread, 0);
  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;
  const existingHandles = identities.map((i) => i.handle);

  const fromPopStateRef = useRef<boolean>(false);
  const hasSyncedInitialRouteRef = useRef<boolean>(false);

  const openLegalPage = useCallback((page: LegalPageRoute) => {
    setLegalPage(page);
  }, []);

  const closeLegalPage = useCallback(() => {
    setLegalPage(null);
  }, []);

  const redirectToDedicatedAdsManagerHost = useCallback(async () => {
    if (typeof window === 'undefined') return;
    let hashBridge = '';
    if (supabase) {
      try {
        const { data } = await supabase.auth.getSession();
        if (data.session?.access_token && data.session?.refresh_token) {
          hashBridge = `#sb_at=${encodeURIComponent(
            data.session.access_token
          )}&sb_rt=${encodeURIComponent(data.session.refresh_token)}`;
        }
      } catch {
        // Proceed with unauthenticated redirect
      }
    }
    window.location.replace(`https://adsmanager.egygram.com/${hashBridge}`);
  }, []);

  const navigateToTab = useCallback(
    (tab: AppTab, subView?: 'search' | 'nearby', nextAdsSurface?: 'landing' | 'manager') => {
      const targetAdsSurface = nextAdsSurface ?? 'manager';
      if (tab === 'ads' && targetAdsSurface === 'manager' && isMainEgygramProductionHost()) {
        void redirectToDedicatedAdsManagerHost();
        return;
      }
      setLegalPage(null);
      setPublicRoute(null);
      setSoftAuthRequested(false);
      if (tab === 'explore') {
        setExploreSubView(subView ?? 'search');
      }
      if (tab === 'ads') {
        setAdsSurface(targetAdsSurface);
      }
      setActiveTab(tab);
    },
    [redirectToDedicatedAdsManagerHost]
  );

  const navigateToPublicPath = useCallback(
    (path: string) => {
      const parsed = parseAppLocation(path, '', '');
      if (
        parsed.tab === 'ads' &&
        (parsed.adsSurface ?? 'manager') === 'manager' &&
        isMainEgygramProductionHost()
      ) {
        void redirectToDedicatedAdsManagerHost();
        return;
      }
      if (typeof window !== 'undefined') {
        window.history.pushState({ path }, '', path);
      }
      if (parsed.legalPage) {
        setLegalPage(parsed.legalPage);
        setPublicRoute(null);
        setSoftAuthRequested(false);
        return;
      }
      setLegalPage(null);
      setSoftAuthRequested(false);
      setPublicRoute(parsed.publicRoute ?? null);
      if (parsed.tab === 'explore') {
        setExploreSubView(parsed.exploreSubView);
      }
      if (parsed.tab === 'ads') {
        setAdsSurface(parsed.adsSurface ?? 'manager');
      }
      setActiveTab(parsed.tab);
    },
    [redirectToDedicatedAdsManagerHost]
  );

  const hydrateCloudUser = useCallback(
    async (userId: string): Promise<boolean> => {
      const workspace = await fetchCloudWorkspace(userId);
      if (!workspace) {
        if (!isDemoMode) {
          await signOutAccount();
          setCloudUserId(null);
          setIsAuthenticated(false);
        }
        return false;
      }

      setCloudUserId(userId);
      setIdentities(workspace.identities);
      setActiveIdentityId(workspace.identities[0].id);
      setPageMembers(workspace.pageMembers);
      setUserSettings(workspace.userSettings);
      setViewerUsd(workspace.viewerUsd);
      setCreatorUsd(workspace.creatorUsd);
      setStarsBalance(workspace.starsBalance);
      if (workspace.ledger.length > 0 || !isDemoMode) {
        setLedger(workspace.ledger);
      }
      void recordCloudDailyCheckin().then((checkin) => {
        if (checkin.streakDays || checkin.badges) {
          setIdentities((prev) =>
            prev.map((idn) =>
              idn.kind === 'personal'
                ? {
                    ...idn,
                    streakDays: checkin.streakDays ?? idn.streakDays,
                    badges: checkin.badges ?? idn.badges,
                  }
                : idn
            )
          );
        }
      });
      void fetchCloudNotifications(userId).then((cloudNotifs) => {
        if (cloudNotifs.length > 0 || !isDemoMode) {
          setNotifications(cloudNotifs);
        }
      });
      setIsAuthenticated(true);
      return true;
    },
    [isDemoMode]
  );

  useEffect(() => {
    if (activeTab === 'ads' && adsSurface === 'manager' && isMainEgygramProductionHost()) {
      void redirectToDedicatedAdsManagerHost();
    }
  }, [activeTab, adsSurface, redirectToDedicatedAdsManagerHost]);

  useEffect(() => {
    if (!supabase) return;
    const sb = supabase;

    let active = true;
    const initSession = async () => {
      if (typeof window !== 'undefined' && window.location.hash.includes('sb_at=')) {
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
        const sbAt = hashParams.get('sb_at');
        const sbRt = hashParams.get('sb_rt');
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}`
        );
        if (sbAt && sbRt) {
          await sb.auth
            .setSession({ access_token: sbAt, refresh_token: sbRt })
            .catch(() => null);
        }
      }
      const { data } = await sb.auth.getSession();
      if (!active) return;
      const uid = data.session?.user?.id;
      if (uid) {
        await hydrateCloudUser(uid);
      } else if (!isDemoMode) {
        setIsAuthenticated(false);
      }
      if (active) setIsAuthChecking(false);
    };
    void initSession();

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'SIGNED_OUT') {
        setCloudUserId(null);
        if (!isDemoMode) {
          setIsAuthenticated(false);
        }
        return;
      }
      const uid = session?.user?.id;
      if (uid && (event === 'SIGNED_IN' || event === 'USER_UPDATED')) {
        void hydrateCloudUser(uid);
      }
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [hydrateCloudUser, isDemoMode]);

  // Phase 4: Load live ranked feed posts from Supabase
  useEffect(() => {
    if (!isSupabaseConfigured || (!isDemoMode && !cloudUserId)) return;
    let active = true;

    void fetchRankedPostsPage({ mood: feedMood, limit: 10 }).then((res) => {
      if (!active) return;
      if (isDemoMode) {
        const cloudIds = new Set(res.posts.map((p) => p.id));
        const fallbackPosts = INITIAL_POSTS.filter((p) => !cloudIds.has(p.id));
        setPosts([...res.posts, ...fallbackPosts]);
      } else {
        setPosts(res.posts);
      }
      setFeedCursor(res.nextCursor);
      setHasMoreCloudPosts(res.hasMore);
      setLoadingFeed(false);
    });

    return () => {
      active = false;
    };
  }, [feedMood, cloudUserId, isDemoMode]);

  // Phase 4: Load live 24h stories, reels & discover people
  useEffect(() => {
    if (!isSupabaseConfigured || (!isDemoMode && !cloudUserId)) return;
    let active = true;

    void Promise.all([
      fetchActiveCloudStories(cloudUserId),
      fetchCloudReels(cloudUserId),
      fetchCloudDiscoverPeople(cloudUserId),
    ]).then(([cloudStories, cloudReels, cloudPeople]) => {
      if (!active) return;

      if (isDemoMode) {
        if (cloudStories.length > 0) {
          const storyIds = new Set(cloudStories.map((s) => s.id));
          setStories([...cloudStories, ...INITIAL_STORIES.filter((s) => !storyIds.has(s.id))]);
        }
        if (cloudReels.length > 0) {
          const reelIds = new Set(cloudReels.map((r) => r.id));
          setReels([...cloudReels, ...INITIAL_REELS.filter((r) => !reelIds.has(r.id))]);
        }
        if (cloudPeople.length > 0) {
          const peopleIds = new Set(cloudPeople.map((p) => p.id));
          setDiscoverPeople([
            ...cloudPeople,
            ...DISCOVER_PEOPLE.filter((p) => !peopleIds.has(p.id)),
          ]);
        }
      } else {
        setStories(cloudStories);
        setReels(cloudReels);
        setDiscoverPeople(cloudPeople);
      }
      setLoadingMedia(false);
    });

    return () => {
      active = false;
    };
  }, [cloudUserId, isDemoMode]);

  // Phase 5: Load cloud threads (DMs, Topic Groups & Broadcast Channels — authenticated only)
  useEffect(() => {
    if (!isSupabaseConfigured || !cloudUserId) return;
    let active = true;

    void fetchCloudThreads(cloudUserId).then((cloudThreads) => {
      if (!active) return;
      if (isDemoMode) {
        if (cloudThreads.length > 0) {
          const cloudIds = new Set(cloudThreads.map((t) => t.id));
          setThreads([...cloudThreads, ...INITIAL_THREADS.filter((t) => !cloudIds.has(t.id))]);
        }
      } else {
        setThreads(cloudThreads);
        setActiveThreadId((prev) =>
          cloudThreads.some((t) => t.id === prev) ? prev : cloudThreads[0]?.id || ''
        );
      }
      setLoadingThreads(false);
    });

    return () => {
      active = false;
    };
  }, [cloudUserId, isDemoMode]);

  // Phase 6: Load Gift Catalog, Campaigns, Owned Gifts, Payouts & Payment Orders
  useEffect(() => {
    if (!isSupabaseConfigured || (!isDemoMode && !cloudUserId)) return;
    let active = true;

    void fetchCloudFinanceData(cloudUserId).then((fin) => {
      if (!active || !fin) return;
      if (fin.giftCatalog.length > 0) setGiftCatalog(fin.giftCatalog);
      if (isDemoMode) {
        if (fin.campaigns.length > 0) {
          const cloudIds = new Set(fin.campaigns.map((c) => c.id));
          setCampaigns([...fin.campaigns, ...INITIAL_CAMPAIGNS.filter((c) => !cloudIds.has(c.id))]);
        }
      } else {
        setCampaigns(fin.campaigns);
      }
      if (cloudUserId) {
        setOwnedGifts(fin.ownedGifts);
        setPayoutRequests(fin.payoutRequests);
        setPaymentOrders(fin.paymentOrders);
        void fetchMyAdLeads().then((leadsList) => {
          if (active) setAdLeads(leadsList);
        });
        void fetchActiveStatusNotes(cloudUserId).then((notesList) => {
          if (!active) return;
          if (isDemoMode) {
            if (notesList.length > 0) {
              setStatusNotes([
                ...notesList,
                ...INITIAL_STATUS_NOTES.filter(
                  (demoN) => !notesList.some((cN) => cN.authorHandle === demoN.authorHandle)
                ),
              ]);
            }
          } else {
            setStatusNotes(notesList);
          }
        });
      }
      void fetchCloudPageShopItems().then((shopList) => {
        if (!active) return;
        if (isDemoMode) {
          if (shopList.length > 0) {
            setShopItems([...shopList, ...INITIAL_SHOP_ITEMS]);
          }
        } else {
          setShopItems(shopList);
        }
      });
      void fetchActiveChallenges().then((chList) => {
        if (!active) return;
        if (isDemoMode) {
          if (chList.length > 0) setChallenges(chList);
        } else {
          setChallenges(chList);
        }
      });
    });

    return () => {
      active = false;
    };
  }, [cloudUserId, isDemoMode]);

  // Phase 5: Live WebSocket Realtime subscription for active cloud thread
  const activeThreadObj = threads.find((t) => t.id === activeThreadId);
  const activeThreadIsCloud = Boolean(activeThreadObj?.isCloud);
  const activeThreadKind = activeThreadObj?.kind || 'direct';
  const personalDisplayName =
    identities.find((i) => i.kind === 'personal')?.name || activeIdentity.name;

  useEffect(() => {
    if (!isCloudSession || !cloudUserId || activeTab !== 'messages' || !activeThreadIsCloud) {
      return;
    }

    let active = true;
    const sub = subscribeToThreadRealtime({
      threadId: activeThreadId,
      threadKind: activeThreadKind,
      userId: cloudUserId,
      userName: personalDisplayName,
      onMessageInsert: (incoming) => {
        if (!active) return;
        setThreads((prev) =>
          prev.map((t) => {
            if (t.id !== activeThreadId) return t;
            if (t.messages.some((m) => m.id === incoming.id)) return t;
            return { ...t, messages: [...t.messages, incoming] };
          })
        );
      },
      onReactionRefresh: () => {
        if (!active) return;
        void fetchCloudThreads(cloudUserId).then((cloudThreads) => {
          if (!active) return;
          if (isDemoMode) {
            if (cloudThreads.length === 0) return;
            const cloudIds = new Set(cloudThreads.map((t) => t.id));
            setThreads([...cloudThreads, ...INITIAL_THREADS.filter((t) => !cloudIds.has(t.id))]);
          } else {
            setThreads(cloudThreads);
          }
        });
      },
      onPresenceCount: (count) => {
        if (!active) return;
        setThreadOnlineCount(count);
      },
      onTypingUser: (name) => {
        if (!active) return;
        setThreadTypingUser(name);
        if (typingTimerRef.current) {
          window.clearTimeout(typingTimerRef.current);
        }
        typingTimerRef.current = window.setTimeout(() => {
          setThreadTypingUser(null);
        }, 2500);
      },
    });

    sendTypingRef.current = sub.sendTyping;

    return () => {
      active = false;
      sendTypingRef.current = () => {};
      if (typingTimerRef.current) {
        window.clearTimeout(typingTimerRef.current);
        typingTimerRef.current = null;
      }
      sub.unsubscribe();
    };
  }, [
    isCloudSession,
    cloudUserId,
    activeTab,
    activeThreadId,
    activeThreadIsCloud,
    activeThreadKind,
    personalDisplayName,
    isDemoMode,
  ]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.setProperty('--studio-bar-h', showStudioTopbar ? '48px' : '0px');
  }, [theme, showStudioTopbar]);

  useEffect(() => {
    const iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (iconLink) {
      iconLink.href = pyramidLogo;
    }
  }, []);

  useEffect(() => {
    try {
      const payload: PersistedState = isCloudSession
        ? { theme }
        : {
            theme,
            identities: identities.map((idn) => ({
              ...idn,
              avatar:
                idn.avatar.startsWith('data:') && idn.avatar.length > 150_000
                  ? MEDIA.avatarAhmed
                  : idn.avatar,
            })),
            activeIdentityId,
            viewerUsd,
            starsBalance,
            notifications,
            campaigns: campaigns.map((c) => ({
              ...c,
              image:
                c.image && c.image.startsWith('data:') && c.image.length > 150_000
                  ? MEDIA.postDesk
                  : c.image,
            })),
            pageMembers,
            userSettings,
          };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors in restricted browsing contexts
    }
  }, [
    isCloudSession,
    theme,
    identities,
    activeIdentityId,
    viewerUsd,
    starsBalance,
    notifications,
    campaigns,
    pageMembers,
    userSettings,
  ]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 3200);
  };

  const closeGiftBurst = useCallback(() => {
    setActiveGiftBurst(null);
  }, []);

  const triggerGiftBurst = (payload: {
    giftId?: string;
    giftName: string;
    starsCost: number;
    senderName?: string;
    targetName: string;
    combo?: number;
    isPreviewOnly?: boolean;
    liveOverlayMode?: boolean;
  }) => {
    setActiveGiftBurst((prev) => {
      const sameGiftCombo =
        prev &&
        !payload.isPreviewOnly &&
        !prev.isPreviewOnly &&
        prev.giftName === payload.giftName &&
        prev.targetName === payload.targetName;
      return {
        burstKey: Date.now() + Math.random(),
        giftId: payload.giftId,
        giftName: payload.giftName,
        starsCost: payload.starsCost,
        senderName: payload.senderName || activeIdentity.name,
        targetName: payload.targetName,
        combo: payload.combo ?? (sameGiftCombo ? prev.combo + 1 : 1),
        isPreviewOnly: payload.isPreviewOnly,
        liveOverlayMode: payload.liveOverlayMode,
      };
    });
  };

  // Auth Gate Handlers (Dual-Engine: Firebase Auth + Firestore -> Supabase Bridge)
  const finishAuthenticatedLanding = (msg: string) => {
    setSoftAuthRequested(false);
    const parsedNow =
      typeof window !== 'undefined'
        ? parseAppLocation(window.location.pathname, window.location.hash, window.location.search)
        : null;
    if (
      parsedNow?.publicRoute &&
      ['clips_hub', 'gifts_hub', 'explore_hub', 'live_hub', 'nearby_hub'].includes(
        parsedNow.publicRoute.kind
      )
    ) {
      setPublicRoute(null);
    }
    const stayOnAdmin = returnToAdminRef.current || parsedNow?.tab === 'admin';
    returnToAdminRef.current = false;
    if (stayOnAdmin) {
      setActiveTab('admin');
    } else if (parsedNow && !parsedNow.legalPage) {
      setActiveTab(parsedNow.tab);
      if (parsedNow.tab === 'explore') setExploreSubView(parsedNow.exploreSubView);
    } else {
      setActiveTab('feed');
    }
    showToast(msg);
  };

  const handleLoginCloud = async (email: string, password: string) => {
    if (isFirebaseConfigured) {
      const fbRes = await signInWithEmailFirebase(email, password);
      if (fbRes.user) {
        const bridged = await bridgeFirebaseTokenToSupabase(fbRes.user);
        if (bridged.error) return { error: bridged.error };
        if (bridged.userId) {
          await hydrateCloudUser(bridged.userId);
          finishAuthenticatedLanding(
            bridged.isFounderAdmin
              ? 'مرحباً بك يا مؤسس إيجي غرام! تم تفعيل صلاحية Super Admin.'
              : 'تم تسجيل الدخول عبر Firebase وربط حسابك السحابي بنجاح'
          );
          return {};
        }
      }
    }

    const res = await signInAccount(email, password);
    if (res.error) return { error: res.error };
    if (res.userId) {
      await hydrateCloudUser(res.userId);
      finishAuthenticatedLanding('تم تسجيل الدخول إلى حسابك السحابي بنجاح');
    }
    return {};
  };

  const handleLoginGoogle = async (): Promise<{ error?: string }> => {
    const res = await signInWithGoogleFirebase();
    if (res.error || !res.user) {
      return { error: res.error || 'تعذر تسجيل الدخول بحساب Google.' };
    }
    const bridged = await bridgeFirebaseTokenToSupabase(res.user, {
      fullName: res.user.displayName || undefined,
    });
    if (bridged.error || !bridged.userId) {
      return { error: bridged.error || 'تعذر ربط حساب Google بقاعدة البيانات.' };
    }
    await hydrateCloudUser(bridged.userId);
    finishAuthenticatedLanding(
      bridged.isFounderAdmin
        ? 'مرحباً بك! تم تسجيل الدخول بحساب Google وتفعيل صلاحية Super Admin تلقائياً.'
        : 'تم تسجيل الدخول بحساب Google بنجاح!'
    );
    return {};
  };

  const handleSendPhoneOtp = async (
    phoneNumber: string,
    recaptchaContainerId: string
  ): Promise<{ error?: string }> => {
    const verifier = createPhoneRecaptcha(recaptchaContainerId);
    if (!verifier) {
      return { error: 'Firebase Auth غير مهيأ للتحقق بالهاتف.' };
    }
    const res = await sendPhoneOtpFirebase(phoneNumber, verifier);
    if (res.error || !res.confirmation) {
      return { error: res.error || 'تعذر إرسال رمز التحقق SMS.' };
    }
    phoneConfirmationRef.current = res.confirmation;
    return {};
  };

  const handleConfirmPhoneOtp = async (
    code: string,
    fullName?: string
  ): Promise<{ error?: string }> => {
    const confirmation = phoneConfirmationRef.current;
    if (!confirmation) {
      return { error: 'يرجى طلب رمز SMS أولاً.' };
    }
    const res = await confirmPhoneOtpFirebase(confirmation, code);
    if (res.error || !res.user) {
      return { error: res.error || 'رمز التحقق غير صحيح.' };
    }
    const bridged = await bridgeFirebaseTokenToSupabase(res.user, {
      fullName: fullName || undefined,
    });
    if (bridged.error || !bridged.userId) {
      return { error: bridged.error || 'تعذر ربط رقم الهاتف بقاعدة البيانات.' };
    }
    await hydrateCloudUser(bridged.userId);
    finishAuthenticatedLanding('تم التحقق من رقم هاتفك والدخول بنجاح!');
    return {};
  };

  const handleRegisterCloud = async (payload: {
    name: string;
    handle: string;
    email: string;
    password: string;
    bio: string;
    goal: string;
  }) => {
    if (isFirebaseConfigured) {
      const fbRes = await signUpWithEmailFirebase({
        email: payload.email,
        password: payload.password,
        fullName: payload.name,
      });
      if (fbRes.error || !fbRes.user) {
        return { error: fbRes.error || 'تعذر إنشاء الحساب في Firebase.' };
      }
      const bridged = await bridgeFirebaseTokenToSupabase(fbRes.user, {
        fullName: payload.name,
        handle: payload.handle,
        bio: payload.bio,
      });
      if (bridged.error || !bridged.userId) {
        return { error: bridged.error || 'تم التسجيل في Firebase لكن تعذر ربط الملف الشخصي.' };
      }
      await hydrateCloudUser(bridged.userId);
      finishAuthenticatedLanding(`تم تسجيل حسابك @${payload.handle} ومنحك +50 ★ هدية`);
      return { needsEmailConfirmation: false };
    }

    const res = await signUpAccount({
      email: payload.email,
      password: payload.password,
      fullName: payload.name,
      handle: payload.handle,
      bio: payload.bio,
    });
    if (res.error) return { error: res.error };

    if (!res.needsEmailConfirmation && res.userId) {
      await hydrateCloudUser(res.userId);
      finishAuthenticatedLanding(`تم تسجيل حسابك @${payload.handle} ومنحك +50 ★ هدية`);
    }
    return { needsEmailConfirmation: res.needsEmailConfirmation };
  };

  const handleForgotCloud = async (email: string) => {
    if (isFirebaseConfigured) {
      const fbRes = await resetPasswordFirebase(email);
      if (!fbRes.error) return {};
    }
    return requestPasswordReset(email);
  };

  const handleSignOutToAuth = async () => {
    await signOutFirebase();
    if (isCloudSession) {
      await signOutAccount();
      setCloudUserId(null);
      if (isDemoMode) {
        setIdentities(INITIAL_IDENTITIES);
        setActiveIdentityId(INITIAL_IDENTITIES[0].id);
        setPageMembers(INITIAL_PAGE_MEMBERS);
        setUserSettings(DEFAULT_SETTINGS);
        setViewerUsd(14.8);
        setCreatorUsd(182.4);
        setStarsBalance(640);
        setLedger(INITIAL_LEDGER);
      } else {
        setIdentities([]);
        setActiveIdentityId('');
        setPageMembers([]);
        setUserSettings(DEFAULT_SETTINGS);
        setViewerUsd(0);
        setCreatorUsd(0);
        setStarsBalance(0);
        setLedger([]);
        setOwnedGifts([]);
        setPayoutRequests([]);
        setPaymentOrders([]);
        setAdLeads([]);
      }
    }
    setIsAuthenticated(false);
  };

  const handleDeleteAccount = async (): Promise<{ error?: string }> => {
    if (isCloudSession && cloudUserId) {
      const res = await deleteMyAccountCloud();
      if (res.error) {
        showToast(res.error);
        return { error: res.error };
      }
      await signOutFirebase();
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
      setCloudUserId(null);
      setIdentities([]);
      setActiveIdentityId('');
      setPageMembers([]);
      setUserSettings(DEFAULT_SETTINGS);
      setViewerUsd(0);
      setCreatorUsd(0);
      setStarsBalance(0);
      setLedger([]);
      setOwnedGifts([]);
      setPayoutRequests([]);
      setPaymentOrders([]);
      setAdLeads([]);
      setStatusNotes([]);
      setNearbyPeople([]);
      setIsAuthenticated(false);
      showToast('تم حذف حسابك وبياناتك نهائياً وإنهاء جميع الجلسات.');
      return {};
    }

    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setIsAuthenticated(false);
    showToast('تم حذف الحساب المحلي (وضع المعاينة).');
    return {};
  };

  const handleUploadMedia = async (bucket: StorageBucket, file: File): Promise<string | null> => {
    if (!isCloudSession || !cloudUserId) return null;
    const res = await uploadToCloudStorage(bucket, file, cloudUserId);
    if (res.error || !res.url) {
      showToast(res.error || 'تعذر رفع الملف إلى التخزين السحابي');
      return null;
    }
    showToast('تم رفع الملف إلى التخزين السحابي بنجاح');
    return res.url;
  };

  const handleLoginExisting = (handleOrEmail: string) => {
    const clean = handleOrEmail.toLowerCase().replace(/^@/, '');
    const matched =
      identities.find(
        (i) => i.handle.toLowerCase() === clean || i.name.toLowerCase().includes(clean)
      ) || identities[0];
    setActiveIdentityId(matched.id);
    setIsAuthenticated(true);
    setActiveTab('feed');
    showToast(`أهلاً بعودتك، ${matched.name}`);
  };

  const handleRegisterUser = ({
    name,
    handle,
    bio,
  }: {
    name: string;
    handle: string;
    bio: string;
    goal: string;
  }) => {
    const newUser: Identity = {
      id: `user-${Date.now()}`,
      kind: 'personal',
      name,
      handle,
      avatar: MEDIA.avatarAhmed,
      verified: false,
      bio,
      followersCount: 1,
      followingCount: 3,
      postsCount: 0,
    };
    setIdentities((prev) => [newUser, ...prev]);
    setActiveIdentityId(newUser.id);
    setStarsBalance((s) => s + 50);
    setLedger((prev) => [
      {
        id: `l-${Date.now()}`,
        title: `مكافأة ترحيبية لتسجيل حساب @${handle}`,
        source: 'بوابة الحسابات — Egygram',
        amountLabel: '+50 ★',
        isPositive: true,
        timeAgo: 'الآن',
      },
      ...prev,
    ]);
    setNotifications((prev) => [
      {
        id: `n-${Date.now()}`,
        category: 'earnings',
        title: `مرحباً بك في Egygram يا ${name}!`,
        detail: `تم حجز المعرّف @${handle} وإضافة 50 نجمة هدية ترحيبية إلى محفظتك.`,
        avatar: MEDIA.avatarAhmed,
        timeAgo: 'الآن',
        read: false,
        targetTab: 'wallet',
        amountBadge: '+50 ★',
      },
      ...prev,
    ]);
    setIsAuthenticated(true);
    setActiveTab('feed');
    showToast(`تم تسجيل حسابك @${handle} ومنحك +50 ★ هدية`);
  };

  // Stories & Feed Handlers
  const handleLoadMorePosts = async () => {
    if (!isSupabaseConfigured || !hasMoreCloudPosts || !feedCursor || loadingMorePosts) return;
    setLoadingMorePosts(true);
    const res = await fetchRankedPostsPage({
      mood: feedMood,
      limit: 10,
      cursor: feedCursor,
    });
    setLoadingMorePosts(false);
    setPosts((prev) => {
      const existingIds = new Set(prev.map((p) => p.id));
      const fresh = res.posts.filter((p) => !existingIds.has(p.id));
      const cloudList = prev.filter((p) => p.isCloud);
      const seedList = prev.filter((p) => !p.isCloud);
      return [...cloudList, ...fresh, ...seedList];
    });
    setFeedCursor(res.nextCursor);
    setHasMoreCloudPosts(res.hasMore);
  };

  const handleOpenStory = (story: StoryItem) => {
    setActiveStory(story);
    setStories((prev) => prev.map((s) => (s.id === story.id ? { ...s, seen: true } : s)));
    if (isCloudSession && cloudUserId && story.isCloud) {
      void markCloudStoryViewed(story.id, cloudUserId);
    }
  };

  const handleToggleStoryLike = (story: StoryItem) => {
    const nextLiked = !story.likedByMe;
    const nextCount = Math.max(0, (story.likesCount ?? 0) + (nextLiked ? 1 : -1));
    setStories((prev) =>
      prev.map((s) => (s.id === story.id ? { ...s, likedByMe: nextLiked, likesCount: nextCount } : s))
    );
    setActiveStory((curr) =>
      curr && curr.id === story.id ? { ...curr, likedByMe: nextLiked, likesCount: nextCount } : curr
    );
    if (isCloudSession && cloudUserId && story.isCloud) {
      void toggleCloudStoryLike(story.id, cloudUserId, nextLiked).then((res) => {
        if (res.error) showToast(res.error);
      });
    }
  };

  const handleSendStoryReply = async (story: StoryItem, text: string) => {
    if (isCloudSession && cloudUserId && story.isCloud) {
      const res = await sendCloudStoryReply(story.id, cloudUserId, text);
      if (res.error) {
        showToast(res.error);
        return;
      }
    }
    showToast(`تم إرسال ردك على قصة ${story.name}`);
  };

  const handleDeleteStory = async (story: StoryItem) => {
    if (isCloudSession && cloudUserId && story.isCloud) {
      const res = await deleteCloudStory(story.id);
      if (res.error) {
        showToast(res.error);
        return;
      }
    }
    setStories((prev) => prev.filter((s) => s.id !== story.id));
    setActiveStory(null);
    showToast('تم حذف القصة');
  };

  const handleToggleLikePost = (postId: string) => {
    const target = posts.find((p) => p.id === postId);
    if (!target) return;
    const prevLiked = target.likedByMe;

    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, likedByMe: !prevLiked, likes: prevLiked ? Math.max(0, p.likes - 1) : p.likes + 1 }
          : p
      )
    );

    if (isCloudSession && cloudUserId && target.isCloud) {
      void toggleCloudPostLike(postId, cloudUserId, prevLiked).then((res) => {
        if (res.error) {
          setPosts((prev) =>
            prev.map((p) =>
              p.id === postId
                ? { ...p, likedByMe: prevLiked, likes: target.likes }
                : p
            )
          );
          showToast(res.error);
        }
      });
    }
  };

  const handleToggleSavePost = (postId: string, collectionName?: string) => {
    const target = posts.find((p) => p.id === postId);
    if (!target) return;
    const prevSaved = target.savedByMe;
    const nextSaved = collectionName ? true : !prevSaved;
    const nextCol = collectionName || target.savedCollection || 'العناصر المحفوظة';

    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, savedByMe: nextSaved, savedCollection: nextCol } : p
      )
    );
    if (collectionName) {
      showToast(`تم الحفظ في مجلد "${nextCol}"`);
    }

    if (isCloudSession && cloudUserId && target.isCloud) {
      if (collectionName) {
        void updateCloudSaveCollection(postId, cloudUserId, nextCol).then((res) => {
          if (res.error) showToast(res.error);
        });
      } else {
        void toggleCloudPostSave(postId, cloudUserId, prevSaved).then((res) => {
          if (res.error) {
            setPosts((prev) =>
              prev.map((p) => (p.id === postId ? { ...p, savedByMe: prevSaved } : p))
            );
            showToast(res.error);
          }
        });
      }
    }
  };

  const handleVotePoll = async (postId: string, optionIndex: number) => {
    const target = posts.find((p) => p.id === postId);
    if (!target?.poll) return;
    const pollId = target.poll.id;
    const prevIdx = target.poll.votedIndex;

    if (prevIdx === optionIndex) return;

    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId || !p.poll) return p;
        const nextOptions = p.poll.options.map((opt, i) => ({
          ...opt,
          votes:
            i === optionIndex
              ? opt.votes + 1
              : i === prevIdx
                ? Math.max(0, opt.votes - 1)
                : opt.votes,
        }));
        return { ...p, poll: { ...p.poll, options: nextOptions, votedIndex: optionIndex } };
      })
    );

    if (isCloudSession && cloudUserId && target.isCloud) {
      const res = await voteCloudPoll(pollId, optionIndex);
      if (res.error) {
        showToast(res.error);
      } else if (res.options) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId && p.poll
              ? { ...p, poll: { ...p.poll, options: res.options!, votedIndex: res.votedIndex } }
              : p
          )
        );
      }
    }
  };

  const handleToggleRepost = (postId: string) => {
    const target = posts.find((p) => p.id === postId);
    if (!target) return;
    const prevReposted = Boolean(target.repostedByMe);
    const delta = prevReposted ? -1 : 1;

    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              repostedByMe: !prevReposted,
              repostsCount: Math.max(0, (p.repostsCount ?? 0) + delta),
            }
          : p
      )
    );
    showToast(prevReposted ? 'تم إلغاء إعادة النشر' : 'تمت إعادة نشر المنشور في خلاصة متابعيك');

    if (isCloudSession && cloudUserId && target.isCloud) {
      void toggleCloudRepost(postId, cloudUserId, prevReposted);
    }
  };

  const handleQuotePost = async (quotedTarget: PostItem, quoteText: string) => {
    const cleanQuote = quoteText.trim();
    if (!cleanQuote) return;

    if (isCloudSession && cloudUserId) {
      const res = await createCloudPost({
        activeIdentity,
        userId: cloudUserId,
        text: cleanQuote,
        quotedPostId: quotedTarget.isCloud ? quotedTarget.id : undefined,
      });
      if (res.post) {
        const hydrated: PostItem = {
          ...res.post,
          quotedPost: {
            id: quotedTarget.id,
            authorName: quotedTarget.authorName,
            authorHandle: quotedTarget.authorHandle,
            authorAvatar: quotedTarget.authorAvatar,
            authorVerified: quotedTarget.authorVerified,
            text: quotedTarget.text,
            image: quotedTarget.image,
            timeAgo: quotedTarget.timeAgo,
          },
        };
        setPosts((prev) => [hydrated, ...prev]);
        showToast('تم نشر الاقتباس (Quote Post) في الخلاصة');
        return;
      }
    }

    const localQuoted: PostItem = {
      id: `post-quote-${Date.now()}`,
      authorId: activeIdentity.id,
      authorName: activeIdentity.name,
      authorHandle: activeIdentity.handle,
      authorAvatar: activeIdentity.avatar,
      authorVerified: activeIdentity.verified,
      isPage: activeIdentity.kind === 'page',
      pageCategory: activeIdentity.category,
      kind: 'text',
      moodTags: ['all', 'following', 'text'],
      timeAgo: 'الآن',
      text: cleanQuote,
      quotedPost: {
        id: quotedTarget.id,
        authorName: quotedTarget.authorName,
        authorHandle: quotedTarget.authorHandle,
        authorAvatar: quotedTarget.authorAvatar,
        authorVerified: quotedTarget.authorVerified,
        text: quotedTarget.text,
        image: quotedTarget.image,
        timeAgo: quotedTarget.timeAgo,
      },
      likes: 1,
      likedByMe: true,
      savedByMe: false,
      repostsCount: 0,
      repostedByMe: false,
      giftsReceivedStars: 0,
      comments: [],
    };
    setPosts((prev) => [localQuoted, ...prev]);
    showToast('تم نشر الاقتباس (Quote Post) بنجاح');
  };

  const handlePublishStatusNote = async (noteText: string) => {
    const clean = noteText.trim();
    if (!clean) return;
    if (isCloudSession && cloudUserId) {
      const res = await upsertCloudStatusNote({ userId: cloudUserId, noteText: clean });
      if (res.error) {
        showToast(res.error);
        return;
      }
    }
    const newNote: StatusNoteItem = {
      id: `note-${Date.now()}`,
      userId: activeIdentity.id,
      authorName: activeIdentity.name,
      authorHandle: activeIdentity.handle,
      authorAvatar: activeIdentity.avatar,
      noteText: clean,
      timeAgo: 'الآن',
      isMe: true,
    };
    setStatusNotes((prev) => [
      newNote,
      ...prev.filter((n) => !n.isMe && n.authorHandle !== activeIdentity.handle),
    ]);
    showToast('تم نشر ملاحظتك لمدة 24 ساعة في أعلى الرسائل');
  };

  const handleAddShopItem = async (payload: {
    pageId: string;
    title: string;
    description: string;
    priceLabel: string;
    category: string;
  }) => {
    if (isCloudSession && cloudUserId) {
      const res = await createCloudPageShopItem({
        ...payload,
        imageUrl: activeIdentity.avatar,
      });
      if (res.item) {
        setShopItems((prev) => [res.item!, ...prev]);
        showToast('تم إضافة المنتج إلى متجر الصفحة على السحابة');
        return;
      }
      if (res.error) {
        showToast(res.error);
        return;
      }
    }
    const localItem: PageShopItem = {
      id: `shop-${Date.now()}`,
      ...payload,
      imageUrl: activeIdentity.avatar,
    };
    setShopItems((prev) => [localItem, ...prev]);
    showToast('تم إضافة المنتج إلى متجر الصفحة بنجاح');
  };

  const handleInquireShopItem = (item: PageShopItem, page: Identity) => {
    const existing = threads.find((t) => t.title.includes(page.name));
    const inquiryMsg = `مرحباً ${page.name}، أرغب في طلب "${item.title}" (${item.priceLabel}).`;
    if (existing) {
      setActiveThreadId(existing.id);
      setThreads((prev) =>
        prev.map((t) =>
          t.id === existing.id
            ? {
                ...t,
                messages: [
                  ...t.messages,
                  {
                    id: `m-shop-${Date.now()}`,
                    senderName: activeIdentity.name,
                    isMe: true,
                    text: inquiryMsg,
                    time: 'الآن',
                  },
                ],
              }
            : t
        )
      );
    } else {
      const newDm: ChatThread = {
        id: `th-shop-${Date.now()}`,
        kind: 'direct',
        title: page.name,
        subtitle: `متجر صفحة · @${page.handle}`,
        avatar: page.avatar,
        verified: page.verified,
        unread: 0,
        messages: [
          {
            id: `m-shop-${Date.now()}`,
            senderName: activeIdentity.name,
            isMe: true,
            text: inquiryMsg,
            time: 'الآن',
          },
        ],
      };
      setThreads((prev) => [newDm, ...prev]);
      setActiveThreadId(newDm.id);
    }
    setActiveTab('messages');
    showToast(`تم فتح محادثة مباشرة لطلب "${item.title}"`);
  };

  const handleJoinChallenge = (hashtag: string) => {
    setCreateModalState({
      open: true,
      mode: 'post',
      initialText: `${hashtag}\n`,
    });
  };

  const appendCommentToList = (
    comments: PostComment[],
    newComment: PostComment,
    parentCommentId?: string
  ): PostComment[] => {
    if (!parentCommentId) {
      return [...comments, newComment];
    }
    return comments.map((c) =>
      c.id === parentCommentId
        ? { ...c, replies: [...(c.replies || []), newComment] }
        : c
    );
  };

  const handleAddComment = async (postId: string, text: string, parentCommentId?: string) => {
    const target = posts.find((p) => p.id === postId);
    const tempId = `c-${Date.now()}`;
    const optimistic: PostComment = {
      id: tempId,
      author: activeIdentity.name,
      text,
      timeAgo: 'الآن',
      parentId: parentCommentId,
      replies: [],
    };

    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, comments: appendCommentToList(p.comments, optimistic, parentCommentId) }
          : p
      )
    );

    if (isCloudSession && cloudUserId && target?.isCloud) {
      const res = await addCloudPostComment({
        postId,
        authorId: cloudUserId,
        authorName: activeIdentity.name,
        body: text,
        parentCommentId,
      });
      if (res.error || !res.comment) {
        showToast(res.error || 'تعذر حفظ التعليق على السيرفر');
        return;
      }
      const savedComment = res.comment;
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments: p.comments.map((c) => {
                  if (c.id === tempId) return savedComment;
                  if (c.replies?.some((r) => r.id === tempId)) {
                    return {
                      ...c,
                      replies: c.replies.map((r) => (r.id === tempId ? savedComment : r)),
                    };
                  }
                  return c;
                }),
              }
            : p
        )
      );
    }
  };

  const handleClaimAdReward = async (postId: string, attentionProof?: AttentionProof) => {
    if (!userSettings.adRewardsEnabled) {
      showToast('قم بتفعيل مكافآت مشاهدة الإعلانات من الإعدادات أولاً');
      return;
    }
    const target = posts.find((p) => p.id === postId);
    if (!target?.adConfig || target.adConfig.claimedByMe) return;

    if (isCloudSession && cloudUserId && target.isCloud && target.campaignId) {
      const proof: AttentionProof = attentionProof || {
        viewDurationMs: 5500,
        viewportVisible: true,
        humanInteraction: true,
        webdriver: Boolean(navigator.webdriver),
      };
      const res = await recordCloudAdView({
        campaignId: target.campaignId,
        proof,
        hostCreatorId: target.authorUserId,
      });

      if (!res.verified) {
        if (res.reason === 'ALREADY_CLAIMED_TODAY') {
          setPosts((prev) =>
            prev.map((p) =>
              p.id === postId && p.adConfig
                ? { ...p, adConfig: { ...p.adConfig, claimedByMe: true } }
                : p
            )
          );
          return;
        }
        return;
      }

      const reward = res.rewardUsd ?? target.adConfig.viewerRewardUsd;
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId && p.adConfig
            ? { ...p, adConfig: { ...p.adConfig, claimedByMe: true } }
            : p
        )
      );
      if (typeof res.newViewerUsd === 'number') {
        setViewerUsd(res.newViewerUsd);
      } else {
        setViewerUsd((v) => +(v + reward).toFixed(6));
      }
      setLedger((prev) => [
        {
          id: `l-${Date.now()}`,
          title: `تفاعل موثّق — ${target.authorName}`,
          source: 'السجل المالي الداخلي',
          amountLabel: `+$${formatMicroCash(reward)}`,
          isPositive: true,
          timeAgo: 'الآن',
        },
        ...prev,
      ]);
      return;
    }

    const reward = target.adConfig.viewerRewardUsd;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId && p.adConfig
          ? { ...p, adConfig: { ...p.adConfig, claimedByMe: true } }
          : p
      )
    );
    setViewerUsd((v) => +(v + reward).toFixed(6));
  };

  const handleSubmitAdLead = async (
    post: PostItem,
    payload: { leadName: string; leadPhone: string; leadEmail: string; leadNote: string }
  ): Promise<boolean> => {
    const campId = post.campaignId;
    if (isCloudSession && cloudUserId && campId) {
      const res = await submitCloudAdLead({
        campaignId: campId,
        leadName: payload.leadName,
        leadPhone: payload.leadPhone,
        leadEmail: payload.leadEmail,
        leadNote: payload.leadNote,
      });
      if (!res.ok) {
        showToast(res.error || 'تعذر إرسال طلبك، حاول مجدداً');
        return false;
      }
      setAdLeads((prev) => [
        {
          id: res.leadId || `lead-${Date.now()}`,
          campaignId: campId,
          campaignTitle: post.adConfig?.leadFormTitle || post.authorName,
          leadName: payload.leadName,
          leadPhone: payload.leadPhone,
          leadEmail: payload.leadEmail,
          leadNote: payload.leadNote,
          status: 'new',
          createdAt: 'الآن',
        },
        ...prev,
      ]);
      showToast('تم إرسال بياناتك بنجاح لصاحب الإعلان!');
      return true;
    }

    setAdLeads((prev) => [
      {
        id: `lead-${Date.now()}`,
        campaignId: campId || post.id,
        campaignTitle: post.adConfig?.leadFormTitle || post.authorName,
        leadName: payload.leadName,
        leadPhone: payload.leadPhone,
        leadEmail: payload.leadEmail,
        leadNote: payload.leadNote,
        status: 'new',
        createdAt: 'الآن',
      },
      ...prev,
    ]);
    showToast('تم إرسال بياناتك في النموذج بنجاح!');
    return true;
  };

  const handleSendGift = async (giftName: string, starsCost: number, giftId?: string) => {
    if (isCloudSession && cloudUserId && giftId) {
      const targetPost = giftModalState.postId
        ? posts.find((p) => p.id === giftModalState.postId)
        : undefined;
      const res = await sendCloudGift({
        giftId,
        recipientUserId: targetPost?.authorUserId,
        postId: targetPost?.isCloud ? targetPost.id : undefined,
      });
      if (res.error) {
        showToast(res.error);
        return;
      }
      if (typeof res.newStarsBalance === 'number') {
        setStarsBalance(res.newStarsBalance);
      }
      if (giftModalState.postId) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === giftModalState.postId
              ? { ...p, giftsReceivedStars: p.giftsReceivedStars + starsCost }
              : p
          )
        );
      }
      setGiftCatalog((prev) =>
        prev.map((g) =>
          g.id === giftId && g.remaining !== undefined
            ? { ...g, remaining: Math.max(0, g.remaining - 1) }
            : g
        )
      );
      setLedger((prev) => [
        {
          id: `l-${Date.now()}`,
          title: `إرسال هدية "${giftName}" (${res.editionLabel || ''}) إلى ${giftModalState.targetName}`,
          source: 'الدفتر المالي السحابي',
          amountLabel: `-${starsCost} ★`,
          isPositive: false,
          timeAgo: 'الآن',
        },
        ...prev,
      ]);
      showToast(`تم إرسال "${giftName}" ${res.editionLabel || ''} (${starsCost} ★)`);
      triggerGiftBurst({
        giftId,
        giftName,
        starsCost,
        targetName: giftModalState.targetName,
      });
      return;
    }

    if (starsBalance < starsCost) {
      showToast('رصيد النجوم غير كافٍ، يمكنك الشحن من المحفظة');
      return;
    }
    setStarsBalance((s) => s - starsCost);
    if (giftModalState.postId) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === giftModalState.postId
            ? { ...p, giftsReceivedStars: p.giftsReceivedStars + starsCost }
            : p
        )
      );
    }
    setLedger((prev) => [
      {
        id: `l-${Date.now()}`,
        title: `إرسال هدية "${giftName}" إلى ${giftModalState.targetName}`,
        source: 'رصيد النجوم',
        amountLabel: `-${starsCost} ★`,
        isPositive: false,
        timeAgo: 'الآن',
      },
      ...prev,
    ]);
    showToast(`تم إرسال "${giftName}" (${starsCost} ★) إلى ${giftModalState.targetName}`);
    triggerGiftBurst({
      giftId,
      giftName,
      starsCost,
      targetName: giftModalState.targetName,
    });
  };

  // Creation Studio Handlers
  const handlePublishPost = async ({
    text,
    image,
    images,
    poll,
  }: {
    text: string;
    image?: string;
    images?: string[];
    poll?: { question: string; options: string[] };
  }) => {
    const mediaList = images && images.length > 0 ? images : image ? [image] : [];

    if (isCloudSession && cloudUserId) {
      const res = await createCloudPost({
        activeIdentity,
        userId: cloudUserId,
        text,
        image: mediaList[0],
        mediaUrls: mediaList,
      });
      if (res.error || !res.post) {
        showToast(res.error || 'تعذر نشر المنشور على السحابة');
        return;
      }
      let created = res.post;
      if (poll) {
        const pollRes = await createCloudPoll({
          postId: created.id,
          question: poll.question,
          options: poll.options,
        });
        if (pollRes.poll) {
          created = { ...created, poll: pollRes.poll };
        }
      }
      setPosts((prev) => [created, ...prev]);
      setIdentities((prev) =>
        prev.map((i) => (i.id === activeIdentity.id ? { ...i, postsCount: i.postsCount + 1 } : i))
      );
      setActiveTab('feed');
      setFeedMood('all');
      showToast(`تم نشر المنشور في السحابة بنجاح باسم ${activeIdentity.name}`);
      return;
    }

    const newPost: PostItem = {
      id: `post-${Date.now()}`,
      authorId: activeIdentity.id,
      authorName: activeIdentity.name,
      authorHandle: activeIdentity.handle,
      authorAvatar: activeIdentity.avatar,
      authorVerified: activeIdentity.verified,
      isPage: activeIdentity.kind === 'page',
      pageCategory: activeIdentity.category,
      kind: mediaList.length > 0 ? 'photo' : 'text',
      moodTags:
        mediaList.length > 0
          ? ['all', 'following', ...(activeIdentity.kind === 'page' ? ['pages' as const] : [])]
          : ['all', 'following', 'text'],
      timeAgo: 'الآن',
      text,
      image: mediaList[0],
      images: mediaList.length > 0 ? mediaList : undefined,
      poll: poll
        ? {
            id: `poll-${Date.now()}`,
            question: poll.question,
            options: poll.options.map((label) => ({ label, votes: 0 })),
            endsAtLabel: 'مفتوح 7 أيام',
          }
        : undefined,
      likes: 1,
      likedByMe: true,
      savedByMe: false,
      repostsCount: 0,
      giftsReceivedStars: 0,
      comments: [],
    };
    setPosts((prev) => [newPost, ...prev]);
    setActiveTab('feed');
    setFeedMood('all');
    showToast(`تم نشر المنشور بنجاح باسم ${activeIdentity.name}`);
  };

  const handlePublishReel = async ({
    title,
    caption,
    image,
    videoUrl,
  }: {
    title: string;
    caption: string;
    image: string;
    videoUrl?: string;
  }) => {
    if (isCloudSession && cloudUserId) {
      const res = await createCloudReel({
        activeIdentity,
        userId: cloudUserId,
        title,
        caption,
        posterUrl: image,
        videoUrl,
      });
      if (res.error || !res.reel) {
        showToast(res.error || 'تعذر نشر مقطع كليبس على السحابة');
        return;
      }
      const created = res.reel;
      setReels((prev) => [created, ...prev]);
      setActiveReelIndex(0);
      setActiveTab('reels');
      showToast(`تم نشر مقطع كليبس "${title}" في السحابة بنجاح`);
      return;
    }

    const newReel: ReelItem = {
      id: `reel-${Date.now()}`,
      authorName: activeIdentity.name,
      authorHandle: activeIdentity.handle,
      authorAvatar: activeIdentity.avatar,
      verified: activeIdentity.verified,
      title,
      caption,
      autoSubtitle: `ترجمة تلقائية: "${title}"`,
      image,
      videoUrl,
      durationSec: 20,
      comments: [],
      likes: 1,
      likedByMe: true,
      commentsCount: 0,
      sharesCount: 0,
      viewsLabel: '1 مشاهدة',
      creatorRpmPct: 55,
      following: true,
      starsEarned: 0,
    };
    setReels((prev) => [newReel, ...prev]);
    setActiveReelIndex(0);
    setActiveTab('reels');
    showToast(`تم نشر مقطع كليبس "${title}" بنجاح`);
  };

  const handlePublishStory = async ({ caption, media }: { caption: string; media: string }) => {
    if (isCloudSession && cloudUserId) {
      const res = await createCloudStory({
        activeIdentity,
        userId: cloudUserId,
        mediaUrl: media,
        caption,
      });
      if (res.error || !res.story) {
        showToast(res.error || 'تعذر نشر القصة على السحابة');
        return;
      }
      const created = res.story;
      setStories((prev) => [created, ...prev]);
      setActiveTab('feed');
      showToast('تم نشر قصتك في السحابة لمدة 24 ساعة');
      return;
    }

    const newStory: StoryItem = {
      id: `st-${Date.now()}`,
      name: activeIdentity.name,
      handle: activeIdentity.handle,
      avatar: activeIdentity.avatar,
      seen: false,
      media,
      caption,
      timeAgo: 'الآن',
    };
    setStories((prev) => [newStory, ...prev]);
    setActiveTab('feed');
    showToast(`تم نشر قصتك الجديدة لمدة 24 ساعة`);
  };

  const handleCreatePage = async ({
    name,
    handle,
    category,
    bio,
  }: {
    name: string;
    handle: string;
    category: string;
    bio: string;
  }) => {
    if (isCloudSession && cloudUserId) {
      const ownerIdentity = identities.find((i) => i.kind === 'personal') || activeIdentity;
      const res = await createCloudPage(
        cloudUserId,
        ownerIdentity.name,
        ownerIdentity.handle,
        ownerIdentity.avatar,
        { name, handle, category, bio }
      );
      if (res.error || !res.identity) {
        showToast(res.error || 'تعذر إنشاء الصفحة على السيرفر');
        return;
      }
      const createdPage = res.identity;
      const ownerMember = res.ownerMember;
      setIdentities((prev) => [...prev, createdPage]);
      if (ownerMember) {
        setPageMembers((prev) => [...prev, ownerMember]);
      }
      setActiveIdentityId(createdPage.id);
      setActiveTab('profile');
      showToast(`تم إنشاء صفحة "${createdPage.name}" على السحابة والتبديل إليها`);
      return;
    }

    const newPage: Identity = {
      id: `page-${Date.now()}`,
      kind: 'page',
      name,
      handle,
      avatar: MEDIA.postDesk,
      verified: true,
      category,
      ownerName: `يديرها: ${activeIdentity.name}`,
      bio,
      followersCount: 1,
      followingCount: 0,
      postsCount: 0,
    };
    setIdentities((prev) => [...prev, newPage]);
    setPageMembers((prev) => [
      ...prev,
      {
        id: `pm-${Date.now()}`,
        pageId: newPage.id,
        name: activeIdentity.name,
        handle: activeIdentity.handle,
        avatar: activeIdentity.avatar,
        role: 'owner',
        addedAgo: 'الآن',
      },
    ]);
    setActiveIdentityId(newPage.id);
    setActiveTab('profile');
    showToast(`تم إنشاء صفحة "${name}" والتبديل للنشر باسمها`);
  };

  const handleCreateCommunity = async (payload: CreateCommunityPayload) => {
    const {
      kind,
      title,
      subtitle,
      avatarUrl,
      handle,
      isPublic,
      category,
      requiresApproval,
      allowComments,
      contentProtection,
      topics,
    } = payload;

    if (isCloudSession && cloudUserId) {
      const res = await createCloudCommunity({
        ownerId: cloudUserId,
        ownerName: personalDisplayName,
        kind,
        title,
        subtitle,
        avatarUrl: avatarUrl || activeIdentity.avatar,
        handle,
        isPublic,
        category,
        requiresApproval,
        allowComments,
        contentProtection,
        topics,
      });
      if (res.error || !res.thread) {
        showToast(res.error || 'تعذر إنشاء المجتمع على السحابة');
        return;
      }
      const created = res.thread;
      setThreads((prev) => [created, ...prev]);
      setActiveThreadId(created.id);
      setActiveTab('messages');
      showToast(`تم إطلاق ${kind === 'channel' ? 'القناة' : 'المجموعة'} "${title}" وتجهيز الرابط المباشر`);
      return;
    }

    const slug = handle || `ch_${Date.now().toString(36).slice(-5)}`;
    const inviteCode = `eg_${Math.random().toString(36).slice(2, 10)}`;
    const finalTopics =
      kind === 'group' ? (topics && topics.length > 0 ? topics : ['#عام', '#أفكار']) : undefined;

    const newThread: ChatThread = {
      id: `th-${Date.now()}`,
      kind,
      title,
      subtitle,
      avatar: avatarUrl || activeIdentity.avatar,
      verified: true,
      unread: 0,
      canPost: true,
      isMember: true,
      handle: slug,
      isPublic,
      inviteCode,
      category,
      requiresApproval,
      allowComments,
      allowReactions: true,
      showAdminSignature: false,
      contentProtection,
      slowModeSec: 0,
      starReactionsEnabled: kind === 'channel',
      memberCount: 1,
      moderators: [{ name: activeIdentity.name, handle: activeIdentity.handle, role: 'owner' }],
      topics: finalTopics,
      messages: [
        {
          id: `m-${Date.now()}`,
          senderName: kind === 'channel' ? title : activeIdentity.name,
          isMe: kind === 'group',
          topic: '#عام',
          views: kind === 'channel' ? '1' : undefined,
          replies: kind === 'channel' ? [] : undefined,
          starLikes: kind === 'channel' ? 0 : undefined,
          text:
            kind === 'channel'
              ? `مرحباً بكم في قناة ${title}! ${isPublic ? `رابط القناة المباشر: #/c/${slug}` : 'قناة خاصة برابط دعوة مشفّر.'}`
              : `تم تأسيس مجموعة ${title} بنجاح! ابدأ النقاش عبر المواضيع المنظمة.`,
          time: 'الآن',
        },
      ],
    };
    setThreads((prev) => [newThread, ...prev]);
    setActiveThreadId(newThread.id);
    setActiveTab('messages');
    showToast(`تم إنشاء ${kind === 'channel' ? 'القناة' : 'المجموعة'} "${title}" وتفعيل الإعدادات`);
  };

  // v20 Clean History API URL Sync + Dynamic SEO / GEO / AEO / Breadcrumb JSON-LD
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const dedicatedAdsHost = isAdsManagerDedicatedHost();
    const currentPath = (window.location.pathname || '/').replace(/\/+$/, '') || '/';

    // Preserve standalone public permalink & knowledge paths (/about, /creators, /p/:id, /clip/:id, /page/:handle, /tag/:slug, /@handle, /c/:handle)
    const isStandalonePermalink =
      publicRoute &&
      (publicRoute.kind === 'about' ||
        publicRoute.kind === 'creators' ||
        publicRoute.kind === 'post' ||
        publicRoute.kind === 'clip' ||
        publicRoute.kind === 'page' ||
        publicRoute.kind === 'hashtag' ||
        publicRoute.kind === 'profile' ||
        publicRoute.kind === 'channel');

    if (isStandalonePermalink && !legalPage) {
      // Normalize legacy /reel/:id -> /clip/:id cleanly in address bar
      if (currentPath.toLowerCase().startsWith('/reel/') && publicRoute.identifier) {
        const cleanClipPath = `/clip/${encodeURIComponent(publicRoute.identifier)}`;
        window.history.replaceState({ path: cleanClipPath }, '', `${cleanClipPath}${window.location.search}`);
      }
      hasSyncedInitialRouteRef.current = true;
      fromPopStateRef.current = false;
      return;
    }

    const canonicalPath = legalPage
      ? LEGAL_TO_PATH[legalPage]
      : activeTab === 'explore' && exploreSubView === 'nearby'
        ? '/nearby'
        : activeTab === 'ads'
          ? adsSurface === 'landing' && !dedicatedAdsHost
            ? '/ads'
            : dedicatedAdsHost
              ? '/'
              : '/ads/manager'
          : TAB_TO_PATH[activeTab];

    syncDocumentSeo(canonicalPath === '/' && dedicatedAdsHost ? '/ads/manager' : canonicalPath);

    const search = window.location.search || '';
    const isCustomDeepPath =
      (activeTab === 'messages' && currentPath.startsWith('/c/')) ||
      (activeTab === 'profile' && currentPath.startsWith('/@'));

    if (!fromPopStateRef.current && !isCustomDeepPath) {
      const targetUrl = `${canonicalPath}${search}`;
      const needsReplace =
        !hasSyncedInitialRouteRef.current ||
        Boolean(window.location.hash) ||
        currentPath.toLowerCase() === '/reels';
      if (currentPath !== canonicalPath || Boolean(window.location.hash)) {
        if (needsReplace) {
          window.history.replaceState({ path: canonicalPath }, '', targetUrl);
        } else {
          window.history.pushState({ path: canonicalPath }, '', targetUrl);
        }
      }
    }

    hasSyncedInitialRouteRef.current = true;
    fromPopStateRef.current = false;
  }, [activeTab, adsSurface, exploreSubView, legalPage, publicRoute]);

  // Browser Back/Forward (popstate) + Legacy Hash Deep-Links (#/privacy, #/admin, #/c/, #/invite/)
  useEffect(() => {
    const applyLocationRoute = () => {
      fromPopStateRef.current = true;
      const h = window.location.hash;
      if (h.startsWith('#/invite/')) {
        const code = decodeURIComponent(h.slice(9)).trim();
        const found = threads.find((t) => t.kind !== 'direct' && t.inviteCode === code);
        if (found) {
          setLegalPage(null);
          setPublicRoute(null);
          setActiveThreadId(found.id);
          setActiveTab('messages');
        }
        return;
      }

      const parsed = parseAppLocation(window.location.pathname, h, window.location.search);
      if (parsed.legalPage) {
        setLegalPage(parsed.legalPage);
        setPublicRoute(null);
        return;
      }
      setLegalPage(null);
      setSoftAuthRequested(false);
      setPublicRoute(parsed.publicRoute ?? null);
      if (parsed.channelHandle) {
        const slug = parsed.channelHandle.toLowerCase();
        const found = threads.find(
          (t) => t.kind !== 'direct' && t.handle?.toLowerCase() === slug
        );
        if (found) setActiveThreadId(found.id);
        setActiveTab('messages');
        return;
      }
      if (parsed.tab === 'explore') {
        setExploreSubView(parsed.exploreSubView);
      }
      if (parsed.tab === 'ads') {
        setAdsSurface(parsed.adsSurface ?? 'landing');
      }
      setActiveTab(parsed.tab);
    };

    window.addEventListener('popstate', applyLocationRoute);
    window.addEventListener('hashchange', applyLocationRoute);
    return () => {
      window.removeEventListener('popstate', applyLocationRoute);
      window.removeEventListener('hashchange', applyLocationRoute);
    };
  }, [threads]);

  const handleUpdateThreadSettings = (
    threadId: string,
    patch: Partial<ChatThread> & { regenerateInvite?: boolean }
  ) => {
    const target = threads.find((t) => t.id === threadId);
    if (!target) return;
    const nextInvite = patch.regenerateInvite
      ? `eg_${Math.random().toString(36).slice(2, 10)}`
      : patch.inviteCode ?? target.inviteCode;

    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              ...patch,
              inviteCode: nextInvite,
            }
          : t
      )
    );

    if (isCloudSession && cloudUserId && target.isCloud) {
      void updateCloudThreadSettings({
        threadId,
        title: patch.title,
        description: patch.subtitle,
        category: patch.category,
        avatarUrl: patch.avatar,
        isPublic: patch.isPublic,
        handle: patch.handle,
        requiresApproval: patch.requiresApproval,
        allowComments: patch.allowComments,
        allowReactions: patch.allowReactions,
        showAdminSignature: patch.showAdminSignature,
        contentProtection: patch.contentProtection,
        slowModeSec: patch.slowModeSec,
        starReactionsEnabled: patch.starReactionsEnabled,
        regenerateInvite: patch.regenerateInvite,
      }).then((res) => {
        if (!res.ok) {
          showToast(res.error || 'تعذر حفظ إعدادات القناة على السحابة');
          return;
        }
        if (res.handle || res.inviteCode) {
          setThreads((prev) =>
            prev.map((t) =>
              t.id === threadId
                ? { ...t, handle: res.handle ?? t.handle, inviteCode: res.inviteCode ?? t.inviteCode }
                : t
            )
          );
        }
      });
    }
    showToast(
      patch.regenerateInvite ? 'تم تجديد رابط الدعوة السري بنجاح' : 'تم حفظ إعدادات وتخصيص القناة'
    );
  };

  const handleAddThreadTopic = (threadId: string, rawSlug: string) => {
    const clean = rawSlug.trim().replace(/\s+/g, '-');
    const slug = clean.startsWith('#') ? clean : `#${clean}`;
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? { ...t, topics: Array.from(new Set([...(t.topics || ['#عام']), slug])) }
          : t
      )
    );
    const target = threads.find((t) => t.id === threadId);
    if (isCloudSession && cloudUserId && target?.isCloud) {
      void addCloudThreadTopic(threadId, slug);
    }
    showToast(`تمت إضافة الموضوع ${slug}`);
  };

  const handleRemoveThreadTopic = (threadId: string, slug: string) => {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? { ...t, topics: (t.topics || []).filter((tp) => tp !== slug) }
          : t
      )
    );
  };

  const handleAddThreadModerator = (
    threadId: string,
    name: string,
    handle: string,
    role: 'admin' | 'moderator'
  ) => {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              moderators: [...(t.moderators || []), { name, handle, role }],
            }
          : t
      )
    );
    showToast(`تم تعيين ${name} كـ ${role === 'admin' ? 'مدير' : 'مشرف'}`);
  };

  const handleCopyThreadLink = (url: string, label: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(url).catch(() => {});
    }
    showToast(`تم نسخ ${label}`);
  };

  const handleOpenDirectLink = (hashPath: string) => {
    const cleanPath = hashPath.startsWith('#/') ? hashPath.slice(1) : hashPath;
    if (typeof window !== 'undefined' && cleanPath.startsWith('/c/')) {
      window.history.pushState({ path: cleanPath }, '', `${cleanPath}${window.location.search}`);
      const slug = decodeURIComponent(cleanPath.slice(3)).toLowerCase().trim();
      const found = threads.find((t) => t.kind !== 'direct' && t.handle?.toLowerCase() === slug);
      if (found) setActiveThreadId(found.id);
      setActiveTab('messages');
    } else {
      window.location.hash = hashPath;
    }
    showToast('تم فتح رابط القناة المباشر');
  };

  const handleVoteChannelPoll = (threadId: string, msgId: string, optionIdx: number) => {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              messages: t.messages.map((m) => {
                if (m.id !== msgId || !m.poll) return m;
                const prevVote = m.poll.myVote;
                const nextOptions = m.poll.options.map((opt, idx) => {
                  let v = opt.votes;
                  if (prevVote === idx) v = Math.max(0, v - 1);
                  if (optionIdx === idx) v += 1;
                  return { ...opt, votes: v };
                });
                return { ...m, poll: { ...m.poll, options: nextOptions, myVote: optionIdx } };
              }),
            }
          : t
      )
    );
  };

  const handleAddChannelReply = (threadId: string, msgId: string, replyText: string) => {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.id === msgId
                  ? {
                      ...m,
                      replies: [
                        ...(m.replies || []),
                        {
                          id: `cr-${Date.now()}`,
                          authorName: activeIdentity.name,
                          text: replyText,
                          time: 'الآن',
                        },
                      ],
                    }
                  : m
              ),
            }
          : t
      )
    );
    showToast('تم إرسال ردك');
  };

  const handleToggleChannelStarLike = (threadId: string, msgId: string) => {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.id === msgId
                  ? {
                      ...m,
                      starLikedByMe: !m.starLikedByMe,
                      starLikes: Math.max(0, (m.starLikes ?? 0) + (m.starLikedByMe ? -1 : 1)),
                    }
                  : m
              ),
            }
          : t
      )
    );
  };

  // v7 Privacy-First People Nearby Handlers
  const handleRefreshGps = (overrideState?: NearbyPrivacyState) => {
    const active = overrideState || nearbyState;
    if (!('geolocation' in navigator)) {
      showToast('تم عرض الأعضاء القريبين بالوضع التجريبي لعدم توفر GPS');
      return;
    }
    setIsLoadingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setNearbyState((prev) => ({ ...prev, lat, lng }));
        setIsLoadingGps(false);
        if (isCloudSession && cloudUserId) {
          void updateMyCloudNearbyPresence({
            discoverable: active.discoverable,
            radiusM: active.radiusM,
            visibility: active.visibility,
            lat,
            lng,
            areaLabel: active.areaLabel,
            durationHours: active.durationHours,
          }).then(() => {
            if (active.discoverable) {
              void fetchCloudNearbyPeople({ radiusM: active.radiusM, lat, lng }).then((rows) => {
                if (rows.length > 0) setNearbyPeople(rows);
              });
            }
          });
        }
        showToast('تم تحديث موقعك التقريبي وحماية إحداثياتك بنجاح');
      },
      () => {
        setIsLoadingGps(false);
        showToast('لم يتم منح إذن GPS — يعرض التطبيق النطاق التجريبي للمعاينة');
      },
      { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 }
    );
  };

  const handleUpdateNearbyState = (patch: Partial<NearbyPrivacyState>) => {
    const next: NearbyPrivacyState = { ...nearbyState, ...patch };
    setNearbyState(next);

    if (patch.discoverable === true && nearbyState.lat === null) {
      handleRefreshGps(next);
    } else if (isCloudSession && cloudUserId) {
      void updateMyCloudNearbyPresence({
        discoverable: next.discoverable,
        radiusM: next.radiusM,
        visibility: next.visibility,
        lat: next.lat,
        lng: next.lng,
        areaLabel: next.areaLabel,
        durationHours: next.durationHours,
      }).then(() => {
        if (next.discoverable) {
          void fetchCloudNearbyPeople({ radiusM: next.radiusM, lat: next.lat, lng: next.lng }).then(
            (rows) => {
              if (rows.length > 0) setNearbyPeople(rows);
            }
          );
        }
      });
    }

    if (patch.discoverable !== undefined) {
      showToast(
        patch.discoverable
          ? `أصبح ملفك ظاهراً للأشخاص القريبين ضمن ${next.radiusM >= 1000 ? '1 كم' : `${next.radiusM} م`}`
          : 'تم إخفاء ملفك عن الأشخاص القريبين فوراً'
      );
    }
  };

  const handleToggleFollowNearby = (personId: string) => {
    setNearbyPeople((prev) =>
      prev.map((p) => (p.id === personId ? { ...p, following: !p.following } : p))
    );
  };

  const handleMessageNearby = (person: NearbyPersonItem) => {
    if (isCloudSession && person.isCloud) {
      void handleStartDirectChat(person.handle);
      setActiveTab('messages');
      return;
    }
    const existing = threads.find(
      (t) => t.kind === 'direct' && t.title.toLowerCase() === person.name.toLowerCase()
    );
    if (existing) {
      setActiveThreadId(existing.id);
    } else {
      const dm: ChatThread = {
        id: `th-nb-${person.id}`,
        kind: 'direct',
        title: person.name,
        subtitle: `قريب منك · ${person.areaLabel}`,
        avatar: person.avatar,
        verified: person.verified,
        unread: 0,
        messages: [
          {
            id: `m-nb-${Date.now()}`,
            senderName: activeIdentity.name,
            isMe: true,
            text: `مرحباً ${person.name.split(' ')[0]}! رأيت ملفك في الأشخاص القريبين.`,
            time: 'الآن',
          },
        ],
      };
      setThreads((prev) => [dm, ...prev]);
      setActiveThreadId(dm.id);
    }
    setActiveTab('messages');
  };

  // Reels Interaction Handlers
  const handleAddReelComment = async (reelId: string, text: string) => {
    const target = reels.find((r) => r.id === reelId);
    const tempId = `rc-${Date.now()}`;
    setReels((prev) =>
      prev.map((r) =>
        r.id === reelId
          ? {
              ...r,
              commentsCount: r.commentsCount + 1,
              comments: [
                ...(r.comments || []),
                { id: tempId, author: activeIdentity.name, text, timeAgo: 'الآن' },
              ],
            }
          : r
      )
    );

    if (isCloudSession && cloudUserId && target?.isCloud) {
      const res = await addCloudReelComment({
        reelId,
        authorId: cloudUserId,
        authorName: activeIdentity.name,
        body: text,
      });
      if (res.error || !res.comment) {
        showToast(res.error || 'تعذر حفظ تعليق مقطع كليبس');
        return;
      }
      const saved = res.comment;
      setReels((prev) =>
        prev.map((r) =>
          r.id === reelId
            ? {
                ...r,
                comments: (r.comments || []).map((c) => (c.id === tempId ? saved : c)),
              }
            : r
        )
      );
    }
  };

  const handleToggleReelLike = (reelId: string) => {
    const target = reels.find((r) => r.id === reelId);
    if (!target) return;
    const prevLiked = target.likedByMe;

    setReels((prev) =>
      prev.map((r) =>
        r.id === reelId
          ? { ...r, likedByMe: !prevLiked, likes: prevLiked ? Math.max(0, r.likes - 1) : r.likes + 1 }
          : r
      )
    );

    if (isCloudSession && cloudUserId && target.isCloud) {
      void toggleCloudReelLike(reelId, cloudUserId, prevLiked).then((res) => {
        if (res.error) {
          setReels((prev) =>
            prev.map((r) =>
              r.id === reelId ? { ...r, likedByMe: prevLiked, likes: target.likes } : r
            )
          );
          showToast(res.error);
        }
      });
    }
  };

  const handleToggleReelFollow = (reelId: string) => {
    const target = reels.find((r) => r.id === reelId);
    if (!target) return;
    const prevFollowing = target.following;

    setReels((prev) =>
      prev.map((r) => (r.id === reelId ? { ...r, following: !prevFollowing } : r))
    );

    if (isCloudSession && cloudUserId && target.isCloud && target.authorId && target.authorType) {
      void toggleCloudFollow(cloudUserId, target.authorType, target.authorId, prevFollowing).then(
        (res) => {
          if (res.error) {
            setReels((prev) =>
              prev.map((r) => (r.id === reelId ? { ...r, following: prevFollowing } : r))
            );
            showToast(res.error);
          }
        }
      );
    }
  };

  const handleToggleReelRepost = (reelId: string) => {
    const target = reels.find((r) => r.id === reelId);
    if (!target) return;
    const prevReposted = Boolean(target.repostedByMe);
    setReels((prev) =>
      prev.map((r) =>
        r.id === reelId
          ? {
              ...r,
              repostedByMe: !prevReposted,
              repostsCount: Math.max(0, (r.repostsCount ?? 0) + (prevReposted ? -1 : 1)),
            }
          : r
      )
    );
    showToast(prevReposted ? 'تم إلغاء إعادة النشر' : 'تمت إعادة نشر مقطع كليبس');
  };

  const handleToggleReelSave = (reelId: string) => {
    const target = reels.find((r) => r.id === reelId);
    if (!target) return;
    const prevSaved = Boolean(target.savedByMe);
    setReels((prev) =>
      prev.map((r) => (r.id === reelId ? { ...r, savedByMe: !prevSaved } : r))
    );
    showToast(prevSaved ? 'تمت إزالة المقطع من المحفوظات' : 'تم حفظ مقطع كليبس في مجموعتك');
  };

  const handleToggleFollowPerson = (personId: string) => {
    const target = discoverPeople.find((p) => p.id === personId);
    if (!target) return;
    const prevFollowing = target.following;

    setDiscoverPeople((prev) =>
      prev.map((p) => (p.id === personId ? { ...p, following: !prevFollowing } : p))
    );

    if (isCloudSession && cloudUserId && target.isCloud) {
      void toggleCloudFollow(
        cloudUserId,
        target.targetType || 'profile',
        target.id,
        prevFollowing
      ).then((res) => {
        if (res.error) {
          setDiscoverPeople((prev) =>
            prev.map((p) => (p.id === personId ? { ...p, following: prevFollowing } : p))
          );
          showToast(res.error);
        }
      });
    }
  };

  const handleClaimReelReward = (reelId: string) => {
    const reel = reels.find((r) => r.id === reelId);
    if (!reel?.adRewardUsd || reel.adClaimed) return;
    const reward = reel.adRewardUsd;
    setReels((prev) =>
      prev.map((r) => (r.id === reelId ? { ...r, adClaimed: true } : r))
    );
    setViewerUsd((v) => +(v + reward).toFixed(6));
  };

  const handleShareReel = (reelTitle: string) => {
    const activeClip = reels[activeReelIndex];
    const shareUrl =
      activeClip && !activeClip.id.startsWith('reel-')
        ? `${SITE_ORIGIN}/clip/${encodeURIComponent(activeClip.id)}`
        : `${SITE_ORIGIN}/clips`;
    void navigator.clipboard?.writeText(shareUrl);
    setReels((prev) =>
      prev.map((r, i) => (i === activeReelIndex ? { ...r, sharesCount: r.sharesCount + 1 } : r))
    );
    showToast(`تم نسخ رابط كليبس "${reelTitle}"`);
  };

  // Messages Handlers
  const handleSelectThread = (id: string) => {
    setActiveThreadId(id);
    setThreadTypingUser(null);
    setThreads((prev) => prev.map((t) => (t.id === id ? { ...t, unread: 0 } : t)));
    const picked = threads.find((t) => t.id === id);
    if (isCloudSession && cloudUserId && picked?.isCloud && picked.kind === 'channel') {
      const msgIds = picked.messages.filter((m) => m.isCloud).map((m) => m.id);
      void recordCloudChannelViews(msgIds, cloudUserId);
    }
  };

  const handleStartDirectChat = async (handle: string) => {
    if (!isCloudSession || !cloudUserId) return;
    const res = await startDirectChat(handle);
    if (res.error || !res.threadId) {
      showToast(res.error || 'تعذر بدء المحادثة');
      return;
    }
    const cloudThreads = await fetchCloudThreads(cloudUserId);
    if (isDemoMode) {
      const cloudIds = new Set(cloudThreads.map((t) => t.id));
      setThreads([...cloudThreads, ...INITIAL_THREADS.filter((t) => !cloudIds.has(t.id))]);
    } else {
      setThreads(cloudThreads);
    }
    setActiveThreadId(res.threadId);
    showToast('تم فتح المحادثة المباشرة');
  };

  const handleJoinThread = async (threadId: string) => {
    const target = threads.find((t) => t.id === threadId);
    if (!isCloudSession || !cloudUserId || !target?.isCloud) return;
    const res = await joinCloudThread(threadId, cloudUserId, target.kind);
    if (res.error) {
      showToast(res.error);
      return;
    }
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              isMember: true,
              canPost: t.kind === 'group' ? true : t.canPost,
            }
          : t
      )
    );
    showToast(target.kind === 'channel' ? 'تم الاشتراك في القناة' : 'تم الانضمام للمجموعة');
  };

  const handleSendMessage = async (
    threadId: string,
    text: string,
    topic?: string,
    lockedConfig?: { starsCost: number; previewText: string; secretBody: string },
    pollConfig?: { question: string; options: string[] }
  ) => {
    const target = threads.find((t) => t.id === threadId);

    if (isCloudSession && cloudUserId && target?.isCloud) {
      const res = await sendCloudMessage({
        threadId,
        senderId: cloudUserId,
        senderName: personalDisplayName,
        threadKind: target.kind,
        text,
        topicSlug: topic,
        lockedStarsCost: lockedConfig?.starsCost,
        lockedPreviewText: lockedConfig?.previewText,
        lockedSecretBody: lockedConfig?.secretBody,
      });
      if (res.error || !res.message) {
        showToast(res.error || 'تعذر إرسال الرسالة');
        return;
      }
      const savedMsg = res.message;
      setThreads((prev) =>
        prev.map((t) => {
          if (t.id !== threadId) return t;
          if (t.messages.some((m) => m.id === savedMsg.id)) return t;
          return { ...t, messages: [...t.messages, savedMsg] };
        })
      );
      return;
    }

    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              messages: [
                ...t.messages,
                {
                  id: `m-${Date.now()}`,
                  senderName: activeIdentity.name,
                  senderRole: activeIdentity.name,
                  isMe: true,
                  topic,
                  text,
                  time: 'الآن',
                  views: target?.kind === 'channel' ? '1' : undefined,
                  reactions:
                    target?.kind === 'channel'
                      ? [{ label: 'إعجاب', count: 0 }, { label: 'مفيد', count: 0 }]
                      : undefined,
                  replies: target?.kind === 'channel' ? [] : undefined,
                  starLikes: target?.kind === 'channel' ? 0 : undefined,
                  poll: pollConfig
                    ? {
                        question: pollConfig.question,
                        options: pollConfig.options.map((label) => ({ label, votes: 0 })),
                      }
                    : undefined,
                  lockedStarsCost: lockedConfig?.starsCost,
                  unlocked: Boolean(lockedConfig),
                  lockedPreviewText: lockedConfig?.previewText,
                  unlockedContent: lockedConfig?.secretBody,
                },
              ],
            }
          : t
      )
    );
  };

  const handleToggleReaction = (threadId: string, msgId: string, label: string) => {
    const targetThread = threads.find((t) => t.id === threadId);
    const targetMsg = targetThread?.messages.find((m) => m.id === msgId);
    const prevReacted = Boolean(
      targetMsg?.reactions?.find((r) => r.label === label)?.reacted
    );

    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.id === msgId
                  ? {
                      ...m,
                      reactions: m.reactions?.map((r) =>
                        r.label === label
                          ? { ...r, reacted: !prevReacted, count: prevReacted ? Math.max(0, r.count - 1) : r.count + 1 }
                          : r
                      ),
                    }
                  : m
              ),
            }
          : t
      )
    );

    if (isCloudSession && cloudUserId && targetMsg?.isCloud) {
      void toggleCloudReaction({
        messageId: msgId,
        userId: cloudUserId,
        label,
        currentlyReacted: prevReacted,
      }).then((res) => {
        if (res.error) showToast(res.error);
      });
    }
  };

  const handleUnlockStarPost = async (threadId: string, msgId: string, cost: number) => {
    const targetThread = threads.find((t) => t.id === threadId);
    const targetMsg = targetThread?.messages.find((m) => m.id === msgId);

    if (isCloudSession && cloudUserId && targetMsg?.isCloud) {
      const res = await unlockCloudStarMessage(msgId);
      if (!res.unlocked) {
        showToast(res.error || 'تعذر فتح المحتوى الحصري');
        return;
      }
      if (typeof res.newStarsBalance === 'number') {
        setStarsBalance(res.newStarsBalance);
      }
      setThreads((prev) =>
        prev.map((t) =>
          t.id === threadId
            ? {
                ...t,
                messages: t.messages.map((m) =>
                  m.id === msgId
                    ? { ...m, unlocked: true, unlockedContent: res.content ?? m.unlockedContent }
                    : m
                ),
              }
            : t
        )
      );
      if (!res.alreadyUnlocked) {
        setLedger((prev) => [
          {
            id: `l-${Date.now()}`,
            title: `فتح محتوى حصري في ${targetThread?.title || 'القناة'}`,
            source: 'دفع ذري بالنجوم (Server)',
            amountLabel: `-${cost} ★`,
            isPositive: false,
            timeAgo: 'الآن',
          },
          ...prev,
        ]);
      }
      showToast(`تم فتح المحتوى الحصري مقابل ${cost} نجمة`);
      return;
    }

    if (starsBalance < cost) {
      showToast('رصيد النجوم غير كافٍ لفتح المحتوى');
      return;
    }
    setStarsBalance((s) => s - cost);
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              messages: t.messages.map((m) => (m.id === msgId ? { ...m, unlocked: true } : m)),
            }
          : t
      )
    );
    setLedger((prev) => [
      {
        id: `l-${Date.now()}`,
        title: 'فتح تقرير حصري في قناة الاقتصاد والتقنية',
        source: 'دفع بالنجوم',
        amountLabel: `-${cost} ★`,
        isPositive: false,
        timeAgo: 'الآن',
      },
      ...prev,
    ]);
    showToast(`تم فتح المحتوى الحصري مقابل ${cost} نجمة`);
  };

  // Wallet Handlers
  const handleConvertViewerToStars = async () => {
    if (viewerUsd < 1) return;

    if (isCloudSession && cloudUserId) {
      const res = await convertCloudViewerToStars();
      if (res.error) {
        showToast(res.error);
        return;
      }
      if (typeof res.newViewerUsd === 'number') setViewerUsd(res.newViewerUsd);
      if (typeof res.newStarsBalance === 'number') setStarsBalance(res.newStarsBalance);
      if (res.starsAdded) {
        setLedger((prev) => [
          {
            id: `l-${Date.now()}`,
            title: `تحويل أرباح تصفح إلى +${res.starsAdded} ★ (+20% بونص)`,
            source: 'الدفتر المالي السحابي',
            amountLabel: `+${res.starsAdded} ★`,
            isPositive: true,
            timeAgo: 'الآن',
          },
          ...prev,
        ]);
        showToast(`تم تحويل رصيد التصفح إلى +${res.starsAdded} نجمة بنجاح`);
      }
      return;
    }

    const bonusStars = Math.round(viewerUsd * 120);
    setStarsBalance((s) => s + bonusStars);
    setLedger((prev) => [
      {
        id: `l-${Date.now()}`,
        title: `تحويل $${viewerUsd.toFixed(2)} أرباح تصفح إلى نجوم (+20% بونص)`,
        source: 'محفظة Egygram',
        amountLabel: `+${bonusStars} ★`,
        isPositive: true,
        timeAgo: 'الآن',
      },
      ...prev,
    ]);
    setViewerUsd(0);
    showToast(`تم تحويل رصيد التصفح إلى +${bonusStars} نجمة بنجاح`);
  };

  const handleTopUpStars = async (
    _packId: StarPackId,
    amount: number,
    priceLabel: string,
    _provider: PaymentProvider
  ) => {
    if (!isDemoMode) {
      showToast(
        `شحن باقة ${amount.toLocaleString('en-US')} ★ (${priceLabel}) متاح حصراً عبر تطبيق إيجي غرام على Apple App Store و Google Play.`
      );
      return;
    }

    setStarsBalance((s) => s + amount);
    setLedger((prev) => [
      {
        id: `l-${Date.now()}`,
        title: `شحن باقة ${amount} نجمة (App Store / Google Play)`,
        source: `معاينة الشراء داخل التطبيق (${priceLabel})`,
        amountLabel: `+${amount} ★`,
        isPositive: true,
        timeAgo: 'الآن',
      },
      ...prev,
    ]);
    showToast(`تم شحن +${amount} ★ إلى رصيدك (معاينة IAP)`);
  };

  const handleConfirmPromote = (payload: {
    goal: PromoteGoalId;
    pack: PromotePackage;
    targetTitle: string;
    targetKind: 'post' | 'reel';
  }) => {
    if (!isDemoMode) {
      showToast(
        `ترويج ${payload.targetKind === 'reel' ? 'الفيديو' : 'المنشور'} (${payload.pack.priceUsdLabel} — ${payload.pack.estViewsLabel}) يتم الدفع له حصراً عبر Apple App Store و Google Play داخل تطبيق إيجي غرام.`
      );
      return;
    }

    showToast(
      `تمت معاينة ترويج "${payload.targetTitle.slice(0, 28)}" بباقة ${payload.pack.priceUsdLabel} (${payload.pack.estViewsLabel})`
    );
  };

  const handleAcquireGift = async (giftName: string, starsCost: number, giftId?: string) => {
    if (isCloudSession && cloudUserId && giftId) {
      const res = await sendCloudGift({ giftId });
      if (res.error) {
        showToast(res.error);
        return;
      }
      if (typeof res.newStarsBalance === 'number') setStarsBalance(res.newStarsBalance);
      const edition = res.editionLabel || '#001';
      setOwnedGifts((prev) => [{ name: giftName, edition, stars: starsCost }, ...prev]);
      setGiftCatalog((prev) =>
        prev.map((g) =>
          g.id === giftId && g.remaining !== undefined
            ? { ...g, remaining: Math.max(0, g.remaining - 1) }
            : g
        )
      );
      setLedger((prev) => [
        {
          id: `l-${Date.now()}`,
          title: `اقتناء هدية "${giftName}" (${edition})`,
          source: 'الدفتر المالي السحابي',
          amountLabel: `-${starsCost} ★`,
          isPositive: false,
          timeAgo: 'الآن',
        },
        ...prev,
      ]);
      showToast(`تمت إضافة "${giftName}" ${edition} إلى مقتنياتك`);
      triggerGiftBurst({
        giftId,
        giftName,
        starsCost,
        targetName: activeIdentity.name,
      });
      return;
    }

    if (starsBalance < starsCost) {
      showToast('رصيد النجوم غير كافٍ');
      return;
    }
    setStarsBalance((s) => s - starsCost);
    setOwnedGifts((prev) => [
      { name: giftName, edition: `#0${Math.floor(12 + Math.random() * 79)}`, stars: starsCost },
      ...prev,
    ]);
    setLedger((prev) => [
      {
        id: `l-${Date.now()}`,
        title: `اقتناء هدية "${giftName}"`,
        source: 'مقتنيات البروفايل',
        amountLabel: `-${starsCost} ★`,
        isPositive: false,
        timeAgo: 'الآن',
      },
      ...prev,
    ]);
    showToast(`تمت إضافة "${giftName}" إلى مقتنيات ملفك الشخصي`);
    triggerGiftBurst({
      giftId,
      giftName,
      starsCost,
      targetName: activeIdentity.name,
    });
  };

  const handleSubmitPayout = async (payload: {
    sourceBucket: 'viewer_usd' | 'creator_usd';
    amountUsd: number;
    payoutRail: PayoutRail;
    payoutDestination: string;
    kycFullName: string;
    kycDocumentLast4: string;
  }) => {
    if (isCloudSession && cloudUserId) {
      const res = await submitCloudPayoutRequest(payload);
      if (res.error || !res.payoutId) {
        showToast(res.error || 'تعذر تسجيل طلب السحب');
        return;
      }
      if (typeof res.newBalanceUsd === 'number') {
        if (payload.sourceBucket === 'viewer_usd') setViewerUsd(res.newBalanceUsd);
        else setCreatorUsd(res.newBalanceUsd);
      }
      setPayoutRequests((prev) => [
        {
          id: res.payoutId!,
          sourceBucket: payload.sourceBucket,
          amountUsd: payload.amountUsd,
          payoutRail: payload.payoutRail,
          payoutDestination: payload.payoutDestination,
          kycStatus: 'pending_review',
          status: 'pending',
          createdAt: 'الآن',
        },
        ...prev,
      ]);
      setLedger((prev) => [
        {
          id: `l-${Date.now()}`,
          title: `طلب سحب $${payload.amountUsd.toFixed(2)} (${payload.payoutRail})`,
          source: 'مراجعة KYC',
          amountLabel: `-$${payload.amountUsd.toFixed(2)}`,
          isPositive: false,
          timeAgo: 'الآن',
        },
        ...prev,
      ]);
      showToast('تم إرسال طلب السحب وتوثيق الهوية للمراجعة بنجاح');
      return;
    }

    const avail = payload.sourceBucket === 'viewer_usd' ? viewerUsd : creatorUsd;
    if (avail < payload.amountUsd) {
      showToast('الرصيد المتاح غير كافٍ');
      return;
    }
    if (payload.sourceBucket === 'viewer_usd') {
      setViewerUsd((v) => +(v - payload.amountUsd).toFixed(2));
    } else {
      setCreatorUsd((v) => +(v - payload.amountUsd).toFixed(2));
    }
    setPayoutRequests((prev) => [
      {
        id: `pay-${Date.now()}`,
        sourceBucket: payload.sourceBucket,
        amountUsd: payload.amountUsd,
        payoutRail: payload.payoutRail,
        payoutDestination: payload.payoutDestination,
        kycStatus: 'pending_review',
        status: 'pending',
        createdAt: 'الآن',
      },
      ...prev,
    ]);
    showToast('تم تسجيل طلب السحب التجريبي (وضع المعاينة)');
  };

  // Phase 7: Capture PWA beforeinstallprompt cleanly
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    if (isSupabaseConfigured) {
      void fetchPublicPlatformSettings().then((cfg) => {
        if (cfg) setPlatformSettings(cfg);
      });
    }
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const handleInstallPwa = async () => {
    if (!deferredInstallPrompt) return;
    await deferredInstallPrompt.prompt();
    const choice = await deferredInstallPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      showToast('تم تثبيت تطبيق Egygram بنجاح!');
    }
    setDeferredInstallPrompt(null);
  };

  const handleReportPost = async (
    post: PostItem,
    reason: ReportReason,
    details: string
  ) => {
    if (isCloudSession && cloudUserId) {
      const res = await submitContentReport({
        reporterId: cloudUserId,
        targetType: 'post',
        targetId: post.id,
        targetLabel: `${post.authorName}: ${post.text.slice(0, 60)}`,
        reason,
        details,
      });
      if (res.error) {
        showToast(res.error);
        return;
      }
      showToast('تم إرسال البلاغ لفريق الإشراف لمراجعته');
      return;
    }

    setLocalReports((prev) => [
      {
        id: `rep-${Date.now()}`,
        reporterHandle: activeIdentity.handle,
        targetType: 'post',
        targetId: post.id,
        targetLabel: `${post.authorName}: ${post.text.slice(0, 60)}`,
        reason,
        details,
        status: 'open',
        resolutionNote: '',
        createdAt: 'الآن',
      },
      ...prev,
    ]);
    showToast('تم تسجيل البلاغ في لوحة الإشراف المحلية');
  };

  const handleRequestVerification = async (category: string, proofNote: string) => {
    if (isCloudSession && cloudUserId) {
      const res = await submitVerificationRequest({
        requesterId: cloudUserId,
        targetType: activeIdentity.kind === 'page' ? 'page' : 'profile',
        targetId: activeIdentity.id,
        targetName: activeIdentity.name,
        targetHandle: activeIdentity.handle,
        category,
        proofNote,
      });
      if (res.error) {
        showToast(res.error);
        return;
      }
      showToast('تم إرسال طلب التوثيق الأزرق للإدارة للمراجعة');
      return;
    }

    setLocalVerifications((prev) => [
      {
        id: `ver-${Date.now()}`,
        requesterId: activeIdentity.id,
        targetType: activeIdentity.kind === 'page' ? 'page' : 'profile',
        targetId: activeIdentity.id,
        targetName: activeIdentity.name,
        targetHandle: activeIdentity.handle,
        category,
        proofNote,
        status: 'pending',
        reviewNote: '',
        createdAt: 'الآن',
      },
      ...prev,
    ]);
    showToast('تم تقديم طلب التوثيق في وضع المعاينة (راجعه من لوحة الإدارة)');
  };

  // Notifications Handlers
  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    if (isCloudSession && cloudUserId) {
      void markAllCloudNotificationsRead(cloudUserId);
    }
    showToast('تم تحديد جميع الإشعارات كمقروءة');
  };

  const handleSelectNotification = (notif: NotificationItem) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n))
    );
    if (isCloudSession) {
      void markCloudNotificationRead(notif.id);
    }
    setActiveTab(notif.targetTab);
  };

  const handleToggleFollowBack = (notifId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, isFollowingBack: !n.isFollowingBack, read: true } : n))
    );
  };

  // Ads Manager Handlers
  const handleLaunchCampaign = async (payload: SmartCampaignLaunchPayload): Promise<string | null> => {
    if (isCloudSession && cloudUserId) {
      const advIdentity = identities.find((i) => i.id === payload.advertiserId);
      const res = await createSmartCloudCampaign({
        advertiserType: advIdentity?.kind === 'personal' ? 'profile' : 'page',
        advertiserId: payload.advertiserId,
        advertiserName: payload.advertiserName,
        advertiserHandle: payload.advertiserHandle,
        advertiserAvatar: payload.advertiserAvatar,
        title: payload.title,
        adText: payload.adText,
        imageUrl: payload.image,
        brandDomain: payload.brandDomain,
        ctaLabel: payload.ctaLabel,
        campaignGoal: payload.campaignGoal,
        budgetType: payload.budgetType,
        budgetUsd: payload.budgetUsd,
        targetCountries: payload.targetCountries,
        ageRange: payload.ageRange,
        genderTarget: payload.genderTarget,
        deviceTarget: payload.deviceTarget,
        audienceInterest: payload.audienceInterest,
        placements: payload.placements,
        destinationUrl: payload.destinationUrl,
        appStoreUrl: payload.appStoreUrl,
        leadFormTitle: payload.leadFormTitle,
      });

      if (res.error || !res.campaignId) {
        showToast(res.error || 'تعذر إطلاق الحملة الإعلانية على السحابة');
        return null;
      }

      const newCamp: AdCampaign = {
        ...payload,
        id: res.campaignId,
        spentUsd: 0,
        humanViews: 0,
        blockedBots: 0,
        status: 'active',
        createdAt: 'الآن',
        isCloud: true,
        postId: res.postId,
      };
      setCampaigns((prev) => [newCamp, ...prev]);

      const newSponsoredPost: PostItem = {
        id: res.postId || `post-ad-${Date.now()}`,
        authorId: payload.advertiserId,
        authorUserId: cloudUserId,
        authorName: payload.advertiserName,
        authorHandle: payload.advertiserHandle,
        authorAvatar: payload.advertiserAvatar,
        authorVerified: true,
        isPage: advIdentity?.kind !== 'personal',
        pageCategory: payload.audienceInterest,
        kind: 'ad',
        moodTags: ['all', 'pages', 'sponsored'],
        timeAgo: 'الآن',
        text: payload.adText,
        image: payload.image,
        likes: 0,
        likedByMe: false,
        savedByMe: false,
        giftsReceivedStars: 0,
        comments: [],
        isCloud: true,
        campaignId: res.campaignId,
        adConfig: {
          ctaLabel: payload.ctaLabel,
          brandDomain: payload.brandDomain,
          viewerRewardUsd: payload.viewerRewardUsd,
          campaignGoal: payload.campaignGoal,
          destinationUrl: payload.destinationUrl,
          appStoreUrl: payload.appStoreUrl,
          leadFormTitle: payload.leadFormTitle,
          claimedByMe: false,
        },
      };
      setPosts((prev) => [newSponsoredPost, ...prev]);
      showToast(`تم إطلاق الحملة الذكية "${payload.title}" على السحابة ونشر الإعلان في الخلاصة!`);
      return res.campaignId;
    }

    const newCamp: AdCampaign = {
      ...payload,
      id: `camp-${Date.now()}`,
      spentUsd: 0,
      humanViews: 1,
      blockedBots: 0,
      status: 'active',
      createdAt: 'الآن',
    };
    setCampaigns((prev) => [newCamp, ...prev]);

    const newSponsoredPost: PostItem = {
      id: `post-ad-${Date.now()}`,
      authorId: payload.advertiserId,
      authorName: payload.advertiserName,
      authorHandle: payload.advertiserHandle,
      authorAvatar: payload.advertiserAvatar,
      authorVerified: true,
      isPage: true,
      pageCategory: payload.audienceInterest,
      kind: 'ad',
      moodTags: ['all', 'pages', 'sponsored'],
      timeAgo: 'إعلان مدعوم · أُطلق الآن',
      text: payload.adText,
      image: payload.image,
      likes: 1,
      likedByMe: false,
      savedByMe: false,
      giftsReceivedStars: 0,
      comments: [],
      adConfig: {
        ctaLabel: payload.ctaLabel,
        brandDomain: payload.brandDomain,
        viewerRewardUsd: payload.viewerRewardUsd,
        campaignGoal: payload.campaignGoal,
        destinationUrl: payload.destinationUrl,
        appStoreUrl: payload.appStoreUrl,
        leadFormTitle: payload.leadFormTitle,
        claimedByMe: false,
      },
    };
    setPosts((prev) => [newSponsoredPost, ...prev]);
    setNotifications((prev) => [
      {
        id: `n-camp-${Date.now()}`,
        category: 'earnings',
        title: `تم إطلاق حملة "${payload.title}" بنجاح`,
        detail: `ميزانية $${payload.budgetUsd} مفعّلة بوصول موثوق ومستهدف.`,
        avatar: payload.advertiserAvatar,
        timeAgo: 'الآن',
        read: false,
        targetTab: 'feed',
        amountBadge: `$${payload.budgetUsd}`,
      },
      ...prev,
    ]);
    showToast(`تم إطلاق حملة "${payload.title}" ونشر الإعلان في الخلاصة!`);
    return newCamp.id;
  };

  const handleToggleCampaignStatus = async (campaignId: string) => {
    const target = campaigns.find((c) => c.id === campaignId);
    if (!target) return;
    const nextStatus = target.status === 'active' ? 'paused' : 'active';
    setCampaigns((prev) =>
      prev.map((c) => (c.id === campaignId ? { ...c, status: nextStatus } : c))
    );
    if (isCloudSession && target.isCloud) {
      const res = await toggleCloudCampaignStatus(campaignId, nextStatus);
      if (res.error) showToast(res.error);
    }
  };

  // Settings & Page Team Handlers
  const handleUpdateIdentity = async (id: string, patch: Partial<Identity>) => {
    const target = identities.find((item) => item.id === id);
    if (isCloudSession && target) {
      const res = await updateCloudIdentity(target, patch);
      if (res.error) {
        showToast(res.error);
        return;
      }
    }
    setIdentities((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    showToast('تم حفظ تحديثات الملف الشخصي / الصفحة بنجاح');
  };

  const handleAddPageMember = async (
    pageId: string,
    name: string,
    handle: string,
    role: PageRole
  ) => {
    if (isCloudSession) {
      const res = await addCloudPageMember(pageId, handle, role);
      if (res.error || !res.member) {
        showToast(res.error || 'تعذر إضافة المشرف للصفحة');
        return;
      }
      const createdMember = res.member;
      setPageMembers((prev) => [...prev, createdMember]);
      showToast(`تمت إضافة ${createdMember.name} إلى فريق إدارة الصفحة`);
      return;
    }

    setPageMembers((prev) => [
      ...prev,
      {
        id: `pm-${Date.now()}`,
        pageId,
        name,
        handle,
        avatar: MEDIA.avatarOmar,
        role,
        addedAgo: 'الآن',
      },
    ]);
    showToast(`تمت إضافة ${name} إلى فريق إدارة الصفحة`);
  };

  const handleUpdatePageMemberRole = async (memberId: string, role: PageRole) => {
    if (isCloudSession) {
      const res = await updateCloudPageMemberRole(memberId, role);
      if (res.error) {
        showToast(res.error);
        return;
      }
    }
    setPageMembers((prev) => prev.map((m) => (m.id === memberId ? { ...m, role } : m)));
    showToast('تم تحديث صلاحية عضو الفريق');
  };

  const handleRemovePageMember = async (memberId: string) => {
    if (isCloudSession) {
      const res = await removeCloudPageMember(memberId);
      if (res.error) {
        showToast(res.error);
        return;
      }
    }
    setPageMembers((prev) => prev.filter((m) => m.id !== memberId));
    showToast('تمت إزالة العضو من فريق الصفحة');
  };

  const handleUpdateSettings = async (patch: Partial<UserSettings>) => {
    setUserSettings((prev) => ({ ...prev, ...patch }));
    if (isCloudSession && cloudUserId) {
      const res = await updateCloudSettings(cloudUserId, patch);
      if (res.error) {
        showToast(res.error);
      }
    }
  };

  const handleResetDemoData = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setIdentities(INITIAL_IDENTITIES);
    setActiveIdentityId(INITIAL_IDENTITIES[0].id);
    setStories(INITIAL_STORIES);
    setPosts(INITIAL_POSTS);
    setReels(INITIAL_REELS);
    setThreads(INITIAL_THREADS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setPageMembers(INITIAL_PAGE_MEMBERS);
    setCampaigns(INITIAL_CAMPAIGNS);
    setUserSettings(DEFAULT_SETTINGS);
    setViewerUsd(14.8);
    setStarsBalance(640);
    setLedger(INITIAL_LEDGER);
    showToast('تمت استعادة البيانات الافتراضية للمعاينة');
  };

  // Quick instant search matches for header dropdown
  const quickSearchTerm = globalSearchQuery.trim().replace(/^#/, '').toLowerCase();
  const quickMatches = quickSearchTerm
    ? [
        ...identities
          .filter((i) => i.name.toLowerCase().includes(quickSearchTerm) || i.handle.toLowerCase().includes(quickSearchTerm))
          .slice(0, 2)
          .map((i) => ({
            id: i.id,
            label: i.name,
            sub: i.kind === 'page' ? 'صفحة رسمية' : `@${i.handle}`,
            avatar: i.avatar,
            onPick: () => {
              setActiveIdentityId(i.id);
              setActiveTab('profile');
              setSearchFocused(false);
            },
          })),
        ...threads
          .filter((t) => t.title.toLowerCase().includes(quickSearchTerm))
          .slice(0, 2)
          .map((t) => ({
            id: t.id,
            label: t.title,
            sub: t.kind === 'channel' ? 'قناة بث' : t.kind === 'group' ? 'مجموعة نقاش' : 'محادثة',
            avatar: t.avatar,
            onPick: () => {
              setActiveThreadId(t.id);
              setActiveTab('messages');
              setSearchFocused(false);
            },
          })),
      ]
    : [];

  if (legalPage) {
    return (
      <>
        <LegalPagesView
          page={legalPage}
          theme={theme}
          onNavigatePage={openLegalPage}
          onBack={closeLegalPage}
        />
        {toast && <div className="toast-banner">{toast}</div>}
      </>
    );
  }

  if (activeTab === 'ads' && adsSurface === 'manager' && isMainEgygramProductionHost()) {
    return (
      <div className="eg-auth-loading-stage" role="status" aria-busy="true">
        <EgygramMark size={44} />
        <span>جاري التوجيه إلى مدير الإعلانات (adsmanager.egygram.com)...</span>
      </div>
    );
  }

  if (activeTab === 'ads' && adsSurface === 'landing' && !isAdsManagerDedicatedHost()) {
    return (
      <>
        <AdsLandingView
          isAuthenticated={isAuthenticated}
          onOpenAdsManager={() => {
            if (isMainEgygramProductionHost()) {
              void redirectToDedicatedAdsManagerHost();
              return;
            }
            setAdsSurface('manager');
            setActiveTab('ads');
          }}
          onBackToSocial={() => navigateToTab('feed')}
          onOpenLegalPage={openLegalPage}
        />
        {toast && <div className="toast-banner">{toast}</div>}
      </>
    );
  }

  const shouldRenderPublicDiscoveryView =
    Boolean(publicRoute) &&
    !(softAuthRequested && !isAuthenticated) &&
    (publicRoute?.kind === 'about' ||
      publicRoute?.kind === 'creators' ||
      publicRoute?.kind === 'post' ||
      publicRoute?.kind === 'clip' ||
      publicRoute?.kind === 'page' ||
      publicRoute?.kind === 'hashtag' ||
      !isAuthenticated ||
      (publicRoute?.kind === 'profile' &&
        !identities.some(
          (idn) => idn.handle.toLowerCase() === (publicRoute.identifier || '').toLowerCase()
        )) ||
      (publicRoute?.kind === 'channel' &&
        !threads.some(
          (t) =>
            t.kind === 'channel' &&
            t.handle?.toLowerCase() === (publicRoute.identifier || '').toLowerCase()
        )));

  if (shouldRenderPublicDiscoveryView && publicRoute) {
    return (
      <>
        <PublicPermalinkView
          route={publicRoute}
          theme={theme}
          isAuthenticated={isAuthenticated}
          onRequireAuth={() => {
            if (isAuthenticated) {
              setPublicRoute(null);
              navigateToTab(activeTab);
            } else {
              setSoftAuthRequested(true);
            }
          }}
          onBackToApp={() => navigateToTab('feed')}
          onNavigatePath={navigateToPublicPath}
          onOpenLegalPage={openLegalPage}
        />
        {toast && <div className="toast-banner">{toast}</div>}
      </>
    );
  }

  if (!isDemoMode && isAuthChecking) {
    return (
      <div className="eg-auth-loading-stage" role="status" aria-busy="true">
        <EgygramMark size={44} />
        <span>جاري الاتصال بسحابة إيجي غرام...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        <AuthScreen
          theme={theme}
          existingHandles={existingHandles}
          isCloudEnabled={isSupabaseConfigured}
          isFirebaseEnabled={isFirebaseConfigured}
          isDemoMode={isDemoMode}
          onOpenLegalPage={openLegalPage}
          onNavigatePath={navigateToPublicPath}
          onCheckHandleRemote={checkHandleAvailableRemote}
          onLoginCloud={handleLoginCloud}
          onLoginGoogle={handleLoginGoogle}
          onSendPhoneOtp={handleSendPhoneOtp}
          onConfirmPhoneOtp={handleConfirmPhoneOtp}
          onRegisterCloud={handleRegisterCloud}
          onForgotCloud={handleForgotCloud}
          onConfirmOtpCloud={verifyRecoveryOtpAndUpdatePassword}
          onLoginExisting={handleLoginExisting}
          onRegisterUser={handleRegisterUser}
          onCancelPreview={
            isDemoMode
              ? () => setIsAuthenticated(true)
              : publicRoute
                ? () => setSoftAuthRequested(false)
                : undefined
          }
        />
        {toast && <div className="toast-banner">{toast}</div>}
      </>
    );
  }

  const isWideView =
    activeTab === 'explore' ||
    activeTab === 'live' ||
    activeTab === 'messages' ||
    activeTab === 'notifications' ||
    activeTab === 'ads' ||
    activeTab === 'profile' ||
    activeTab === 'wallet' ||
    activeTab === 'settings' ||
    activeTab === 'admin';

  const adsWorkspace = (
    <AdsManagerView
      campaigns={campaigns}
      identities={identities}
      activeIdentity={activeIdentity}
      starsBalance={starsBalance}
      viewerUsd={viewerUsd}
      adLeads={adLeads}
      existingPosts={posts}
      cloudUserId={cloudUserId}
      isCloudSession={isCloudSession}
      usdToEgpRate={platformSettings.usdToEgpRate}
      theme={theme}
      onToggleCampaignStatus={(id) => {
        void handleToggleCampaignStatus(id);
      }}
      onLaunchCampaign={(payload) => handleLaunchCampaign(payload)}
      onOpenWallet={() => {
        if (isAdsManagerDedicatedHost()) {
          window.location.href = 'https://egygram.com/gifts';
          return;
        }
        navigateToTab('wallet');
      }}
      onBackToApp={() => {
        if (isAdsManagerDedicatedHost()) {
          window.location.href = 'https://egygram.com/';
          return;
        }
        navigateToTab('feed');
      }}
      onOpenLandingPage={() => {
        if (isAdsManagerDedicatedHost()) {
          window.location.href = 'https://egygram.com/ads-overview';
          return;
        }
        navigateToTab('ads', undefined, 'landing');
      }}
      onNotify={showToast}
      onUploadCreative={
        isCloudSession ? (file) => handleUploadMedia('ad-creatives', file) : undefined
      }
    />
  );

  const adminWorkspace = (
    <div className="admin-full-shell">
      <AdminDashboardView
        isCloudSession={isCloudSession}
        isFirebaseEnabled={isFirebaseConfigured}
        activeIdentity={activeIdentity}
        personalRole={identities[0]?.platformRole || 'user'}
        localCampaigns={campaigns}
        localReports={localReports}
        localVerifications={localVerifications}
        localPayouts={payoutRequests}
        localPaymentOrders={paymentOrders}
        localGiftCatalog={giftCatalog}
        platformSettings={platformSettings}
        onUpdatePlatformSettingsLocal={setPlatformSettings}
        onLocalToggleCampaign={handleToggleCampaignStatus}
        onLocalReviewReport={(repId, decision) => {
          setLocalReports((prev) =>
            prev.map((r) => (r.id === repId ? { ...r, status: decision } : r))
          );
          showToast('تم تحديث حالة البلاغ');
        }}
        onLocalReviewVerification={(verId, decision) => {
          setLocalVerifications((prev) =>
            prev.map((v) => (v.id === verId ? { ...v, status: decision } : v))
          );
          if (decision === 'approved') {
            const req = localVerifications.find((v) => v.id === verId);
            if (req) {
              setIdentities((prev) =>
                prev.map((idItem) =>
                  idItem.id === req.targetId ? { ...idItem, verified: true } : idItem
                )
              );
            }
          }
          showToast(decision === 'approved' ? 'تم منح التوثيق الأزرق' : 'تم رفض الطلب');
        }}
        onPromotedToSuperAdmin={() => {
          if (cloudUserId) {
            void hydrateCloudUser(cloudUserId);
          }
        }}
        onOpenAuth={() => {
          returnToAdminRef.current = true;
          setIsAuthenticated(false);
        }}
        onBackToApp={() => setActiveTab('feed')}
        onNotify={showToast}
      />
    </div>
  );

  const appShell = (
    <div className="app-shell">
      {/* Desktop Right Navigation Sidebar (Instagram Structure) */}
      <aside className="desktop-sidebar" aria-label="القائمة الرئيسية">
        <div>
          <div className="sidebar-logo-wrap">
            <a
              href={TAB_TO_PATH.feed}
              className="sidebar-wordmark-wrap"
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  navigateToTab('feed');
                }
              }}
              aria-label="العودة للرئيسية"
            >
              <EgygramLockup size="md" theme={theme} />
            </a>
          </div>

          <nav className="sidebar-nav-list" aria-label="أقسام إيجي غرام">
            <a
              href={TAB_TO_PATH.feed}
              aria-current={activeTab === 'feed' ? 'page' : undefined}
              className={`sidebar-nav-item ${activeTab === 'feed' ? 'is-active' : ''}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  navigateToTab('feed');
                }
              }}
            >
              <HomeIcon size={22} active={activeTab === 'feed'} />
              <span className="sidebar-label">الرئيسية</span>
            </a>

            <a
              href={TAB_TO_PATH.explore}
              aria-current={activeTab === 'explore' ? 'page' : undefined}
              className={`sidebar-nav-item ${activeTab === 'explore' ? 'is-active' : ''}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  navigateToTab('explore', 'search');
                }
              }}
            >
              <SearchIcon size={22} active={activeTab === 'explore'} />
              <span className="sidebar-label">استكشاف وبحث</span>
            </a>

            <a
              href={TAB_TO_PATH.reels}
              aria-current={activeTab === 'reels' ? 'page' : undefined}
              className={`sidebar-nav-item ${activeTab === 'reels' ? 'is-active' : ''}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  navigateToTab('reels');
                }
              }}
            >
              <ReelsIcon size={22} active={activeTab === 'reels'} />
              <span className="sidebar-label">كليبس</span>
            </a>

            <a
              href={TAB_TO_PATH.live}
              aria-current={activeTab === 'live' ? 'page' : undefined}
              className={`sidebar-nav-item ${activeTab === 'live' ? 'is-active' : ''}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  navigateToTab('live');
                }
              }}
            >
              <LiveBroadcastIcon size={22} active={activeTab === 'live'} />
              <span className="sidebar-label">بث مباشر LIVE</span>
              <span className="live-badge-pulse" style={{ marginInlineStart: 'auto', fontSize: 9, padding: '1px 6px' }}>LIVE</span>
            </a>

            <a
              href={TAB_TO_PATH.messages}
              aria-current={activeTab === 'messages' ? 'page' : undefined}
              className={`sidebar-nav-item ${activeTab === 'messages' ? 'is-active' : ''}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  navigateToTab('messages');
                }
              }}
            >
              <MessagesIcon size={22} active={activeTab === 'messages'} />
              <span className="sidebar-label">الرسائل والمجموعات</span>
              {totalUnreadMessages > 0 && (
                <span className="sidebar-badge-dot tabular-nums">{totalUnreadMessages}</span>
              )}
            </a>

            <a
              href={TAB_TO_PATH.notifications}
              aria-current={activeTab === 'notifications' ? 'page' : undefined}
              className={`sidebar-nav-item ${activeTab === 'notifications' ? 'is-active' : ''}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  navigateToTab('notifications');
                }
              }}
            >
              <BellIcon size={22} active={activeTab === 'notifications'} />
              <span className="sidebar-label">الإشعارات</span>
              {unreadNotificationsCount > 0 && (
                <span className="sidebar-badge-dot tabular-nums">{unreadNotificationsCount}</span>
              )}
            </a>

            <button
              type="button"
              className="sidebar-nav-item"
              onClick={() => setCreateModalState({ open: true, mode: 'post' })}
            >
              <PlusSquareIcon size={22} />
              <span className="sidebar-label">إنشاء</span>
            </button>

            <a
              href="/ads/manager"
              aria-current={activeTab === 'ads' ? 'page' : undefined}
              className={`sidebar-nav-item ${activeTab === 'ads' ? 'is-active' : ''}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  navigateToTab('ads', undefined, 'manager');
                }
              }}
            >
              <ChartBarIcon size={22} active={activeTab === 'ads'} />
              <span className="sidebar-label">مدير الإعلانات</span>
            </a>

            <a
              href={TAB_TO_PATH.wallet}
              aria-current={activeTab === 'wallet' ? 'page' : undefined}
              className={`sidebar-nav-item ${activeTab === 'wallet' ? 'is-active' : ''}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  navigateToTab('wallet');
                }
              }}
            >
              <WalletIcon size={22} active={activeTab === 'wallet'} />
              <span className="sidebar-label">النجوم والهدايا</span>
              <span className="sidebar-badge-gold tabular-nums">
                <Star3D size={14} />
                <span>{starsBalance}</span>
              </span>
            </a>

            <a
              href={TAB_TO_PATH.profile}
              aria-current={activeTab === 'profile' ? 'page' : undefined}
              className={`sidebar-nav-item ${activeTab === 'profile' ? 'is-active' : ''}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  navigateToTab('profile');
                }
              }}
            >
              <img
                src={activeIdentity.avatar}
                alt={activeIdentity.name}
                className="avatar-circle"
                width={23}
                height={23}
                style={{
                  width: 23,
                  height: 23,
                  border: activeTab === 'profile' ? '2px solid var(--text-primary)' : 'none',
                }}
              />
              <span className="sidebar-label">الملف والصفحات</span>
            </a>

            <a
              href={TAB_TO_PATH.settings}
              aria-current={activeTab === 'settings' ? 'page' : undefined}
              className={`sidebar-nav-item ${activeTab === 'settings' ? 'is-active' : ''}`}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  navigateToTab('settings');
                }
              }}
            >
              <SettingsIcon size={22} active={activeTab === 'settings'} />
              <span className="sidebar-label">الإعدادات والصلاحيات</span>
            </a>

            {(identities[0]?.platformRole === 'super_admin' ||
              identities[0]?.platformRole === 'moderator' ||
              isDemoMode) && (
              <a
                href={TAB_TO_PATH.admin}
                aria-current={activeTab === 'admin' ? 'page' : undefined}
                className={`sidebar-nav-item ${activeTab === 'admin' ? 'is-active' : ''}`}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                    e.preventDefault();
                    navigateToTab('admin');
                  }
                }}
              >
                <ShieldCheckIcon size={22} active={activeTab === 'admin'} />
                <span className="sidebar-label">الإدارة والأمان</span>
              </a>
            )}
          </nav>
        </div>

        {/* Active Identity Switcher in Sidebar Footer */}
        <div className="sidebar-footer">
          <button
            className="identity-btn"
            onClick={() => {
              const idx = identities.findIndex((i) => i.id === activeIdentity.id);
              const next = identities[(idx + 1) % identities.length];
              setActiveIdentityId(next.id);
              showToast(`تم التبديل إلى: ${next.name}`);
            }}
            title="اضغط للتبديل السريع بين حسابك وصفحاتك"
          >
            <img
              src={activeIdentity.avatar}
              alt={activeIdentity.name}
              className="avatar-circle"
              width={36}
              height={36}
              style={{ width: 36, height: 36 }}
            />
            <div className="identity-pill-text" style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {activeIdentity.name}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                {activeIdentity.kind === 'page' ? 'صفحة مُدارة · اضغط للتبديل' : 'حساب شخصي · تبديل للصفحة'}
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Stage */}
      <div className="desktop-main-area">
        {/* Desktop Instagram Sticky Top Header */}
        <header className="desktop-top-header">
          <div className="header-search-wrap">
            <div className="header-search-box" style={{ maxWidth: '100%' }}>
              <SearchIcon size={16} />
              <input
                type="text"
                placeholder="ابحث في المنشورات، الصفحات، أو القنوات..."
                value={globalSearchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setGlobalSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setActiveTab('explore');
                    setSearchFocused(false);
                  }
                }}
              />
            </div>

            {searchFocused && globalSearchQuery.trim() && activeTab !== 'explore' && (
              <div className="search-popover">
                {quickMatches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className="rail-row"
                    style={{ padding: '6px 8px', borderRadius: 8, width: '100%', textAlign: 'start' }}
                    onMouseDown={m.onPick}
                  >
                    <div className="rail-row-info">
                      <img src={m.avatar} alt={m.label} className="avatar-circle" width={30} height={30} style={{ width: 30, height: 30 }} />
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{m.label}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{m.sub}</div>
                      </div>
                    </div>
                  </button>
                ))}
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ width: '100%', fontSize: 12, padding: '7px 10px' }}
                  onMouseDown={() => {
                    setActiveTab('explore');
                    setSearchFocused(false);
                  }}
                >
                  عرض كل نتائج البحث عن &ldquo;{globalSearchQuery}&rdquo;
                </button>
              </div>
            )}
          </div>

          <div className="header-actions">
            <button className="wallet-pill" onClick={() => setActiveTab('wallet')} title="محفظة النجوم 3D والهدايا">
              <span className="wallet-pill-stars tabular-nums">
                <Star3D size={15} />
                <span>{starsBalance.toLocaleString('en-US')}</span>
              </span>
            </button>

            <button
              className="btn-secondary"
              style={{ fontSize: 13, padding: '6px 12px' }}
              onClick={() => setCreateModalState({ open: true, mode: 'page' })}
            >
              <PageFlagIcon size={15} />
              <span>إنشاء صفحة</span>
            </button>

            <button
              className="icon-btn"
              onClick={() => setActiveTab('notifications')}
              aria-label="الإشعارات"
              title="الإشعارات"
            >
              <BellIcon size={20} active={activeTab === 'notifications'} />
              {unreadNotificationsCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: 5,
                    insetInlineEnd: 5,
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: 'var(--accent-red)',
                  }}
                />
              )}
            </button>

            <button className="icon-btn" onClick={() => setActiveTab('messages')} aria-label="الرسائل" title="الرسائل">
              <MessagesIcon size={20} active={activeTab === 'messages'} />
            </button>

            <button
              className="icon-btn"
              onClick={() => {
                void handleSignOutToAuth();
              }}
              aria-label="بوابة الدخول والحسابات"
              title="بوابة الدخول والحسابات"
            >
              <LogOutIcon size={19} />
            </button>

            <button className="identity-btn" style={{ padding: 2 }} onClick={() => setActiveTab('profile')}>
              <img
                src={activeIdentity.avatar}
                alt={activeIdentity.name}
                className="avatar-circle"
                width={32}
                height={32}
                style={{ width: 32, height: 32 }}
              />
            </button>
          </div>
        </header>

        {/* Mobile Instagram Sticky Top Header */}
        <header className="mobile-top-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button onClick={() => setActiveTab('feed')} aria-label="Egygram">
              <EgygramLockup size="sm" theme={theme} />
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <button
              className="wallet-pill"
              style={{ padding: '4px 9px', fontSize: 11, gap: 4 }}
              onClick={() => setActiveTab('wallet')}
              aria-label="النجوم والهدايا"
            >
              <span className="wallet-pill-stars tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Star3D size={13} />
                <span>{starsBalance.toLocaleString('en-US')}</span>
              </span>
            </button>
            <button
              className="icon-btn"
              style={{ width: 30, height: 30 }}
              onClick={() => setCreateModalState({ open: true, mode: 'post' })}
              aria-label="إنشاء"
            >
              <PlusSquareIcon size={19} />
            </button>
            <button
              className="icon-btn"
              style={{ width: 30, height: 30 }}
              onClick={() => setActiveTab('notifications')}
              aria-label="الإشعارات"
            >
              <BellIcon size={18} active={activeTab === 'notifications'} />
              {unreadNotificationsCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: 4,
                    insetInlineEnd: 4,
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    background: 'var(--accent-red)',
                  }}
                />
              )}
            </button>
          </div>
        </header>

        {/* Scrollable Content Region */}
        <div className="mobile-scroll-body">
          {platformSettings.broadcastBanner && (
            <div className="global-broadcast-strip">
              <span>{platformSettings.broadcastBanner}</span>
            </div>
          )}
          <main className={`content-grid ${isWideView ? 'is-wide' : ''} ${activeTab === 'reels' ? 'is-reels' : ''}`}>
            {activeTab === 'feed' && (
              <>
                <FeedView
                  stories={stories}
                  posts={posts}
                  mood={feedMood}
                  onMoodChange={setFeedMood}
                  onOpenStory={handleOpenStory}
                  onToggleLike={handleToggleLikePost}
                  onToggleSave={handleToggleSavePost}
                  onAddComment={handleAddComment}
                  onClaimAdReward={handleClaimAdReward}
                  onSubmitAdLead={handleSubmitAdLead}
                  onVotePoll={(pId, optIdx) => {
                    void handleVotePoll(pId, optIdx);
                  }}
                  onToggleRepost={handleToggleRepost}
                  onQuotePost={(targetP, qTxt) => {
                    void handleQuotePost(targetP, qTxt);
                  }}
                  onOpenGiftModal={(targetName, postId) =>
                    setGiftModalState({ open: true, targetName, postId })
                  }
                  onOpenPromote={(targetTitle, targetKind) =>
                    setPromoteModalState({ open: true, targetTitle, targetKind })
                  }
                  onReportPost={(post, reason, details) => {
                    void handleReportPost(post, reason, details);
                  }}
                  hasMorePosts={hasMoreCloudPosts}
                  loadingMorePosts={loadingMorePosts}
                  isLoading={loadingFeed}
                  onLoadMorePosts={() => {
                    void handleLoadMorePosts();
                  }}
                  onOpenCreatePost={() => setCreateModalState({ open: true, mode: 'post' })}
                  onOpenCreateStory={() => setCreateModalState({ open: true, mode: 'story' })}
                  myAvatar={activeIdentity.avatar}
                />

                {/* Desktop Left Context Rail */}
                <aside className="context-rail" aria-label="النشاط والمقترحات">
                  {/* Account + Pages Quick Card */}
                  <div className="rail-card">
                    <div className="rail-row">
                      <div className="rail-row-info">
                        <img
                          src={activeIdentity.avatar}
                          alt={activeIdentity.name}
                          className="avatar-circle"
                          width={44}
                          height={44}
                          style={{ width: 44, height: 44 }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div className="rail-name" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <span>{activeIdentity.name}</span>
                            {activeIdentity.verified && <VerifiedBadge size={13} />}
                          </div>
                          <div className="rail-sub">
                            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@{activeIdentity.handle}</span>
                          </div>
                        </div>
                      </div>
                      <button
                        style={{ color: 'var(--accent-blue)', fontSize: 12, fontWeight: 700 }}
                        onClick={() => setActiveTab('profile')}
                      >
                        تبديل
                      </button>
                    </div>
                  </div>

                  {/* Suggested Accounts & Creators (Arabic & English) */}
                  <div className="rail-card">
                    <div className="rail-header">
                      <span className="rail-title">مقترحات قد تعجبك</span>
                      <button
                        style={{ color: 'var(--accent-blue)', fontSize: 12, fontWeight: 600 }}
                        onClick={() => setActiveTab('explore')}
                      >
                        عرض الكل
                      </button>
                    </div>
                    {discoverPeople.length === 0 ? (
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', padding: '6px 0' }}>
                        {loadingMedia ? 'جاري تحميل المقترحات...' : 'لا توجد مقترحات حالياً'}
                      </div>
                    ) : (
                      discoverPeople.slice(0, 4).map((person) => (
                        <div key={person.id} className="rail-row">
                          <div className="rail-row-info">
                            <img
                              src={person.avatar}
                              alt={person.name}
                              className="avatar-circle"
                              width={36}
                              height={36}
                              style={{ width: 36, height: 36 }}
                            />
                            <div style={{ minWidth: 0 }}>
                              <div className="rail-name" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                <span>{person.name}</span>
                                {person.verified && <VerifiedBadge size={12} />}
                              </div>
                              <div className="rail-sub" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                                @{person.handle}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            style={{
                              color: person.following ? 'var(--text-secondary)' : 'var(--accent-blue)',
                              fontSize: 12,
                              fontWeight: 600,
                            }}
                            onClick={() => handleToggleFollowPerson(person.id)}
                          >
                            {person.following ? 'متابَع' : 'متابعة'}
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Managed Pages & Active Channels */}
                  <div className="rail-card">
                    <div className="rail-header">
                      <span className="rail-title">صفحاتك وقنواتك النشطة</span>
                      <button
                        style={{ fontSize: 12, fontWeight: 600 }}
                        onClick={() => setCreateModalState({ open: true, mode: 'page' })}
                      >
                        + جديد
                      </button>
                    </div>
                    {identities.filter((i) => i.kind === 'page').length === 0 ? (
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', padding: '6px 0' }}>
                        لم تُنشئ صفحة رسمية بعد — اضغط &laquo;+ جديد&raquo; لإطلاق أول صفحة.
                      </div>
                    ) : (
                      identities
                        .filter((i) => i.kind === 'page')
                        .map((page) => (
                          <div key={page.id} className="rail-row">
                            <div className="rail-row-info">
                              <img
                                src={page.avatar}
                                alt={page.name}
                                className="avatar-circle"
                                width={36}
                                height={36}
                                style={{ width: 36, height: 36 }}
                              />
                              <div style={{ minWidth: 0 }}>
                                <div className="rail-name">{page.name}</div>
                                <div className="rail-sub tabular-nums">
                                  {page.followersCount.toLocaleString('en-US')} متابع
                                </div>
                              </div>
                            </div>
                            <button
                              style={{ color: 'var(--accent-blue)', fontSize: 12, fontWeight: 600 }}
                              onClick={() => {
                                setActiveIdentityId(page.id);
                                showToast(`أصبحت تنشر الآن باسم ${page.name}`);
                              }}
                            >
                              {activeIdentity.id === page.id ? 'نشطة' : 'إدارة'}
                            </button>
                          </div>
                        ))
                    )}
                  </div>
                </aside>
              </>
            )}

            {activeTab === 'explore' && (
              <ExploreView
                query={globalSearchQuery}
                onQueryChange={setGlobalSearchQuery}
                posts={posts}
                reels={reels}
                identities={identities}
                threads={threads}
                people={discoverPeople}
                challenges={challenges}
                initialSubView={exploreSubView}
                onSubViewChange={setExploreSubView}
                myAvatar={activeIdentity.avatar}
                myName={activeIdentity.name}
                nearbyState={nearbyState}
                nearbyPeople={nearbyPeople}
                isLoadingGps={isLoadingGps}
                onUpdateNearbyState={handleUpdateNearbyState}
                onRefreshGps={() => handleRefreshGps()}
                onToggleFollowNearby={handleToggleFollowNearby}
                onMessageNearby={handleMessageNearby}
                onJoinChallenge={handleJoinChallenge}
                onToggleFollowPerson={handleToggleFollowPerson}
                onOpenThread={(threadId) => {
                  setActiveThreadId(threadId);
                  setActiveTab('messages');
                }}
                onOpenProfileIdentity={(idnId) => {
                  setActiveIdentityId(idnId);
                  setActiveTab('profile');
                }}
                onOpenReels={(idx = 0) => {
                  setActiveReelIndex(idx);
                  setActiveTab('reels');
                }}
              />
            )}

            {activeTab === 'reels' && (
              <ReelsView
                reels={reels}
                activeIndex={activeReelIndex}
                onChangeIndex={setActiveReelIndex}
                defaultShowSubtitles={userSettings.autoSubtitles}
                onToggleLike={handleToggleReelLike}
                onToggleFollow={handleToggleReelFollow}
                onToggleRepost={handleToggleReelRepost}
                onToggleSave={handleToggleReelSave}
                onAddReelComment={handleAddReelComment}
                onClaimReelReward={handleClaimReelReward}
                onShareReel={handleShareReel}
                onOpenGiftModal={(targetName) => setGiftModalState({ open: true, targetName })}
                onOpenPromote={(targetTitle, targetKind) =>
                  setPromoteModalState({ open: true, targetTitle, targetKind })
                }
                isLoading={loadingMedia}
                onOpenCreateReel={() => setCreateModalState({ open: true, mode: 'reel' })}
              />
            )}

            {activeTab === 'live' && (
              <LiveStreamsView
                activeIdentity={activeIdentity}
                cloudUserId={cloudUserId}
                isCloudSession={isCloudSession}
                starsBalance={starsBalance}
                giftCatalog={giftCatalog}
                onStarsBalanceUpdate={setStarsBalance}
                onTriggerLiveBurst={triggerGiftBurst}
                onNotify={showToast}
              />
            )}

            {activeTab === 'messages' && (
              <MessagesView
                threads={threads}
                activeThreadId={activeThreadId}
                myAvatar={activeIdentity.avatar}
                onSelectThread={handleSelectThread}
                onSendMessage={(threadId, text, topic, lockedConfig, pollConfig) => {
                  void handleSendMessage(threadId, text, topic, lockedConfig, pollConfig);
                }}
                onToggleReaction={handleToggleReaction}
                onUnlockStarPost={(threadId, msgId, cost) => {
                  void handleUnlockStarPost(threadId, msgId, cost);
                }}
                onVoteChannelPoll={handleVoteChannelPoll}
                onAddChannelReply={handleAddChannelReply}
                onToggleChannelStarLike={handleToggleChannelStarLike}
                onUpdateThreadSettings={handleUpdateThreadSettings}
                onAddThreadTopic={handleAddThreadTopic}
                onRemoveThreadTopic={handleRemoveThreadTopic}
                onAddThreadModerator={handleAddThreadModerator}
                onCopyThreadLink={handleCopyThreadLink}
                onOpenDirectLink={handleOpenDirectLink}
                onOpenNearbyRadar={() => {
                  setExploreSubView('nearby');
                  setActiveTab('explore');
                }}
                onOpenGiftModal={(targetName) => setGiftModalState({ open: true, targetName })}
                onOpenCreateGroupOrChannel={() =>
                  setCreateModalState({ open: true, mode: 'community' })
                }
                onReportThread={async (thread, reason, details) => {
                  if (isCloudSession && thread.isCloud) {
                    const res = await reportThreadSafetyCloud({
                      threadId: thread.id,
                      reason,
                      details,
                    });
                    if (res.error) {
                      showToast(`تعذر إرسال البلاغ: ${res.error}`);
                      return;
                    }
                    showToast('تم إرسال بلاغ المحادثة لفريق الأمان وسيُراجع بالكامل قريباً.');
                    return;
                  }
                  setLocalReports((prev) => [
                    {
                      id: `rep-${Date.now()}`,
                      reporterHandle: activeIdentity.handle,
                      targetType: 'thread',
                      targetId: thread.id,
                      targetLabel: `محادثة: ${thread.title}`,
                      reason,
                      details: details || 'بلاغ أمان على محادثة',
                      status: 'open',
                      resolutionNote: '',
                      createdAt: 'الآن',
                    },
                    ...prev,
                  ]);
                  showToast('تم إرسال بلاغ المحادثة لفريق الأمان.');
                }}
                isCloudSession={isCloudSession}
                isLoading={loadingThreads}
                onlineCount={threadOnlineCount}
                typingUser={threadTypingUser}
                onTyping={() => sendTypingRef.current()}
                onStartDirectChat={handleStartDirectChat}
                onJoinThread={(threadId) => {
                  void handleJoinThread(threadId);
                }}
                statusNotes={statusNotes}
                onPublishStatusNote={(txt) => {
                  void handlePublishStatusNote(txt);
                }}
              />
            )}

            {activeTab === 'notifications' && (
              <NotificationsView
                notifications={notifications}
                onMarkAllRead={handleMarkAllRead}
                onSelectNotification={handleSelectNotification}
                onToggleFollowBack={handleToggleFollowBack}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileView
                identities={identities}
                activeIdentity={activeIdentity}
                onSwitchIdentity={(id) => {
                  setActiveIdentityId(id);
                  const found = identities.find((x) => x.id === id);
                  if (found) showToast(`تم التبديل إلى ${found.name}`);
                }}
                onOpenCreatePage={() => setCreateModalState({ open: true, mode: 'page' })}
                onOpenSettings={() => setActiveTab('settings')}
                onOpenAdsManager={() => setActiveTab('ads')}
                posts={posts}
                reels={reels}
                ownedGifts={ownedGifts}
                starsBalance={starsBalance}
                shopItems={shopItems}
                onAddShopItem={(payload) => {
                  void handleAddShopItem(payload);
                }}
                onInquireShopItem={handleInquireShopItem}
                onOpenGiftModal={(targetName) => setGiftModalState({ open: true, targetName })}
              />
            )}

            {activeTab === 'wallet' && (
              <WalletAdsView
                viewerUsd={viewerUsd}
                creatorUsd={creatorUsd}
                starsBalance={starsBalance}
                ledger={ledger}
                giftCatalog={giftCatalog}
                payoutRequests={payoutRequests}
                paymentOrders={paymentOrders}
                isCloudSession={isCloudSession}
                usdToEgpRate={platformSettings.usdToEgpRate}
                onConvertViewerToStars={() => {
                  void handleConvertViewerToStars();
                }}
                onTopUpStars={(packId, amount, priceLabel, provider) => {
                  void handleTopUpStars(packId, amount, priceLabel, provider);
                }}
                onSendSelfShowcaseGift={(giftName, starsCost, giftId) => {
                  void handleAcquireGift(giftName, starsCost, giftId);
                }}
                onSubmitPayout={handleSubmitPayout}
                onOpenAdsManager={() => setActiveTab('ads')}
                onPreviewGift={(gift) =>
                  triggerGiftBurst({
                    giftId: gift.id,
                    giftName: gift.name,
                    starsCost: gift.starsCost,
                    targetName: activeIdentity.name,
                    isPreviewOnly: true,
                  })
                }
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                theme={theme}
                onChangeTheme={setTheme}
                identities={identities}
                activeIdentity={activeIdentity}
                onSwitchIdentity={(id) => setActiveIdentityId(id)}
                onUpdateIdentity={handleUpdateIdentity}
                existingHandles={existingHandles}
                pageMembers={pageMembers}
                onAddPageMember={handleAddPageMember}
                onUpdatePageMemberRole={handleUpdatePageMemberRole}
                onRemovePageMember={handleRemovePageMember}
                settings={userSettings}
                onUpdateSettings={handleUpdateSettings}
                onSignOutToAuth={() => {
                  void handleSignOutToAuth();
                }}
                onResetDemoData={handleResetDemoData}
                onDeleteAccount={handleDeleteAccount}
                onOpenLegalPage={openLegalPage}
                isDemoMode={isDemoMode}
                isCloudSession={isCloudSession}
                onUploadAvatar={
                  isCloudSession ? (file) => handleUploadMedia('avatars', file) : undefined
                }
                onUploadCover={
                  isCloudSession ? (file) => handleUploadMedia('avatars', file) : undefined
                }
                onRequestVerification={handleRequestVerification}
                canInstallPwa={Boolean(deferredInstallPrompt)}
                onInstallPwa={() => {
                  void handleInstallPwa();
                }}
                onOpenAdminPanel={() => setActiveTab('admin')}
              />
            )}
          </main>
        </div>

        {/* Mobile Fixed Bottom Navigation Bar (Semantic <a href> for Sitelinks & Deep URLs) */}
        <nav className="mobile-bottom-nav" aria-label="التنقل السفلي">
          <a
            href={TAB_TO_PATH.feed}
            aria-current={activeTab === 'feed' ? 'page' : undefined}
            className="icon-btn"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                navigateToTab('feed');
              }
            }}
            aria-label="الرئيسية"
          >
            <HomeIcon size={24} active={activeTab === 'feed'} />
          </a>
          <a
            href={TAB_TO_PATH.explore}
            aria-current={activeTab === 'explore' ? 'page' : undefined}
            className="icon-btn"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                navigateToTab('explore', 'search');
              }
            }}
            aria-label="استكشاف"
          >
            <SearchIcon size={24} active={activeTab === 'explore'} />
          </a>
          <a
            href={TAB_TO_PATH.reels}
            aria-current={activeTab === 'reels' ? 'page' : undefined}
            className="icon-btn"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                navigateToTab('reels');
              }
            }}
            aria-label="كليبس"
          >
            <ReelsIcon size={24} active={activeTab === 'reels'} />
          </a>
          <a
            href={TAB_TO_PATH.live}
            aria-current={activeTab === 'live' ? 'page' : undefined}
            className="icon-btn"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                navigateToTab('live');
              }
            }}
            aria-label="بث مباشر LIVE"
          >
            <LiveBroadcastIcon size={24} active={activeTab === 'live'} />
          </a>
          <a
            href={TAB_TO_PATH.messages}
            aria-current={activeTab === 'messages' ? 'page' : undefined}
            className="icon-btn"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                navigateToTab('messages');
              }
            }}
            aria-label="الرسائل والمجموعات"
          >
            <MessagesIcon size={24} active={activeTab === 'messages'} />
            {totalUnreadMessages > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: 4,
                  insetInlineEnd: 4,
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: 'var(--accent-red)',
                }}
              />
            )}
          </a>
          <a
            href={TAB_TO_PATH.profile}
            aria-current={activeTab === 'profile' ? 'page' : undefined}
            className="icon-btn"
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                navigateToTab('profile');
              }
            }}
            aria-label="الملف والصفحات"
          >
            <img
              src={activeIdentity.avatar}
              alt={activeIdentity.name}
              className="avatar-circle"
              width={25}
              height={25}
              style={{
                width: 25,
                height: 25,
                border: activeTab === 'profile' ? '2px solid var(--text-primary)' : 'none',
              }}
            />
          </a>
        </nav>
      </div>
    </div>
  );

  return (
    <>
      {/* Discreet Top Preview Studio Bar (Hidden in production unless ?studio=1 or VITE_SHOW_DEVICE_SIM=true) */}
      {showStudioTopbar && (
        <div className="studio-topbar">
          <div className="studio-brand-meta">
            <EgygramMark size={24} />
            <strong style={{ fontSize: 14 }}>Egygram</strong>
            <span className="studio-tag">المرحلة 7 · لوحة الإدارة Meta Ops v2 + Firebase Auth & Firestore + Supabase</span>
          </div>

          <div className="studio-controls">
            <div className="studio-segmented studio-device-toggle" role="group" aria-label="تبديل حجم الشاشة">
              <button
                className={`studio-seg-btn ${deviceMode === 'desktop' ? 'is-active' : ''}`}
                onClick={() => setDeviceMode('desktop')}
              >
                <DesktopIcon size={15} />
                <span>كمبيوتر (Desktop)</span>
              </button>
              <button
                className={`studio-seg-btn ${deviceMode === 'mobile' ? 'is-active' : ''}`}
                onClick={() => setDeviceMode('mobile')}
              >
                <PhoneIcon size={15} />
                <span>هاتف (390px)</span>
              </button>
            </div>

            <button
              className="studio-action-btn"
              onClick={() => {
                void handleSignOutToAuth();
              }}
            >
              <LogOutIcon size={15} />
              <span>بوابة الدخول والتسجيل</span>
            </button>

            <button className="studio-action-btn" onClick={() => setBrandModalOpen(true)}>
              <PaletteIcon size={15} />
              <span>الهوية المعتمدة</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Responsive Stage */}
      <div className={`app-viewport ${deviceMode === 'mobile' && activeTab !== 'admin' && activeTab !== 'ads' ? 'is-mobile-stage' : ''}`}>
        {activeTab === 'admin' ? (
          adminWorkspace
        ) : activeTab === 'ads' ? (
          adsWorkspace
        ) : deviceMode === 'mobile' ? (
          <div className="mobile-chassis">
            <div className="mobile-status-notch">
              <span className="tabular-nums">9:41</span>
              <div className="mobile-dynamic-pill" />
              <span>5G · 100%</span>
            </div>
            {appShell}
          </div>
        ) : (
          appShell
        )}
      </div>

      {/* Interactive Modals */}
      <BrandIdentityModal
        open={brandModalOpen}
        onClose={() => setBrandModalOpen(false)}
      />

      <CreateModal
        key={`${createModalState.mode}-${createModalState.open}-${createModalState.initialText || ''}`}
        open={createModalState.open}
        initialMode={createModalState.mode}
        initialText={createModalState.initialText}
        activeIdentity={activeIdentity}
        onClose={() => setCreateModalState((s) => ({ ...s, open: false, initialText: undefined }))}
        onPublishPost={handlePublishPost}
        onPublishReel={handlePublishReel}
        onPublishStory={handlePublishStory}
        onCreatePage={handleCreatePage}
        onCreateCommunity={handleCreateCommunity}
        onUploadMedia={
          isCloudSession ? (bucket, file) => handleUploadMedia(bucket, file) : undefined
        }
      />

      <GiftModal
        open={giftModalState.open}
        targetName={giftModalState.targetName}
        starsBalance={starsBalance}
        giftCatalog={giftCatalog}
        onClose={() => setGiftModalState((s) => ({ ...s, open: false }))}
        onSendGift={(giftName, starsCost, giftId) => {
          void handleSendGift(giftName, starsCost, giftId);
        }}
        onPreviewGift={(gift) =>
          triggerGiftBurst({
            giftId: gift.id,
            giftName: gift.name,
            starsCost: gift.starsCost,
            targetName: giftModalState.targetName || activeIdentity.name,
            isPreviewOnly: true,
          })
        }
      />

      <PromoteModal
        open={promoteModalState.open}
        targetTitle={promoteModalState.targetTitle}
        targetKind={promoteModalState.targetKind}
        isDemoMode={isDemoMode}
        onClose={() => setPromoteModalState((s) => ({ ...s, open: false }))}
        onConfirmPromote={handleConfirmPromote}
      />

      <GiftBurstOverlay
        burst={activeGiftBurst}
        starsBalance={starsBalance}
        onClose={closeGiftBurst}
        onComboResend={(b) => {
          void handleSendGift(b.giftName, b.starsCost, b.giftId);
        }}
        onReplayPreview={() => {
          if (!activeGiftBurst) return;
          triggerGiftBurst({
            giftId: activeGiftBurst.giftId,
            giftName: activeGiftBurst.giftName,
            starsCost: activeGiftBurst.starsCost,
            targetName: activeGiftBurst.targetName,
            isPreviewOnly: true,
          });
        }}
      />

      <StoryViewerModal
        stories={stories}
        activeStory={activeStory}
        currentUserId={cloudUserId}
        onSelectStory={handleOpenStory}
        onClose={() => setActiveStory(null)}
        onToggleLike={handleToggleStoryLike}
        onSendReply={handleSendStoryReply}
        onOpenGift={(story) => {
          setActiveStory(null);
          setGiftModalState({ open: true, targetName: story.name });
        }}
        onDeleteStory={handleDeleteStory}
        onNotify={showToast}
      />

      {toast && <div className="toast-banner">{toast}</div>}
    </>
  );
}

export default App;
