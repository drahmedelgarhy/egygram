# تقرير التدقيق الأمني الشامل ومراجعة جودة الكود — Egygram (`إيجي غرام`)

**تاريخ التدقيق النهائي:** `2026-12-15`  
**البيئة السحابية:** Supabase (`sfuqwgaholbywnbhfggv`, PostgreSQL 17, `eu-central-1`)  
**المستودع والواجهة الحية:** `https://github.com/drahmedelgarhy/egygram` · `https://drahmedelgarhy.github.io/egygram/`

---

## 1. ملخص نتائج الفحص الآلي بعد التصلّب (`Hardening`)

| الفحص | النتيجة المعتمدة |
| :--- | :--- |
| حماية الجداول (`Row-Level Security`) | **`33 / 33` جدول محمي بالكامل (`unprotected_tables: 0`)** |
| فهارس المفاتيح الأجنبية (`unindexed_foreign_keys`) | **`0` ثغرات / جميع الـ 20 مفتاحاً أجنبياً مغطاة بفهارس** |
| استدعاء دوال `SECURITY DEFINER` للمجهولين (`anon`) | **دالة واحدة فقط مقصودة للتحقق من `@username` عند التسجيل (`check_handle_available`)، وحُظر `anon` من جميع دوال الإدارة والمالية (`0` تسريب)** |
| فحص الاعتماديات الإنتاجية (`npm audit --omit=dev`) | **`found 0 vulnerabilities`** |
| مدقق الكود (`npm run lint` — `oxlint`) | **`Found 0 warnings and 0 errors`** (37 ملفاً، 116 قاعدة) |
| فحص الأنواع والبناء (`tsc -b && vite build`) | **ناجح 100% مع تقسيم حزم (`supabase-vendor` + `react-vendor`) وحقن CSP إنتاجي** |
| المسح الساكن لمخاطر XSS/Secrets في `src/` | **`0` نتائج لـ `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, `javascript:`, `service_role`** |

---

## 2. الثغرات الأمنية التي تم اكتشافها وإصلاحها أثناء التدقيق

### أولاً: طبقة قاعدة البيانات (`PostgreSQL + Supabase RLS`)
1. **ثغرة فحص الصلاحيات عبر `IDOR` في الدوال المساعدة لـ `RLS` (`010_admin_moderation_and_security_hardening.sql`):**
   - **المشكلة السابقة:** كانت الدوال `is_page_manager`, `can_publish_as_page`, `is_thread_member`, `can_post_in_thread` تقبل معامل `p_user_id` دون التحقق من تطابقه مع `auth.uid()`، مما يسمح لأي مستخدم مسجّل باستدعائها عبر RPC لاستعلام عضوية مستخدمين آخرين.
   - **الإصلاح:** إجبار تطابق `(p_user_id = (select auth.uid()))` داخل كل دالة وتعيين `SET search_path = public`.
2. **ثغرة التلاعب المالي/الحقول النظامية عبر `UPDATE` مباشر (`ad_campaigns`, `thread_members`, `profiles`):**
   - **المشكلة السابقة:** كانت سياسة تحديث الحملات تسمح للمُعلن بتحديث الصف للتحكم في الإيقاف/التشغيل، مما قد يتيح عبر REST API محاولة تعديل `spent_cents` أو `budget_cents` أو `status = 'active'`، كما كان بإمكان عضو المحادثة تعديل `role` في `thread_members`.
   - **الإصلاح:** إضافة Triggers صارمة (`trg_protect_ad_campaign_system_fields` و `trg_protect_thread_member_system_fields` وتحديث `protect_profile_system_fields`) لقفل جميع الحقول المالية وحقول الصلاحيات (`platform_role`, `is_suspended`, `verified`, `budget_cents`, `spent_cents`, `human_views_count`, `blocked_bots_count`, `role`) لأي اتصال `authenticated` ما لم يأتِ عبر دالة إدارة موثّقة (`app.admin_override = 'true'`).
3. **قفل جدول الخزانة `platform_treasury`:**
   - **الإصلاح:** تعديل سياسة `SELECT` لتكون مقصورة حصراً على `is_platform_admin((select auth.uid()))` بدلاً من قراءتها لجميع المستخدمين.
4. **منع دور `anon` من استدعاء دوال الإدارة والمالية (`011_final_security_and_index_polish.sql`):**
   - **الإصلاح:** تنفيذ `REVOKE EXECUTE ... FROM anon, public` على جميع دوال `admin_*` و `bootstrap_first_super_admin` و `record_verified_ad_view` و `convert_viewer_usd_to_stars` و `send_collectible_gift` و `create_ad_campaign` و `submit_payout_request` و `unlock_star_message` و `start_direct_thread`.

### ثانياً: طبقة بوابات الدفع و `Edge Functions`
1. **منع ثغرة إعادة التوجيه المفتوحة (`Open Redirect`) وتحديد المعدل (`Rate Limiting`) في `payment-checkout`:**
   - تقييد `returnUrl` عبر `sanitizeReturnUrl()` بقائمة نطاقات مسموحة فقط (`https://drahmedelgarhy.github.io`, `http://localhost:5173`, `http://127.0.0.1:5173`).
   - فرض حد أقصى `10` طلبات معلقة لكل مستخدم خلال `10` دقائق (`429 Rate Limit Exceeded`).
   - التحقق الصارم من التسعير من السيرفر (`AUTHORITATIVE_PACKS`) ومن صحة المبالغ المخصصة (`1000..100000` سنت).
2. **مطابقة المبالغ والعملات والتوقيعات في `payment-webhook`:**
   - التحقق في `PayPal` من تطابق `orderRow.provider === 'paypal'` و `status === 'pending'` وتطابق `provider_order_id` والمبلغ والعملة (`USD`) بعد `capture` قبل استدعاء `credit_paid_order`.
   - التحقق في `Kashier` من وجود المفاتيح الإلزامية في `signatureKeys` (`merchantOrderId`, `paymentStatus`, `amount`, `currency`) مع مقارنة توقيع `HMAC-SHA256` بزمن ثابت (`timingSafeEqual`) ومطابقة العملة (`EGP`) والمبلغ بالقرش قبل الترصيد.

### ثالثاً: طبقة الواجهة الأمامية والتخزين (`Frontend, Storage & PWA`)
1. **إلغاء الاعتماد على امتداد اسم الملف المرسل من المستخدم في `storageService.ts`:**
   - استبدال الامتداد المأخوذ من اسم الملف بخريطة صارمة `MIME_TO_EXT` مع أسماء عشوائية عبر `crypto.randomUUID()`.
2. **حماية التوجيه الخارجي ومعالجة النصوص (`src/lib/security.ts`):**
   - التحقق عبر `sanitizeExternalUrl()` قبل أي `window.location.assign`، وتنظيف المدخلات من أحرف التحكم والـ null bytes.
3. **سياسة أمان المحتوى (`CSP`) وعزل الكاش في `Service Worker` (`vite.config.ts`, `public/sw.js`):**
   - حقن `<meta http-equiv="Content-Security-Policy">` أثناء البناء الإنتاجي فقط (`apply: 'build'`).
   - ضمان عدم تخزين استجابات `supabase.co` أو الطلبات المالية مطلقاً في `sw.js`.

---

## 3. قائمة الجاهزية للإطلاق الرسمي (`Production Launch Checklist`)
1. **مفاتيح بوابات الدفع:** إضافة `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `KASHIER_MERCHANT_ID`, `KASHIER_API_KEY` (و `PAYPAL_ENV=live`, `KASHIER_MODE=live`) في `Supabase Dashboard -> Edge Functions -> Secrets`.
2. **تفعيل حساب المؤسس الأول:** تسجيل الدخول في التطبيق ثم فتح `#/admin` والضغط على **"تفعيل صلاحية المؤسس (Super Admin)"** (متاح مرة واحدة فقط لأول مؤسس، ثم يُقفل تلقائياً على مستوى قاعدة البيانات).
3. **البنية التشغيلية الإضافية الموصى بها:** ربط الدومين الرسمي مع `Cloudflare WAF` وتفعيل النسخ الاحتياطي اليومي التلقائي على `Supabase`.
