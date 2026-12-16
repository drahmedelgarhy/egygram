import React, { useMemo, useState } from 'react';
import { MEDIA } from '../data/media';
import type { AdCampaign, AdLeadItem, AdObjective, Identity } from '../types/social';
import {
  CheckCircleIcon,
  DownloadIcon,
  EyeIcon,
  MegaphoneIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TargetIcon,
  UploadIcon,
  VerifiedBadge,
} from './Icons';

export interface SmartCampaignLaunchPayload
  extends Omit<AdCampaign, 'id' | 'spentUsd' | 'humanViews' | 'blockedBots' | 'status' | 'createdAt'> {
  campaignGoal: AdObjective;
  budgetType: 'daily' | 'lifetime';
  bidStrategy: 'auto_lowest_cost' | 'cost_cap' | 'bid_cap';
  targetCountries: string[];
  ageRange: string;
  genderTarget: 'all' | 'male' | 'female';
  deviceTarget: 'all' | 'mobile' | 'desktop';
  placements: string[];
  destinationUrl: string;
  appStoreUrl: string;
  leadFormTitle: string;
}

interface AdsManagerViewProps {
  campaigns: AdCampaign[];
  identities: Identity[];
  activeIdentity: Identity;
  starsBalance: number;
  viewerUsd: number;
  adLeads?: AdLeadItem[];
  onToggleCampaignStatus: (campaignId: string) => void;
  onLaunchCampaign: (payload: SmartCampaignLaunchPayload) => void;
  onOpenWallet: () => void;
  onUploadCreative?: (file: File) => Promise<string | null>;
}

const IMAGE_PRESETS = [
  { label: 'صورة القهوة المختصة', url: MEDIA.postCoffee },
  { label: 'صورة مكتب التصميم', url: MEDIA.postDesk },
  { label: 'صورة غروب النيل', url: MEDIA.postNile },
  { label: 'صورة الساحل الشمالي', url: MEDIA.reelCoast },
];

const OBJECTIVE_CARDS: {
  id: AdObjective;
  title: string;
  subtitle: string;
  ctaDefault: string;
  estLabel: string;
}[] = [
  {
    id: 'conversions',
    title: 'المبيعات والتحويلات',
    subtitle: 'زيادة الشراء المباشر من متجرك أو موقعك',
    ctaDefault: 'اشترِ الآن',
    estLabel: 'تحويل متوقع',
  },
  {
    id: 'traffic',
    title: 'زيارات الموقع',
    subtitle: 'جلب زوار مهتمين إلى صفحات الهبوط والعروض',
    ctaDefault: 'زيارة الموقع',
    estLabel: 'نقرة متوقعة',
  },
  {
    id: 'messages',
    title: 'الرسائل والمحادثات',
    subtitle: 'فتح محادثات مباشرة عبر رسائل إيجي غرام أو واتساب',
    ctaDefault: 'أرسل رسالة',
    estLabel: 'محادثة متوقعة',
  },
  {
    id: 'leads',
    title: 'تجميع العملاء (Leads)',
    subtitle: 'نموذج تسجيل فوري داخل الإعلان دون مغادرة التطبيق',
    ctaDefault: 'سجّل الآن',
    estLabel: 'عميل محتمل (Lead)',
  },
  {
    id: 'app_installs',
    title: 'تثبيت التطبيقات',
    subtitle: 'توجيه مباشر إلى Google Play و App Store',
    ctaDefault: 'ثبّت التطبيق',
    estLabel: 'تثبيت متوقع',
  },
  {
    id: 'awareness',
    title: 'الانتشار والوصول (Reels)',
    subtitle: 'أقصى انتشار للعلامة التجارية والفيديو العمودي',
    ctaDefault: 'اكتشف المزيد',
    estLabel: 'مشاهدة موثّقة',
  },
];

const COUNTRY_CHIPS = [
  { code: 'EG', label: 'مصر' },
  { code: 'SA', label: 'السعودية' },
  { code: 'AE', label: 'الإمارات' },
  { code: 'KW', label: 'الكويت' },
  { code: 'QA', label: 'قطر' },
  { code: 'JO', label: 'الأردن' },
  { code: 'MA', label: 'المغرب' },
];

const PLACEMENT_OPTIONS = [
  { id: 'feed', label: 'الخلاصة الرئيسية (Feed)' },
  { id: 'reels', label: 'فيديوهات الريلز 9:16' },
  { id: 'explore', label: 'شبكة الاستكشاف والبحث' },
  { id: 'channels', label: 'قنوات البث والمجتمعات' },
];

function sanitizeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export const AdsManagerView: React.FC<AdsManagerViewProps> = ({
  campaigns,
  identities,
  activeIdentity,
  starsBalance,
  viewerUsd,
  adLeads = [],
  onToggleCampaignStatus,
  onLaunchCampaign,
  onOpenWallet,
  onUploadCreative,
}) => {
  const [subTab, setSubTab] = useState<'builder' | 'campaigns' | 'leads'>('builder');
  const [uploadingCreative, setUploadingCreative] = useState(false);

  const [advertiserId, setAdvertiserId] = useState(
    identities.find((i) => i.kind === 'page')?.id || activeIdentity.id
  );
  const [campaignGoal, setCampaignGoal] = useState<AdObjective>('leads');
  const [title, setTitle] = useState('');
  const [adText, setAdText] = useState('');
  const [brandDomain, setBrandDomain] = useState('egygram.brand');
  const [destinationUrl, setDestinationUrl] = useState('https://egygram.com');
  const [appStoreUrl, setAppStoreUrl] = useState('https://play.google.com/store');
  const [leadFormTitle, setLeadFormTitle] = useState('سجّل بياناتك للتواصل الفوري والحصول على العرض');
  const [ctaLabel, setCtaLabel] = useState('سجّل الآن');

  const [budgetType, setBudgetType] = useState<'daily' | 'lifetime'>('lifetime');
  const [bidStrategy, setBidStrategy] = useState<'auto_lowest_cost' | 'cost_cap' | 'bid_cap'>('auto_lowest_cost');
  const [budgetUsd, setBudgetUsd] = useState(120);

  const [targetCountries, setTargetCountries] = useState<string[]>(['EG', 'SA', 'AE']);
  const [ageRange, setAgeRange] = useState('18-45');
  const [genderTarget, setGenderTarget] = useState<'all' | 'male' | 'female'>('all');
  const [deviceTarget, setDeviceTarget] = useState<'all' | 'mobile' | 'desktop'>('all');
  const [audienceInterest, setAudienceInterest] = useState('التقنية وريادة الأعمال والتسوق');
  const [placements, setPlacements] = useState<string[]>(['feed', 'reels', 'channels']);
  const [previewImage, setPreviewImage] = useState(MEDIA.postDesk);

  const selectedAdvertiser = identities.find((i) => i.id === advertiserId) || activeIdentity;
  const activeGoalCard = OBJECTIVE_CARDS.find((c) => c.id === campaignGoal) || OBJECTIVE_CARDS[0];

  const estHumanImpressions = Math.round(budgetUsd * 1000);
  const estPrimaryOutcome = useMemo(() => {
    switch (campaignGoal) {
      case 'leads':
        return Math.max(12, Math.round(budgetUsd / 1.5));
      case 'app_installs':
        return Math.max(20, Math.round(budgetUsd / 0.75));
      case 'conversions':
        return Math.max(8, Math.round(budgetUsd / 2.2));
      case 'messages':
        return Math.max(25, Math.round(budgetUsd / 0.6));
      case 'traffic':
        return Math.max(80, Math.round(budgetUsd / 0.08));
      default:
        return estHumanImpressions;
    }
  }, [campaignGoal, budgetUsd, estHumanImpressions]);

  const totalHumanViews = campaigns.reduce((acc, c) => acc + c.humanViews, 0);
  const totalBlockedBots = campaigns.reduce((acc, c) => acc + c.blockedBots, 0);
  const totalLeads =
    adLeads.length || campaigns.reduce((acc, c) => acc + (c.leadsCount || 0), 0);
  const activeCount = campaigns.filter((c) => c.status === 'active').length;

  const handleSelectGoal = (goalId: AdObjective) => {
    setCampaignGoal(goalId);
    const meta = OBJECTIVE_CARDS.find((g) => g.id === goalId);
    if (meta) setCtaLabel(meta.ctaDefault);
  };

  const toggleCountry = (code: string) => {
    setTargetCountries((prev) =>
      prev.includes(code)
        ? prev.length > 1
          ? prev.filter((c) => c !== code)
          : prev
        : [...prev, code]
    );
  };

  const togglePlacement = (id: string) => {
    setPlacements((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((p) => p !== id)
          : prev
        : [...prev, id]
    );
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (onUploadCreative) {
      setUploadingCreative(true);
      const url = await onUploadCreative(file);
      setUploadingCreative(false);
      if (url) setPreviewImage(url);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPreviewImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitCampaign = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !adText.trim()) return;

    const primaryPlacement: 'feed' | 'reels' | 'channels' = placements.includes('reels') && !placements.includes('feed')
      ? 'reels'
      : placements.includes('channels') && !placements.includes('feed')
        ? 'channels'
        : 'feed';

    const locationLabel = COUNTRY_CHIPS.filter((c) => targetCountries.includes(c.code))
      .map((c) => c.label)
      .join('، ');

    onLaunchCampaign({
      advertiserId: selectedAdvertiser.id,
      advertiserName: selectedAdvertiser.name,
      advertiserHandle: selectedAdvertiser.handle,
      advertiserAvatar: selectedAdvertiser.avatar,
      title: title.trim(),
      adText: adText.trim(),
      image: previewImage,
      brandDomain: brandDomain.trim() || 'egygram.brand',
      ctaLabel: ctaLabel.trim() || activeGoalCard.ctaDefault,
      objective: campaignGoal,
      campaignGoal,
      budgetType,
      bidStrategy,
      audienceLocation: locationLabel || 'مصر والخليج',
      targetCountries,
      ageRange,
      genderTarget,
      deviceTarget,
      audienceInterest: audienceInterest.trim(),
      placement: primaryPlacement,
      placements,
      destinationUrl: destinationUrl.trim(),
      appStoreUrl: appStoreUrl.trim(),
      leadFormTitle: leadFormTitle.trim(),
      budgetUsd,
      viewerRewardUsd: 0.00005,
    });

    setTitle('');
    setAdText('');
    setSubTab('campaigns');
  };

  const handleExportLeadsCsv = () => {
    const header = ['Lead ID', 'Campaign', 'Name', 'Phone', 'Email', 'Note', 'Status', 'Created'];
    const rows = adLeads.map((l) => [
      l.id,
      l.campaignTitle,
      l.leadName,
      l.leadPhone,
      l.leadEmail,
      l.leadNote,
      l.status,
      l.createdAt,
    ]);
    const csvContent =
      '\uFEFF' +
      [header, ...rows].map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `egygram-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Top Executive Header */}
      <div className="metric-card" style={{ padding: '16px 18px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <MegaphoneIcon size={24} />
            <div>
              <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>
                مدير الحملات الذكي — Egygram Smart Ads
              </h1>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                إعلانات 6 أهداف متكاملة مع استهداف دقيق، نماذج Leads فورية، وحماية Anti-Bot في الوقت الفعلي
              </div>
            </div>
          </div>

          <button type="button" className="btn-secondary" onClick={onOpenWallet}>
            المحفظة:{' '}
            <span dir="ltr" style={{ unicodeBidi: 'isolate', fontWeight: 700 }}>
              {starsBalance.toLocaleString('en-US')} ★
            </span>
            {' · '}
            <span dir="ltr" style={{ unicodeBidi: 'isolate', color: 'var(--accent-green)' }}>
              ${viewerUsd < 0.01 && viewerUsd > 0 ? viewerUsd.toFixed(5).replace(/0+$/, '') : viewerUsd.toFixed(2)}
            </span>
          </button>
        </div>

        <div className="ads-summary-grid">
          <div className="ads-kpi-tile">
            <span>الحملات النشطة</span>
            <strong className="tabular-nums">{activeCount}</strong>
          </div>
          <div className="ads-kpi-tile">
            <span>مشاهدات بشرية موثّقة</span>
            <strong className="tabular-nums">{totalHumanViews.toLocaleString('en-US')}</strong>
          </div>
          <div className="ads-kpi-tile">
            <span>عملاء محتملين (Leads)</span>
            <strong className="tabular-nums" style={{ color: 'var(--accent-blue)' }}>
              {totalLeads.toLocaleString('en-US')}
            </strong>
          </div>
          <div className="ads-kpi-tile">
            <span>زيارات وبوتات محظورة</span>
            <strong className="tabular-nums" style={{ color: 'var(--accent-green)' }}>
              {totalBlockedBots.toLocaleString('en-US')}
            </strong>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`mood-chip ${subTab === 'builder' ? 'is-active' : ''}`}
            onClick={() => setSubTab('builder')}
          >
            + إطلاق حملة ذكية جديدة
          </button>
          <button
            type="button"
            className={`mood-chip ${subTab === 'campaigns' ? 'is-active' : ''}`}
            onClick={() => setSubTab('campaigns')}
          >
            حملاتي ({campaigns.length})
          </button>
          <button
            type="button"
            className={`mood-chip ${subTab === 'leads' ? 'is-active' : ''}`}
            onClick={() => setSubTab('leads')}
          >
            صندوق العملاء Leads ({adLeads.length})
          </button>
        </div>
      </div>

      {/* Campaign Builder Tab */}
      {subTab === 'builder' && (
        <div className="ads-builder-grid">
          <form className="metric-card" onSubmit={handleSubmitCampaign}>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 7 }}>
              <TargetIcon size={18} />
              <span>1. اختر هدف الحملة التسويقي</span>
            </div>

            <div className="ads-v3-objectives-grid">
              {OBJECTIVE_CARDS.map((goal) => {
                const selected = campaignGoal === goal.id;
                return (
                  <button
                    type="button"
                    key={goal.id}
                    className={`ads-objective-card ${selected ? 'is-selected' : ''}`}
                    onClick={() => handleSelectGoal(goal.id)}
                  >
                    <div className="ads-objective-title">{goal.title}</div>
                    <div className="ads-objective-sub">{goal.subtitle}</div>
                  </button>
                );
              })}
            </div>

            <div style={{ fontSize: 15, fontWeight: 700, margin: '18px 0 10px' }}>
              2. هوية المُعلن والبيانات الأساسية
            </div>

            <div className="form-grid-2">
              <div className="form-field">
                <label>الصفحة أو الحساب المُعلن</label>
                <select
                  className="form-input"
                  value={advertiserId}
                  onChange={(e) => setAdvertiserId(e.target.value)}
                >
                  {identities.map((id) => (
                    <option key={id.id} value={id.id}>
                      {id.name} (@{id.handle})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label>استراتيجية المزايدة الذكية</label>
                <select
                  className="form-input"
                  value={bidStrategy}
                  onChange={(e) =>
                    setBidStrategy(e.target.value as 'auto_lowest_cost' | 'cost_cap' | 'bid_cap')
                  }
                >
                  <option value="auto_lowest_cost">الأقل تكلفة تلقائياً (Smart Auto-Bid)</option>
                  <option value="cost_cap">سقف التكلفة لكل نتيجة (Cost Cap)</option>
                  <option value="bid_cap">حد أقصى للمزايدة اليدوية (Bid Cap)</option>
                </select>
              </div>
            </div>

            <div className="form-field">
              <label>عنوان الحملة</label>
              <input
                type="text"
                className="form-input"
                placeholder="مثال: حملة تسجيل العملاء لباقة التصميم لعام 2026"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label>نص الإعلان الجاذب (يظهر بخط المنصة الواضح 15px)</label>
              <textarea
                rows={3}
                className="form-textarea"
                placeholder="اشرح العرض، المزايا، أو اطلب من العملاء تسجيل بياناتهم الآن..."
                value={adText}
                onChange={(e) => setAdText(e.target.value)}
                required
              />
            </div>

            {/* Dynamic Goal Fields */}
            {campaignGoal === 'leads' ? (
              <div className="form-field">
                <label>عنوان نموذج تسجيل العملاء الفوري (Instant Lead Form)</label>
                <input
                  type="text"
                  className="form-input"
                  value={leadFormTitle}
                  onChange={(e) => setLeadFormTitle(e.target.value)}
                  required
                />
              </div>
            ) : campaignGoal === 'app_installs' ? (
              <div className="form-field">
                <label>رابط التطبيق (Google Play / App Store)</label>
                <input
                  type="url"
                  dir="ltr"
                  className="form-input"
                  value={appStoreUrl}
                  onChange={(e) => setAppStoreUrl(e.target.value)}
                  required
                />
              </div>
            ) : (
              <div className="form-field">
                <label>الرابط المستهدف للزيارة / التحويل / واتساب</label>
                <input
                  type="url"
                  dir="ltr"
                  className="form-input"
                  value={destinationUrl}
                  onChange={(e) => setDestinationUrl(e.target.value)}
                />
              </div>
            )}

            <div className="form-grid-2">
              <div className="form-field">
                <label>اسم النطاق المعروض (Domain)</label>
                <input
                  type="text"
                  className="form-input"
                  dir="ltr"
                  value={brandDomain}
                  onChange={(e) => setBrandDomain(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>نص زر الدعوة للإجراء (CTA)</label>
                <input
                  type="text"
                  className="form-input"
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                />
              </div>
            </div>

            <div style={{ fontSize: 15, fontWeight: 700, margin: '14px 0 10px' }}>
              3. استهداف الجمهور ومواضع الظهور
            </div>

            <div className="form-field">
              <label>الدول المستهدفة</label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {COUNTRY_CHIPS.map((c) => {
                  const active = targetCountries.includes(c.code);
                  return (
                    <button
                      type="button"
                      key={c.code}
                      className={`mood-chip ${active ? 'is-active' : ''}`}
                      onClick={() => toggleCountry(c.code)}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-field">
                <label>الفئة العمرية</label>
                <select
                  className="form-input"
                  value={ageRange}
                  onChange={(e) => setAgeRange(e.target.value)}
                >
                  <option value="18-65">الكل (18–65)</option>
                  <option value="18-34">شباب (18–34)</option>
                  <option value="22-45">صنّاع القرار (22–45)</option>
                  <option value="30-60">عائلات وأعمال (30–60)</option>
                </select>
              </div>
              <div className="form-field">
                <label>الجنس والأجهزة</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <select
                    className="form-input"
                    value={genderTarget}
                    onChange={(e) => setGenderTarget(e.target.value as 'all' | 'male' | 'female')}
                  >
                    <option value="all">الجميع</option>
                    <option value="male">ذكور</option>
                    <option value="female">إناث</option>
                  </select>
                  <select
                    className="form-input"
                    value={deviceTarget}
                    onChange={(e) => setDeviceTarget(e.target.value as 'all' | 'mobile' | 'desktop')}
                  >
                    <option value="all">كل الأجهزة</option>
                    <option value="mobile">الهواتف فقط</option>
                    <option value="desktop">الكمبيوتر</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="form-field">
              <label>الاهتمامات والكلمات الدلالية</label>
              <input
                type="text"
                className="form-input"
                value={audienceInterest}
                onChange={(e) => setAudienceInterest(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label>مواضع الظهور الذكية (Placements)</label>
              <div className="ads-placements-grid">
                {PLACEMENT_OPTIONS.map((pl) => {
                  const checked = placements.includes(pl.id);
                  return (
                    <label
                      key={pl.id}
                      className={`ads-placement-chip ${checked ? 'is-checked' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePlacement(pl.id)}
                      />
                      <span>{pl.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Creative Upload */}
            <div className="form-field">
              <label>تصميم الإعلان (ارفع صورة أو اختر نموذجاً)</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <label className="btn-secondary" style={{ cursor: 'pointer', fontSize: 12 }}>
                  <UploadIcon size={15} />
                  <span>{uploadingCreative ? 'جاري الرفع...' : 'رفع صورة من الجهاز'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    hidden
                    disabled={uploadingCreative}
                  />
                </label>
                {IMAGE_PRESETS.map((p) => (
                  <button
                    type="button"
                    key={p.label}
                    className={`mood-chip ${previewImage === p.url ? 'is-active' : ''}`}
                    style={{ fontSize: 11, padding: '5px 10px' }}
                    onClick={() => setPreviewImage(p.url)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Budget & Reach Simulator (ZERO % splits shown!) */}
            <div
              style={{
                padding: 14,
                borderRadius: 12,
                background: 'var(--bg-elevated)',
                marginBottom: 14,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className={`mood-chip ${budgetType === 'daily' ? 'is-active' : ''}`}
                    style={{ padding: '4px 10px', fontSize: 12 }}
                    onClick={() => setBudgetType('daily')}
                  >
                    ميزانية يومية
                  </button>
                  <button
                    type="button"
                    className={`mood-chip ${budgetType === 'lifetime' ? 'is-active' : ''}`}
                    style={{ padding: '4px 10px', fontSize: 12 }}
                    onClick={() => setBudgetType('lifetime')}
                  >
                    ميزانية إجمالية
                  </button>
                </div>
                <strong dir="ltr" style={{ unicodeBidi: 'isolate' }} className="tabular-nums">
                  ${budgetUsd} ({budgetType === 'daily' ? 'يومياً' : 'كلياً'})
                </strong>
              </div>

              <input
                type="range"
                min={20}
                max={1000}
                step={20}
                value={budgetUsd}
                onChange={(e) => setBudgetUsd(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#0095F6' }}
              />

              <div className="ads-v3-reach-estimate">
                <div>
                  <span>الوصول البشري التقديري</span>
                  <strong className="tabular-nums">
                    {estHumanImpressions.toLocaleString('en-US')} ظهور
                  </strong>
                </div>
                <div>
                  <span>النتائج التقديرية ({activeGoalCard.estLabel})</span>
                  <strong className="tabular-nums" style={{ color: 'var(--accent-blue)' }}>
                    ~{estPrimaryOutcome.toLocaleString('en-US')} نتيجة
                  </strong>
                </div>
                <div>
                  <span>جودة الجمهور</span>
                  <strong style={{ color: 'var(--accent-green)' }}>Anti-Bot 100%</strong>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary"
              style={{ width: '100%' }}
              disabled={uploadingCreative}
            >
              <SparklesIcon size={16} />
              <span>اعتماد وإطلاق الحملة الذكية الآن</span>
            </button>
          </form>

          {/* Live Mobile Feed & Lead Form Preview */}
          <div className="metric-card" style={{ alignSelf: 'start', position: 'sticky', top: 76 }}>
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>
              المعاينة الحية على شاشة الأعضاء
            </div>
            <div className="post-card" style={{ margin: 0 }}>
              <div className="post-header">
                <div className="post-author-block">
                  <img
                    src={selectedAdvertiser.avatar}
                    alt={selectedAdvertiser.name}
                    className="avatar-circle"
                    width={36}
                    height={36}
                    style={{ width: 36, height: 36 }}
                  />
                  <div>
                    <div className="post-author-name">
                      <span>{selectedAdvertiser.name}</span>
                      {selectedAdvertiser.verified && <VerifiedBadge size={14} />}
                    </div>
                    <div className="post-meta">
                      إعلان مدعوم · {activeGoalCard.title}
                    </div>
                  </div>
                </div>
              </div>

              <div className="post-caption-area" style={{ paddingTop: 0 }}>
                <p style={{ margin: '0 0 10px', fontSize: 15, lineHeight: 1.4667 }}>
                  {adText.trim() || 'هنا يظهر نص إعلانك بخط واضح ومقروء ومناسب للجمهور المستهدف.'}
                </p>
              </div>

              <img
                src={previewImage}
                alt="معاينة الإعلان"
                style={{ width: '100%', maxHeight: 240, objectFit: 'cover', display: 'block' }}
              />

              <div className="ad-cta-strip">
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                      {brandDomain || 'egygram.brand'}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>
                    {title.trim() || selectedAdvertiser.name}
                  </div>
                </div>
                <span className="btn-primary" style={{ padding: '6px 12px', fontSize: 12 }}>
                  {ctaLabel || activeGoalCard.ctaDefault}
                </span>
              </div>

              {campaignGoal === 'leads' && (
                <div className="lead-form-inline" style={{ margin: '0 12px 12px' }}>
                  <div className="lead-form-inline-head">
                    <strong>{leadFormTitle}</strong>
                    <span>نموذج تجميع بيانات العملاء المدمج</span>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 11, color: 'var(--text-secondary)' }}>
                    <span className="pill-badge">الاسم</span>
                    <span className="pill-badge">رقم الجوال</span>
                    <span className="pill-badge">البريد الإلكتروني</span>
                  </div>
                </div>
              )}

              <div className="ad-reward-bar">
                <div className="ad-reward-info">
                  <ShieldCheckIcon size={15} />
                  <span>فحص بشري ذكي (Anti-Bot) · استهداف {targetCountries.join(', ')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active Campaigns List */}
      {subTab === 'campaigns' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {campaigns.map((camp) => {
            const pct = camp.budgetUsd > 0 ? Math.min(100, Math.round((camp.spentUsd / camp.budgetUsd) * 100)) : 0;
            const goalObj = OBJECTIVE_CARDS.find((g) => g.id === (camp.campaignGoal || camp.objective));
            return (
              <div key={camp.id} className="metric-card">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 10,
                    marginBottom: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <img
                      src={camp.advertiserAvatar}
                      alt={camp.advertiserName}
                      className="avatar-circle"
                      width={40}
                      height={40}
                      style={{ width: 40, height: 40 }}
                    />
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 700 }}>{camp.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {camp.advertiserName} · هدف الحملة: {goalObj?.title || camp.objective} · {camp.createdAt}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        padding: '4px 10px',
                        borderRadius: 999,
                        background:
                          camp.status === 'active' ? 'var(--accent-green-soft)' : 'var(--bg-elevated)',
                        color: camp.status === 'active' ? 'var(--accent-green)' : 'var(--text-secondary)',
                      }}
                    >
                      {camp.status === 'active' ? 'نشطة' : 'متوقفة مؤقتاً'}
                    </span>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ fontSize: 12, padding: '6px 12px' }}
                      onClick={() => onToggleCampaignStatus(camp.id)}
                    >
                      {camp.status === 'active' ? 'إيقاف مؤقت' : 'إعادة التشغيل'}
                    </button>
                  </div>
                </div>

                <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 10 }}>
                  الجمهور: {camp.audienceLocation} · {camp.audienceInterest}
                </div>

                <div
                  style={{
                    height: 7,
                    borderRadius: 999,
                    background: 'var(--bg-elevated)',
                    overflow: 'hidden',
                    marginBottom: 10,
                  }}
                >
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      background: 'var(--accent-blue)',
                      borderRadius: 999,
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 12.5 }}>
                  <span className="tabular-nums">
                    الإنفاق:{' '}
                    <strong dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                      ${camp.spentUsd.toFixed(2)} / ${camp.budgetUsd.toFixed(2)}
                    </strong>
                  </span>
                  <span className="tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <EyeIcon size={14} /> <strong>{camp.humanViews.toLocaleString('en-US')}</strong> ظهور بشري
                  </span>
                  <span className="tabular-nums">
                    نقرات: <strong>{(camp.clicksCount ?? 0).toLocaleString('en-US')}</strong>
                  </span>
                  <span className="tabular-nums" style={{ color: 'var(--accent-blue)' }}>
                    عملاء (Leads): <strong>{(camp.leadsCount ?? 0).toLocaleString('en-US')}</strong>
                  </span>
                  <span className="tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--accent-green)' }}>
                    <CheckCircleIcon size={14} /> بوتات محظورة: <strong>{camp.blockedBots.toLocaleString('en-US')}</strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Leads Inbox Tab */}
      {subTab === 'leads' && (
        <div className="metric-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
            <div>
              <strong style={{ fontSize: 15 }}>صندوق العملاء المحتملين (Leads Inbox)</strong>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                البيانات الواردة مباشرة من نماذج تسجيل العملاء في حملاتك
              </div>
            </div>
            <button
              type="button"
              className="btn-secondary"
              disabled={adLeads.length === 0}
              onClick={handleExportLeadsCsv}
            >
              <DownloadIcon size={15} />
              <span>تصدير CSV ({adLeads.length})</span>
            </button>
          </div>

          {adLeads.length === 0 ? (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>
              لا توجد طلبات عملاء واردة حتى الآن. أطلق حملة بهدف "تجميع العملاء (Leads)" وستصل بيانات المهتمين هنا فوراً.
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>العميل</th>
                    <th>الجوال / البريد</th>
                    <th>الحملة</th>
                    <th>ملاحظة العميل</th>
                    <th>الوقت</th>
                  </tr>
                </thead>
                <tbody>
                  {adLeads.map((lead) => (
                    <tr key={lead.id}>
                      <td><strong>{lead.leadName}</strong></td>
                      <td>
                        <div dir="ltr" style={{ unicodeBidi: 'isolate' }}>{lead.leadPhone}</div>
                        {lead.leadEmail && (
                          <div dir="ltr" style={{ unicodeBidi: 'isolate', fontSize: 11, color: 'var(--text-secondary)' }}>
                            {lead.leadEmail}
                          </div>
                        )}
                      </td>
                      <td>{lead.campaignTitle}</td>
                      <td>{lead.leadNote || '—'}</td>
                      <td>{lead.createdAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
