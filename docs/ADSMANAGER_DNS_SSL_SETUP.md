# إعداد الدومين الفرعي `adsmanager.egygram.com` وشهادة SSL والتوجيه

> **ملاحظة تنفيذية:** هذا الدليل مُجهّز للتطبيق عند اعتماد النشر الرسمي؛ لم يتم إجراء أي تعديل على سجلات Cloudflare DNS الحية التزاماً بسياسة التنفيذ.

---

## 1. كيف يعمل التوجيه المدمج حالياً في التطبيق (`src/lib/seo.ts` & `src/App.tsx`)

يدعم الكود الحالي كلاً من النطاق الفرعي المخصص والمسار الفرعي تلقائياً دون الحاجة لبناء مشروع منفصل:

1. **`https://egygram.com/ads`**
   يعرض الصفحة التعريفية والتسويقية لخدمة الإعلانات (`AdsLandingView.tsx`) باللغتين العربية (RTL) والإنجليزية (LTR) مع شرح المواضع وبكسل التتبع ونظام الضمان المالي، ويوجه المعلنين إلى لوحة مدير الإعلانات.
2. **`https://adsmanager.egygram.com/`** *(أو `https://egygram.com/ads/manager` قبل ربط النطاق الفرعي)*
   يتعرف التطبيق تلقائياً على `window.location.hostname === 'adsmanager.egygram.com'` ويعرض لوحة **Egygram Ads Manager** مباشرة كمنصة مستقلة للأعمال.

---

## 2. خطوات إعداد DNS و SSL على Cloudflare

عند الرغبة في تفعيل `adsmanager.egygram.com`:

### الخيار أ: الاستضافة عبر Cloudflare Pages (الموصى به لتعدد النطاقات الفرعية)
1. اربط مستودع `egygram` بمشروع Cloudflare Pages بأمر البناء `npm run build` ومجلد المخرجات `dist`.
2. أضف النطاقين المخصصين داخل **Custom Domains**:
   - `egygram.com`
   - `adsmanager.egygram.com`
3. يقوم Cloudflare تلقائياً بإنشاء سجل `CNAME` proxied (Orange Cloud) وإصدار شهادة SSL/TLS (Universal + Edge Certificate) للنطاقين.

### الخيار ب: الاستمرار على GitHub Pages مع Cloudflare Worker Route للنطاق الفرعي
بما أن GitHub Pages يقبل نطاقاً واحداً فقط في ملف `public/CNAME` (`egygram.com`):
1. في Cloudflare DNS أضف السجل:
   - **Type:** `CNAME`
   - **Name:** `adsmanager`
   - **Target:** `egygram.com`
   - **Proxy status:** `Proxied` (سحابة برتقالية لتفعيل SSL و WAF)
2. أضف Cloudflare Worker خفيفاً على المسار `adsmanager.egygram.com/*` يمرر الطلبات إلى أصل `https://egygram.com` مع الحفاظ على ترويسة المتصفح، فيستقبل المتصفح التطبيق على `https://adsmanager.egygram.com` ويعمل `isAdsManagerDedicatedHost()` فوراً.

---

## 3. تحديث قوائم السماح (Whitelists) بعد تفعيل النطاق الفرعي

1. **Firebase Console -> Authentication -> Settings -> Authorized domains:**
   أضف `adsmanager.egygram.com`.
2. **Supabase Dashboard -> Authentication -> URL Configuration -> Redirect URLs:**
   أضف `https://adsmanager.egygram.com/**`.
3. **Paymob Dashboard -> Payment Integrations:**
   - **Transaction Processed Callback (Webhook POST):**
     `https://sfuqwgaholbywnbhfggv.supabase.co/functions/v1/ads-billing?action=webhook`
   - **Transaction Response Callback (Redirect GET):**
     `https://adsmanager.egygram.com/` (أو `https://egygram.com/ads/manager`)
