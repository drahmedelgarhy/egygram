import type { LegalPageRoute } from '../components/LegalPagesView';
import type { AppTab } from '../types/social';

export interface RouteSeoMeta {
  path: string;
  title: string;
  description: string;
  breadcrumbLabel: string;
  indexable: boolean;
  schemaType: 'WebPage' | 'CollectionPage' | 'ContactPage' | 'AboutPage';
}

export const SITE_ORIGIN = 'https://egygram.com';
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/favicon.png`;

export const TAB_TO_PATH: Record<AppTab, string> = {
  feed: '/',
  explore: '/explore',
  reels: '/reels',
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

export const ROUTE_SEO_META: Record<string, RouteSeoMeta> = {
  '/': {
    path: '/',
    title: 'إيجي غرام (Egygram) — منصة التواصل الاجتماعي والبث المباشر والهدايا 3D',
    description:
      'إيجي غرام (Egygram) منصة تواصل اجتماعي متكاملة تجمع المنشورات والقصص والريلز والبث المباشر LIVE و71 هدية 3D متحركة والقنوات والمجموعات ومدير الإعلانات الذكي على الويب وiOS وAndroid.',
    breadcrumbLabel: 'الرئيسية',
    indexable: true,
    schemaType: 'WebPage',
  },
  '/explore': {
    path: '/explore',
    title: 'استكشاف وبحث — إيجي غرام (Egygram)',
    description:
      'اكتشف المبدعين والهاشتاجات الرائجة والقنوات والمجموعات والتحديات الأسبوعية ورادار القريبين على منصة إيجي غرام.',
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
  '/reels': {
    path: '/reels',
    title: 'الريلز والفيديوهات القصيرة — إيجي غرام (Egygram)',
    description:
      'شاهد وانشر فيديوهات ريلز عمودية عالية الجودة مع ترجمة تلقائية وتفاعل لحظي ودعم المبدعين بالهدايا 3D على إيجي غرام.',
    breadcrumbLabel: 'الريلز',
    indexable: true,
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
    indexable: true,
    schemaType: 'CollectionPage',
  },
  '/ads': {
    path: '/ads',
    title: 'مدير الإعلانات الذكي للأعمال — إيجي غرام (Egygram Ads)',
    description:
      'أطلق حملات إعلانية احترافية بـ 6 أهداف تسويقية ونماذج جمع عملاء (Leads) واستهداف جغرافي وديموغرافي دقيق على إيجي غرام.',
    breadcrumbLabel: 'مدير الإعلانات',
    indexable: true,
    schemaType: 'WebPage',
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
    indexable: true,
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
  channelHandle?: string;
  profileHandle?: string;
  canonicalPath: string;
}

export function parseAppLocation(
  pathname: string,
  hash: string,
  search: string
): ParsedAppRoute {
  const params = new URLSearchParams(search);
  const cleanHash = (hash || '').replace(/^#\/?/, '').trim();
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';

  // Normalize legacy hash URLs (#/privacy, #/admin, #/nearby, #/c/handle)
  const effectivePath =
    cleanHash && (cleanPath === '/' || cleanPath === '/index.html')
      ? `/${cleanHash}`
      : cleanPath === '/index.html'
        ? '/'
        : cleanPath;

  const lower = effectivePath.toLowerCase();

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
    return { tab: 'explore', legalPage: null, exploreSubView: 'nearby', canonicalPath: '/nearby' };
  }
  if (lower === '/explore' || lower === '/search') {
    return { tab: 'explore', legalPage: null, exploreSubView: 'search', canonicalPath: '/explore' };
  }
  if (lower === '/reels') {
    return { tab: 'reels', legalPage: null, exploreSubView: 'search', canonicalPath: '/reels' };
  }
  if (lower === '/live') {
    return { tab: 'live', legalPage: null, exploreSubView: 'search', canonicalPath: '/live' };
  }
  if (lower === '/messages' || lower === '/chat') {
    return { tab: 'messages', legalPage: null, exploreSubView: 'search', canonicalPath: '/messages' };
  }
  if (lower.startsWith('/c/')) {
    const channelHandle = decodeURIComponent(effectivePath.slice(3)).replace(/^@/, '').trim();
    return {
      tab: 'messages',
      legalPage: null,
      exploreSubView: 'search',
      channelHandle,
      canonicalPath: `/c/${encodeURIComponent(channelHandle)}`,
    };
  }
  if (lower === '/notifications') {
    return { tab: 'notifications', legalPage: null, exploreSubView: 'search', canonicalPath: '/notifications' };
  }
  if (lower === '/ads') {
    return { tab: 'ads', legalPage: null, exploreSubView: 'search', canonicalPath: '/ads' };
  }
  if (lower === '/gifts' || lower === '/wallet' || lower === '/stars') {
    return { tab: 'wallet', legalPage: null, exploreSubView: 'search', canonicalPath: '/gifts' };
  }
  if (lower === '/settings') {
    return { tab: 'settings', legalPage: null, exploreSubView: 'search', canonicalPath: '/settings' };
  }
  if (lower === '/profile') {
    return { tab: 'profile', legalPage: null, exploreSubView: 'search', canonicalPath: '/profile' };
  }
  if (lower.startsWith('/@')) {
    const profileHandle = decodeURIComponent(effectivePath.slice(2)).trim();
    return {
      tab: 'profile',
      legalPage: null,
      exploreSubView: 'search',
      profileHandle,
      canonicalPath: `/@${encodeURIComponent(profileHandle)}`,
    };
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

export function syncDocumentSeo(canonicalPath: string) {
  if (typeof document === 'undefined') return;
  const normalized = canonicalPath.startsWith('/@')
    ? '/profile'
    : canonicalPath.startsWith('/c/')
      ? '/messages'
      : canonicalPath;

  const meta = ROUTE_SEO_META[normalized] || ROUTE_SEO_META['/'];
  const fullUrl = `${SITE_ORIGIN}${meta.path === '/' ? '/' : meta.path}`;

  document.title = meta.title;
  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag('name', 'robots', meta.indexable ? 'index, follow, max-image-preview:large' : 'noindex, nofollow');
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

  // Inject dynamic per-route BreadcrumbList & WebPage JSON-LD for Google Sitelinks, GEO & AEO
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
