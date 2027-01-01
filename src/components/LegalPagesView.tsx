import React, { useState } from 'react';
import { EgygramLockup } from './BrandLogo';
import { ChevronRightIcon, GlobeIcon, LockIcon, ShieldCheckIcon } from './Icons';

export type LegalPageRoute = 'privacy' | 'terms' | 'refund-policy' | 'contact';

interface LegalPagesViewProps {
  page: LegalPageRoute;
  theme: 'light' | 'dark';
  onNavigatePage: (next: LegalPageRoute) => void;
  onBack: () => void;
}

const LEGAL_TABS: { id: LegalPageRoute; ar: string; en: string; path: string }[] = [
  { id: 'privacy', ar: 'سياسة الخصوصية', en: 'Privacy Policy', path: '/privacy' },
  { id: 'terms', ar: 'شروط الاستخدام', en: 'Terms of Use', path: '/terms' },
  { id: 'refund-policy', ar: 'النجوم والإعلانات والاسترجاع', en: 'Billing & Refunds', path: '/refund-policy' },
  { id: 'contact', ar: 'الدعم والتواصل', en: 'Contact & Support', path: '/contact' },
];

const LAST_UPDATED_AR = 'ديسمبر 2026 · الإصدار v8';
const LAST_UPDATED_EN = 'December 2026 · v8';

export const LegalPagesView: React.FC<LegalPagesViewProps> = ({
  page,
  theme,
  onNavigatePage,
  onBack,
}) => {
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const isAr = lang === 'ar';

  return (
    <div className="legal-stage" dir={isAr ? 'rtl' : 'ltr'} lang={isAr ? 'ar' : 'en'}>
      <header className="legal-topbar">
        <div className="legal-topbar-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: 13, padding: '6px 12px' }}
              onClick={onBack}
            >
              <ChevronRightIcon size={15} />
              <span>{isAr ? 'العودة إلى إيجي غرام' : 'Back to Egygram'}</span>
            </button>
            <EgygramLockup size="sm" theme={theme} />
          </div>

          <button
            type="button"
            className="btn-secondary"
            style={{ fontSize: 12.5, padding: '6px 12px' }}
            onClick={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
          >
            <GlobeIcon size={15} />
            <span>{isAr ? 'English' : 'العربية'}</span>
          </button>
        </div>
      </header>

      <div className="legal-container">
        <nav className="legal-tabs" aria-label={isAr ? 'الصفحات القانونية' : 'Legal pages'}>
          {LEGAL_TABS.map((item) => (
            <a
              key={item.id}
              href={item.path}
              className={`legal-tab-btn ${page === item.id ? 'is-active' : ''}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigatePage(item.id);
              }}
            >
              {isAr ? item.ar : item.en}
            </a>
          ))}
        </nav>

        <article className="legal-card">
          {page === 'privacy' && (
            <>
              <div className="legal-doc-head">
                <div className="legal-doc-badge">
                  <ShieldCheckIcon size={15} />
                  <span>{isAr ? LAST_UPDATED_AR : LAST_UPDATED_EN}</span>
                </div>
                <h1>{isAr ? 'سياسة الخصوصية — إيجي غرام (Egygram)' : 'Privacy Policy — Egygram'}</h1>
                <p className="legal-lead">
                  {isAr
                    ? 'نلتزم في منصة إيجي غرام بحماية بياناتك الشخصية وشفافية معالجتها عبر تسجيل الدخول والمحتوى ورادار الأشخاص القريبين وبوابات الدفع.'
                    : 'Egygram is committed to protecting your personal data with transparent controls across authentication, social content, People Nearby Radar, and payments.'}
                </p>
              </div>

              {isAr ? (
                <div className="legal-sections">
                  <section>
                    <h2>1. البيانات التي نجمعها</h2>
                    <ul>
                      <li>
                        <strong>بيانات الحساب والمصادقة:</strong> الاسم المعروض، معرّف المستخدم الفريد{' '}
                        <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@username</span>، البريد الإلكتروني، أو رقم الهاتف عند التسجيل عبر البريد الإلكتروني أو{' '}
                        <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>Google Sign-In</span> أو{' '}
                        <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>Firebase Phone OTP</span>.
                      </li>
                      <li>
                        <strong>معلومات Google Sign-In:</strong> نصل فقط إلى اسمك، بريدك الإلكتروني، وصورة ملفك الشخصي من حساب Google لإنشاء هويتك على إيجي غرام ومزامنة جلستك بأمان؛ ولا نصل إلى بريدك الوارد أو جهات اتصالك ولا نبيع بيانات Google لأي طرف ثالث.
                      </li>
                      <li>
                        <strong>المحتوى والتفاعل:</strong> المنشورات، الصور، مقاطع كليبس (Clips)، القصص، الرسائل والمجموعات والقنوات، وحالة التفاعل داخل التطبيق.
                      </li>
                    </ul>
                  </section>

                  <section>
                    <h2>2. الموقع التقريبي ورادار الأشخاص القريبين (People Nearby)</h2>
                    <ul>
                      <li>
                        ميزة <strong>الأشخاص القريبين</strong> اختيارية بالكامل (Opt-In) وتكون <strong>متوقفة افتراضياً</strong>.
                      </li>
                      <li>
                        عند تفعيلها، يتم تقريب الإحداثيات على الخادم داخل شبكة خصوصية تقريبية (~35–50 متراً) ولا تُعرض إحداثيات <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>GPS</span> الدقيقة لأي مستخدم آخر أبداً — بل تُعرض فقط نطاقات مسافة تقريبية (<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>100m / 500m / 1km</span>).
                      </li>
                      <li>
                        ينتهي الظهور تلقائياً حسب المدة التي تحددها (ساعة أو 3 ساعات)، ويمكنك إيقافه وحذف حضورك الجغرافي بضغطة واحدة في أي وقت.
                      </li>
                    </ul>
                  </section>

                  <section>
                    <h2>3. المدفوعات والمشتريات داخل التطبيق (In-App Purchases)</h2>
                    <p>
                      تتم جميع عمليات شحن النجوم (★) وترويج المحتوى والفيديوهات حصراً داخل تطبيق إيجي غرام الرسمي عبر{' '}
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>Apple App Store (In-App Purchase)</span> لأجهزة iOS و{' '}
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>Google Play Billing</span> لأجهزة Android. لا تقوم إيجي غرام بجمع أو تخزين أي بيانات بطاقات بنكية أو رموز{' '}
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>CVV</span> على خوادمها مطلقاً.
                    </p>
                  </section>

                  <section>
                    <h2>4. الأمان ومراجعة المحادثات المُبلَّغ عنها (Trust &amp; Safety)</h2>
                    <p>
                      تبقى المحادثات الخاصة محمية بصلاحيات أطرافها ولا تُراجع في الوضع الطبيعي. عند قيام أحد أطراف المحادثة بتقديم <strong>بلاغ أمان رسمي</strong> عن تهديد أو ابتزاز أو احتيال أو تحرش، يحق لفريق الأمان مراجعة <strong>المحادثة المُبلَّغ عنها بالكامل</strong> للتحقق من الواقعة وحماية الأعضاء واتخاذ الإجراء المناسب أو الامتثال للجهات القانونية المختصة، مع تسجيل كل عملية مراجعة تلقائياً في سجل التدقيق الأمني.
                    </p>
                  </section>

                  <section>
                    <h2>5. حقوقك وحذف الحساب نهائياً</h2>
                    <p>
                      يمكنك تعديل بياناتك أو طلب <strong>حذف حسابك وبياناتك نهائياً</strong> في أي لحظة مباشرة من داخل{' '}
                      <strong>الإعدادات ← المظهر والخصوصية والأمان ← حذف الحساب وبياناتي نهائياً</strong>. عند التأكيد، تُحذف بيانات ملفك الشخصي وصورتك وحضورك في رادار القريبين والملاحظات والقصص وتُنهى جميع جلساتك فوراً، مع الإبقاء فقط على القيود المحاسبية المجهّلة (<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>ledger_entries</span>) للامتثال القانوني والضريبي ومكافحة الاحتيال.
                    </p>
                  </section>
                </div>
              ) : (
                <div className="legal-sections">
                  <section>
                    <h2>1. Information We Collect</h2>
                    <ul>
                      <li>
                        <strong>Account &amp; Authentication Data:</strong> Display name, unique <span dir="ltr">@username</span>, email address, or phone number provided via Email/Password, Google Sign-In, or Firebase Phone OTP.
                      </li>
                      <li>
                        <strong>Google Sign-In Disclosure:</strong> When you sign in with Google, Egygram only requests your basic profile (name, email, avatar) to authenticate and provision your account. We never read your Gmail, Drive, or contacts, and we never sell Google user data.
                      </li>
                      <li>
                        <strong>User Content:</strong> Posts, photos, Clips, 24-hour Stories/Notes, channel/group messages, and Pages you create.
                      </li>
                    </ul>
                  </section>

                  <section>
                    <h2>2. Approximate Location &amp; People Nearby Radar</h2>
                    <ul>
                      <li>
                        People Nearby is strictly <strong>opt-in</strong> and disabled by default.
                      </li>
                      <li>
                        When enabled, coordinates are server-rounded to a coarse ~35–50m privacy grid. Exact GPS coordinates are never exposed to any other user—only coarse distance buckets (100m, 500m, 1km) are displayed.
                      </li>
                      <li>
                        Presence automatically expires after your chosen timer (1h or 3h) and can be disabled instantly at any time.
                      </li>
                    </ul>
                  </section>

                  <section>
                    <h2>3. In-App Purchases &amp; Security</h2>
                    <p>
                      All purchases of Stars (★) and content promotions (Promote/Boost) are processed exclusively inside the official Egygram mobile app via Apple App Store (In-App Purchase) on iOS and Google Play Billing on Android. Egygram never collects or stores payment card numbers or CVV codes. All database tables are protected with PostgreSQL Row-Level Security (RLS).
                    </p>
                  </section>

                  <section>
                    <h2>4. Trust &amp; Safety — Reported Conversation Review</h2>
                    <p>
                      Private conversations are protected by Row-Level Security and are not accessed during normal operation. If a participant submits an official <strong>safety report</strong> involving threats, extortion, fraud, or harassment, Egygram&apos;s authorized Trust &amp; Safety administrators may review the <strong>full reported conversation</strong> to investigate, protect users, enforce Community Standards, or comply with valid legal obligations. Every safety review is immutably recorded in our security audit log.
                    </p>
                  </section>

                  <section>
                    <h2>5. Your Rights &amp; Permanent Account Deletion</h2>
                    <p>
                      You may permanently delete your account at any time from{' '}
                      <strong>Settings &rarr; Appearance, Privacy &amp; Security &rarr; Delete My Account &amp; Data Permanently</strong>. Deletion immediately scrubs your profile PII, frees your handle, deletes nearby location presence, stories, notes, and active sessions, and hides public posts—while retaining anonymized accounting ledger entries strictly as required for financial compliance and fraud prevention.
                    </p>
                  </section>
                </div>
              )}
            </>
          )}

          {page === 'terms' && (
            <>
              <div className="legal-doc-head">
                <div className="legal-doc-badge">
                  <LockIcon size={15} />
                  <span>{isAr ? LAST_UPDATED_AR : LAST_UPDATED_EN}</span>
                </div>
                <h1>{isAr ? 'شروط الاستخدام والمحتوى — إيجي غرام' : 'Terms of Use & Content Policy — Egygram'}</h1>
                <p className="legal-lead">
                  {isAr
                    ? 'باستخدامك لمنصة إيجي غرام أو إنشاء حساب أو صفحة أو قناة، فإنك توافق على القواعد المنظمة للمجتمع والمحتوى والخدمات الرقمية.'
                    : 'By accessing or using Egygram, creating a profile, Page, or Channel, you agree to these Terms of Use and Community Standards.'}
                </p>
              </div>

              {isAr ? (
                <div className="legal-sections">
                  <section>
                    <h2>1. الأهلية وأمان الحساب</h2>
                    <p>
                      يجب أن يكون عمر المستخدم 13 عاماً على الأقل (أو السن القانوني في بلده) لاستخدام المنصة، و18 عاماً على الأقل لإجراء عمليات الدفع أو إطلاق الحملات الإعلانية أو طلب سحب العوائد. أنت مسؤول عن الحفاظ على سرية بيانات دخولك وعن جميع الأنشطة التي تتم من حسابك أو الصفحات التي تديرها.
                    </p>
                  </section>

                  <section>
                    <h2>2. معايير المحتوى والسلوك المقبول</h2>
                    <ul>
                      <li>تحتفظ بملكية المحتوى الذي تنشره على إيجي غرام، وتمنحنا ترخيصاً غير حصري لعرضه وتشغيله وتوزيعه داخل المنصة.</li>
                      <li>يُحظر نشر محتوى ينتهك حقوق الملكية الفكرية، أو ينتحل شخصية الغير، أو يروّج للاحتيال المالي أو البرمجيات الخبيثة أو خطاب الكراهية أو المضايقة.</li>
                      <li>يُمنع استخدام أي أدوات آلية أو حسابات وهمية للتلاعب بالتفاعل أو بالمشاهدات الإعلانية أو بالهدايا، ويحق لإدارة إيجي غرام تعليق أو إنهاء الحسابات المخالفة.</li>
                    </ul>
                  </section>

                  <section>
                    <h2>3. النجوم والهدايا الرقمية والصفحات</h2>
                    <p>
                      <strong>نجوم إيجي غرام (★)</strong> والهدايا الرقمية ثلاثية الأبعاد هي عناصر رقمية داخل التطبيق لدعم صُنّاع المحتوى وفتح المحتوى الحصري في القنوات؛ ولا تُعد عملة قانونية ولا يجوز تداولها خارج المنصة. يلتزم مالكو الصفحات والقنوات بإدارة فرقهم ومحتواهم وفق القانون المعمول به.
                    </p>
                  </section>

                  <section>
                    <h2>4. التعديلات وتوافر الخدمة</h2>
                    <p>
                      نسعى لتوفير الخدمة بأعلى استقرار ممكن، وقد نقوم بتحديث الميزات أو هذه الشروط دورياً مع إشعار المستخدمين بالتغييرات الجوهرية عبر المنصة.
                    </p>
                  </section>
                </div>
              ) : (
                <div className="legal-sections">
                  <section>
                    <h2>1. Eligibility &amp; Account Security</h2>
                    <p>
                      You must be at least 13 years old (or the minimum digital consent age in your jurisdiction) to use Egygram, and at least 18 years old to make payments, run ad campaigns, or request creator payouts. You are responsible for safeguarding your credentials and activity across your account and managed Pages.
                    </p>
                  </section>

                  <section>
                    <h2>2. Content Ownership &amp; Community Rules</h2>
                    <ul>
                      <li>You retain ownership of content you publish on Egygram and grant us a non-exclusive license to host, display, and deliver it within the service.</li>
                      <li>You may not post infringing copyright material, impersonate others, promote financial scams, malware, harassment, or illegal content.</li>
                      <li>Automated scraping, fake engagement, or fraudulent traffic manipulation is strictly prohibited and may result in immediate account suspension.</li>
                    </ul>
                  </section>

                  <section>
                    <h2>3. Virtual Stars, Collectible Gifts &amp; Pages</h2>
                    <p>
                      Egygram Stars (★) and animated 3D gifts are virtual in-app items used to support creators and unlock exclusive channel posts. They are not legal tender and may not be resold outside Egygram. Page and Channel administrators are responsible for content published under their communities.
                    </p>
                  </section>

                  <section>
                    <h2>4. Service Availability &amp; Updates</h2>
                    <p>
                      We strive for high availability and may update features or these Terms from time to time. Continued use after notice constitutes acceptance of updated terms.
                    </p>
                  </section>
                </div>
              )}
            </>
          )}

          {page === 'refund-policy' && (
            <>
              <div className="legal-doc-head">
                <div className="legal-doc-badge">
                  <ShieldCheckIcon size={15} />
                  <span>{isAr ? LAST_UPDATED_AR : LAST_UPDATED_EN}</span>
                </div>
                <h1>
                  {isAr
                    ? 'سياسة شحن النجوم والإعلانات والاسترجاع'
                    : 'Stars Top-Up, Advertising & Refund Policy'}
                </h1>
                <p className="legal-lead">
                  {isAr
                    ? 'توضّح هذه السياسة شروط الشراء داخل التطبيق عبر Apple App Store و Google Play لباقات النجوم وترويج الفيديوهات والمنشورات، وإجراءات الاسترجاع الرسمية.'
                    : 'This policy governs In-App Purchases via Apple App Store and Google Play for virtual Stars and content promotions, along with official store refund procedures.'}
                </p>
              </div>

              {isAr ? (
                <div className="legal-sections">
                  <section>
                    <h2>1. الدفع داخل التطبيق حصراً (App Store &amp; Google Play)</h2>
                    <ul>
                      <li>
                        تتم جميع مشتريات <strong>باقات النجوم (★)</strong> وباقات <strong>ترويج الفيديوهات والمنشورات (Promote)</strong> حصراً داخل تطبيق إيجي غرام على أجهزة iOS و Android عبر{' '}
                        <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>Apple App Store</span> و{' '}
                        <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>Google Play Billing</span>.
                      </li>
                      <li>
                        تُضاف النجوم أو يُفعّل ترويج المنشور/مقطع كليبس تلقائياً فور التحقق السيرفري من إيصال المتجر الرسمي.
                      </li>
                    </ul>
                  </section>

                  <section>
                    <h2>2. سياسة الاسترجاع لباقات النجوم وترويج المحتوى</h2>
                    <ul>
                      <li>
                        تخضع جميع المشتريات الرقمية داخل التطبيق (Consumable In-App Purchases) لسياسات الاسترجاع الرسمية الخاصة بـ <strong>Apple</strong> (لمشتريات iOS) و <strong>Google Play</strong> (لمشتريات Android).
                      </li>
                      <li>
                        لطلب استرجاع عملية تمت عبر <strong>Apple App Store</strong>، يرجى تقديم الطلب مباشرة عبر{' '}
                        <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>reportaproblem.apple.com</span>.
                      </li>
                      <li>
                        لطلب استرجاع عملية تمت عبر <strong>Google Play</strong>، يرجى تقديم الطلب عبر صفحة سجل الطلبات في حسابك على{' '}
                        <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>play.google.com</span>.
                      </li>
                      <li>
                        في حال حدوث خطأ تقني في إضافة الرصيد بعد خصم المبلغ من المتجر، تواصل مع دعمنا فوراً لتسوية الإيصال وإضافة رصيدك.
                      </li>
                    </ul>
                  </section>

                  <section>
                    <h2>3. الترويج السريع (Promote)</h2>
                    <p>
                      عند ترويج فيديو أو منشور عبر التطبيق، يمكنك إيقاف الترويج في أي وقت. العناصر المستهلكة بالفعل من مرات الظهور الموثّقة غير قابلة للاسترجاع.
                    </p>
                  </section>

                  <section>
                    <h2>4. دعم المشتريات</h2>
                    <p>
                      للمساعدة في تتبّع إيصال شراء لم يُضف لرصيدك، أرسل رقم العملية ومعرّف حسابك إلى{' '}
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>billing@egygram.com</span> أو{' '}
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>support@egygram.com</span> وسنرد خلال 24–48 ساعة عمل.
                    </p>
                  </section>
                </div>
              ) : (
                <div className="legal-sections">
                  <section>
                    <h2>1. In-App Purchase Exclusivity (Apple App Store &amp; Google Play)</h2>
                    <ul>
                      <li>
                        All purchases of <strong>Egygram Stars (★)</strong> and <strong>Content Promotion (Promote/Boost)</strong> packages are processed exclusively inside the official Egygram mobile apps via Apple App Store (iOS) and Google Play Billing (Android).
                      </li>
                      <li>
                        Digital Stars and promotional campaigns activate automatically upon server-side receipt verification.
                      </li>
                    </ul>
                  </section>

                  <section>
                    <h2>2. Refund Policy for Consumable In-App Purchases</h2>
                    <ul>
                      <li>
                        All consumable In-App Purchases are governed by the official refund policies of <strong>Apple</strong> (iOS purchases) and <strong>Google Play</strong> (Android purchases).
                      </li>
                      <li>
                        For <strong>Apple App Store</strong> purchases, request a refund directly at <span dir="ltr">reportaproblem.apple.com</span>.
                      </li>
                      <li>
                        For <strong>Google Play</strong> purchases, request a refund through your Google Play Order History at <span dir="ltr">play.google.com</span>.
                      </li>
                      <li>
                        If a verified store transaction failed to credit your Egygram balance due to a technical issue, contact support so we can reconcile your receipt immediately.
                      </li>
                    </ul>
                  </section>

                  <section>
                    <h2>3. Content Promotion (Promote)</h2>
                    <p>
                      You may pause an active promotion at any time. Promotional impressions already delivered are non-refundable.
                    </p>
                  </section>

                  <section>
                    <h2>4. Billing Support</h2>
                    <p>
                      For missing credit reconciliation, email your store transaction ID and account <span dir="ltr">@handle</span> to{' '}
                      <span dir="ltr">billing@egygram.com</span> or <span dir="ltr">support@egygram.com</span>. Our team responds within 24–48 business hours.
                    </p>
                  </section>
                </div>
              )}
            </>
          )}

          {page === 'contact' && (
            <>
              <div className="legal-doc-head">
                <div className="legal-doc-badge">
                  <GlobeIcon size={15} />
                  <span>{isAr ? 'متاح 7 أيام في الأسبوع' : 'Available 7 days a week'}</span>
                </div>
                <h1>{isAr ? 'الدعم الفني والتواصل الرسمي — إيجي غرام' : 'Support & Official Contact — Egygram'}</h1>
                <p className="legal-lead">
                  {isAr
                    ? 'يسعدنا مساعدتك في استفسارات الحسابات، المدفوعات، توثيق الصفحات، البلاغات الأمنية، وطلبات الخصوصية.'
                    : 'Reach our support, billing, trust & safety, or privacy teams for fast assistance.'}
                </p>
              </div>

              <div className="legal-contact-grid">
                <div className="legal-contact-card">
                  <strong>{isAr ? 'الدعم الفني العام والحسابات' : 'General & Account Support'}</strong>
                  <p>{isAr ? 'للمساعدة في تسجيل الدخول، الصفحات، القنوات، أو الإبلاغ عن الأعطال.' : 'Help with sign-in, Pages, Channels, or technical issues.'}</p>
                  <a href="mailto:support@egygram.com" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    support@egygram.com
                  </a>
                </div>

                <div className="legal-contact-card">
                  <strong>{isAr ? 'المشتريات داخل التطبيق (App Store / Google Play)' : 'In-App Purchases & Billing'}</strong>
                  <p>{isAr ? 'للاستفسار عن شحن النجوم، باقات الترويج، أو مطابقة إيصالات المتجر.' : 'Star pack orders, content promotion, and store receipt support.'}</p>
                  <a href="mailto:billing@egygram.com" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    billing@egygram.com
                  </a>
                </div>

                <div className="legal-contact-card">
                  <strong>{isAr ? 'الخصوصية والأمان وحذف البيانات' : 'Privacy, Security & Data Deletion'}</strong>
                  <p>{isAr ? 'لطلبات الخصوصية، الإبلاغ عن ثغرات أمنية، أو حقوق الملكية (DMCA).' : 'Privacy inquiries, security disclosures, or DMCA notices.'}</p>
                  <a href="mailto:privacy@egygram.com" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    privacy@egygram.com
                  </a>
                </div>

                <div className="legal-contact-card">
                  <strong>{isAr ? 'إدارة المنصة والمقر التشغيلي' : 'Platform Operations'}</strong>
                  <p>
                    {isAr
                      ? 'منصة إيجي غرام (Egygram) · القاهرة، جمهورية مصر العربية · متوسط زمن الرد: خلال 24 ساعة عمل.'
                      : 'Egygram Social Platform · Cairo, Egypt · Average response time: within 24 business hours.'}
                  </p>
                  <a href="mailto:ahmed.elgarhy10@gmail.com" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    ahmed.elgarhy10@gmail.com
                  </a>
                </div>
              </div>
            </>
          )}
        </article>
      </div>
    </div>
  );
};
