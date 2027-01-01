import type { LegalPageRoute } from '../components/LegalPagesView';
import type { AppTab } from '../types/social';

export type PublicDiscoveryKind =
  | 'about'
  | 'creators'
  | 'profile'
  | 'page'
  | 'channel'
  | 'post'
  | 'clip'
  | 'hashtag'
  | 'clips_hub'
  | 'gifts_hub'
  | 'explore_hub'
  | 'live_hub'
  | 'nearby_hub';

export interface PublicDiscoveryRoute {
  kind: PublicDiscoveryKind;
  identifier?: string;
}

export interface RouteSeoMeta {
  path: string;
  title: string;
  description: string;
  breadcrumbLabel: string;
  indexable: boolean;
  schemaType: 'WebPage' | 'CollectionPage' | 'ContactPage' | 'AboutPage' | 'FAQPage';
}

export const SITE_ORIGIN = 'https://egygram.com';
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/favicon.png`;

export const TAB_TO_PATH: Record<AppTab, string> = {
  feed: '/',
  explore: '/explore',
  reels: '/clips',
  live: '/live',
  messages: '/messages',
  notifications: '/notifications',
  ads: '/ads',
  profile: '/profile',
  wallet: '/gifts',
  settings: '/settings',
  admin: '/admin',
};

export const LEGAL_TO_PATH: Record<LegalPageRoute, string> = {
  privacy: '/privacy',
  terms: '/terms',
  'refund-policy': '/refund-policy',
  contact: '/contact',
};

export const AUTHORITATIVE_SITELINKS: {
  path: string;
  labelAr: string;
  labelEn: string;
}[] = [
  { path: '/explore', labelAr: 'استكشاف وبحث', labelEn: 'Explore & Search' },
  { path: '/clips', labelAr: 'كليبس · Clips', labelEn: 'Clips 9:16' },
  { path: '/live', labelAr: 'إيجي غرام لايف LIVE', labelEn: 'Egygram LIVE' },
  { path: '/gifts', labelAr: 'النجوم والهدايا 3D', labelEn: '3D Gifts & Stars' },
  { path: '/ads', labelAr: 'إعلانات الأعمال', labelEn: 'Egygram Ads' },
  { path: '/nearby', labelAr: 'رادار القريبين', labelEn: 'Nearby Radar' },
  { path: '/creators', labelAr: 'بوابة المبدعين', labelEn: 'Creators Hub' },
  { path: '/about', labelAr: 'عن إيجي غرام', labelEn: 'About Egygram' },
];

export const ROUTE_SEO_META: Record<string, RouteSeoMeta> = {
  '/': {
    path: '/',
    title: 'إيجي غرام (Egygram) — منصة التواصل الاجتماعي وكليبس والبث المباشر والهدايا 3D',
    description:
      'إيجي غرام (Egygram) منصة تواصل اجتماعي متكاملة تجمع المنشورات والقصص ومقاطع كليبس (Clips 9:16) والبث المباشر LIVE و71 هدية 3D متحركة والقنوات والمجموعات ومدير الإعلانات على الويب وiOS وAndroid.',
    breadcrumbLabel: 'الرئيسية',
    indexable: true,
    schemaType: 'WebPage',
  },
  '/explore': {
    path: '/explore',
    title: 'استكشاف وبحث — إيجي غرام (Egygram)',
    description:
      'اكتشف المبدعين والهاشتاجات الرائجة ومقاطع كليبس والقنوات والمجموعات والتحديات الأسبوعية ورادار القريبين على منصة إيجي غرام.',
    breadcrumbLabel: 'استكشاف وبحث',
    indexable: true,
    schemaType: 'CollectionPage',
  },
  '/nearby': {
    path: '/nearby',
    title: 'رادار القريبين بخصوصية كاملة — إيجي غرام (Egygram)',
    description:
      'تعرّف على المبدعين والصفحات القريبة منك ضمن نطاق 100 متر إلى 1 كم مع تحكم كامل في الخصوصية والإخفاء الفوري على إيجي غرام.',
    breadcrumbLabel: 'رادار القريبين',
    indexable: true,
    schemaType: 'CollectionPage',
  },
  '/clips': {
    path: '/clips',
    title: 'كليبس (Egygram Clips) — مقاطع الفيديو القصيرة 9:16 على إيجي غرام',
    description:
      'شاهد وانشر مقاطع كليبس (Clips) العمودية عالية الجودة مع ترجمة تلقائية وتفاعل لحظي ودعم المبدعين بـ 71 هدية 3D متحركة على إيجي غرام.',
    breadcrumbLabel: 'كليبس · Clips',
    indexable: true,
    schemaType: 'CollectionPage',
  },
  '/reels': {
    path: '/clips',
    title: 'كليبس (Egygram Clips) — مقاطع الفيديو القصيرة 9:16 على إيجي غرام',
    description:
      'شاهد وانشر مقاطع كليبس (Clips) العمودية عالية الجودة مع ترجمة تلقائية وتفاعل لحظي ودعم المبدعين بالهدايا 3D على إيجي غرام.',
    breadcrumbLabel: 'كليبس · Clips',
    indexable: false,
    schemaType: 'CollectionPage',
  },
  '/live': {
    path: '/live',
    title: 'إيجي غرام لايف (Egygram LIVE) — البث المباشر والهدايا 3D',
    description:
      'شاهد البثوث المباشرة أو ابدأ بثك المباشر الآن وتفاعل بالدردشة الفورية و71 هدية 3D بدخول سينمائي وانفجارات حية على إيجي غرام لايف.',
    breadcrumbLabel: 'بث مباشر LIVE',
    indexable: true,
    schemaType: 'CollectionPage',
  },
  '/gifts': {
    path: '/gifts',
    title: 'خزنة الهدايا 3D والنجوم (71 هدية متحركة) — إيجي غرام (Egygram)',
    description:
      'استعرض 71 هدية ثلاثية الأبعاد متحركة ولامعة على إيجي غرام: الزمردة الملكية، العنقاء، القصر الإمبراطوري، الأسد الذهبي، لامبورجيني، فيراري، جعران الذهب ومجرة إيجي غرام.',
    breadcrumbLabel: 'النجوم والهدايا 3D',
    indexable: true,
    schemaType: 'CollectionPage',
  },
  '/wallet': {
    path: '/gifts',
    title: 'خزنة الهدايا 3D والنجوم — إيجي غرام (Egygram)',
    description:
      'إدارة رصيد النجوم وعوائد المبدعين وخزنة الـ 71 هدية ثلاثية الأبعاد المتحركة على منصة إيجي غرام.',
    breadcrumbLabel: 'النجوم والهدايا 3D',
    indexable: false,
    schemaType: 'CollectionPage',
  },
  '/ads': {
    path: '/ads',
    title: 'إعلانات إيجي غرام للأعمال (Egygram Ads) — منصة الإعلانات الموجهة والقياس الدقيق',
    description:
      'منصة إعلانات إيجي غرام للأعمال: استهداف جغرافي وديموغرافي دقيق، حجز ميزانيات آمن (Escrow)، شحن عبر Kashier وPayPal، وتتبع التحويلات عبر Egygram Pixel.',
    breadcrumbLabel: 'إعلانات إيجي غرام للأعمال',
    indexable: true,
    schemaType: 'WebPage',
  },
  '/ads/manager': {
    path: '/ads/manager',
    title: 'مدير إعلانات إيجي غرام (Egygram Ads Manager) — لوحة إدارة الحملات',
    description:
      'لوحة تحكم المعلنين لإدارة الحسابات الإعلانية والحملات والمجموعات الإعلانية وبكسل التحويلات والفوترة على إيجي غرام.',
    breadcrumbLabel: 'مدير الإعلانات',
    indexable: false,
    schemaType: 'WebPage',
  },
  '/about': {
    path: '/about',
    title: 'عن إيجي غرام (About Egygram) — الهوية الرسمية والمؤسس والمعمارية',
    description:
      'تعرّف على منصة إيجي غرام (Egygram) التي أسسها د. أحمد الجارحي: منظومة تواصل اجتماعي عربية وعالمية تجمع الخلاصة، كليبس 9:16، البث المباشر LIVE، 71 هدية 3D، القنوات، ومدير الإعلانات.',
    breadcrumbLabel: 'عن إيجي غرام',
    indexable: true,
    schemaType: 'AboutPage',
  },
  '/creators': {
    path: '/creators',
    title: 'بوابة المبدعين والربح على إيجي غرام (Egygram Creators & Monetization Hub)',
    description:
      'دليل المبدعين الرسمي على إيجي غرام: كيف تنشر مقاطع كليبس (Clips)، تفتح بثاً مباشراً LIVE، تستقبل 71 هدية 3D بالنجوم، وتبني قنوات وصفحات أعمال موثّقة.',
    breadcrumbLabel: 'بوابة المبدعين',
    indexable: true,
    schemaType: 'FAQPage',
  },
  '/messages': {
    path: '/messages',
    title: 'الرسائل والمجموعات والقنوات — إيجي غرام (Egygram)',
    description: 'محادثات لحظية ومجموعات بمواضيع وقنوات بث مباشرة على منصة إيجي غرام.',
    breadcrumbLabel: 'الرسائل',
    indexable: false,
    schemaType: 'WebPage',
  },
  '/notifications': {
    path: '/notifications',
    title: 'الإشعارات والتفاعلات — إيجي غرام (Egygram)',
    description: 'تابع كل الإعجابات والتعليقات والهدايا والمتابعين الجدد لحظة بلحظة على إيجي غرام.',
    breadcrumbLabel: 'الإشعارات',
    indexable: false,
    schemaType: 'WebPage',
  },
  '/profile': {
    path: '/profile',
    title: 'الملف الشخصي والصفحات — إيجي غرام (Egygram)',
    description: 'إدارة ملفك الشخصي وصفحات الأعمال والمتاجر وخزنة المقتنيات 3D على إيجي غرام.',
    breadcrumbLabel: 'الملف والصفحات',
    indexable: false,
    schemaType: 'WebPage',
  },
  '/settings': {
    path: '/settings',
    title: 'الإعدادات والخصوصية — إيجي غرام (Egygram)',
    description: 'إعدادات الحساب والخصوصية والمظهر النهاري والليلي وإدارة الصفحات على إيجي غرام.',
    breadcrumbLabel: 'الإعدادات',
    indexable: false,
    schemaType: 'WebPage',
  },
  '/admin': {
    path: '/admin',
    title: 'لوحة الإدارة والأمان — إيجي غرام (Egygram)',
    description: 'لوحة الإدارة والتحكم لمنصة إيجي غرام.',
    breadcrumbLabel: 'الإدارة',
    indexable: false,
    schemaType: 'WebPage',
  },
  '/privacy': {
    path: '/privacy',
    title: 'سياسة الخصوصية — إيجي غرام (Egygram)',
    description:
      'سياسة الخصوصية الرسمية لمنصة إيجي غرام (Egygram): حماية البيانات، تسجيل الدخول، الموقع التقريبي لرادار القريبين، وحذف الحساب نهائياً.',
    breadcrumbLabel: 'سياسة الخصوصية',
    indexable: true,
    schemaType: 'WebPage',
  },
  '/terms': {
    path: '/terms',
    title: 'شروط الاستخدام والمحتوى — إيجي غرام (Egygram)',
    description: 'شروط الاستخدام وقواعد المجتمع وحقوق الملكية الفكرية لمنصة إيجي غرام (Egygram).',
    breadcrumbLabel: 'شروط الاستخدام',
    indexable: true,
    schemaType: 'WebPage',
  },
  '/refund-policy': {
    path: '/refund-policy',
    title: 'سياسة النجوم والمشتريات والاسترجاع — إيجي غرام (Egygram)',
    description:
      'سياسة شحن النجوم والمشتريات داخل التطبيق (Apple App Store و Google Play) وعوائد المبدعين والاسترجاع على إيجي غرام.',
    breadcrumbLabel: 'سياسة المشتريات والاسترجاع',
    indexable: true,
    schemaType: 'WebPage',
  },
  '/contact': {
    path: '/contact',
    title: 'الدعم الفني والتواصل — إيجي غرام (Egygram)',
    description: 'تواصل مع فريق الدعم الفني وإدارة الثقة والأمان والشراكات في منصة إيجي غرام (Egygram).',
    breadcrumbLabel: 'الدعم والتواصل',
    indexable: true,
    schemaType: 'ContactPage',
  },
};

export interface ParsedAppRoute {
  tab: AppTab;
  legalPage: LegalPageRoute | null;
  exploreSubView: 'search' | 'nearby';
  adsSurface?: 'landing' | 'manager';
  channelHandle?: string;
  profileHandle?: string;
  publicRoute?: PublicDiscoveryRoute;
  canonicalPath: string;
}

export function isAdsManagerDedicatedHost(hostname?: string): boolean {
  const host = (
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '')
  )
    .trim()
    .toLowerCase();
  return host === 'adsmanager.egygram.com' || host.startsWith('adsmanager.');
}

export function isMainEgygramProductionHost(hostname?: string): boolean {
  const host = (
    hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '')
  )
    .trim()
    .toLowerCase();
  return host === 'egygram.com' || host === 'www.egygram.com';
}

export function parseAppLocation(
  pathname: string,
  hash: string,
  search: string,
  hostname?: string
): ParsedAppRoute {
  const dedicatedAdsHost = isAdsManagerDedicatedHost(hostname);
  const params = new URLSearchParams(search);
  const cleanHash = (hash || '').replace(/^#\/?/, '').trim();
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';

  // Normalize legacy hash URLs (#/privacy, #/admin, #/nearby, #/c/handle, #/clip/id)
  const effectivePath =
    cleanHash && (cleanPath === '/' || cleanPath === '/index.html')
      ? `/${cleanHash}`
      : cleanPath === '/index.html'
        ? '/'
        : cleanPath;

  const lower = effectivePath.toLowerCase();

  if (dedicatedAdsHost && (lower === '/' || lower === '/ads' || lower === '/ads/manager')) {
    return {
      tab: 'ads',
      legalPage: null,
      exploreSubView: 'search',
      adsSurface: 'manager',
      canonicalPath: '/ads/manager',
    };
  }

  if (lower === '/about') {
    return {
      tab: 'feed',
      legalPage: null,
      exploreSubView: 'search',
      publicRoute: { kind: 'about' },
      canonicalPath: '/about',
    };
  }

  if (lower === '/creators' || lower === '/creator') {
    return {
      tab: 'feed',
      legalPage: null,
      exploreSubView: 'search',
      publicRoute: { kind: 'creators' },
      canonicalPath: '/creators',
    };
  }

  if (lower === '/privacy') {
    return { tab: 'feed', legalPage: 'privacy', exploreSubView: 'search', canonicalPath: '/privacy' };
  }
  if (lower === '/terms') {
    return { tab: 'feed', legalPage: 'terms', exploreSubView: 'search', canonicalPath: '/terms' };
  }
  if (lower === '/refund-policy' || lower === '/refund') {
    return { tab: 'feed', legalPage: 'refund-policy', exploreSubView: 'search', canonicalPath: '/refund-policy' };
  }
  if (lower === '/contact' || lower === '/support') {
    return { tab: 'feed', legalPage: 'contact', exploreSubView: 'search', canonicalPath: '/contact' };
  }
  if (lower === '/admin' || params.get('view') === 'admin') {
    return { tab: 'admin', legalPage: null, exploreSubView: 'search', canonicalPath: '/admin' };
  }
  if (lower === '/nearby') {
    return {
      tab: 'explore',
      legalPage: null,
      exploreSubView: 'nearby',
      publicRoute: { kind: 'nearby_hub' },
      canonicalPath: '/nearby',
    };
  }
  if (lower === '/explore' || lower === '/search') {
    return {
      tab: 'explore',
      legalPage: null,
      exploreSubView: 'search',
      publicRoute: { kind: 'explore_hub' },
      canonicalPath: '/explore',
    };
  }
  if (lower === '/clips' || lower === '/reels') {
    return {
      tab: 'reels',
      legalPage: null,
      exploreSubView: 'search',
      publicRoute: { kind: 'clips_hub' },
      canonicalPath: '/clips',
    };
  }
  if (lower.startsWith('/clip/') || lower.startsWith('/reel/')) {
    const rawSeg = lower.startsWith('/clip/')
      ? effectivePath.slice(6)
      : effectivePath.slice(6);
    const clipId = decodeURIComponent(rawSeg).split('/')[0].trim();
    if (clipId) {
      return {
        tab: 'reels',
        legalPage: null,
        exploreSubView: 'search',
        publicRoute: { kind: 'clip', identifier: clipId },
        canonicalPath: `/clip/${encodeURIComponent(clipId)}`,
      };
    }
  }
  if (lower.startsWith('/p/') || lower.startsWith('/post/')) {
    const rawSeg = lower.startsWith('/p/')
      ? effectivePath.slice(3)
      : effectivePath.slice(6);
    const postId = decodeURIComponent(rawSeg).split('/')[0].trim();
    if (postId) {
      return {
        tab: 'feed',
        legalPage: null,
        exploreSubView: 'search',
        publicRoute: { kind: 'post', identifier: postId },
        canonicalPath: `/p/${encodeURIComponent(postId)}`,
      };
    }
  }
  if (lower.startsWith('/page/')) {
    const pageHandle = decodeURIComponent(effectivePath.slice(6))
      .replace(/^@/, '')
      .split('/')[0]
      .trim();
    if (pageHandle) {
      return {
        tab: 'profile',
        legalPage: null,
        exploreSubView: 'search',
        publicRoute: { kind: 'page', identifier: pageHandle },
        canonicalPath: `/page/${encodeURIComponent(pageHandle)}`,
      };
    }
  }
  if (lower.startsWith('/tag/') || lower.startsWith('/hashtag/')) {
    const rawSeg = lower.startsWith('/tag/')
      ? effectivePath.slice(5)
      : effectivePath.slice(9);
    const tagSlug = decodeURIComponent(rawSeg).replace(/^#/, '').split('/')[0].trim();
    if (tagSlug) {
      return {
        tab: 'explore',
        legalPage: null,
        exploreSubView: 'search',
        publicRoute: { kind: 'hashtag', identifier: tagSlug },
        canonicalPath: `/tag/${encodeURIComponent(tagSlug)}`,
      };
    }
  }
  if (lower === '/live') {
    return {
      tab: 'live',
      legalPage: null,
      exploreSubView: 'search',
      publicRoute: { kind: 'live_hub' },
      canonicalPath: '/live',
    };
  }
  if (lower === '/messages' || lower === '/chat') {
    return { tab: 'messages', legalPage: null, exploreSubView: 'search', canonicalPath: '/messages' };
  }
  if (lower.startsWith('/c/')) {
    const channelHandle = decodeURIComponent(effectivePath.slice(3))
      .replace(/^@/, '')
      .split('/')[0]
      .trim();
    if (channelHandle) {
      return {
        tab: 'messages',
        legalPage: null,
        exploreSubView: 'search',
        channelHandle,
        publicRoute: { kind: 'channel', identifier: channelHandle },
        canonicalPath: `/c/${encodeURIComponent(channelHandle)}`,
      };
    }
  }
  if (lower === '/notifications') {
    return { tab: 'notifications', legalPage: null, exploreSubView: 'search', canonicalPath: '/notifications' };
  }
  if (lower === '/ads' || lower === '/ads/manager' || lower === '/adsmanager') {
    return {
      tab: 'ads',
      legalPage: null,
      exploreSubView: 'search',
      adsSurface: 'manager',
      canonicalPath: '/ads/manager',
    };
  }
  if (lower === '/ads-overview') {
    return {
      tab: 'ads',
      legalPage: null,
      exploreSubView: 'search',
      adsSurface: 'landing',
      canonicalPath: '/ads',
    };
  }
  if (lower === '/gifts' || lower === '/wallet' || lower === '/stars') {
    return {
      tab: 'wallet',
      legalPage: null,
      exploreSubView: 'search',
      publicRoute: { kind: 'gifts_hub' },
      canonicalPath: '/gifts',
    };
  }
  if (lower === '/settings') {
    return { tab: 'settings', legalPage: null, exploreSubView: 'search', canonicalPath: '/settings' };
  }
  if (lower === '/profile') {
    return { tab: 'profile', legalPage: null, exploreSubView: 'search', canonicalPath: '/profile' };
  }
  if (lower.startsWith('/@')) {
    const profileHandle = decodeURIComponent(effectivePath.slice(2)).split('/')[0].trim();
    if (profileHandle) {
      return {
        tab: 'profile',
        legalPage: null,
        exploreSubView: 'search',
        profileHandle,
        publicRoute: { kind: 'profile', identifier: profileHandle },
        canonicalPath: `/@${encodeURIComponent(profileHandle)}`,
      };
    }
  }

  return { tab: 'feed', legalPage: null, exploreSubView: 'search', canonicalPath: '/' };
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLinkTag(rel: string, href: string) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export interface DynamicSeoOverride {
  canonicalPath: string;
  title: string;
  description: string;
  image?: string;
  ogType?: 'website' | 'profile' | 'article' | 'video.other';
  indexable: boolean;
  breadcrumbLabel: string;
  jsonLdGraph?: Record<string, unknown>[];
}

export function applyDynamicEntitySeo(override: DynamicSeoOverride) {
  if (typeof document === 'undefined') return;
  const fullUrl = `${SITE_ORIGIN}${override.canonicalPath.startsWith('/') ? override.canonicalPath : `/${override.canonicalPath}`}`;
  const ogImage = override.image && override.image.startsWith('http') ? override.image : DEFAULT_OG_IMAGE;

  document.title = override.title;
  upsertMetaTag('name', 'description', override.description);
  upsertMetaTag(
    'name',
    'robots',
    override.indexable
      ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
      : 'noindex, nofollow'
  );
  upsertLinkTag('canonical', fullUrl);

  upsertMetaTag('property', 'og:type', override.ogType || 'website');
  upsertMetaTag('property', 'og:site_name', 'Egygram — إيجي غرام');
  upsertMetaTag('property', 'og:title', override.title);
  upsertMetaTag('property', 'og:description', override.description);
  upsertMetaTag('property', 'og:url', fullUrl);
  upsertMetaTag('property', 'og:image', ogImage);
  upsertMetaTag('property', 'og:locale', 'ar_EG');

  upsertMetaTag('name', 'twitter:card', 'summary_large_image');
  upsertMetaTag('name', 'twitter:title', override.title);
  upsertMetaTag('name', 'twitter:description', override.description);
  upsertMetaTag('name', 'twitter:image', ogImage);

  const breadcrumbNode = {
    '@type': 'BreadcrumbList',
    '@id': `${fullUrl}#breadcrumb`,
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${SITE_ORIGIN}/` },
      { '@type': 'ListItem', position: 2, name: override.breadcrumbLabel, item: fullUrl },
    ],
  };

  const graph = override.jsonLdGraph
    ? [...override.jsonLdGraph, breadcrumbNode]
    : [
        {
          '@type': 'WebPage',
          '@id': `${fullUrl}#webpage`,
          url: fullUrl,
          name: override.title,
          description: override.description,
          inLanguage: 'ar',
          isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
        },
        breadcrumbNode,
      ];

  let ldScript = document.getElementById('egygram-route-ld');
  if (!ldScript) {
    ldScript = document.createElement('script');
    ldScript.id = 'egygram-route-ld';
    ldScript.setAttribute('type', 'application/ld+json');
    document.head.appendChild(ldScript);
  }
  ldScript.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graph,
  });
}

export function syncDocumentSeo(canonicalPath: string) {
  if (typeof document === 'undefined') return;
  if (
    canonicalPath.startsWith('/@') ||
    canonicalPath.startsWith('/page/') ||
    canonicalPath.startsWith('/c/') ||
    canonicalPath.startsWith('/p/') ||
    canonicalPath.startsWith('/clip/') ||
    canonicalPath.startsWith('/tag/')
  ) {
    // Entity pages invoke applyDynamicEntitySeo once resolved; set safe canonical interim URL
    upsertLinkTag('canonical', `${SITE_ORIGIN}${canonicalPath}`);
    return;
  }

  const meta = ROUTE_SEO_META[canonicalPath] || ROUTE_SEO_META['/'];
  const fullUrl = `${SITE_ORIGIN}${meta.path === '/' ? '/' : meta.path}`;

  document.title = meta.title;
  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag(
    'name',
    'robots',
    meta.indexable
      ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
      : 'noindex, nofollow'
  );
  upsertLinkTag('canonical', fullUrl);

  upsertMetaTag('property', 'og:type', 'website');
  upsertMetaTag('property', 'og:site_name', 'Egygram — إيجي غرام');
  upsertMetaTag('property', 'og:title', meta.title);
  upsertMetaTag('property', 'og:description', meta.description);
  upsertMetaTag('property', 'og:url', fullUrl);
  upsertMetaTag('property', 'og:image', DEFAULT_OG_IMAGE);
  upsertMetaTag('property', 'og:locale', 'ar_EG');

  upsertMetaTag('name', 'twitter:card', 'summary_large_image');
  upsertMetaTag('name', 'twitter:title', meta.title);
  upsertMetaTag('name', 'twitter:description', meta.description);
  upsertMetaTag('name', 'twitter:image', DEFAULT_OG_IMAGE);

  const breadcrumbItems =
    meta.path === '/'
      ? [{ '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${SITE_ORIGIN}/` }]
      : [
          { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: meta.breadcrumbLabel, item: fullUrl },
        ];

  const routeLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': meta.schemaType,
        '@id': `${fullUrl}#webpage`,
        url: fullUrl,
        name: meta.title,
        description: meta.description,
        inLanguage: 'ar',
        isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${fullUrl}#breadcrumb`,
        itemListElement: breadcrumbItems,
      },
    ],
  };

  let ldScript = document.getElementById('egygram-route-ld');
  if (!ldScript) {
    ldScript = document.createElement('script');
    ldScript.id = 'egygram-route-ld';
    ldScript.setAttribute('type', 'application/ld+json');
    document.head.appendChild(ldScript);
  }
  ldScript.textContent = JSON.stringify(routeLd);
}
