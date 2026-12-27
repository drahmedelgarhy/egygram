# Egygram (`إيجي غرام`) — منصة التواصل الاجتماعي المتكاملة (`v7`)

منصة تواصل اجتماعي عربية/إنجليزية متكاملة تجمع أناقة وهندسة **إنستغرام**، وخط **Meta / Threads / Facebook** الأصلي ونظام **الصفحات (`Pages`)** من الحساب الشخصي، وقوة مجموعات ومجتمعات وقنوات **تليجرام**، مع **16 هدية ثلاثية الأبعاد متحركة** (`APNG`)، و**رادار القريبين الآمن**، و**محرك الإعلانات الذكي**، و**لوحة الإدارة العليا (`#/admin`)**.

## الروابط والبيئة السحابية
- **المعاينة الحية (GitHub Pages):** https://drahmedelgarhy.github.io/egygram/
- **مستودع GitHub:** https://github.com/drahmedelgarhy/egygram
- **Supabase Cloud Project:** `sfuqwgaholbywnbhfggv` (`PostgreSQL 17` · `33/33` جدول محمي بـ `RLS` · `17` ملف ترحيل SQL)
- **Firebase Auth Project:** `egygram-78eab` (`Email` · `Google` · `Phone OTP` → مرتبط مع Supabase عبر `firebase-auth-bridge`)

---

## أبرز المميزات المُنجزة في الإصدار الحالي (`v7`)
1. **الهوية البصرية الرسمية (`BrandLogo.tsx`):** أيقونة الهرم الضوئي العائم + كلمة `egygram` الموجية الحصرية بواجهة أحادية اللون (`Monochrome`) نهارية وليليّة `OLED` هادئة.
2. **المصادقة والهويات المتعددة:** تسجيل دخول/إنشاء حساب عبر **Firebase Auth** (`Email` / `Google` / `Phone OTP`) مع جسر جلسات آمن نحو `Supabase` + حجز `@username` + تبديل فوري بين الحساب الشخصي والصفحات المُدارة مع فريق صلاحيات (`owner` / `admin` / `editor` / `advertiser`).
3. **الخلاصة والاحتفاظ بالمستخدمين (`v4`):** كاروسيل صور، استطلاعات رأي، إعادة نشر واقتباس (`Repost/Quote`)، وضع القراءة، مجموعات المحفوظات (`Collections`)، ملاحظات `24` ساعة (`Notes Tray`)، شارات وسلاسل التفاعل (`Streaks`)، متاجر الصفحات (`Page Shops`)، والتحديات الأسبوعية.
4. **القنوات الهجينة ورادار القريبين (`v7`):** قنوات هجينة (تليجرام/إنستغرام) بروابط مباشرة ودرج إعدادات (`ChannelSettingsDrawer.tsx`) + رادار القريبين مع حماية خصوصية (`100m / 500m / 1km`).
5. **الريلز والرسائل الفورية:** مشغّل ريلز عمودي `9:16`، مراسلات لحظية عبر `WebSockets`، مجموعات بمواضيع (`Topics`)، ومنشورات حصرية تُفتح بالنجوم ذرياً على السيرفر.
6. **الهدايا ثلاثية الأبعاد المتحركة (`v6`):** `16` هدية أصلية متعددة الإطارات (`APNG` من `5` إلى `1000 ★`) في `public/gifts/`.
7. **مدير الإعلانات ولوحة الإدارة العليا (`v3`):** مدير حملات بـ `6` أهداف وتكامل طلبات العملاء (`Leads`) + لوحة `#/admin` مكونة من `10` وحدات + دفاتر محاسبية مزدوجة القيد وبوابتي دفع **`PayPal`** (`USD`) و**`Kashier`** (`EGP`).
8. **الأمان و`PWA`:** تقرير تدقيق كامل في [`docs/SECURITY_AUDIT_REPORT.md`](docs/SECURITY_AUDIT_REPORT.md)، `CSP` إنتاجي، `Service Worker` يعزل الطلبات المالية والسحابية، وCI/CD تلقائي عبر `.github/workflows/ci-deploy.yml`.

---

## تشغيل المشروع محلياً (Antigravity Desktop)

```bash
cd egygram
cp .env.example .env   # أضف مفاتيح VITE_SUPABASE_* و VITE_FIREBASE_*
npm install
npm run dev            # للتشغيل المحلي (أضف ?studio=1 لإظهار محاكي الهاتف)
npm run lint           # فحص oxlint
npm run build          # فحص الأنواع وبناء نسخة الإنتاج
```

---

## مراجع التطوير والإطلاق على Antigravity Desktop
- [`AGENTS.md`](AGENTS.md): دليل القواعد الصارمة للهوية والسرية والأمان وخريطة الملفات الكاملة (`v7`).
- [`docs/PRODUCTION_LAUNCH_CHECKLIST.md`](docs/PRODUCTION_LAUNCH_CHECKLIST.md): **قائمة كل ما ينقص للإطلاق الرسمي** (الصفحات القانونية، حذف الحساب، وضع الإنتاج الصافي، ضغط الهدايا، الدومين الرسمي، ومفاتيح الدفع الحية).
- [`docs/SECURITY_AUDIT_REPORT.md`](docs/SECURITY_AUDIT_REPORT.md): تقرير التدقيق الأمني الشامل (`33/33` جدول محمي بـ `RLS`).
- [`docs/ARCHITECTURE_AND_ROADMAP.md`](docs/ARCHITECTURE_AND_ROADMAP.md): التصميم المعماري الأصلي ومخطط قاعدة البيانات.
