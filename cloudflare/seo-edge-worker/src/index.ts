// ============================================================================
// Egygram Edge SEO, GEO, AEO, VSEO, LLMO, Dynamic OG & IndexNow Worker
// Zero-overhead streaming passthrough for human browsers; instant semantic HTML,
// Schema.org JSON-LD, VideoObject sitemaps, /llms-full.txt & 1200x630 OG cards
// for Search Engines, Generative AI Crawlers, and Social Link Previews.
// ============================================================================

const BOT_UA_PATTERN =
  /googlebot|google-inspectiontool|adsbot-google|apis-google|mediapartners-google|bingbot|adidxbot|applebot|oai-searchbot|gptbot|chatgpt-user|perplexitybot|claudebot|anthropic-ai|facebookexternalhit|facebot|meta-externalagent|whatsapp|telegrambot|twitterbot|linkedinbot|discordbot|slackbot|duckduckbot|yandexbot/i;

const CORE_SITEMAP_ENTRIES: readonly {
  path: string;
  changefreq: string;
  priority: string;
}[] = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/explore', changefreq: 'daily', priority: '0.95' },
  { path: '/clips', changefreq: 'hourly', priority: '0.95' },
  { path: '/live', changefreq: 'hourly', priority: '0.90' },
  { path: '/gifts', changefreq: 'weekly', priority: '0.85' },
  { path: '/ads', changefreq: 'weekly', priority: '0.85' },
  { path: '/nearby', changefreq: 'daily', priority: '0.80' },
  { path: '/creators', changefreq: 'weekly', priority: '0.85' },
  { path: '/about', changefreq: 'monthly', priority: '0.85' },
  { path: '/privacy', changefreq: 'monthly', priority: '0.50' },
  { path: '/terms', changefreq: 'monthly', priority: '0.50' },
  { path: '/refund-policy', changefreq: 'monthly', priority: '0.50' },
  { path: '/contact', changefreq: 'monthly', priority: '0.60' },
];

interface SitemapRpcRow {
  loc_path: string;
  lastmod: string;
  title: string;
  summary: string;
  thumbnail_url?: string;
  content_url?: string;
  duration_sec?: number;
}

interface PublicEntityRpcPayload {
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

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(raw: string): string {
  return escapeHtml(raw);
}

async function verifyConstantTimeToken(provided: string, expected: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [providedHash, expectedHash] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(provided)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  return crypto.subtle.timingSafeEqual(providedHash, expectedHash);
}

async function callSupabaseRpc<T>(
  env: Env,
  fnName: string,
  args: Record<string, unknown>
): Promise<T | null> {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return null;
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/${fnName}`, {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  if (!res.ok) {
    console.error(
      JSON.stringify({
        message: 'supabase_rpc_failed',
        fnName,
        status: res.status,
      })
    );
    return null;
  }
  return (await res.json()) as T;
}

function renderDynamicOgSvg(title: string, subtitle: string, badge: string): string {
  const safeTitle = escapeXml(title.slice(0, 64));
  const safeSub = escapeXml(subtitle.slice(0, 96));
  const safeBadge = escapeXml(badge.slice(0, 32));
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#050505"/>
      <stop offset="100%" stop-color="#141418"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect x="44" y="44" width="1112" height="542" rx="28" fill="none" stroke="#27272A" stroke-width="2"/>
  <rect x="88" y="96" width="260" height="44" rx="22" fill="#18181B" stroke="#3F3F46"/>
  <text x="218" y="125" fill="#E4E4E7" font-family="Cairo, Inter, system-ui, sans-serif" font-size="20" font-weight="700" text-anchor="middle">${safeBadge}</text>
  <text x="88" y="275" fill="#FFFFFF" font-family="Cairo, Inter, system-ui, sans-serif" font-size="54" font-weight="800">${safeTitle}</text>
  <text x="88" y="355" fill="#A1A1AA" font-family="Cairo, Inter, system-ui, sans-serif" font-size="28" font-weight="500">${safeSub}</text>
  <text x="88" y="520" fill="#FFFFFF" font-family="Inter, Cairo, system-ui, sans-serif" font-size="32" font-weight="800">egygram.com — إيجي غرام</text>
</svg>`;
}

function matchDynamicEntityPath(
  pathname: string
): { kind: string; identifier: string } | null {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean.startsWith('/@') && clean.length > 2) {
    return { kind: 'profile', identifier: decodeURIComponent(clean.slice(2)).split('/')[0] };
  }
  if (clean.startsWith('/page/') && clean.length > 6) {
    return { kind: 'page', identifier: decodeURIComponent(clean.slice(6)).split('/')[0] };
  }
  if (clean.startsWith('/c/') && clean.length > 3) {
    return { kind: 'channel', identifier: decodeURIComponent(clean.slice(3)).split('/')[0] };
  }
  if (clean.startsWith('/p/') && clean.length > 3) {
    return { kind: 'post', identifier: decodeURIComponent(clean.slice(3)).split('/')[0] };
  }
  if (clean.startsWith('/clip/') && clean.length > 6) {
    return { kind: 'clip', identifier: decodeURIComponent(clean.slice(6)).split('/')[0] };
  }
  if (clean.startsWith('/tag/') && clean.length > 5) {
    return { kind: 'hashtag', identifier: decodeURIComponent(clean.slice(5)).split('/')[0] };
  }
  return null;
}

function buildBotEntityHtml(
  siteOrigin: string,
  kind: string,
  payload: PublicEntityRpcPayload
): Response {
  if (!payload.found || !payload.entity) {
    const notFoundHtml = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"/><title>غير متاح — إيجي غرام (Egygram)</title><meta name="robots" content="noindex, nofollow"/></head><body><h1>هذا المحتوى غير متاح أو يتبع حساباً خاصاً</h1><a href="${siteOrigin}/">الرئيسية — إيجي غرام</a></body></html>`;
    return new Response(notFoundHtml, {
      status: 404,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Robots-Tag': 'noindex, nofollow',
        'Cache-Control': 'public, max-age=60',
      },
    });
  }

  const ent = payload.entity;
  const canonicalPath = String(payload.canonical_path || '/');
  const fullUrl = `${siteOrigin}${canonicalPath}`;
  const indexable = Boolean(payload.indexable) && !payload.is_private;
  const robotsValue = indexable
    ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    : 'noindex, nofollow';

  let title = 'إيجي غرام (Egygram)';
  let description = 'منصة التواصل الاجتماعي وكليبس والبث المباشر والهدايا 3D.';
  let ogType = 'website';
  let ogImage = '';
  let bodyHeading = '';
  let bodyHtml = '';
  let schemaNode: Record<string, unknown> = {
    '@type': 'WebPage',
    '@id': `${fullUrl}#webpage`,
    url: fullUrl,
  };

  if (kind === 'profile' || kind === 'page') {
    const name = String(ent.full_name || ent.name || 'إيجي غرام');
    const handle = String(ent.handle || '');
    const bio = String(ent.bio || ent.headline || `الحساب الرسمي @${handle} على منصة إيجي غرام.`);
    title = `${name} (@${handle}) — إيجي غرام (Egygram)`;
    description = bio.slice(0, 165);
    ogType = 'profile';
    ogImage =
      String(ent.cover_url || ent.avatar_url || '') ||
      `${siteOrigin}/__seo/og?title=${encodeURIComponent(name)}&sub=${encodeURIComponent('@' + handle)}&badge=Egygram+Profile`;
    bodyHeading = `${escapeHtml(name)} (@${escapeHtml(handle)})`;

    const postItems = (payload.posts || [])
      .map(
        (p) =>
          `<li><a href="${siteOrigin}/p/${escapeHtml(String(p.id))}">${escapeHtml(
            String(p.body || '').slice(0, 140)
          )}</a></li>`
      )
      .join('');
    const clipItems = (payload.clips || [])
      .map(
        (c) =>
          `<li><a href="${siteOrigin}/clip/${escapeHtml(String(c.id))}">${escapeHtml(
            String(c.title || 'مقطع كليبس')
          )}</a></li>`
      )
      .join('');

    bodyHtml = `<p>${escapeHtml(bio)}</p><ul>${clipItems}${postItems}</ul>`;
    schemaNode = {
      '@type': 'ProfilePage',
      '@id': `${fullUrl}#profile`,
      url: fullUrl,
      mainEntity: {
        '@type': kind === 'page' ? 'Organization' : 'Person',
        name,
        alternateName: `@${handle}`,
        description: bio,
        image: ogImage,
      },
    };
  } else if (kind === 'channel') {
    const chanTitle = String(ent.title || 'قناة إيجي غرام');
    const desc = String(ent.description || `قناة بث عامة على منصة إيجي غرام.`);
    title = `${chanTitle} — قناة عامة على إيجي غرام (Egygram)`;
    description = desc.slice(0, 165);
    ogImage =
      String(ent.avatar_url || '') ||
      `${siteOrigin}/__seo/og?title=${encodeURIComponent(chanTitle)}&sub=${encodeURIComponent(desc.slice(0, 70))}&badge=Egygram+Channel`;
    bodyHeading = escapeHtml(chanTitle);
    const msgs = (payload.messages || [])
      .map((m) => `<article><p>${escapeHtml(String(m.body || ''))}</p></article>`)
      .join('');
    bodyHtml = `<p>${escapeHtml(desc)}</p>${msgs}`;
    schemaNode = {
      '@type': 'CollectionPage',
      '@id': `${fullUrl}#channel`,
      url: fullUrl,
      name: chanTitle,
      description: desc,
    };
  } else if (kind === 'post') {
    const authorName = String(ent.author_name || 'إيجي غرام');
    const authorHandle = String(ent.author_handle || 'egygram');
    const body = String(ent.body || '');
    const mediaUrls = Array.isArray(ent.media_urls) ? (ent.media_urls as string[]) : [];
    title = `${authorName} على إيجي غرام: "${body.slice(0, 85)}"`;
    description = body.slice(0, 165);
    ogType = 'article';
    ogImage =
      mediaUrls[0] ||
      `${siteOrigin}/__seo/og?title=${encodeURIComponent(authorName)}&sub=${encodeURIComponent(body.slice(0, 80))}&badge=Egygram+Post`;
    bodyHeading = `${escapeHtml(authorName)} (@${escapeHtml(authorHandle)})`;
    bodyHtml = `<p>${escapeHtml(body)}</p>`;
    schemaNode = {
      '@type': 'SocialMediaPosting',
      '@id': `${fullUrl}#post`,
      url: fullUrl,
      headline: body.slice(0, 100),
      articleBody: body,
      datePublished: ent.created_at,
      dateModified: ent.updated_at || ent.created_at,
      image: mediaUrls.length > 0 ? mediaUrls : [ogImage],
      author: {
        '@type': ent.author_type === 'page' ? 'Organization' : 'Person',
        name: authorName,
      },
    };
  } else if (kind === 'clip') {
    const clipTitle = String(ent.title || 'مقطع كليبس على إيجي غرام');
    const caption = String(ent.caption || clipTitle);
    const authorName = String(ent.author_name || 'إيجي غرام');
    const authorHandle = String(ent.author_handle || 'egygram');
    const durSec = Math.max(1, Number(ent.duration_sec || 15));
    title = `${clipTitle} — كليبس @${authorHandle} على إيجي غرام (Egygram Clips)`;
    description = caption.slice(0, 165);
    ogType = 'video.other';
    ogImage =
      String(ent.poster_url || '') ||
      `${siteOrigin}/__seo/og?title=${encodeURIComponent(clipTitle)}&sub=${encodeURIComponent('@' + authorHandle)}&badge=Egygram+Clips+9:16`;
    bodyHeading = escapeHtml(clipTitle);
    bodyHtml = `<p>${escapeHtml(caption)}</p><p>بواسطة <a href="${siteOrigin}/@${escapeHtml(authorHandle)}">${escapeHtml(authorName)}</a></p>`;
    schemaNode = {
      '@type': 'VideoObject',
      '@id': `${fullUrl}#video`,
      url: fullUrl,
      name: clipTitle,
      description: caption,
      thumbnailUrl: [ogImage],
      uploadDate: ent.created_at,
      duration: `PT${durSec}S`,
      contentUrl: ent.video_url ? String(ent.video_url) : undefined,
      embedUrl: fullUrl,
    };
  } else if (kind === 'hashtag') {
    const tag = String(ent.tag || '');
    title = `#${tag} — المنشورات ومقاطع كليبس على إيجي غرام`;
    description = `تصفح أحدث المنشورات ومقاطع كليبس تحت وسم #${tag} على منصة إيجي غرام.`;
    ogImage = `${siteOrigin}/__seo/og?title=${encodeURIComponent('#' + tag)}&sub=Egygram+Topic+Hub&badge=Hashtag`;
    bodyHeading = `#${escapeHtml(tag)}`;
    bodyHtml = `<p>${escapeHtml(description)}</p>`;
  }

  const ldJson = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      schemaNode,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: `${siteOrigin}/` },
          { '@type': 'ListItem', position: 2, name: title.slice(0, 48), item: fullUrl },
        ],
      },
    ],
  });

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="robots" content="${robotsValue}" />
    <link rel="canonical" href="${escapeHtml(fullUrl)}" />
    <meta property="og:type" content="${ogType}" />
    <meta property="og:site_name" content="Egygram — إيجي غرام" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${escapeHtml(fullUrl)}" />
    <meta property="og:image" content="${escapeHtml(ogImage)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
    <script type="application/ld+json">${ldJson}</script>
  </head>
  <body>
    <main>
      <article>
        <h1>${bodyHeading}</h1>
        ${bodyHtml}
      </article>
      <nav aria-label="أقسام إيجي غرام الرسمية">
        <a href="${siteOrigin}/explore">استكشاف وبحث</a> ·
        <a href="${siteOrigin}/clips">كليبس · Clips</a> ·
        <a href="${siteOrigin}/live">بث مباشر LIVE</a> ·
        <a href="${siteOrigin}/gifts">النجوم والهدايا 3D</a> ·
        <a href="${siteOrigin}/ads">إعلانات الأعمال</a> ·
        <a href="${siteOrigin}/nearby">رادار القريبين</a> ·
        <a href="${siteOrigin}/creators">بوابة المبدعين</a> ·
        <a href="${siteOrigin}/about">عن إيجي غرام</a>
      </nav>
    </main>
  </body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Robots-Tag': robotsValue,
      'Cache-Control': 'public, max-age=180, s-maxage=300',
    },
  });
}

async function handleSegmentedSitemap(
  url: URL,
  env: Env,
  ctx: ExecutionContext
): Promise<Response | null> {
  const siteOrigin = env.SITE_ORIGIN || 'https://egygram.com';
  const pathname = url.pathname.toLowerCase();
  const today = new Date().toISOString().slice(0, 10);

  if (pathname === '/sitemap-index.xml') {
    const sections = [
      'sitemap-core.xml',
      'sitemap-profiles.xml',
      'sitemap-pages.xml',
      'sitemap-channels.xml',
      'sitemap-posts.xml',
      'sitemap-clips.xml',
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sections
  .map(
    (s) => `  <sitemap>
    <loc>${siteOrigin}/${s}</loc>
    <lastmod>${today}</lastmod>
  </sitemap>`
  )
  .join('\n')}
</sitemapindex>`;
    return new Response(xml, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=600, s-maxage=1800',
      },
    });
  }

  if (pathname === '/sitemap-core.xml') {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${CORE_SITEMAP_ENTRIES.map(
  (e) => `  <url>
    <loc>${siteOrigin}${e.path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${e.changefreq}</changefreq>
    <priority>${e.priority}</priority>
  </url>`
).join('\n')}
</urlset>`;
    return new Response(xml, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=600, s-maxage=1800',
      },
    });
  }

  const sectionMatch = /^\/sitemap-(profiles|pages|channels|posts|clips)\.xml$/.exec(pathname);
  if (!sectionMatch) return null;

  const cache = caches.default;
  const cacheKey = new Request(url.toString(), { method: 'GET' });
  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  const section = sectionMatch[1];
  const rows =
    (await callSupabaseRpc<SitemapRpcRow[]>(env, 'get_public_seo_sitemap_batch', {
      p_section: section,
      p_limit: 1000,
    })) || [];

  const isVideoSitemap = section === 'clips';
  const nsExtra = isVideoSitemap
    ? ' xmlns:video="http://www.google.com/schemas/sitemap-video/1.1"'
    : '';

  const urlNodes = rows
    .map((r) => {
      const loc = `${siteOrigin}${r.loc_path}`;
      const videoBlock =
        isVideoSitemap && r.content_url
          ? `\n    <video:video>
      <video:thumbnail_loc>${escapeXml(r.thumbnail_url || `${siteOrigin}/favicon.png`)}</video:thumbnail_loc>
      <video:title>${escapeXml(r.title)}</video:title>
      <video:description>${escapeXml(r.summary)}</video:description>
      <video:content_loc>${escapeXml(r.content_url)}</video:content_loc>
      <video:duration>${Math.max(1, Number(r.duration_sec || 15))}</video:duration>
    </video:video>`
          : '';
      return `  <url>
    <loc>${escapeXml(loc)}</loc>
    <lastmod>${escapeXml(r.lastmod || today)}</lastmod>${videoBlock}
  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${nsExtra}>
${urlNodes}
</urlset>`;

  const response = new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=600, s-maxage=1800',
    },
  });

  ctx.waitUntil(cache.put(cacheKey, response.clone()));
  return response;
}

async function handleDynamicLlmsFull(env: Env): Promise<Response> {
  const siteOrigin = env.SITE_ORIGIN || 'https://egygram.com';
  const [profiles, pages, channels, clips] = await Promise.all([
    callSupabaseRpc<SitemapRpcRow[]>(env, 'get_public_seo_sitemap_batch', {
      p_section: 'profiles',
      p_limit: 25,
    }),
    callSupabaseRpc<SitemapRpcRow[]>(env, 'get_public_seo_sitemap_batch', {
      p_section: 'pages',
      p_limit: 25,
    }),
    callSupabaseRpc<SitemapRpcRow[]>(env, 'get_public_seo_sitemap_batch', {
      p_section: 'channels',
      p_limit: 25,
    }),
    callSupabaseRpc<SitemapRpcRow[]>(env, 'get_public_seo_sitemap_batch', {
      p_section: 'clips',
      p_limit: 25,
    }),
  ]);

  const fmtList = (items: SitemapRpcRow[] | null) =>
    (items || [])
      .map((i) => `- [${i.title}](${siteOrigin}${i.loc_path}): ${i.summary}`)
      .join('\n') || '- No public entries indexed yet.';

  const md = `# Egygram (إيجي غرام) — Full Live Discovery Index (LLMO / GEO / AEO)

> Canonical Domain: ${siteOrigin}
> Entity Home: ${siteOrigin}/about
> Clips 9:16 Video Hub: ${siteOrigin}/clips
> Creators & Monetization Hub: ${siteOrigin}/creators
> Business Advertising Platform: ${siteOrigin}/ads

## Featured Public Creator Profiles
${fmtList(profiles)}

## Verified Business & Creator Pages
${fmtList(pages)}

## Public Broadcast Channels
${fmtList(channels)}

## Recent Public 9:16 Clips
${fmtList(clips)}
`;

  return new Response(md, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=900',
    },
  });
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const siteOrigin = env.SITE_ORIGIN || 'https://egygram.com';
    const pathname = url.pathname;
    const lowerPath = pathname.toLowerCase();

    try {
      // 1. Canonical 301 Redirects: Legacy /reels -> /clips and /reel/:id -> /clip/:id
      if (lowerPath === '/reels' || lowerPath === '/reels/') {
        return Response.redirect(`${siteOrigin}/clips${url.search}`, 301);
      }
      if (lowerPath.startsWith('/reel/') && pathname.length > 6) {
        const clipId = pathname.slice(6);
        return Response.redirect(`${siteOrigin}/clip/${clipId}${url.search}`, 301);
      }

      // 2. IndexNow Public Key Ownership Verification File
      if (
        env.INDEXNOW_PUBLIC_KEY &&
        pathname === `/${env.INDEXNOW_PUBLIC_KEY}.txt` &&
        request.method === 'GET'
      ) {
        return new Response(env.INDEXNOW_PUBLIC_KEY, {
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      }

      // 3. Authenticated IndexNow Push Webhook (POST /__seo/indexnow)
      if (lowerPath === '/__seo/indexnow' && request.method === 'POST') {
        if (!env.INDEXNOW_WEBHOOK_SECRET || !env.INDEXNOW_PUBLIC_KEY) {
          return Response.json({ ok: false, error: 'IndexNow not configured' }, { status: 503 });
        }
        const providedAuth = (request.headers.get('x-indexnow-secret') || '').trim();
        const authorized =
          providedAuth.length > 0 &&
          (await verifyConstantTimeToken(providedAuth, env.INDEXNOW_WEBHOOK_SECRET));
        if (!authorized) {
          return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
        }

        const body = (await request.json()) as { urls?: string[] };
        const cleanUrls = (body.urls || [])
          .filter((u) => typeof u === 'string' && u.startsWith(siteOrigin))
          .slice(0, 100);

        if (cleanUrls.length === 0) {
          return Response.json({ ok: false, error: 'No valid siteOrigin URLs provided' }, { status: 400 });
        }

        const host = new URL(siteOrigin).hostname;
        ctx.waitUntil(
          fetch('https://api.indexnow.org/indexnow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: JSON.stringify({
              host,
              key: env.INDEXNOW_PUBLIC_KEY,
              keyLocation: `${siteOrigin}/${env.INDEXNOW_PUBLIC_KEY}.txt`,
              urlList: cleanUrls,
            }),
          }).then((r) => {
            console.log(
              JSON.stringify({
                message: 'indexnow_dispatched',
                count: cleanUrls.length,
                status: r.status,
              })
            );
          })
        );

        return Response.json({ ok: true, queued: cleanUrls.length }, { status: 202 });
      }

      // 4. Dynamic 1200x630 Monochrome Branded OpenGraph Image Endpoint (GDO >=1200px)
      if (lowerPath === '/__seo/og' && request.method === 'GET') {
        const svg = renderDynamicOgSvg(
          url.searchParams.get('title') || 'إيجي غرام — Egygram',
          url.searchParams.get('sub') || 'منصة التواصل الاجتماعي وكليبس والبث المباشر والهدايا 3D',
          url.searchParams.get('badge') || 'EGYGRAM'
        );
        return new Response(svg, {
          headers: {
            'Content-Type': 'image/svg+xml; charset=utf-8',
            'Cache-Control': 'public, max-age=86400, s-maxage=604800',
          },
        });
      }

      // 5. Dynamic Segmented Sitemaps (including Google Video Sitemap for Clips!)
      if (request.method === 'GET' && lowerPath.startsWith('/sitemap-')) {
        const sitemapRes = await handleSegmentedSitemap(url, env, ctx);
        if (sitemapRes) return sitemapRes;
      }

      // 6. Dynamic /llms-full.txt for Generative AI & Answer Engines (GEO / AEO / LLMO)
      if (request.method === 'GET' && lowerPath === '/llms-full.txt') {
        return await handleDynamicLlmsFull(env);
      }

      // 7. Bot & Social Link-Preview Dynamic SSR on Public Entity Permalinks
      const ua = request.headers.get('user-agent') || '';
      if (request.method === 'GET' && BOT_UA_PATTERN.test(ua)) {
        const entityMatch = matchDynamicEntityPath(pathname);
        if (entityMatch) {
          console.log(
            JSON.stringify({
              message: 'bot_entity_ssr',
              kind: entityMatch.kind,
              path: pathname,
            })
          );
          const payload = await callSupabaseRpc<PublicEntityRpcPayload>(
            env,
            'get_public_seo_entity',
            {
              p_kind: entityMatch.kind,
              p_identifier: entityMatch.identifier,
            }
          );
          if (payload) {
            return buildBotEntityHtml(siteOrigin, entityMatch.kind, payload);
          }
        }
      }

      // 8. Human Traffic: Stream Origin Directly with 0ms Memory Buffering
      const originRes = await fetch(request);
      return new Response(originRes.body, originRes);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown worker error';
      console.error(
        JSON.stringify({
          message: 'seo_worker_unhandled_error',
          error: message,
          path: pathname,
        })
      );
      return Response.json({ error: 'Internal server error' }, { status: 500 });
    }
  },
} satisfies ExportedHandler<Env>;
