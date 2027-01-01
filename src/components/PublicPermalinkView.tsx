import React, { useEffect, useMemo, useState } from 'react';
import { GIFT_CATALOG } from '../data/mockData';
import {
  applyDynamicEntitySeo,
  AUTHORITATIVE_SITELINKS,
  DEFAULT_OG_IMAGE,
  SITE_ORIGIN,
  syncDocumentSeo,
  type PublicDiscoveryRoute,
} from '../lib/seo';
import { supabase } from '../lib/supabase';
import { EgygramLockup } from './BrandLogo';
import { Gift3DArtwork, Star3D } from './Gift3DVisual';
import {
  CheckCircleIcon,
  CommentIcon,
  GlobeIcon,
  HeartIcon,
  LiveBroadcastIcon,
  LocationPinIcon,
  LockIcon,
  MegaphoneIcon,
  ReelsIcon,
  ShareIcon,
  ShieldCheckIcon,
  UsersIcon,
  VerifiedBadge,
} from './Icons';
import type { LegalPageRoute } from './LegalPagesView';

interface PublicPermalinkViewProps {
  route: PublicDiscoveryRoute;
  theme: 'light' | 'dark';
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onBackToApp: () => void;
  onNavigatePath: (path: string) => void;
  onOpenLegalPage: (page: LegalPageRoute) => void;
}

interface PublicEntityResponse {
  found: boolean;
  kind?: string;
  is_private?: boolean;
  indexable?: boolean;
  canonical_path?: string;
  entity?: Record<string, unknown>;
  posts?: Record<string, unknown>[];
  clips?: Record<string, unknown>[];
  messages?: Record<string, unknown>[];
}

interface SitemapBatchItem {
  loc_path: string;
  lastmod: string;
  title: string;
  summary: string;
  thumbnail_url?: string;
  content_url?: string;
  duration_sec?: number;
}

const CURRENT_YEAR = new Date().getFullYear();

const CREATOR_FAQ_ITEMS = [
  {
    qAr: 'ما هو قسم كليبس (Egygram Clips) وكيف يختلف عن الفيديو التقليدي؟',
    aAr: 'كليبس (Egygram Clips) هو محرك الفيديوهات العمودية القصيرة (9:16) الرسمي على منصة إيجي غرام، ويتيح للمبدعين نشر مقاطع عالية الجودة مع ترجمة تلقائية، رابط دائم مستقل (/clip/:id) مهيأ لنتائج الفيديو في جوجل، ودعم فوري من الجمهور عبر 71 هدية 3D متحركة.',
    qEn: 'What is Egygram Clips?',
    aEn: 'Egygram Clips is the official 9:16 short-form vertical video engine on Egygram (/clips), giving every clip an indexable VideoObject permalink (/clip/:id), auto-captions, and real-time 3D Gift monetization.',
  },
  {
    qAr: 'كيف يربح صُنّاع المحتوى على إيجي غرام؟',
    aAr: 'يربح المبدعون عبر 3 مسارات متكاملة: (1) استقبال 71 هدية ثلاثية الأبعاد متحركة بالنجوم على المنشورات وكليبس والبث المباشر LIVE، (2) فتح المنشورات الحصرية المقفلة بالنجوم داخل القنوات العامة، و(3) متاجر الصفحات الرسمية وصفقات الأعمال.',
    qEn: 'How do creators monetize on Egygram?',
    aEn: 'Creators earn through 71 animated 3D Star Gifts across Posts, Clips, and LIVE streams, Star-locked exclusive posts inside Broadcast Channels, and verified Business Page Shops.',
  },
  {
    qAr: 'ما هي القنوات العامة الهجينة (/c/:handle) على إيجي غرام؟',
    aAr: 'تجمع قنوات إيجي غرام بين سرعة البث الفوري لآلاف المشتركين على طريقة تليجرام مع معاينة ويب عامة مفهرسة في محركات البحث، وإمكانية قفل المحتوى الحصري بالنجوم وتفعيل التفاعلات والتعليقات.',
    qEn: 'How do Public Broadcast Channels work?',
    aEn: 'Public Channels (/c/:handle) combine real-time broadcast messaging with indexable public web previews, reactions, threaded replies, and optional Star-locked posts.',
  },
  {
    qAr: 'كيف تعمل منصة إعلانات إيجي غرام للأعمال (Egygram Ads Manager)؟',
    aAr: 'توفر منصة adsmanager.egygram.com هيكلاً إعلانياً ثلاثي المستويات (حملة ← مجموعة إعلانية ← إعلان) عبر 6 مواضع عرض تشمل الخلاصة والقصص وكليبس والقنوات، مع نظام ضمان ميزانية (Escrow) وشحن مدمج داخل الموقع عبر Kashier وPayPal وتتبع التحويلات عبر Egygram Pixel.',
    qEn: 'How does Egygram Ads Manager work for businesses?',
    aEn: 'Egygram Ads Manager delivers 3-tier campaigns across 6 placements including Feed, Stories, Clips, and Channels with escrow-backed EGP/USD wallets (inline Kashier & PayPal) and first-party Egygram Pixel conversion attribution.',
  },
];

function fmtDateAr(iso: unknown): string {
  if (!iso || typeof iso !== 'string') return '';
  try {
    return new Date(iso).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export const PublicPermalinkView: React.FC<PublicPermalinkViewProps> = ({
  route,
  theme,
  isAuthenticated,
  onRequireAuth,
  onBackToApp,
  onNavigatePath,
  onOpenLegalPage,
}) => {
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const isAr = lang === 'ar';
  const [smartBannerOpen, setSmartBannerOpen] = useState<boolean>(true);
  const [loadingState, setLoadingState] = useState<{
    key: string;
    data: PublicEntityResponse | null;
    hubItems: SitemapBatchItem[];
  }>({
    key: '',
    data: null,
    hubItems: [],
  });

  const routeKey = `${route.kind}:${route.identifier || ''}`;
  const isDynamicEntity =
    route.kind === 'profile' ||
    route.kind === 'page' ||
    route.kind === 'channel' ||
    route.kind === 'post' ||
    route.kind === 'clip' ||
    route.kind === 'hashtag';

  const isLoading =
    (isDynamicEntity || route.kind === 'clips_hub') && loadingState.key !== routeKey;

  useEffect(() => {
    let cancelled = false;

    if (route.kind === 'about') {
      syncDocumentSeo('/about');
      return;
    }
    if (route.kind === 'creators') {
      applyDynamicEntitySeo({
        canonicalPath: '/creators',
        title: 'بوابة المبدعين والربح على إيجي غرام (Egygram Creators & Clips Hub)',
        description:
          'دليل المبدعين الرسمي على إيجي غرام: كيف تنشر مقاطع كليبس (Clips 9:16)، تفتح بثاً مباشراً LIVE، تستقبل 71 هدية 3D بالنجوم، وتبني قنوات وصفحات أعمال موثّقة.',
        indexable: true,
        breadcrumbLabel: 'بوابة المبدعين',
        jsonLdGraph: [
          {
            '@type': 'FAQPage',
            '@id': `${SITE_ORIGIN}/creators#faq`,
            url: `${SITE_ORIGIN}/creators`,
            name: 'بوابة المبدعين والربح على إيجي غرام',
            mainEntity: CREATOR_FAQ_ITEMS.map((item) => ({
              '@type': 'Question',
              name: item.qAr,
              acceptedAnswer: {
                '@type': 'Answer',
                text: item.aAr,
              },
            })),
          },
        ],
      });
      return;
    }
    if (route.kind === 'gifts_hub') {
      syncDocumentSeo('/gifts');
      return;
    }
    if (route.kind === 'explore_hub') {
      syncDocumentSeo('/explore');
      return;
    }
    if (route.kind === 'live_hub') {
      syncDocumentSeo('/live');
      return;
    }
    if (route.kind === 'nearby_hub') {
      syncDocumentSeo('/nearby');
      return;
    }

    if (route.kind === 'clips_hub') {
      syncDocumentSeo('/clips');
      if (!supabase) return;
      void supabase
        .rpc('get_public_seo_sitemap_batch', { p_section: 'clips', p_limit: 12 })
        .then(({ data }) => {
          if (cancelled) return;
          setLoadingState({
            key: routeKey,
            data: null,
            hubItems: Array.isArray(data) ? (data as unknown as SitemapBatchItem[]) : [],
          });
        });
      return () => {
        cancelled = true;
      };
    }

    if (!supabase || !route.identifier) {
      return;
    }

    void supabase
      .rpc('get_public_seo_entity', {
        p_kind: route.kind,
        p_identifier: route.identifier,
      })
      .then(({ data }) => {
        if (cancelled) return;
        const parsed = (data as unknown as PublicEntityResponse) || { found: false };
        setLoadingState({ key: routeKey, data: parsed, hubItems: [] });

        if (!parsed.found || !parsed.entity) {
          applyDynamicEntitySeo({
            canonicalPath: parsed.canonical_path || '/',
            title: 'المحتوى غير متاح — إيجي غرام (Egygram)',
            description: 'هذا الرابط غير متاح أو يتبع حساباً خاصاً على منصة إيجي غرام.',
            indexable: false,
            breadcrumbLabel: 'غير متاح',
          });
          return;
        }

        const ent = parsed.entity;
        const canonicalPath = String(parsed.canonical_path || '/');
        const fullUrl = `${SITE_ORIGIN}${canonicalPath}`;
        const indexable = Boolean(parsed.indexable);

        if (route.kind === 'profile') {
          const name = String(ent.full_name || 'مبدع إيجي غرام');
          const handle = String(ent.handle || route.identifier);
          const bio = String(
            ent.bio || ent.headline || `تابع ${name} (@${handle}) على منصة إيجي غرام.`
          );
          const avatar = String(ent.avatar_url || DEFAULT_OG_IMAGE);
          applyDynamicEntitySeo({
            canonicalPath,
            title: `${name} (@${handle}) — إيجي غرام (Egygram)`,
            description: bio.slice(0, 165),
            image: avatar,
            ogType: 'profile',
            indexable,
            breadcrumbLabel: `@${handle}`,
            jsonLdGraph: [
              {
                '@type': 'ProfilePage',
                '@id': `${fullUrl}#profile`,
                url: fullUrl,
                mainEntity: {
                  '@type': 'Person',
                  name,
                  alternateName: `@${handle}`,
                  description: bio,
                  image: avatar.startsWith('http') ? avatar : DEFAULT_OG_IMAGE,
                  interactionStatistic: [
                    {
                      '@type': 'InteractionCounter',
                      interactionType: 'https://schema.org/FollowAction',
                      userInteractionCount: Number(ent.followers_count || 0),
                    },
                  ],
                },
              },
            ],
          });
        } else if (route.kind === 'page') {
          const name = String(ent.name || 'صفحة رسمية');
          const handle = String(ent.handle || route.identifier);
          const bio = String(
            ent.bio || `${name} — ${String(ent.category || 'صفحة أعمال')} على إيجي غرام.`
          );
          const avatar = String(ent.avatar_url || DEFAULT_OG_IMAGE);
          applyDynamicEntitySeo({
            canonicalPath,
            title: `${name} (@${handle}) — صفحة رسمية على إيجي غرام`,
            description: bio.slice(0, 165),
            image: avatar,
            ogType: 'profile',
            indexable,
            breadcrumbLabel: name,
            jsonLdGraph: [
              {
                '@type': 'ProfilePage',
                '@id': `${fullUrl}#page`,
                url: fullUrl,
                mainEntity: {
                  '@type': 'Organization',
                  name,
                  alternateName: `@${handle}`,
                  description: bio,
                  logo: avatar.startsWith('http') ? avatar : DEFAULT_OG_IMAGE,
                },
              },
            ],
          });
        } else if (route.kind === 'channel') {
          const title = String(ent.title || 'قناة عامة');
          const desc = String(
            ent.description || `اشترك في قناة ${title} وتابع أحدث المنشورات على إيجي غرام.`
          );
          const avatar = String(ent.avatar_url || DEFAULT_OG_IMAGE);
          applyDynamicEntitySeo({
            canonicalPath,
            title: `${title} — قناة بث عامة على إيجي غرام (Egygram)`,
            description: desc.slice(0, 165),
            image: avatar,
            ogType: 'website',
            indexable,
            breadcrumbLabel: title,
            jsonLdGraph: [
              {
                '@type': 'CollectionPage',
                '@id': `${fullUrl}#channel`,
                url: fullUrl,
                name: title,
                description: desc,
              },
            ],
          });
        } else if (route.kind === 'post') {
          const authorName = String(ent.author_name || 'إيجي غرام');
          const authorHandle = String(ent.author_handle || 'egygram');
          const body = String(ent.body || '').trim();
          const mediaArr = Array.isArray(ent.media_urls) ? (ent.media_urls as string[]) : [];
          const firstImg = mediaArr[0] || String(ent.author_avatar || DEFAULT_OG_IMAGE);
          const snippet = body.slice(0, 90) || 'منشور على إيجي غرام';
          applyDynamicEntitySeo({
            canonicalPath,
            title: `${authorName} على إيجي غرام: "${snippet}"`,
            description: (body || `منشور بواسطة @${authorHandle} على منصة إيجي غرام.`).slice(
              0,
              165
            ),
            image: firstImg,
            ogType: 'article',
            indexable,
            breadcrumbLabel: `منشور @${authorHandle}`,
            jsonLdGraph: [
              {
                '@type': 'SocialMediaPosting',
                '@id': `${fullUrl}#post`,
                url: fullUrl,
                headline: snippet,
                articleBody: body,
                datePublished: ent.created_at,
                dateModified: ent.updated_at || ent.created_at,
                image: mediaArr.length > 0 ? mediaArr : undefined,
                author: {
                  '@type': ent.author_type === 'page' ? 'Organization' : 'Person',
                  name: authorName,
                  url:
                    ent.author_type === 'page'
                      ? `${SITE_ORIGIN}/page/${authorHandle}`
                      : `${SITE_ORIGIN}/@${authorHandle}`,
                },
                interactionStatistic: [
                  {
                    '@type': 'InteractionCounter',
                    interactionType: 'https://schema.org/LikeAction',
                    userInteractionCount: Number(ent.likes_count || 0),
                  },
                  {
                    '@type': 'InteractionCounter',
                    interactionType: 'https://schema.org/CommentAction',
                    userInteractionCount: Number(ent.comments_count || 0),
                  },
                ],
              },
            ],
          });
        } else if (route.kind === 'clip') {
          const title = String(ent.title || 'مقطع كليبس على إيجي غرام');
          const caption = String(ent.caption || title);
          const poster = String(ent.poster_url || ent.author_avatar || DEFAULT_OG_IMAGE);
          const videoUrl = String(ent.video_url || '');
          const durSec = Math.max(1, Number(ent.duration_sec || 15));
          const authorName = String(ent.author_name || 'إيجي غرام');
          const authorHandle = String(ent.author_handle || 'egygram');
          applyDynamicEntitySeo({
            canonicalPath,
            title: `${title} — كليبس @${authorHandle} على إيجي غرام (Egygram Clips)`,
            description: caption.slice(0, 165),
            image: poster,
            ogType: 'video.other',
            indexable,
            breadcrumbLabel: 'مقطع كليبس',
            jsonLdGraph: [
              {
                '@type': 'VideoObject',
                '@id': `${fullUrl}#video`,
                url: fullUrl,
                name: title,
                description: caption,
                thumbnailUrl: [poster.startsWith('http') ? poster : DEFAULT_OG_IMAGE],
                uploadDate: ent.created_at,
                duration: `PT${durSec}S`,
                contentUrl: videoUrl || undefined,
                embedUrl: fullUrl,
                author: {
                  '@type': ent.author_type === 'page' ? 'Organization' : 'Person',
                  name: authorName,
                },
                interactionStatistic: {
                  '@type': 'InteractionCounter',
                  interactionType: 'https://schema.org/WatchAction',
                  userInteractionCount: Number(ent.views_count || 0),
                },
              },
            ],
          });
        } else if (route.kind === 'hashtag') {
          const tag = String(ent.tag || route.identifier);
          applyDynamicEntitySeo({
            canonicalPath,
            title: `#${tag} — المنشورات ومقاطع كليبس على إيجي غرام`,
            description: `استكشف أحدث المنشورات ومقاطع كليبس تحت وسم #${tag} على منصة إيجي غرام (Egygram).`,
            indexable,
            breadcrumbLabel: `#${tag}`,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [route.identifier, route.kind, routeKey]);

  const appDeepLink = useMemo(() => {
    switch (route.kind) {
      case 'profile':
        return `egygram://profile/${route.identifier || ''}`;
      case 'channel':
        return `egygram://channel/${route.identifier || ''}`;
      case 'post':
        return `egygram://post/${route.identifier || ''}`;
      case 'clip':
        return `egygram://clip/${route.identifier || ''}`;
      default:
        return 'egygram://open';
    }
  }, [route.identifier, route.kind]);

  const resolved = loadingState.key === routeKey ? loadingState.data : null;

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      style={{
        minHeight: '100vh',
        background: 'var(--bg-page)',
        color: 'var(--text-primary)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Web-to-App Universal Link Smart Banner */}
      {smartBannerOpen && (
        <div
          style={{
            background: theme === 'dark' ? '#121214' : '#111827',
            color: '#FFFFFF',
            padding: '8px 14px',
            fontSize: 12.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            borderBottom: '1px solid rgba(255,255,255,0.1)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <strong style={{ fontWeight: 700 }}>Egygram App</strong>
            <span style={{ opacity: 0.86 }}>
              {isAr
                ? 'تجربة أسرع مع كاميرا 112 فلتر وبث مباشر وهدايا 3D'
                : 'Open in the native iOS & Android app'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <a
              href={appDeepLink}
              onClick={(e) => {
                // Graceful fallback to Auth/Web if custom scheme not handled on desktop
                if (!/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
                  e.preventDefault();
                  onRequireAuth();
                }
              }}
              style={{
                padding: '4px 11px',
                borderRadius: 999,
                background: '#FFFFFF',
                color: '#0A0A0A',
                fontWeight: 700,
                fontSize: 11.5,
                textDecoration: 'none',
              }}
            >
              {isAr ? 'فتح بالتطبيق' : 'Open'}
            </a>
            <button
              type="button"
              onClick={() => setSmartBannerOpen(false)}
              aria-label="إغلاق الشريط"
              style={{
                background: 'transparent',
                border: 'none',
                color: '#9CA3AF',
                cursor: 'pointer',
                fontSize: 15,
                padding: '0 4px',
              }}
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Clean Monochrome Sticky Header */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 25,
          background: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border-hairline)',
        }}
      >
        <div
          style={{
            maxWidth: 1040,
            margin: '0 auto',
            padding: '12px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <a
            href="/"
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
            onClick={(e) => {
              e.preventDefault();
              if (isAuthenticated) onBackToApp();
              else onNavigatePath('/');
            }}
          >
            <EgygramLockup size="sm" theme={theme} />
          </a>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn-secondary"
              style={{ padding: '6px 11px', fontSize: 12 }}
              onClick={() => setLang(isAr ? 'en' : 'ar')}
            >
              <GlobeIcon size={14} />
              <span>{isAr ? 'English' : 'العربية'}</span>
            </button>

            {isAuthenticated ? (
              <button
                type="button"
                className="btn-primary"
                style={{ padding: '7px 15px', fontSize: 12.5 }}
                onClick={onBackToApp}
              >
                {isAr ? 'العودة إلى الخلاصة والتطبيق' : 'Back to App Feed'}
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary"
                style={{ padding: '7px 16px', fontSize: 12.5 }}
                onClick={onRequireAuth}
              >
                {isAr ? 'تسجيل الدخول / حساب جديد (+50 ★)' : 'Sign In / Join (+50 ★)'}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Stage */}
      <main
        style={{
          flex: 1,
          width: '100%',
          maxWidth: 1040,
          margin: '0 auto',
          padding: '26px 18px 44px',
          display: 'flex',
          flexDirection: 'column',
          gap: 22,
        }}
      >
        {/* 1. ABOUT EGYGRAM — Knowledge Graph & Entity Home (/about) */}
        {route.kind === 'about' && (
          <article className="metric-card" style={{ padding: 26, display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
              <ShieldCheckIcon size={16} />
              <span>{isAr ? 'المرجع الرسمي والهوية المعرفية (Official Entity Home)' : 'Official Knowledge Graph & Entity Home'}</span>
            </div>
            <h1 style={{ fontSize: 'clamp(24px, 3.4vw, 34px)', fontWeight: 800, margin: 0, lineHeight: 1.3 }}>
              {isAr
                ? 'إيجي غرام (Egygram) — منصة التواصل الاجتماعي واقتصاد المبدعين والهدايا 3D'
                : 'Egygram — Social Network, 9:16 Clips, LIVE & 3D Creator Economy'}
            </h1>
            <p style={{ fontSize: 15, lineHeight: 1.75, color: 'var(--text-secondary)', margin: 0 }}>
              {isAr
                ? 'إيجي غرام (Egygram) هي منصة تواصل اجتماعي عربية وعالمية متكاملة أسسها د. أحمد الجارحي (@ahmed.elgarhy10)، صُممت بهوية بصرية أحادية اللون فائقة الوضوح لتجمع في حساب موحد على الويب وiOS وAndroid: الخلاصة التفاعلية، القصص اليومية، مقاطع كليبس (Clips 9:16)، البث المباشر (Egygram LIVE)، 71 هدية ثلاثية الأبعاد متحركة، قنوات البث العامة والمجموعات، رادار القريبين بخصوصية كاملة، ومنصة إعلانات الأعمال الموجهة.'
                : 'Egygram is an integrated Arabic and global social network founded by Dr. Ahmed Elgarhy (@ahmed.elgarhy10), uniting editorial feeds, 24-hour Stories, 9:16 Clips, real-time LIVE streaming, 71 animated 3D Gifts, Broadcast Channels, Topic Groups, a privacy-first Nearby Radar, and an escrow-backed Business Ads Platform across Web, iOS, and Android.'}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12 }}>
              {[
                {
                  title: isAr ? 'كليبس (Egygram Clips 9:16)' : 'Egygram Clips (9:16 Video)',
                  desc: isAr
                    ? 'محرك فيديو عمودي سريع بروابط دائمة مستقلة وترجمة تلقائية ودعم مباشر بالهدايا 3D.'
                    : 'Fast vertical short-form video stream with VideoObject permalinks, auto-captions, and 3D Gifts.',
                  href: '/clips',
                },
                {
                  title: isAr ? 'إيجي غرام لايف و71 هدية 3D' : 'Egygram LIVE & 71 3D Gifts',
                  desc: isAr
                    ? 'بث مباشر لحظي مع دردشة حية و71 هدية ثلاثية الأبعاد بدخول سينمائي فوري.'
                    : 'Real-time live broadcasting with interactive chat and 71 luxury & Egyptian-signature 3D gifts.',
                  href: '/gifts',
                },
                {
                  title: isAr ? 'قنوات البث وصفحات الأعمال' : 'Broadcast Channels & Pages',
                  desc: isAr
                    ? 'قنوات عامة مفهرسة بروابط (/c/:handle) وصفحات أعمال رسمية بمتاجر وصلاحيات فريق.'
                    : 'Indexable public channels (/c/:handle) and verified business Pages with team roles and shops.',
                  href: '/creators',
                },
                {
                  title: isAr ? 'منصة إعلانات الأعمال' : 'Egygram Business Ads',
                  desc: isAr
                    ? 'حملات موجهة بنظام ضمان الميزانية (Escrow) وبكسل التحويلات والدفع عبر Kashier وPayPal.'
                    : '3-tier targeted campaigns with Escrow wallet protection, inline Kashier & PayPal billing, and Pixel attribution.',
                  href: '/ads',
                },
              ].map((card) => (
                <a
                  key={card.href}
                  href={card.href}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath(card.href);
                  }}
                  style={{
                    padding: 16,
                    borderRadius: 14,
                    border: '1px solid var(--border-hairline)',
                    background: 'var(--bg-elevated)',
                    textDecoration: 'none',
                    color: 'inherit',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <strong style={{ fontSize: 15 }}>{card.title}</strong>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>{card.desc}</span>
                </a>
              ))}
            </div>

            <div
              style={{
                padding: 16,
                borderRadius: 12,
                border: '1px solid var(--border-hairline)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 12,
              }}
            >
              <div>
                <strong style={{ fontSize: 14, display: 'block' }}>
                  {isAr ? 'المؤسس والحساب الرسمي الموثّق' : 'Founder & Verified Official Profile'}
                </strong>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  د. أحمد الجارحي ·{' '}
                  <a
                    href="/@ahmed.elgarhy10"
                    dir="ltr"
                    style={{ unicodeBidi: 'isolate', color: 'var(--text-primary)', fontWeight: 700 }}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigatePath('/@ahmed.elgarhy10');
                    }}
                  >
                    @ahmed.elgarhy10
                  </a>
                </span>
              </div>
              <button type="button" className="btn-primary" onClick={onRequireAuth}>
                {isAr ? 'انضم إلى إيجي غرام مجاناً' : 'Join Egygram Free'}
              </button>
            </div>
          </article>
        )}

        {/* 2. CREATORS & MONETIZATION AEO HUB (/creators) */}
        {route.kind === 'creators' && (
          <article className="metric-card" style={{ padding: 26, display: 'flex', flexDirection: 'column', gap: 18 }}>
            <h1 style={{ fontSize: 'clamp(23px, 3.2vw, 32px)', fontWeight: 800, margin: 0 }}>
              {isAr
                ? 'بوابة المبدعين وصُنّاع المحتوى على إيجي غرام (Creators & Clips Hub)'
                : 'Egygram Creators, Clips & 3D Monetization Hub'}
            </h1>
            <p style={{ fontSize: 14.5, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 }}>
              {isAr
                ? 'كل ما يحتاجه صانع المحتوى والعلامة التجارية لبناء جمهور حقيقي وتحقيق دخل مستدام عبر مقاطع كليبس (Clips)، البث المباشر LIVE، القنوات العامة، وخزنة الهدايا 3D.'
                : 'Everything creators and brands need to grow an audience and monetize across Clips, LIVE broadcasts, Public Channels, and 71 animated 3D Gifts.'}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {CREATOR_FAQ_ITEMS.map((faq, idx) => (
                <section
                  key={idx}
                  style={{
                    padding: 16,
                    borderRadius: 12,
                    border: '1px solid var(--border-hairline)',
                    background: 'var(--bg-elevated)',
                  }}
                >
                  <h2 style={{ fontSize: 15.5, fontWeight: 700, margin: '0 0 8px' }}>
                    {isAr ? faq.qAr : faq.qEn}
                  </h2>
                  <p style={{ fontSize: 13.5, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 }}>
                    {isAr ? faq.aAr : faq.aEn}
                  </p>
                </section>
              ))}
            </div>
          </article>
        )}

        {/* 3. PUBLIC SITELINK HUBS WHEN VISITED LOGGED-OUT (/clips, /gifts, /explore, /live, /nearby) */}
        {route.kind === 'gifts_hub' && (
          <section className="metric-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h1 style={{ fontSize: 24, fontWeight: 800, margin: '0 0 4px' }}>
                  {isAr ? 'خزنة الهدايا ثلاثية الأبعاد (71 هدية متحركة)' : 'Egygram 3D Collectible Gifts Vault (71 Gifts)'}
                </h1>
                <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: 0 }}>
                  {isAr
                    ? 'ادعم المبدعين في المنشورات ومقاطع كليبس والبث المباشر LIVE بهدايا 3D حصرية تبدأ من نجمة واحدة حتى 50,000 نجمة.'
                    : 'Support creators across Posts, Clips, and LIVE broadcasts with 71 animated 3D gifts.'}
                </p>
              </div>
              <button type="button" className="btn-primary" onClick={onRequireAuth}>
                {isAr ? 'سجّل الدخول واحصل على 50 ★ مجاناً' : 'Sign In & Claim 50 Free Stars'}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12 }}>
              {GIFT_CATALOG.slice(0, 16).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={onRequireAuth}
                  style={{
                    padding: 14,
                    borderRadius: 14,
                    border: '1px solid var(--border-hairline)',
                    background: 'var(--bg-elevated)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Gift3DArtwork giftId={g.id} size={64} animated />
                  <strong style={{ fontSize: 13 }}>{g.name}</strong>
                  <span dir="ltr" className="tabular-nums" style={{ fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    {g.starsCost.toLocaleString('en-US')} <Star3D size={14} />
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {route.kind === 'clips_hub' && (
          <section className="metric-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h1 style={{ fontSize: 24, fontWeight: 800, margin: '0 0 4px', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ReelsIcon size={22} />
                  <span>{isAr ? 'كليبس إيجي غرام (Egygram Clips 9:16)' : 'Egygram Clips — 9:16 Short Videos'}</span>
                </h1>
                <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: 0 }}>
                  {isAr
                    ? 'شاهد أحدث مقاطع كليبس العمودية القصيرة من مبدعي إيجي غرام مع ترجمة تلقائية وتفاعل لحظي.'
                    : 'Watch vertical 9:16 short-form Clips from Egygram creators.'}
                </p>
              </div>
              <button type="button" className="btn-primary" onClick={onRequireAuth}>
                {isAr ? 'افتح مشغل كليبس الكامل' : 'Launch Full Clips Player'}
              </button>
            </div>

            {loadingState.hubItems.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 12 }}>
                {loadingState.hubItems.map((clip) => (
                  <a
                    key={clip.loc_path}
                    href={clip.loc_path}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigatePath(clip.loc_path);
                    }}
                    style={{
                      borderRadius: 14,
                      overflow: 'hidden',
                      border: '1px solid var(--border-hairline)',
                      background: '#0A0A0A',
                      color: '#FFFFFF',
                      textDecoration: 'none',
                      aspectRatio: '9 / 14',
                      position: 'relative',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'flex-end',
                      padding: 12,
                    }}
                  >
                    {clip.thumbnail_url ? (
                      <img
                        src={clip.thumbnail_url}
                        alt={clip.title}
                        loading="lazy"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          opacity: 0.82,
                        }}
                      />
                    ) : null}
                    <div style={{ position: 'relative', zIndex: 2 }}>
                      <strong style={{ fontSize: 13.5, display: 'block' }}>{clip.title}</strong>
                      <span style={{ fontSize: 11.5, opacity: 0.85 }}>{clip.summary.slice(0, 60)}</span>
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <div style={{ padding: 24, borderRadius: 12, background: 'var(--bg-elevated)', textAlign: 'center' }}>
                <strong style={{ display: 'block', marginBottom: 6 }}>
                  {isAr ? 'سجّل الدخول لنشر ومشاهدة أول مقاطع كليبس 9:16' : 'Sign in to watch and publish 9:16 Clips'}
                </strong>
                <button type="button" className="btn-primary" style={{ marginTop: 8 }} onClick={onRequireAuth}>
                  {isAr ? 'البدء الآن' : 'Get Started'}
                </button>
              </div>
            )}
          </section>
        )}

        {(route.kind === 'explore_hub' || route.kind === 'live_hub' || route.kind === 'nearby_hub') && (
          <section className="metric-card" style={{ padding: 26, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              {route.kind === 'live_hub' ? (
                <LiveBroadcastIcon size={22} />
              ) : route.kind === 'nearby_hub' ? (
                <LocationPinIcon size={22} />
              ) : (
                <GlobeIcon size={22} />
              )}
              <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0 }}>
                {route.kind === 'live_hub'
                  ? isAr
                    ? 'إيجي غرام لايف (Egygram LIVE)'
                    : 'Egygram LIVE Broadcasts'
                  : route.kind === 'nearby_hub'
                    ? isAr
                      ? 'رادار القريبين بخصوصية كاملة (100m – 1km)'
                      : 'Privacy-First People Nearby Radar'
                    : isAr
                      ? 'استكشاف المبدعين والقنوات والهاشتاجات'
                      : 'Explore Creators, Channels & Trending Topics'}
              </h1>
            </div>
            <p style={{ fontSize: 14.5, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 }}>
              {route.kind === 'live_hub'
                ? isAr
                  ? 'شاهد البثوث المباشرة أو افتح بثك المباشر الآن مع دردشة فورية و71 هدية 3D بدخول سينمائي وانفجارات تفاعلية حية.'
                  : 'Join real-time live video streams or start broadcasting with interactive chat and full-screen 3D physics gifts.'
                : route.kind === 'nearby_hub'
                  ? isAr
                    ? 'اكتشف المبدعين وصفحات الأعمال القريبة منك باختيارك الصريح (Opt-In) دون كشف إحداثيات GPS الدقيقة أبداً.'
                    : 'Discover nearby creators and business Pages within 100m to 1km using coarse server-rounded privacy grids.'
                  : isAr
                    ? 'تصفح الحسابات الموثّقة، قنوات البث العامة، المجموعات الموضوعية، التحديات الأسبوعية، ومقاطع كليبس الرائجة.'
                    : 'Browse verified creators, public broadcast channels, topic groups, weekly challenges, and trending Clips.'}
            </p>
            <div>
              <button type="button" className="btn-primary" onClick={onRequireAuth}>
                {isAr ? 'تسجيل الدخول للمتابعة والتفاعل' : 'Sign In to Explore & Interact'}
              </button>
            </div>
          </section>
        )}

        {/* 4. DYNAMIC PUBLIC ENTITY PERMALINKS (/@handle, /page/:handle, /c/:handle, /p/:id, /clip/:id, /tag/:slug) */}
        {isDynamicEntity && isLoading && (
          <div className="metric-card" style={{ padding: 32, textAlign: 'center' }} aria-busy="true">
            <span>{isAr ? 'جاري تحميل المحتوى العام...' : 'Loading public content...'}</span>
          </div>
        )}

        {isDynamicEntity && !isLoading && (!resolved || !resolved.found || !resolved.entity) && (
          <div className="metric-card" style={{ padding: 32, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
            <LockIcon size={28} />
            <strong style={{ fontSize: 18 }}>
              {isAr ? 'هذا المحتوى غير موجود أو خاص' : 'Content Not Found or Private'}
            </strong>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', margin: 0, maxWidth: 460 }}>
              {isAr
                ? 'تحترم منصة إيجي غرام إعدادات خصوصية الأعضاء؛ لا تُعرض الحسابات الخاصة أو المحادثات غير العامة عبر الروابط الخارجية.'
                : 'Egygram enforces strict user privacy. Private profiles and non-public threads are never exposed externally.'}
            </p>
            <button type="button" className="btn-primary" onClick={() => onNavigatePath('/explore')}>
              {isAr ? 'استكشاف المحتوى العام' : 'Explore Public Content'}
            </button>
          </div>
        )}

        {/* 4A. Public Profile (/@handle) & Public Business Page (/page/:handle) */}
        {isDynamicEntity &&
          !isLoading &&
          resolved?.found &&
          resolved.entity &&
          (route.kind === 'profile' || route.kind === 'page') && (
            <article className="metric-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  {resolved.entity.avatar_url ? (
                    <img
                      src={String(resolved.entity.avatar_url)}
                      alt={String(resolved.entity.full_name || resolved.entity.name || '')}
                      width={76}
                      height={76}
                      className="avatar-circle"
                      style={{ width: 76, height: 76, objectFit: 'cover' }}
                    />
                  ) : (
                    <div
                      className="avatar-circle"
                      style={{
                        width: 76,
                        height: 76,
                        background: 'var(--bg-elevated)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 24,
                        fontWeight: 800,
                      }}
                    >
                      {String(resolved.entity.full_name || resolved.entity.name || 'E').slice(0, 1)}
                    </div>
                  )}
                  <div>
                    <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>{String(resolved.entity.full_name || resolved.entity.name || '')}</span>
                      {Boolean(resolved.entity.verified) && <VerifiedBadge size={17} />}
                    </h1>
                    <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                        @{String(resolved.entity.handle || '')}
                      </span>
                      {resolved.entity.category ? ` · ${String(resolved.entity.category)}` : ''}
                    </div>
                    <div style={{ display: 'flex', gap: 14, marginTop: 8, fontSize: 13 }}>
                      <span>
                        <strong className="tabular-nums">
                          {Number(resolved.entity.followers_count || 0).toLocaleString('en-US')}
                        </strong>{' '}
                        {isAr ? 'متابع' : 'Followers'}
                      </span>
                      <span>
                        <strong className="tabular-nums">
                          {Number(resolved.entity.posts_count || 0).toLocaleString('en-US')}
                        </strong>{' '}
                        {isAr ? 'منشور' : 'Posts'}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className="btn-primary" onClick={onRequireAuth}>
                    {isAr ? 'متابعة' : 'Follow'}
                  </button>
                  <button type="button" className="btn-secondary" onClick={onRequireAuth}>
                    {isAr ? 'مراسلة' : 'Message'}
                  </button>
                </div>
              </div>

              {resolved.is_private ? (
                <div style={{ padding: 18, borderRadius: 12, background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', gap: 10 }}>
                  <LockIcon size={18} />
                  <span>
                    {isAr
                      ? 'هذا الحساب خاص. سجّل الدخول وأرسل طلب متابعة لمشاهدة منشوراته ومقاطع كليبس.'
                      : 'This account is private. Sign in to request to follow.'}
                  </span>
                </div>
              ) : (
                <>
                  {resolved.entity.bio ? (
                    <p style={{ fontSize: 14.5, lineHeight: 1.65, margin: 0 }}>
                      {String(resolved.entity.bio)}
                    </p>
                  ) : null}

                  {(resolved.clips || []).length > 0 && (
                    <div>
                      <h2 style={{ fontSize: 15, fontWeight: 700, margin: '0 0 10px' }}>
                        {isAr ? 'مقاطع كليبس (Clips)' : 'Clips'}
                      </h2>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 10 }}>
                        {(resolved.clips || []).map((c) => (
                          <a
                            key={String(c.id)}
                            href={`/clip/${String(c.id)}`}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigatePath(`/clip/${String(c.id)}`);
                            }}
                            style={{
                              padding: 12,
                              borderRadius: 12,
                              border: '1px solid var(--border-hairline)',
                              background: 'var(--bg-elevated)',
                              textDecoration: 'none',
                              color: 'inherit',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 6,
                            }}
                          >
                            <strong style={{ fontSize: 13 }}>{String(c.title || 'مقطع كليبس')}</strong>
                            <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                              {Number(c.views_count || 0).toLocaleString('en-US')} {isAr ? 'مشاهدة' : 'views'}
                            </span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {(resolved.posts || []).length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <h2 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>
                        {isAr ? 'أحدث المنشورات العامة' : 'Recent Public Posts'}
                      </h2>
                      {(resolved.posts || []).map((po) => (
                        <a
                          key={String(po.id)}
                          href={`/p/${String(po.id)}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigatePath(`/p/${String(po.id)}`);
                          }}
                          style={{
                            padding: 14,
                            borderRadius: 12,
                            border: '1px solid var(--border-hairline)',
                            background: 'var(--bg-elevated)',
                            textDecoration: 'none',
                            color: 'inherit',
                          }}
                        >
                          <p style={{ margin: '0 0 8px', fontSize: 14, lineHeight: 1.6 }}>
                            {String(po.body || '')}
                          </p>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', gap: 14 }}>
                            <span>♥ {Number(po.likes_count || 0)}</span>
                            <span>💬 {Number(po.comments_count || 0)}</span>
                            <span>{fmtDateAr(po.created_at)}</span>
                          </div>
                        </a>
                      ))}
                    </div>
                  )}
                </>
              )}
            </article>
          )}

        {/* 4B. Public Broadcast Channel Web Preview (/c/:handle — Telegram Web Preview Style) */}
        {isDynamicEntity &&
          !isLoading &&
          resolved?.found &&
          resolved.entity &&
          route.kind === 'channel' && (
            <article className="metric-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    className="avatar-circle"
                    style={{
                      width: 60,
                      height: 60,
                      background: 'var(--bg-elevated)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <MegaphoneIcon size={24} />
                  </div>
                  <div>
                    <h1 style={{ fontSize: 21, fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span>{String(resolved.entity.title || '')}</span>
                      {Boolean(resolved.entity.verified) && <VerifiedBadge size={16} />}
                    </h1>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                        egygram.com/c/{String(resolved.entity.handle || '')}
                      </span>{' '}
                      · {Number(resolved.entity.member_count || 0).toLocaleString('en-US')}{' '}
                      {isAr ? 'مشترك' : 'subscribers'}
                    </div>
                  </div>
                </div>
                <button type="button" className="btn-primary" onClick={onRequireAuth}>
                  <UsersIcon size={15} />
                  <span>{isAr ? 'انضمام للقناة على إيجي غرام' : 'Join Channel on Egygram'}</span>
                </button>
              </div>

              {resolved.entity.description ? (
                <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.65 }}>
                  {String(resolved.entity.description)}
                </p>
              ) : null}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {(resolved.messages || []).length === 0 ? (
                  <div style={{ padding: 18, borderRadius: 12, background: 'var(--bg-elevated)', fontSize: 13.5, color: 'var(--text-secondary)' }}>
                    {isAr ? 'لا توجد رسائل عامة منشورة في هذه القناة بعد.' : 'No public broadcasts published yet.'}
                  </div>
                ) : (
                  (resolved.messages || []).map((m) => (
                    <div
                      key={String(m.id)}
                      style={{
                        padding: 16,
                        borderRadius: 14,
                        border: '1px solid var(--border-hairline)',
                        background: 'var(--bg-elevated)',
                      }}
                    >
                      <p style={{ margin: '0 0 8px', fontSize: 14.5, lineHeight: 1.65 }}>
                        {String(m.body || '')}
                      </p>
                      {Number(m.locked_stars_cost || 0) > 0 && (
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ fontSize: 12, padding: '5px 12px', marginBottom: 8 }}
                          onClick={onRequireAuth}
                        >
                          <LockIcon size={13} />
                          <span>
                            {isAr
                              ? `فتح المنشور الحصري (${Number(m.locked_stars_cost)} ★)`
                              : `Unlock Exclusive Post (${Number(m.locked_stars_cost)} ★)`}
                          </span>
                        </button>
                      )}
                      <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between' }}>
                        <span>{fmtDateAr(m.created_at)}</span>
                        <span>{Number(m.views_count || 0).toLocaleString('en-US')} {isAr ? 'مشاهدة' : 'views'}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </article>
          )}

        {/* 4C. Public Post Permalink (/p/:id) */}
        {isDynamicEntity &&
          !isLoading &&
          resolved?.found &&
          resolved.entity &&
          route.kind === 'post' && (
            <article className="metric-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <a
                  href={
                    resolved.entity.author_type === 'page'
                      ? `/page/${String(resolved.entity.author_handle)}`
                      : `/@${String(resolved.entity.author_handle)}`
                  }
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath(
                      resolved.entity?.author_type === 'page'
                        ? `/page/${String(resolved.entity?.author_handle)}`
                        : `/@${String(resolved.entity?.author_handle)}`
                    );
                  }}
                  style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: 'inherit' }}
                >
                  {resolved.entity.author_avatar ? (
                    <img
                      src={String(resolved.entity.author_avatar)}
                      alt={String(resolved.entity.author_name || '')}
                      width={44}
                      height={44}
                      className="avatar-circle"
                    />
                  ) : null}
                  <div>
                    <strong style={{ fontSize: 15, display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span>{String(resolved.entity.author_name || '')}</span>
                      {Boolean(resolved.entity.author_verified) && <VerifiedBadge size={14} />}
                    </strong>
                    <span dir="ltr" style={{ fontSize: 12.5, color: 'var(--text-secondary)', unicodeBidi: 'isolate' }}>
                      @{String(resolved.entity.author_handle || '')}
                    </span>
                  </div>
                </a>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {fmtDateAr(resolved.entity.created_at)}
                </span>
              </div>

              <h1 style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.75, margin: 0, whiteSpace: 'pre-wrap' }}>
                {String(resolved.entity.body || '')}
              </h1>

              {Array.isArray(resolved.entity.media_urls) &&
                (resolved.entity.media_urls as string[]).length > 0 && (
                  <div style={{ display: 'grid', gap: 10 }}>
                    {(resolved.entity.media_urls as string[]).map((img, idx) => (
                      <img
                        key={idx}
                        src={img}
                        alt={String(resolved.entity?.author_name || 'Egygram Post')}
                        style={{ width: '100%', maxHeight: 540, objectFit: 'cover', borderRadius: 14 }}
                      />
                    ))}
                  </div>
                )}

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  paddingTop: 12,
                  borderTop: '1px solid var(--border-hairline)',
                  flexWrap: 'wrap',
                }}
              >
                <button type="button" className="btn-secondary" onClick={onRequireAuth}>
                  <HeartIcon size={16} />
                  <span>{Number(resolved.entity.likes_count || 0).toLocaleString('en-US')}</span>
                </button>
                <button type="button" className="btn-secondary" onClick={onRequireAuth}>
                  <CommentIcon size={16} />
                  <span>{Number(resolved.entity.comments_count || 0).toLocaleString('en-US')}</span>
                </button>
                <button type="button" className="btn-secondary" onClick={onRequireAuth}>
                  <Star3D size={15} />
                  <span>{isAr ? 'إرسال هدية 3D' : 'Send 3D Gift'}</span>
                </button>
              </div>
            </article>
          )}

        {/* 4D. Public Clip 9:16 Video Permalink (/clip/:id) */}
        {isDynamicEntity &&
          !isLoading &&
          resolved?.found &&
          resolved.entity &&
          route.kind === 'clip' && (
            <article className="metric-card" style={{ padding: 24, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 22, alignItems: 'center' }}>
              <div
                style={{
                  borderRadius: 18,
                  overflow: 'hidden',
                  background: '#000000',
                  aspectRatio: '9 / 16',
                  maxWidth: 340,
                  width: '100%',
                  margin: '0 auto',
                }}
              >
                {resolved.entity.video_url ? (
                  <video
                    src={String(resolved.entity.video_url)}
                    poster={String(resolved.entity.poster_url || '')}
                    controls
                    playsInline
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : resolved.entity.poster_url ? (
                  <img
                    src={String(resolved.entity.poster_url)}
                    alt={String(resolved.entity.title || '')}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : null}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
                  <ReelsIcon size={15} />
                  <span>Egygram Clips · 9:16</span>
                </div>
                <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>
                  {String(resolved.entity.title || 'مقطع كليبس على إيجي غرام')}
                </h1>
                {resolved.entity.caption ? (
                  <p style={{ fontSize: 14.5, lineHeight: 1.7, color: 'var(--text-secondary)', margin: 0 }}>
                    {String(resolved.entity.caption)}
                  </p>
                ) : null}

                <a
                  href={
                    resolved.entity.author_type === 'page'
                      ? `/page/${String(resolved.entity.author_handle)}`
                      : `/@${String(resolved.entity.author_handle)}`
                  }
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath(
                      resolved.entity?.author_type === 'page'
                        ? `/page/${String(resolved.entity?.author_handle)}`
                        : `/@${String(resolved.entity?.author_handle)}`
                    );
                  }}
                  style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', textDecoration: 'none' }}
                >
                  {String(resolved.entity.author_name || '')} (
                  <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    @{String(resolved.entity.author_handle || '')}
                  </span>
                  )
                </a>

                <div style={{ display: 'flex', gap: 14, fontSize: 13, color: 'var(--text-secondary)' }}>
                  <span>{Number(resolved.entity.views_count || 0).toLocaleString('en-US')} {isAr ? 'مشاهدة' : 'views'}</span>
                  <span>{Number(resolved.entity.likes_count || 0).toLocaleString('en-US')} {isAr ? 'إعجاب' : 'likes'}</span>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="btn-primary" onClick={onRequireAuth}>
                    <HeartIcon size={15} />
                    <span>{isAr ? 'تفاعل أو أرسل هدية 3D' : 'Like & Send 3D Gift'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      void navigator.clipboard?.writeText(window.location.href);
                    }}
                  >
                    <ShareIcon size={15} />
                    <span>{isAr ? 'نسخ الرابط' : 'Copy Permalink'}</span>
                  </button>
                </div>
              </div>
            </article>
          )}

        {/* 4E. Public Hashtag Topic Hub (/tag/:slug) */}
        {isDynamicEntity &&
          !isLoading &&
          resolved?.found &&
          resolved.entity &&
          route.kind === 'hashtag' && (
            <section className="metric-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <h1 style={{ fontSize: 24, fontWeight: 800, margin: '0 0 4px' }}>
                  #{String(resolved.entity.tag || route.identifier)}
                </h1>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  {Number(resolved.entity.posts_count || 0)} {isAr ? 'منشور عام' : 'public posts'} ·{' '}
                  {Number(resolved.entity.clips_count || 0)} {isAr ? 'مقطع كليبس' : 'Clips'}
                </span>
              </div>

              {(resolved.posts || []).map((po) => (
                <a
                  key={String(po.id)}
                  href={`/p/${String(po.id)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigatePath(`/p/${String(po.id)}`);
                  }}
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    border: '1px solid var(--border-hairline)',
                    background: 'var(--bg-elevated)',
                    textDecoration: 'none',
                    color: 'inherit',
                  }}
                >
                  <strong style={{ fontSize: 13.5, display: 'block', marginBottom: 4 }}>
                    {String(po.author_name || '')} (@{String(po.author_handle || '')})
                  </strong>
                  <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6 }}>{String(po.body || '')}</p>
                </a>
              ))}
            </section>
          )}
      </main>

      {/* Authoritative Semantic Sitelinks Navigation Footer */}
      <footer
        style={{
          borderTop: '1px solid var(--border-hairline)',
          background: 'var(--bg-surface)',
          padding: '22px 18px',
        }}
      >
        <div
          style={{
            maxWidth: 1040,
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <nav
            aria-label={isAr ? 'الأقسام الرسمية لمنصة إيجي غرام' : 'Egygram Official Sitelinks'}
            style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 16px', fontSize: 13, fontWeight: 600 }}
          >
            {AUTHORITATIVE_SITELINKS.map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigatePath(item.path);
                }}
                style={{ color: 'var(--text-primary)', textDecoration: 'none' }}
              >
                {isAr ? item.labelAr : item.labelEn}
              </a>
            ))}
          </nav>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
              fontSize: 12,
              color: 'var(--text-secondary)',
            }}
          >
            <span>
              <CheckCircleIcon size={13} /> © {CURRENT_YEAR} Egygram — إيجي غرام
            </span>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
              <a
                href="/privacy"
                style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenLegalPage('privacy');
                }}
              >
                {isAr ? 'سياسة الخصوصية' : 'Privacy'}
              </a>
              <a
                href="/terms"
                style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenLegalPage('terms');
                }}
              >
                {isAr ? 'شروط الاستخدام' : 'Terms'}
              </a>
              <a
                href="/refund-policy"
                style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenLegalPage('refund-policy');
                }}
              >
                {isAr ? 'سياسة الاسترجاع' : 'Refund Policy'}
              </a>
              <a
                href="/contact"
                style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}
                onClick={(e) => {
                  e.preventDefault();
                  onOpenLegalPage('contact');
                }}
              >
                {isAr ? 'الدعم والتواصل' : 'Contact'}
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
