import React, { useState } from 'react';
import { MEDIA } from '../data/media';
import type { AdCampaign, Identity } from '../types/social';
import {
  ChartBarIcon,
  CheckCircleIcon,
  EyeIcon,
  MegaphoneIcon,
  ShieldCheckIcon,
  UploadIcon,
  VerifiedBadge,
} from './Icons';

interface AdsManagerViewProps {
  campaigns: AdCampaign[];
  identities: Identity[];
  activeIdentity: Identity;
  starsBalance: number;
  viewerUsd: number;
  onToggleCampaignStatus: (campaignId: string) => void;
  onLaunchCampaign: (
    payload: Omit<AdCampaign, 'id' | 'spentUsd' | 'humanViews' | 'blockedBots' | 'status' | 'createdAt'>
  ) => void;
  onOpenWallet: () => void;
  onUploadCreative?: (file: File) => Promise<string | null>;
}

const IMAGE_PRESETS = [
  { label: 'صورة القهوة المختصة', url: MEDIA.postCoffee },
  { label: 'صورة مكتب التصميم', url: MEDIA.postDesk },
  { label: 'صورة غروب النيل', url: MEDIA.postNile },
  { label: 'صورة الساحل الشمالي', url: MEDIA.reelCoast },
];

export const AdsManagerView: React.FC<AdsManagerViewProps> = ({
  campaigns,
  identities,
  activeIdentity,
  starsBalance,
  viewerUsd,
  onToggleCampaignStatus,
  onLaunchCampaign,
  onOpenWallet,
  onUploadCreative,
}) => {
  const [subTab, setSubTab] = useState<'builder' | 'campaigns'>('builder');
  const [uploadingCreative, setUploadingCreative] = useState(false);

  const [advertiserId, setAdvertiserId] = useState(
    identities.find((i) => i.kind === 'page')?.id || activeIdentity.id
  );
  const [title, setTitle] = useState('');
  const [adText, setAdText] = useState('');
  const [brandDomain, setBrandDomain] = useState('egygram.brand');
  const [ctaLabel, setCtaLabel] = useState('اكتشف العرض');
  const [objective, setObjective] = useState<'traffic' | 'reels' | 'channel'>('traffic');
  const [audienceLocation, setAudienceLocation] = useState('مصر والخليج العربي');
  const [audienceInterest, setAudienceInterest] = useState('التقنية وريادة الأعمال');
  const [placement, setPlacement] = useState<'feed' | 'reels' | 'channels'>('feed');
  const [budgetUsd, setBudgetUsd] = useState(120);
  const [previewImage, setPreviewImage] = useState(MEDIA.postDesk);

  const selectedAdvertiser = identities.find((i) => i.id === advertiserId) || activeIdentity;

  const creatorPool = +(budgetUsd * 0.5).toFixed(2);
  const viewerPool = +(budgetUsd * 0.15).toFixed(2);
  const platformPool = +(budgetUsd * 0.35).toFixed(2);
  const viewerRewardPerView = budgetUsd >= 300 ? 0.06 : budgetUsd >= 100 ? 0.05 : 0.04;
  const estHumanViews = Math.round(budgetUsd * 420);

  const totalHumanViews = campaigns.reduce((acc, c) => acc + c.humanViews, 0);
  const totalBlockedBots = campaigns.reduce((acc, c) => acc + c.blockedBots, 0);
  const activeCount = campaigns.filter((c) => c.status === 'active').length;

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (onUploadCreative) {
      setUploadingCreative(true);
      const url = await onUploadCreative(file);
      setUploadingCreative(false);
      if (url) {
        setPreviewImage(url);
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !adText.trim()) return;
    onLaunchCampaign({
      advertiserId: selectedAdvertiser.id,
      advertiserName: selectedAdvertiser.name,
      advertiserHandle: selectedAdvertiser.handle,
      advertiserAvatar: selectedAdvertiser.avatar,
      title: title.trim(),
      adText: adText.trim(),
      image: previewImage,
      brandDomain: brandDomain.trim() || 'egygram.eg',
      ctaLabel: ctaLabel.trim() || 'تسوق الآن',
      objective,
      audienceLocation,
      audienceInterest,
      placement,
      budgetUsd,
      viewerRewardUsd: viewerRewardPerView,
    });
    setTitle('');
    setAdText('');
    setSubTab('campaigns');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Top Ads Manager Overview Strip */}
      <div className="metric-card">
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
            <ChartBarIcon size={24} active />
            <div>
              <h1 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>مدير الحملات الإعلانية الاحترافي (Ads Manager)</h1>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                إعلانات بتقنية Anti-Bot وتوزيع تلقائي: 50% لصناع المحتوى · 15% للمتصفح البشري · 35% للمنصة
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn-secondary" style={{ fontSize: 12 }} onClick={onOpenWallet}>
              المحفظة (<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>${viewerUsd.toFixed(2)}</span> · {starsBalance} ★)
            </button>
          </div>
        </div>

        <div className="ads-stats-grid">
          <div className="ads-stat-box">
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>الحملات النشطة</span>
            <strong className="tabular-nums" style={{ fontSize: 20 }}>{activeCount}</strong>
          </div>
          <div className="ads-stat-box">
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>مشاهدات بشرية موثّقة</span>
            <strong className="tabular-nums" style={{ fontSize: 20, color: 'var(--accent-blue)' }}>
              {totalHumanViews.toLocaleString('en-US')}
            </strong>
          </div>
          <div className="ads-stat-box">
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>زيارات بوت مرفوضة</span>
            <strong className="tabular-nums" style={{ fontSize: 20, color: 'var(--accent-green)' }}>
              {totalBlockedBots.toLocaleString('en-US')}
            </strong>
          </div>
        </div>

        {/* Sub-Navigation Pills */}
        <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
          <button
            className={`mood-chip ${subTab === 'builder' ? 'is-active' : ''}`}
            onClick={() => setSubTab('builder')}
          >
            إطلاق حملة إعلانية جديدة
          </button>
          <button
            className={`mood-chip ${subTab === 'campaigns' ? 'is-active' : ''}`}
            onClick={() => setSubTab('campaigns')}
          >
            الحملات والتقارير ({campaigns.length})
          </button>
        </div>
      </div>

      {subTab === 'builder' && (
        <div className="ads-builder-grid">
          {/* Left: Campaign Builder Form */}
          <form className="metric-card" onSubmit={handleSubmit}>
            <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
              <MegaphoneIcon size={18} />
              <span>تفاصيل الحملة والاستهداف</span>
            </div>

            <div className="form-field">
              <label>الهوية المُعلِنة (صفحتك أو حسابك)</label>
              <select
                className="form-input"
                value={advertiserId}
                onChange={(e) => setAdvertiserId(e.target.value)}
              >
                {identities.map((idn) => (
                  <option key={idn.id} value={idn.id}>
                    {idn.name} ({idn.kind === 'page' ? 'صفحة رسمية' : 'حساب شخصي'})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label>عنوان الحملة الداخلي</label>
              <input
                type="text"
                className="form-input"
                placeholder="مثال: إطلاق مجموعة الشتاء الجديدة"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label>نص الإعلان الظاهر للمتصفح (يُعرض بخط فيسبوك 15px)</label>
              <textarea
                rows={3}
                className="form-textarea"
                placeholder="اكتب رسالة إعلانية جذابة وواضحة للمستخدمين..."
                value={adText}
                onChange={(e) => setAdText(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
              <div className="form-field">
                <label>الهدف</label>
                <select
                  className="form-input"
                  value={objective}
                  onChange={(e) => setObjective(e.target.value as 'traffic' | 'reels' | 'channel')}
                >
                  <option value="traffic">زيارات ومتجر إلكتروني</option>
                  <option value="reels">ترويج فيديو ريلز</option>
                  <option value="channel">نمو قناة أو صفحة</option>
                </select>
              </div>
              <div className="form-field">
                <label>موضع العرض</label>
                <select
                  className="form-input"
                  value={placement}
                  onChange={(e) => setPlacement(e.target.value as 'feed' | 'reels' | 'channels')}
                >
                  <option value="feed">الخلاصة الرئيسية (Feed)</option>
                  <option value="reels">فيديوهات الريلز</option>
                  <option value="channels">قنوات البث</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
              <div className="form-field">
                <label>النطاق الجغرافي</label>
                <input
                  type="text"
                  className="form-input"
                  value={audienceLocation}
                  onChange={(e) => setAudienceLocation(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>الاهتمامات المستهدفة</label>
                <input
                  type="text"
                  className="form-input"
                  value={audienceInterest}
                  onChange={(e) => setAudienceInterest(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
              <div className="form-field">
                <label>نطاق الموقع</label>
                <input
                  type="text"
                  className="form-input"
                  dir="ltr"
                  value={brandDomain}
                  onChange={(e) => setBrandDomain(e.target.value)}
                />
              </div>
              <div className="form-field">
                <label>زر الإجراء (CTA)</label>
                <input
                  type="text"
                  className="form-input"
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                />
              </div>
            </div>

            {/* Ad Image Upload or Preset */}
            <div className="form-field">
              <label>صورة الإعلان (رفع من جهازك أو اختيار سريع)</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <label className="btn-secondary" style={{ cursor: 'pointer', fontSize: 12 }}>
                  <UploadIcon size={15} />
                  <span>{uploadingCreative ? 'جاري الرفع للسحابة...' : 'رفع صورة من الجهاز'}</span>
                  <input type="file" accept="image/*" onChange={handleImageUpload} hidden disabled={uploadingCreative} />
                </label>
                <select
                  className="form-input"
                  style={{ flex: 1, minWidth: 160 }}
                  value={IMAGE_PRESETS.some((p) => p.url === previewImage) ? previewImage : ''}
                  onChange={(e) => {
                    if (e.target.value) setPreviewImage(e.target.value);
                  }}
                >
                  <option value="">صورة مخصّصة / اختر نموذجاً</option>
                  {IMAGE_PRESETS.map((p) => (
                    <option key={p.label} value={p.url}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Budget Slider */}
            <div className="form-field">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
                <label style={{ margin: 0 }}>ميزانية الحملة الإجمالية</label>
                <span className="tabular-nums" style={{ color: 'var(--accent-blue)' }}>
                  <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>${budgetUsd}</span> · ~{estHumanViews.toLocaleString('en-US')} مشاهدة بشرية
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={1000}
                step={10}
                value={budgetUsd}
                onChange={(e) => setBudgetUsd(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#0095F6' }}
              />
            </div>

            {/* Live Tri-Party Split Preview Box */}
            <div className="wallet-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 14 }}>
              <div style={{ padding: 10, borderRadius: 10, background: 'var(--bg-elevated)', textAlign: 'center' }}>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>صانع المحتوى (50%)</div>
                <strong className="tabular-nums" style={{ fontSize: 15 }}>
                  <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>${creatorPool}</span>
                </strong>
              </div>
              <div style={{ padding: 10, borderRadius: 10, background: 'var(--accent-green-soft)', textAlign: 'center' }}>
                <div style={{ fontSize: 11, color: 'var(--accent-green)', fontWeight: 700 }}>المتصفح (15%)</div>
                <strong className="tabular-nums" style={{ fontSize: 15, color: 'var(--accent-green)' }}>
                  <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>${viewerPool}</span>
                </strong>
              </div>
              <div style={{ padding: 10, borderRadius: 10, background: 'var(--bg-elevated)', textAlign: 'center' }}>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>المنصة (35%)</div>
                <strong className="tabular-nums" style={{ fontSize: 15 }}>
                  <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>${platformPool}</span>
                </strong>
              </div>
            </div>

            <button type="submit" className="btn-primary" style={{ width: '100%', padding: '11px 16px' }}>
              <CheckCircleIcon size={16} />
              <span>إطلاق الحملة ونشر الإعلان فوراً في الخلاصة</span>
            </button>
          </form>

          {/* Right: Live Sponsored Post Card Preview */}
          <div className="metric-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-secondary)' }}>
              معاينة الإعلان كما سيظهر للمتصفحين في الخلاصة:
            </div>

            <div className="post-card">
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
                      <VerifiedBadge size={13} />
                    </div>
                    <div className="post-meta-line">
                      <span className="ad-sponsored-tag">إعلان مدعوم · موثّق</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="post-text-body" style={{ fontSize: 15, lineHeight: 1.4667 }}>
                {adText.trim() || 'سيظهر نص إعلانك هنا بوضوح خط فيسبوك المعتمد للقراءة السريعة.'}
              </div>

              <div className="post-media-wrap">
                <img src={previewImage} alt="معاينة الإعلان" className="post-media-img" style={{ maxHeight: 240 }} />
              </div>

              <div className="ad-cta-strip">
                <div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                    <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{brandDomain || 'egygram.brand'}</span>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>ممول · {audienceLocation}</div>
                </div>
                <span className="btn-primary" style={{ fontSize: 12, padding: '6px 12px' }}>
                  {ctaLabel || 'اكتشف العرض'}
                </span>
              </div>

              <div className="ad-reward-bar">
                <div className="ad-reward-info">
                  <ShieldCheckIcon size={14} />
                  <span>
                    مكافأة التصفح البشري (<span dir="ltr" style={{ unicodeBidi: 'isolate' }}>+${viewerRewardPerView.toFixed(2)}</span> للمشاهد)
                  </span>
                </div>
                <span className="ad-claim-btn">استلم المكافأة</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'campaigns' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {campaigns.map((camp) => {
            const pct = Math.min(100, Math.round((camp.spentUsd / camp.budgetUsd) * 100));
            return (
              <div key={camp.id} className="metric-card">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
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
                        {camp.advertiserName} · {camp.audienceLocation} · {camp.createdAt}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: 999,
                        background:
                          camp.status === 'active' ? 'var(--accent-green-soft)' : 'var(--bg-elevated)',
                        color: camp.status === 'active' ? 'var(--accent-green)' : 'var(--text-secondary)',
                      }}
                    >
                      {camp.status === 'active' ? 'نشطة الآن' : 'متوقفة مؤقتاً'}
                    </span>
                    <button
                      className="btn-secondary"
                      style={{ fontSize: 12, padding: '6px 12px' }}
                      onClick={() => onToggleCampaignStatus(camp.id)}
                    >
                      {camp.status === 'active' ? 'إيقاف مؤقت' : 'استئناف'}
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div style={{ marginBottom: 10 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 12,
                      marginBottom: 4,
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <span>الإنفاق من الميزانية</span>
                    <span className="tabular-nums">
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>${camp.spentUsd.toFixed(2)}</span> / <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>${camp.budgetUsd}</span> ({pct}%)
                    </span>
                  </div>
                  <div style={{ height: 6, borderRadius: 999, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        background: camp.status === 'active' ? 'var(--accent-blue)' : 'var(--text-muted)',
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 12, color: 'var(--text-secondary)' }}>
                  <span className="tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <EyeIcon size={14} />
                    {camp.humanViews.toLocaleString('en-US')} مشاهدة بشرية
                  </span>
                  <span className="tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--accent-green)' }}>
                    <ShieldCheckIcon size={14} />
                    {camp.blockedBots.toLocaleString('en-US')} زيارات بوت محظورة
                  </span>
                  <span className="tabular-nums">
                    مكافأة المشاهد: <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>+${camp.viewerRewardUsd.toFixed(2)}</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
