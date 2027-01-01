import React, { useMemo, useState } from 'react';
import { TRENDING_HASHTAGS } from '../data/mockData';
import type {
  ChatThread,
  DiscoverPerson,
  Identity,
  NearbyPersonItem,
  NearbyPrivacyState,
  PostItem,
  ReelItem,
  WeeklyChallengeItem,
} from '../types/social';
import { Gift3DArtwork } from './Gift3DVisual';
import {
  EyeIcon,
  HashtagIcon,
  LocationPinIcon,
  MegaphoneIcon,
  PageFlagIcon,
  ReelsIcon,
  SearchIcon,
  TrophyIcon,
  UsersIcon,
  VerifiedBadge,
} from './Icons';
import { NearbyRadarView } from './NearbyRadarView';
import { TargetedPlacementAdSlot } from './TargetedPlacementAdSlot';

interface ExploreViewProps {
  query: string;
  onQueryChange: (q: string) => void;
  posts: PostItem[];
  reels: ReelItem[];
  identities: Identity[];
  threads: ChatThread[];
  people: DiscoverPerson[];
  challenges?: WeeklyChallengeItem[];
  initialSubView?: 'search' | 'nearby';
  onSubViewChange?: (sub: 'search' | 'nearby') => void;
  myAvatar?: string;
  myName?: string;
  nearbyState?: NearbyPrivacyState;
  nearbyPeople?: NearbyPersonItem[];
  isLoadingGps?: boolean;
  onUpdateNearbyState?: (patch: Partial<NearbyPrivacyState>) => void;
  onRefreshGps?: () => void;
  onToggleFollowNearby?: (personId: string) => void;
  onMessageNearby?: (person: NearbyPersonItem) => void;
  onJoinChallenge?: (hashtag: string) => void;
  onToggleFollowPerson: (personId: string) => void;
  onOpenThread: (threadId: string) => void;
  onOpenProfileIdentity: (identityId: string) => void;
  onOpenReels: (reelIndex?: number) => void;
}

type ExploreFilter = 'الكل' | 'أشخاص' | 'صفحات' | 'مجموعات وقنوات' | 'منشورات وكليبس' | 'هاشتاجات';

const RECENT_SEARCHES = ['القاهرة', 'استوديو مدار', 'قهوة', 'إيجي غرام'];

export const ExploreView: React.FC<ExploreViewProps> = ({
  query,
  onQueryChange,
  posts,
  reels,
  identities,
  threads,
  people,
  challenges = [],
  initialSubView = 'search',
  onSubViewChange,
  myAvatar = '',
  myName = '',
  nearbyState,
  nearbyPeople = [],
  isLoadingGps = false,
  onUpdateNearbyState,
  onRefreshGps,
  onToggleFollowNearby,
  onMessageNearby,
  onJoinChallenge,
  onToggleFollowPerson,
  onOpenThread,
  onOpenProfileIdentity,
  onOpenReels,
}) => {
  const [subView, setSubView] = useState<'search' | 'nearby'>(initialSubView);
  const [lastInitialSubView, setLastInitialSubView] = useState<'search' | 'nearby'>(initialSubView);
  const [filter, setFilter] = useState<ExploreFilter>('الكل');

  if (initialSubView !== lastInitialSubView) {
    setLastInitialSubView(initialSubView);
    setSubView(initialSubView);
  }

  const keywords = useMemo(() => {
    const normalized = query.trim().replace(/^#/, '').replace(/_/g, ' ').toLowerCase();
    return normalized ? normalized.split(/\s+/).filter(Boolean) : [];
  }, [query]);

  const matchesText = (...fields: (string | undefined)[]) => {
    if (keywords.length === 0) return true;
    const blob = fields.filter(Boolean).join(' ').toLowerCase();
    return keywords.some((kw) => blob.includes(kw));
  };

  const filteredPeople = people.filter((p) => matchesText(p.name, p.handle, p.bio));
  const managedPages = identities.filter(
    (idn) => idn.kind === 'page' && matchesText(idn.name, idn.handle, idn.category, idn.bio)
  );
  const filteredThreads = threads.filter((th) => matchesText(th.title, th.subtitle));
  const filteredReels = reels
    .map((r, idx) => ({ reel: r, index: idx }))
    .filter(({ reel }) => matchesText(reel.title, reel.caption, reel.authorName));
  const filteredPosts = posts.filter((p) =>
    matchesText(p.authorName, p.text, p.location, p.pageCategory)
  );
  const filteredHashtags = TRENDING_HASHTAGS.filter((h) => matchesText(h.tag, h.category));

  const showSection = (target: ExploreFilter) => filter === 'الكل' || filter === target;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Clean Mode Switch: Explore Search vs People Nearby Radar */}
      {nearbyState && onUpdateNearbyState && (
        <div className="explore-subview-bar">
          <a
            href="/explore"
            className={`explore-subview-btn ${subView === 'search' ? 'is-active' : ''}`}
            style={{ textDecoration: 'none' }}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                setSubView('search');
                onSubViewChange?.('search');
              }
            }}
          >
            <SearchIcon size={15} active={subView === 'search'} />
            <span>استكشاف وبحث</span>
          </a>
          <a
            href="/nearby"
            className={`explore-subview-btn ${subView === 'nearby' ? 'is-active' : ''}`}
            style={{ textDecoration: 'none' }}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                setSubView('nearby');
                onSubViewChange?.('nearby');
              }
            }}
          >
            <LocationPinIcon size={15} active={subView === 'nearby'} />
            <span>الأشخاص القريبون</span>
            {nearbyState.discoverable && <span className="nearby-live-dot" />}
          </a>
        </div>
      )}

      {subView === 'nearby' && nearbyState && onUpdateNearbyState ? (
        <NearbyRadarView
          myAvatar={myAvatar}
          myName={myName}
          nearbyState={nearbyState}
          nearbyPeople={nearbyPeople}
          isLoadingGps={isLoadingGps}
          onUpdateNearbyState={onUpdateNearbyState}
          onRefreshGps={() => onRefreshGps?.()}
          onToggleFollowNearby={(id) => onToggleFollowNearby?.(id)}
          onMessageNearby={(p) => onMessageNearby?.(p)}
        />
      ) : (
        <>
      {/* Unified Search Bar + Category Chips + Recent Searches */}
      <div className="metric-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="header-search-box" style={{ maxWidth: '100%', height: 42 }}>
          <SearchIcon size={18} />
          <input
            type="text"
            placeholder="ابحث عن أشخاص (@handle)، صفحات، قنوات ومجتمعات، كليبس، أو هاشتاج..."
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-blue)', flexShrink: 0 }}
            >
              مسح
            </button>
          )}
        </div>

        {/* Filter Chips */}
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
          {(['الكل', 'أشخاص', 'صفحات', 'مجموعات وقنوات', 'منشورات وكليبس', 'هاشتاجات'] as ExploreFilter[]).map(
            (cat) => (
              <button
                key={cat}
                className={`mood-chip ${filter === cat ? 'is-active' : ''}`}
                onClick={() => setFilter(cat)}
              >
                {cat}
              </button>
            )
          )}
        </div>

        {/* Recent Searches */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: 12 }}>
          <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>بحث سريع:</span>
          {RECENT_SEARCHES.map((term) => (
            <button
              key={term}
              type="button"
              className="topic-pill"
              onClick={() => onQueryChange(term)}
            >
              {term}
            </button>
          ))}
        </div>
      </div>

      {/* Targeted Explore Placement Ad Slot */}
      {filter === 'الكل' && <TargetedPlacementAdSlot placement="explore" compact />}

      {/* Weekly Community Challenges */}
      {challenges.length > 0 && filter === 'الكل' && (
        <div className="rail-card">
          <div className="rail-header">
            <span className="rail-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <TrophyIcon size={16} />
              <span>التحديات الأسبوعية للمجتمع (Weekly Challenges)</span>
            </span>
          </div>
          <div className="challenges-grid">
            {challenges.map((ch) => (
              <div key={ch.id} className="challenge-card">
                <Gift3DArtwork giftId={ch.prizeGiftId} size={56} animated />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: 14 }}>{ch.title}</strong>
                    <span className="pill-badge" style={{ color: 'var(--accent-blue)' }}>{ch.hashtag}</span>
                  </div>
                  <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: '4px 0 8px', lineHeight: 1.45 }}>
                    {ch.description}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ fontSize: 12, color: 'var(--accent-gold)', fontWeight: 700 }} className="tabular-nums">
                      الجائزة: {ch.prizeLabel} · {ch.entriesCount} مشاركة · {ch.endsLabel}
                    </span>
                    {onJoinChallenge && (
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ padding: '5px 12px', fontSize: 12 }}
                        onClick={() => onJoinChallenge(ch.hashtag)}
                      >
                        شارك الآن
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Trending Hashtags */}
      {showSection('هاشتاجات') && filteredHashtags.length > 0 && (
        <div className="rail-card">
          <div className="rail-header">
            <span className="rail-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <HashtagIcon size={15} />
              <span>الهاشتاجات الرائجة الآن</span>
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 8 }}>
            {filteredHashtags.map((item) => (
              <button
                key={item.tag}
                type="button"
                onClick={() => {
                  onQueryChange(item.tag);
                  setFilter('منشورات وكليبس');
                }}
                style={{
                  textAlign: 'start',
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'var(--bg-elevated)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                }}
              >
                <strong style={{ fontSize: 14, color: 'var(--accent-blue)' }}>{item.tag}</strong>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {item.postsCount} · {item.category}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Visual Media & Clips Discovery Grid */}
      {showSection('منشورات وكليبس') && (filteredReels.length > 0 || filteredPosts.length > 0) && (
        <div className="rail-card">
          <div className="rail-header">
            <span className="rail-title">استكشاف الصور ومقاطع كليبس ({filteredReels.length + filteredPosts.filter((p) => p.image).length})</span>
          </div>
          <div className="ig-photo-grid" style={{ borderRadius: 10, overflow: 'hidden' }}>
            {filteredReels.map(({ reel, index }) => (
              <button
                key={reel.id}
                type="button"
                className="ig-grid-tile"
                onClick={() => onOpenReels(index)}
                title={reel.title}
              >
                <img src={reel.image} alt={reel.title} />
                <div className="ig-grid-overlay" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <ReelsIcon size={12} />
                  <span>{reel.viewsLabel}</span>
                </div>
              </button>
            ))}
            {filteredPosts
              .filter((p) => p.image)
              .map((post) => (
                <div key={post.id} className="ig-grid-tile" title={post.text}>
                  <img src={post.image} alt={post.authorName} />
                  <div className="ig-grid-overlay" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <EyeIcon size={12} />
                    <span className="tabular-nums">{post.likes.toLocaleString('en-US')} إعجاب</span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* People Directory */}
      {showSection('أشخاص') && filteredPeople.length > 0 && (
        <div className="rail-card">
          <div className="rail-header">
            <span className="rail-title">أشخاص ومبدعون ({filteredPeople.length})</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filteredPeople.map((person) => (
              <div key={person.id} className="rail-row">
                <div className="rail-row-info">
                  <img
                    src={person.avatar}
                    alt={person.name}
                    className="avatar-circle"
                    width={42}
                    height={42}
                    style={{ width: 42, height: 42 }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div className="rail-name" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span>{person.name}</span>
                      {person.verified && <VerifiedBadge size={13} />}
                    </div>
                    <div className="rail-sub">
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@{person.handle}</span> · {person.followersLabel}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className={person.following ? 'btn-secondary' : 'btn-primary'}
                  style={{ padding: '6px 14px', fontSize: 12 }}
                  onClick={() => onToggleFollowPerson(person.id)}
                >
                  {person.following ? 'متابَع ✓' : 'متابعة'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pages Directory */}
      {showSection('صفحات') && managedPages.length > 0 && (
        <div className="rail-card">
          <div className="rail-header">
            <span className="rail-title">الصفحات الرسمية للأعمال والمحتوى ({managedPages.length})</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {managedPages.map((page) => (
              <div key={page.id} className="rail-row">
                <div
                  className="rail-row-info"
                  style={{ cursor: 'pointer' }}
                  onClick={() => onOpenProfileIdentity(page.id)}
                >
                  <img
                    src={page.avatar}
                    alt={page.name}
                    className="avatar-circle"
                    width={42}
                    height={42}
                    style={{ width: 42, height: 42 }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div className="rail-name" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span>{page.name}</span>
                      {page.verified && <VerifiedBadge size={13} />}
                    </div>
                    <div className="rail-sub" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <PageFlagIcon size={12} />
                      <span>
                        {page.category} · {page.followersCount.toLocaleString('en-US')} متابع
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '6px 12px', fontSize: 12 }}
                  onClick={() => onOpenProfileIdentity(page.id)}
                >
                  عرض الصفحة
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Groups & Broadcast Channels Directory */}
      {showSection('مجموعات وقنوات') && filteredThreads.length > 0 && (
        <div className="rail-card">
          <div className="rail-header">
            <span className="rail-title">مجموعات الدردشة وقنوات البث ({filteredThreads.length})</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filteredThreads.map((th) => (
              <div key={th.id} className="rail-row">
                <div
                  className="rail-row-info"
                  style={{ cursor: 'pointer' }}
                  onClick={() => onOpenThread(th.id)}
                >
                  <img
                    src={th.avatar}
                    alt={th.title}
                    className="avatar-circle"
                    width={42}
                    height={42}
                    style={{ width: 42, height: 42 }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div className="rail-name" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span>{th.title}</span>
                      {th.verified && <VerifiedBadge size={13} />}
                    </div>
                    <div className="rail-sub" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      {th.kind === 'channel' ? <MegaphoneIcon size={12} /> : <UsersIcon size={12} />}
                      <span>{th.subtitle}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ padding: '6px 14px', fontSize: 12 }}
                  onClick={() => onOpenThread(th.id)}
                >
                  دخول
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};
