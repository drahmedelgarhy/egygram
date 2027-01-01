# EGYGRAM — Complete SEO, GEO, AEO, SXO, LLMO, Sitelinks, VSEO, GDO, Universal Links & ASO Launch Playbook

هذا الدليل يوثّق التشغيل الفعلي لكافة الطبقات الـ 6 التي تم بناؤها في المشروع الأساسي (`D:\ايجي جرام`) بعد اعتماد تسمية **كليبس (`Clips` / `/clips` / `/clip/:id`)** ودمج الدفع المباشر عبر **Kashier + PayPal Business** في مدير الإعلانات.

---

## 1. تفعيل مفاتيح الدفع المدمج في مدير الإعلانات (`Kashier` + `PayPal Business`)

تم نشر الإصدار **v3** من دالة `ads-billing` على مشروع Supabase (`sfuqwgaholbywnbhfggv`). لتفعيل التحصيل المالي الحي داخل `adsmanager.egygram.com` (مع بقاء وضع `Sandbox` المعزول جاهزاً للاختبار):

```powershell
# 1) مفاتيح حساب التاجر في كاشير (Visa / Mastercard / Meeza + المحافظ الذكية داخل الموقع)
npx supabase secrets set `
  KASHIER_MERCHANT_ID="MID-XXXX-XXX" `
  KASHIER_API_KEY="YOUR_KASHIER_PAYMENT_API_KEY" `
  KASHIER_SECRET_KEY="YOUR_KASHIER_V3_SECRET_KEY" `
  KASHIER_MODE="live" `
  --project-ref sfuqwgaholbywnbhfggv

# رابط الـ Webhook الرسمي الذي يُسجّل في لوحة تحكم Kashier:
# https://sfuqwgaholbywnbhfggv.supabase.co/functions/v1/ads-billing?action=webhook

# 2) مفاتيح حساب التاجر في PayPal Business (للدفع الدولي بالدولار الأمريكي Orders v2)
npx supabase secrets set `
  PAYPAL_CLIENT_ID="YOUR_PAYPAL_LIVE_CLIENT_ID" `
  PAYPAL_CLIENT_SECRET="YOUR_PAYPAL_LIVE_CLIENT_SECRET" `
  PAYPAL_ENV="live" `
  --project-ref sfuqwgaholbywnbhfggv
```

> **ملاحظة Custom UI Card API مع كاشير:** فور تفعيل خدمة **Server-to-Server Custom UI Card API** على معرّف التاجر (`MID`) من دعم Kashier بعد فحص SSL/PCI، أضف المتغير `KASHIER_DIRECT_S2S_ENABLED="true"` ليتم تمرير حقول البطاقة مباشرة دون أي إطار خارجي باستثناء شاشة رمز البنك الإلزامي `3D Secure OTP`.

---

## 2. نشر خادم الحافة `Cloudflare Edge SEO Worker` (الطبقة 1 و3)

يوجد العامل الكامل في `cloudflare/seo-edge-worker/` ومجهّز وفق أحدث معايير Cloudflare Workers (`compatibility_date: "2027-01-01"` مع تفعيل `Logs` و`Traces`).

```powershell
Set-Location 'D:\ايجي جرام\cloudflare\seo-edge-worker'
npm install
npx wrangler secret put SUPABASE_ANON_KEY
npx wrangler secret put INDEXNOW_WEBHOOK_SECRET
npx wrangler deploy
```

بعد النشر، اربط المسار `egygram.com/*` بالعامل من لوحة Cloudflare (`Workers Routes`)، ليقوم تلقائياً بتقديم:
- تحويل `301` دائم من `/reels` إلى `/clips` ومن `/reel/:id` إلى `/clip/:id`.
- خريطة المواقع المقسّمة `https://egygram.com/sitemap-index.xml` شاملة خريطة الفيديو **`https://egygram.com/sitemap-clips.xml`** بوسوم `<video:video>` الرسمية لجوجل.
- الفهرس الكامل لمحركات الذكاء الاصطناعي **`https://egygram.com/llms-full.txt`**.
- صور المعاينة الاجتماعية الديناميكية بدقة `1200x630` (`/__seo/og`) المؤهلة لـ **Google Discover (GDO)**.
- عرض SSR فوري لبوتات `Googlebot` و`Bingbot` و`OAI-SearchBot` و`PerplexityBot` و`ClaudeBot` و`WhatsApp` و`TelegramBot` على مسارات `/@handle` و`/page/:handle` و`/c/:handle` و`/p/:id` و`/clip/:id` و`/tag/:slug` مع احترام بوابة الجودة (`Quality Gate`) وخصوصية الحسابات.

---

## 3. تسجيل خرائط المواقع في Google Search Console و Bing Webmaster Tools

1. افتح **Google Search Console** على خاصية الدومين `egygram.com`.
2. أضف خريطتَي المواقع:
   - `https://egygram.com/sitemap-index.xml`
   - `https://egygram.com/sitemap.xml`
3. اطلب فهرسة الروابط المرجعية الـ 8 (لتثبيت **Google Sitelinks** و**Knowledge Graph**):
   - `https://egygram.com/`
   - `https://egygram.com/explore`
   - `https://egygram.com/clips`
   - `https://egygram.com/live`
   - `https://egygram.com/gifts`
   - `https://egygram.com/ads`
   - `https://egygram.com/creators`
   - `https://egygram.com/about`
4. في **Bing Webmaster Tools**، فعّل مفتاح **IndexNow** (`egygram2027indexnow8f4c2a1b9e`) ليتم إشعار Bing وCopilot وChatGPT Search لحظياً بأي مقطع كليبس أو قناة عامة تتجاوز بوابة الجودة.

---

## 4. ضبط Universal Links (iOS) و App Links (Android)

1. في الملف `public/.well-known/apple-app-site-association`: استبدل `TEAM_ID_PLACEHOLDER` بمعرّف فريق Apple Developer المكون من 10 أحرف (مثل `A1B2C3D4E5.com.egygram.app`).
2. في الملف `public/.well-known/assetlinks.json`: استبدل `REPLACE_WITH_PLAY_APP_SIGNING_SHA256_FINGERPRINT` ببصمة شهادة توقيع Google Play Console (`SHA-256`).
3. ملاحظة امتثال متجر Apple: تم استثناء المسار `/ads*` صراحةً (`"exclude": true`) من `apple-app-site-association` لضمان بقاء إدارة الإعلانات التجارية على متصفح الويب وعدم فتحها داخل تطبيق iOS الاجتماعي.

---

## 5. حزمة تهيئة متاجر التطبيقات (`ASO` — Apple App Store & Google Play)

### أ) النسخة العربية (`ar`)
- **اسم التطبيق (30 حرفاً):** `إيجي غرام: كليبس وبث مباشر`
- **العنوان الفرعي / Subtitle (30 حرفاً):** `تواصل، قنوات، وهدايا 3D`
- **حقل الكلمات المفتاحية لـ iOS (100 حرف بدون مسافات زائدة):**
  `ايجي غرام,كليبس,فيديو قصير,بث مباشر,قنوات,دردشة,هدايا,فلاتر كاميرا,مبدعين,تواصل اجتماعي,اصدقاء`
- **الوصف المختصر لـ Google Play (80 حرفاً):**
  `منشورات، مقاطع كليبس 9:16، بث مباشر LIVE، 71 هدية 3D، قنوات، و112 فلتر كاميرا.`

### ب) النسخة الإنجليزية (`en-US`)
- **App Name (30 chars):** `Egygram: Clips, Live & Chat`
- **Subtitle (30 chars):** `Social Feed, Channels & Gifts`
- **iOS Keywords Field (100 chars):**
  `clips,short video,live stream,3d gifts,channels,groups,camera filters,arabic social,creators,nearby`
- **Google Play Short Description (80 chars):**
  `Social feeds, 9:16 Clips, LIVE streams, 71 animated 3D gifts & 112 camera lenses`

### ج) أحداث داخل التطبيق (`In-App Events` / `Promotional Content`)
1. **تحدي الساعة الذهبية على كليبس (`Golden Hour Clips Challenge`):** يشجع المبدعين على تصوير مقاطع كليبس 9:16 بفلاتر السينما مع جائزة تاج الملوك الذهبي 3D.
2. **مهرجان هدايا إيجي غرام لايف 3D (`Egygram LIVE 3D Gifts Showcase`):** يبرز الهدايا المصرية والعالمية الـ 71 داخل نتائج بحث App Store وGoogle Play.
