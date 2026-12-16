import React, { useState } from 'react';
import { MEDIA } from '../data/media';
import {
  SAVED_COLLECTIONS,
  type Identity,
  type PageShopItem,
  type PostItem,
  type ReelItem,
  type SocialLinks,
} from '../types/social';
import { Gift3DArtwork, Star3D } from './Gift3DVisual';
import {
  BookmarkIcon,
  ChartBarIcon,
  FlameIcon,
  GlobeIcon,
  GridIcon,
  PageFlagIcon,
  ReelsIcon,
  SettingsIcon,
  ShopBagIcon,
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
  starsBalance?: number;
  shopItems?: PageShopItem[];
  onAddShopItem?: (payload: {
    pageId: string;
    title: string;
    description: string;
    priceLabel: string;
    category: string;
  }) => void;
  onInquireShopItem?: (item: PageShopItem, page: Identity) => void;
  onOpenGiftModal: (targetName: string) => void;
}

const SOCIAL_META: { key: keyof SocialLinks; label: string }[] = [
  { key: 'website', label: 'الموقع الرسمي' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'x', label: 'X / Twitter' },
  { key: 'youtube', label: 'YouTube' },
  { key: 'tiktok', label: 'TikTok' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'telegram', label: 'Telegram' },
  { key: 'whatsapp', label: 'WhatsApp' },
];

function safeExternalUrl(raw?: string): string | null {
  const val = (raw || '').trim();
  if (!val) return null;
  if (/^https?:\/\//i.test(val)) return val;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(val)) return `https://${val}`;
  return null;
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
  starsBalance = 0,
  shopItems = [],
  onAddShopItem,
  onInquireShopItem,
  onOpenGiftModal,
}) => {
  const [tab, setTab] = useState<'media' | 'reels' | 'saved' | 'text' | 'gifts' | 'shop'>('media');
  const [savedFilter, setSavedFilter] = useState<string>('الكل');
  const [shopFormOpen, setShopFormOpen] = useState(false);
  const [shopTitle, setShopTitle] = useState('');
  const [shopPrice, setShopPrice] = useState('');
  const [shopCategory, setShopCategory] = useState('منتجات وخدمات');
  const [shopDesc, setShopDesc] = useState('');

  const mediaPosts = posts.filter((p) => p.image);
  const savedPosts = posts.filter(
    (p) =>
      p.savedByMe &&
      (savedFilter === 'الكل' || (p.savedCollection || 'العناصر المحفوظة') === savedFilter)
  );
  const textPosts = posts.filter((p) => p.kind === 'text');
  const activeShopItems = shopItems.filter((item) => item.pageId === activeIdentity.id);
  const coverImage = activeIdentity.coverUrl || MEDIA.postNile;

  const activeSocialEntries = SOCIAL_META.map((item) => {
    const href = safeExternalUrl(activeIdentity.socialLinks?.[item.key]);
    return href ? { ...item, href } : null;
  }).filter((item): item is { key: keyof SocialLinks; label: string; href: string } => Boolean(item));

  const storyHighlights = [
    { id: 'hl-1', title: 'كواليس العمل', thumb: MEDIA.postDesk },
    { id: 'hl-2', title: 'إنجازات المبدعين', thumb: MEDIA.postCoffee },
    { id: 'hl-3', title: 'أجمل اللقطات', thumb: MEDIA.reelCoast },
    { id: 'hl-4', title: 'الهوية البصرية', thumb: MEDIA.postNile },
  ];

  return (
    <div className="profile-shell">
      {/* Facebook-Rich Cover Photo + Overlapping Instagram Avatar Card */}
      <section className="profile-hero-card">
        <div className="profile-cover-hero">
          <img
            src={coverImage}
            alt={`غلاف ${activeIdentity.name}`}
            className="profile-cover-img"
          />
          <div className="profile-cover-scrim" />
          <div className="profile-cover-actions">
            <button
              type="button"
              className="profile-cover-btn"
              onClick={onOpenSettings}
            >
              <SettingsIcon size={14} />
              <span>تعديل الغلاف والملف</span>
            </button>
          </div>
        </div>

        <div className="profile-hero-body">
          <div className="profile-avatar-row">
            <div className="profile-avatar-overlap-wrap">
              <div className="story-ring-wrap">
                <div className="story-ring-inner">
                  <img
                    src={activeIdentity.avatar}
                    alt={activeIdentity.name}
                    className="profile-avatar-overlap"
                  />
                </div>
              </div>
              {activeIdentity.pinnedGiftId && (
                <div
                  className="profile-pinned-gift-badge"
                  title="الشارة المقتناة المثبتة على الحساب"
                >
                  <Gift3DArtwork
                    giftId={activeIdentity.pinnedGiftId}
                    size={32}
                    animated
                  />
                </div>
              )}
            </div>

            <div className="profile-action-cluster">
              <button type="button" className="btn-primary" onClick={onOpenCreatePage}>
                + إنشاء صفحة جديدة
              </button>
              <button type="button" className="btn-secondary" onClick={onOpenSettings}>
                <SettingsIcon size={15} />
                <span>تعديل الحساب والروابط</span>
              </button>
              <button type="button" className="btn-secondary" onClick={onOpenAdsManager}>
                <ChartBarIcon size={15} />
                <span>مدير الإعلانات</span>
              </button>
              <button
                type="button"
                className="btn-gold"
                onClick={() => onOpenGiftModal(activeIdentity.name)}
              >
                <Gift3DArtwork giftId="gift-royal-crown" size={18} animated />
                <span>إرسال هدية 3D</span>
              </button>
            </div>
          </div>

          <div className="profile-identity-meta">
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <h1 className="profile-display-name">
                <span>{activeIdentity.name}</span>
                {activeIdentity.verified && <VerifiedBadge size={18} />}
              </h1>
              {activeIdentity.kind === 'page' && (
                <span className="page-type-tag" style={{ fontSize: 12, padding: '3px 9px' }}>
                  <PageFlagIcon size={12} /> صفحة أعمال رسمية
                </span>
              )}
            </div>

            <div className="profile-handle-line">
              <span dir="ltr" style={{ unicodeBidi: 'isolate', fontWeight: 600 }}>
                @{activeIdentity.handle}
              </span>
              {activeIdentity.location && (
                <span> · {activeIdentity.location}</span>
              )}
              {activeIdentity.ownerName && (
                <span> · {activeIdentity.ownerName}</span>
              )}
            </div>

            {activeIdentity.headline && (
              <div className="profile-headline-text">{activeIdentity.headline}</div>
            )}

            {activeIdentity.category && (
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--accent-blue)', marginTop: 4 }}>
                {activeIdentity.category}
              </div>
            )}

            <p className="profile-bio-text">{activeIdentity.bio}</p>

            {/* Streaks & Earned Badges Pills */}
            {((activeIdentity.streakDays ?? 0) > 0 || (activeIdentity.badges && activeIdentity.badges.length > 0)) && (
              <div className="streak-badges-row">
                {(activeIdentity.streakDays ?? 0) > 0 && (
                  <span className="streak-badge-pill is-flame tabular-nums">
                    <FlameIcon size={14} />
                    <span>سلسلة {activeIdentity.streakDays} يوم متواصل</span>
                  </span>
                )}
                {(activeIdentity.badges || []).map((b) => (
                  <span key={b} className="streak-badge-pill">
                    <VerifiedBadge size={12} />
                    <span>{b}</span>
                  </span>
                ))}
              </div>
            )}

            {/* Verified Social Links Hub */}
            {activeSocialEntries.length > 0 && (
              <div className="social-links-row" aria-label="روابط التواصل الموثقة">
                {activeSocialEntries.map((link) => (
                  <a
                    key={link.key}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="social-link-pill"
                  >
                    <GlobeIcon size={13} />
                    <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{link.label}</span>
                  </a>
                ))}
              </div>
            )}

            {/* Quick Stats Bar (Instagram Counters + 3D Stars Balance) */}
            <div className="profile-stats-card">
              <div className="profile-stat-item">
                <strong className="tabular-nums">
                  {activeIdentity.postsCount.toLocaleString('en-US')}
                </strong>
                <span>منشور</span>
              </div>
              <div className="profile-stat-item">
                <strong className="tabular-nums">
                  {activeIdentity.followersCount.toLocaleString('en-US')}
                </strong>
                <span>متابع</span>
              </div>
              <div className="profile-stat-item">
                <strong className="tabular-nums">
                  {activeIdentity.followingCount.toLocaleString('en-US')}
                </strong>
                <span>يتابع</span>
              </div>
              <div className="profile-stat-item">
                <strong
                  className="tabular-nums"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                >
                  <Star3D size={16} />
                  <span>{starsBalance.toLocaleString('en-US')}</span>
                </strong>
                <span>رصيد النجوم 3D</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Story Highlights Strip */}
      <section className="profile-highlights-strip" aria-label="أبرز اللحظات المثبتة">
        {storyHighlights.map((hl) => (
          <div key={hl.id} className="profile-highlight-item">
            <div className="profile-highlight-ring">
              <img src={hl.thumb} alt={hl.title} />
            </div>
            <span>{hl.title}</span>
          </div>
        ))}
      </section>

      {/* Personal-to-Page Switcher */}
      <div className="profile-pages-strip">
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>
          التبديل السريع بين حسابك الشخصي وصفحاتك ({identities.length})
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {identities.map((item) => (
            <button
              key={item.id}
              type="button"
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
                ({item.kind === 'personal' ? 'شخصي' : 'صفحة'})
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 3D Collectibles Showcase Shelf */}
      <section className="collectibles-shelf-card" aria-label="رف المقتنيات والهدايا 3D">
        <div className="collectibles-shelf-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Star3D size={20} />
            <div>
              <strong style={{ fontSize: 14 }}>رف الهدايا والمقتنيات النادرة 3D ({ownedGifts.length})</strong>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                تحف رقمية مرقّمة ومعتمدة على بروفايلك
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn-gold"
            style={{ padding: '6px 12px', fontSize: 12 }}
            onClick={() => setTab('gifts')}
          >
            عرض المعرض الكامل
          </button>
        </div>

        <div className="collectibles-shelf-grid">
          {ownedGifts.map((gift, i) => (
            <div key={`${gift.name}-${i}`} className="collectible-mini-card">
              <Gift3DArtwork giftName={gift.name} size={48} animated />
              <div style={{ minWidth: 0 }}>
                <div className="collectible-mini-title">{gift.name}</div>
                <div className="collectible-mini-sub tabular-nums">
                  {gift.edition} · {gift.stars.toLocaleString('en-US')} ★
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Instagram Profile Tabs */}
      <div className="profile-tabs">
        <button
          type="button"
          className={`profile-tab-btn ${tab === 'media' ? 'is-active' : ''}`}
          onClick={() => setTab('media')}
        >
          <GridIcon size={16} />
          <span>المنشورات</span>
        </button>
        <button
          type="button"
          className={`profile-tab-btn ${tab === 'reels' ? 'is-active' : ''}`}
          onClick={() => setTab('reels')}
        >
          <ReelsIcon size={16} />
          <span>الريلز</span>
        </button>
        <button
          type="button"
          className={`profile-tab-btn ${tab === 'saved' ? 'is-active' : ''}`}
          onClick={() => setTab('saved')}
        >
          <BookmarkIcon size={16} />
          <span>المحفوظات ({savedPosts.length})</span>
        </button>
        <button
          type="button"
          className={`profile-tab-btn ${tab === 'text' ? 'is-active' : ''}`}
          onClick={() => setTab('text')}
        >
          <TextPostIcon size={16} />
          <span>النصوص</span>
        </button>
        <button
          type="button"
          className={`profile-tab-btn ${tab === 'gifts' ? 'is-active' : ''}`}
          onClick={() => setTab('gifts')}
        >
          <Star3D size={16} />
          <span>الهدايا 3D</span>
        </button>
        {activeIdentity.kind === 'page' && (
          <button
            type="button"
            className={`profile-tab-btn ${tab === 'shop' ? 'is-active' : ''}`}
            onClick={() => setTab('shop')}
          >
            <ShopBagIcon size={16} />
            <span>المتجر ({activeShopItems.length})</span>
          </button>
        )}
      </div>

      {/* Tab Content */}
      {tab === 'media' && (
        <div className="ig-photo-grid">
          {mediaPosts.map((p) => (
            <div key={p.id} className="ig-grid-tile">
              <img src={p.image} alt={p.authorName} />
              <div className="ig-grid-overlay tabular-nums">
                {p.likes.toLocaleString('en-US')} إعجاب
              </div>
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

      {tab === 'saved' && (
        <div style={{ marginTop: 12 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
            {['الكل', ...SAVED_COLLECTIONS].map((col) => (
              <button
                key={col}
                type="button"
                className={`mood-chip ${savedFilter === col ? 'is-active' : ''}`}
                style={{ padding: '4px 11px', fontSize: 12 }}
                onClick={() => setSavedFilter(col)}
              >
                {col}
              </button>
            ))}
          </div>
          {savedPosts.length > 0 ? (
            <div className="ig-photo-grid">
              {savedPosts.map((p) => (
                <div key={p.id} className="ig-grid-tile">
                  <img src={p.image || p.authorAvatar} alt={p.authorName} />
                  <div className="ig-grid-overlay">
                    {p.text.slice(0, 48)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="metric-card" style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
              لا توجد عناصر محفوظة في هذا المجلد بعد — اضغط أيقونة الحفظ على أي منشور في الخلاصة.
            </div>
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
            <div key={idx} className="gift-tile gift-tile-3d">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Gift3DArtwork giftName={g.name} size={58} animated />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                    <strong style={{ fontSize: 14 }}>{g.name}</strong>
                    <span style={{ color: 'var(--accent-gold)', fontWeight: 700, fontSize: 13 }} className="tabular-nums">
                      {g.stars.toLocaleString('en-US')} ★
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                    النسخة الموثّقة: {g.edition} · معروضة في واجهة البروفايل 3D
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {tab === 'shop' && activeIdentity.kind === 'page' && (
        <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <strong style={{ fontSize: 15 }}>متجر وخدمات {activeIdentity.name}</strong>
            {onAddShopItem && (
              <button
                type="button"
                className="btn-primary"
                style={{ fontSize: 12, padding: '6px 12px' }}
                onClick={() => setShopFormOpen((o) => !o)}
              >
                {shopFormOpen ? 'إلغاء' : '+ إضافة منتج أو خدمة'}
              </button>
            )}
          </div>

          {shopFormOpen && onAddShopItem && (
            <form
              className="metric-card"
              onSubmit={(e) => {
                e.preventDefault();
                if (!shopTitle.trim() || !shopPrice.trim()) return;
                onAddShopItem({
                  pageId: activeIdentity.id,
                  title: shopTitle.trim(),
                  priceLabel: shopPrice.trim(),
                  category: shopCategory.trim() || 'منتجات وخدمات',
                  description: shopDesc.trim(),
                });
                setShopTitle('');
                setShopPrice('');
                setShopDesc('');
                setShopFormOpen(false);
              }}
            >
              <div className="form-grid-2">
                <div className="form-field">
                  <label>اسم المنتج / الخدمة</label>
                  <input
                    className="form-input"
                    value={shopTitle}
                    onChange={(e) => setShopTitle(e.target.value)}
                    placeholder="مثال: باقة تصميم تطبيق كامل"
                    required
                  />
                </div>
                <div className="form-field">
                  <label>السعر</label>
                  <input
                    className="form-input"
                    dir="ltr"
                    value={shopPrice}
                    onChange={(e) => setShopPrice(e.target.value)}
                    placeholder="$199 · 950 ج.م"
                    required
                  />
                </div>
              </div>
              <div className="form-grid-2">
                <div className="form-field">
                  <label>التصنيف</label>
                  <input
                    className="form-input"
                    value={shopCategory}
                    onChange={(e) => setShopCategory(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label>وصف مختصر</label>
                  <input
                    className="form-input"
                    value={shopDesc}
                    onChange={(e) => setShopDesc(e.target.value)}
                    placeholder="التفاصيل أو مدة التسليم"
                  />
                </div>
              </div>
              <button type="submit" className="btn-primary">
                حفظ وعرض في متجر الصفحة
              </button>
            </form>
          )}

          {activeShopItems.length > 0 ? (
            <div className="page-shop-grid">
              {activeShopItems.map((item) => (
                <div key={item.id} className="page-shop-card">
                  {item.imageUrl && (
                    <img src={item.imageUrl} alt={item.title} className="page-shop-img" />
                  )}
                  <div className="page-shop-body">
                    <span className="pill-badge" style={{ alignSelf: 'flex-start', fontSize: 10.5 }}>
                      {item.category}
                    </span>
                    <strong style={{ fontSize: 14 }}>{item.title}</strong>
                    {item.description && (
                      <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.45 }}>
                        {item.description}
                      </p>
                    )}
                    <div className="page-shop-foot">
                      <span className="tabular-nums" dir="ltr" style={{ fontWeight: 700, fontSize: 13.5 }}>
                        {item.priceLabel}
                      </span>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ padding: '6px 12px', fontSize: 12 }}
                        onClick={() => onInquireShopItem?.(item, activeIdentity)}
                      >
                        اطلب عبر الرسائل
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="metric-card" style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
              لا توجد منتجات مضافة في هذه الصفحة بعد — أضف منتجك أو خدمتك الآن لتبدأ بتلقي الطلبات من الدردشة.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
