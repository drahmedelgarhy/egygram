import React, { useState } from 'react';
import { MEDIA } from '../data/media';
import { EyeIcon, MegaphoneIcon, PageFlagIcon, SearchIcon, UsersIcon, VerifiedBadge } from './Icons';

interface ExploreViewProps {
  onOpenChannel: () => void;
  onOpenProfile: () => void;
}

const EXPLORE_ITEMS = [
  { id: 'ex-1', image: MEDIA.postNile, title: 'غروب النيل في الزمالك', tag: 'صور', metric: '42.1 ألف' },
  { id: 'ex-2', image: MEDIA.reelCoast, title: 'الساحل الشمالي', tag: 'ريلز', metric: '412 ألف' },
  { id: 'ex-3', image: MEDIA.postCoffee, title: 'قهوة الزمالك المختصة', tag: 'صفحة', metric: '19.5 ألف' },
  { id: 'ex-4', image: MEDIA.postDesk, title: 'استوديو مدار للتصميم', tag: 'صفحة', metric: '48.2 ألف' },
  { id: 'ex-5', image: MEDIA.reelBarista, title: 'فن اللاتيه', tag: 'ريلز', metric: '268 ألف' },
  { id: 'ex-6', image: MEDIA.avatarSara, title: 'تصوير معماري في القاهرة', tag: 'صور', metric: '31.4 ألف' },
];

const DIRECTORY_ITEMS = [
  {
    id: 'dir-1',
    type: 'channel' as const,
    name: 'قناة أخبار الاقتصاد والتقنية',
    meta: '128.4 ألف مشترك · مشاركة أرباح إعلانية مفعّلة',
    avatar: MEDIA.avatarOmar,
  },
  {
    id: 'dir-2',
    type: 'page' as const,
    name: 'استوديو مدار للتصميم',
    meta: '48.2 ألف متابع · صفحة أعمال رسمية',
    avatar: MEDIA.postDesk,
  },
  {
    id: 'dir-3',
    type: 'group' as const,
    name: 'مجتمع رواد التقنية العرب',
    meta: '3,420 عضو · 3 مواضيع نقاش نشطة',
    avatar: MEDIA.avatarAhmed,
  },
];

export const ExploreView: React.FC<ExploreViewProps> = ({ onOpenChannel, onOpenProfile }) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'الكل' | 'ريلز' | 'صفحة' | 'صور'>('الكل');
  const [joinedIds, setJoinedIds] = useState<string[]>(['dir-1']);

  const filteredGrid = EXPLORE_ITEMS.filter((item) => {
    const matchFilter = filter === 'الكل' || item.tag === filter;
    const matchQuery = !query.trim() || item.title.includes(query.trim());
    return matchFilter && matchQuery;
  });

  const toggleJoin = (id: string) => {
    setJoinedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Search + Category Pills */}
      <div
        style={{
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          borderRadius: 12,
          padding: 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div className="header-search-box" style={{ maxWidth: '100%', height: 40 }}>
          <SearchIcon size={18} />
          <input
            type="text"
            placeholder="ابحث عن أشخاص، صفحات، قنوات تليجرام، أو ريلز..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>
          {(['الكل', 'ريلز', 'صفحة', 'صور'] as const).map((cat) => (
            <button
              key={cat}
              className={`mood-chip ${filter === cat ? 'is-active' : ''}`}
              onClick={() => setFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Instagram 3-Column Visual Grid */}
      <div className="ig-photo-grid" style={{ borderRadius: 10, overflow: 'hidden' }}>
        {filteredGrid.map((item) => (
          <div key={item.id} className="ig-grid-tile">
            <img src={item.image} alt={item.title} />
            <div className="ig-grid-overlay" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <EyeIcon size={12} />
              <span className="tabular-nums">{item.metric}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Channels, Pages & Groups Directory */}
      <div className="rail-card">
        <div className="rail-header">
          <span className="rail-title">أبرز القنوات والصفحات والمجموعات الرائجة</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {DIRECTORY_ITEMS.map((entry) => {
            const isJoined = joinedIds.includes(entry.id);
            return (
              <div key={entry.id} className="rail-row">
                <div
                  className="rail-row-info"
                  style={{ cursor: 'pointer' }}
                  onClick={entry.type === 'page' ? onOpenProfile : onOpenChannel}
                >
                  <img
                    src={entry.avatar}
                    alt={entry.name}
                    className="avatar-circle"
                    width={42}
                    height={42}
                    style={{ width: 42, height: 42 }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div className="rail-name" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span>{entry.name}</span>
                      <VerifiedBadge size={13} />
                    </div>
                    <div className="rail-sub" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      {entry.type === 'channel' && <MegaphoneIcon size={12} />}
                      {entry.type === 'page' && <PageFlagIcon size={12} />}
                      {entry.type === 'group' && <UsersIcon size={12} />}
                      <span>{entry.meta}</span>
                    </div>
                  </div>
                </div>
                <button
                  className={isJoined ? 'btn-secondary' : 'btn-primary'}
                  style={{ padding: '6px 14px', fontSize: 13 }}
                  onClick={() => toggleJoin(entry.id)}
                >
                  {isJoined ? 'منضم ✓' : 'متابعة'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
