# EGYGRAM ADS MANAGER — PHASE A: SECURITY & FINANCIAL CONTAINMENT PLAN

- **التاريخ:** 2026-12-30
- **الحالة:** **خطة تحضيرية وتدقيق بيئة فقط (Planning & Verification Only)** — لم يتم تنفيذ أي Migration أو تعديل كود أو قاعدة بيانات أو Commit أو Push أو Deployment.
- **المرجع:** مبني حصراً على نتائج التدقيق الموثّقة في [EGYGRAM_ADS_MANAGER_AUDIT.md](file:///D:/ايجي%20جرام/EGYGRAM_ADS_MANAGER_AUDIT.md) وفحص قرائي مباشر لبيئة التشغيل الحية.

---

## 1. التحقق الإلزامي من هوية المشروع والبيئة (البنود 1 إلى 5)

### 1.1 مقارنة شاملة بين المسارين الموجودين على الجهاز (`D:\ايجي جرام` مقابل `d:\egygram`)

أظهر الفحص المباشر لأوامر Git وملفات الإعداد والحزمة المنشورة حياً على `https://egygram.com` وجود **اختلاف معماري جوهري كامل** بين مجلد مساحة العمل المفتوحة (`d:\egygram`) وبين المستودع الإنتاجي الفعلي الذي تم تدقيقه (`D:\ايجي جرام`):

| عنصر المقارنة | المشروع المُدقَّق والإنتاجي الفعلي (`D:\ايجي جرام`) | مجلد مساحة العمل الآخر (`d:\egygram`) |
| :--- | :--- | :--- |
| **Git Root** | `D:/ايجي جرام` | `D:/egygram` |
| **الفرع وآخر Commit** | `main` · `b9241bc` (`feat(v20): Meta-style Egygram Ads Manager Pro...`) | `master` · `37ac205` (`feat(ui): implement Premium Blue Night...`) |
| **Git Remote** | `https://github.com/drahmedelgarhy/egygram.git` | **لا يوجد Remote** (محلي فقط) |
| **النشر الإنتاجي الحي (`egygram.com`)** | **نعم (مؤكّد 100%)** — عبر `.github/workflows/ci-deploy.yml` إلى `gh-pages` (`public/CNAME = egygram.com`) | **لا** — غير مربوط بالمنصة الحية |
| **المعمارية** | Vite 8 + React 19 SPA + Expo Native (`mobile/`) + Supabase PostgreSQL 17 + Supabase Edge Functions | Turborepo + pnpm Monorepo (`apps/api` NestJS 11 + `apps/web` + `apps/worker` + Redis/Socket.IO + Firebase Firestore) |
| **قاعدة البيانات** | **Supabase Project `sfuqwgaholbywnbhfggv`** (26 ملف Migration من `001` إلى `026`) | **Firebase Firestore** (0 ملفات Supabase Migration) |
| **مشروع Firebase** | `egygram-78eab` (`.firebaserc` + `.env.local` + الحزمة الحية) | `egygram-669d9` (`.firebaserc` — مشروع مختلف تماماً) |
| **وجود `Egygram Ads Manager`** | **نعم** (`src/components/AdsManagerView.tsx`, `src/services/adsManagerService.ts`, `026_egygram_ads_manager_pro.sql`) | **غير موجود** |

### 1.2 إثبات تطابق Supabase Project ID (`sfuqwgaholbywnbhfggv`) مع الإنتاج الحي

تم التحقق عبر 4 مصادر مستقلة (قراءة فقط، بدون طباعة أي مفاتيح سرية):
1. **الحزمة الحية المنشورة على `https://egygram.com/ads`:** فحص `<script>` المحمّل في الصفحة (`/assets/firebase-vendor-BQuF6pPd.js`) أثبت وجود:
   - `https://sfuqwgaholbywnbhfggv.supabase.co`
   - `egygram-78eab.firebaseapp.com`
   - كما احتوى `/assets/index-0L7lSMZ8.js` على استدعاء `ensure_my_ad_account`.
2. **ملف البيئة المحلي (`D:\ايجي جرام\.env.local`):** يشير إلى `VITE_SUPABASE_URL=https://sfuqwgaholbywnbhfggv.supabase.co` و`VITE_FIREBASE_PROJECT_ID=egygram-78eab`.
3. **تطبيق الموبايل (`D:\ايجي جرام\mobile\src\lib\supabase.ts:8`):** يشير إلى `https://sfuqwgaholbywnbhfggv.supabase.co`.
4. **حساب Supabase الفعلي (`supabase_mcp: list_projects` & `get_project`):**
   - المشروع: `egygram` · `id/ref = sfuqwgaholbywnbhfggv` · `region = eu-central-1` · `status = ACTIVE_HEALTHY` · `PostgreSQL 17.12.0.002`.

### 1.3 تنبيه بيئي حرج قبل أي تعديل على قاعدة البيانات

> **تحذير معماري مهم:** استعلام `list_projects` أثبت وجود **مشروع Supabase واحد فقط** على المنظمة (`sfuqwgaholbywnbhfggv`) وهو **بيئة الإنتاج الحية مباشرة** — **لا توجد بيئة Staging/Dev منفصلة حالياً**.
>
> **الحالة الحالية لبيانات الإعلانات والأرصدة (قراءة فقط بدون PII):**
> - `public.ad_accounts`: صف واحد (`sum_ad_balance_cents = 0`)
> - `public.wallet_accounts`: صف واحد (`sum_advertiser_credit_cents = 0`, `sum_viewer_micro_usd = 0`, `sum_creator_micro_usd = 0`)
> - `public.ad_campaigns`, `ad_sets`, `ad_creatives`, `ad_audiences`, `ad_pixels`, `ad_payment_methods`, `ad_invoices`, `ad_leads`, `ad_verified_views`, `payment_orders`: **0 صفوف حالياً**.
>
> **الإجراء الآمن المطلوب قبل التنفيذ:** (أ) تأكيدك الصريح بأن العمل مستهدف على **`D:\ايجي جرام`** + **`sfuqwgaholbywnbhfggv`**؛ و(ب) اختيار تشغيل الاختبارات إما على **Supabase Database Branch معزول** (إن كانت خطة Pro مفعّلة) أو عبر **ترحيل إضافي غير هدّام (Additive-Only)** تُختبر فيه كل سيناريوهات الاختراق والتزامن داخل `BEGIN ... ROLLBACK;` بمستخدمين اصطناعيين (`Synthetic UUIDs`) دون لمس أي بيانات حقيقية.

---

## 2. خريطة الملفات والـ SQL Policies والـ Triggers والـ RPCs المتأثرة في Phase A

> **التزام النطاق:** لن يتم تعديل أي تصميم أو واجهة مستخدم (UI/CSS/Layout) في Phase A — التعديلات محصورة بالكامل في **أمن قاعدة البيانات (Migration `027`) + Edge Function (`ad-event-ingest`) + طبقة الخدمات الخلفية (`src/services/`)** اللازمة لمنع استدعاء المسارات غير الآمنة.

### 2.1 التغييرات التي تتطلب **Database Migration (`027_ads_phase_a_security_containment.sql`)**

| الكائن في قاعدة البيانات | النوع | الوضع الحالي (المؤكّد حياً) | التغيير المخطط في Migration `027` | يتطلب Migration؟ |
| :--- | :---: | :--- | :--- | :---: |
| `public.ad_campaigns` | **Table Columns** | يفتقر لـ `escrow_reserved_cents` و`spent_micro_usd` و`rejection_reason` | إضافة أعمدة إضافية بدون حذف: `escrow_reserved_cents bigint not null default 0 check (>= 0)`, `spent_micro_usd bigint not null default 0 check (>= 0)`, `rejection_reason text not null default ''` | **نعم** |
| `public.ad_accounts` | **Table Columns** | يفتقر لـ `escrow_reserved_cents` | إضافة `escrow_reserved_cents bigint not null default 0 check (>= 0)` | **نعم** |
| `public.ledger_entries` | **Table Columns & Constraint** | `bucket` يسمح بـ 5 قيم فقط؛ يفتقر لدقة `micro_usd` | إضافة `delta_micro_usd bigint not null default 0` وتوسيع `ledger_entries_bucket_check` لتشمل `'ad_escrow'` | **نعم** |
| `public.ad_sets` & `public.ad_creatives` | **Constraints** | `status` لا يشمل `'pending_review'`, `'exhausted'`, `'rejected'` | توسيع `ad_sets_status_check` و`ad_creatives_status_check` لتتطابق 100% مع `ad_campaigns` | **نعم** |
| `public.ad_delivery_tokens` *(جديد)* | **Table + RLS** | **غير موجود** | جدول Server-Only لحفظ تذاكر العرض أحادية الاستخدام الموقّعة بالخادم (`id`, `campaign_id`, `ad_set_id`, `creative_id`, `post_id`, `viewer_id`, `placement`, `issued_at`, `expires_at`, `impression_consumed_at`, `click_consumed_at`, `client_ip_hash`, `ua_hash`) — **RLS مفعّل، صفر صلاحيات كتابة لـ `anon`/`authenticated`** | **نعم** |
| `public.ad_click_events` *(جديد)* | **Table + RLS** | **غير موجود** | جدول تدقيق للنقرات الموثّقة لمنع التكرار بـ `UNIQUE (delivery_token_id)` و`UNIQUE (campaign_id, viewer_id, click_window_key)` — مقيد بالقراءة للأدمن والمالك (إجماليات) | **نعم** |
| `public.ad_campaigns` (`Active or own ad campaigns are viewable`) | **RLS Policy (P0)** | `SELECT` مفتوح لـ `anon, authenticated` لكل صف `status = 'active'` (يسرّب الميزانيات والإنفاق والنتائج!) | **إلغاء السياسة المفتوحة واستبدالها** بسياسة مقيدة حصراً بـ `advertiser_user_id = (select auth.uid()) OR public.is_platform_admin((select auth.uid()))` لدور `authenticated` فقط (منع `anon` تماماً!) | **نعم** |
| `public.posts` (`Posts are viewable by everyone`) | **RLS Policy (P0)** | `COALESCE(is_removed, false) = false` فقط — يعرض إعلانات موقوفة/مرفوضة/منتهية الميزانية! | تشديد الشرط: `COALESCE(is_removed, false) = false AND (kind <> 'ad' OR public.is_campaign_deliverable(campaign_id) OR author_user_id = (select auth.uid()) OR public.is_platform_admin((select auth.uid())))` | **نعم** |
| `public.ad_payment_methods` | **Trigger (P0)** | لا يوجد Trigger حماية؛ العميل يستطيع تعيين `status = 'verified'` | إنشاء `trg_protect_ad_payment_methods` (`BEFORE INSERT OR UPDATE`): يفرض `status = 'pending'` على `INSERT` من `authenticated`، ويمنع تعديل `status`, `gateway_provider`, `owner_user_id`, `ad_account_id` إلا عبر `service_role` / `app.admin_override` | **نعم** |
| `public.ad_sets` | **Trigger (P0)** | لا يوجد Trigger حماية للعدادات والماليات | إنشاء `trg_protect_ad_sets_system_fields` (`BEFORE INSERT OR UPDATE`): يصفر ويقفل `spent_cents`, `impressions_count`, `reach_count`, `results_count`, `delivery_note`, `owner_user_id`, `campaign_id`, `ad_account_id` ويمنع التحويل المباشر لـ `active` خارج الحالات المعتمدة | **نعم** |
| `public.ad_creatives` | **Trigger (P0)** | لا يوجد Trigger حماية للعدادات والماليات | إنشاء `trg_protect_ad_creatives_system_fields` (`BEFORE INSERT OR UPDATE`): يصفر ويقفل `spent_cents`, `impressions_count`, `clicks_count`, `results_count`, `delivery_note`, `owner_user_id`, `campaign_id`, `ad_set_id`, `ad_account_id` | **نعم** |
| `public.ad_pixels` | **Trigger (P0)** | لا يوجد Trigger حماية لـ `events_count` | إنشاء `trg_protect_ad_pixels_system_fields` (`BEFORE INSERT OR UPDATE`): يصفر ويقفل `events_count`, `last_event_at`, `pixel_code`, `owner_user_id`, `ad_account_id` | **نعم** |
| `public.ad_accounts` (`trg_ad_accounts_protect`) | **Trigger (P0)** | يحمي `ad_balance_cents` ولكن لا يحمي `escrow_reserved_cents` بعد | تحديث `protect_ad_account_system_fields()` لحماية `escrow_reserved_cents` أيضاً ومنع `INSERT`/`DELETE` من `authenticated` | **نعم** |
| `public.wallet_accounts` | **Trigger (P0)** | لا يوجد `UPDATE` policy لـ `authenticated` (آمن)، لكن يفتقر لـ Trigger دفاعي عميق | إضافة `trg_protect_wallet_system_fields` كطبقة دفاع ثانية (Defense-in-Depth) تمنع أي تعديل على الأرصدة خارج `service_role` أو `SECURITY DEFINER` مع `app.ledger_op = 'true'` | **نعم** |
| `public.ad_campaigns` (`trg_protect_ad_campaign_system_fields`) | **Trigger (P0)** | يسمح بتغيير `draft -> active` عبر `UPDATE` مباشر لو توفرت سياسة، ولا يقفل `escrow_reserved_cents` أو `spent_micro_usd` | تشديد Trigger: حظر `draft -> active` أو `pending_review -> active` عبر العميل المباشر؛ قفل `escrow_reserved_cents`, `spent_micro_usd`, `rejection_reason`, `ad_account_id` | **نعم** |
| `public.is_campaign_deliverable(uuid)` *(جديد)* | **RPC Helper** | غير موجود | `SECURITY DEFINER STABLE` يتحقق من `status = 'active' AND escrow_reserved_cents >= budget_cents AND spent_micro_usd < budget_cents * 10000` وحالة الحساب الإعلاني `active` والمستخدم غير موقوف | **نعم** |
| `public.get_public_ad_render_meta(uuid[])` *(جديد)* | **RPC** | غير موجود (`contentService.ts` يقرأ جدول `ad_campaigns` مباشرة) | يرجع 7 حقول عرض مرئية فقط (`id, cta_label, brand_domain, campaign_goal, destination_url, app_store_url, lead_form_title`) للحملات القابلة للتوزيع فقط — صفر حقول مالية | **نعم** |
| `public.get_ranked_feed(...)` | **RPC (P0)** | لا يفلتر `is_removed` ولا يفلتر الإعلانات المتوقفة/المرفوضة/المنتهية ولا يصدر Delivery Token | إضافة فلتر `is_removed = false` و`is_campaign_deliverable(campaign_id)` لـ `kind = 'ad'` + إرجاع `delivery_token_id` صالحة لـ 15 دقيقة للمستخدم المصادق | **نعم** |
| `public.create_ad_campaign(...)` *(القديم)* | **RPC (P0)** | متاح لـ `authenticated` ويتجاوز حجز الميزانية والمراجعة | **إلغاء صلاحية التنفيذ (`REVOKE EXECUTE FROM public, anon, authenticated`)** لإغلاق باب خلفي ميت | **نعم** |
| `public.create_smart_ad_campaign(...)` | **RPC (P0)** | ينشئ حملة `active` مجاناً بلا فحص رصيد وبلا ربط `ad_account_id` | قفل صف `ad_accounts` بـ `FOR UPDATE`، رفض الحساب الموقوف/المقيّد، التحقق من `ad_balance_cents >= p_budget_cents`، حجز الميزانية في `escrow_reserved_cents` + قيد `ledger_entries` مزدوج، وضبط الحالة إلى **`pending_review`** | **نعم** |
| `public.publish_ad_campaign_drafts(uuid[])` | **RPC (P0)** | يحوّل `draft -> active` مباشرة بلا فحص رصيد ولا مراجعة | قفل `ad_accounts FOR UPDATE`، حجز `budget_cents` لكل مسودة في `escrow_reserved_cents` (إجهاض ذري إذا لم يكفِ الرصيد)، وتحويلها إلى **`pending_review`** (مع مزامنة `ad_sets` و`ad_creatives`) | **نعم** |
| `public.admin_review_campaign(uuid, text, text)` | **RPC (P0)** | لا يعيد الميزانية المحجوزة عند الرفض ولا يزامن `ad_sets`/`ad_creatives` ولا يحفظ `rejection_reason` | عند `approve`: التأكد من `escrow_reserved_cents >= budget_cents` ثم التفعيل ومزامنة `ad_sets`/`ad_creatives`. عند `reject`: حفظ `rejection_reason` + **استرجاع الميزانية غير المنفقة (`escrow_reserved_cents - spent_cents`) ذرياً إلى `ad_accounts.ad_balance_cents`** مع قيد `ledger_entries` مزدوج + إيقاف `ad_sets`/`ad_creatives` | **نعم** |
| `public.credit_paid_order(uuid, text)` | **RPC (P0)** | يشحن `wallet_accounts.advertiser_credit_cents` (رصيد منفصل عن `ad_accounts`) | توحيد الرصيد: عند `purpose = 'ad_credit'` يشحن **`ad_accounts.ad_balance_cents`** مباشرة (بعد `ensure_ad_account_for_user`) + ينشئ فاتورة `ad_invoices (status = 'paid')` + قيد `ledger_entries` بـ `idempotency_key` | **نعم** |
| `public.record_verified_ad_view(...)` | **RPC (P0)** | مفتوح لـ `authenticated`، يثق في JSON المتصفح و`p_host_creator_id`، وفيه خطأ تقريب `10×` و`200×` | **إلغاء التنفيذ المباشر من `authenticated`** وتحويله إلى دالة تسوية خادمة (`settle_verified_ad_event`) يستدعيها حصراً **`service_role`** من Edge Function `ad-event-ingest` بعد التحقق من `delivery_token_id` وزمن الخادم (`now() - issued_at >= 4s`) وحساب دقيق بـ `micro_usd` (0 خطأ تقريب!) واشتقاق `creator_id` من السيرفر ومنع المشاهدة الذاتية (`viewer <> advertiser`) | **نعم** |

### 2.2 التغييرات البرمجية في الكود وEdge Functions (بدون تعديل UI)

| الملف / المسار | التغيير المطلوب | السبب الأمني / المالي |
| :--- | :--- | :--- |
| `supabase/functions/ad-event-ingest/index.ts` *(جديد)* | Edge Function جديدة تستقبل `{ deliveryTokenId, eventType: 'impression' \| 'click' }` مع Supabase JWT | التحقق الخادمي من JWT + IP (`cf-connecting-ip`/`x-forwarded-for`) + فحص User-Agent ضد البوتات + Rate Limit + استدعاء `settle_verified_ad_event` بصلاحية `service_role` فقط (لا أسرار في الواجهة). |
| `D:\ايجي جرام\src\services\financeService.ts` | 1) إضافة `.eq('advertiser_user_id', userId)` في `fetchCloudFinanceData` (سطر 44)؛ 2) تحديث `recordCloudAdView` لاستدعاء `supabase.functions.invoke('ad-event-ingest', ...)` بتذكرة `deliveryTokenId` بدلاً من تمرير JSON ثقةً أو `p_host_creator_id`؛ 3) إضافة `recordCloudAdClick(deliveryTokenId)`؛ 4) حذف/تعطيل `createCloudCampaign` القديم. | منع خلط حملات المعلنين وإزالة الاعتماد على إشارات العميل وتفعيل تسجيل النقرات الحقيقي. |
| `D:\ايجي جرام\src\services\contentService.ts` | استبدال الاستعلام المباشر على `ad_campaigns` (سطر 146) باستدعاء `supabase.rpc('get_public_ad_render_meta', { p_campaign_ids })` + حفظ `deliveryTokenId` الراجع من `get_ranked_feed` في `PostItem.adConfig`. | التوافق مع إغلاق RLS جدول `ad_campaigns` وتمرير تذكرة العرض الموقّعة للخادم. |
| `D:\ايجي جرام\src\services\adsManagerService.ts` | إزالة تعيين `status: 'verified'` من العميل عند `addAdPaymentMethodCloud` (يصبح `'pending'` تلقائياً من القاعدة)؛ والتعامل النظيف مع أخطاء `INSUFFICIENT_AD_BALANCE` / `PENDING_REVIEW`. | عدم ادعاء توثيق بطاقة بدون بوابة دفع حقيقية. |
| `D:\ايجي جرام\src\types\database.ts` & `src/types/social.ts` | إعادة توليد أنواع TypeScript بعد تطبيق Migration `027` وإضافة `deliveryTokenId?: string` على `PostItem['adConfig']`. | ضمان Type Safety 100% (`tsc -b` بـ 0 أخطاء). |

---

## 3. خطة الإصلاح التفصيلية لمحاور Phase A الثمانية

### المحور 1: عزل بيانات كل Advertiser باستخدام RLS
- **المبدأ:** جدول `public.ad_campaigns` يحتوي على بيانات تجارية ومالية حساسة (`budget_cents`, `spent_cents`, `spent_micro_usd`, `escrow_reserved_cents`, `cpm_cents`, `leads_count`, `clicks_count`). لا يجوز مطلقاً قراءته من `anon` أو من معلن آخر.
- **الحل:**
  1. حذف سياسة `Active or own ad campaigns are viewable`.
  2. الإبقاء حصراً على سياسة `SELECT` للمالك (`advertiser_user_id = (select auth.uid())`) أو `is_platform_admin((select auth.uid()))` لدور `authenticated`.
  3. إنشاء `get_public_ad_render_meta(p_campaign_ids uuid[])` لتزويد الخلاصة ببيانات العرض فقط دون كشف أي رقم مالي أو إحصائي.
  4. تقييد `fetchCloudFinanceData(userId)` بـ `.eq('advertiser_user_id', userId)`.

### المحور 2: منع تعديل حالات التحقق والنتائج المالية من جهة العميل
- فرض `BEFORE INSERT OR UPDATE` Triggers حتمية على:
  - `ad_payment_methods`: أي `INSERT` من `authenticated` يُجبر على `status = 'pending'` (ويمنع تزييف `verified`).
  - `ad_sets` و`ad_creatives` و`ad_pixels`: أي محاولة لرفع `impressions_count`, `reach_count`, `clicks_count`, `results_count`, `spent_cents`, `events_count` من `authenticated` تُرفض أو يُعاد تثبيتها على `old.*` (و`0` عند `INSERT`).
  - `ad_campaigns`: منع تغيير `status` إلى `active` من `draft`/`pending_review` عبر `UPDATE` مباشر.

### المحور 3: تأمين جميع عمليات تغيير الأرصدة
- تبقى جداول `wallet_accounts` و`ad_accounts` و`ledger_entries` **بلا أي سياسة `INSERT` أو `DELETE` لـ `authenticated`**.
- كل حركة رصيد تمر حصراً عبر دوال `SECURITY DEFINER` تستخدم:
  - `SET search_path = public`
  - `SELECT ... FOR UPDATE` لمنع Race Conditions
  - `SET LOCAL app.ledger_op = 'true'` الذي تتحقق منه Triggers حماية الأرصدة
  - تسجيل إلزامي في `public.ledger_entries` بمفتاح `idempotency_key` فريد لا يتكرر أبداً.

### المحور 4: توحيد مصدر الرصيد الإعلاني (Single Source of Truth)
- **المصدر الوحيد المعتمد:** `public.ad_accounts.ad_balance_cents` (الرصيد المتاح) + `public.ad_accounts.escrow_reserved_cents` (الرصيد المحجوز للحملات النشطة وقيد المراجعة).
- **خطوات التوحيد بدون أي فقد بيانات:**
  1. دالة الترحيل `027` تنقل أي قيمة `> 0` موجودة في `wallet_accounts.advertiser_credit_cents` إلى `ad_accounts.ad_balance_cents` (مع إنشاء `ad_accounts` تلقائياً إن لم يوجد) وتكتب قيد نقل موثق في `ledger_entries` (القيمة الحية حالياً `0`، لكن الترحيل آمن 100% لأي رصيد).
  2. تعديل `credit_paid_order()` لتشحن `ad_accounts.ad_balance_cents` مباشرة عند `purpose = 'ad_credit'` وتصدر فاتورة `ad_invoices (status = 'paid')` في نفس الـ Transaction.
  3. منع أي كود جديد من القراءة أو الكتابة في `wallet_accounts.advertiser_credit_cents`.

### المحور 5: منع تشغيل الحملات دون ميزانية محجوزة (Escrow) أو رصيد صالح
- **دورة حياة الميزانية والإنفاق:**
  1. **إنشاء حملة (`create_smart_ad_campaign`) أو نشر مسودة (`publish_ad_campaign_drafts`):**
     - التحقق أن `profiles.is_suspended = false` و`ad_accounts.status = 'active'`.
     - قفل صف `ad_accounts` بـ `FOR UPDATE`.
     - التحقق الصارم: `if ad_balance_cents < p_budget_cents then raise exception 'INSUFFICIENT_AD_BALANCE';`.
     - حجز ذري: `ad_balance_cents -= p_budget_cents`, `escrow_reserved_cents += p_budget_cents`, `ad_campaigns.escrow_reserved_cents = p_budget_cents`.
     - قيد مزدوج في `ledger_entries`: `(-p_budget_cents في advertiser_credit)` + `(+p_budget_cents في ad_escrow)`.
     - ضبط الحالة الابتدائية إلى **`'pending_review'`** (وليس `'active'`).
  2. **الموافقة الإدارية (`admin_review_campaign(..., 'approve')`):** تتحقق من `escrow_reserved_cents >= budget_cents` ثم تحوّل `ad_campaigns` و`ad_sets` و`ad_creatives` إلى `'active'`.
  3. **الرفض (`reject`) أو الإنهاء المبكر (`close_campaign_and_refund`):** حساب `v_unspent_cents = escrow_reserved_cents - ceil(spent_micro_usd / 10000.0)` وإرجاعه ذرياً من `ad_accounts.escrow_reserved_cents` إلى `ad_accounts.ad_balance_cents` مع قيد `ad_escrow_release` بمفتاح Idempotency فريد.
  4. **الإلغاء الفوري للعرض:** أي حملة ليست `active` أو نفدت ميزانيتها تُحجب فوراً عبر `is_campaign_deliverable(campaign_id)` في `posts` RLS و`get_ranked_feed()`.

### المحور 6: تصحيح حساب المشاهدات والإنفاق وعوائد صناع المحتوى (`Exact Micro-USD Conservation`)
- **القضاء التام على خطأ `10×` و`200×`:**
  - جميع الحسابات تتم بوحدة **`micro_usd`** (`1 USD = 1,000,000 micro_usd`, `1 cent = 10,000 micro_usd`):
    * عند `base_cpm = 1,000,000 micro_usd` (`$1.00 CPM`) -> تكلفة المشاهدة الواحدة = `1,000 micro_usd` (`$0.001`).
    * توزيع دقيق بدون فقد أو تضخيم:
      - `v_viewer_micro = floor(v_event_micro * viewer_share_bps / 10000)` (5% = `50 micro_usd`)
      - `v_creator_micro = floor(v_event_micro * creator_share_bps / 10000)` (55% = `550 micro_usd`)
      - `v_platform_micro = v_event_micro - v_viewer_micro - v_creator_micro` (الباقي بالضبط = `400 micro_usd`)
      - **معادلة التحقق الإلزامية:** `v_viewer_micro + v_creator_micro + v_platform_micro === v_event_micro` دائماً!
  - تحديث `ad_campaigns.spent_micro_usd = spent_micro_usd + v_event_micro` وحساب `spent_cents = floor(spent_micro_usd / 10000)`، مع شرط إيقاف الميزانية الدقيق:
    `if spent_micro_usd + v_event_micro > escrow_reserved_cents * 10000` -> تعيين `status = 'exhausted'` + مزامنة `ad_sets`/`ad_creatives`.
  - تسجيل `delta_micro_usd` الدقيق في `ledger_entries` (بحيث لا يُكتب أبداً `+1 cent` مقابل `50 micro_usd`!) وتحديث `wallet_accounts.(viewer_micro_usd, creator_micro_usd)` و`ad_sets`/`ad_creatives` في نفس المعاملة.
  - **إزالة `p_host_creator_id` كمدخل من العميل:** اشتقاق المبدع المضيف حصراً من قاعدة البيانات (ومنصفاً: منع المعلن من ربح عائد مشاهدة من إعلانه نفسه ومنع المشاهد من مشاهدة إعلان نفسه `v_uid <> v_camp.advertiser_user_id`).

### المحور 7: التحقق الخادمي من مصدر أحداث المشاهدة والنقر (عدم قبول بيانات العميل كدليل مالي)
- **البروتوكول المعماري ثنائي المراحل:**
  1. **وقت العرض (`Serve Time`):** عند استدعاء `get_ranked_feed` لمستخدم مسجل (`auth.uid()`), تُنشئ القاعدة تذكرة في `public.ad_delivery_tokens` (بـ `issued_at = now()`, `expires_at = now() + interval '15 minutes'`, مربوطة بـ `campaign_id`, `ad_set_id`, `creative_id`, `viewer_id`) وتُرجع `delivery_token_id` فقط.
  2. **وقت تأكيد الحدث (`Event Ingest` عبر Edge Function `ad-event-ingest`):**
     - التحقق من Supabase JWT (رفض أي طلب غير مصادق بـ `401`).
     - استخراج `IP` الحقيقي من ترويسات السيرفر (`cf-connecting-ip` / `x-forwarded-for`) و`User-Agent` (حظر البوتات الشائعة وHeadless UA).
     - فحص Rate Limit لكل `viewer_id` ولكل `ip_hash` (مثل حد أقصى 30 حدثاً/دقيقة).
     - استدعاء `settle_verified_ad_event(p_token_id, p_viewer_id, p_event_type, p_ip_hash, p_ua_hash)` بصلاحية **`service_role` فقط**:
       * التحقق الذري والاستهلاك أحادي الاستخدام (`UPDATE ad_delivery_tokens SET impression_consumed_at = now() WHERE id = p_token_id AND viewer_id = p_viewer_id AND expires_at > now() AND impression_consumed_at IS NULL AND now() - issued_at >= interval '4 seconds' RETURNING *`).
       * **زمن البقاء (`>= 4 ثوانٍ`) يُحسب بساعة خادم PostgreSQL (`now() - issued_at`)** — لا يُقبل أي `viewDurationMs` مرسل من العميل!
       * للنقرات (`eventType = 'click'`): استهلاك ذري لعمود `click_consumed_at`, وإدراج في `ad_click_events` بقيد `UNIQUE (campaign_id, viewer_id, click_window_key)` لمنع تكرار احتساب النقر، وتحديث `ad_campaigns.clicks_count` و`ad_creatives.clicks_count` فعلياً.

---

## 4. خطة الاختبارات الإلزامية (Synthetic Test Suite — بدون أي بيانات معلنين حقيقية)

تُنفّذ جميع الاختبارات التالية باستخدام **حسابَين اصطناعيَين معزولَين (`syn_adv_a`, `syn_adv_b`) وحساب مشاهد اصطناعي (`syn_viewer`)** داخل بيئة معزولة أو Transaction ينتهي بـ `ROLLBACK` (صفر أثر على بيانات الإنتاج):

| رقم الاختبار | الفئة | سيناريو الاختبار الدقيق | النتيجة المتوقعة الإلزامية (Pass Criteria) |
| :-: | :--- | :--- | :--- |
| **T-01** | عزل RLS (`anon`) | محاولة `SELECT * FROM public.ad_campaigns` بدور `anon` | يرجع `0` صفوف (أو `permission denied`) — صفر تسرب للميزانيات/الإنفاق. |
| **T-02** | عزل RLS (`Cross-Advertiser`) | `syn_adv_b` يحاول `SELECT`/`UPDATE`/`DELETE` على حملات/مجموعات/إعلانات/فواتير/بطاقات/عملاء `syn_adv_a` | `0` صفوف مقروءة و`0` صفوف متأثرة في جميع الجداول الـ 11. |
| **T-03** | عرض آمن للمشاهد | `syn_viewer` يستدعي `get_public_ad_render_meta` على حملة `active` وأخرى `paused`/`pending_review` | يرجع الحقول الـ 7 المرئية فقط للحملة `active`، ولا يرجع شيئاً لـ `paused`/`pending_review` ولا أي عمود مالي. |
| **T-04** | منع التلاعب بالبطاقات والعدادات | `syn_adv_a` يحاول عبر PostgREST تعيين `ad_payment_methods.status = 'verified'` أو `ad_sets.results_count = 9999` أو `ad_pixels.events_count = 9999` أو `ad_accounts.ad_balance_cents = 999999` | الـ Trigger يجبر `status = 'pending'` ويبقي كل العدادات والأرصدة بدون أي تغيير. |
| **T-05** | منع الإطلاق بلا رصيد | `syn_adv_a` (رصيده `0`) يستدعي `create_smart_ad_campaign` بميزانية `1000` سنت | يفشل بـ `INSUFFICIENT_AD_BALANCE` ولا يُنشأ أي صف في `ad_campaigns` أو `posts`. |
| **T-06** | إغلاق RPC القديم | `syn_adv_a` يستدعي `create_ad_campaign` القديم | يفشل بـ `permission denied for function create_ad_campaign`. |
| **T-07** | حجز Escrow + `pending_review` + Refund | منح `syn_adv_a` رصيداً اصطناعياً `2000` سنت -> إنشاء حملة بـ `1500` سنت -> فحص `get_ranked_feed` -> رفضها عبر `admin_review_campaign(..., 'reject', 'policy')` | 1) بعد الإنشاء: `ad_balance = 500`, `escrow = 1500`, `status = 'pending_review'`, **ولا تظهر في الخلاصة**؛ 2) بعد الرفض: `ad_balance = 2000`, `escrow = 0`, قيود `ledger_entries` متوازنة تماماً (`SUM = 0` في `ad_escrow`). |
| **T-08** | سباق التزامن المالي (`Concurrency Double-Spend`) | تشغيل استدعاءَين متزامنين (`Promise.all`) لـ `create_smart_ad_campaign` بقيمة `1000` سنت لكل منهما على حساب رصيده `1000` سنت فقط | **واحد فقط ينجح** والآخر يفشل بـ `INSUFFICIENT_AD_BALANCE` (بفضل `FOR UPDATE`)؛ الرصيد النهائي `0` ولا يصبح سالباً أبداً. |
| **T-09** | منع التزوير والتكرار الزمني للأحداث | 1) استدعاء `settle_verified_ad_event` من `authenticated` مباشرة؛ 2) إرسال تذكرة بعد `1s` فقط من إصدارها؛ 3) إرسال تذكرة بـ `viewer_id` مختلف؛ 4) إرسال تذكرة لمشاهد هو نفسه المعلن (`Self-View`)؛ 5) إعادة إرسال نفس التذكرة 10 مرات متزامنة (`Promise.all`) بعد `5s` | 1) `permission denied`؛ 2) `DWELL_TOO_SHORT`؛ 3) `INVALID_TOKEN`؛ 4) `SELF_VIEW_BLOCKED`؛ 5) **طلب واحد فقط يُسوّى** و9 تُرفض بـ `TOKEN_ALREADY_CONSUMED`. |
| **T-10** | دقة المحاسبة `Micro-USD` | تنفيذ 10 مشاهدات موثّقة ونقرة واحدة موثّقة بحملتين اصطناعيتين | `spent_micro_usd === SUM(viewer_micro + creator_micro + platform_micro)` بدقة `0.000001 USD`، تطابق `ledger_entries.delta_micro_usd` مع `wallet_accounts` بنسبة 100%، وارتفاع `clicks_count = 1`، وتوقف الحملة تلقائياً إلى `exhausted` واختفاؤها فوراً من `get_ranked_feed()` عند بلوغ سقف الميزانية. |

---

## 5. المطلوب للموافقة قبل بدء تنفيذ Phase A

قبل كتابة أو تطبيق أي Migration أو تعديل على الإنتاج، يرجى تأكيدك الصريح على النقاط الثلاث التالية:

1. **تأكيد المشروع والبيئة:** هل تعتمد رسمياً أن التنفيذ يتم على المستودع **`D:\ايجي جرام`** (`main`) وقاعدة بيانات Supabase **`sfuqwgaholbywnbhfggv`** (مع ترك `d:\egygram` بدون أي لمس)؟
2. **تأكيد بيئة الاختبار:** نظراً لعدم وجود مشروع Supabase Staging منفصل حالياً على الحساب، هل تفضّل:
   - **(أ)** إنشاء مشروع/Branch Staging أولاً لتشغيل Migration `027` والاختبارات الـ 10 عليه قبل الإنتاج؟
   - **(ب)** أم تطبيق Migration `027` الإضافي غير الهدّام مباشرة على `sfuqwgaholbywnbhfggv` (حيث جداول الحملات حالياً `0` صفوف) وتشغيل الاختبارات الـ 10 داخل `BEGIN ... ROLLBACK;` بمستخدمين اصطناعيين؟
3. **الموافقة على التنفيذ:** هل أعطيتني الموافقة الصريحة للبدء بكتابة وتنفيذ **Migration `027`** + **Edge Function `ad-event-ingest`** + تعديلات طبقة الخدمات (`financeService.ts`, `contentService.ts`, `adsManagerService.ts`) + تشغيل اختبارات التحقق الـ 10 (بدون Commit أو Push أو Deploy إلا بعد عرض نتائج الاختبارات عليك)؟
