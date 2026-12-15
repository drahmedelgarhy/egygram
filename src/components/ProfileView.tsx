import React, { useState } from 'react';
import { MEDIA } from '../data/media';
import type { Identity, PostItem, ReelItem } from '../types/social';
import {
  ChartBarIcon,
  GiftIcon,
  GridIcon,
  PageFlagIcon,
  ReelsIcon,
  SettingsIcon,
  StarIcon,
  TextPostIcon,
  VerifiedBadge,
} from './Icons';

interface ProfileViewProps {
  identities: Identity[];
  activeIdentity: Identity;
  onSwitchIdentity: (id: string) => void;
  onOpenCreatePage: () => void;
  onOpenSettings: () => void;
  onOpenAdsManager: () => void;
  posts: PostItem[];
  reels?: ReelItem[];
  ownedGifts: { name: string; edition: string; stars: number }[];
  onOpenGiftModal: (targetName: string) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  identities,
  activeIdentity,
  onSwitchIdentity,
  onOpenCreatePage,
  onOpenSettings,
  onOpenAdsManager,
  posts,
  reels = [],
  ownedGifts,
  onOpenGiftModal,
}) => {
  const [tab, setTab] = useState<'media' | 'reels' | 'text' | 'gifts'>('media');

  const mediaPosts = posts.filter((p) => p.image);
  const textPosts = posts.filter((p) => p.kind === 'text');

  return (
    <div className="profile-shell">
      {/* 100% Instagram Profile Header Geometry */}
      <div className="profile-header-grid">
        <div className="story-ring-wrap">
          <div className="story-ring-inner">
            <img
              src={activeIdentity.avatar}
              alt={activeIdentity.name}
              className="profile-avatar-lg"
            />
          </div>
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span>{activeIdentity.name}</span>
              {activeIdentity.verified && <VerifiedBadge size={17} />}
            </h1>
            {activeIdentity.kind === 'page' && (
              <span className="page-type-tag" style={{ fontSize: 12, padding: '3px 9px' }}>
                <PageFlagIcon size={12} /> صفحة رسمية
              </span>
            )}
          </div>

          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 3 }}>
            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@{activeIdentity.handle}</span>
            {activeIdentity.ownerName && ` · ${activeIdentity.ownerName}`}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            <button className="btn-primary" onClick={onOpenCreatePage}>
              + إنشاء صفحة جديدة
            </button>
            <button className="btn-secondary" onClick={onOpenSettings}>
              <SettingsIcon size={15} />
              <span>تعديل الحساب والصلاحيات</span>
            </button>
            <button className="btn-secondary" onClick={onOpenAdsManager}>
              <ChartBarIcon size={15} />
              <span>إطلاق إعلان</span>
            </button>
            <button
              className="btn-gold"
              onClick={() => onOpenGiftModal(activeIdentity.name)}
            >
              <GiftIcon size={15} />
              <span>إرسال هدية</span>
            </button>
          </div>

          {/* 3 Instagram Counters */}
          <div className="profile-stats-row">
            <div className="profile-stat">
              <strong className="tabular-nums">{activeIdentity.postsCount}</strong>
              <span>منشورات</span>
            </div>
            <div className="profile-stat">
              <strong className="tabular-nums">{activeIdentity.followersCount.toLocaleString('en-US')}</strong>
              <span>متابع</span>
            </div>
            <div className="profile-stat">
              <strong className="tabular-nums">{activeIdentity.followingCount}</strong>
              <span>يتابع</span>
            </div>
          </div>

          {/* Facebook-Grade Clear Bio */}
          {activeIdentity.category && (
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent-blue)', marginBottom: 4 }}>
              {activeIdentity.category}
            </div>
          )}
          <div style={{ fontSize: 15, lineHeight: 1.4667, whiteSpace: 'pre-line' }}>
            {activeIdentity.bio}
          </div>
        </div>
      </div>

      {/* Facebook-Style Personal Account ↔ Pages Switcher */}
      <div style={{ marginTop: 16 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
          التبديل السريع بين الحساب الشخصي والصفحات المُدارة:
        </div>
        <div className="pages-switcher-strip">
          {identities.map((item) => (
            <button
              key={item.id}
              className={`page-pill ${item.id === activeIdentity.id ? 'is-active' : ''}`}
              onClick={() => onSwitchIdentity(item.id)}
            >
              <img
                src={item.avatar}
                alt={item.name}
                className="avatar-circle"
                width={22}
                height={22}
                style={{ width: 22, height: 22 }}
              />
              <span>{item.name}</span>
              <span style={{ fontSize: 11, opacity: 0.75 }}>
                ({item.kind === 'personal' ? 'حساب شخصي' : 'صفحة'})
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Telegram-Style Collectible Gifts Shelf */}
      <div
        style={{
          marginTop: 8,
          padding: 12,
          borderRadius: 10,
          background: 'var(--bg-elevated)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
          <StarIcon size={16} />
          <span>مقتنيات الهدايا النادرة في البروفايل ({ownedGifts.length})</span>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {ownedGifts.map((gift, i) => (
            <span
              key={i}
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-hairline)',
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {gift.name} · {gift.edition}
            </span>
          ))}
        </div>
      </div>

      {/* Instagram Profile Tabs */}
      <div className="profile-tabs">
        <button
          className={`profile-tab-btn ${tab === 'media' ? 'is-active' : ''}`}
          onClick={() => setTab('media')}
        >
          <GridIcon size={16} />
          <span>المنشورات</span>
        </button>
        <button
          className={`profile-tab-btn ${tab === 'reels' ? 'is-active' : ''}`}
          onClick={() => setTab('reels')}
        >
          <ReelsIcon size={16} />
          <span>الريلز</span>
        </button>
        <button
          className={`profile-tab-btn ${tab === 'text' ? 'is-active' : ''}`}
          onClick={() => setTab('text')}
        >
          <TextPostIcon size={16} />
          <span>النصوص</span>
        </button>
        <button
          className={`profile-tab-btn ${tab === 'gifts' ? 'is-active' : ''}`}
          onClick={() => setTab('gifts')}
        >
          <GiftIcon size={16} />
          <span>الهدايا</span>
        </button>
      </div>

      {/* Tab Content */}
      {tab === 'media' && (
        <div className="ig-photo-grid">
          {mediaPosts.map((p) => (
            <div key={p.id} className="ig-grid-tile">
              <img src={p.image} alt={p.authorName} />
              <div className="ig-grid-overlay tabular-nums">{p.likes.toLocaleString('en-US')} إعجاب</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'reels' && (
        <div className="ig-photo-grid">
          {reels.length > 0 ? (
            reels.slice(0, 9).map((r) => (
              <div key={r.id} className="ig-grid-tile">
                <img src={r.image} alt={r.title} />
                <div className="ig-grid-overlay tabular-nums">{r.viewsLabel}</div>
              </div>
            ))
          ) : (
            <>
              <div className="ig-grid-tile">
                <img src={MEDIA.reelCoast} alt="ريلز الساحل" />
                <div className="ig-grid-overlay tabular-nums">412 ألف مشاهدة</div>
              </div>
              <div className="ig-grid-tile">
                <img src={MEDIA.reelBarista} alt="ريلز القهوة" />
                <div className="ig-grid-overlay tabular-nums">268 ألف مشاهدة</div>
              </div>
              <div className="ig-grid-tile">
                <img src={MEDIA.postNile} alt="ريلز النيل" />
                <div className="ig-grid-overlay tabular-nums">95 ألف مشاهدة</div>
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'text' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 12 }}>
          {textPosts.map((tp) => (
            <div key={tp.id} className="post-text-card-featured" style={{ margin: 0 }}>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>
                {tp.authorName} · {tp.timeAgo}
              </div>
              {tp.text}
            </div>
          ))}
        </div>
      )}

      {tab === 'gifts' && (
        <div className="gifts-catalog" style={{ marginTop: 12 }}>
          {ownedGifts.map((g, idx) => (
            <div key={idx} className="gift-tile">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <strong style={{ fontSize: 14 }}>{g.name}</strong>
                <span style={{ color: 'var(--accent-gold)', fontWeight: 700, fontSize: 13 }}>
                  {g.stars} ★
                </span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                النسخة الموثّقة: {g.edition} · قابلة للعرض وإعادة التداول بالنجوم
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
