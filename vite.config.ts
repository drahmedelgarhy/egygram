import fs from 'node:fs';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';

const PRODUCTION_CSP = [
  "default-src 'self'",
  "script-src 'self' https://apis.google.com https://www.gstatic.com https://www.google.com https://static.cloudflareinsights.com https://www.paypal.com https://www.paypalobjects.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https://*.supabase.co https://images.unsplash.com https://picsum.photos https://*.googleusercontent.com https://*.paypalobjects.com",
  "media-src 'self' blob: https://*.supabase.co",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.googleapis.com https://*.firebaseio.com https://egygram-78eab.firebaseapp.com https://cloudflareinsights.com https://*.kashier.io https://*.paypal.com",
  "frame-src 'self' https://egygram-78eab.firebaseapp.com https://accounts.google.com https://www.google.com https://*.kashier.io https://www.paypal.com https://www.sandbox.paypal.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

interface StaticRouteSeed {
  slug: string;
  canonical: string;
  title: string;
  description: string;
  robots: string;
  breadcrumb: string;
}

const STATIC_SEO_ROUTES: StaticRouteSeed[] = [
  {
    slug: 'explore',
    canonical: 'https://egygram.com/explore',
    title: 'استكشاف وبحث — إيجي غرام (Egygram)',
    description: 'اكتشف المبدعين والهاشتاجات الرائجة ومقاطع كليبس والقنوات والمجموعات والتحديات الأسبوعية ورادار القريبين على إيجي غرام.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    breadcrumb: 'استكشاف وبحث',
  },
  {
    slug: 'nearby',
    canonical: 'https://egygram.com/nearby',
    title: 'رادار القريبين بخصوصية كاملة — إيجي غرام (Egygram)',
    description: 'تعرّف على المبدعين والصفحات القريبة منك ضمن نطاق 100 متر إلى 1 كم مع تحكم كامل في الخصوصية على إيجي غرام.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    breadcrumb: 'رادار القريبين',
  },
  {
    slug: 'clips',
    canonical: 'https://egygram.com/clips',
    title: 'كليبس (Egygram Clips) — مقاطع الفيديو القصيرة 9:16 على إيجي غرام',
    description: 'شاهد وانشر مقاطع كليبس (Clips) العمودية 9:16 مع ترجمة تلقائية وتفاعل لحظي ودعم بالهدايا 3D على إيجي غرام.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    breadcrumb: 'كليبس · Clips',
  },
  {
    slug: 'reels',
    canonical: 'https://egygram.com/clips',
    title: 'كليبس (Egygram Clips) — مقاطع الفيديو القصيرة 9:16 على إيجي غرام',
    description: 'تم تحديث قسم الفيديوهات القصيرة على إيجي غرام إلى كليبس (Egygram Clips) على الرابط https://egygram.com/clips.',
    robots: 'noindex, follow',
    breadcrumb: 'كليبس · Clips',
  },
  {
    slug: 'live',
    canonical: 'https://egygram.com/live',
    title: 'إيجي غرام لايف (Egygram LIVE) — البث المباشر والهدايا 3D',
    description: 'افتح بثك المباشر الآن وتفاعل بالدردشة اللحظية و71 هدية 3D متحركة بدخول سينمائي وانفجارات حية على إيجي غرام لايف.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    breadcrumb: 'بث مباشر LIVE',
  },
  {
    slug: 'gifts',
    canonical: 'https://egygram.com/gifts',
    title: 'خزنة الهدايا 3D والنجوم (71 هدية متحركة) — إيجي غرام (Egygram)',
    description: 'استعرض 71 هدية ثلاثية الأبعاد متحركة ولامعة على إيجي غرام: الزمردة الملكية، العنقاء، القصر الإمبراطوري، الأسد الذهبي، السيارات الخارقة ومجرة إيجي غرام.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    breadcrumb: 'النجوم والهدايا 3D',
  },
  {
    slug: 'wallet',
    canonical: 'https://egygram.com/gifts',
    title: 'خزنة الهدايا 3D والنجوم — إيجي غرام (Egygram)',
    description: 'إدارة رصيد النجوم وعوائد المبدعين وخزنة الهدايا 3D على منصة إيجي غرام.',
    robots: 'noindex, follow',
    breadcrumb: 'النجوم والهدايا 3D',
  },
  {
    slug: 'ads',
    canonical: 'https://adsmanager.egygram.com/',
    title: 'مدير إعلانات إيجي غرام (Egygram Ads Manager) — لوحة إدارة الحملات',
    description: 'منصة إعلانات إيجي غرام للأعمال: استهداف جغرافي وديموغرافي دقيق، حجز ميزانيات آمن (Escrow)، شحن مدمج عبر Kashier وPayPal، وتتبع التحويلات عبر Egygram Pixel.',
    robots: 'noindex, follow',
    breadcrumb: 'مدير الإعلانات',
  },
  {
    slug: 'adsmanager',
    canonical: 'https://adsmanager.egygram.com/',
    title: 'مدير إعلانات إيجي غرام (Egygram Ads Manager) — لوحة إدارة الحملات',
    description: 'لوحة تحكم المعلنين لإدارة الحسابات الإعلانية والحملات والمجموعات الإعلانية وبكسل التحويلات والفوترة على إيجي غرام.',
    robots: 'noindex, nofollow',
    breadcrumb: 'مدير الإعلانات',
  },
  {
    slug: 'ads-overview',
    canonical: 'https://egygram.com/ads-overview',
    title: 'إعلانات إيجي غرام للأعمال (Egygram Ads) — منصة الإعلانات الموجهة والقياس الدقيق',
    description: 'منصة إعلانات إيجي غرام للأعمال: استهداف جغرافي وديموغرافي دقيق، حجز ميزانيات آمن (Escrow)، شحن مدمج عبر Kashier وPayPal، وتتبع التحويلات عبر Egygram Pixel.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
    breadcrumb: 'إعلانات إيجي غرام للأعمال',
  },
  {
    slug: 'ads/manager',
    canonical: 'https://adsmanager.egygram.com/',
    title: 'مدير إعلانات إيجي غرام (Egygram Ads Manager) — لوحة إدارة الحملات',
    description: 'لوحة تحكم المعلنين لإدارة الحسابات الإعلانية والحملات والمجموعات الإعلانية وبكسل التحويلات والفوترة على إيجي غرام.',
    robots: 'noindex, nofollow',
    breadcrumb: 'مدير الإعلانات',
  },
  {
    slug: 'about',
    canonical: 'https://egygram.com/about',
    title: 'عن إيجي غرام (About Egygram) — الهوية الرسمية والمؤسس والمعمارية',
    description: 'تعرّف على منصة إيجي غرام (Egygram) التي أسسها د. أحمد الجارحي: منظومة تواصل اجتماعي عربية وعالمية تجمع الخلاصة، كليبس 9:16، البث المباشر LIVE، 71 هدية 3D، القنوات، ومدير الإعلانات.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1',
    breadcrumb: 'عن إيجي غرام',
  },
  {
    slug: 'creators',
    canonical: 'https://egygram.com/creators',
    title: 'بوابة المبدعين والربح على إيجي غرام (Egygram Creators & Clips Hub)',
    description: 'دليل المبدعين الرسمي على إيجي غرام: كيف تنشر مقاطع كليبس (Clips)، تفتح بثاً مباشراً LIVE، تستقبل 71 هدية 3D بالنجوم، وتبني قنوات وصفحات أعمال موثّقة.',
    robots: 'index, follow, max-image-preview:large, max-snippet:-1',
    breadcrumb: 'بوابة المبدعين',
  },
  {
    slug: 'messages',
    canonical: 'https://egygram.com/messages',
    title: 'الرسائل والمجموعات والقنوات — إيجي غرام (Egygram)',
    description: 'محادثات لحظية ومجموعات بمواضيع وقنوات بث مباشرة على منصة إيجي غرام.',
    robots: 'noindex, nofollow',
    breadcrumb: 'الرسائل',
  },
  {
    slug: 'notifications',
    canonical: 'https://egygram.com/notifications',
    title: 'الإشعارات والتفاعلات — إيجي غرام (Egygram)',
    description: 'تابع كل التفاعلات والهدايا والمتابعين الجدد على إيجي غرام.',
    robots: 'noindex, nofollow',
    breadcrumb: 'الإشعارات',
  },
  {
    slug: 'profile',
    canonical: 'https://egygram.com/profile',
    title: 'الملف الشخصي والصفحات — إيجي غرام (Egygram)',
    description: 'إدارة ملفك الشخصي وصفحات الأعمال والمتاجر وخزنة المقتنيات 3D على إيجي غرام.',
    robots: 'noindex, nofollow',
    breadcrumb: 'الملف والصفحات',
  },
  {
    slug: 'settings',
    canonical: 'https://egygram.com/settings',
    title: 'الإعدادات والخصوصية — إيجي غرام (Egygram)',
    description: 'إعدادات الحساب والخصوصية والمظهر وإدارة الصفحات على إيجي غرام.',
    robots: 'noindex, nofollow',
    breadcrumb: 'الإعدادات',
  },
  {
    slug: 'admin',
    canonical: 'https://egygram.com/admin',
    title: 'لوحة الإدارة والأمان — إيجي غرام (Egygram)',
    description: 'لوحة الإدارة والتحكم لمنصة إيجي غرام.',
    robots: 'noindex, nofollow',
    breadcrumb: 'الإدارة',
  },
  {
    slug: 'privacy',
    canonical: 'https://egygram.com/privacy',
    title: 'سياسة الخصوصية — إيجي غرام (Egygram)',
    description: 'سياسة الخصوصية الرسمية لمنصة إيجي غرام (Egygram): حماية البيانات، المصادقة، الموقع التقريبي، وحذف الحساب نهائياً.',
    robots: 'index, follow',
    breadcrumb: 'سياسة الخصوصية',
  },
  {
    slug: 'terms',
    canonical: 'https://egygram.com/terms',
    title: 'شروط الاستخدام والمحتوى — إيجي غرام (Egygram)',
    description: 'شروط الاستخدام وقواعد المجتمع وحقوق المحتوى لمنصة إيجي غرام (Egygram).',
    robots: 'index, follow',
    breadcrumb: 'شروط الاستخدام',
  },
  {
    slug: 'refund-policy',
    canonical: 'https://egygram.com/refund-policy',
    title: 'سياسة النجوم والمشتريات والاسترجاع — إيجي غرام (Egygram)',
    description: 'سياسة شحن النجوم والمشتريات داخل التطبيق (App Store و Google Play) وعوائد المبدعين والاسترجاع على إيجي غرام.',
    robots: 'index, follow',
    breadcrumb: 'سياسة المشتريات والاسترجاع',
  },
  {
    slug: 'contact',
    canonical: 'https://egygram.com/contact',
    title: 'الدعم الفني والتواصل — إيجي غرام (Egygram)',
    description: 'تواصل مع فريق الدعم الفني وإدارة الأمان والشراكات في منصة إيجي غرام (Egygram).',
    robots: 'index, follow',
    breadcrumb: 'الدعم والتواصل',
  },
];

function escapeAttr(val: string): string {
  return val.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function productionCspAndStaticSeoPlugin(): Plugin {
  return {
    name: 'egygram-production-csp-and-seo-routes',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<head>',
        `<head>\n    <meta http-equiv="Content-Security-Policy" content="${PRODUCTION_CSP}" />`
      );
    },
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      const baseIndexPath = path.join(distDir, 'index.html');
      if (!fs.existsSync(baseIndexPath)) return;
      const baseHtml = fs.readFileSync(baseIndexPath, 'utf8');

      for (const r of STATIC_SEO_ROUTES) {
        const breadcrumbLd = JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: 'https://egygram.com/' },
            { '@type': 'ListItem', position: 2, name: r.breadcrumb, item: r.canonical },
          ],
        });

        const routeHtml = baseHtml
          .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeAttr(r.title)}</title>`)
          .replace(
            /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/>/,
            `<meta name="description" content="${escapeAttr(r.description)}" />`
          )
          .replace(
            /<meta\s+name="robots"\s+content="[\s\S]*?"\s*\/>/,
            `<meta name="robots" content="${r.robots}" />`
          )
          .replace(
            /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
            `<link rel="canonical" href="${r.canonical}" />`
          )
          .replace(
            /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
            `<meta property="og:url" content="${r.canonical}" />`
          )
          .replace(
            /<meta\s+property="og:title"\s+content="[\s\S]*?"\s*\/>/,
            `<meta property="og:title" content="${escapeAttr(r.title)}" />`
          )
          .replace(
            /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/>/,
            `<meta property="og:description" content="${escapeAttr(r.description)}" />`
          )
          .replace(
            /<meta\s+name="twitter:title"\s+content="[\s\S]*?"\s*\/>/,
            `<meta name="twitter:title" content="${escapeAttr(r.title)}" />`
          )
          .replace(
            /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/>/,
            `<meta name="twitter:description" content="${escapeAttr(r.description)}" />`
          )
          .replace(
            '</head>',
            `    <script id="egygram-route-ld" type="application/ld+json">${breadcrumbLd}</script>\n  </head>`
          );

        const outDir = path.join(distDir, r.slug);
        fs.mkdirSync(outDir, { recursive: true });
        fs.writeFileSync(path.join(outDir, 'index.html'), routeHtml, 'utf8');
      }

      // Emit clean SPA 404.html fallback for dynamic /@username, /page/:handle, /c/:handle, /p/:id, /clip/:id, /tag/:slug paths
      fs.writeFileSync(path.join(distDir, '404.html'), baseHtml, 'utf8');
    },
  };
}

export default defineConfig({
  base: '/',
  plugins: [react(), productionCspAndStaticSeoPlugin()],
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('@supabase')) {
            return 'supabase-vendor';
          }
          if (id.includes('firebase')) {
            return 'firebase-vendor';
          }
          if (id.includes('node_modules')) {
            return 'react-vendor';
          }
          return undefined;
        },
      },
    },
  },
});
