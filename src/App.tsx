import { useEffect, useState } from 'react';
import { BrandIdentityModal } from './components/BrandIdentityModal';
import { EgygramLockup, EgygramMark } from './components/BrandLogo';
import { CreateModal } from './components/CreateModal';
import type { CreateMode } from './components/CreateModal';
import { ExploreView } from './components/ExploreView';
import { FeedView } from './components/FeedView';
import { GiftModal } from './components/GiftModal';
import {
  DesktopIcon,
  HomeIcon,
  MessagesIcon,
  MoonIcon,
  PageFlagIcon,
  PaletteIcon,
  PhoneIcon,
  PlusSquareIcon,
  ReelsIcon,
  SearchIcon,
  StarIcon,
  SunIcon,
  VerifiedBadge,
  WalletIcon,
} from './components/Icons';
import { MessagesView } from './components/MessagesView';
import { ProfileView } from './components/ProfileView';
import { ReelsView } from './components/ReelsView';
import { StoryViewerModal } from './components/StoryViewerModal';
import { WalletAdsView } from './components/WalletAdsView';
import {
  INITIAL_IDENTITIES,
  INITIAL_LEDGER,
  INITIAL_POSTS,
  INITIAL_REELS,
  INITIAL_STORIES,
  INITIAL_THREADS,
} from './data/mockData';
import pyramidLogo from './assets/logos/logo-02.jpg?inline';
import { getWordmarkById } from './components/CustomWordmarks';
import { MEDIA } from './data/media';
import type { AppTab, ChatThread, FeedMood, Identity, LedgerEntry, PostItem, ReelItem, StoryItem } from './types/social';

export function App() {
  const [deviceMode, setDeviceMode] = useState<'desktop' | 'mobile'>('desktop');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [activeTab, setActiveTab] = useState<AppTab>('feed');
  const [feedMood, setFeedMood] = useState<FeedMood>('all');

  const [identities, setIdentities] = useState<Identity[]>(INITIAL_IDENTITIES);
  const [activeIdentityId, setActiveIdentityId] = useState<string>(INITIAL_IDENTITIES[0].id);

  const [stories, setStories] = useState<StoryItem[]>(INITIAL_STORIES);
  const [activeStory, setActiveStory] = useState<StoryItem | null>(null);

  const [posts, setPosts] = useState<PostItem[]>(INITIAL_POSTS);
  const [reels, setReels] = useState<ReelItem[]>(INITIAL_REELS);
  const [threads, setThreads] = useState<ChatThread[]>(INITIAL_THREADS);
  const [activeThreadId, setActiveThreadId] = useState<string>(INITIAL_THREADS[0].id);

  const [viewerUsd, setViewerUsd] = useState<number>(14.8);
  const creatorUsd = 182.4;
  const [starsBalance, setStarsBalance] = useState<number>(640);
  const [ledger, setLedger] = useState<LedgerEntry[]>(INITIAL_LEDGER);
  const [ownedGifts, setOwnedGifts] = useState<{ name: string; edition: string; stars: number }[]>([
    { name: 'تاج الرواد', edition: '#042 / 500', stars: 100 },
    { name: 'نجمة النيل الذهبية', edition: '#118', stars: 15 },
  ]);

  const [selectedWordmarkId, setSelectedWordmarkId] = useState<number>(1);
  const [brandModalOpen, setBrandModalOpen] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      (window.location.hash === '#wordmarks' || window.location.hash === '#logos')
  );
  const [createModalState, setCreateModalState] = useState<{ open: boolean; mode: CreateMode }>({
    open: false,
    mode: 'post',
  });
  const [giftModalState, setGiftModalState] = useState<{ open: boolean; targetName: string; postId?: string }>({
    open: false,
    targetName: '',
  });
  const [toast, setToast] = useState<string>('');

  const activeIdentity = identities.find((i) => i.id === activeIdentityId) || identities[0];
  const totalUnreadMessages = threads.reduce((acc, t) => acc + t.unread, 0);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (iconLink) {
      iconLink.href = pyramidLogo;
    }
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 3200);
  };

  const handleOpenStory = (story: StoryItem) => {
    setActiveStory(story);
    setStories((prev) => prev.map((s) => (s.id === story.id ? { ...s, seen: true } : s)));
  };

  const handleToggleLikePost = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, likedByMe: !p.likedByMe, likes: p.likedByMe ? p.likes - 1 : p.likes + 1 }
          : p
      )
    );
  };

  const handleToggleSavePost = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, savedByMe: !p.savedByMe } : p))
    );
  };

  const handleAddComment = (postId: string, text: string) => {
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                { id: `c-${Date.now()}`, author: activeIdentity.name, text, timeAgo: 'الآن' },
              ],
            }
          : p
      )
    );
  };

  const handleClaimAdReward = (postId: string) => {
    const target = posts.find((p) => p.id === postId);
    if (!target?.adConfig || target.adConfig.claimedByMe) return;
    const reward = target.adConfig.viewerRewardUsd;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId && p.adConfig
          ? { ...p, adConfig: { ...p.adConfig, claimedByMe: true } }
          : p
      )
    );
    setViewerUsd((v) => +(v + reward).toFixed(2));
    setLedger((prev) => [
      {
        id: `l-${Date.now()}`,
        title: `مكافأة مشاهدة إعلان ${target.authorName} (15%)`,
        source: 'إثبات التفاعل البشري',
        amountLabel: `+$${reward.toFixed(2)}`,
        isPositive: true,
        timeAgo: 'الآن',
      },
      ...prev,
    ]);
    showToast(`تمت إضافة +$${reward.toFixed(2)} إلى رصيد التصفح الخاص بك`);
  };

  const handleSendGift = (giftName: string, starsCost: number) => {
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
  };

  const handlePublishPost = ({ text, image }: { text: string; image?: string }) => {
    const newPost: PostItem = {
      id: `post-${Date.now()}`,
      authorId: activeIdentity.id,
      authorName: activeIdentity.name,
      authorHandle: activeIdentity.handle,
      authorAvatar: activeIdentity.avatar,
      authorVerified: activeIdentity.verified,
      isPage: activeIdentity.kind === 'page',
      pageCategory: activeIdentity.category,
      kind: image ? 'photo' : 'text',
      moodTags: image ? ['all', 'following', ...(activeIdentity.kind === 'page' ? ['pages' as const] : [])] : ['all', 'following', 'text'],
      timeAgo: 'الآن',
      text,
      image,
      likes: 1,
      likedByMe: true,
      savedByMe: false,
      giftsReceivedStars: 0,
      comments: [],
    };
    setPosts((prev) => [newPost, ...prev]);
    setActiveTab('feed');
    setFeedMood('all');
    showToast(`تم نشر المنشور بنجاح باسم ${activeIdentity.name}`);
  };

  const handleCreatePage = ({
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
    const newPage: Identity = {
      id: `page-${Date.now()}`,
      kind: 'page',
      name,
      handle,
      avatar: MEDIA.postDesk,
      verified: true,
      category,
      ownerName: 'يديرها: أحمد المصري',
      bio,
      followersCount: 1,
      followingCount: 0,
      postsCount: 0,
    };
    setIdentities((prev) => [...prev, newPage]);
    setActiveIdentityId(newPage.id);
    setActiveTab('profile');
    showToast(`تم إنشاء صفحة "${name}" والتبديل للنشر باسمها`);
  };

  const handleCreateCommunity = ({
    kind,
    title,
    subtitle,
  }: {
    kind: 'group' | 'channel';
    title: string;
    subtitle: string;
  }) => {
    const newThread: ChatThread = {
      id: `th-${Date.now()}`,
      kind,
      title,
      subtitle,
      avatar: activeIdentity.avatar,
      verified: true,
      unread: 0,
      topics: kind === 'group' ? ['#عام', '#أفكار'] : undefined,
      messages: [
        {
          id: `m-${Date.now()}`,
          senderName: kind === 'channel' ? title : activeIdentity.name,
          isMe: kind === 'group',
          topic: '#عام',
          views: kind === 'channel' ? '1' : undefined,
          text:
            kind === 'channel'
              ? `مرحباً بكم في ${title}! تم تفعيل مشاركة عوائد الإعلانات والهدايا بالنجوم في القناة.`
              : `تم تأسيس مجموعة ${title} بنجاح!`,
          time: 'الآن',
        },
      ],
    };
    setThreads((prev) => [newThread, ...prev]);
    setActiveThreadId(newThread.id);
    setActiveTab('messages');
    showToast(`تم إنشاء ${kind === 'channel' ? 'القناة' : 'المجموعة'} "${title}" بنجاح`);
  };

  const handleSendMessage = (threadId: string, text: string, topic?: string) => {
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
                  isMe: true,
                  topic,
                  text,
                  time: 'الآن',
                },
              ],
            }
          : t
      )
    );
  };

  const handleToggleReaction = (threadId: string, msgId: string, label: string) => {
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
                          ? { ...r, reacted: !r.reacted, count: r.reacted ? r.count - 1 : r.count + 1 }
                          : r
                      ),
                    }
                  : m
              ),
            }
          : t
      )
    );
  };

  const handleUnlockStarPost = (threadId: string, msgId: string, cost: number) => {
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

  const handleConvertViewerToStars = () => {
    if (viewerUsd < 1) return;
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

  const handleTopUpStars = (amount: number, priceLabel: string) => {
    setStarsBalance((s) => s + amount);
    setLedger((prev) => [
      {
        id: `l-${Date.now()}`,
        title: `شحن باقة ${amount} نجمة`,
        source: `دفع إلكتروني (${priceLabel})`,
        amountLabel: `+${amount} ★`,
        isPositive: true,
        timeAgo: 'الآن',
      },
      ...prev,
    ]);
    showToast(`تم شحن +${amount} ★ إلى رصيدك`);
  };

  const handleAcquireGift = (giftName: string, starsCost: number) => {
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
  };

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));

  const isWideView = activeTab === 'explore' || activeTab === 'messages' || activeTab === 'profile' || activeTab === 'wallet';

  const appShell = (
    <div className="app-shell">
      {/* Desktop Right Navigation Sidebar (Instagram Structure) */}
      <aside className="desktop-sidebar" aria-label="القائمة الرئيسية">
        <div>
          <div className="sidebar-logo-wrap">
            <button
              className="sidebar-wordmark-wrap"
              onClick={() => setActiveTab('feed')}
              aria-label="العودة للرئيسية"
            >
              <EgygramLockup size="md" wordmarkId={selectedWordmarkId} />
            </button>
            <button
              className="icon-btn"
              style={{ width: 32, height: 32 }}
              onClick={() => setBrandModalOpen(true)}
              title="عرض الشعار والهوية البصرية"
              aria-label="عرض الشعار والهوية البصرية"
            >
              <PaletteIcon size={16} />
            </button>
          </div>

          <nav className="sidebar-nav-list">
            <button
              className={`sidebar-nav-item ${activeTab === 'feed' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('feed')}
            >
              <HomeIcon size={23} active={activeTab === 'feed'} />
              <span className="sidebar-label">الرئيسية</span>
            </button>

            <button
              className={`sidebar-nav-item ${activeTab === 'explore' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('explore')}
            >
              <SearchIcon size={23} active={activeTab === 'explore'} />
              <span className="sidebar-label">استكشاف وقنوات</span>
            </button>

            <button
              className={`sidebar-nav-item ${activeTab === 'reels' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('reels')}
            >
              <ReelsIcon size={23} active={activeTab === 'reels'} />
              <span className="sidebar-label">الريلز</span>
            </button>

            <button
              className={`sidebar-nav-item ${activeTab === 'messages' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('messages')}
            >
              <MessagesIcon size={23} active={activeTab === 'messages'} />
              <span className="sidebar-label">الرسائل والمجموعات</span>
              {totalUnreadMessages > 0 && (
                <span className="sidebar-badge-dot tabular-nums">{totalUnreadMessages}</span>
              )}
            </button>

            <button
              className="sidebar-nav-item"
              onClick={() => setCreateModalState({ open: true, mode: 'post' })}
            >
              <PlusSquareIcon size={23} />
              <span className="sidebar-label">إنشاء منشور / صفحة</span>
            </button>

            <button
              className={`sidebar-nav-item ${activeTab === 'wallet' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('wallet')}
            >
              <WalletIcon size={23} active={activeTab === 'wallet'} />
              <span className="sidebar-label">المحفظة والأرباح</span>
              <span className="sidebar-badge-gold tabular-nums">{starsBalance} ★</span>
            </button>

            <button
              className={`sidebar-nav-item ${activeTab === 'profile' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              <img
                src={activeIdentity.avatar}
                alt={activeIdentity.name}
                className="avatar-circle"
                width={24}
                height={24}
                style={{
                  width: 24,
                  height: 24,
                  border: activeTab === 'profile' ? '2px solid var(--text-primary)' : 'none',
                }}
              />
              <span className="sidebar-label">الملف والصفحات</span>
            </button>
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
          <div className="header-search-box" onClick={() => setActiveTab('explore')}>
            <SearchIcon size={16} />
            <input type="text" placeholder="ابحث في المنشورات، الصفحات، أو قنوات تليجرام..." readOnly />
          </div>

          <div className="header-actions">
            <button className="wallet-pill" onClick={() => setActiveTab('wallet')} title="رصيدك وأرباح الإعلانات">
              <span className="wallet-pill-cash tabular-nums">${viewerUsd.toFixed(2)} تصفح</span>
              <span className="wallet-divider" />
              <span className="wallet-pill-stars tabular-nums">
                <StarIcon size={13} />
                {starsBalance}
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

            <button className="icon-btn" onClick={() => setActiveTab('messages')} aria-label="الرسائل">
              <MessagesIcon size={20} />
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button onClick={() => setActiveTab('feed')} aria-label="Egygram">
              <EgygramLockup size="sm" wordmarkId={selectedWordmarkId} />
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              className="wallet-pill"
              style={{ padding: '4px 9px', fontSize: 11 }}
              onClick={() => setActiveTab('wallet')}
            >
              <span className="wallet-pill-cash tabular-nums">${viewerUsd.toFixed(2)}</span>
              <span className="wallet-divider" />
              <span className="wallet-pill-stars tabular-nums">{starsBalance} ★</span>
            </button>
            <button
              className="icon-btn"
              style={{ width: 32, height: 32 }}
              onClick={() => setCreateModalState({ open: true, mode: 'post' })}
              aria-label="إنشاء"
            >
              <PlusSquareIcon size={20} />
            </button>
            <button
              className="icon-btn"
              style={{ width: 32, height: 32 }}
              onClick={() => setBrandModalOpen(true)}
              aria-label="الشعار"
            >
              <PaletteIcon size={18} />
            </button>
          </div>
        </header>

        {/* Scrollable Content Region */}
        <div className="mobile-scroll-body">
          <main className={`content-grid ${isWideView ? 'is-wide' : ''}`}>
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
                  onOpenGiftModal={(targetName, postId) =>
                    setGiftModalState({ open: true, targetName, postId })
                  }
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
                          <div className="rail-sub"><span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@{activeIdentity.handle}</span></div>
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

                  {/* Viewer + Creator Earnings Summary Card */}
                  <div className="rail-card">
                    <div className="rail-header">
                      <span className="rail-title">عوائدك اليوم من الإعلانات والنجوم</span>
                      <button
                        style={{ color: 'var(--accent-blue)', fontSize: 12, fontWeight: 600 }}
                        onClick={() => setActiveTab('wallet')}
                      >
                        المحفظة
                      </button>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>رصيد التصفح (15%)</span>
                      <strong className="tabular-nums" style={{ color: 'var(--accent-green)' }}>
                        ${viewerUsd.toFixed(2)}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, fontSize: 13 }}>
                      <span style={{ color: 'var(--text-secondary)' }}>أرباح المحتوى (50%+)</span>
                      <strong className="tabular-nums">${creatorUsd.toFixed(2)}</strong>
                    </div>
                    <button
                      className="btn-secondary"
                      style={{ width: '100%', fontSize: 12 }}
                      onClick={() => setBrandModalOpen(true)}
                    >
                      تغيير رسم كلمة egygram (8 تصاميم حصرية)
                    </button>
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
                    {identities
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
                      ))}
                  </div>
                </aside>
              </>
            )}

            {activeTab === 'explore' && (
              <ExploreView
                onOpenChannel={() => {
                  setActiveThreadId('th-channel-1');
                  setActiveTab('messages');
                }}
                onOpenProfile={() => setActiveTab('profile')}
              />
            )}

            {activeTab === 'reels' && (
              <ReelsView
                reels={reels}
                onToggleLike={(id) =>
                  setReels((prev: ReelItem[]) =>
                    prev.map((r) =>
                      r.id === id
                        ? { ...r, likedByMe: !r.likedByMe, likes: r.likedByMe ? r.likes - 1 : r.likes + 1 }
                        : r
                    )
                  )
                }
                onToggleFollow={(id) =>
                  setReels((prev: ReelItem[]) =>
                    prev.map((r) => (r.id === id ? { ...r, following: !r.following } : r))
                  )
                }
                onOpenGiftModal={(targetName) => setGiftModalState({ open: true, targetName })}
              />
            )}

            {activeTab === 'messages' && (
              <MessagesView
                threads={threads}
                activeThreadId={activeThreadId}
                onSelectThread={(id) => {
                  setActiveThreadId(id);
                  setThreads((prev) => prev.map((t) => (t.id === id ? { ...t, unread: 0 } : t)));
                }}
                onSendMessage={handleSendMessage}
                onToggleReaction={handleToggleReaction}
                onUnlockStarPost={handleUnlockStarPost}
                onOpenGiftModal={(targetName) => setGiftModalState({ open: true, targetName })}
                onOpenCreateGroupOrChannel={() =>
                  setCreateModalState({ open: true, mode: 'community' })
                }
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
                posts={posts}
                ownedGifts={ownedGifts}
                onOpenGiftModal={(targetName) => setGiftModalState({ open: true, targetName })}
              />
            )}

            {activeTab === 'wallet' && (
              <WalletAdsView
                viewerUsd={viewerUsd}
                creatorUsd={creatorUsd}
                starsBalance={starsBalance}
                ledger={ledger}
                onConvertViewerToStars={handleConvertViewerToStars}
                onTopUpStars={handleTopUpStars}
                onSendSelfShowcaseGift={handleAcquireGift}
              />
            )}
          </main>
        </div>

        {/* Mobile Instagram Fixed Bottom 5-Tab Navigation Bar */}
        <nav className="mobile-bottom-nav" aria-label="التنقل السفلي">
          <button
            className="icon-btn"
            onClick={() => setActiveTab('feed')}
            aria-label="الرئيسية"
          >
            <HomeIcon size={24} active={activeTab === 'feed'} />
          </button>
          <button
            className="icon-btn"
            onClick={() => setActiveTab('explore')}
            aria-label="استكشاف"
          >
            <SearchIcon size={24} active={activeTab === 'explore'} />
          </button>
          <button
            className="icon-btn"
            onClick={() => setActiveTab('reels')}
            aria-label="الريلز"
          >
            <ReelsIcon size={24} active={activeTab === 'reels'} />
          </button>
          <button
            className="icon-btn"
            onClick={() => setActiveTab('messages')}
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
          </button>
          <button
            className="icon-btn"
            onClick={() => setActiveTab('profile')}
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
          </button>
        </nav>
      </div>
    </div>
  );

  return (
    <>
      {/* Discreet Top Preview Studio Bar (Desktop + Mobile Simulator + Theme + Brand Sheet) */}
      <div className="studio-topbar">
        <div className="studio-brand-meta">
          <EgygramMark size={24} />
          <strong style={{ fontSize: 14 }}>Egygram</strong>
          <span className="studio-tag">المرحلة 1 · شعار الهرم + رسم الكلمة الحصري</span>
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

          <button className="studio-action-btn" onClick={toggleTheme}>
            {theme === 'light' ? <MoonIcon size={15} /> : <SunIcon size={15} />}
            <span>{theme === 'light' ? 'الوضع الليلي' : 'الوضع النهاري'}</span>
          </button>

          <button className="studio-action-btn" onClick={() => setBrandModalOpen(true)}>
            <PaletteIcon size={15} />
            <span>خط egygram (8 رسومات)</span>
          </button>
        </div>
      </div>

      {/* Main Responsive Stage */}
      <div className={`app-viewport ${deviceMode === 'mobile' ? 'is-mobile-stage' : ''}`}>
        {deviceMode === 'mobile' ? (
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
        selectedWordmarkId={selectedWordmarkId}
        onSelectWordmark={(id) => {
          setSelectedWordmarkId(id);
          const picked = getWordmarkById(id);
          showToast(`تم تطبيق رسم الكلمة #${id}: ${picked.name}`);
        }}
        onClose={() => setBrandModalOpen(false)}
      />

      <CreateModal
        open={createModalState.open}
        initialMode={createModalState.mode}
        activeIdentity={activeIdentity}
        onClose={() => setCreateModalState((s) => ({ ...s, open: false }))}
        onPublishPost={handlePublishPost}
        onCreatePage={handleCreatePage}
        onCreateCommunity={handleCreateCommunity}
      />

      <GiftModal
        open={giftModalState.open}
        targetName={giftModalState.targetName}
        starsBalance={starsBalance}
        onClose={() => setGiftModalState((s) => ({ ...s, open: false }))}
        onSendGift={handleSendGift}
      />

      <StoryViewerModal story={activeStory} onClose={() => setActiveStory(null)} />

      {toast && <div className="toast-banner">{toast}</div>}
    </>
  );
}

export default App;
