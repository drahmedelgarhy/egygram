import React, { useEffect, useMemo, useState } from 'react';
import { MEDIA } from '../data/media';
import {
  addAdPaymentMethodCloud,
  createAdCreditInvoiceCloud,
  createAdCreativeCloud,
  createAdSetCloud,
  createAudienceCloud,
  createPixelCloud,
  deleteAudienceCloud,
  fetchAdsManagerBundle,
  firePixelTestEventCloud,
  publishCampaignDraftsCloud,
  removeAdPaymentMethodCloud,
  toggleAdCreativeStatusCloud,
  toggleAdSetStatusCloud,
  updateAdAccountSettingsCloud,
} from '../services/adsManagerService';
import type {
  AdAccountRecord,
  AdAudienceRecord,
  AdCreativeRecord,
  AdCurrency,
  AdEntityStatus,
  AdInvoiceRecord,
  AdPaymentMethodRecord,
  AdPaymentMethodType,
  AdPixelRecord,
  AdSetRecord,
} from '../services/adsManagerService';
import type { AdCampaign, AdLeadItem, AdObjective, Identity } from '../types/social';
import { EgygramLockup } from './BrandLogo';
import {
  ChartBarIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  CloseIcon,
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  GridIcon,
  LinkIcon,
  LockIcon,
  MegaphoneIcon,
  PlusSquareIcon,
  RefreshIcon,
  SearchIcon,
  SettingsIcon,
  ShieldCheckIcon,
  SlidersIcon,
  SparklesIcon,
  TargetIcon,
  TrashIcon,
  UploadIcon,
  UsersIcon,
  VerifiedBadge,
  WalletIcon,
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
  budgetStrategy?: 'cbo' | 'abo';
  abTestEnabled?: boolean;
  attributionSetting?: string;
  saveAsDraft?: boolean;
}

interface AdsManagerViewProps {
  campaigns: AdCampaign[];
  identities: Identity[];
  activeIdentity: Identity;
  starsBalance: number;
  viewerUsd: number;
  adLeads?: AdLeadItem[];
  cloudUserId?: string | null;
  isCloudSession?: boolean;
  usdToEgpRate?: number;
  theme?: 'light' | 'dark';
  onToggleCampaignStatus: (campaignId: string) => void;
  onLaunchCampaign: (payload: SmartCampaignLaunchPayload) => Promise<string | null> | string | null | void;
  onOpenWallet: () => void;
  onBackToApp?: () => void;
  onUploadCreative?: (file: File) => Promise<string | null>;
  onNotify?: (msg: string) => void;
}

type BusinessSection =
  | 'overview'
  | 'campaigns'
  | 'reports'
  | 'audiences'
  | 'events'
  | 'billing'
  | 'settings';

type HierarchyTab = 'campaigns' | 'adsets' | 'ads';
type ColumnsPreset = 'performance' | 'engagement' | 'conversions';
type BreakdownMode = 'none' | 'country' | 'age' | 'placement';
type StatusFilter = 'all' | 'active' | 'draft' | 'paused';
type SortField = 'name' | 'budget' | 'results' | 'cpr' | 'spent' | 'impressions' | 'reach';

const OBJECTIVE_CARDS: {
  id: AdObjective;
  title: string;
  subtitle: string;
  ctaDefault: string;
  resultLabel: string;
}[] = [
  {
    id: 'conversions',
    title: 'المبيعات والتحويلات',
    subtitle: 'تحفيز الشراء المباشر وتتبع الطلبات عبر Egygram Pixel',
    ctaDefault: 'اشترِ الآن',
    resultLabel: 'عملية شراء',
  },
  {
    id: 'leads',
    title: 'العملاء المحتملون (Leads)',
    subtitle: 'جمع أرقام الهواتف والطلبات بنموذج فوري داخل إيجي غرام',
    ctaDefault: 'سجّل الآن',
    resultLabel: 'عميل محتمل',
  },
  {
    id: 'messages',
    title: 'التفاعل والرسائل',
    subtitle: 'زيادة المحادثات المباشرة والتفاعل على منشوراتك وصفحتك',
    ctaDefault: 'أرسل رسالة',
    resultLabel: 'التفاعلات',
  },
  {
    id: 'traffic',
    title: 'الزيارات (Traffic)',
    subtitle: 'جلب زوار مهتمين لموقعك أو صفحة الهبوط الخاصة بك',
    ctaDefault: 'زيارة الموقع',
    resultLabel: 'مشاهدة للصفحة',
  },
  {
    id: 'app_installs',
    title: 'ترويج التطبيقات',
    subtitle: 'توجيه مباشر لتحميل تطبيقك من App Store و Google Play',
    ctaDefault: 'ثبّت التطبيق',
    resultLabel: 'تثبيت تطبيق',
  },
  {
    id: 'awareness',
    title: 'الوعي والريلز',
    subtitle: 'أقصى وصول للعلامة التجارية عبر الريلز والقصص واللايف',
    ctaDefault: 'اكتشف المزيد',
    resultLabel: 'وصول مميز',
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

const EGYPT_CITIES = ['القاهرة', 'الجيزة', 'الإسكندرية', 'المنصورة', 'الشيخ زايد', 'التجمع الخامس', 'الساحل الشمالي'];

const PLACEMENT_OPTIONS = [
  { id: 'feed', label: 'الخلاصة الرئيسية (Feed)' },
  { id: 'reels', label: 'فيديوهات الريلز 9:16' },
  { id: 'stories', label: 'القصص (Stories)' },
  { id: 'live', label: 'إيجي غرام لايف (LIVE)' },
  { id: 'explore', label: 'الاستكشاف والبحث' },
  { id: 'channels', label: 'القنوات والمجموعات' },
];

const ATTRIBUTION_OPTIONS = [
  'النقر خلال 7 أيام أو العرض خلال يوم',
  'النقر خلال يوم واحد',
  'النقر خلال 7 أيام',
];

const IMAGE_PRESETS = [
  { label: 'مكتب تصميم حديث', url: MEDIA.postDesk },
  { label: 'قهوة مختصة', url: MEDIA.postCoffee },
  { label: 'غروب النيل', url: MEDIA.postNile },
  { label: 'الساحل الشمالي', url: MEDIA.reelCoast },
];

const PAYMENT_TYPE_META: Record<
  AdPaymentMethodType,
  { label: string; badge: string; provider: AdPaymentMethodRecord['gatewayProvider']; isCard: boolean }
> = {
  visa: { label: 'بطاقة Visa', badge: 'VISA', provider: 'kashier', isCard: true },
  mastercard: { label: 'بطاقة Mastercard', badge: 'MC', provider: 'kashier', isCard: true },
  meeza: { label: 'بطاقة ميزة (Meeza)', badge: 'MEEZA', provider: 'kashier', isCard: true },
  instapay: { label: 'إنستاباي (InstaPay)', badge: 'INSTAPAY', provider: 'instapay', isCard: false },
  vodafone_cash: { label: 'محفظة إلكترونية (فودافون / اتصالات كاش)', badge: 'WALLET', provider: 'paymob', isCard: false },
  fawry: { label: 'فوري (Fawry Pay)', badge: 'FAWRY', provider: 'paymob', isCard: false },
  paypal: { label: 'PayPal للأعمال', badge: 'PAYPAL', provider: 'paypal', isCard: false },
};

function sanitizeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

function getGoalResultLabel(goal?: AdObjective): string {
  return OBJECTIVE_CARDS.find((c) => c.id === goal)?.resultLabel || 'التفاعلات';
}

export const AdsManagerView: React.FC<AdsManagerViewProps> = ({
  campaigns,
  identities,
  activeIdentity,
  starsBalance,
  adLeads = [],
  cloudUserId = null,
  isCloudSession = false,
  usdToEgpRate = 50,
  theme = 'light',
  onToggleCampaignStatus,
  onLaunchCampaign,
  onOpenWallet,
  onBackToApp,
  onUploadCreative,
  onNotify,
}) => {
  const notify = (msg: string) => {
    if (onNotify) onNotify(msg);
  };

  // Business Navigation & Meta View State
  const [section, setSection] = useState<BusinessSection>('campaigns');
  const [hierarchyTab, setHierarchyTab] = useState<HierarchyTab>('campaigns');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<'7d' | '30d' | 'month' | 'all'>('30d');
  const [columnsPreset, setColumnsPreset] = useState<ColumnsPreset>('performance');
  const [breakdown, setBreakdown] = useState<BreakdownMode>('none');
  const [sortField, setSortField] = useState<SortField>('spent');
  const [sortAsc, setSortAsc] = useState(false);

  // Selected Row Checkboxes (for Duplicate / Edit / A/B Test / Cascade Filtering)
  const [selectedCampaignIds, setSelectedCampaignIds] = useState<string[]>([]);
  const [selectedAdSetIds, setSelectedAdSetIds] = useState<string[]>([]);
  const [selectedCreativeIds, setSelectedCreativeIds] = useState<string[]>([]);

  // Cloud / Local State for Meta Business Entities
  const [account, setAccount] = useState<AdAccountRecord>({
    id: 'local-ad-acc',
    accountCode: 'EGY-AD-21690539',
    businessName: activeIdentity.name || 'حساب إعلانات إيجي غرام',
    currency: 'EGP',
    timezone: 'Africa/Cairo',
    adBalanceUsd: 0,
    spendCapUsd: 2000,
    billingThresholdUsd: 20,
    opportunityScore: 92,
    status: 'active',
  });
  const [localDraftCampaigns, setLocalDraftCampaigns] = useState<AdCampaign[]>([]);
  const [adSets, setAdSets] = useState<AdSetRecord[]>([]);
  const [creatives, setCreatives] = useState<AdCreativeRecord[]>([]);
  const [audiences, setAudiences] = useState<AdAudienceRecord[]>([]);
  const [pixels, setPixels] = useState<AdPixelRecord[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<AdPaymentMethodRecord[]>([]);
  const [invoices, setInvoices] = useState<AdInvoiceRecord[]>([]);
  const [loadingBundle, setLoadingBundle] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>('الآن');

  // 3-Tier Slide-Over Creation / Edit Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerStep, setDrawerStep] = useState<'campaign' | 'adset' | 'ad'>('campaign');
  const [editingNote, setEditingNote] = useState<string>('');
  const [previewPlacement, setPreviewPlacement] = useState<'feed' | 'reels'>('feed');
  const [uploadingCreative, setUploadingCreative] = useState(false);
  const [savingCampaign, setSavingCampaign] = useState(false);

  // Drawer Form Fields
  const [advertiserId, setAdvertiserId] = useState(
    identities.find((i) => i.kind === 'page')?.id || activeIdentity.id
  );
  const [campaignName, setCampaignName] = useState('');
  const [campaignGoal, setCampaignGoal] = useState<AdObjective>('messages');
  const [budgetStrategy, setBudgetStrategy] = useState<'cbo' | 'abo'>('abo');
  const [abTestEnabled, setAbTestEnabled] = useState(false);

  const [adSetName, setAdSetName] = useState('المجموعة الإعلانية الأولى · مصر والخليج');
  const [selectedAudienceId, setSelectedAudienceId] = useState('');
  const [budgetType, setBudgetType] = useState<'daily' | 'lifetime'>('daily');
  const [budgetDisplayAmount, setBudgetDisplayAmount] = useState<number>(1500); // EGP default (~$30)
  const [bidStrategy, setBidStrategy] = useState<'auto_lowest_cost' | 'cost_cap' | 'bid_cap'>('auto_lowest_cost');
  const [attributionSetting, setAttributionSetting] = useState(ATTRIBUTION_OPTIONS[0]);
  const [targetCountries, setTargetCountries] = useState<string[]>(['EG', 'SA']);
  const [ageRange, setAgeRange] = useState('18-45');
  const [genderTarget, setGenderTarget] = useState<'all' | 'male' | 'female'>('all');
  const [audienceInterest, setAudienceInterest] = useState('التجارة الإلكترونية وريادة الأعمال');
  const [placements, setPlacements] = useState<string[]>(['feed', 'reels', 'stories', 'explore']);

  const [adName, setAdName] = useState('إعلان رئيسي 1');
  const [adFormat, setAdFormat] = useState<'single_image' | 'video' | 'carousel'>('single_image');
  const [adText, setAdText] = useState('');
  const [headline, setHeadline] = useState('');
  const [brandDomain, setBrandDomain] = useState('egygram.com');
  const [destinationUrl, setDestinationUrl] = useState('https://egygram.com');
  const [leadFormTitle, setLeadFormTitle] = useState('سجّل بياناتك الآن وسيتواصل معك فريقنا فوراً');
  const [ctaLabel, setCtaLabel] = useState('أرسل رسالة');
  const [previewImage, setPreviewImage] = useState(MEDIA.postDesk);
  const [selectedPixelId, setSelectedPixelId] = useState('');

  // Billing Modals (Add Payment Method + Add Ad Credit)
  const [addCardModalOpen, setAddCardModalOpen] = useState(false);
  const [newMethodType, setNewMethodType] = useState<AdPaymentMethodType>('visa');
  const [cardHolder, setCardHolder] = useState(activeIdentity.name || '');
  const [cardLast4Input, setCardLast4Input] = useState('');
  const [cardExpMonth, setCardExpMonth] = useState('08');
  const [cardExpYear, setCardExpYear] = useState('2029');
  const [walletIdentifier, setWalletIdentifier] = useState('');
  const [makeDefaultMethod, setMakeDefaultMethod] = useState(true);

  const [topupModalOpen, setTopupModalOpen] = useState(false);
  const [topupAmountDisplay, setTopupAmountDisplay] = useState('1000');

  // New Audience Form
  const [audName, setAudName] = useState('');
  const [audType, setAudType] = useState<'saved' | 'custom' | 'lookalike'>('saved');
  const [audCountries, setAudCountries] = useState<string[]>(['EG']);
  const [audCities, setAudCities] = useState<string[]>(['القاهرة', 'الجيزة']);
  const [audAgeMin, setAudAgeMin] = useState(20);
  const [audAgeMax, setAudAgeMax] = useState(44);
  const [audGender, setAudGender] = useState<'all' | 'male' | 'female'>('all');
  const [audInterests, setAudInterests] = useState('التسوق، العقارات، التقنية');

  // New Pixel Form
  const [pixelName, setPixelName] = useState('');
  const [pixelDomain, setPixelDomain] = useState('');

  // Account Settings Draft
  const [settingsBusinessName, setSettingsBusinessName] = useState(account.businessName);
  const [settingsCurrency, setSettingsCurrency] = useState<AdCurrency>(account.currency);
  const [settingsTimezone, setSettingsTimezone] = useState(account.timezone);
  const [settingsSpendCap, setSettingsSpendCap] = useState(String(Math.round(account.spendCapUsd * usdToEgpRate)));
  const [settingsThreshold, setSettingsThreshold] = useState(String(Math.round(account.billingThresholdUsd * usdToEgpRate)));

  // Currency Formatter (EGP ج.م. or USD $)
  const fx = Math.max(1, usdToEgpRate || 50);
  const formatMoneyFromUsd = (usd: number): string => {
    if (account.currency === 'EGP') {
      const egp = usd * fx;
      return `${egp.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م.`;
    }
    return `$${usd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatMoneyFromCents = (cents: number, currency: AdCurrency): string => {
    const val = cents / 100;
    if (currency === 'EGP') {
      return `${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م.`;
    }
    return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  // Load Ads Manager Bundle from Supabase
  const loadCloudBundle = async () => {
    if (!isCloudSession || !cloudUserId) return;
    setLoadingBundle(true);
    const bundle = await fetchAdsManagerBundle(cloudUserId, activeIdentity.name);
    if (bundle) {
      setAccount(bundle.account);
      setSettingsBusinessName(bundle.account.businessName);
      setSettingsCurrency(bundle.account.currency);
      setSettingsTimezone(bundle.account.timezone);
      setSettingsSpendCap(
        String(
          Math.round(
            bundle.account.currency === 'EGP'
              ? bundle.account.spendCapUsd * fx
              : bundle.account.spendCapUsd
          )
        )
      );
      setSettingsThreshold(
        String(
          Math.round(
            bundle.account.currency === 'EGP'
              ? bundle.account.billingThresholdUsd * fx
              : bundle.account.billingThresholdUsd
          )
        )
      );
      setAdSets(bundle.adSets);
      setCreatives(bundle.creatives);
      setAudiences(bundle.audiences);
      setPixels(bundle.pixels);
      setPaymentMethods(bundle.paymentMethods);
      setInvoices(bundle.invoices);
      setLastRefreshedAt(
        new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
      );
    }
    setLoadingBundle(false);
  };

  useEffect(() => {
    if (!isCloudSession || !cloudUserId) return;
    let alive = true;
    void fetchAdsManagerBundle(cloudUserId, activeIdentity.name).then((bundle) => {
      if (!alive || !bundle) return;
      setAccount(bundle.account);
      setSettingsBusinessName(bundle.account.businessName);
      setSettingsCurrency(bundle.account.currency);
      setSettingsTimezone(bundle.account.timezone);
      setSettingsSpendCap(
        String(
          Math.round(
            bundle.account.currency === 'EGP'
              ? bundle.account.spendCapUsd * fx
              : bundle.account.spendCapUsd
          )
        )
      );
      setSettingsThreshold(
        String(
          Math.round(
            bundle.account.currency === 'EGP'
              ? bundle.account.billingThresholdUsd * fx
              : bundle.account.billingThresholdUsd
          )
        )
      );
      setAdSets(bundle.adSets);
      setCreatives(bundle.creatives);
      setAudiences(bundle.audiences);
      setPixels(bundle.pixels);
      setPaymentMethods(bundle.paymentMethods);
      setInvoices(bundle.invoices);
    });
    return () => {
      alive = false;
    };
  }, [activeIdentity.name, cloudUserId, fx, isCloudSession]);

  // Unified Campaigns List (Cloud + Local Drafts)
  const allCampaigns = useMemo(() => {
    const map = new Map<string, AdCampaign>();
    for (const d of localDraftCampaigns) map.set(d.id, d);
    for (const c of campaigns) map.set(c.id, c);
    return Array.from(map.values());
  }, [campaigns, localDraftCampaigns]);

  // Synthesize Level 2 (Ad Sets) & Level 3 (Ads) for legacy campaigns that don't have child rows yet
  const allAdSets = useMemo<AdSetRecord[]>(() => {
    const byCampaign = new Set(adSets.map((s) => s.campaignId));
    const derived: AdSetRecord[] = allCampaigns
      .filter((c) => !byCampaign.has(c.id))
      .map((c) => ({
        id: `set-${c.id}`,
        campaignId: c.id,
        name: `مجموعة إعلانية · ${c.audienceLocation || 'مصر والخليج'}`,
        status: c.status,
        deliveryNote: c.deliveryNote || '',
        budgetType: c.budgetStrategy === 'cbo' ? 'cbo' : c.budgetType || 'daily',
        budgetUsd: c.budgetUsd,
        spentUsd: c.spentUsd,
        bidStrategy: c.bidStrategy || 'auto_lowest_cost',
        attributionSetting: c.attributionSetting || ATTRIBUTION_OPTIONS[0],
        countries: c.targetCountries?.length ? c.targetCountries : ['EG'],
        ageRange: c.ageRange || '18-45',
        gender: c.genderTarget || 'all',
        interests: c.audienceInterest || 'عام',
        placements: c.placements?.length ? c.placements : [c.placement || 'feed'],
        impressions: c.humanViews,
        reach: c.reachCount ?? Math.round(c.humanViews * 0.78),
        resultsCount: (c.leadsCount || 0) + (c.clicksCount || 0) + (c.conversionsCount || 0),
        createdAt: c.createdAt,
      }));
    return [...adSets, ...derived];
  }, [adSets, allCampaigns]);

  const allCreatives = useMemo<AdCreativeRecord[]>(() => {
    const byCampaign = new Set(creatives.map((a) => a.campaignId));
    const derived: AdCreativeRecord[] = allCampaigns
      .filter((c) => !byCampaign.has(c.id))
      .map((c) => ({
        id: `ad-${c.id}`,
        campaignId: c.id,
        adSetId: `set-${c.id}`,
        name: `إعلان · ${c.title}`,
        status: c.status,
        deliveryNote: c.deliveryNote || '',
        format: 'single_image',
        identityName: c.advertiserName,
        identityHandle: c.advertiserHandle,
        identityAvatar: c.advertiserAvatar,
        primaryText: c.adText,
        headline: c.title,
        description: c.brandDomain,
        mediaUrl: c.image || MEDIA.postDesk,
        ctaLabel: c.ctaLabel,
        destinationUrl: c.destinationUrl || 'https://egygram.com',
        leadFormTitle: c.leadFormTitle || '',
        impressions: c.humanViews,
        clicks: c.clicksCount || 0,
        resultsCount: (c.leadsCount || 0) + (c.clicksCount || 0) + (c.conversionsCount || 0),
        spentUsd: c.spentUsd,
        createdAt: c.createdAt,
      }));
    return [...creatives, ...derived];
  }, [allCampaigns, creatives]);

  const draftCampaigns = useMemo(
    () => allCampaigns.filter((c) => c.status === 'draft'),
    [allCampaigns]
  );

  // Compute primary result count per campaign cleanly
  const getCampaignResults = (c: AdCampaign): number => {
    const goal = c.campaignGoal || 'traffic';
    if (goal === 'leads') return c.leadsCount || 0;
    if (goal === 'conversions') return c.conversionsCount || 0;
    if (goal === 'awareness') return c.humanViews || 0;
    return (c.clicksCount || 0) + (c.leadsCount || 0) + Math.round((c.humanViews || 0) * 0.04);
  };

  // Filtered & Sorted Campaigns
  const filteredCampaigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allCampaigns.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.advertiserName.toLowerCase().includes(q) ||
        c.audienceLocation.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      const mul = sortAsc ? 1 : -1;
      switch (sortField) {
        case 'name':
          return a.title.localeCompare(b.title, 'ar') * mul;
        case 'budget':
          return (a.budgetUsd - b.budgetUsd) * mul;
        case 'results':
          return (getCampaignResults(a) - getCampaignResults(b)) * mul;
        case 'impressions':
          return (a.humanViews - b.humanViews) * mul;
        case 'reach':
          return ((a.reachCount ?? a.humanViews * 0.78) - (b.reachCount ?? b.humanViews * 0.78)) * mul;
        case 'cpr': {
          const ra = getCampaignResults(a);
          const rb = getCampaignResults(b);
          const ca = ra > 0 ? a.spentUsd / ra : 99999;
          const cb = rb > 0 ? b.spentUsd / rb : 99999;
          return (ca - cb) * mul;
        }
        default:
          return (a.spentUsd - b.spentUsd) * mul;
      }
    });
  }, [allCampaigns, searchQuery, sortAsc, sortField, statusFilter]);

  const filteredAdSets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allAdSets.filter((s) => {
      if (selectedCampaignIds.length > 0 && !selectedCampaignIds.includes(s.campaignId)) return false;
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (!q) return true;
      return s.name.toLowerCase().includes(q) || s.interests.toLowerCase().includes(q);
    });
  }, [allAdSets, searchQuery, selectedCampaignIds, statusFilter]);

  const filteredCreatives = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allCreatives.filter((a) => {
      if (selectedCampaignIds.length > 0 && !selectedCampaignIds.includes(a.campaignId)) return false;
      if (selectedAdSetIds.length > 0 && !selectedAdSetIds.includes(a.adSetId)) return false;
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (!q) return true;
      return a.name.toLowerCase().includes(q) || a.headline.toLowerCase().includes(q);
    });
  }, [allCreatives, searchQuery, selectedAdSetIds, selectedCampaignIds, statusFilter]);

  // Aggregate Totals
  const totals = useMemo(() => {
    const totalSpent = filteredCampaigns.reduce((s, c) => s + c.spentUsd, 0);
    const totalBudget = filteredCampaigns.reduce((s, c) => s + c.budgetUsd, 0);
    const totalImpressions = filteredCampaigns.reduce((s, c) => s + c.humanViews, 0);
    const totalReach = filteredCampaigns.reduce(
      (s, c) => s + (c.reachCount ?? Math.round(c.humanViews * 0.78)),
      0
    );
    const totalResults = filteredCampaigns.reduce((s, c) => s + getCampaignResults(c), 0);
    const totalClicks = filteredCampaigns.reduce((s, c) => s + (c.clicksCount || 0), 0);
    const activeCount = allCampaigns.filter((c) => c.status === 'active').length;
    return {
      totalSpent,
      totalBudget,
      totalImpressions,
      totalReach,
      totalResults,
      totalClicks,
      activeCount,
      avgCprUsd: totalResults > 0 ? totalSpent / totalResults : 0,
      avgCpmUsd: totalImpressions > 0 ? (totalSpent / totalImpressions) * 1000 : 0,
      avgCtr: totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0,
    };
  }, [allCampaigns, filteredCampaigns]);

  // Helpers for Drawer & Actions
  const selectedAdvertiser = identities.find((i) => i.id === advertiserId) || activeIdentity;

  const openNewCampaignDrawer = (presetGoal?: AdObjective) => {
    const goal = presetGoal || 'messages';
    const meta = OBJECTIVE_CARDS.find((o) => o.id === goal) || OBJECTIVE_CARDS[0];
    setCampaignGoal(goal);
    setCtaLabel(meta.ctaDefault);
    setCampaignName(`حملة ${meta.title} · ${new Date().toLocaleDateString('ar-EG')}`);
    setAdSetName('مجموعة الجمهور الأساسي · مصر والسعودية');
    setAdName('إعلان 1 · التصميم الرئيسي');
    setAdText('');
    setHeadline('');
    setEditingNote('');
    setDrawerStep('campaign');
    setDrawerOpen(true);
  };

  const openEditCampaignDrawer = (camp: AdCampaign) => {
    setCampaignName(camp.title);
    setCampaignGoal(camp.campaignGoal || 'messages');
    setBudgetStrategy(camp.budgetStrategy || 'abo');
    setAbTestEnabled(Boolean(camp.abTestEnabled));
    setBudgetType(camp.budgetType || 'daily');
    setBudgetDisplayAmount(
      Math.round(account.currency === 'EGP' ? camp.budgetUsd * fx : camp.budgetUsd)
    );
    setAttributionSetting(camp.attributionSetting || ATTRIBUTION_OPTIONS[0]);
    setTargetCountries(camp.targetCountries?.length ? camp.targetCountries : ['EG']);
    setAgeRange(camp.ageRange || '18-45');
    setGenderTarget(camp.genderTarget || 'all');
    setAudienceInterest(camp.audienceInterest || 'عام');
    setPlacements(camp.placements?.length ? camp.placements : ['feed', 'reels']);
    setAdText(camp.adText);
    setHeadline(camp.title);
    setBrandDomain(camp.brandDomain || 'egygram.com');
    setDestinationUrl(camp.destinationUrl || 'https://egygram.com');
    setCtaLabel(camp.ctaLabel || 'اكتشف المزيد');
    setPreviewImage(camp.image || MEDIA.postDesk);
    setEditingNote(`نسخة معدّلة من: ${camp.title}`);
    setDrawerStep('campaign');
    setDrawerOpen(true);
  };

  const handleDuplicateSelected = (singleCamp?: AdCampaign) => {
    const targets = singleCamp
      ? [singleCamp]
      : allCampaigns.filter((c) => selectedCampaignIds.includes(c.id));
    if (targets.length === 0) {
      notify('حدد حملة واحدة على الأقل لتكرارها');
      return;
    }
    const clones: AdCampaign[] = targets.map((c, idx) => ({
      ...c,
      id: `draft-${Date.now()}-${idx}`,
      title: `${c.title} — نسخة`,
      status: 'draft',
      spentUsd: 0,
      humanViews: 0,
      reachCount: 0,
      clicksCount: 0,
      leadsCount: 0,
      conversionsCount: 0,
      createdAt: 'مسودة الآن',
      isCloud: false,
    }));
    setLocalDraftCampaigns((prev) => [...clones, ...prev]);
    notify(`تم تكرار ${clones.length} حملة كمسودة — اضغط «مراجعة ونشر» عند الجاهزية`);
  };

  const handleCreateAbTest = () => {
    const base = allCampaigns.find((c) => selectedCampaignIds.includes(c.id)) || allCampaigns[0];
    if (!base) {
      openNewCampaignDrawer('conversions');
      setAbTestEnabled(true);
      return;
    }
    const variantB: AdCampaign = {
      ...base,
      id: `draft-ab-${Date.now()}`,
      title: `${base.title} [اختبار A/B — النسخة B]`,
      abTestEnabled: true,
      status: 'draft',
      spentUsd: 0,
      humanViews: 0,
      reachCount: 0,
      clicksCount: 0,
      leadsCount: 0,
      conversionsCount: 0,
      createdAt: 'مسودة اختبار A/B',
      isCloud: false,
    };
    setLocalDraftCampaigns((prev) => [variantB, ...prev]);
    notify('تم إنشاء نسخة اختبار A/B كمسودة لمقارنة الأداء والتكلفة لكل نتيجة');
  };

  const handlePublishAllDrafts = async () => {
    if (draftCampaigns.length === 0) return;
    setSavingCampaign(true);
    try {
      const cloudDraftIds = draftCampaigns.filter((d) => d.isCloud).map((d) => d.id);
      if (cloudDraftIds.length > 0 && isCloudSession) {
        await publishCampaignDraftsCloud(cloudDraftIds);
      }
      const localDrafts = localDraftCampaigns.filter((d) => d.status === 'draft');
      for (const draft of localDrafts) {
        await onLaunchCampaign({
          advertiserId: draft.advertiserId,
          advertiserName: draft.advertiserName,
          advertiserHandle: draft.advertiserHandle,
          advertiserAvatar: draft.advertiserAvatar,
          title: draft.title,
          adText: draft.adText,
          image: draft.image,
          brandDomain: draft.brandDomain,
          ctaLabel: draft.ctaLabel,
          objective: draft.campaignGoal || 'traffic',
          campaignGoal: draft.campaignGoal || 'traffic',
          budgetType: draft.budgetType || 'daily',
          bidStrategy: draft.bidStrategy || 'auto_lowest_cost',
          audienceLocation: draft.audienceLocation,
          targetCountries: draft.targetCountries || ['EG'],
          ageRange: draft.ageRange || '18-45',
          genderTarget: draft.genderTarget || 'all',
          deviceTarget: draft.deviceTarget || 'all',
          audienceInterest: draft.audienceInterest,
          placement: draft.placement || 'feed',
          placements: draft.placements || ['feed', 'reels'],
          destinationUrl: draft.destinationUrl || 'https://egygram.com',
          appStoreUrl: draft.appStoreUrl || 'https://apps.apple.com',
          leadFormTitle: draft.leadFormTitle || '',
          budgetUsd: draft.budgetUsd,
          viewerRewardUsd: 0.00005,
          budgetStrategy: draft.budgetStrategy || 'abo',
          abTestEnabled: draft.abTestEnabled,
          attributionSetting: draft.attributionSetting,
        });
      }
      setLocalDraftCampaigns([]);
      notify(`تمت مراجعة ونشر ${draftCampaigns.length} مسودة بنجاح!`);
      await loadCloudBundle();
    } finally {
      setSavingCampaign(false);
    }
  };

  const handleDiscardDrafts = () => {
    setLocalDraftCampaigns([]);
    notify('تم تجاهل جميع المسودات غير المنشورة');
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

  const handleSubmitDrawer = async (asDraft: boolean) => {
    if (savingCampaign) return;
    const finalTitle = campaignName.trim() || `حملة ${OBJECTIVE_CARDS.find((o) => o.id === campaignGoal)?.title || 'إعلانية'}`;
    const finalText = adText.trim() || headline.trim() || 'اكتشف أحدث عروضنا الحصرية على إيجي غرام الآن.';
    const budgetUsdVal = Math.max(
      10,
      +(account.currency === 'EGP' ? budgetDisplayAmount / fx : budgetDisplayAmount).toFixed(2)
    );
    const locationLabel = COUNTRY_CHIPS.filter((c) => targetCountries.includes(c.code))
      .map((c) => c.label)
      .join('، ');
    const primaryPlacement: 'feed' | 'reels' | 'channels' =
      placements.includes('reels') && !placements.includes('feed')
        ? 'reels'
        : placements.includes('channels') && !placements.includes('feed')
          ? 'channels'
          : 'feed';

    if (asDraft) {
      const draftId = `draft-${Date.now()}`;
      const newDraft: AdCampaign = {
        id: draftId,
        advertiserId: selectedAdvertiser.id,
        advertiserName: selectedAdvertiser.name,
        advertiserHandle: selectedAdvertiser.handle,
        advertiserAvatar: selectedAdvertiser.avatar,
        title: finalTitle,
        adText: finalText,
        image: previewImage,
        brandDomain: brandDomain.trim() || 'egygram.com',
        ctaLabel: ctaLabel.trim() || 'اكتشف المزيد',
        objective: campaignGoal,
        campaignGoal,
        budgetType,
        bidStrategy,
        budgetStrategy,
        abTestEnabled,
        attributionSetting,
        audienceLocation: locationLabel || 'مصر',
        targetCountries,
        ageRange,
        genderTarget,
        deviceTarget: 'all',
        audienceInterest,
        placement: primaryPlacement,
        placements,
        destinationUrl: destinationUrl.trim() || 'https://egygram.com',
        leadFormTitle: leadFormTitle.trim(),
        budgetUsd: budgetUsdVal,
        spentUsd: 0,
        humanViews: 0,
        reachCount: 0,
        blockedBots: 0,
        viewerRewardUsd: 0.00005,
        status: 'draft',
        createdAt: 'مسودة الآن',
        isCloud: false,
      };
      setLocalDraftCampaigns((prev) => [newDraft, ...prev]);
      setDrawerOpen(false);
      notify(`تم حفظ "${finalTitle}" كمسودة — اضغط «مراجعة ونشر» لتفعيلها`);
      return;
    }

    setSavingCampaign(true);
    try {
      const createdId = await onLaunchCampaign({
        advertiserId: selectedAdvertiser.id,
        advertiserName: selectedAdvertiser.name,
        advertiserHandle: selectedAdvertiser.handle,
        advertiserAvatar: selectedAdvertiser.avatar,
        title: finalTitle,
        adText: finalText,
        image: previewImage,
        brandDomain: brandDomain.trim() || 'egygram.com',
        ctaLabel: ctaLabel.trim() || 'اكتشف المزيد',
        objective: campaignGoal,
        campaignGoal,
        budgetType,
        bidStrategy,
        budgetStrategy,
        abTestEnabled,
        attributionSetting,
        audienceLocation: locationLabel || 'مصر',
        targetCountries,
        ageRange,
        genderTarget,
        deviceTarget: 'all',
        audienceInterest,
        placement: primaryPlacement,
        placements,
        destinationUrl: destinationUrl.trim() || 'https://egygram.com',
        appStoreUrl: 'https://apps.apple.com',
        leadFormTitle: leadFormTitle.trim(),
        budgetUsd: budgetUsdVal,
        viewerRewardUsd: 0.00005,
      });

      // Persist linked Level-2 Ad Set + Level-3 Ad Creative on Supabase!
      if (createdId && isCloudSession && cloudUserId && account.id !== 'local-ad-acc') {
        const setRes = await createAdSetCloud({
          ownerUserId: cloudUserId,
          adAccountId: account.id,
          campaignId: createdId,
          audienceId: selectedAudienceId || undefined,
          name: adSetName.trim() || `مجموعة · ${locationLabel || 'مصر'}`,
          status: 'active',
          budgetType: budgetStrategy === 'cbo' ? 'cbo' : budgetType,
          budgetUsd: budgetUsdVal,
          bidStrategy,
          attributionSetting,
          countries: targetCountries,
          ageRange,
          gender: genderTarget,
          interests: audienceInterest,
          placements,
        });
        if (setRes.adSet) {
          setAdSets((prev) => [setRes.adSet!, ...prev]);
          const adRes = await createAdCreativeCloud({
            ownerUserId: cloudUserId,
            adAccountId: account.id,
            campaignId: createdId,
            adSetId: setRes.adSet.id,
            pixelId: selectedPixelId || undefined,
            name: adName.trim() || `إعلان · ${finalTitle}`,
            status: 'active',
            format: adFormat,
            identityName: selectedAdvertiser.name,
            identityHandle: selectedAdvertiser.handle,
            identityAvatar: selectedAdvertiser.avatar,
            primaryText: finalText,
            headline: headline.trim() || finalTitle,
            description: brandDomain.trim(),
            mediaUrl: previewImage,
            ctaLabel: ctaLabel.trim() || 'اكتشف المزيد',
            destinationUrl: destinationUrl.trim() || 'https://egygram.com',
            leadFormTitle: leadFormTitle.trim(),
          });
          if (adRes.creative) {
            setCreatives((prev) => [adRes.creative!, ...prev]);
          }
        }
      }
      setDrawerOpen(false);
    } finally {
      setSavingCampaign(false);
    }
  };

  // Toggle AdSet / Ad Status
  const handleToggleAdSet = async (setRow: AdSetRecord) => {
    const next = setRow.status === 'active' ? 'paused' : 'active';
    setAdSets((prev) => prev.map((s) => (s.id === setRow.id ? { ...s, status: next } : s)));
    if (isCloudSession && !setRow.id.startsWith('set-')) {
      await toggleAdSetStatusCloud(setRow.id, next);
    } else {
      onToggleCampaignStatus(setRow.campaignId);
    }
  };

  const handleToggleCreative = async (adRow: AdCreativeRecord) => {
    const next = adRow.status === 'active' ? 'paused' : 'active';
    setCreatives((prev) => prev.map((a) => (a.id === adRow.id ? { ...a, status: next } : a)));
    if (isCloudSession && !adRow.id.startsWith('ad-')) {
      await toggleAdCreativeStatusCloud(adRow.id, next);
    } else {
      onToggleCampaignStatus(adRow.campaignId);
    }
  };

  // CSV Exports
  const exportCampaignsCsv = () => {
    const headers = [
      'Campaign Name',
      'Status',
      'Objective',
      'Attribution',
      'Budget',
      'Spent',
      'Results',
      'Cost Per Result',
      'Impressions',
      'Reach',
    ];
    const rows = filteredCampaigns.map((c) => {
      const res = getCampaignResults(c);
      const cpr = res > 0 ? c.spentUsd / res : 0;
      return [
        c.title,
        c.status,
        c.campaignGoal || c.objective,
        c.attributionSetting || ATTRIBUTION_OPTIONS[0],
        formatMoneyFromUsd(c.budgetUsd),
        formatMoneyFromUsd(c.spentUsd),
        res,
        res > 0 ? formatMoneyFromUsd(cpr) : '-',
        c.humanViews,
        c.reachCount ?? Math.round(c.humanViews * 0.78),
      ]
        .map(sanitizeCsvCell)
        .join(',');
    });
    const csv = `\uFEFF${headers.map(sanitizeCsvCell).join(',')}\n${rows.join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `egygram-ads-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('تم تصدير تقرير الحملات بصيغة CSV بنجاح');
  };

  const exportLeadsCsv = () => {
    if (adLeads.length === 0) return;
    const headers = ['الاسم', 'الهاتف', 'البريد الإلكتروني', 'الحملة', 'ملاحظات', 'التاريخ'];
    const rows = adLeads.map((l) =>
      [l.leadName, l.leadPhone, l.leadEmail, l.campaignTitle, l.leadNote, l.createdAt]
        .map(sanitizeCsvCell)
        .join(',')
    );
    const csv = `\uFEFF${headers.map(sanitizeCsvCell).join(',')}\n${rows.join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `egygram-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('تم تحميل ملف العملاء المحتملين (Leads CSV)');
  };

  // Save Audience
  const handleSaveAudience = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!audName.trim()) return;
    const interestsArr = audInterests
      .split(/[،,]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const estSize = Math.round(audCountries.length * 480000 * ((audAgeMax - audAgeMin) / 25));

    if (isCloudSession && cloudUserId && account.id !== 'local-ad-acc') {
      const res = await createAudienceCloud({
        ownerUserId: cloudUserId,
        adAccountId: account.id,
        name: audName,
        audienceType: audType,
        countries: audCountries,
        cities: audCities,
        ageMin: audAgeMin,
        ageMax: audAgeMax,
        gender: audGender,
        interests: interestsArr,
        estimatedSize: estSize,
      });
      if (res.error || !res.audience) {
        notify(res.error || 'تعذر حفظ الجمهور');
        return;
      }
      setAudiences((prev) => [res.audience!, ...prev]);
    } else {
      setAudiences((prev) => [
        {
          id: `aud-${Date.now()}`,
          name: audName.trim(),
          audienceType: audType,
          countries: audCountries,
          cities: audCities,
          ageMin: audAgeMin,
          ageMax: audAgeMax,
          gender: audGender,
          interests: interestsArr,
          estimatedSize: estSize,
          createdAt: 'الآن',
        },
        ...prev,
      ]);
    }
    setAudName('');
    notify('تم حفظ الجمهور المستهدف ويمكنك اختياره في أي مجموعة إعلانية');
  };

  // Create Pixel
  const handleCreatePixel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pixelName.trim()) return;
    if (isCloudSession && cloudUserId && account.id !== 'local-ad-acc') {
      const res = await createPixelCloud({
        ownerUserId: cloudUserId,
        adAccountId: account.id,
        name: pixelName,
        domain: pixelDomain,
      });
      if (res.error || !res.pixel) {
        notify(res.error || 'تعذر إنشاء Egygram Pixel');
        return;
      }
      setPixels((prev) => [res.pixel!, ...prev]);
    } else {
      setPixels((prev) => [
        {
          id: `px-${Date.now()}`,
          pixelCode: `EGY-PX-${Math.floor(100000000 + Math.random() * 899999999)}`,
          name: pixelName.trim(),
          domain: pixelDomain.trim() || 'mystore.com',
          status: 'active',
          eventsCount: 0,
          createdAt: 'الآن',
        },
        ...prev,
      ]);
    }
    setPixelName('');
    setPixelDomain('');
    notify('تم إنشاء Egygram Pixel بنجاح! انسخ الكود وأضفه في متجرك.');
  };

  // Add PCI-Safe Payment Method
  const handleAddPaymentMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    const meta = PAYMENT_TYPE_META[newMethodType];
    const cleanLast4 = meta.isCard
      ? cardLast4Input.replace(/\D/g, '').slice(-4)
      : walletIdentifier.replace(/\s+/g, '').slice(-4);
    if (meta.isCard && cleanLast4.length !== 4) {
      notify('أدخل آخر 4 أرقام للبطاقة فقط للتحقق الآمن عبر البوابة');
      return;
    }
    if (!meta.isCard && walletIdentifier.trim().length < 4) {
      notify('أدخل معرّف المحفظة أو إنستاباي الصحيح');
      return;
    }
    const label = meta.isCard
      ? `${meta.label} •••• ${cleanLast4}`
      : `${meta.label} · ${walletIdentifier.trim()}`;

    if (isCloudSession && cloudUserId && account.id !== 'local-ad-acc') {
      const res = await addAdPaymentMethodCloud({
        ownerUserId: cloudUserId,
        adAccountId: account.id,
        methodType: newMethodType,
        label,
        last4: cleanLast4,
        expMonth: meta.isCard ? Number(cardExpMonth) : undefined,
        expYear: meta.isCard ? Number(cardExpYear) : undefined,
        holderName: cardHolder.trim() || activeIdentity.name,
        gatewayProvider: meta.provider,
        isDefault: makeDefaultMethod,
      });
      if (res.error || !res.method) {
        notify(res.error || 'تعذر حفظ وسيلة الدفع');
        return;
      }
      setPaymentMethods((prev) =>
        makeDefaultMethod
          ? [res.method!, ...prev.map((m) => ({ ...m, isDefault: false }))]
          : [res.method!, ...prev]
      );
    } else {
      const localM: AdPaymentMethodRecord = {
        id: `pm-${Date.now()}`,
        adAccountId: account.id,
        methodType: newMethodType,
        label,
        last4: cleanLast4,
        expMonth: meta.isCard ? Number(cardExpMonth) : undefined,
        expYear: meta.isCard ? Number(cardExpYear) : undefined,
        holderName: cardHolder.trim() || activeIdentity.name,
        gatewayProvider: meta.provider,
        isDefault: makeDefaultMethod,
        status: 'verified',
        createdAt: 'الآن',
      };
      setPaymentMethods((prev) =>
        makeDefaultMethod ? [localM, ...prev.map((m) => ({ ...m, isDefault: false }))] : [localM, ...prev]
      );
    }
    setCardLast4Input('');
    setWalletIdentifier('');
    setAddCardModalOpen(false);
    notify('تم ربط وسيلة الدفع بحسابك الإعلاني بشكل آمن ومشفّر (PCI-DSS)');
  };

  // Top-Up Ad Credit Invoice
  const handleTopupAdCredit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericVal = Number(topupAmountDisplay);
    if (!Number.isFinite(numericVal) || numericVal < 5) return;
    const defaultPm = paymentMethods.find((m) => m.isDefault) || paymentMethods[0];
    const pmLabel = defaultPm?.label || 'بطاقة بنكية (بوابة الويب المباشرة)';
    const amountCents = Math.round(numericVal * 100);

    if (isCloudSession && cloudUserId) {
      const res = await createAdCreditInvoiceCloud({
        amountCents,
        currency: account.currency,
        paymentMethodLabel: pmLabel,
      });
      if (res.error || !res.invoice) {
        notify(res.error || 'تعذر إنشاء طلب شحن الرصيد الإعلاني');
        return;
      }
      setInvoices((prev) => [res.invoice!, ...prev]);
    } else {
      setInvoices((prev) => [
        {
          id: `inv-${Date.now()}`,
          invoiceNumber: `INV-EGY-${Date.now().toString().slice(-6)}`,
          entryType: 'credit_topup',
          amountCents,
          currency: account.currency,
          paymentMethodLabel: pmLabel,
          campaignTitle: 'شحن رصيد الحساب الإعلاني (الويب المباشر)',
          status: 'pending',
          createdAt: 'الآن',
        },
        ...prev,
      ]);
    }
    setTopupModalOpen(false);
    notify('تم إصدار فاتورة شحن الرصيد الإعلاني — ستتفعّل فوراً عند ربط مفاتيح بوابة الدفع الحية (Kashier / Paymob)');
  };

  // Save Account Settings
  const handleSaveAccountSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const capNumeric = Math.max(50, Number(settingsSpendCap) || 1000);
    const thrNumeric = Math.max(10, Number(settingsThreshold) || 20);
    const capUsd = settingsCurrency === 'EGP' ? capNumeric / fx : capNumeric;
    const thrUsd = settingsCurrency === 'EGP' ? thrNumeric / fx : thrNumeric;

    if (isCloudSession && account.id !== 'local-ad-acc') {
      const res = await updateAdAccountSettingsCloud(account.id, {
        businessName: settingsBusinessName,
        currency: settingsCurrency,
        timezone: settingsTimezone,
        spendCapUsd: capUsd,
        billingThresholdUsd: thrUsd,
      });
      if (!res.ok) {
        notify(res.error || 'تعذر حفظ الإعدادات');
        return;
      }
    }
    setAccount((prev) => ({
      ...prev,
      businessName: settingsBusinessName.trim() || prev.businessName,
      currency: settingsCurrency,
      timezone: settingsTimezone,
      spendCapUsd: +capUsd.toFixed(2),
      billingThresholdUsd: +thrUsd.toFixed(2),
    }));
    notify('تم حفظ إعدادات الحساب الإعلاني بنجاح');
  };

  const handleSortClick = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const renderDeliveryCell = (status: AdEntityStatus, note?: string) => {
    if (status === 'active') {
      return (
        <span className="eg-ads-delivery">
          <span className="eg-ads-dot is-active" />
          <span>نشطة</span>
        </span>
      );
    }
    if (status === 'draft') {
      return (
        <span className="eg-ads-delivery">
          <span className="eg-ads-dot is-draft" />
          <span>مسودة</span>
        </span>
      );
    }
    if (status === 'error') {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span className="eg-ads-delivery">
            <span className="eg-ads-dot is-error" />
            <span>لا يتم عرضه</span>
          </span>
          <span className="eg-ads-error-pill">{note || 'خطأ في الإعلان'}</span>
        </div>
      );
    }
    return (
      <span className="eg-ads-delivery">
        <span className="eg-ads-dot is-paused" />
        <span>متوقف</span>
      </span>
    );
  };

  // Breakdown segments for visual drill-down inside table
  const getBreakdownSlices = (c: AdCampaign) => {
    if (breakdown === 'country') {
      const codes = c.targetCountries?.length ? c.targetCountries : ['EG', 'SA'];
      return codes.map((code, idx) => ({
        label: COUNTRY_CHIPS.find((x) => x.code === code)?.label || code,
        ratio: idx === 0 ? 0.62 : 0.38 / Math.max(1, codes.length - 1),
      }));
    }
    if (breakdown === 'age') {
      return [
        { label: '18 — 24 سنة', ratio: 0.28 },
        { label: '25 — 34 سنة', ratio: 0.46 },
        { label: '35 — 44 سنة', ratio: 0.26 },
      ];
    }
    if (breakdown === 'placement') {
      const pls = c.placements?.length ? c.placements : ['feed', 'reels'];
      return pls.map((p, idx) => ({
        label: PLACEMENT_OPTIONS.find((x) => x.id === p)?.label || p,
        ratio: idx === 0 ? 0.55 : 0.45 / Math.max(1, pls.length - 1),
      }));
    }
    return [];
  };

  const toggleAllRows = (checked: boolean) => {
    if (hierarchyTab === 'campaigns') {
      setSelectedCampaignIds(checked ? filteredCampaigns.map((c) => c.id) : []);
    } else if (hierarchyTab === 'adsets') {
      setSelectedAdSetIds(checked ? filteredAdSets.map((s) => s.id) : []);
    } else {
      setSelectedCreativeIds(checked ? filteredCreatives.map((a) => a.id) : []);
    }
  };

  return (
    <div className="eg-ads-shell">
      {/* ==================== RIGHT RTL BUSINESS SIDEBAR ==================== */}
      <aside className="eg-ads-sidebar" aria-label="قائمة مدير إعلانات إيجي غرام">
        <div>
          <div className="eg-ads-brand-box">
            <div className="eg-ads-brand-row">
              <EgygramLockup size="sm" theme={theme} />
              <span className="eg-ads-brand-sub">للأعمال</span>
            </div>
            <div className="eg-ads-brand-title">مدير الإعلانات</div>
            <div className="eg-ads-account-pill">
              <img
                src={activeIdentity.avatar}
                alt={activeIdentity.name}
                className="avatar-circle"
                style={{ width: 28, height: 28 }}
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {account.businessName}
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--text-secondary)' }} dir="ltr">
                  <span style={{ unicodeBidi: 'isolate' }}>{account.accountCode}</span>
                </div>
              </div>
            </div>
          </div>

          <nav className="eg-ads-nav">
            <button
              type="button"
              className={`eg-ads-nav-btn ${section === 'overview' ? 'is-active' : ''}`}
              onClick={() => setSection('overview')}
            >
              <ChartBarIcon size={18} active={section === 'overview'} />
              <span>نظرة عامة على الحساب</span>
            </button>

            <button
              type="button"
              className={`eg-ads-nav-btn ${section === 'campaigns' ? 'is-active' : ''}`}
              onClick={() => setSection('campaigns')}
            >
              <GridIcon size={18} />
              <span>الحملات الإعلانية</span>
              <span className="eg-ads-nav-badge tabular-nums">{allCampaigns.length}</span>
            </button>

            <button
              type="button"
              className={`eg-ads-nav-btn ${section === 'reports' ? 'is-active' : ''}`}
              onClick={() => setSection('reports')}
            >
              <MegaphoneIcon size={18} />
              <span>تقارير الإعلانات والعملاء</span>
              {adLeads.length > 0 ? (
                <span className="eg-ads-nav-badge tabular-nums">{adLeads.length}</span>
              ) : null}
            </button>

            <button
              type="button"
              className={`eg-ads-nav-btn ${section === 'audiences' ? 'is-active' : ''}`}
              onClick={() => setSection('audiences')}
            >
              <UsersIcon size={18} />
              <span>الجماهير</span>
              {audiences.length > 0 ? (
                <span className="eg-ads-nav-badge tabular-nums">{audiences.length}</span>
              ) : null}
            </button>

            <button
              type="button"
              className={`eg-ads-nav-btn ${section === 'events' ? 'is-active' : ''}`}
              onClick={() => setSection('events')}
            >
              <TargetIcon size={18} />
              <span>مدير الأحداث (Pixel)</span>
              {pixels.length > 0 ? (
                <span className="eg-ads-nav-badge tabular-nums">{pixels.length}</span>
              ) : null}
            </button>

            <button
              type="button"
              className={`eg-ads-nav-btn ${section === 'billing' ? 'is-active' : ''}`}
              onClick={() => setSection('billing')}
            >
              <WalletIcon size={18} active={section === 'billing'} />
              <span>الفوترة وعمليات الدفع</span>
            </button>

            <button
              type="button"
              className={`eg-ads-nav-btn ${section === 'settings' ? 'is-active' : ''}`}
              onClick={() => setSection('settings')}
            >
              <SettingsIcon size={18} active={section === 'settings'} />
              <span>إعدادات الإعلانات</span>
            </button>
          </nav>
        </div>

        <div className="eg-ads-sidebar-foot">
          <button
            type="button"
            className="eg-ads-btn"
            style={{ width: '100%', justifyContent: 'space-between' }}
            onClick={onOpenWallet}
          >
            <span>رصيد النجوم 3D</span>
            <span className="tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
              {starsBalance.toLocaleString('en-US')} ★
            </span>
          </button>
          {onBackToApp ? (
            <button
              type="button"
              className="eg-ads-btn"
              style={{ width: '100%' }}
              onClick={onBackToApp}
            >
              <ChevronRightIcon size={15} />
              <span>العودة إلى إيجي غرام</span>
            </button>
          ) : null}
        </div>
      </aside>

      {/* ==================== MAIN BUSINESS STAGE ==================== */}
      <div className="eg-ads-main">
        {/* Global Top Business Action Bar */}
        <header className="eg-ads-topbar">
          <div className="eg-ads-topbar-group">
            {onBackToApp ? (
              <button
                type="button"
                className="eg-ads-btn"
                onClick={onBackToApp}
                title="العودة إلى المنصة"
              >
                <ChevronRightIcon size={15} />
                <span>الرئيسية</span>
              </button>
            ) : null}

            <div className="eg-ads-score-pill" title="مؤشر جودة إعداد الحساب الإعلاني">
              <span className="eg-ads-score-ring tabular-nums">{account.opportunityScore}</span>
              <span>مجموع نقاط الفرص</span>
            </div>

            <button
              type="button"
              className="eg-ads-btn"
              onClick={() =>
                setAccount((prev) => ({
                  ...prev,
                  currency: prev.currency === 'EGP' ? 'USD' : 'EGP',
                }))
              }
              title="تبديل عملة العرض بين الجنيه المصري والدولار"
            >
              <span>العملة:</span>
              <span dir="ltr" style={{ unicodeBidi: 'isolate', color: 'var(--accent-blue)' }}>
                {account.currency === 'EGP' ? 'EGP (ج.م.)' : 'USD ($)'}
              </span>
            </button>
          </div>

          <div className="eg-ads-topbar-group">
            <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
              آخر تحديث: {lastRefreshedAt}
            </span>
            <button
              type="button"
              className="eg-ads-btn"
              disabled={loadingBundle}
              onClick={() => void loadCloudBundle()}
              title="تحديث البيانات من السحابة"
            >
              <RefreshIcon size={14} />
              <span>{loadingBundle ? 'جاري التحديث...' : 'تحديث'}</span>
            </button>
            {draftCampaigns.length > 0 ? (
              <>
                <button
                  type="button"
                  className="eg-ads-btn is-danger"
                  onClick={handleDiscardDrafts}
                >
                  <TrashIcon size={14} />
                  <span>تجاهل المسودات</span>
                </button>
                <button
                  type="button"
                  className="eg-ads-btn is-publish"
                  disabled={savingCampaign}
                  onClick={() => void handlePublishAllDrafts()}
                >
                  <CheckCircleIcon size={14} />
                  <span>مراجعة ونشر ({draftCampaigns.length})</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className="eg-ads-btn is-create"
                onClick={() => openNewCampaignDrawer()}
              >
                <PlusSquareIcon size={15} />
                <span>إنشاء حملة جديدة</span>
              </button>
            )}
          </div>
        </header>

        <div className="eg-ads-body">
          {/* ==================== SECTION 1: ACCOUNT OVERVIEW ==================== */}
          {section === 'overview' && (
            <>
              <div className="eg-ads-kpi-grid">
                <div className="eg-ads-kpi-card">
                  <span className="eg-ads-kpi-label">إجمالي المبلغ الذي تم إنفاقه</span>
                  <span className="eg-ads-kpi-value tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    {formatMoneyFromUsd(totals.totalSpent)}
                  </span>
                  <span className="eg-ads-cell-sub">من إجمالي ميزانيات {formatMoneyFromUsd(totals.totalBudget)}</span>
                </div>
                <div className="eg-ads-kpi-card">
                  <span className="eg-ads-kpi-label">إجمالي النتائج المحققة</span>
                  <span className="eg-ads-kpi-value tabular-nums" style={{ color: 'var(--accent-blue)' }}>
                    {totals.totalResults.toLocaleString('en-US')}
                  </span>
                  <span className="eg-ads-cell-sub">
                    متوسط التكلفة للنتيجة:{' '}
                    <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                      {totals.totalResults > 0 ? formatMoneyFromUsd(totals.avgCprUsd) : '—'}
                    </span>
                  </span>
                </div>
                <div className="eg-ads-kpi-card">
                  <span className="eg-ads-kpi-label">مرات الظهور والوصول</span>
                  <span className="eg-ads-kpi-value tabular-nums">
                    {totals.totalImpressions.toLocaleString('en-US')}
                  </span>
                  <span className="eg-ads-cell-sub">
                    الوصول الفريد: {totals.totalReach.toLocaleString('en-US')} شخص
                  </span>
                </div>
                <div className="eg-ads-kpi-card">
                  <span className="eg-ads-kpi-label">الرصيد الإعلاني ووسائل الدفع</span>
                  <span className="eg-ads-kpi-value tabular-nums" style={{ color: '#16A34A' }} dir="ltr">
                    <span style={{ unicodeBidi: 'isolate' }}>{formatMoneyFromUsd(account.adBalanceUsd)}</span>
                  </span>
                  <span className="eg-ads-cell-sub">
                    {paymentMethods.length > 0
                      ? `${paymentMethods.length} وسيلة دفع مربوطة`
                      : 'أضف Visa أو ميزة أو إنستاباي من الفوترة'}
                  </span>
                </div>
              </div>

              <div className="eg-ads-two-col">
                <div className="eg-ads-panel">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <strong style={{ fontSize: 15 }}>توصيات رفع نقاط الفرص ({account.opportunityScore}/100)</strong>
                    <SparklesIcon size={16} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div className="eg-ads-card-tile">
                      <div>
                        <strong style={{ fontSize: 13 }}>تفعيل Egygram Pixel لتتبع المبيعات</strong>
                        <div className="eg-ads-cell-sub">
                          {pixels.length > 0
                            ? `مفعّل (${pixels.length} Pixel متصل بحسابك الإعلاني)`
                            : 'اربط متجرك لتقليل تكلفة التحويل وقياس المبيعات بدقة'}
                        </div>
                      </div>
                      <button type="button" className="eg-ads-btn" onClick={() => setSection('events')}>
                        {pixels.length > 0 ? 'إدارة' : 'تفعيل'}
                      </button>
                    </div>

                    <div className="eg-ads-card-tile">
                      <div>
                        <strong style={{ fontSize: 13 }}>ربط وسيلة دفع مباشرة (0% عمولة متاجر)</strong>
                        <div className="eg-ads-cell-sub">
                          {paymentMethods.length > 0
                            ? `الافتراضية: ${paymentMethods[0].label}`
                            : 'أضف Visa / Mastercard / ميزة / إنستاباي عبر بوابة الويب'}
                        </div>
                      </div>
                      <button type="button" className="eg-ads-btn" onClick={() => setSection('billing')}>
                        الفوترة
                      </button>
                    </div>

                    <div className="eg-ads-card-tile">
                      <div>
                        <strong style={{ fontSize: 13 }}>تشغيل اختبار A/B للحملات النشطة</strong>
                        <div className="eg-ads-cell-sub">قارن بين إعلانين أو جمهورين لمعرفة أقل تكلفة لكل نتيجة</div>
                      </div>
                      <button
                        type="button"
                        className="eg-ads-btn is-publish"
                        onClick={() => {
                          setSection('campaigns');
                          handleCreateAbTest();
                        }}
                      >
                        اختبار A/B
                      </button>
                    </div>
                  </div>
                </div>

                <div className="eg-ads-panel">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <strong style={{ fontSize: 15 }}>ملخص صحة الحساب والحملات</strong>
                    <button type="button" className="eg-ads-btn" onClick={() => setSection('campaigns')}>
                      فتح الجدول الكامل
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>الحملات النشطة الآن</span>
                      <strong className="tabular-nums" style={{ color: '#16A34A' }}>{totals.activeCount}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>المسودات بانتظار النشر</span>
                      <strong className="tabular-nums">{draftCampaigns.length}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>المجموعات الإعلانية (Ad Sets)</span>
                      <strong className="tabular-nums">{allAdSets.length}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>الإعلانات النشطة والإبداعية (Ads)</span>
                      <strong className="tabular-nums">{allCreatives.length}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>العملاء المحتملون المسجلون (Leads)</span>
                      <strong className="tabular-nums" style={{ color: 'var(--accent-blue)' }}>{adLeads.length}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-secondary)' }}>حالة الحساب الإعلاني</span>
                      <strong style={{ color: '#16A34A' }}>نشط ومؤهل للعرض</strong>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ==================== SECTION 2: META-STYLE 3-TIER CAMPAIGNS MANAGER ==================== */}
          {section === 'campaigns' && (
            <>
              {/* Search, Quick Filter Pills & Date Range Bar */}
              <div className="eg-ads-filter-bar">
                <div className="eg-ads-search-box">
                  <SearchIcon size={15} />
                  <input
                    type="search"
                    placeholder="ابحث بالاسم أو المعرّف أو الدولة أو قم بالتصفية..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  {(
                    [
                      { id: 'all', label: 'الكل' },
                      { id: 'active', label: 'الإعلانات النشطة' },
                      { id: 'draft', label: `مسودات (${draftCampaigns.length})` },
                      { id: 'paused', label: 'متوقفة' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`eg-ads-filter-chip ${statusFilter === f.id ? 'is-active' : ''}`}
                      onClick={() => setStatusFilter(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}

                  <select
                    className="eg-ads-toolbar-select"
                    value={dateRange}
                    onChange={(e) => setDateRange(e.target.value as typeof dateRange)}
                    aria-label="الفترة الزمنية"
                  >
                    <option value="7d">آخر 7 أيام</option>
                    <option value="30d">آخر 30 يوماً</option>
                    <option value="month">هذا الشهر</option>
                    <option value="all">طوال المدة</option>
                  </select>
                </div>
              </div>

              {/* 3-Tier Hierarchy Sheet Card */}
              <div className="eg-ads-sheet-card">
                {/* 3 Folder Tabs: Campaigns -> Ad Sets -> Ads */}
                <div className="eg-ads-tier-tabs" role="tablist" aria-label="مستويات إدارة الإعلانات">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={hierarchyTab === 'campaigns'}
                    className={`eg-ads-tier-tab ${hierarchyTab === 'campaigns' ? 'is-active' : ''}`}
                    onClick={() => setHierarchyTab('campaigns')}
                  >
                    <span>الحملات الإعلانية</span>
                    <span className="eg-ads-tier-count tabular-nums">
                      {selectedCampaignIds.length > 0
                        ? `محدد ${selectedCampaignIds.length}`
                        : filteredCampaigns.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={hierarchyTab === 'adsets'}
                    className={`eg-ads-tier-tab ${hierarchyTab === 'adsets' ? 'is-active' : ''}`}
                    onClick={() => setHierarchyTab('adsets')}
                  >
                    <span>المجموعات الإعلانية</span>
                    <span className="eg-ads-tier-count tabular-nums">{filteredAdSets.length}</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={hierarchyTab === 'ads'}
                    className={`eg-ads-tier-tab ${hierarchyTab === 'ads' ? 'is-active' : ''}`}
                    onClick={() => setHierarchyTab('ads')}
                  >
                    <span>الإعلانات</span>
                    <span className="eg-ads-tier-count tabular-nums">{filteredCreatives.length}</span>
                  </button>
                </div>

                {/* Action Toolbar (+Create, Duplicate, Edit, A/B Test, Columns, Breakdown, Export) */}
                <div className="eg-ads-toolbar">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="eg-ads-btn is-create"
                      onClick={() => openNewCampaignDrawer()}
                    >
                      <PlusSquareIcon size={15} />
                      <span>+ إنشاء</span>
                    </button>

                    <button
                      type="button"
                      className="eg-ads-btn"
                      disabled={selectedCampaignIds.length === 0}
                      onClick={() => handleDuplicateSelected()}
                    >
                      <CopyIcon size={14} />
                      <span>تكرار</span>
                    </button>

                    <button
                      type="button"
                      className="eg-ads-btn"
                      disabled={selectedCampaignIds.length !== 1}
                      onClick={() => {
                        const target = allCampaigns.find((c) => c.id === selectedCampaignIds[0]);
                        if (target) openEditCampaignDrawer(target);
                      }}
                    >
                      <SlidersIcon size={14} />
                      <span>تعديل</span>
                    </button>

                    <button
                      type="button"
                      className="eg-ads-btn"
                      onClick={handleCreateAbTest}
                    >
                      <SparklesIcon size={14} />
                      <span>اختبار A/B</span>
                    </button>

                    {selectedCampaignIds.length > 0 ? (
                      <button
                        type="button"
                        className="eg-ads-btn"
                        onClick={() => {
                          setSelectedCampaignIds([]);
                          setSelectedAdSetIds([]);
                          setSelectedCreativeIds([]);
                        }}
                      >
                        إلغاء التحديد ({selectedCampaignIds.length})
                      </button>
                    ) : null}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                    <select
                      className="eg-ads-toolbar-select"
                      value={columnsPreset}
                      onChange={(e) => setColumnsPreset(e.target.value as ColumnsPreset)}
                      aria-label="الأعمدة"
                    >
                      <option value="performance">الأعمدة: الأداء</option>
                      <option value="engagement">الأعمدة: التفاعل والنقرات</option>
                      <option value="conversions">الأعمدة: التحويلات والعملاء</option>
                    </select>

                    <select
                      className="eg-ads-toolbar-select"
                      value={breakdown}
                      onChange={(e) => setBreakdown(e.target.value as BreakdownMode)}
                      aria-label="التقسيم"
                    >
                      <option value="none">التقسيم: بدون</option>
                      <option value="country">التقسيم: حسب الدولة</option>
                      <option value="age">التقسيم: حسب العمر</option>
                      <option value="placement">التقسيم: حسب الموضع</option>
                    </select>

                    <button type="button" className="eg-ads-btn" onClick={exportCampaignsCsv}>
                      <DownloadIcon size={14} />
                      <span>تصدير</span>
                    </button>
                  </div>
                </div>

                {/* ==================== LEVEL 1 TABLE: CAMPAIGNS ==================== */}
                {hierarchyTab === 'campaigns' && (
                  <div className="eg-ads-table-wrap">
                    <table className="eg-ads-table">
                      <thead>
                        <tr>
                          <th style={{ width: 38 }}>
                            <input
                              type="checkbox"
                              aria-label="تحديد جميع الحملات"
                              checked={
                                filteredCampaigns.length > 0 &&
                                selectedCampaignIds.length === filteredCampaigns.length
                              }
                              onChange={(e) => toggleAllRows(e.target.checked)}
                            />
                          </th>
                          <th style={{ width: 58 }}>تشغيل</th>
                          <th className="is-sortable" onClick={() => handleSortClick('name')}>
                            الحملة الإعلانية {sortField === 'name' ? (sortAsc ? '↑' : '↓') : ''}
                          </th>
                          <th>العرض</th>
                          <th>استراتيجية الميزانية</th>
                          <th className="is-sortable" onClick={() => handleSortClick('budget')}>
                            الميزانية {sortField === 'budget' ? (sortAsc ? '↑' : '↓') : ''}
                          </th>
                          <th>إعداد الإسناد</th>
                          <th className="is-sortable" onClick={() => handleSortClick('results')}>
                            النتائج {sortField === 'results' ? (sortAsc ? '↑' : '↓') : ''}
                          </th>
                          <th className="is-sortable" onClick={() => handleSortClick('cpr')}>
                            التكلفة لكل نتيجة {sortField === 'cpr' ? (sortAsc ? '↑' : '↓') : ''}
                          </th>
                          <th className="is-sortable" onClick={() => handleSortClick('spent')}>
                            المبلغ الذي تم إنفاقه {sortField === 'spent' ? (sortAsc ? '↑' : '↓') : ''}
                          </th>
                          <th className="is-sortable" onClick={() => handleSortClick('impressions')}>
                            {columnsPreset === 'engagement' ? 'النقرات / CTR' : 'مرات الظهور'}{' '}
                            {sortField === 'impressions' ? (sortAsc ? '↑' : '↓') : ''}
                          </th>
                          <th className="is-sortable" onClick={() => handleSortClick('reach')}>
                            الوصول {sortField === 'reach' ? (sortAsc ? '↑' : '↓') : ''}
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredCampaigns.length === 0 ? (
                          <tr>
                            <td colSpan={12} style={{ textAlign: 'center', padding: '42px 16px' }}>
                              <strong style={{ display: 'block', fontSize: 15, marginBottom: 6 }}>
                                لا توجد حملات إعلانية مطابقة حالياً
                              </strong>
                              <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                                اضغط زر «+ إنشاء» الأخضر بالأعلى لإطلاق أول حملة احترافية بـ 3 مستويات.
                              </span>
                            </td>
                          </tr>
                        ) : (
                          filteredCampaigns.map((camp) => {
                            const checked = selectedCampaignIds.includes(camp.id);
                            const results = getCampaignResults(camp);
                            const cpr = results > 0 ? camp.spentUsd / results : 0;
                            const reach = camp.reachCount ?? Math.round(camp.humanViews * 0.78);
                            const ctr =
                              camp.humanViews > 0
                                ? (((camp.clicksCount || 0) / camp.humanViews) * 100).toFixed(2)
                                : '0.00';
                            const slices = breakdown !== 'none' ? getBreakdownSlices(camp) : [];

                            return (
                              <React.Fragment key={camp.id}>
                                <tr className={checked ? 'is-selected' : ''}>
                                  <td>
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={(e) => {
                                        setSelectedCampaignIds((prev) =>
                                          e.target.checked
                                            ? [...prev, camp.id]
                                            : prev.filter((id) => id !== camp.id)
                                        );
                                      }}
                                    />
                                  </td>
                                  <td>
                                    <button
                                      type="button"
                                      className={`eg-ads-switch ${camp.status === 'active' ? 'is-on' : ''}`}
                                      disabled={camp.status === 'draft'}
                                      onClick={() => onToggleCampaignStatus(camp.id)}
                                      aria-label={`تشغيل أو إيقاف ${camp.title}`}
                                    >
                                      <span className="eg-ads-switch-knob" />
                                    </button>
                                  </td>
                                  <td style={{ minWidth: 230 }}>
                                    <span className="eg-ads-row-name">
                                      {camp.title}
                                      {camp.abTestEnabled ? (
                                        <span
                                          style={{
                                            marginInlineStart: 6,
                                            fontSize: 10,
                                            padding: '1px 6px',
                                            borderRadius: 999,
                                            background: 'rgba(24,119,242,0.12)',
                                            color: 'var(--accent-blue)',
                                          }}
                                        >
                                          A/B
                                        </span>
                                      ) : null}
                                    </span>
                                    <div className="eg-ads-row-actions">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setSelectedCampaignIds([camp.id]);
                                          setHierarchyTab('adsets');
                                        }}
                                      >
                                        المجموعات
                                      </button>
                                      <span>·</span>
                                      <button type="button" onClick={() => openEditCampaignDrawer(camp)}>
                                        تعديل
                                      </button>
                                      <span>·</span>
                                      <button type="button" onClick={() => handleDuplicateSelected(camp)}>
                                        تكرار
                                      </button>
                                      <span>·</span>
                                      <button type="button" onClick={() => setSection('reports')}>
                                        رسوم بيانية
                                      </button>
                                    </div>
                                  </td>
                                  <td>{renderDeliveryCell(camp.status, camp.deliveryNote)}</td>
                                  <td>
                                    <span>
                                      {camp.budgetStrategy === 'cbo'
                                        ? 'ميزانية الحملة المشتركة (CBO)'
                                        : 'ميزانية المجموعة الإعلانية'}
                                    </span>
                                    <span className="eg-ads-cell-sub">
                                      {camp.bidStrategy === 'cost_cap'
                                        ? 'حد للتكلفة'
                                        : camp.bidStrategy === 'bid_cap'
                                          ? 'حد لعرض السعر'
                                          : 'أكبر حجم (تلقائي)'}
                                    </span>
                                  </td>
                                  <td className="tabular-nums">
                                    <span dir="ltr" style={{ unicodeBidi: 'isolate', fontWeight: 700 }}>
                                      {formatMoneyFromUsd(camp.budgetUsd)}
                                    </span>
                                    <span className="eg-ads-cell-sub">
                                      {camp.budgetType === 'daily' ? 'يومياً' : 'طوال المدة'}
                                    </span>
                                  </td>
                                  <td style={{ maxWidth: 165 }}>
                                    <span>{camp.attributionSetting || ATTRIBUTION_OPTIONS[0]}</span>
                                  </td>
                                  <td className="tabular-nums">
                                    <strong>{results > 0 ? results.toLocaleString('en-US') : '—'}</strong>
                                    <span className="eg-ads-cell-sub">
                                      {getGoalResultLabel(camp.campaignGoal)}
                                    </span>
                                  </td>
                                  <td className="tabular-nums">
                                    {results > 0 ? (
                                      <>
                                        <span dir="ltr" style={{ unicodeBidi: 'isolate', fontWeight: 700 }}>
                                          {formatMoneyFromUsd(cpr)}
                                        </span>
                                        <span className="eg-ads-cell-sub">لكل نتيجة</span>
                                      </>
                                    ) : (
                                      '—'
                                    )}
                                  </td>
                                  <td className="tabular-nums">
                                    <span dir="ltr" style={{ unicodeBidi: 'isolate', fontWeight: 700 }}>
                                      {formatMoneyFromUsd(camp.spentUsd)}
                                    </span>
                                  </td>
                                  <td className="tabular-nums">
                                    {columnsPreset === 'engagement' ? (
                                      <>
                                        <strong>{(camp.clicksCount || 0).toLocaleString('en-US')}</strong>
                                        <span className="eg-ads-cell-sub" dir="ltr">
                                          <span style={{ unicodeBidi: 'isolate' }}>CTR {ctr}%</span>
                                        </span>
                                      </>
                                    ) : (
                                      camp.humanViews.toLocaleString('en-US')
                                    )}
                                  </td>
                                  <td className="tabular-nums">{reach.toLocaleString('en-US')}</td>
                                </tr>

                                {slices.map((sl) => (
                                  <tr key={`${camp.id}-${sl.label}`} className="eg-ads-breakdown-row">
                                    <td />
                                    <td />
                                    <td style={{ paddingInlineStart: 28 }}>↳ {sl.label}</td>
                                    <td>—</td>
                                    <td>—</td>
                                    <td>—</td>
                                    <td>—</td>
                                    <td className="tabular-nums">
                                      {Math.round(results * sl.ratio).toLocaleString('en-US')}
                                    </td>
                                    <td>—</td>
                                    <td className="tabular-nums" dir="ltr">
                                      <span style={{ unicodeBidi: 'isolate' }}>
                                        {formatMoneyFromUsd(camp.spentUsd * sl.ratio)}
                                      </span>
                                    </td>
                                    <td className="tabular-nums">
                                      {Math.round(camp.humanViews * sl.ratio).toLocaleString('en-US')}
                                    </td>
                                    <td className="tabular-nums">
                                      {Math.round(reach * sl.ratio).toLocaleString('en-US')}
                                    </td>
                                  </tr>
                                ))}
                              </React.Fragment>
                            );
                          })
                        )}
                      </tbody>

                      {filteredCampaigns.length > 0 && (
                        <tfoot>
                          <tr>
                            <td colSpan={5}>
                              إجمالي النتائج من {filteredCampaigns.length} حملة إعلانية
                            </td>
                            <td className="tabular-nums" dir="ltr">
                              <span style={{ unicodeBidi: 'isolate' }}>
                                {formatMoneyFromUsd(totals.totalBudget)}
                              </span>
                            </td>
                            <td>—</td>
                            <td className="tabular-nums">
                              {totals.totalResults.toLocaleString('en-US')}
                            </td>
                            <td className="tabular-nums" dir="ltr">
                              <span style={{ unicodeBidi: 'isolate' }}>
                                {totals.totalResults > 0 ? formatMoneyFromUsd(totals.avgCprUsd) : '—'}
                              </span>
                            </td>
                            <td className="tabular-nums" dir="ltr">
                              <span style={{ unicodeBidi: 'isolate' }}>
                                {formatMoneyFromUsd(totals.totalSpent)}
                              </span>
                            </td>
                            <td className="tabular-nums">
                              {totals.totalImpressions.toLocaleString('en-US')}
                            </td>
                            <td className="tabular-nums">
                              {totals.totalReach.toLocaleString('en-US')}
                            </td>
                          </tr>
                        </tfoot>
                      )}
                    </table>
                  </div>
                )}

                {/* ==================== LEVEL 2 TABLE: AD SETS ==================== */}
                {hierarchyTab === 'adsets' && (
                  <div className="eg-ads-table-wrap">
                    <table className="eg-ads-table">
                      <thead>
                        <tr>
                          <th style={{ width: 38 }}>
                            <input
                              type="checkbox"
                              checked={
                                filteredAdSets.length > 0 &&
                                selectedAdSetIds.length === filteredAdSets.length
                              }
                              onChange={(e) => toggleAllRows(e.target.checked)}
                            />
                          </th>
                          <th style={{ width: 58 }}>تشغيل</th>
                          <th>المجموعة الإعلانية (Ad Set)</th>
                          <th>العرض</th>
                          <th>الميزانية</th>
                          <th>الجمهور والدول</th>
                          <th>المواضع (Placements)</th>
                          <th>إعداد الإسناد</th>
                          <th>النتائج</th>
                          <th>مرات الظهور</th>
                          <th>الوصول</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredAdSets.length === 0 ? (
                          <tr>
                            <td colSpan={11} style={{ textAlign: 'center', padding: 36, color: 'var(--text-secondary)' }}>
                              لا توجد مجموعات إعلانية في هذا النطاق.
                            </td>
                          </tr>
                        ) : (
                          filteredAdSets.map((s) => (
                            <tr key={s.id}>
                              <td>
                                <input
                                  type="checkbox"
                                  checked={selectedAdSetIds.includes(s.id)}
                                  onChange={(e) =>
                                    setSelectedAdSetIds((prev) =>
                                      e.target.checked ? [...prev, s.id] : prev.filter((x) => x !== s.id)
                                    )
                                  }
                                />
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className={`eg-ads-switch ${s.status === 'active' ? 'is-on' : ''}`}
                                  disabled={s.status === 'draft'}
                                  onClick={() => void handleToggleAdSet(s)}
                                >
                                  <span className="eg-ads-switch-knob" />
                                </button>
                              </td>
                              <td>
                                <span className="eg-ads-row-name">{s.name}</span>
                                <div className="eg-ads-row-actions">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedAdSetIds([s.id]);
                                      setHierarchyTab('ads');
                                    }}
                                  >
                                    عرض الإعلانات
                                  </button>
                                </div>
                              </td>
                              <td>{renderDeliveryCell(s.status, s.deliveryNote)}</td>
                              <td className="tabular-nums">
                                {s.budgetType === 'cbo' ? (
                                  <span>استخدام ميزانية الحملة المشتركة</span>
                                ) : (
                                  <>
                                    <span dir="ltr" style={{ unicodeBidi: 'isolate', fontWeight: 700 }}>
                                      {formatMoneyFromUsd(s.budgetUsd)}
                                    </span>
                                    <span className="eg-ads-cell-sub">
                                      {s.budgetType === 'daily' ? 'يومياً' : 'طوال المدة'}
                                    </span>
                                  </>
                                )}
                              </td>
                              <td>
                                <span>{s.countries.join('، ')} · {s.ageRange}</span>
                                <span className="eg-ads-cell-sub">{s.interests}</span>
                              </td>
                              <td>{s.placements.join(' · ')}</td>
                              <td>{s.attributionSetting}</td>
                              <td className="tabular-nums">{s.resultsCount.toLocaleString('en-US')}</td>
                              <td className="tabular-nums">{s.impressions.toLocaleString('en-US')}</td>
                              <td className="tabular-nums">{s.reach.toLocaleString('en-US')}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* ==================== LEVEL 3 TABLE: ADS / CREATIVES ==================== */}
                {hierarchyTab === 'ads' && (
                  <div className="eg-ads-table-wrap">
                    <table className="eg-ads-table">
                      <thead>
                        <tr>
                          <th style={{ width: 38 }}>
                            <input
                              type="checkbox"
                              checked={
                                filteredCreatives.length > 0 &&
                                selectedCreativeIds.length === filteredCreatives.length
                              }
                              onChange={(e) => toggleAllRows(e.target.checked)}
                            />
                          </th>
                          <th style={{ width: 58 }}>تشغيل</th>
                          <th>الإعلان والمعاينة</th>
                          <th>العرض</th>
                          <th>الهوية المعلنة</th>
                          <th>زر الإجراء (CTA)</th>
                          <th>النتائج</th>
                          <th>النقرات</th>
                          <th>مرات الظهور</th>
                          <th>الإنفاق</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredCreatives.length === 0 ? (
                          <tr>
                            <td colSpan={10} style={{ textAlign: 'center', padding: 36, color: 'var(--text-secondary)' }}>
                              لا توجد إعلانات في هذا النطاق.
                            </td>
                          </tr>
                        ) : (
                          filteredCreatives.map((ad) => (
                            <tr key={ad.id}>
                              <td>
                                <input
                                  type="checkbox"
                                  checked={selectedCreativeIds.includes(ad.id)}
                                  onChange={(e) =>
                                    setSelectedCreativeIds((prev) =>
                                      e.target.checked ? [...prev, ad.id] : prev.filter((x) => x !== ad.id)
                                    )
                                  }
                                />
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className={`eg-ads-switch ${ad.status === 'active' ? 'is-on' : ''}`}
                                  disabled={ad.status === 'draft'}
                                  onClick={() => void handleToggleCreative(ad)}
                                >
                                  <span className="eg-ads-switch-knob" />
                                </button>
                              </td>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  <img
                                    src={ad.mediaUrl || MEDIA.postDesk}
                                    alt=""
                                    style={{ width: 44, height: 44, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                                  />
                                  <div style={{ minWidth: 0 }}>
                                    <span className="eg-ads-row-name">{ad.name}</span>
                                    <span className="eg-ads-cell-sub">{ad.headline || ad.primaryText.slice(0, 48)}</span>
                                  </div>
                                </div>
                              </td>
                              <td>{renderDeliveryCell(ad.status, ad.deliveryNote)}</td>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <span style={{ fontWeight: 600 }}>{ad.identityName}</span>
                                  <VerifiedBadge size={13} />
                                </div>
                              </td>
                              <td>{ad.ctaLabel}</td>
                              <td className="tabular-nums">{ad.resultsCount.toLocaleString('en-US')}</td>
                              <td className="tabular-nums">{ad.clicks.toLocaleString('en-US')}</td>
                              <td className="tabular-nums">{ad.impressions.toLocaleString('en-US')}</td>
                              <td className="tabular-nums" dir="ltr">
                                <span style={{ unicodeBidi: 'isolate' }}>{formatMoneyFromUsd(ad.spentUsd)}</span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {/* ==================== SECTION 3: REPORTS & LEADS CRM ==================== */}
          {section === 'reports' && (
            <>
              <div className="eg-ads-panel">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                  <div>
                    <strong style={{ fontSize: 16 }}>تقارير أداء الحملات مقارنةً بالإنفاق</strong>
                    <div className="eg-ads-cell-sub">مقارنة بصرية فورية لمرات الظهور والنتائج لكل حملة</div>
                  </div>
                  <button type="button" className="eg-ads-btn" onClick={exportCampaignsCsv}>
                    <DownloadIcon size={14} />
                    <span>تصدير التقرير الكامل CSV</span>
                  </button>
                </div>

                {allCampaigns.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 28, color: 'var(--text-secondary)' }}>
                    أطلق حملتك الأولى لعرض الرسوم البيانية وتحليلات الأداء.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {allCampaigns.slice(0, 8).map((c) => {
                      const pct = c.budgetUsd > 0 ? Math.min(100, Math.round((c.spentUsd / c.budgetUsd) * 100)) : 0;
                      const res = getCampaignResults(c);
                      return (
                        <div key={c.id} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                            <strong>{c.title}</strong>
                            <span className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                              {res.toLocaleString('en-US')} نتيجة ·{' '}
                              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                                {formatMoneyFromUsd(c.spentUsd)} / {formatMoneyFromUsd(c.budgetUsd)}
                              </span>
                            </span>
                          </div>
                          <div style={{ height: 9, borderRadius: 999, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
                            <div
                              style={{
                                width: `${Math.max(4, pct)}%`,
                                height: '100%',
                                borderRadius: 999,
                                background: c.status === 'active' ? '#1877F2' : '#94A3B8',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="eg-ads-panel">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                  <div>
                    <strong style={{ fontSize: 16 }}>سجل العملاء المحتملين (Instant Leads CRM)</strong>
                    <div className="eg-ads-cell-sub">العملاء الذين سجلوا بياناتهم مباشرة من إعلانات تجميع الطلبات</div>
                  </div>
                  <button
                    type="button"
                    className="eg-ads-btn"
                    disabled={adLeads.length === 0}
                    onClick={exportLeadsCsv}
                  >
                    <DownloadIcon size={14} />
                    <span>تحميل Leads CSV ({adLeads.length})</span>
                  </button>
                </div>

                {adLeads.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 28, color: 'var(--text-secondary)', fontSize: 13 }}>
                    لا توجد بيانات عملاء مسجلة بعد — أطلق حملة بهدف «العملاء المحتملون (Leads)» لتبدأ باستقبال الأرقام هنا.
                  </div>
                ) : (
                  <div className="eg-ads-table-wrap">
                    <table className="eg-ads-table" style={{ minWidth: 680 }}>
                      <thead>
                        <tr>
                          <th>اسم العميل</th>
                          <th>رقم الهاتف</th>
                          <th>البريد الإلكتروني</th>
                          <th>الحملة</th>
                          <th>ملاحظة</th>
                          <th>التوقيت</th>
                        </tr>
                      </thead>
                      <tbody>
                        {adLeads.map((l) => (
                          <tr key={l.id}>
                            <td style={{ fontWeight: 700 }}>{l.leadName}</td>
                            <td className="tabular-nums" dir="ltr">
                              <span style={{ unicodeBidi: 'isolate' }}>{l.leadPhone}</span>
                            </td>
                            <td dir="ltr">
                              <span style={{ unicodeBidi: 'isolate' }}>{l.leadEmail || '—'}</span>
                            </td>
                            <td>{l.campaignTitle}</td>
                            <td>{l.leadNote || '—'}</td>
                            <td>{l.createdAt}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {/* ==================== SECTION 4: AUDIENCES ==================== */}
          {section === 'audiences' && (
            <div className="eg-ads-two-col">
              <form className="eg-ads-panel" onSubmit={(e) => void handleSaveAudience(e)} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <strong style={{ fontSize: 15 }}>إنشاء جمهور محفوظ / مخصّص جديد</strong>

                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label>اسم الجمهور</label>
                  <input
                    className="form-input"
                    placeholder="مثال: القاهرة والجيزة — مهتمون بالتسوق 22-40"
                    value={audName}
                    onChange={(e) => setAudName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label>نوع الجمهور</label>
                  <select
                    className="form-input"
                    value={audType}
                    onChange={(e) => setAudType(e.target.value as typeof audType)}
                  >
                    <option value="saved">جمهور محفوظ (Saved Audience)</option>
                    <option value="custom">جمهور مخصّص (متفاعلو صفحتك والزوار)</option>
                    <option value="lookalike">جمهور مشابه (Lookalike 1%-3%)</option>
                  </select>
                </div>

                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label>الدول المستهدفة</label>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {COUNTRY_CHIPS.map((c) => {
                      const active = audCountries.includes(c.code);
                      return (
                        <button
                          key={c.code}
                          type="button"
                          className={`eg-ads-filter-chip ${active ? 'is-active' : ''}`}
                          onClick={() =>
                            setAudCountries((prev) =>
                              prev.includes(c.code)
                                ? prev.length > 1
                                  ? prev.filter((x) => x !== c.code)
                                  : prev
                                : [...prev, c.code]
                            )
                          }
                        >
                          {c.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label>المدن / المحافظات (مصر)</label>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {EGYPT_CITIES.map((city) => {
                      const active = audCities.includes(city);
                      return (
                        <button
                          key={city}
                          type="button"
                          className={`eg-ads-filter-chip ${active ? 'is-active' : ''}`}
                          onClick={() =>
                            setAudCities((prev) =>
                              prev.includes(city) ? prev.filter((x) => x !== city) : [...prev, city]
                            )
                          }
                        >
                          {city}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                  <div className="form-field" style={{ marginBottom: 0 }}>
                    <label>العمر من</label>
                    <input
                      type="number"
                      min={13}
                      max={65}
                      className="form-input tabular-nums"
                      value={audAgeMin}
                      onChange={(e) => setAudAgeMin(Number(e.target.value))}
                    />
                  </div>
                  <div className="form-field" style={{ marginBottom: 0 }}>
                    <label>إلى</label>
                    <input
                      type="number"
                      min={18}
                      max={65}
                      className="form-input tabular-nums"
                      value={audAgeMax}
                      onChange={(e) => setAudAgeMax(Number(e.target.value))}
                    />
                  </div>
                  <div className="form-field" style={{ marginBottom: 0 }}>
                    <label>النوع</label>
                    <select
                      className="form-input"
                      value={audGender}
                      onChange={(e) => setAudGender(e.target.value as typeof audGender)}
                    >
                      <option value="all">الكل</option>
                      <option value="male">رجال</option>
                      <option value="female">سيدات</option>
                    </select>
                  </div>
                </div>

                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label>الاهتمامات والسلوك (افصل بفاصلة)</label>
                  <input
                    className="form-input"
                    value={audInterests}
                    onChange={(e) => setAudInterests(e.target.value)}
                  />
                </div>

                <button type="submit" className="eg-ads-btn is-publish" style={{ alignSelf: 'flex-start' }}>
                  حفظ الجمهور للاستخدام في الحملات
                </button>
              </form>

              <div className="eg-ads-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <strong style={{ fontSize: 15 }}>الجماهير المحفوظة ({audiences.length})</strong>
                {audiences.length === 0 ? (
                  <div style={{ color: 'var(--text-secondary)', fontSize: 13, padding: '24px 0' }}>
                    لم تقم بحفظ جماهير بعد — أنشئ جمهورك الأول من النموذج المجاور لتتمكن من اختياره بضغطة واحدة في المجموعات الإعلانية.
                  </div>
                ) : (
                  audiences.map((aud) => (
                    <div key={aud.id} className="eg-ads-card-tile">
                      <div>
                        <strong style={{ fontSize: 13.5 }}>{aud.name}</strong>
                        <div className="eg-ads-cell-sub">
                          {aud.countries.join('، ')} {aud.cities.length ? `(${aud.cities.join('، ')})` : ''} · العمر {aud.ageMin}–{aud.ageMax} · حجم تقديري {aud.estimatedSize.toLocaleString('en-US')}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="eg-ads-btn is-danger"
                        onClick={async () => {
                          setAudiences((prev) => prev.filter((x) => x.id !== aud.id));
                          if (isCloudSession && !aud.id.startsWith('aud-')) {
                            await deleteAudienceCloud(aud.id);
                          }
                        }}
                      >
                        <TrashIcon size={13} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ==================== SECTION 5: EVENTS MANAGER (EGYGRAM PIXEL) ==================== */}
          {section === 'events' && (
            <div className="eg-ads-two-col">
              <form className="eg-ads-panel" onSubmit={(e) => void handleCreatePixel(e)} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <TargetIcon size={18} />
                  <strong style={{ fontSize: 15 }}>إنشاء Egygram Pixel جديد</strong>
                </div>
                <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  أضف كود <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>Egygram Pixel</span> إلى متجرك (Shopify / سلة / زد / WooCommerce / موقعك الخاص) لتتبع زيارات الصفحات وإضافات السلة وعمليات الشراء تلقائياً.
                </p>

                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label>اسم الـ Pixel</label>
                  <input
                    className="form-input"
                    placeholder="مثال: بكسل المتجر الرئيسي"
                    value={pixelName}
                    onChange={(e) => setPixelName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label>دومين الموقع / المتجر</label>
                  <input
                    className="form-input"
                    dir="ltr"
                    placeholder="https://mystore.com"
                    value={pixelDomain}
                    onChange={(e) => setPixelDomain(e.target.value)}
                  />
                </div>

                <button type="submit" className="eg-ads-btn is-publish" style={{ alignSelf: 'flex-start' }}>
                  توليد Egygram Pixel
                </button>
              </form>

              <div className="eg-ads-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <strong style={{ fontSize: 15 }}>الـ Pixels المربوطة ({pixels.length})</strong>
                {pixels.length === 0 ? (
                  <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                    لم يتم إنشاء Pixel بعد — أنشئ أول Egygram Pixel الآن للحصول على كود التتبع المباشر.
                  </div>
                ) : (
                  pixels.map((px) => {
                    const snippet = `<script>\n  window.egygramPixel = window.egygramPixel || [];\n  window.egygramPixel.push(['init', '${px.pixelCode}']);\n  window.egygramPixel.push(['track', 'PageView']);\n</script>`;
                    return (
                      <div key={px.id} style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 12, borderRadius: 10, border: '1px solid var(--border-hairline)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                          <div>
                            <strong>{px.name}</strong>
                            <div className="eg-ads-cell-sub">
                              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{px.pixelCode}</span> · {px.domain || 'موقع ويب'} · أحداث مستقبلة: <strong className="tabular-nums">{px.eventsCount}</strong>
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="eg-ads-btn"
                              onClick={() => {
                                void navigator.clipboard?.writeText(snippet).catch(() => {});
                                notify('تم نسخ كود Egygram Pixel!');
                              }}
                            >
                              <CopyIcon size={13} />
                              <span>نسخ الكود</span>
                            </button>
                            <button
                              type="button"
                              className="eg-ads-btn is-create"
                              onClick={async () => {
                                if (isCloudSession && !px.id.startsWith('px-')) {
                                  const res = await firePixelTestEventCloud(px.id);
                                  if (res.ok) {
                                    setPixels((prev) =>
                                      prev.map((item) =>
                                        item.id === px.id
                                          ? { ...item, eventsCount: res.eventsCount ?? item.eventsCount + 1, lastEventAt: 'الآن' }
                                          : item
                                      )
                                    );
                                    notify('تم استقبال الحدث التجريبي بنجاح (PageView Verified)!');
                                  }
                                } else {
                                  setPixels((prev) =>
                                    prev.map((item) =>
                                      item.id === px.id
                                        ? { ...item, eventsCount: item.eventsCount + 1, lastEventAt: 'الآن' }
                                        : item
                                    )
                                  );
                                  notify('تم تسجيل حدث تجريبي بنجاح!');
                                }
                              }}
                            >
                              اختبار حدث
                            </button>
                          </div>
                        </div>
                        <pre className="eg-ads-pixel-code">{snippet}</pre>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* ==================== SECTION 6: BILLING & PAYMENT METHODS ==================== */}
          {section === 'billing' && (
            <>
              <div className="eg-ads-kpi-grid">
                <div className="eg-ads-kpi-card">
                  <span className="eg-ads-kpi-label">الرصيد الإعلاني المتاح</span>
                  <span className="eg-ads-kpi-value tabular-nums" style={{ color: '#16A34A' }} dir="ltr">
                    <span style={{ unicodeBidi: 'isolate' }}>{formatMoneyFromUsd(account.adBalanceUsd)}</span>
                  </span>
                  <button
                    type="button"
                    className="eg-ads-btn is-publish"
                    style={{ alignSelf: 'flex-start', marginTop: 4 }}
                    onClick={() => setTopupModalOpen(true)}
                  >
                    + شحن رصيد إعلاني
                  </button>
                </div>

                <div className="eg-ads-kpi-card">
                  <span className="eg-ads-kpi-label">حد الفوترة التلقائي</span>
                  <span className="eg-ads-kpi-value tabular-nums" dir="ltr">
                    <span style={{ unicodeBidi: 'isolate' }}>{formatMoneyFromUsd(account.billingThresholdUsd)}</span>
                  </span>
                  <span className="eg-ads-cell-sub">يُخصم تلقائياً عند بلوغ الحد أو نهاية الشهر</span>
                </div>

                <div className="eg-ads-kpi-card">
                  <span className="eg-ads-kpi-label">الحد الأقصى للإنفاق الشهري</span>
                  <span className="eg-ads-kpi-value tabular-nums" dir="ltr">
                    <span style={{ unicodeBidi: 'isolate' }}>{formatMoneyFromUsd(account.spendCapUsd)}</span>
                  </span>
                  <span className="eg-ads-cell-sub">يمكنك تعديله في أي وقت من الإعدادات</span>
                </div>
              </div>

              {/* Transparent Web vs App Store Billing Explanation */}
              <div className="eg-ads-panel" style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <ShieldCheckIcon size={20} />
                <div style={{ fontSize: 12.5, lineHeight: 1.65, color: 'var(--text-secondary)' }}>
                  <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: 2 }}>
                    الدفع المباشر للأعمال عبر الويب (بدون عمولة متاجر التطبيقات 30%):
                  </strong>
                  عند الدفع وإضافة بطاقات <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>Visa / Mastercard / Meeza / InstaPay / Fawry</span> داخل{' '}
                  <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>egygram.com/ads</span> يتم تشفير البطاقة عبر بوابة الدفع المعتمدة (PCI-DSS) ولا يتم تخزين رقم البطاقة الكامل أو CVV في قواعد بياناتنا أبداً.
                </div>
              </div>

              <div className="eg-ads-two-col">
                <div className="eg-ads-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <strong style={{ fontSize: 15 }}>طرق الدفع المحفوظة ({paymentMethods.length})</strong>
                    <button
                      type="button"
                      className="eg-ads-btn is-publish"
                      onClick={() => setAddCardModalOpen(true)}
                    >
                      + إضافة طريقة دفع
                    </button>
                  </div>

                  {paymentMethods.length === 0 ? (
                    <div style={{ color: 'var(--text-secondary)', fontSize: 13, padding: '18px 0' }}>
                      لا توجد طريقة دفع محفوظة بعد — أضف بطاقة Visa أو Mastercard أو ميزة أو إنستاباي الآن.
                    </div>
                  ) : (
                    paymentMethods.map((pm) => (
                      <div key={pm.id} className="eg-ads-card-tile">
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <strong style={{ fontSize: 13.5 }} dir="ltr">
                              <span style={{ unicodeBidi: 'isolate' }}>{pm.label}</span>
                            </strong>
                            {pm.isDefault ? (
                              <span style={{ fontSize: 10.5, fontWeight: 700, padding: '1px 7px', borderRadius: 999, background: 'rgba(22,163,74,0.14)', color: '#16A34A' }}>
                                افتراضية
                              </span>
                            ) : null}
                          </div>
                          <div className="eg-ads-cell-sub">
                            {pm.holderName} {pm.expMonth && pm.expYear ? `· تنتهي ${pm.expMonth}/${pm.expYear}` : ''} · عبر{' '}
                            <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{pm.gatewayProvider.toUpperCase()}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="eg-ads-btn is-danger"
                          onClick={async () => {
                            setPaymentMethods((prev) => prev.filter((x) => x.id !== pm.id));
                            if (isCloudSession && !pm.id.startsWith('pm-')) {
                              await removeAdPaymentMethodCloud(pm.id);
                            }
                            notify('تمت إزالة وسيلة الدفع');
                          }}
                        >
                          <TrashIcon size={13} />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div className="eg-ads-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <strong style={{ fontSize: 15 }}>سجل الفواتير والنشاط المالي ({invoices.length})</strong>
                  {invoices.length === 0 ? (
                    <div style={{ color: 'var(--text-secondary)', fontSize: 13, padding: '18px 0' }}>
                      لا توجد فواتير صادرة حتى الآن.
                    </div>
                  ) : (
                    invoices.map((inv) => (
                      <div key={inv.id} className="eg-ads-card-tile">
                        <div>
                          <strong style={{ fontSize: 13 }} dir="ltr">
                            <span style={{ unicodeBidi: 'isolate' }}>{inv.invoiceNumber}</span>
                          </strong>
                          <div className="eg-ads-cell-sub">
                            {inv.paymentMethodLabel} · {inv.createdAt}
                          </div>
                        </div>
                        <div style={{ textAlign: 'end' }}>
                          <strong className="tabular-nums" dir="ltr">
                            <span style={{ unicodeBidi: 'isolate' }}>
                              {formatMoneyFromCents(inv.amountCents, inv.currency)}
                            </span>
                          </strong>
                          <div className="eg-ads-cell-sub" style={{ color: inv.status === 'paid' ? '#16A34A' : 'var(--accent-blue)' }}>
                            {inv.status === 'paid' ? 'مدفوعة' : inv.status === 'pending' ? 'بانتظار بوابة الدفع' : inv.status}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {/* ==================== SECTION 7: ACCOUNT SETTINGS ==================== */}
          {section === 'settings' && (
            <form
              className="eg-ads-panel"
              style={{ maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 14 }}
              onSubmit={(e) => void handleSaveAccountSettings(e)}
            >
              <strong style={{ fontSize: 16 }}>إعدادات الحساب الإعلاني</strong>

              <div className="form-field" style={{ marginBottom: 0 }}>
                <label>رقم الحساب الإعلاني (Account ID)</label>
                <input
                  className="form-input"
                  dir="ltr"
                  value={account.accountCode}
                  readOnly
                  style={{ opacity: 0.72 }}
                />
              </div>

              <div className="form-field" style={{ marginBottom: 0 }}>
                <label>اسم النشاط التجاري</label>
                <input
                  className="form-input"
                  value={settingsBusinessName}
                  onChange={(e) => setSettingsBusinessName(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label>العملة الأساسية للحساب</label>
                  <select
                    className="form-input"
                    value={settingsCurrency}
                    onChange={(e) => setSettingsCurrency(e.target.value as AdCurrency)}
                  >
                    <option value="EGP">الجنيه المصري (ج.م. EGP)</option>
                    <option value="USD">الدولار الأمريكي ($ USD)</option>
                  </select>
                </div>

                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label>المنطقة الزمنية</label>
                  <select
                    className="form-input"
                    value={settingsTimezone}
                    onChange={(e) => setSettingsTimezone(e.target.value)}
                  >
                    <option value="Africa/Cairo">القاهرة (GMT+2)</option>
                    <option value="Asia/Riyadh">الرياض (GMT+3)</option>
                    <option value="Asia/Dubai">دبي (GMT+4)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label>الحد الأقصى للإنفاق ({settingsCurrency === 'EGP' ? 'ج.م.' : '$'})</label>
                  <input
                    type="number"
                    className="form-input tabular-nums"
                    dir="ltr"
                    value={settingsSpendCap}
                    onChange={(e) => setSettingsSpendCap(e.target.value)}
                  />
                </div>
                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label>حد الفوترة التلقائي ({settingsCurrency === 'EGP' ? 'ج.م.' : '$'})</label>
                  <input
                    type="number"
                    className="form-input tabular-nums"
                    dir="ltr"
                    value={settingsThreshold}
                    onChange={(e) => setSettingsThreshold(e.target.value)}
                  />
                </div>
              </div>

              <button type="submit" className="eg-ads-btn is-publish" style={{ alignSelf: 'flex-start' }}>
                حفظ إعدادات الحساب الإعلاني
              </button>
            </form>
          )}
        </div>
      </div>

      {/* ==================== META 3-TIER SLIDE-OVER CAMPAIGN CREATOR DRAWER ==================== */}
      {drawerOpen && (
        <div className="eg-ads-drawer-backdrop" onClick={() => setDrawerOpen(false)} role="dialog" aria-modal="true">
          <div className="eg-ads-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="eg-ads-drawer-head">
              <div>
                <strong style={{ fontSize: 15.5 }}>
                  {editingNote || 'إنشاء حملة إعلانية جديدة (3 مستويات)'}
                </strong>
                <div className="eg-ads-cell-sub">
                  الحملة الإعلانية ← المجموعة الإعلانية ← الإعلان والمعاينة الحية
                </div>
              </div>
              <button type="button" className="eg-ads-btn" onClick={() => setDrawerOpen(false)}>
                <CloseIcon size={16} />
                <span>إغلاق</span>
              </button>
            </div>

            <div className="eg-ads-drawer-grid">
              {/* Column 1: 3-Tier Hierarchy Tree */}
              <div className="eg-ads-drawer-tree">
                <button
                  type="button"
                  className={`eg-ads-tree-step ${drawerStep === 'campaign' ? 'is-active' : ''}`}
                  onClick={() => setDrawerStep('campaign')}
                >
                  <strong style={{ fontSize: 12.5 }}>1. الحملة الإعلانية</strong>
                  <span style={{ fontSize: 11, opacity: 0.8 }}>{campaignName || 'حملة جديدة'}</span>
                </button>
                <button
                  type="button"
                  className={`eg-ads-tree-step ${drawerStep === 'adset' ? 'is-active' : ''}`}
                  onClick={() => setDrawerStep('adset')}
                >
                  <strong style={{ fontSize: 12.5 }}>2. المجموعة الإعلانية</strong>
                  <span style={{ fontSize: 11, opacity: 0.8 }}>{adSetName || 'الجمهور والميزانية'}</span>
                </button>
                <button
                  type="button"
                  className={`eg-ads-tree-step ${drawerStep === 'ad' ? 'is-active' : ''}`}
                  onClick={() => setDrawerStep('ad')}
                >
                  <strong style={{ fontSize: 12.5 }}>3. الإعلان والتصميم</strong>
                  <span style={{ fontSize: 11, opacity: 0.8 }}>{adName || 'المحتوى الإبداعي'}</span>
                </button>
              </div>

              {/* Column 2: Active Level Form */}
              <div className="eg-ads-drawer-form">
                {drawerStep === 'campaign' && (
                  <>
                    <div className="eg-ads-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <strong style={{ fontSize: 14 }}>اسم الحملة والهدف التسويقي</strong>
                      <div className="form-field" style={{ marginBottom: 0 }}>
                        <label>اسم الحملة</label>
                        <input
                          className="form-input"
                          value={campaignName}
                          onChange={(e) => setCampaignName(e.target.value)}
                          placeholder="مثال: حملة مبيعات الموسم — مصر والسعودية"
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 8 }}>
                        {OBJECTIVE_CARDS.map((goal) => (
                          <button
                            key={goal.id}
                            type="button"
                            onClick={() => {
                              setCampaignGoal(goal.id);
                              setCtaLabel(goal.ctaDefault);
                            }}
                            style={{
                              textAlign: 'start',
                              padding: 10,
                              borderRadius: 10,
                              border:
                                campaignGoal === goal.id
                                  ? '2px solid var(--accent-blue)'
                                  : '1px solid var(--border-hairline)',
                              background:
                                campaignGoal === goal.id ? 'rgba(24,119,242,0.08)' : 'var(--bg-elevated)',
                              cursor: 'pointer',
                            }}
                          >
                            <strong style={{ fontSize: 12.5, display: 'block', color: 'var(--text-primary)' }}>
                              {goal.title}
                            </strong>
                            <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                              {goal.subtitle}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="eg-ads-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <strong style={{ fontSize: 14 }}>ميزانية الحملة الذكية واختبار A/B</strong>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <strong style={{ fontSize: 13 }}>ميزانية الحملة المشتركة (Advantage+ / CBO)</strong>
                          <div className="eg-ads-cell-sub">توزيع الميزانية تلقائياً على أفضل مجموعة إعلانية أداءً</div>
                        </div>
                        <button
                          type="button"
                          className={`eg-ads-switch ${budgetStrategy === 'cbo' ? 'is-on' : ''}`}
                          onClick={() => setBudgetStrategy((p) => (p === 'cbo' ? 'abo' : 'cbo'))}
                        >
                          <span className="eg-ads-switch-knob" />
                        </button>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <strong style={{ fontSize: 13 }}>إنشاء اختبار A/B</strong>
                          <div className="eg-ads-cell-sub">اختبر نصوصاً أو جماهير متعددة لخفض التكلفة لكل نتيجة</div>
                        </div>
                        <button
                          type="button"
                          className={`eg-ads-switch ${abTestEnabled ? 'is-on' : ''}`}
                          onClick={() => setAbTestEnabled((p) => !p)}
                        >
                          <span className="eg-ads-switch-knob" />
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {drawerStep === 'adset' && (
                  <>
                    <div className="eg-ads-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <strong style={{ fontSize: 14 }}>الميزانية والجدول الزمني والإسناد</strong>
                      <div className="form-field" style={{ marginBottom: 0 }}>
                        <label>اسم المجموعة الإعلانية</label>
                        <input
                          className="form-input"
                          value={adSetName}
                          onChange={(e) => setAdSetName(e.target.value)}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <div className="form-field" style={{ marginBottom: 0 }}>
                          <label>نوع الميزانية</label>
                          <select
                            className="form-input"
                            value={budgetType}
                            onChange={(e) => setBudgetType(e.target.value as 'daily' | 'lifetime')}
                          >
                            <option value="daily">ميزانية يومية</option>
                            <option value="lifetime">ميزانية الحملة الكلية</option>
                          </select>
                        </div>

                        <div className="form-field" style={{ marginBottom: 0 }}>
                          <label>المبلغ ({account.currency === 'EGP' ? 'ج.م.' : '$ USD'})</label>
                          <input
                            type="number"
                            min={account.currency === 'EGP' ? 500 : 10}
                            className="form-input tabular-nums"
                            dir="ltr"
                            value={budgetDisplayAmount}
                            onChange={(e) => setBudgetDisplayAmount(Number(e.target.value))}
                          />
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <div className="form-field" style={{ marginBottom: 0 }}>
                          <label>استراتيجية العروض</label>
                          <select
                            className="form-input"
                            value={bidStrategy}
                            onChange={(e) => setBidStrategy(e.target.value as typeof bidStrategy)}
                          >
                            <option value="auto_lowest_cost">أكبر حجم نتائج (تلقائي)</option>
                            <option value="cost_cap">هدف التكلفة لكل نتيجة (Cost Cap)</option>
                            <option value="bid_cap">حد أقصى لعرض السعر (Bid Cap)</option>
                          </select>
                        </div>

                        <div className="form-field" style={{ marginBottom: 0 }}>
                          <label>إعداد الإسناد (Attribution)</label>
                          <select
                            className="form-input"
                            value={attributionSetting}
                            onChange={(e) => setAttributionSetting(e.target.value)}
                          >
                            {ATTRIBUTION_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="eg-ads-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <strong style={{ fontSize: 14 }}>الجمهور المستهدف والمواضع (Placements)</strong>

                      {audiences.length > 0 && (
                        <div className="form-field" style={{ marginBottom: 0 }}>
                          <label>استخدام جمهور محفوظ</label>
                          <select
                            className="form-input"
                            value={selectedAudienceId}
                            onChange={(e) => {
                              setSelectedAudienceId(e.target.value);
                              const found = audiences.find((a) => a.id === e.target.value);
                              if (found) {
                                setTargetCountries(found.countries);
                                setAgeRange(`${found.ageMin}-${found.ageMax}`);
                                setGenderTarget(found.gender);
                                setAudienceInterest(found.interests.join('، '));
                              }
                            }}
                          >
                            <option value="">تخصيص جمهور جديد</option>
                            {audiences.map((a) => (
                              <option key={a.id} value={a.id}>
                                {a.name} ({a.estimatedSize.toLocaleString('en-US')})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {COUNTRY_CHIPS.map((c) => (
                          <button
                            key={c.code}
                            type="button"
                            className={`eg-ads-filter-chip ${targetCountries.includes(c.code) ? 'is-active' : ''}`}
                            onClick={() =>
                              setTargetCountries((prev) =>
                                prev.includes(c.code)
                                  ? prev.length > 1
                                    ? prev.filter((x) => x !== c.code)
                                    : prev
                                  : [...prev, c.code]
                              )
                            }
                          >
                            {c.label}
                          </button>
                        ))}
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <div className="form-field" style={{ marginBottom: 0 }}>
                          <label>الفئة العمرية</label>
                          <input className="form-input" value={ageRange} onChange={(e) => setAgeRange(e.target.value)} />
                        </div>
                        <div className="form-field" style={{ marginBottom: 0 }}>
                          <label>النوع</label>
                          <select
                            className="form-input"
                            value={genderTarget}
                            onChange={(e) => setGenderTarget(e.target.value as typeof genderTarget)}
                          >
                            <option value="all">الكل</option>
                            <option value="male">رجال</option>
                            <option value="female">سيدات</option>
                          </select>
                        </div>
                      </div>

                      <div className="form-field" style={{ marginBottom: 0 }}>
                        <label>الاهتمامات</label>
                        <input
                          className="form-input"
                          value={audienceInterest}
                          onChange={(e) => setAudienceInterest(e.target.value)}
                        />
                      </div>

                      <div className="form-field" style={{ marginBottom: 0 }}>
                        <label>مواضع ظهور الإعلان داخل إيجي غرام</label>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {PLACEMENT_OPTIONS.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              className={`eg-ads-filter-chip ${placements.includes(p.id) ? 'is-active' : ''}`}
                              onClick={() =>
                                setPlacements((prev) =>
                                  prev.includes(p.id)
                                    ? prev.length > 1
                                      ? prev.filter((x) => x !== p.id)
                                      : prev
                                    : [...prev, p.id]
                                )
                              }
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {drawerStep === 'ad' && (
                  <>
                    <div className="eg-ads-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <strong style={{ fontSize: 14 }}>الهوية المعلنة والتصميم الإبداعي</strong>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <div className="form-field" style={{ marginBottom: 0 }}>
                          <label>اسم الإعلان</label>
                          <input className="form-input" value={adName} onChange={(e) => setAdName(e.target.value)} />
                        </div>
                        <div className="form-field" style={{ marginBottom: 0 }}>
                          <label>الصفحة / الحساب المعلن</label>
                          <select
                            className="form-input"
                            value={advertiserId}
                            onChange={(e) => setAdvertiserId(e.target.value)}
                          >
                            {identities.map((idn) => (
                              <option key={idn.id} value={idn.id}>
                                {idn.name} ({idn.kind === 'page' ? 'صفحة' : 'حساب شخصي'})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {(
                          [
                            { id: 'single_image', label: 'صورة مفردة' },
                            { id: 'video', label: 'فيديو / ريلز' },
                            { id: 'carousel', label: 'دوار (Carousel)' },
                          ] as const
                        ).map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            className={`eg-ads-filter-chip ${adFormat === f.id ? 'is-active' : ''}`}
                            onClick={() => setAdFormat(f.id)}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>

                      <div className="form-field" style={{ marginBottom: 0 }}>
                        <label>الوسائط (ارفع صورة/تصميمك أو اختر نموذجاً)</label>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                          <label className="eg-ads-btn" style={{ cursor: 'pointer' }}>
                            <UploadIcon size={14} />
                            <span>{uploadingCreative ? 'جاري الرفع...' : 'رفع من جهازك'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              style={{ display: 'none' }}
                              onChange={(e) => void handleImageUpload(e)}
                            />
                          </label>
                          {IMAGE_PRESETS.map((pr) => (
                            <button
                              key={pr.label}
                              type="button"
                              className={`eg-ads-filter-chip ${previewImage === pr.url ? 'is-active' : ''}`}
                              onClick={() => setPreviewImage(pr.url)}
                            >
                              {pr.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="form-field" style={{ marginBottom: 0 }}>
                        <label>النص الأساسي للإعلان</label>
                        <textarea
                          className="form-input"
                          rows={3}
                          placeholder="اكتب عرضك التسويقي بوضوح لجذب العملاء..."
                          value={adText}
                          onChange={(e) => setAdText(e.target.value)}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <div className="form-field" style={{ marginBottom: 0 }}>
                          <label>العنوان البارز (Headline)</label>
                          <input
                            className="form-input"
                            placeholder="خصم 30% لفترة محدودة"
                            value={headline}
                            onChange={(e) => setHeadline(e.target.value)}
                          />
                        </div>
                        <div className="form-field" style={{ marginBottom: 0 }}>
                          <label>زر الإجراء (CTA)</label>
                          <input
                            className="form-input"
                            value={ctaLabel}
                            onChange={(e) => setCtaLabel(e.target.value)}
                          />
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <div className="form-field" style={{ marginBottom: 0 }}>
                          <label>رابط الوجهة</label>
                          <input
                            className="form-input"
                            dir="ltr"
                            value={destinationUrl}
                            onChange={(e) => setDestinationUrl(e.target.value)}
                          />
                        </div>
                        <div className="form-field" style={{ marginBottom: 0 }}>
                          <label>النطاق المعروض</label>
                          <input
                            className="form-input"
                            dir="ltr"
                            value={brandDomain}
                            onChange={(e) => setBrandDomain(e.target.value)}
                          />
                        </div>
                      </div>

                      {campaignGoal === 'leads' && (
                        <div className="form-field" style={{ marginBottom: 0 }}>
                          <label>عنوان نموذج جمع العملاء الفوري (Instant Lead Form)</label>
                          <input
                            className="form-input"
                            value={leadFormTitle}
                            onChange={(e) => setLeadFormTitle(e.target.value)}
                          />
                        </div>
                      )}

                      {pixels.length > 0 && (
                        <div className="form-field" style={{ marginBottom: 0 }}>
                          <label>ربط تتبع التحويلات (Egygram Pixel)</label>
                          <select
                            className="form-input"
                            value={selectedPixelId}
                            onChange={(e) => setSelectedPixelId(e.target.value)}
                          >
                            <option value="">بدون Pixel</option>
                            {pixels.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({p.pixelCode})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Column 3: Live Real-Time Ad Preview */}
              <div className="eg-ads-drawer-preview">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <strong style={{ fontSize: 13 }}>
                    <EyeIcon size={14} /> معاينة الإعلان الحية
                  </strong>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      type="button"
                      className={`eg-ads-filter-chip ${previewPlacement === 'feed' ? 'is-active' : ''}`}
                      onClick={() => setPreviewPlacement('feed')}
                    >
                      الخلاصة
                    </button>
                    <button
                      type="button"
                      className={`eg-ads-filter-chip ${previewPlacement === 'reels' ? 'is-active' : ''}`}
                      onClick={() => setPreviewPlacement('reels')}
                    >
                      ريلز
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    borderRadius: 14,
                    border: '1px solid var(--border-hairline)',
                    overflow: 'hidden',
                    background: 'var(--bg-elevated)',
                  }}
                >
                  <div style={{ padding: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <img
                      src={selectedAdvertiser.avatar}
                      alt=""
                      className="avatar-circle"
                      style={{ width: 32, height: 32 }}
                    />
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span>{selectedAdvertiser.name}</span>
                        <VerifiedBadge size={12} />
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-secondary)' }}>مُموَّل · إيجي غرام</div>
                    </div>
                  </div>
                  <div style={{ padding: '0 10px 8px', fontSize: 12.5, lineHeight: 1.55 }}>
                    {adText.trim() || 'اكتب النص التسويقي ليظهر هنا مباشرة كما سيراه الجمهور...'}
                  </div>
                  <img
                    src={previewImage}
                    alt=""
                    style={{
                      width: '100%',
                      aspectRatio: previewPlacement === 'reels' ? '9 / 14' : '16 / 10',
                      objectFit: 'cover',
                      display: 'block',
                    }}
                  />
                  <div
                    style={{
                      padding: 10,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      borderTop: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 10.5, color: 'var(--text-secondary)' }} dir="ltr">
                        <span style={{ unicodeBidi: 'isolate' }}>{brandDomain || 'egygram.com'}</span>
                      </div>
                      <strong style={{ fontSize: 12.5, display: 'block' }}>
                        {headline.trim() || campaignName.trim() || 'عنوان الإعلان'}
                      </strong>
                    </div>
                    <span
                      style={{
                        background: '#1877F2',
                        color: '#FFFFFF',
                        fontSize: 11.5,
                        fontWeight: 700,
                        padding: '6px 12px',
                        borderRadius: 8,
                        flexShrink: 0,
                      }}
                    >
                      {ctaLabel || 'اكتشف المزيد'}
                    </span>
                  </div>
                </div>

                <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  <LinkIcon size={13} /> الميزانية التقديرية:{' '}
                  <strong dir="ltr" style={{ unicodeBidi: 'isolate', color: 'var(--text-primary)' }}>
                    {budgetDisplayAmount.toLocaleString('en-US')} {account.currency === 'EGP' ? 'ج.م.' : '$'}
                  </strong>{' '}
                  ({budgetType === 'daily' ? 'يومياً' : 'طوال المدة'})
                </div>
              </div>
            </div>

            <div className="eg-ads-drawer-foot">
              <div style={{ display: 'flex', gap: 8 }}>
                {drawerStep !== 'campaign' ? (
                  <button
                    type="button"
                    className="eg-ads-btn"
                    onClick={() => setDrawerStep(drawerStep === 'ad' ? 'adset' : 'campaign')}
                  >
                    السابق
                  </button>
                ) : null}
                {drawerStep !== 'ad' ? (
                  <button
                    type="button"
                    className="eg-ads-btn is-publish"
                    onClick={() => setDrawerStep(drawerStep === 'campaign' ? 'adset' : 'ad')}
                  >
                    التالي
                  </button>
                ) : null}
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="eg-ads-btn"
                  disabled={savingCampaign}
                  onClick={() => void handleSubmitDrawer(true)}
                >
                  حفظ كمسودة
                </button>
                <button
                  type="button"
                  className="eg-ads-btn is-create"
                  disabled={savingCampaign}
                  onClick={() => void handleSubmitDrawer(false)}
                >
                  {savingCampaign ? 'جاري النشر...' : 'نشر الحملة الآن'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== ADD PAYMENT METHOD MODAL (PCI-SAFE) ==================== */}
      {addCardModalOpen && (
        <div className="modal-backdrop" onClick={() => setAddCardModalOpen(false)} role="dialog" aria-modal="true">
          <form
            className="modal-card"
            style={{ maxWidth: 480 }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => void handleAddPaymentMethod(e)}
          >
            <div className="modal-head">
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <LockIcon size={16} />
                <span>إضافة طريقة دفع للحساب الإعلاني</span>
              </strong>
              <button type="button" className="icon-btn" onClick={() => setAddCardModalOpen(false)}>
                <CloseIcon size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-field" style={{ marginBottom: 0 }}>
                <label>اختر وسيلة الدفع</label>
                <select
                  className="form-input"
                  value={newMethodType}
                  onChange={(e) => setNewMethodType(e.target.value as AdPaymentMethodType)}
                >
                  {(Object.keys(PAYMENT_TYPE_META) as AdPaymentMethodType[]).map((k) => (
                    <option key={k} value={k}>
                      {PAYMENT_TYPE_META[k].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field" style={{ marginBottom: 0 }}>
                <label>اسم صاحب البطاقة / الحساب</label>
                <input
                  className="form-input"
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  required
                />
              </div>

              {PAYMENT_TYPE_META[newMethodType].isCard ? (
                <>
                  <div className="form-field" style={{ marginBottom: 0 }}>
                    <label>آخر 4 أرقام للبطاقة (للحفظ المشفّر عبر البوابة)</label>
                    <input
                      className="form-input tabular-nums"
                      dir="ltr"
                      maxLength={4}
                      placeholder="4242"
                      value={cardLast4Input}
                      onChange={(e) => setCardLast4Input(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      required
                    />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div className="form-field" style={{ marginBottom: 0 }}>
                      <label>شهر الانتهاء</label>
                      <input
                        className="form-input tabular-nums"
                        dir="ltr"
                        maxLength={2}
                        value={cardExpMonth}
                        onChange={(e) => setCardExpMonth(e.target.value.replace(/\D/g, '').slice(0, 2))}
                        required
                      />
                    </div>
                    <div className="form-field" style={{ marginBottom: 0 }}>
                      <label>سنة الانتهاء</label>
                      <input
                        className="form-input tabular-nums"
                        dir="ltr"
                        maxLength={4}
                        value={cardExpYear}
                        onChange={(e) => setCardExpYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        required
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="form-field" style={{ marginBottom: 0 }}>
                  <label>عنوان إنستاباي / رقم المحفظة / البريد</label>
                  <input
                    className="form-input"
                    dir="ltr"
                    placeholder="name@instapay / 010xxxxxxxx"
                    value={walletIdentifier}
                    onChange={(e) => setWalletIdentifier(e.target.value)}
                    required
                  />
                </div>
              )}

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={makeDefaultMethod}
                  onChange={(e) => setMakeDefaultMethod(e.target.checked)}
                />
                <span>تعيين كوسيلة الدفع الافتراضية للحساب الإعلاني</span>
              </label>

              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                أمان مالي PCI-DSS: لا يتم تخزين رقم البطاقة الكامل أو CVV أبداً؛ يتم التوثيق الفعلي عبر بوابة الدفع المعتمدة عند الشحن.
              </div>

              <button type="submit" className="eg-ads-btn is-publish" style={{ width: '100%', padding: 10 }}>
                حفظ وسيلة الدفع بأمان
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== ADD AD CREDIT MODAL ==================== */}
      {topupModalOpen && (
        <div className="modal-backdrop" onClick={() => setTopupModalOpen(false)} role="dialog" aria-modal="true">
          <form
            className="modal-card"
            style={{ maxWidth: 420 }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => void handleTopupAdCredit(e)}
          >
            <div className="modal-head">
              <strong>شحن رصيد الحساب الإعلاني</strong>
              <button type="button" className="icon-btn" onClick={() => setTopupModalOpen(false)}>
                <CloseIcon size={18} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-field" style={{ marginBottom: 0 }}>
                <label>المبلغ المطلوب شحنه ({account.currency === 'EGP' ? 'جنيه مصري ج.م.' : 'دولار $'})</label>
                <input
                  type="number"
                  min={account.currency === 'EGP' ? 250 : 10}
                  className="form-input tabular-nums"
                  dir="ltr"
                  value={topupAmountDisplay}
                  onChange={(e) => setTopupAmountDisplay(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(account.currency === 'EGP' ? ['500', '1500', '3000', '10000'] : ['20', '50', '100', '250']).map(
                  (preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`eg-ads-filter-chip ${topupAmountDisplay === preset ? 'is-active' : ''}`}
                      onClick={() => setTopupAmountDisplay(preset)}
                    >
                      <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                        {preset} {account.currency === 'EGP' ? 'ج.م.' : '$'}
                      </span>
                    </button>
                  )
                )}
              </div>
              <button type="submit" className="eg-ads-btn is-create" style={{ width: '100%', padding: 10 }}>
                إصدار فاتورة شحن الرصيد
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
