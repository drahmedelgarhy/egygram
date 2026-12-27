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

const LEGAL_TABS: { id: LegalPageRoute; ar: string; en: string; hash: string }[] = [
  { id: 'privacy', ar: 'سياسة الخصوصية', en: 'Privacy Policy', hash: '#/privacy' },
  { id: 'terms', ar: 'شروط الاستخدام', en: 'Terms of Use', hash: '#/terms' },
  { id: 'refund-policy', ar: 'النجوم والإعلانات والاسترجاع', en: 'Billing & Refunds', hash: '#/refund-policy' },
  { id: 'contact', ar: 'الدعم والتواصل', en: 'Contact & Support', hash: '#/contact' },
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
              href={item.hash}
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
                        <strong>المحتوى والتفاعل:</strong> المنشورات، الصور، الريلز، القصص، الرسائل والمجموعات والقنوات، وحالة التفاعل داخل التطبيق.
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
                    <h2>3. المدفوعات والأمان</h2>
                    <p>
                      تُعالج عمليات شحن النجوم ورصيد الإعلانات حصراً عبر مزوّدي دفع مرخّصين:{' '}
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>PayPal</span> (للدفع بالدولار{' '}
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>USD</span>) و{' '}
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>Kashier</span> (للبطاقات البنكية والمحافظ المصرية بالجنيه{' '}
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>EGP</span>). لا تقوم إيجي غرام بتخزين أرقام بطاقاتك البنكية أو رموز{' '}
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>CVV</span> على خوادمها مطلقاً.
                    </p>
                  </section>

                  <section>
                    <h2>4. حقوقك وحذف الحساب نهائياً</h2>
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
                        <strong>User Content:</strong> Posts, photos, Reels, 24-hour Stories/Notes, channel/group messages, and Pages you create.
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
                    <h2>3. Payment Processing &amp; Security</h2>
                    <p>
                      Stars top-ups and advertising payments are processed securely by PayPal (USD) and Kashier (EGP cards, Meeza, and Egyptian mobile wallets). Egygram never stores raw card numbers or CVV codes. All database tables are protected with PostgreSQL Row-Level Security (RLS).
                    </p>
                  </section>

                  <section>
                    <h2>4. Your Rights &amp; Permanent Account Deletion</h2>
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
                    ? 'توضّح هذه السياسة شروط الدفع الإلكتروني عبر PayPal و Kashier، وحالات الاسترداد المؤهلة للنجوم الرقمية وحملات الإعلانات.'
                    : 'This policy governs electronic payments via PayPal and Kashier, currency conversion, and refund eligibility for virtual Stars and ad campaigns.'}
                </p>
              </div>

              {isAr ? (
                <div className="legal-sections">
                  <section>
                    <h2>1. التسعير وبوابات الدفع المعتمدة</h2>
                    <ul>
                      <li>
                        تُعرض باقات النجوم وميزانيات الإعلانات بالدولار الأمريكي (<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>USD</span>) عبر{' '}
                        <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>PayPal</span>، أو ما يعادلها بالجنيه المصري (<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>EGP</span>) عبر{' '}
                        <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>Kashier</span> وفق سعر الصرف المحدّث على المنصة لحظة إنشاء الطلب.
                      </li>
                      <li>
                        تُضاف النجوم أو رصيد الحملة فور تأكيد السيرفر لإتمام العملية بنجاح من بوابة الدفع.
                      </li>
                    </ul>
                  </section>

                  <section>
                    <h2>2. سياسة الاسترجاع لباقات النجوم (★)</h2>
                    <ul>
                      <li>
                        بسبب الطبيعة الفورية والرقمية لـ <strong>نجوم إيجي غرام</strong>، فإن النجوم التي تم استخدامها بالفعل لإرسال هدايا أو فتح محتوى حصري <strong>غير قابلة للاسترجاع</strong>.
                      </li>
                      <li>
                        <strong>الحالات المؤهلة للاسترداد الكامل خلال 7 أيام:</strong> الخصم المكرر بالخطأ، أو فشل إضافة الرصيد لمحفظتك بعد خصم المبلغ، أو عمليات الدفع غير المصرح بها بعد التحقق منها.
                      </li>
                      <li>
                        للرصيد غير المستخدم إطلاقاً من باقة نُفّذت عن طريق الخطأ، يمكنك تقديم طلب مراجعة خلال <strong>48 ساعة</strong> من وقت الشراء قبل إنفاق أي جزء من الباقة.
                      </li>
                    </ul>
                  </section>

                  <section>
                    <h2>3. سياسة الحملات الإعلانية</h2>
                    <p>
                      يمكن للمُعلن إيقاف حملته الإعلانية مؤقتاً في أي وقت من <strong>مدير الإعلانات</strong>. المبالغ المنفقة فعلياً على مرات الظهور أو النقرات الموثّقة غير قابلة للاسترجاع، بينما يمكن استرداد الرصيد غير المنفق من الميزانية عند إغلاق الحملة وتقديم طلب دعم مالي، خلال <strong>5 إلى 10 أيام عمل</strong> إلى نفس وسيلة الدفع الأصلية.
                    </p>
                  </section>

                  <section>
                    <h2>4. كيفية تقديم طلب استرداد</h2>
                    <p>
                      أرسل رقم الطلب (<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>Order ID</span>) ومعرّف حسابك وسبب الطلب إلى{' '}
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>billing@egygram.com</span> أو{' '}
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>support@egygram.com</span> وسيرد فريقنا المالي خلال 24–48 ساعة عمل.
                    </p>
                  </section>
                </div>
              ) : (
                <div className="legal-sections">
                  <section>
                    <h2>1. Pricing &amp; Supported Payment Gateways</h2>
                    <ul>
                      <li>
                        Star packs and ad credits are billed in USD via PayPal or in EGP via Kashier using the live platform exchange rate locked at checkout creation.
                      </li>
                      <li>
                        Digital credits are delivered immediately after server-side confirmation from the payment provider.
                      </li>
                    </ul>
                  </section>

                  <section>
                    <h2>2. Virtual Stars Refund Policy</h2>
                    <ul>
                      <li>
                        Because virtual Stars are delivered digitally and instantaneously, Stars already spent on gifts or locked channel posts are <strong>non-refundable</strong>.
                      </li>
                      <li>
                        <strong>Full Refund Eligibility (within 7 days):</strong> Duplicate charges, failed credit delivery after payment capture, or verified unauthorized transactions.
                      </li>
                      <li>
                        Accidental purchases of completely unused Star packs may be reviewed for refund if requested within <strong>48 hours</strong> of purchase.
                      </li>
                    </ul>
                  </section>

                  <section>
                    <h2>3. Advertising Credits &amp; Campaigns</h2>
                    <p>
                      Advertisers may pause active campaigns at any time from Ads Manager. Spend already delivered for verified impressions or actions is non-refundable. Unused remaining ad balance may be refunded back to the original payment method within <strong>5–10 business days</strong> upon request.
                    </p>
                  </section>

                  <section>
                    <h2>4. Requesting a Refund</h2>
                    <p>
                      Email your Order ID, account <span dir="ltr">@handle</span>, and request details to{' '}
                      <span dir="ltr">billing@egygram.com</span> or <span dir="ltr">support@egygram.com</span>. Our billing team responds within 24–48 business hours.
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
                  <strong>{isAr ? 'المدفوعات والاسترجاع (PayPal / Kashier)' : 'Billing & Refunds'}</strong>
                  <p>{isAr ? 'للاستفسار عن شحن النجوم، فواتير الإعلانات، أو طلبات الاسترداد والسحب.' : 'Star pack orders, ad invoices, refunds, and KYC payouts.'}</p>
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
