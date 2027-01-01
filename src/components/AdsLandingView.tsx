import React, { useState } from 'react';
import { EgygramLockup } from './BrandLogo';
import type { LegalPageRoute } from './LegalPagesView';
import {
  ChartBarIcon,
  CheckCircleIcon,
  GlobeIcon,
  LockIcon,
  MegaphoneIcon,
  ShieldCheckIcon,
  TargetIcon,
  UsersIcon,
  WalletIcon,
} from './Icons';

const CURRENT_YEAR = new Date().getFullYear();

interface AdsLandingViewProps {
  isAuthenticated: boolean;
  onOpenAdsManager: () => void;
  onBackToSocial: () => void;
  onOpenLegalPage?: (page: LegalPageRoute) => void;
}

export const AdsLandingView: React.FC<AdsLandingViewProps> = ({
  isAuthenticated,
  onOpenAdsManager,
  onBackToSocial,
  onOpenLegalPage,
}) => {
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const isAr = lang === 'ar';

  const features = isAr
    ? [
        {
          icon: <TargetIcon size={20} />,
          title: 'استهداف جغرافي وديموغرافي يحترم الخصوصية',
          desc: 'استهدف عملاءك حسب الدولة والمحافظة والمدينة ونوع الجهاز والاهتمامات والفئة العمرية (+18) مع تقدير حي للجمهور المؤهل.',
        },
        {
          icon: <MegaphoneIcon size={20} />,
          title: 'توزيع متعدد المواضع بنظام مزاد عادل',
          desc: 'اعرض إعلانات الصور والفيديو والكاروسيل في الخلاصة الرئيسية، القصص، كليبس (Clips 9:16)، الاستكشاف، والقنوات والمجموعات العامة.',
        },
        {
          icon: <WalletIcon size={20} />,
          title: 'محفظة إعلانية بنظام ضمان الميزانية (Escrow)',
          desc: 'اشحن بالجنيه المصري أو الدولار عبر البطاقات البنكية والمحافظ الذكية (Kashier) أو PayPal داخل المنصة مباشرة، واحجز ميزانية كل حملة مع استرداد فوري لأي رصيد غير مستهلك عند الإيقاف.',
        },
        {
          icon: <ChartBarIcon size={20} />,
          title: 'Egygram Pixel وقياس التحويلات الفعلي',
          desc: 'اربط متجرك أو موقعك بكود pixel.js الرسمي لتتبع المبيعات والعملاء المحتملين وحساب CPA وROAS بنافذة إسناد egclid موثّقة.',
        },
        {
          icon: <UsersIcon size={20} />,
          title: 'حسابات متعددة وصلاحيات فرق العمل والوكالات',
          desc: 'أنشئ حتى 10 حسابات إعلانية مستقلة مع أدوار محددة خادمياً (Owner / Admin / Advertiser / Analyst) وسجل تدقيق كامل.',
        },
        {
          icon: <ShieldCheckIcon size={20} />,
          title: 'حماية من الزيارات غير الصالحة ومراجعة سياسات',
          desc: 'كل ظهور ونقرة يُوثّق برمز تسليم مشفّر على الخادم مع تصفية البوتات وحدود تكرار العرض لكل مستخدم.',
        },
      ]
    : [
        {
          icon: <TargetIcon size={20} />,
          title: 'Privacy-First Geo & Demographic Targeting',
          desc: 'Reach audiences by country, governorate/city, device, interests, and 18+ demographics backed by real-time consented audience sizing.',
        },
        {
          icon: <MegaphoneIcon size={20} />,
          title: 'Multi-Placement Auction Delivery',
          desc: 'Deliver Single Image, Video, and Carousel creatives across Home Feed, Stories, 9:16 Clips, Explore, Public Channels, and Groups.',
        },
        {
          icon: <WalletIcon size={20} />,
          title: 'Escrow-Protected Prepaid Ad Wallet',
          desc: 'Fund in EGP or USD via inline Visa, Mastercard, Meeza, Smart Wallets (Kashier), and PayPal Business. Campaign budgets are held in escrow and unspent funds refund instantly on stop.',
        },
        {
          icon: <ChartBarIcon size={20} />,
          title: 'Egygram Pixel & Verified Attribution',
          desc: 'Install pixel.js to measure PageView, Lead, AddToCart, and Purchase conversions with event_id deduplication and 7-day click egclid attribution.',
        },
        {
          icon: <UsersIcon size={20} />,
          title: 'Multi-Account & Agency Team RBAC',
          desc: 'Manage up to 10 isolated ad accounts per user with server-enforced Owner, Admin, Advertiser, and Analyst roles plus immutable audit logs.',
        },
        {
          icon: <ShieldCheckIcon size={20} />,
          title: 'Invalid-Traffic Filtering & Policy Governance',
          desc: 'Every billable impression and click requires a single-use cryptographic server delivery token, wall-clock dwell verification, and frequency caps.',
        },
      ];

  const steps = isAr
    ? [
        { num: '01', title: 'إعداد الحساب الإعلاني', sub: 'أدخل بيانات نشاطك التجاري والعملة (EGP / USD) والرقم الضريبي.' },
        { num: '02', title: 'شحن المحفظة الإعلانية', sub: 'اشحن الرصيد أو جرّب بيئة الاختبار المعزولة (Sandbox) مع فواتير ضريبية فورية.' },
        { num: '03', title: 'بناء الحملة والمواضع', sub: 'حدد الهدف والجمهور والميزانية وارفع تصميمات الإعلان مع معاينة حية.' },
        { num: '04', title: 'المراجعة والقياس اللحظي', sub: 'بعد الاعتماد يبدأ التوزيع الفعلي وتظهر النتائج والإنفاق وROAS لحظياً.' },
      ]
    : [
        { num: '01', title: 'Configure Ad Account', sub: 'Set business profile, native currency (EGP / USD), timezone, and tax ID.' },
        { num: '02', title: 'Fund Ad Wallet', sub: 'Top up prepaid credit or test end-to-end in isolated Sandbox mode with VAT invoices.' },
        { num: '03', title: 'Build Campaign -> Ad Set -> Ad', sub: 'Select objective, audience exclusions, frequency caps, and multi-placement creatives.' },
        { num: '04', title: 'Review, Deliver & Measure', sub: 'Once approved, ads enter live auction delivery with real-time CPA/ROAS reporting.' },
      ];

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      style={{
        minHeight: '100vh',
        background: '#0B1220',
        color: '#F8FAFC',
        fontFamily: isAr ? "'Cairo', var(--font-fb)" : "'Inter', 'Cairo', sans-serif",
      }}
    >
      {/* Top Navigation */}
      <header
        style={{
          borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
          background: 'rgba(11, 18, 32, 0.94)',
          position: 'sticky',
          top: 0,
          zIndex: 30,
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            padding: '14px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              type="button"
              onClick={onBackToSocial}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
                display: 'inline-flex',
                alignItems: 'center',
              }}
            >
              <EgygramLockup size="sm" theme="dark" />
            </button>
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                padding: '3px 10px',
                borderRadius: 6,
                background: 'rgba(24, 119, 242, 0.18)',
                color: '#60A5FA',
                border: '1px solid rgba(24, 119, 242, 0.35)',
              }}
            >
              {isAr ? 'منصة الأعمال والإعلانات' : 'Business & Ads Platform'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setLang(isAr ? 'en' : 'ar')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 12px',
                borderRadius: 8,
                border: '1px solid rgba(148, 163, 184, 0.25)',
                background: '#111827',
                color: '#E2E8F0',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <GlobeIcon size={14} />
              <span>{isAr ? 'English (LTR)' : 'العربية (RTL)'}</span>
            </button>

            <button
              type="button"
              onClick={onBackToSocial}
              style={{
                padding: '7px 14px',
                borderRadius: 8,
                border: '1px solid rgba(148, 163, 184, 0.25)',
                background: 'transparent',
                color: '#CBD5E1',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {isAr ? 'العودة إلى إيجي غرام' : 'Back to Egygram'}
            </button>

            <button
              type="button"
              onClick={onOpenAdsManager}
              style={{
                padding: '8px 18px',
                borderRadius: 8,
                border: '1px solid #1877F2',
                background: '#1877F2',
                color: '#FFFFFF',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {isAuthenticated
                ? isAr
                  ? 'فتح مدير الإعلانات'
                  : 'Open Ads Manager'
                : isAr
                  ? 'تسجيل الدخول لمدير الإعلانات'
                  : 'Sign In to Ads Manager'}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section style={{ maxWidth: 1200, margin: '0 auto', padding: '56px 20px 44px' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: 32,
            alignItems: 'center',
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '5px 12px',
                borderRadius: 6,
                background: '#111827',
                border: '1px solid rgba(148, 163, 184, 0.2)',
                color: '#93C5FD',
                fontSize: 12,
                fontWeight: 700,
                marginBottom: 16,
              }}
            >
              <LockIcon size={13} />
              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                adsmanager.egygram.com
              </span>
            </div>

            <h1
              style={{
                fontSize: 'clamp(28px, 4vw, 42px)',
                fontWeight: 800,
                lineHeight: 1.25,
                margin: '0 0 16px',
                color: '#FFFFFF',
              }}
            >
              {isAr
                ? 'نمِّ أعمالك عبر حملات إعلانية قابلة للقياس المالي الدقيق على إيجي غرام'
                : 'Grow Your Business with Measurable, Escrow-Backed Campaigns on Egygram'}
            </h1>

            <p
              style={{
                fontSize: 16,
                lineHeight: 1.7,
                color: '#94A3B8',
                margin: '0 0 26px',
              }}
            >
              {isAr
                ? 'منصة إعلانية متكاملة بهيكل ثلاثي المستويات (حملة ← مجموعة إعلانية ← إعلان)، استهداف جغرافي وديموغرافي يحترم موافقة المستخدم، بكسل تتبع التحويلات (Egygram Pixel)، ومحاسبة شفافة بالجنيه المصري أو الدولار.'
                : 'Full 3-tier campaign hierarchy (Campaign -> Ad Set -> Ad), consented demographic and regional targeting, first-party Egygram Pixel conversion attribution, and transparent EGP/USD escrow billing.'}
            </p>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={onOpenAdsManager}
                style={{
                  padding: '12px 24px',
                  borderRadius: 8,
                  border: '1px solid #1877F2',
                  background: '#1877F2',
                  color: '#FFFFFF',
                  fontSize: 14.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {isAr ? 'الدخول إلى مدير الإعلانات' : 'Launch Ads Manager'}
              </button>

              <a
                href="#pixel-sdk"
                style={{
                  padding: '12px 20px',
                  borderRadius: 8,
                  border: '1px solid rgba(148, 163, 184, 0.28)',
                  background: '#111827',
                  color: '#E2E8F0',
                  fontSize: 14,
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                {isAr ? 'توثيق Egygram Pixel' : 'Egygram Pixel SDK'}
              </a>
            </div>
          </div>

          {/* Clean Executive Architecture Card (No Fake Metrics!) */}
          <div
            style={{
              background: '#111827',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              borderRadius: 14,
              padding: 24,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 15, color: '#F8FAFC' }}>
                {isAr ? 'قدرات المنصة الإعلانية المعتمدة' : 'Platform Capabilities'}
              </strong>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: 999,
                  background: 'rgba(16, 185, 129, 0.14)',
                  color: '#34D399',
                }}
              >
                {isAr ? 'جاهز للمعلنين' : 'Enterprise Architecture'}
              </span>
            </div>

            {[
              isAr
                ? '6 مواضع عرض حية: الخلاصة، القصص، كليبس (Clips)، الاستكشاف، القنوات، المجموعات'
                : '6 Live Placements: Feed, Stories, Clips, Explore, Channels & Groups',
              isAr
                ? 'عملتان معتمدتان للحسابات: الجنيه المصري (EGP) والدولار الأمريكي (USD)'
                : 'Dual Native Account Currencies: Egyptian Pound (EGP) & US Dollar (USD)',
              isAr
                ? 'استرداد فوري للميزانية غير المستهلكة عند إيقاف أو إنهاء أي حملة'
                : 'Instant Unspent Escrow Refund when stopping or completing any campaign',
              isAr
                ? '4 مستويات صلاحيات للفرق والوكالات: Owner · Admin · Advertiser · Analyst'
                : '4 Server-Enforced Team Roles: Owner · Admin · Advertiser · Analyst',
              isAr
                ? 'دعم كامل للواجهة بالعربية (RTL) والإنجليزية (LTR) وتصدير التقارير CSV'
                : 'Full Arabic (RTL) & English (LTR) Workspace + CSV Report Export',
            ].map((line, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                  fontSize: 13.5,
                  color: '#CBD5E1',
                  lineHeight: 1.5,
                }}
              >
                <span style={{ color: '#1877F2', marginTop: 2, flexShrink: 0 }}>
                  <CheckCircleIcon size={16} />
                </span>
                <span>{line}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6 Core Capabilities Grid */}
      <section
        style={{
          background: '#0F172A',
          borderTop: '1px solid rgba(148, 163, 184, 0.14)',
          borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
          padding: '48px 20px',
        }}
      >
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <h2 style={{ fontSize: 24, fontWeight: 800, margin: '0 0 24px', color: '#FFFFFF' }}>
            {isAr ? 'بنية إعلانية مصممة للشفافية والأداء' : 'Built for Transparency, Control & ROAS'}
          </h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 18,
            }}
          >
            {features.map((f, idx) => (
              <div
                key={idx}
                style={{
                  background: '#111827',
                  border: '1px solid rgba(148, 163, 184, 0.18)',
                  borderRadius: 12,
                  padding: 20,
                }}
              >
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 8,
                    background: 'rgba(24, 119, 242, 0.15)',
                    color: '#60A5FA',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 12,
                  }}
                >
                  {f.icon}
                </div>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px', color: '#F8FAFC' }}>
                  {f.title}
                </h3>
                <p style={{ fontSize: 13.5, lineHeight: 1.65, color: '#94A3B8', margin: 0 }}>
                  {f.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4-Step Advertiser Journey + Pixel SDK Snippet */}
      <section id="pixel-sdk" style={{ maxWidth: 1200, margin: '0 auto', padding: '48px 20px' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 28,
          }}
        >
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 18px' }}>
              {isAr ? 'رحلة المعلن من التسجيل حتى قياس العائد' : 'End-to-End Advertiser Workflow'}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {steps.map((s) => (
                <div
                  key={s.num}
                  style={{
                    display: 'flex',
                    gap: 14,
                    padding: 16,
                    borderRadius: 10,
                    background: '#111827',
                    border: '1px solid rgba(148, 163, 184, 0.16)',
                  }}
                >
                  <span
                    dir="ltr"
                    style={{
                      fontWeight: 800,
                      fontSize: 15,
                      color: '#1877F2',
                      unicodeBidi: 'isolate',
                    }}
                  >
                    {s.num}
                  </span>
                  <div>
                    <strong style={{ fontSize: 14.5, display: 'block', marginBottom: 4 }}>
                      {s.title}
                    </strong>
                    <span style={{ fontSize: 13, color: '#94A3B8' }}>{s.sub}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              background: '#111827',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              borderRadius: 12,
              padding: 22,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <div>
              <strong style={{ fontSize: 16, display: 'block', marginBottom: 6 }}>
                {isAr ? 'تركيب Egygram Pixel في أقل من دقيقة' : '1-Minute Egygram Pixel Installation'}
              </strong>
              <p style={{ fontSize: 13, color: '#94A3B8', margin: '0 0 14px', lineHeight: 1.6 }}>
                {isAr
                  ? 'يلتقط معرّف النقر egclid تلقائياً، يدعم إدارة موافقة الزوار (Consent)، ويمنع تكرار التحويلات عبر event_id:'
                  : 'Automatically captures egclid click tokens, enforces visitor consent, and deduplicates events via event_id:'}
              </p>
              <pre
                dir="ltr"
                style={{
                  background: '#0B1220',
                  border: '1px solid rgba(148, 163, 184, 0.18)',
                  borderRadius: 8,
                  padding: 14,
                  fontSize: 12,
                  lineHeight: 1.55,
                  color: '#E2E8F0',
                  overflowX: 'auto',
                  margin: 0,
                }}
              >{`<script async src="https://egygram.com/pixel.js"></script>
<script>
  window.egygramPixel = window.egygramPixel || function(){
    (window.egygramPixel.q = window.egygramPixel.q || []).push(arguments);
  };
  egygramPixel('init', 'EGY-PX-XXXXXXXX');
  egygramPixel('track', 'PageView');
  egygramPixel('track', 'Purchase', {
    value: 1250.00,
    currency: 'EGP',
    event_id: 'ord_2026_104'
  });
</script>`}</pre>
            </div>

            <button
              type="button"
              onClick={onOpenAdsManager}
              style={{
                width: '100%',
                padding: '12px 18px',
                borderRadius: 8,
                border: '1px solid #1877F2',
                background: '#1877F2',
                color: '#FFFFFF',
                fontSize: 14,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {isAr ? 'إنشاء حساب إعلاني والبدء الآن' : 'Create Ad Account & Get Started'}
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        style={{
          borderTop: '1px solid rgba(148, 163, 184, 0.16)',
          padding: '22px 20px',
          textAlign: 'center',
          fontSize: 12.5,
          color: '#64748B',
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <span>© {CURRENT_YEAR} Egygram Ads Platform · Cairo & Global</span>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <a
              href="/privacy"
              style={{ color: '#94A3B8', textDecoration: 'none' }}
              onClick={(e) => {
                if (!onOpenLegalPage) return;
                e.preventDefault();
                onOpenLegalPage('privacy');
              }}
            >
              {isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}
            </a>
            <a
              href="/terms"
              style={{ color: '#94A3B8', textDecoration: 'none' }}
              onClick={(e) => {
                if (!onOpenLegalPage) return;
                e.preventDefault();
                onOpenLegalPage('terms');
              }}
            >
              {isAr ? 'شروط الإعلان' : 'Advertising Terms'}
            </a>
            <a
              href="/refund-policy"
              style={{ color: '#94A3B8', textDecoration: 'none' }}
              onClick={(e) => {
                if (!onOpenLegalPage) return;
                e.preventDefault();
                onOpenLegalPage('refund-policy');
              }}
            >
              {isAr ? 'سياسة الفوترة والاسترداد' : 'Billing & Refund Policy'}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
