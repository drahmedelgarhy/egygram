# دليل تركيب واختبار Egygram Pixel & Conversion API

يتيح **Egygram Pixel** للمعلنين قياس التحويلات الحقيقية (`PageView`, `ViewContent`, `Lead`, `AddToCart`, `Purchase`, والأحداث المخصصة) وربطها تلقائياً بالحملات والمجموعات الإعلانية عبر معرّف النقر المشفّر `egclid` بنافذة إسناد **7 أيام للنقر / 24 ساعة للعرض**.

---

## 1. تركيب كود Pixel الأساسي في موقعك

انسخ الكود التالي وضعه قبل وسم `</head>` في جميع صفحات موقعك، مع استبدال `EGY-PX-XXXXXXXX` بمعرّف البكسل الخاص بحسابك الإعلاني من تبويب **مدير الأحداث (Events Manager)**:

```html
<!-- Egygram Pixel Base Code -->
<script async src="https://egygram.com/pixel.js"></script>
<script>
  window.egygramPixel = window.egygramPixel || function () {
    (window.egygramPixel.q = window.egygramPixel.q || []).push(arguments);
  };
  // في حال استخدام لافتة موافقة ملفات تعريف الارتباط (GDPR / Privacy Banner):
  // استخدم { defaultConsent: false } ثم استدعِ egygramPixel('consent', 'grant') بعد موافقة الزائر
  egygramPixel('init', 'EGY-PX-XXXXXXXX', { defaultConsent: true });
  egygramPixel('track', 'PageView');
</script>
```

---

## 2. تتبع الأحداث القياسية والمبيعات (Standard Events)

### أ) عرض منتج (`ViewContent`)
```javascript
egygramPixel('track', 'ViewContent', {
  content_id: 'SKU-902',
  value: 1250.00,
  currency: 'EGP'
});
```

### ب) إضافة للسلة (`AddToCart`)
```javascript
egygramPixel('track', 'AddToCart', {
  content_id: 'SKU-902',
  value: 1250.00,
  currency: 'EGP'
});
```

### ج) تسجيل عميل محتمل (`Lead`)
```javascript
egygramPixel('track', 'Lead', {
  form_name: 'طلب استشارة عقارية',
  event_id: 'lead_' + userSubmissionId
});
```

### د) إتمام عملية شراء (`Purchase`) — لحساب CPA و ROAS بدقة
مرّر `event_id` فريداً لكل طلب (مثل رقم الطلب) لمنع احتساب التحويل مرتين عند تحديث الصفحة أو عند إرسال نفس الحدث من السيرفر:
```javascript
egygramPixel('track', 'Purchase', {
  value: 2450.00,
  currency: 'EGP',
  event_id: 'order_2026_88412'
});
```

---

## 3. إدارة موافقة الخصوصية (Consent Management)

يحترم محرك Egygram Pixel إعداد `require_consent` خادمياً ومحلياً:

```javascript
// إيقاف التتبع وحذف معرّف egclid من المتصفح فوراً
egygramPixel('consent', 'revoke');

// تفعيل التتبع بعد موافقة المستخدم الصريحة
egygramPixel('consent', 'grant');
```

---

## 4. إرسال الأحداث من السيرفر (Server-Side Conversion API) ومنع التكرار

يمكنك إرسال نفس الحدث من خادم متجرك مباشرة إلى نقطة الاستقبال مع تمرير نفس `eventId` الذي أرسله المتصفح ليتم دمج ومنع تكرار الحدث تلقائياً عبر القيد الفريد `(pixel_id, event_name, event_id)`:

```bash
curl -X POST "https://sfuqwgaholbywnbhfggv.supabase.co/functions/v1/pixel-ingest" \
  -H "Content-Type: application/json" \
  -d '{
    "pixelCode": "EGY-PX-XXXXXXXX",
    "eventName": "Purchase",
    "eventId": "order_2026_88412",
    "egclid": "UUID-CAPTURED-FROM-URL-QUERY-EGCLID",
    "valueCents": 245000,
    "currency": "EGP",
    "pageUrl": "https://store.example.com/thank-you",
    "consentGranted": true,
    "source": "server_capi"
  }'
```

---

## 5. اختبار وتشخيص الأحداث (Event Diagnostics)

1. افتح **مدير إعلانات إيجي غرام** -> **مدير الأحداث (Events Manager)**.
2. اختر البكسل الخاص بموقعك واضغط **إرسال حدث تشخيصي حي (Send Live Diagnostic Event)** أو افتح موقعك مع إضافة `?egclid=<token_id>` للتحقق من وصول الحدث وظهوره في جدول التشخيص الفوري.
