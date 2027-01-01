# EGYGRAM ADS MANAGER — COMPLETE PRODUCT & TECHNICAL AUDIT

- **التاريخ:** 2026-12-30
- **المشروع المدقّق:** `D:\ايجي جرام` (`https://egygram.com/ads`) · Supabase Project `sfuqwgaholbywnbhfggv` (PostgreSQL 17)
- **نطاق التدقيق:** فحص قرائي فقط (**Read-Only Forensic Audit**) للكود الفعلي (`src/`, `mobile/`, `supabase/functions/`, `supabase/migrations/`) + فحص قرائي مباشر لقاعدة البيانات الحية (`pg_policies`, `information_schema.triggers`, `pg_proc`, `pg_extension`, `pg_get_functiondef`, وعدادات الجداول + قائمة Edge Functions المنشورة).
- **الالتزام بضوابط السلامة:** لم يتم تعديل أي سطر كود، ولم تُجرَ أي عمليات ترحيل أو دفع أو نشر أو حذف أو تعديل بيانات.

---

## 1. الملخص التنفيذي (Executive Summary)

### تقييم الجاهزية النهائي: **`Prototype`** *(أقرب إلى نموذج أولي بواجهة متقدمة + جداول تخزين أساسية — **غير جاهز نهائياً** لـ `Advertiser Beta` أو `Production Ready` ولا يجوز استقبال أموال معلنين عليه بصورته الحالية)*

رغم أن واجهة **`/ads`** ([AdsManagerView.tsx](file:///D:/ايجي%20جرام/src/components/AdsManagerView.tsx)) تبدو بصرياً قريبة من **Meta Ads Manager** وتستند إلى 11 جدولاً حقيقياً على Supabase (`ad_accounts`, `ad_campaigns`, `ad_sets`, `ad_creatives`, `ad_audiences`, `ad_pixels`, `ad_payment_methods`, `ad_invoices`, `ad_leads`, `ad_verified_views`, `payment_orders`)، إلا أن التدقيق الهندسي العميق أثبت وجود **فجوات حرجة (P0)** تمنع تشغيل إعلانات مدفوعة حقيقية بأمان أو موثوقية:

1. **لا يوجد تحصيل مالي أو حجز ميزانية (Escrow) عند إطلاق الحملة:** أي مستخدم يستطيع إنشاء حملة نشطة فوراً (`status = 'active'`) بميزانية افتراضية بدون أي رصيد أو دفع (`create_smart_ad_campaign`).
2. **بوابات الدفع على الويب معطّلة فعلياً (`HTTP 410 Gone`):** كلتا الدالتين `payment-checkout` و`payment-webhook` ترفضان دفع الويب، وإضافة بطاقات `Visa/Mastercard` داخل `Billing` مجرد نموذج إدخال يحفظ `last4` وحالة `verified` مباشرة في القاعدة بدون أي بوابة دفع أو Tokenization.
3. **لا يوجد محرك توزيع إعلانات حقيقي (`Ad Delivery Engine`):** الإعلان يُحفظ كمنشور عادي في جدول `posts` وتعرضه دالة `get_ranked_feed()` بدون أي فحص لحالة الحملة (حتى الحملات المتوقفة أو المرفوضة أو المنتهية الميزانية تبقى ظاهرة!)، وبدون أي مطابقة للجمهور أو الدولة أو العمر أو النوع أو الموضع (`Reels` / `Stories` / `Live` / `Channels` لا تعرض إعلانات أصلاً)، وبدون مزاد أو `Budget Pacing` أو `Frequency Cap` أو `Cron Workers`.
4. **ثغرات أمنية وعزل بيانات حرجة (P0):**
   - سياسة RLS على `ad_campaigns` تسمح لـ `anon` و`authenticated` بقراءة **جميع الحملات النشطة لكل المعلنين** (بما فيها الميزانيات والإنفاق والنتائج)، كما أن `fetchCloudFinanceData()` لا يفلتر بـ `advertiser_user_id`، ما يؤدي لتسرب حملات معلن داخل لوحة معلن آخر.
   - جداول `ad_sets` و`ad_creatives` و`ad_pixels` و`ad_payment_methods` لا تملك Triggers لحماية حقول النظام والإحصاءات وحالة التوثيق (`verified`).
   - دالة `record_verified_ad_view` تعتمد على إشارات مرسلة من المتصفح (يمكن تزويرها بالكامل)، وتقبل `p_host_creator_id` كمعامل مفتوح من العميل (ثغرة تحويل 55% من العائد)، وتحتوي على **خطأ حسابي حرج** يخصم `1 cent` كاملاً (`$0.01`) عن كل مشاهدة بدلاً من `$0.001` (تضخيم إنفاق `10×`) مع تسجيل `+1 cent` في `ledger_entries` مقابل `$0.00005` في `wallet_accounts` (فارق `200×`).
5. **القياس والتقارير و`Egygram Pixel` غير متصلين حقيقياً:** كود الـ Pixel المولّد لا يحمّل أي ملف JS ولا يوجد Endpoint لاستقبال الأحداث، وتقسيمات التقارير (`التقسيم حسب الدولة/العمر/الموضع`) ونسب الوصول (`0.78×`) والنتائج (`+4%`) محسوبة بنسب ثابتة وهمية داخل الواجهة، وفلتر الفترة الزمنية (`dateRange`) لا يفلتر شيئاً.

---

## 2. خريطة المعمارية الحالية وتصنيف كل وحدة (المرحلة 1)

| الوحدة / الطبقة | الملفات / الجداول / الدوال الفعلية | الحالة | الدليل الفني المختصر |
| :--- | :--- | :---: | :--- |
| **Frontend Routes & Entry** | `src/lib/seo.ts:32`, `src/App.tsx:3737-3757,4844-4849`, `vite.config.ts` (`/ads`) | **Implemented** | مسار نظيف `/ads` مع صفحة HTML ثابتة `dist/ads/index.html` وواجهة عمل كاملة منفصلة عن الشريط الاجتماعي. |
| **Frontend Ads Manager UI** | `src/components/AdsManagerView.tsx` (1629 سطراً), `src/styles/ads-manager.css` | **Partially Implemented** | 7 وحدات و3 تبويبات هرمية وDrawer، لكن `dateRange` و`Breakdown` و`Opportunity Score` و`Edit` و`Drafts` بها أجزاء شكلية/محلية غير متصلة. |
| **Mobile Ads / Promote** | `mobile/src/components/PromoteModal.tsx`, `mobile/src/services/iapService.ts` | **UI Only** | لا توجد شاشة Ads Manager في الموبايل؛ `PromoteModal` يعتمد على مفاتيح RevenueCat غير مضبوطة، وحتى لو نجح الشراء يعرض Toast فقط ولا ينشئ حملة في `ad_campaigns`. |
| **Backend Controllers / Edge Functions** | `supabase/functions/payment-checkout/index.ts` (v6), `payment-webhook/index.ts` (v4), `firebase-auth-bridge/index.ts` (v3) | **Partially Implemented** | لا توجد أي Edge Function لإدارة الإعلانات أو توزيعها أو استقبال Pixel أو CAPI؛ دوال الدفع للويب تُرجع `410 Gone`. |
| **Database Schema** | `008`, `009`, `013`, `026_egygram_ads_manager_pro.sql` (11 جدولاً + 11 RPC) | **Partially Implemented** | الجداول موجودة على PostgreSQL 17، لكن 0 صفوف في `ad_campaigns`/`ad_sets`/`ad_creatives`/`ad_invoices`/`ad_pixels`، وهناك انفصال بين `ad_accounts.ad_balance_cents` و`wallet_accounts.advertiser_credit_cents`. |
| **Auth & Authorization** | Firebase Auth + Supabase JWT Bridge + RLS على 11 جدولاً | **Partially Implemented** | المصادقة تعمل، لكن عزل المعلنين مكسور في `ad_campaigns` (`SELECT` مفتوح لـ `anon`/`authenticated`)، ولا توجد أدوار `Advertiser/Analyst/Agency` ولا `ad_account_members`. |
| **Campaign Management** | `create_smart_ad_campaign`, `toggleCloudCampaignStatus`, `publish_ad_campaign_drafts` | **Partially Implemented** | الإنشاء والتشغيل/الإيقاف يعملان، لكن بدون خصم ميزانية، بدون تعديل فعلي (Update)، بدون حذف/أرشفة، والمسودات في الواجهة محلية في الذاكرة فقط (`localDraftCampaigns`). |
| **Ad Sets Management** | `public.ad_sets`, `createAdSetCloud`, `toggleAdSetStatusCloud` | **Partially Implemented** | جدول وواجهة موجودة، لكن لا يوجد Edit/Delete، وحقول `impressions_count`/`reach_count`/`results_count`/`spent_cents` لا يحدّثها أي محرك أبداً وتبقى `0` دائماً. |
| **Ads / Creatives Management** | `public.ad_creatives`, `createAdCreativeCloud`, `toggleAdCreativeStatusCloud` | **Partially Implemented** | يحفظ سجل الإعلان، لكن العرض الفعلي في الخلاصة يقرأ من `posts` وليس من `ad_creatives`، وعدادات `ad_creatives` تبقى `0` للأبد. |
| **Billing & Payments** | `ad_payment_methods`, `ad_invoices`, `payment_orders`, `payment-checkout`, `payment-webhook` | **UI Only / Disconnected** | إضافة Visa/Mastercard شكلية (بدون Tokenization أو بوابة)، شحن الرصيد ينشئ فاتورة `pending` فقط، ودفع الويب مقفل بـ `410 Gone`. |
| **Audience Management** | `public.ad_audiences`, `createAudienceCloud`, `deleteAudienceCloud` | **Partially Implemented** | حفظ وحذف الجماهير في القاعدة يعمل، لكن `estimated_size` معادلة رياضية ثابتة ولا يوجد أي محرك يطابق الجمهور مع المستخدمين فعلياً. |
| **Events Manager / Pixel** | `public.ad_pixels`, `createPixelCloud`, `record_pixel_test_event` | **UI Only / Mock** | يولّد رمز `EGY-PX-...` ويخزّنه، لكن كود JS المولّد لا يحمّل أي سكربت ولا يوجد Ingestion Endpoint ولا جدول أحداث ولا ربط تحويلات. |
| **Reporting & Analytics** | `AdsManagerView.tsx` (جدول + تبويب التقارير + CSV) + `ad_leads` | **Mock / Partially Implemented** | قراءة `ad_leads` وتصدير CSV حقيقيان؛ أما `Breakdown` (دولة/عمر/موضع) و`Reach` (78%) و`Results` (+4%) فمحسوبة بمعادلات وهمية في الواجهة، و`dateRange` غير متصل. |
| **Ad Moderation** | `AdminDashboardView.tsx:1296-1375`, `admin_review_campaign`, `admin_audit_logs` | **Partially Implemented** | يوجد اعتماد/إيقاف/رفض يدوي مع سجل تدقيق، لكن الحملات تُنشر مباشرة بحالة `active` (تتجاوز `pending_review`)، والرفض لا يخفي المنشور من `posts` ولا يوجد فحص آلي أو استئناف. |
| **Ad Delivery Engine** | `get_ranked_feed` + `contentService.ts:144-184` + `FeedView.tsx:58-220` | **Missing** | لا يوجد محرك اختيار مرشحين أو مطابقة جمهور أو مزاد أو Pacing أو جدولة أو Frequency Cap أو توزيع على Reels/Stories/Live/Channels. |
| **Background Workers & Scheduled Jobs** | `pg_extension` فُحصت حياً على Supabase | **Missing** | لا يوجد `pg_cron` ولا أي Worker أو Queue لتصفير الميزانيات اليومية أو إيقاف الحملات المنتهية زمنياً أو تحصيل الفواتير الدورية. |

---

## 3. الوظائف المنفذة فعلاً (Implemented)

| الوظيفة | الملف والمسار | الدالة / الـ Endpoint | الاختبار القرائي الذي تم تشغيله | النتيجة الفعلية |
| :--- | :--- | :--- | :--- | :--- |
| مسار `/ads` وتهيئة SEO الثابتة | `D:\ايجي جرام\src\lib\seo.ts:32,96-104`, `vite.config.ts` | `TAB_TO_PATH.ads`, `parseAppLocation()` | فحص الكود + التحقق من `dist/ads/index.html` | يعمل كمسار نظيف بملء الشاشة مع زر عودة للرئيسية. |
| إنشاء حساب إعلاني تلقائي للمستخدم | `D:\ايجي جرام\supabase\migrations\026_egygram_ads_manager_pro.sql:243-268` | `RPC: public.ensure_my_ad_account(text)` | `execute_sql` على `pg_proc` + عدّ صفوف `ad_accounts` | دالة `SECURITY DEFINER` محظورة على `anon`؛ أنشأت فعلياً صفاً واحداً في `ad_accounts` (`row_count = 1`). |
| حفظ/تعديل إعدادات الحساب الإعلاني | `src/services/adsManagerService.ts:340-362`, `026:162-177` | `updateAdAccountSettingsCloud`, `trg_ad_accounts_protect` | `execute_sql` على `information_schema.triggers` | يحمي `ad_balance_cents`, `status`, `account_code`, `opportunity_score` عند التحديث المباشر من العميل. |
| حفظ وحذف الجماهير المسماة (CRUD) | `src/services/adsManagerService.ts:520-577`, `026:49-63` | `createAudienceCloud`, `deleteAudienceCloud` | فحص RLS في `pg_policies` لجدول `ad_audiences` | جدول محمي بـ RLS (`owner_user_id = auth.uid()`). |
| استقبال وحفظ عملاء نماذج Leads + تصدير CSV | `013:365-397`, `src/services/financeService.ts:547-588`, `FeedView.tsx:163-179` | `RPC: submit_ad_lead`, `fetchMyAdLeads`, `exportLeadsCsv` | فحص `pg_policies` على `ad_leads` + كود `submit_ad_lead` | يحفظ العميل في `ad_leads` ويزيد `ad_campaigns.leads_count` ويسمح لصاحب الحملة فقط بقراءتهم وتصديرهم مع حماية CSV Formula Injection (`sanitizeCsvCell`). |
| المراجعة الإدارية اليدوية للحملات + Audit Log | `src/services/adminService.ts:476`, `AdminDashboardView.tsx:1296-1350` | `RPC: admin_review_campaign(uuid, text, text)` | `pg_get_functiondef('public.admin_review_campaign')` | مقيدة بـ `is_platform_admin(auth.uid())` وتكتب سجلاً في `admin_audit_logs`. |
| التحقق من Webhook الخاص بـ RevenueCat IAP | `supabase/functions/payment-webhook/index.ts:66-172` | `POST /functions/v1/payment-webhook?provider=revenuecat` | قراءة الكود + `list_edge_functions` (v4 ACTIVE) | يتحقق من `Bearer` عبر `timingSafeEqual` + Idempotency عبر `provider_order_id` + يستدعي `credit_paid_order` (`service_role` فقط). |

---

## 4. الوظائف الجزئية (Partially Implemented)

1. **إنشاء الحملات والمجموعات والإعلانات الثلاثية (`Campaigns -> Ad Sets -> Ads`):**
   - الملف: `src/components/AdsManagerView.tsx:557-670`, `src/App.tsx:3375-3515`, `src/services/adsManagerService.ts:364-487`.
   - الدالة: `create_smart_ad_campaign`, `createAdSetCloud`, `createAdCreativeCloud`.
   - الخلل الفعلي: (أ) عند الحفظ يعمل في 3 استدعاءات منفصلة غير ذرية (إن فشل إنشاء `ad_sets` تبقى الحملة يتيمة)؛ (ب) `create_smart_ad_campaign` لا يربط `ad_account_id` ولا يحفظ `budget_strategy` أو `ab_test_enabled` أو `attribution_setting` في صف `ad_campaigns`؛ (ج) لا يوجد Edit حقيقي (التعديل ينشئ حملة جديدة) ولا Delete/Archive.
2. **نظام المسودات (`Drafts`) و`مراجعة ونشر (N)`:**
   - الملف: `src/components/AdsManagerView.tsx:193,491-565`.
   - الخلل الفعلي: `localDraftCampaigns` محفوظة في React State فقط وتضيع عند Reload؛ بينما دالة `publish_ad_campaign_drafts` في `026:270-303` موجودة في القاعدة ولكن الواجهة لا تُدرج مسودات في القاعدة أصلاً!
3. **إيقاف/تشغيل الحملات (`Toggle Switch`):**
   - الملف: `src/App.tsx:3518-3529`, `src/services/financeService.ts:386-395`.
   - الخلل الفعلي: يحدّث `ad_campaigns.status = 'paused'`, لكن **لا يوقف ظهور المنشور الإعلاني في `get_ranked_feed()`** ولا يزامن الحالة مع `ad_sets` أو `ad_creatives`.
4. **رفع الوسائط الإبداعية (`onUploadCreative`):**
   - الملف: `src/components/AdsManagerView.tsx:557-568`, `src/App.tsx:3752`.
   - الخلل الفعلي: يقبل `accept="image/*"` فقط في `<input type="file">` (سطر 1397)، ما يعني أن خيار `فيديو / ريلز` و`دوار (Carousel)` في الواجهة لا يدعمان فعلياً رفع فيديو أو عدة صور!
5. **تحصيل الدفع عبر متاجر الموبايل (`PromoteModal`):**
   - الملف: `mobile/src/components/PromoteModal.tsx:31-48`, `mobile/src/services/iapService.ts:32-65`.
   - الخلل الفعلي: `credit_paid_order` يضيف المبلغ إلى `wallet_accounts.advertiser_credit_cents`, لكن واجهة الموبايل لا تنشئ حملة في `ad_campaigns` ولا تستهلك هذا الرصيد أصلاً.

---

## 5. الوظائف الشكلية أو الوهمية (UI Only / Mock)

| الميزة الظاهرة في الواجهة | الملف والسطر | الحقيقة البرمجية الفعلية |
| :--- | :--- | :--- |
| **إضافة بطاقة Visa / Mastercard / ميزة** | `AdsManagerView.tsx:1487-1591`, `adsManagerService.ts:632-691` | نموذج يحفظ `last4` وحالة `status = 'verified'` مباشرة في `ad_payment_methods` بدون أي اتصال بـ Kashier أو Paymob أو Stripe وبدون Tokenization أو تحقق بنكي. |
| **شحن رصيد الحساب الإعلاني (`+ شحن رصيد إعلاني`)** | `AdsManagerView.tsx:693-736,1594-1628`, `026:331-365` | يستدعي `create_ad_credit_invoice` فينشئ فاتورة `status = 'pending'` فقط؛ لا يفتح صفحة دفع، ولا يوجد Webhook يفعّل الفاتورة أو يضيف قرشاً لـ `ad_accounts.ad_balance_cents`. |
| **كود تتبع `Egygram Pixel` وزر `اختبار حدث`** | `AdsManagerView.tsx:1203-1255`, `026:305-329` | الـ snippet المعروض مجرد `window.egygramPixel.push(...)` بدون `<script src>` وبدون أي Endpoint؛ وزر «اختبار حدث» يزيد `events_count + 1` مباشرة في SQL بدون حدث متصفح فعلي. |
| **التقسيم (`التقسيم حسب الدولة / العمر / الموضع`)** | `AdsManagerView.tsx:669-695,1037-1064` | **وهمي 100%**: يضرب إجمالي الحملة في نسب ثابتة داخل الكود (`0.62 / 0.38` للدول، `0.28 / 0.46 / 0.26` للأعمار، `0.55 / 0.45` للمواضع)! |
| **منتقي الفترة الزمنية (`آخر 7 أيام / 30 يوماً / هذا الشهر`)** | `AdsManagerView.tsx:177,832-842` | يغيّر متغير State `dateRange` فقط ولا يُستخدم في أي فلتر أو استعلام! |
| **عمود `الوصول (Reach)` و`النتائج (Results)`** | `AdsManagerView.tsx:321,354-359,394,956` | يحسب الوصول كـ `Math.round(humanViews * 0.78)`، ويضيف `+ Math.round(humanViews * 0.04)` للنتائج عندما يكون الهدف `traffic` أو `messages`! |
| **مجموع نقاط الفرص (`Opportunity Score`)** | `026:12`, `AdsManagerView.tsx:189,745` | رقم ثابت افتراضي `92` في قاعدة البيانات لا يعكس أي تحليل حقيقي لأداء الحساب. |
| **تقدير حجم الجمهور (`estimatedSize`)** | `AdsManagerView.tsx:608` | معادلة ثابتة: `countries.length * 480000 * ((ageMax - ageMin) / 25)` لا علاقة لها بعدد مستخدمي إيجي غرام الحقيقيين. |
| **اختبار `A/B Test`** | `AdsManagerView.tsx:480-505` | ينسخ الحملة محلياً بعنوان `[اختبار A/B — النسخة B]` فقط؛ لا يوجد فصل عشوائي للجمهور (Traffic Splitting) ولا حساب دلالة إحصائية أو فائز. |
| **وسم `مُموّل` في الريلز (`ReelsView`)** | `src/components/ReelsView.tsx:388-390` | يقرأ خاصية `current.adRewardUsd` (موجودة فقط في بيانات Demo `INITIAL_REELS`) ولا علاقة لها بـ `ad_campaigns`. |

---

## 6. الوظائف الناقصة بالكامل (Missing)

1. **Ad Delivery Engine حقيقي** (Candidate selection, targeting filter, placement routing, auction/ranking, budget pacing, frequency capping, schedule enforcement).
2. **Payment Gateway Integration حية لمدير الإعلانات** (Kashier / Paymob / Stripe Card Tokenization, 3DS Payment Intents, Webhook Fulfillment لجدول `ad_invoices` و`ad_accounts.ad_balance_cents`, Automatic Threshold Billing, Refunds, Chargebacks).
3. **نظام حجز/خصم الميزانية (Prepaid Escrow / Spend Enforcement)** يربط إطلاق الحملة وتشغيلها بالرصيد الفعلي أو وسيلة الدفع الموثقة.
4. **Pixel Ingestion & Conversions API Endpoint** (Edge Function + Loader JS على `egygram.com/pixel.js` + جدول `ad_pixel_events` + Click ID `egclid` + نافذة إسناد حقيقية + Deduplication).
5. **أدوار الأعمال والوكالات متعددة الحسابات** (`business_managers`, `ad_account_members` بأدوار `admin / advertiser / analyst / agency`, Invitations, Multi-Ad-Account switcher).
6. **نظام فحص سياسات الإعلانات والطعن (Policy Engine & Appeals)** (إلزام `pending_review` قبل العرض، فحص كلمات محظورة وفئات محظورة وروابط الهبوط، أسباب رفض منظّمة، ونموذج استئناف للمعلن).
7. **Background Workers / Scheduled Jobs (`pg_cron` أو Cron Edge Functions)** لتصفير الميزانيات اليومية، إيقاف الحملات المنتهية، وإصدار فواتير الفوترة الدورية.
8. **جمع بيانات ديموغرافية قانونية بموافقة صريحة للاستهداف** (ملف `profiles` لا يحتوي أصلاً على `birth_date` أو `gender` أو `country_code` منظّمة أو حقول موافقة `ad_personalization_consent`).
9. **دعم اللغة الإنجليزية واتجاه `LTR`** داخل Ads Manager (`ads-manager.css:11` يفرض `direction: rtl;`).

---

## 7. مشكلات الأمن والصلاحيات (المرحلة 3)

### نتائج اختبار العزل بين المعلنين والتحكم في الصلاحيات (تم التحقق حياً عبر `execute_sql` على `pg_policies` و`triggers` و`pg_proc`)

| الخطورة | الثغرة / المشكلة | الموقع الدقيق | الاختبار والنتيجة الفعلية |
| :---: | :--- | :--- | :--- |
| **P0** | **تسرب حملات وميزانيات وإنفاق المعلنين الآخرين (`Cross-Advertiser Leak`)** | `pg_policies` على `ad_campaigns` (`Active or own ad campaigns are viewable`) + `src/services/financeService.ts:44` | الاستعلام الحي أكد أن `SELECT` على `ad_campaigns` يسمح لـ **`anon` و`authenticated`** برؤية كل صف `status = 'active'` بجميع أعمدته (`budget_cents`, `spent_cents`, `cpm_cents`, `human_views_count`, `blocked_bots_count`, `leads_count`, `clicks_count`). كما أن `financeService.ts:44` يقرأ `.from('ad_campaigns').select('*')` بدون `.eq('advertiser_user_id', userId)` فيعرض حملات معلن آخر في لوحة المعلن! |
| **P0** | **إمكانية تزوير حالة توثيق البطاقات وعدادات الإعلانات عبر PostgREST مباشرة** | `026:201-235` + `information_schema.triggers` | الاستعلام الحي أكد وجود سياسة `FOR ALL` على `ad_payment_methods`, `ad_sets`, `ad_creatives`, `ad_pixels` **بدون أي Trigger** يحمي الحقول النظامية. يمكن للمعلن استدعاء `UPDATE ad_payment_methods SET status = 'verified'` أو `UPDATE ad_sets SET results_count = 99999` أو `UPDATE ad_pixels SET events_count = 999999` مباشرة! |
| **P0** | **تزوير مشاهدات الإعلانات وسرقة 55% من عائد المبدع (`p_host_creator_id`)** | `pg_get_functiondef('record_verified_ad_view')` + `FeedView.tsx:143` | الدالة تقبل `p_view_duration_ms` و`viewport_visible` و`human_interaction` و`webdriver` و`p_host_creator_id` من العميل مباشرة بدون توقيع سيرفر أو التحقق أن `p_host_creator_id` هو مالك المحتوى المضيف. أي مستخدم يمكنه استدعاء RPC وتمرير `UUID` الخاص به كـ `p_host_creator_id` لسرقة حصة المبدع واستنزاف ميزانية المعلن. |
| **P0** | **إطلاق حملات مدفوعة مجاناً وتجاوز طابور المراجعة** | `pg_get_functiondef('create_smart_ad_campaign')` + `026:270-303` | الدالة تُدرج الحملة مباشرة بـ `status = 'active'` دون فحص رصيد أو دفع ودون المرور بـ `pending_review`. |
| **P1** | **عدم فحص تقييد الحساب الإعلاني (`ad_accounts.status = 'restricted'`)** | `create_smart_ad_campaign`, `publish_ad_campaign_drafts` | حتى لو قيّدت الإدارة `ad_accounts.status = 'restricted'` أو أوقفت المستخدم `profiles.is_suspended = true`، لا تتحقق دوال إنشاء ونشر الحملات من ذلك. |
| **P1** | **حساب إعلاني واحد فقط للمستخدم + انعدام صلاحيات الفريق والوكالات** | `026:5` (`owner_user_id uuid not null unique`) | القيد `UNIQUE` يمنع تعدد الحسابات الإعلانية؛ لا يوجد جدول `ad_account_members` ولا أدوار `Admin/Advertiser/Analyst/Agency` ولا دعوات ولا سجل تدقيق خاص بإجراءات المعلن (`ad_audit_logs`). |
| **P2** | **تضخيم `blocked_bots_count` بدون صلاحية** | `record_verified_ad_view` (سطر 55) | أي مستخدم مصادق يمكنه استدعاء الدالة مراراً بـ `p_view_duration_ms = 0` لتضخيم `blocked_bots_count` لأي حملة دون قيد `Rate Limit`. |

---

## 8. مشكلات الدفع والفوترة (المرحلة 4)

| عنصر الفحص | الوضع الفعلي | الملف / الدالة | الملاحظة الفنية |
| :--- | :---: | :--- | :--- |
| **Payment Providers Integration (Web)** | **Disconnected (`410 Gone`)** | `supabase/functions/payment-checkout/index.ts:138-149`, `payment-webhook/index.ts:175-184` | `payment-checkout` مقفل بـ `ENABLE_WEB_DIRECT_CHECKOUT !== 'true'`، و`payment-webhook` أُزيل منه بالكامل كود PayPal Capture وKashier HMAC في النسخة المنشورة v4 ويقبل RevenueCat فقط. |
| **Visa / Mastercard Tokenization** | **UI Only (Not Implemented)** | `AdsManagerView.tsx:1487-1591`, `adsManagerService.ts:632-691` | لا يوجد SDK أو Hosted Fields (Kashier / Paymob / Stripe)؛ العميل يكتب 4 أرقام بنفسه وتُحفظ `verified` بلا توكن حقيقي (`gateway_token` غير موجود أصلاً كعمود في `ad_payment_methods`!). |
| **Payment Intents / 3DS** | **Missing** | — | لا يوجد إنشاء Payment Intent أو 3-D Secure Authentication أو معالجة رفض البنك. |
| **Webhook Signature Verification** | **Implemented for RevenueCat ONLY; Missing for Web Ads** | `payment-webhook/index.ts:74-79` | التحقق موجود لـ RevenueCat IAP فقط، ومفقود تماماً لأي بوابة ويب (`Kashier` / `Paymob` / `Stripe`). |
| **Idempotency** | **Implemented in `credit_paid_order` & RevenueCat only** | `009:703`, `payment-webhook/index.ts:116-126` | غير موجود في `create_ad_credit_invoice` أو في شحن `ad_accounts`. |
| **Prepaid Wallet vs Ad Account Split** | **Broken / Split Brain** | `wallet_accounts.advertiser_credit_cents` (`009:742`) vs `ad_accounts.ad_balance_cents` (`026:9`) | رصيدان منفصلان غير مربوطين! `credit_paid_order` يشحن `wallet_accounts.advertiser_credit_cents` بينما `AdsManagerView` يقرأ `ad_accounts.ad_balance_cents` ولا توجد أي دالة تشحن `ad_balance_cents` أو تخصم منه! |
| **Postpaid Billing & Threshold Charging** | **UI Only** | `ad_accounts.billing_threshold_cents`, `AdsManagerView.tsx:1278` | حقل رقمي معروض فقط؛ لا يوجد Job يخصم من البطاقة عند بلوغ الحد. |
| **Spending Limits Enforcement** | **UI Only** | `ad_accounts.spend_cap_cents` | يُحفظ في القاعدة لكن لا يفحصه أي استعلام أو دالة عند الإنفاق أو إطلاق الحملات. |
| **Invoices & Tax (VAT 14% Egypt)** | **Partially Implemented** | `ad_invoices`, `create_ad_credit_invoice` | ينشئ فاتورة `pending` فقط؛ لا توجد ضريبة قيمة مضافة (VAT)، لا يوجد رقم ضريبي للمعلن، ولا توليد PDF حقيقي للفاتورة. |
| **Refunds / Failed Payments / Chargebacks** | **Missing** | — | لا توجد معالجة استرجاع مالي، ولا إيقاف تلقائي للحملات عند فشل السحب أو Chargeback. |
| **Rounding / Ledger Corruption Bug** | **P0 Financial Bug** | `record_verified_ad_view` (`013:293,328`) | `v_total_spent_cents_inc := greatest(1, ...)` يخصم `1 cent` كاملاً (`$0.01`) عن كل مشاهدة بدلاً من `$0.001` (تضخيم `10×`)، و`ledger_entries` يسجل `+1 cent` مقابل `50 micro_usd` في المحفظة (فارق `200×`). |

---

## 9. حالة محرك توزيع الإعلانات (المرحلة 5)

**الخلاصة القاطعة: لا يوجد Ad Delivery Engine حقيقي في المشروع.**

| آلية التوزيع | الحالة | الدليل البرمجي |
| :--- | :---: | :--- |
| **Candidate Ad Selection** | **Missing** | `get_ranked_feed()` يجلب منشورات `posts` مباشرة دون Join مع `ad_campaigns`؛ لا يميز بين حملة `active` أو `paused` أو `exhausted` أو `rejected`! |
| **Eligibility Checks** | **Missing** | لا يوجد فحص لرصيد المعلن، ولا حالة `ad_accounts.status`، ولا حالة `ad_sets.status` أو `ad_creatives.status`. |
| **Audience Matching** | **Missing** | لا توجد أي جملة `WHERE` تطابق `target_countries`, `cities`, `age_range`, `gender_target`, `device_target`, أو `audience_interest` مع المشاهد. |
| **Placement Matching** | **Missing** | كل إعلان يتحول إلى `posts` (الخلاصة فقط). ملفات `ReelsView.tsx`, `StoryViewerModal.tsx`, `LiveStreamsView.tsx`, `ExploreView.tsx`, `MessagesView.tsx` لا تجلب إعلانات من `ad_campaigns` أبداً. |
| **Budget Pacing & Scheduling** | **Missing** | لا يوجد تقسيم يومي للإنفاق؛ عمودا `schedule_start` و`schedule_end` في `ad_sets` لا يُكتبان من الواجهة ولا يُقرآن في التوزيع. |
| **Frequency Capping** | **Missing** | لا يوجد حد أقصى لمرات ظهور الإعلان لنفس المستخدم في اليوم/الأسبوع (القيد الوحيد في `ad_verified_views` يمنع تكرار المكافأة اليومية فقط، لكن الإعلان يبقى ظاهراً في الخلاصة). |
| **Ranking & Auction Logic** | **Missing** | الترتيب في `get_ranked_feed` يعتمد على حداثة المنشور واللايكات (`rank_score`) فقط — لا يوجد مزاد (`eCPM = Bid × pCTR`) ولا تنفيذ لـ `cost_cap` أو `bid_cap`. |
| **Impression Tracking** | **Partially Implemented (Weak)** | `FeedView.tsx:79-136` يستخدم `IntersectionObserver` ومؤقت 5 ثوانٍ ثم يستدعي `record_verified_ad_view`، لكن القيم كلها مرسلة من العميل ويمكن استدعاء الـ RPC مباشرة بدون عرض الإعلان، ولا يعمل إلا للمستخدم المسجل (`auth.uid()`) وليس للزوار. |
| **Click Tracking** | **Broken / Missing** | `FeedView.tsx:141-161` يستدعي `triggerSilentProof()` الذي **لا يمرّر `interactionType: 'click'`** إلى `recordCloudAdView`، وبالتالي `ad_campaigns.clicks_count` يبقى **`0` دائماً**! |
| **Deduplication & Click Fraud** | **Weak** | يوجد قيد `UNIQUE (campaign_id, viewer_id, view_window_key)` يومياً على `ad_verified_views` فقط؛ لا يوجد Server-side Impression Token، ولا فحص IP/ASN/Device Fingerprint، ولا حماية ضد الحسابات المتعددة أو النقر المتكرر. |
| **Budget Deduction & Auto-Pause** | **Partially Implemented (Buggy)** | `record_verified_ad_view` يوقف الحملة (`status = 'exhausted'`) عند `spent_cents >= budget_cents` — لكن (1) لا يخصم من `ad_accounts.ad_balance_cents`، (2) لا يخصم بتكلفة صحيحة بسبب خطأ التقريب `10×`، و(3) حتى بعد تحولها إلى `exhausted` يبقى المنشور في `posts` ظاهراً في الخلاصة! |
| **Delivery Status Consistency** | **Broken** | `ad_campaigns.status` و`ad_sets.status` و`ad_creatives.status` ووجود المنشور في `posts` غير متزامنين إطلاقاً. |

---

## 10. الجمهور والاستهداف والخصوصية (المرحلة 6)

- **الوضع البرمجي:** الحقول `countries`, `cities`, `age_min/max`, `gender`, `interests`, `device_target`, `placements` تُحفظ كنصوص/مصفوفات في `ad_campaigns` و`ad_sets` و`ad_audiences`، **لكن لا يوجد أي كود يستهدف بها المستخدمين فعلياً**.
- **الاستثناءات (`Exclusions`):** غير موجودة لا في الواجهة ولا في القاعدة.
- **الجماهير المخصّصة والمشابهة (`Custom / Lookalike`):** مجرد خيار في `<select>` (`AdsManagerView.tsx:1110-1114`) بدون أي محرك لبناء قوائم المتفاعلين أو زوار الـ Pixel أو مطابقة العملاء (`Hashed PII`).
- **ضوابط الخصوصية وحماية البيانات:**
  - جدول `profiles` لا يخزّن `birth_date` أو `gender` أو إقليم جغرافي موثّق للاستهداف.
  - لا توجد شاشة أو حقل `ad_personalization_consent` (موافقة صريحة للمستخدم على الإعلانات المخصّصة أو إلغاء التخصيص — متطلب أساسي لـ Apple ATT / GDPR / قانون حماية البيانات المصري 151 لسنة 2020).
  - تحذير قانوني: `ad_audiences` يسمح حالياً بإدخال `age_min` من **`13`** (`026:57`: `check (age_min between 13 and 65)`). يجب حظر الاستهداف السلوكي/الاهتمامي للقاصرين (`< 18`) تماماً!

---

## 11. مراجعة الإعلانات والسياسات (المرحلة 7)

| العنصر | الحالة | الدليل |
| :--- | :---: | :--- |
| **Ad Review Queue (`pending_review`)** | **Bypassed (Broken)** | الحالة موجودة في القيد `ad_campaigns_status_check`، لكن `create_smart_ad_campaign` و`publish_ad_campaign_drafts` يضبطان الحالة مباشرة إلى `'active'` بدون انتظار المراجعة. |
| **Automated Policy Checks & Prohibited Categories** | **Missing** | رغم وجود `platform_pricing_config.auto_mod_keywords` في `013:37`، لا تفحصه أي دالة عند إنشاء الحملة! لا توجد قائمة فئات محظورة (قمار، أسلحة، أدوية غير مرخصة، احتيال مالي). |
| **Landing Page Checks** | **Missing** | يتم قبول أي رابط في `destination_url` بدون فحص سمعة النطاق أو Redirect chains أو SSL أو محتوى الصفحة (عدا فحص `startsWith('https://')` في `FeedView.tsx:157`). |
| **Manual Moderation & Audit Logs** | **Partially Implemented** | `AdminDashboardView.tsx:1296-1350` + `admin_review_campaign` يسمحان بالاعتماد/الإيقاف/الرفض مع تسجيل في `admin_audit_logs`، لكن **بدون حقل إدخال سبب الرفض في واجهة الأدمن** (يمرر `p_note` فارغاً في `AdminDashboardView.tsx:523`!)، والرفض لا يخفي المنشور من `posts`. |
| **Appeal Workflow & Account Restrictions** | **Missing** | لا يوجد مسار طعن/استئناف للمعلن ولا تقييد تلقائي للحساب عند تكرار المخالفات. |

---

## 12. حالة القياس والتحليلات و`Egygram Pixel` (المرحلة 8)

- **النتيجة الصريحة:** **لا يوجد Conversion Tracking فعلي في المنصة حالياً.**
- **الأدلة من الكود والقاعدة:**
  1. لا يوجد ملف `public/pixel.js` ولا Edge Function لاستقبال أحداث المتصفح أو Conversions API (`list_edge_functions` أعاد 3 دوال فقط: `firebase-auth-bridge`, `payment-checkout`, `payment-webhook`).
  2. كود التثبيت المعروض للمعلن (`AdsManagerView.tsx:1203`) هو مصفوفة JavaScript محلية لا ترسل أي طلب شبكة HTTP إطلاقاً.
  3. لا يوجد جدول `ad_pixel_events` لتسجيل الأحداث، ولا `event_id` لمنع التكرار (Deduplication)، ولا `egclid` لربط النقرة بالتحويل خلال نافذة الإسناد (`attribution_setting` مجرد نص عرض).
  4. أرقام التقارير في `AdsManagerView.tsx` تخلط بين بيانات فعلية (`ad_campaigns.spent_cents`, `human_views_count`, `leads_count`) وبين أرقام مركّبة/تقديرية (`reach = 78%`, `results += 4%`, و`Breakdown` بنسب ثابتة)، بينما جداول `ad_sets` و`ad_creatives` تبقى أصفاراً.

---

## 13. رحلة المعلن خطوة بخطوة — وأين تنقطع فعلياً (المرحلة 2)

| # | الخطوة | الحالة | الدليل البرمجي وموضع الانقطاع |
| :-: | :--- | :---: | :--- |
| 1 | مستخدم يسجل الدخول | يعمل | Firebase Auth -> `firebase-auth-bridge` -> Supabase JWT. |
| 2 | ينشئ حساباً إعلانياً | يعمل | `AdsManagerView.tsx:287` -> `ensure_my_ad_account()` (تلقائياً). |
| 3 | يدخل بيانات نشاطه التجاري | يعمل | تبويب الإعدادات -> `updateAdAccountSettingsCloud()`. |
| 4 | يحدد العملة والمنطقة الزمنية | يعمل (تخزيناً) | يحفظ `currency` و`timezone` في `ad_accounts` (سعر الصرف تحويل عرض فقط). |
| 5 | **يضيف وسيلة دفع أو يشحن الرصيد** | **🔴 أول نقطة انقطاع حرجة (P0)** | **`AdsManagerView.tsx:648-736` + `adsManagerService.ts:632-720` + `payment-checkout:138` (`410 Gone`)**: إضافة البطاقة لا تتصل بأي بوابة دفع ولا تنتج Token حقيقياً، وشحن الرصيد ينشئ فاتورة `pending` فقط ولا يشحن `ad_accounts.ad_balance_cents` أبداً! |
| 6 | ينشئ حملة | جزئي | `create_smart_ad_campaign()` ينجح **لكن بدون فحص رصيد وبحالة `active` فوراً**؛ حفظ المسودة محلي فقط ويضيع بالـ Refresh. |
| 7 | يختار هدف الحملة | جزئي | يُحفظ `campaign_goal` لكنه لا يؤثر على التوزيع أو التحسين (Optimization). |
| 8 | ينشئ Ad Set | جزئي | `createAdSetCloud()` يحفظ صفاً في `ad_sets` لكن محرك العرض لا يقرأه أبداً. |
| 9 | يحدد الجمهور | منقطع | يُحفظ في القاعدة فقط؛ `get_ranked_feed()` لا يطبّق أي فلترة جمهور. |
| 10 | يحدد المواضع | منقطع | يظهر في الخلاصة (`posts`) فقط؛ `Reels`/`Stories`/`Live`/`Explore`/`Channels` غير متصلة. |
| 11 | يحدد الميزانية والجدول الزمني | منقطع | لا يوجد حقول تاريخ بداية/نهاية في الـ Drawer أصلاً، ولا `Budget Pacing` يومي. |
| 12 | ينشئ الإعلان ويرفع الوسائط | جزئي | رفع الصور يعمل؛ رفع الفيديو والكاروسيل غير مدعومين (`accept="image/*"`). |
| 13 | يعاين الإعلان | يعمل | معاينة حية للخلاصة والريلز في العمود الثالث من الـ Drawer. |
| 14 | **يرسل الإعلان للمراجعة** | **🔴 منقطع** | الحملة تُنشر مباشرة `status = 'active'` بدون دخول `pending_review`. |
| 15 | **تتم الموافقة عليه** | جزئي | لوحة `/admin` تملك زر اعتماد، لكن لا يصلها طابور مسبق ولا تدعم أسباب رفض. |
| 16 | **يدخل نظام التوزيع الفعلي** | **🔴 منقطع (Missing)** | يُدرج كمنشور عادي في `posts` فقط، ويبقى ظاهراً حتى بعد الإيقاف أو الرفض أو نفاد الميزانية. |
| 17 | **تُسجل المشاهدات والنقرات والإنفاق** | **🔴 مكسور** | المشاهدات قابلة للتزوير وبخطأ تقريب `10×`، النقرات (`clicks_count`) لا تُسجّل أبداً، و`ad_sets`/`ad_creatives` تبقى أصفاراً. |
| 18 | **تظهر النتائج في لوحة التقارير** | **🔴 غير موثوق** | يعرض `Breakdown` وهمياً و`dateRange` لا يفلتر، ويمزج حملات المعلنين الآخرين بسبب ثغرة RLS! |

---

## 14. تدقيق تجربة المستخدم (المرحلة 9)

- **الشاشات المفحوصة:** `Overview`, `Campaigns`, `Ad Sets`, `Ads`, `Reports`, `Audiences`, `Events Manager`, `Billing`, `Settings` + `Slide-Over Drawer` + `Add Payment Modal` + `Top-up Modal`.
- **Desktop RTL:** التنظيم البصري متماسك ومألوف لمستخدمي Meta Ads Manager، لكن يوجد 6 مشكلات UX فعلية:
  1. زر **«تعديل»** في الجدول يفتح الـ Drawer وينشئ حملة جديدة مكررة بدلاً من تعديل الحملة الحالية (`AdsManagerView.tsx:444`).
  2. عدم وجود حالات **Loading Skeleton** أو **Error Banner** عند فشل `fetchAdsManagerBundle` (تفشل بصمت).
  3. غياب حقول **الجدول الزمني (`Start / End Date`)** داخل خطوة `Ad Set` في الـ Drawer رغم وجود عمودَيها في جدول `ad_sets`.
  4. زر `فيديو / ريلز` و`كاروسيل` يسمحان برفع صورة واحدة فقط.
  5. مسودات الجدول (`Drafts`) تختفي تماماً عند إعادة تحميل الصفحة.
  6. **الإنجليزية (`LTR`) غير مدعومة:** `src/styles/ads-manager.css:11` يفرض `direction: rtl;` وكل النصوص عربية ثابتة بدون نظام ترجمة `i18n`.
- **Mobile Web (`<= 960px`):** الشريط الجانبي يتحول لشريط أفقي قابل للتمرير و`eg-ads-sidebar-foot` يختفي (`ads-manager.css:542`)، لكن الجدول بعرض `min-width: 1080px` يفرض تمريرأ أفقياً طويلاً بدون عرض بطاقات مخصّص للجوال.

---

## 15. قائمة الإصلاحات المرتبة حسب الأولوية (P0 / P1 / P2)

### 🔴 P0 — حرج ومانع للإطلاق (يجب إصلاحه قبل فتح النظام لأي معلن حقيقي)
1. **إغلاق تسرب بيانات المعلنين (`Cross-Advertiser Isolation`):**
   - تعديل سياسة RLS على `ad_campaigns` لحصر `SELECT` على المالك (`advertiser_user_id = auth.uid()`) والإدارة فقط، وإنشاء View/RPC عامة محدودة الأعمدة (`id, cta_label, brand_domain, destination_url, lead_form_title, campaign_goal`) لعرض الإعلان للمشاهدين بدون كشف الميزانيات أو الإنفاق.
   - إضافة `.eq('advertiser_user_id', userId)` في `src/services/financeService.ts:44`.
2. **إضافة Triggers حماية الحقول النظامية على جداول `026`:**
   - منع تحديث `ad_payment_methods.status`, `ad_sets.(impressions_count, reach_count, results_count, spent_cents)`, `ad_creatives.(impressions_count, clicks_count, results_count, spent_cents)`, `ad_pixels.(events_count, last_event_at)` من دور `authenticated` مباشرة.
3. **إصلاح الحسابات المالية وثغرات `record_verified_ad_view`:**
   - إزالة معامل `p_host_creator_id` من مدخلات العميل واستنتاجه حصراً من السيرفر.
   - تصحيح حساب الخصم بدقة `micro_usd` (منع التقريب إلى `1 cent` كامل الذي يسبب تضخيم `10×` وتناقض `200×` مع `ledger_entries`).
   - استخدام **Server-Issued Signed Impression Token** (صالح لدقائق ومربوط بالجلسة وIP/Fingerprint) بدلاً من الوثوق في JSON المرسل من المتصفح، وفصل Click Tracking في RPC مخصص يزيد `clicks_count` فعلياً.
4. **بناء نظام تحصيل دفع حقيقي وحجز ميزانية (`Web Direct Billing + Escrow`):**
   - تفعيل بوابة دفع حقيقية للويب (**Kashier** و/أو **Paymob** / **Stripe**) بـ Hosted Card Tokenization (3DS) داخل Edge Function مستقلة (`ads-billing-checkout` + `ads-billing-webhook` مع HMAC-SHA256 والتحقق من المبلغ والعملة وIdempotency).
   - توحيد الرصيد في `ad_accounts.ad_balance_cents`، ومنع إطلاق أو تفعيل أي حملة إلا بعد حجز الميزانية (Prepaid Escrow) أو توثيق وسيلة دفع بنكية حقيقية.
5. **بناء محرك توزيع إعلانات حقيقي (`Ad Delivery Engine v1`):**
   - فصل الإعلانات عن منشورات `posts` العادية (أو فرض `JOIN ad_campaigns WHERE status = 'active' AND spent_cents < budget_cents` مع احترام `ad_sets.status` و`ad_creatives.status` و`schedule_start/end` ومطابقة `placements` في Feed/Reels/Stories/Explore).
   - تطبيق فلترة الجمهور (الدولة، اللغة، الجهاز، العمر `>= 18` بموافقة الخصوصية) و`Frequency Cap` يومي حقيقي.
6. **إلزام طابور المراجعة قبل التوزيع (`pending_review`):**
   - جعل كل حملة جديدة أو معدّلة تبدأ بحالة `pending_review` وتمر بفحص تلقائي للكلمات المحظورة وروابط الهبوط قبل `active`، وإخفاء الإعلان فوراً عند `pause / reject / exhaust`.

### 🟠 P1 — عالي الأولوية (ضروري لـ `Advertiser Beta`)
7. **بناء `Egygram Pixel` حقيقي + Conversions API:**
   - نشر `pixel.js` + Edge Function `pixel-ingest` + جدول `ad_pixel_events` + تتبع `egclid` + منع التكرار (`event_id`) + ربط التحويلات بالتقارير.
8. **حذف كل الأرقام التقديرية الوهمية من التقارير وتوصيل الفلاتر الحقيقية:**
   - إنشاء جدول تجميع يومي `ad_daily_stats` (بأبعاد `date, campaign_id, ad_set_id, creative_id, country, placement, age_bucket`) لتشغيل `dateRange` و`Breakdown` و`Reach` و`CTR` بأرقام حقيقية 100% ومزامنة عدادات `ad_sets` و`ad_creatives`.
9. **تفعيل التحرير الحقيقي والمسودات السحابية وجدولة الحملات:**
   - حفظ المسودات في Supabase (`status = 'draft'`)، دعم `UPDATE` حقيقي للحملة/المجموعة/الإعلان، إضافة `schedule_start/end`، ودعم رفع الفيديو والكاروسيل في `AdsManagerView`.
10. **إضافة `pg_cron` / Scheduled Workers:**
    - تصفير ميزانيات `daily` يومياً، إيقاف الحملات المنتهية زمنياً، وتنفيذ الفوترة الدورية عند بلوغ `billing_threshold_cents`.
11. **إكمال دورة مراجعة الإدارة والطعون:**
    - إضافة حقل `rejection_reason` في واجهة الأدمن، إرسال إشعار للمعلن بسبب الرفض، وتوفير نموذج استئناف (`Appeal`) وتقييد `ad_accounts`.

### 🟡 P2 — تحسينات توسعية (للنسخة التجارية الكاملة)
12. **تعدد الحسابات الإعلانية وأدوار الفريق والوكالات (`Business Manager`):** إزالة `UNIQUE` عن `ad_accounts.owner_user_id` وإنشاء `ad_account_members` (`admin / advertiser / analyst / agency`) ودعوات البريد وسجل `ad_audit_logs`.
13. **الضرائب والفواتير الرسمية PDF:** حساب ضريبة القيمة المضافة (`VAT 14%` في مصر) مع الرقم الضريبي وتصدير فواتير PDF رسمية، ومعالجة Refunds وChargebacks.
14. **دعم اللغتين (`ar RTL` + `en LTR`) وتحسين عرض الموبايل + تطبيق Ads Manager مستقل (اختياري وفق Apple 3.1.3(f)).**
15. **بناء `A/B Testing` حقيقي** بتقسيم الجمهور عشوائياً (`bucket_hash(viewer_id)`) ومقارنة الفائز تلقائياً.

---

## 16. خطة تنفيذ متدرجة (Phased Roadmap)

| المرحلة | الهدف | المخرجات الرئيسية | معيار الخروج (Exit Gate) |
| :--- | :--- | :--- | :--- |
| **Phase A — Security, Accounting & Integrity (أسبوع 1)** | سد ثغرات P0 | إصلاح RLS `ad_campaigns` + Triggers لـ `026` + تصحيح حساب `micro_usd` وإزالة `p_host_creator_id` المفتوح + فرض `pending_review` وإخفاء الإعلان عند الإيقاف/الرفض. | اجتياز اختبارات اختراق العزل بين حسابين معلنين + تطابق `ledger_entries` مع `wallet_accounts` بنسبة 100%. |
| **Phase B — Real Web Billing & Escrow (أسبوع 2)** | تحصيل مالي حقيقي آمن | ربط **Kashier / Paymob** (Card Tokenization + 3DS + HMAC Webhook + Idempotency) بشحن `ad_accounts.ad_balance_cents` + حجز الميزانية عند النشر + فواتير VAT. | شحن Sandbox حقيقي بالفيزا/ميزة ينعكس في `ad_accounts.ad_balance_cents` ويصدر فاتورة `paid` ويمنع النشر بلا رصيد. |
| **Phase C — Real Ad Delivery & Analytics Engine (أسبوع 3–4)** | توزيع إعلانات وقياس حقيقي | بناء `serve_eligible_ads()` بمطابقة الجمهور والمواضع (Feed + Reels + Stories) وFrequency Cap وSigned Impression/Click Tokens + جدول `ad_daily_stats` + `pg_cron` للجدولة وPacing + إزالة كل النسب الوهمية من التقارير. | حملة مستهدفة لـ `Reels` تظهر فقط في `Reels` للمطابقين، وتُسجّل المشاهدة والنقرة وتُخصم بدقة وتتوقف فوراً عند نفاد الميزانية. |
| **Phase D — Real Pixel, Policy Automation & Business Roles (أسبوع 5–6)** | جاهزية `Advertiser Beta` -> `Production` | إطلاق `pixel.js` + Edge Function `pixel-ingest` + `egclid` attribution + فحص تلقائي للسياسات وطعون + `ad_account_members` (فرق ووكالات) + دعم `EN/LTR`. | تتبع تحويل شراء حقيقي من متجر خارجي حتى لوحة التقارير + تجربة 10 معلنين تجريبيين بنجاح كامل. |
