import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MEDIA } from '../data/media';
import {
  serveTargetedAds,
  type AdPlacementSlot,
  type CarouselCardItem,
  type ServedTargetedAd,
} from '../services/adDeliveryService';
import {
  acceptAdAccountInvitationCloud,
  acceptAdAccountTermsCloud,
  archiveUnfundedDraftCampaignCloud,
  capturePayPalAdIntentCloud,
  createAdPaymentIntentCloud,
  createAudienceCloud,
  createNewAdAccountCloud,
  createPixelCloud,
  createSupportTicketCloud,
  deleteAudienceCloud,
  estimateTargetAudienceCloud,
  fetchAdsAnalyticsReportCloud,
  fetchAdsManagerBundle,
  fetchBillingGatewayConfigCloud,
  fetchUserSupportTicketsCloud,
  inviteAdAccountMemberCloud,
  markSupportTicketReadCloud,
  publishCampaignDraftsCloud,
  removeAdAccountMemberCloud,
  removeAdPaymentMethodCloud,
  replySupportTicketUserCloud,
  sendLivePixelDiagnosticEvent,
  settleSandboxPaymentIntentCloud,
  stopAndRefundCampaignCloud,
  submitCampaignAppealCloud,
  toggleAdCreativeStatusCloud,
  toggleAdSetStatusCloud,
  toggleCampaignPauseCloud,
  updateAdAccountBusinessProfileCloud,
  updatePixelConsentModeCloud,
  updateSupportTicketStatusUserCloud,
  upsertCampaignHierarchyCloud,
  verifyKashierAdIntentCloud,
} from '../services/adsManagerService';
import type {
  AdAccountRecord,
  AdAccountRole,
  AdCampaignRecord,
  AdCreativeRecord,
  AdCurrency,
  AdLifecycleStatus,
  AdsAnalyticsReport,
  AdsManagerBundle,
  AdSetRecord,
  AudienceEstimateResult,
  SupportTicketCategory,
  SupportTicketPriority,
  SupportTicketRecord,
} from '../services/adsManagerService';
import type { AdCampaign, AdLeadItem, AdObjective, Identity, PostItem } from '../types/social';
import { EgygramLockup } from './BrandLogo';
import {
  ChartBarIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  CloseIcon,
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  GlobeIcon,
  LockIcon,
  MegaphoneIcon,
  MessagesIcon,
  MoonIcon,
  PlusSquareIcon,
  RefreshIcon,
  SearchIcon,
  SettingsIcon,
  ShieldCheckIcon,
  SunIcon,
  TargetIcon,
  TrashIcon,
  UploadIcon,
  UsersIcon,
  VerifiedBadge,
  WalletIcon,
} from './Icons';
import { TargetedPlacementAdSlot } from './TargetedPlacementAdSlot';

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
  existingPosts?: PostItem[];
  cloudUserId?: string | null;
  isCloudSession?: boolean;
  usdToEgpRate?: number;
  theme?: 'light' | 'dark';
  onToggleCampaignStatus: (campaignId: string) => void;
  onLaunchCampaign: (
    payload: SmartCampaignLaunchPayload
  ) => Promise<string | null> | string | null | void;
  onOpenWallet: () => void;
  onBackToApp?: () => void;
  onOpenLandingPage?: () => void;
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
  | 'settings'
  | 'support';

type HierarchyTab = 'campaigns' | 'adsets' | 'ads';
type ColumnsPreset = 'performance' | 'engagement' | 'conversions';
type BreakdownDimension = 'none' | 'placement' | 'country' | 'device' | 'age' | 'gender';
type StatusFilter =
  | 'all'
  | 'active'
  | 'pending_review'
  | 'draft'
  | 'paused'
  | 'rejected'
  | 'exhausted'
  | 'completed';
type SortField = 'name' | 'budget' | 'spent' | 'impressions' | 'reach' | 'clicks' | 'conversions';

const OBJECTIVES: {
  id: AdObjective;
  ar: string;
  en: string;
  ctaAr: string;
  ctaEn: string;
}[] = [
  { id: 'conversions', ar: 'المبيعات والتحويلات', en: 'Sales & Conversions', ctaAr: 'اشترِ الآن', ctaEn: 'Shop Now' },
  { id: 'leads', ar: 'العملاء المحتملون (Leads)', en: 'Lead Generation', ctaAr: 'سجّل الآن', ctaEn: 'Sign Up' },
  { id: 'traffic', ar: 'زيارات الموقع (Traffic)', en: 'Website Traffic', ctaAr: 'زيارة الموقع', ctaEn: 'Learn More' },
  { id: 'messages', ar: 'الرسائل والتفاعل', en: 'Messages & Engagement', ctaAr: 'تواصل معنا', ctaEn: 'Send Message' },
  { id: 'app_installs', ar: 'تثبيت التطبيقات', en: 'App Installs', ctaAr: 'حمّل التطبيق', ctaEn: 'Install App' },
  { id: 'awareness', ar: 'الوعي بالعلامة والانتشار', en: 'Brand Awareness', ctaAr: 'اكتشف المزيد', ctaEn: 'Discover' },
];

const COUNTRIES = [
  { code: 'EG', ar: 'مصر', en: 'Egypt' },
  { code: 'SA', ar: 'السعودية', en: 'Saudi Arabia' },
  { code: 'AE', ar: 'الإمارات', en: 'UAE' },
  { code: 'KW', ar: 'الكويت', en: 'Kuwait' },
  { code: 'QA', ar: 'قطر', en: 'Qatar' },
  { code: 'JO', ar: 'الأردن', en: 'Jordan' },
  { code: 'MA', ar: 'المغرب', en: 'Morocco' },
];

const EGYPT_GOVERNORATES = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'الدقهلية',
  'الشرقية',
  'الغربية',
  'أسيوط',
  'أسوان',
];

const PLACEMENTS: { id: AdPlacementSlot; ar: string; en: string }[] = [
  { id: 'feed', ar: 'الخلاصة الرئيسية (Feed)', en: 'Home Feed' },
  { id: 'stories', ar: 'القصص (Stories)', en: 'Stories 9:16' },
  { id: 'reels', ar: 'كليبس (Clips 9:16)', en: 'Clips 9:16' },
  { id: 'explore', ar: 'استكشاف وبحث (Explore)', en: 'Explore' },
  { id: 'channels', ar: 'القنوات العامة (Channels)', en: 'Public Channels' },
  { id: 'groups', ar: 'المجموعات (Groups)', en: 'Community Groups' },
];

const DEVICES = [
  { id: 'mobile', ar: 'هاتف ذكي (Mobile)', en: 'Mobile' },
  { id: 'desktop', ar: 'حاسوب (Desktop)', en: 'Desktop' },
  { id: 'tablet', ar: 'جهاز لوحي (Tablet)', en: 'Tablet' },
];

function formatMoneyMinor(cents: number, currency: AdCurrency): string {
  const major = (Number(cents || 0) / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency === 'USD' ? `$${major}` : `${major} EGP`;
}

function computeDeltaLabel(curr: number, prev: number): { text: string; dir: 'up' | 'down' | 'flat' } {
  if (prev <= 0) {
    return { text: curr > 0 ? 'جديد / New' : '—', dir: 'flat' };
  }
  const pct = ((curr - prev) / prev) * 100;
  if (Math.abs(pct) < 0.05) return { text: '0.0%', dir: 'flat' };
  return {
    text: `${pct > 0 ? '+' : ''}${pct.toFixed(1)}%`,
    dir: pct > 0 ? 'up' : 'down',
  };
}

function statusLabel(status: AdLifecycleStatus, isAr: boolean): string {
  const map: Record<AdLifecycleStatus, { ar: string; en: string }> = {
    draft: { ar: 'مسودة', en: 'Draft' },
    pending_review: { ar: 'قيد المراجعة', en: 'Pending Review' },
    active: { ar: 'نشطة', en: 'Active' },
    paused: { ar: 'متوقفة مؤقتاً', en: 'Paused' },
    rejected: { ar: 'مرفوضة', en: 'Rejected' },
    exhausted: { ar: 'استُنفدت الميزانية', en: 'Budget Exhausted' },
    completed: { ar: 'مكتملة', en: 'Completed' },
    archived: { ar: 'مؤرشفة', en: 'Archived' },
  };
  const item = map[status] || map.draft;
  return isAr ? item.ar : item.en;
}

function downloadCsvFile(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  URL.revokeObjectURL(link.href);
}

export const AdsManagerView: React.FC<AdsManagerViewProps> = ({
  identities,
  activeIdentity,
  existingPosts = [],
  cloudUserId,
  isCloudSession = false,
  onBackToApp,
  onOpenLandingPage,
  onUploadCreative,
  onNotify,
}) => {
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const [surface, setSurface] = useState<'dark' | 'light'>('dark');
  const isAr = lang === 'ar';

  const [section, setSection] = useState<BusinessSection>('overview');
  const [hierarchyTab, setHierarchyTab] = useState<HierarchyTab>('campaigns');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [bundle, setBundle] = useState<AdsManagerBundle | null>(null);
  const [analytics, setAnalytics] = useState<AdsAnalyticsReport | null>(null);
  const [kashierConfigured, setKashierConfigured] = useState<boolean>(false);
  const [paypalConfigured, setPaypalConfigured] = useState<boolean>(false);
  const [paypalClientId, setPaypalClientId] = useState<string>('');
  const [paypalSdkFallbackHint, setPaypalSdkFallbackHint] = useState<string>('');
  const paypalButtonsRef = useRef<HTMLDivElement | null>(null);
  const [inlineCheckoutSession, setInlineCheckoutSession] = useState<{
    mode: 'kashier_inline' | 'paypal_inline';
    intentId: string;
    embedUrl: string;
    paypalOrderId?: string;
    paypalClientId?: string;
    amountMajorLabel: string;
  } | null>(null);
  const [loadingBundle, setLoadingBundle] = useState<boolean>(true);
  const [busyKey, setBusyKey] = useState<string>('');

  // Filters, Date Range & Drill-down
  const [dateDays, setDateDays] = useState<7 | 14 | 30 | 90>(30);
  const [breakdownDim, setBreakdownDim] = useState<BreakdownDimension>('placement');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [columnsPreset, setColumnsPreset] = useState<ColumnsPreset>('performance');
  const [sortField, setSortField] = useState<SortField>('spent');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [drillCampaignId, setDrillCampaignId] = useState<string>('');
  const [drillAdSetId, setDrillAdSetId] = useState<string>('');

  // Live Placement Delivery Test Bench
  const [testPlacement, setTestPlacement] = useState<AdPlacementSlot>('feed');
  const [testServedAd, setTestServedAd] = useState<ServedTargetedAd | null>(null);
  const [testLogMsg, setTestLogMsg] = useState<string>('');
  const [testingServe, setTestingServe] = useState<boolean>(false);

  // Create New Ad Account Modal
  const [newAccOpen, setNewAccOpen] = useState<boolean>(false);
  const [newAccName, setNewAccName] = useState<string>('');
  const [newAccCountry, setNewAccCountry] = useState<string>('EG');
  const [newAccCurrency, setNewAccCurrency] = useState<AdCurrency>('EGP');
  const [newAccTimezone, setNewAccTimezone] = useState<string>('Africa/Cairo');
  const [newAccIndustry, setNewAccIndustry] = useState<string>('ecommerce');
  const [newAccTaxId, setNewAccTaxId] = useState<string>('');
  const [newAccTerms, setNewAccTerms] = useState<boolean>(true);

  // Appeal Modal
  const [appealTarget, setAppealTarget] = useState<AdCampaignRecord | null>(null);
  const [appealReason, setAppealReason] = useState<string>('');

  // 3-Tier Campaign -> Ad Set -> Ad Drawer State
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [drawerStep, setDrawerStep] = useState<1 | 2 | 3>(1);
  const [editCampaignId, setEditCampaignId] = useState<string>('');
  const [editAdSetId, setEditAdSetId] = useState<string>('');
  const [editCreativeId, setEditCreativeId] = useState<string>('');
  const [draftIdentityId, setDraftIdentityId] = useState<string>(activeIdentity.id);
  const [draftTitle, setDraftTitle] = useState<string>('');
  const [draftGoal, setDraftGoal] = useState<AdObjective>('traffic');
  const [draftBudgetStrategy, setDraftBudgetStrategy] = useState<'abo' | 'cbo'>('abo');
  const [draftBudgetType, setDraftBudgetType] = useState<'daily' | 'lifetime'>('lifetime');
  const [draftBudgetMajor, setDraftBudgetMajor] = useState<string>('250');
  const [draftBidStrategy, setDraftBidStrategy] = useState<'auto_lowest_cost' | 'cost_cap' | 'bid_cap'>('auto_lowest_cost');
  const [draftStartAt, setDraftStartAt] = useState<string>(() => new Date().toISOString().slice(0, 16));
  const [draftEndAt, setDraftEndAt] = useState<string>('');
  const [draftAdSetName, setDraftAdSetName] = useState<string>('المجموعة الإعلانية الرئيسية');
  const [draftAudienceId, setDraftAudienceId] = useState<string>('');
  const [draftExcludedAudienceIds, setDraftExcludedAudienceIds] = useState<string[]>([]);
  const [draftCountries, setDraftCountries] = useState<string[]>(['EG']);
  const [draftCities, setDraftCities] = useState<string[]>([]);
  const [draftExcludedCountries, setDraftExcludedCountries] = useState<string[]>([]);
  const [draftAgeMin, setDraftAgeMin] = useState<number>(18);
  const [draftAgeMax, setDraftAgeMax] = useState<number>(55);
  const [draftGender, setDraftGender] = useState<'all' | 'male' | 'female'>('all');
  const [draftInterests, setDraftInterests] = useState<string>('تسوق، تقنية، أعمال');
  const [draftPlacements, setDraftPlacements] = useState<AdPlacementSlot[]>(['feed', 'stories', 'reels']);
  const [draftDevices, setDraftDevices] = useState<string[]>(['mobile', 'desktop']);
  const [draftFreqCount, setDraftFreqCount] = useState<number>(3);
  const [draftFreqHours, setDraftFreqHours] = useState<number>(24);
  const [draftAdName, setDraftAdName] = useState<string>('الإعلان الرئيسي 1');
  const [draftPixelId, setDraftPixelId] = useState<string>('');
  const [draftExistingPostId, setDraftExistingPostId] = useState<string>('');
  const [draftFormat, setDraftFormat] = useState<'single_image' | 'video' | 'carousel'>('single_image');
  const [draftPrimaryText, setDraftPrimaryText] = useState<string>('');
  const [draftHeadline, setDraftHeadline] = useState<string>('');
  const [draftDescription, setDraftDescription] = useState<string>('');
  const [draftMediaUrl, setDraftMediaUrl] = useState<string>('');
  const [draftCarouselCards, setDraftCarouselCards] = useState<CarouselCardItem[]>([
    { headline: 'العرض الأول', description: '', imageUrl: '' },
    { headline: 'العرض الثاني', description: '', imageUrl: '' },
  ]);
  const [draftBrandDomain, setDraftBrandDomain] = useState<string>('egygram.com');
  const [draftCta, setDraftCta] = useState<string>('زيارة الموقع');
  const [draftDestUrl, setDraftDestUrl] = useState<string>('https://egygram.com');
  const [draftLeadFormTitle, setDraftLeadFormTitle] = useState<string>('سجّل بياناتك ليتواصل معك فريقنا');
  const [previewPlacement, setPreviewPlacement] = useState<'feed' | 'stories' | 'reels' | 'channels'>('feed');
  const [uploadingMedia, setUploadingMedia] = useState<boolean>(false);
  const [audienceEstimate, setAudienceEstimate] = useState<AudienceEstimateResult | null>(null);

  // Audiences Tab Form
  const [audName, setAudName] = useState<string>('');
  const [audType, setAudType] = useState<'saved' | 'custom'>('saved');
  const [audCountries, setAudCountries] = useState<string[]>(['EG']);
  const [audCities, setAudCities] = useState<string[]>([]);
  const [audExclCountries, setAudExclCountries] = useState<string[]>([]);
  const [audAgeMin, setAudAgeMin] = useState<number>(18);
  const [audAgeMax, setAudAgeMax] = useState<number>(50);
  const [audGender, setAudGender] = useState<'all' | 'male' | 'female'>('all');
  const [audInterests, setAudInterests] = useState<string>('تجارة إلكترونية، عقارات');

  // Events Manager / Pixel Form
  const [pxName, setPxName] = useState<string>('');
  const [pxDomain, setPxDomain] = useState<string>('egygram.com');
  const [pxRequireConsent, setPxRequireConsent] = useState<boolean>(false);
  const [diagEventName, setDiagEventName] = useState<string>('Purchase');
  const [diagValueMajor, setDiagValueMajor] = useState<string>('450');
  const [diagEventId, setDiagEventId] = useState<string>(() => `ord_${Date.now().toString(36)}`);
  const [diagEgclid, setDiagEgclid] = useState<string>('');

  // Billing Tab Form
  const [topupAmountMajor, setTopupAmountMajor] = useState<string>('500');
  const [topupMethod, setTopupMethod] = useState<
    'kashier_card' | 'kashier_wallet' | 'paypal' | 'sandbox'
  >('kashier_card');
  const [topupSaveCard, setTopupSaveCard] = useState<boolean>(true);
  const [sandboxCardBrand, setSandboxCardBrand] = useState<'visa' | 'mastercard'>('visa');
  const [sandboxCardLast4, setSandboxCardLast4] = useState<string>('4242');

  // Settings & Team RBAC Form
  const [bizNameDraft, setBizNameDraft] = useState<string>('');
  const [bizCountryDraft, setBizCountryDraft] = useState<string>('EG');
  const [bizCurrencyDraft, setBizCurrencyDraft] = useState<AdCurrency>('EGP');
  const [bizTzDraft, setBizTzDraft] = useState<string>('Africa/Cairo');
  const [bizIndustryDraft, setBizIndustryDraft] = useState<string>('general');
  const [bizTaxDraft, setBizTaxDraft] = useState<string>('');
  const [bizAddrDraft, setBizAddrDraft] = useState<string>('');
  const [bizWebDraft, setBizWebDraft] = useState<string>('');
  const [bizSpendCapDraft, setBizSpendCapDraft] = useState<string>('0');
  const [inviteHandle, setInviteHandle] = useState<string>('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'advertiser' | 'analyst'>('advertiser');
  const [acceptTokenDraft, setAcceptTokenDraft] = useState<string>('');

  // Enterprise Advertiser Support Tickets State
  const [supportTickets, setSupportTickets] = useState<SupportTicketRecord[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string>('');
  const [supCategory, setSupCategory] = useState<SupportTicketCategory>('ad_campaign');
  const [supPriority, setSupPriority] = useState<SupportTicketPriority>('normal');
  const [supCampaignId, setSupCampaignId] = useState<string>('');
  const [supPaymentIntentId, setSupPaymentIntentId] = useState<string>('');
  const [supSubject, setSupSubject] = useState<string>('');
  const [supBody, setSupBody] = useState<string>('');
  const [supAttachmentUrl, setSupAttachmentUrl] = useState<string>('');
  const [supReplyBody, setSupReplyBody] = useState<string>('');
  const [supReplyAttachmentUrl, setSupReplyAttachmentUrl] = useState<string>('');

  const notify = useCallback(
    (msg: string) => {
      onNotify?.(msg);
    },
    [onNotify]
  );

  const [anchorEpochMs] = useState<number>(() => Date.now());

  const dateRangeStrings = useMemo(() => {
    const endDate = new Date(anchorEpochMs).toISOString().slice(0, 10);
    const startDate = new Date(anchorEpochMs - (dateDays - 1) * 86_400_000)
      .toISOString()
      .slice(0, 10);
    return {
      startDate,
      endDate,
    };
  }, [anchorEpochMs, dateDays]);

  const reloadPlatformData = useCallback(
    async (targetAccId?: string) => {
      if (!isCloudSession || !cloudUserId) {
        setLoadingBundle(false);
        return;
      }
      setLoadingBundle(true);
      const [bRes, gwRes] = await Promise.all([
        fetchAdsManagerBundle(
          cloudUserId,
          activeIdentity.name,
          targetAccId || selectedAccountId || undefined
        ),
        fetchBillingGatewayConfigCloud(),
      ]);

      setKashierConfigured(gwRes.kashierConfigured);
      setPaypalConfigured(gwRes.paypalConfigured);
      setPaypalClientId(gwRes.paypalClientId);

      if (bRes) {
        setBundle(bRes);
        setSelectedAccountId(bRes.account.id);
        setBizNameDraft(bRes.account.businessName);
        setBizCountryDraft(bRes.account.countryCode);
        setBizCurrencyDraft(bRes.account.currency);
        setBizTzDraft(bRes.account.timezone);
        setBizIndustryDraft(bRes.account.industry);
        setBizTaxDraft(bRes.account.taxId);
        setBizAddrDraft(bRes.account.businessAddress);
        setBizWebDraft(bRes.account.websiteUrl);
        setBizSpendCapDraft(
          bRes.account.spendCapCents > 0 ? String(bRes.account.spendCapMajor) : '0'
        );

        const [rep, tcks] = await Promise.all([
          fetchAdsAnalyticsReportCloud({
            adAccountId: bRes.account.id,
            startDate: dateRangeStrings.startDate,
            endDate: dateRangeStrings.endDate,
            breakdown: breakdownDim,
          }),
          fetchUserSupportTicketsCloud(bRes.account.id),
        ]);
        setAnalytics(rep);
        setSupportTickets(tcks);
      }
      setLoadingBundle(false);
    },
    [
      activeIdentity.name,
      breakdownDim,
      cloudUserId,
      dateRangeStrings.endDate,
      dateRangeStrings.startDate,
      isCloudSession,
      selectedAccountId,
    ]
  );

  useEffect(() => {
    let cancelled = false;
    if (!isCloudSession || !cloudUserId) return;
    void fetchAdsManagerBundle(
      cloudUserId,
      activeIdentity.name,
      selectedAccountId || undefined
    ).then(async (bRes) => {
      if (cancelled || !bRes) {
        if (!cancelled) setLoadingBundle(false);
        return;
      }
      const [gwRes, rep, tcks] = await Promise.all([
        fetchBillingGatewayConfigCloud(),
        fetchAdsAnalyticsReportCloud({
          adAccountId: bRes.account.id,
          startDate: dateRangeStrings.startDate,
          endDate: dateRangeStrings.endDate,
          breakdown: breakdownDim,
        }),
        fetchUserSupportTicketsCloud(bRes.account.id),
      ]);
      if (cancelled) return;
      setKashierConfigured(gwRes.kashierConfigured);
      setPaypalConfigured(gwRes.paypalConfigured);
      setPaypalClientId(gwRes.paypalClientId);
      setBundle(bRes);
      setSelectedAccountId(bRes.account.id);
      setBizNameDraft(bRes.account.businessName);
      setBizCountryDraft(bRes.account.countryCode);
      setBizCurrencyDraft(bRes.account.currency);
      setBizTzDraft(bRes.account.timezone);
      setBizIndustryDraft(bRes.account.industry);
      setBizTaxDraft(bRes.account.taxId);
      setBizAddrDraft(bRes.account.businessAddress);
      setBizWebDraft(bRes.account.websiteUrl);
      setBizSpendCapDraft(
        bRes.account.spendCapCents > 0 ? String(bRes.account.spendCapMajor) : '0'
      );
      setAnalytics(rep);
      setSupportTickets(tcks);
      setLoadingBundle(false);
    });
    return () => {
      cancelled = true;
    };
  }, [
    activeIdentity.name,
    breakdownDim,
    cloudUserId,
    dateRangeStrings.endDate,
    dateRangeStrings.startDate,
    isCloudSession,
    selectedAccountId,
  ]);

  // Auto-handle PayPal In-Context Capture or Kashier Inline 3DS Return URL parameters
  useEffect(() => {
    if (!isCloudSession || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const ppCapture = params.get('paypal_ads_capture') === '1';
    const kashierDone = params.get('kashier_ads_done') === '1';
    const returnedIntentId = (params.get('intent_id') || '').trim();
    const ppToken = (params.get('token') || '').trim();
    if ((!ppCapture && !kashierDone) || !returnedIntentId) return;

    const cleanUrl = window.location.origin + window.location.pathname;
    window.history.replaceState({}, '', cleanUrl);

    let cancelled = false;
    if (ppCapture) {
      void capturePayPalAdIntentCloud({
        intentId: returnedIntentId,
        paypalOrderId: ppToken || undefined,
      }).then(async (cap) => {
        if (cancelled) return;
        setSection('billing');
        setInlineCheckoutSession(null);
        if (cap.ok) {
          notify(
            isAr
              ? `تم تحصيل دفعة PayPal وشحن الرصيد الإعلاني بنجاح (${cap.invoiceNumber || ''})!`
              : `PayPal payment captured and wallet credited (${cap.invoiceNumber || ''})!`
          );
        } else if (cap.error) {
          notify(cap.error);
        }
        await reloadPlatformData(selectedAccountId || undefined);
      });
    } else if (kashierDone) {
      void verifyKashierAdIntentCloud({ intentId: returnedIntentId })
        .then(async (ver) => {
          if (cancelled) return;
          setSection('billing');
          setInlineCheckoutSession(null);
          if (ver.ok && ver.paid) {
            notify(
              isAr
                ? `تم التحقق من دفعة Kashier وشحن المحفظة الإعلانية (${ver.invoiceNumber || ''})!`
                : `Kashier payment verified and wallet credited (${ver.invoiceNumber || ''})!`
            );
          } else {
            notify(
              isAr
                ? 'اكتملت خطوة التحقق البنكي 3DS — تم تحديث حالة المحفظة الإعلانية.'
                : 'Completed 3D Secure verification — refreshed wallet status.'
            );
          }
          await reloadPlatformData(selectedAccountId || undefined);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [isAr, isCloudSession, notify, reloadPlatformData, selectedAccountId]);

  // Listen to official Kashier embedded iframe postMessage events (matching Goldprice.day inline UX)
  useEffect(() => {
    if (!inlineCheckoutSession || inlineCheckoutSession.mode !== 'kashier_inline') return;
    const activeIntentId = inlineCheckoutSession.intentId;

    const onMessage = (event: MessageEvent) => {
      if (
        event.origin !== 'https://checkout.kashier.io' &&
        event.origin !== 'https://payments.kashier.io'
      ) {
        return;
      }
      const msg = event.data as { message?: string } | null;
      if (!msg || typeof msg !== 'object') return;
      if (msg.message === 'closeIframe') {
        setInlineCheckoutSession(null);
      } else if (msg.message === 'paymentSuccess') {
        void verifyKashierAdIntentCloud({ intentId: activeIntentId }).then(async (ver) => {
          if (ver.ok && ver.paid) {
            setInlineCheckoutSession(null);
            notify(
              isAr
                ? `تم تأكيد الدفع البنكي وشحن الرصيد الإعلاني فوراً (${ver.invoiceNumber || ''})!`
                : `Card payment verified and wallet credited (${ver.invoiceNumber || ''})!`
            );
            await reloadPlatformData(selectedAccountId || undefined);
          }
        });
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [inlineCheckoutSession, isAr, notify, reloadPlatformData, selectedAccountId]);

  // Mount official PayPal JS SDK Buttons directly inside the Dark Navy Billing Panel
  useEffect(() => {
    if (
      !inlineCheckoutSession ||
      inlineCheckoutSession.mode !== 'paypal_inline' ||
      !inlineCheckoutSession.paypalOrderId
    ) {
      return;
    }
    const resolvedClientId = inlineCheckoutSession.paypalClientId || paypalClientId;
    if (!resolvedClientId) return;

    let cancelled = false;
    const activeIntentId = inlineCheckoutSession.intentId;
    const activeOrderId = inlineCheckoutSession.paypalOrderId;

    const mountButtons = async () => {
      const container = paypalButtonsRef.current;
      if (!container) return;
      container.innerHTML = '';

      const scriptId = 'egygram-ads-paypal-sdk';
      const sdkSrc = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(
        resolvedClientId
      )}&currency=USD&intent=capture`;

      type PayPalNamespace = {
        Buttons: (opts: {
          style?: Record<string, string>;
          createOrder: () => Promise<string>;
          onApprove: (data: { orderID?: string }) => Promise<void>;
          onError?: (err: unknown) => void;
        }) => { render: (el: HTMLElement) => Promise<void> };
      };

      const loadSdk = (): Promise<PayPalNamespace> =>
        new Promise((resolve, reject) => {
          const win = window as unknown as { paypal?: PayPalNamespace };
          if (win.paypal?.Buttons) {
            resolve(win.paypal);
            return;
          }
          const existing = document.getElementById(scriptId) as HTMLScriptElement | null;
          if (existing && existing.src !== sdkSrc) {
            existing.remove();
          }
          const script = document.createElement('script');
          script.id = scriptId;
          script.src = sdkSrc;
          script.async = true;
          script.onload = () => {
            const loaded = (window as unknown as { paypal?: PayPalNamespace }).paypal;
            if (loaded?.Buttons) resolve(loaded);
            else reject(new Error('PayPal Buttons unavailable'));
          };
          script.onerror = () => reject(new Error('تعذر تحميل PayPal SDK المدمج.'));
          document.body.appendChild(script);
        });

      try {
        const pp = await loadSdk();
        if (cancelled || !paypalButtonsRef.current) return;
        setPaypalSdkFallbackHint('');
        await pp
          .Buttons({
            style: { layout: 'vertical', color: 'blue', shape: 'rect', label: 'paypal' },
            createOrder: async () => activeOrderId,
            onApprove: async (data) => {
              const cap = await capturePayPalAdIntentCloud({
                intentId: activeIntentId,
                paypalOrderId: data.orderID || activeOrderId,
              });
              if (cap.ok) {
                setInlineCheckoutSession(null);
                notify(
                  isAr
                    ? `تم تحصيل دفعة PayPal وشحن المحفظة الإعلانية فوراً (${cap.invoiceNumber || ''})!`
                    : `PayPal payment captured and wallet credited (${cap.invoiceNumber || ''})!`
                );
                await reloadPlatformData(selectedAccountId || undefined);
              } else if (cap.error) {
                notify(cap.error);
              }
            },
            onError: () => {
              if (!cancelled) {
                setPaypalSdkFallbackHint(
                  isAr
                    ? 'يمكنك أيضاً إتمام الموافقة من الزر الاحتياطي أدناه.'
                    : 'You can also approve via the fallback button below.'
                );
              }
            },
          })
          .render(paypalButtonsRef.current);
      } catch (err) {
        if (!cancelled) {
          setPaypalSdkFallbackHint(
            err instanceof Error ? err.message : 'PayPal SDK blocked by browser extension'
          );
        }
      }
    };

    void mountButtons();
    return () => {
      cancelled = true;
    };
  }, [inlineCheckoutSession, isAr, notify, paypalClientId, reloadPlatformData, selectedAccountId]);

  // Live Audience Size Estimator inside Drawer
  useEffect(() => {
    if (!drawerOpen || !isCloudSession) return;
    let cancelled = false;
    void estimateTargetAudienceCloud({
      countries: draftCountries,
      cities: draftCities,
      ageMin: draftAgeMin,
      ageMax: draftAgeMax,
      gender: draftGender,
    }).then((est) => {
      if (!cancelled) setAudienceEstimate(est);
    });
    return () => {
      cancelled = true;
    };
  }, [drawerOpen, isCloudSession, draftCountries, draftCities, draftAgeMin, draftAgeMax, draftGender]);

  const account: AdAccountRecord | null = bundle?.account || null;
  const currency: AdCurrency = account?.currency || 'EGP';
  const myRole: AdAccountRole = account?.myRole || 'analyst';
  const canWriteCampaigns =
    (myRole === 'owner' || myRole === 'admin' || myRole === 'advertiser') &&
    account?.status === 'active';
  const canManageBillingAndTeam = myRole === 'owner' || myRole === 'admin';

  const campaigns = useMemo(() => bundle?.campaigns ?? [], [bundle?.campaigns]);
  const adSets = useMemo(() => bundle?.adSets ?? [], [bundle?.adSets]);
  const creatives = useMemo(() => bundle?.creatives ?? [], [bundle?.creatives]);
  const audiences = bundle?.audiences || [];
  const pixels = bundle?.pixels || [];
  const pixelEvents = bundle?.pixelEvents || [];
  const paymentMethods = bundle?.paymentMethods || [];
  const paymentIntents = bundle?.paymentIntents || [];
  const walletTransactions = bundle?.walletTransactions || [];
  const invoices = bundle?.invoices || [];
  const leads = bundle?.leads || [];
  const members = bundle?.members || [];
  const invitations = bundle?.invitations || [];
  const auditLogs = bundle?.auditLogs || [];

  const draftCampaigns = useMemo(
    () => campaigns.filter((c) => c.status === 'draft'),
    [campaigns]
  );

  // Filtered & Sorted Campaigns / Ad Sets / Creatives
  const filteredCampaigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = campaigns.filter((c) => {
      if (c.status === 'archived') return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (q && !`${c.title} ${c.advertiserName} ${c.brandDomain}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      let diff = 0;
      if (sortField === 'name') diff = a.title.localeCompare(b.title);
      else if (sortField === 'budget') diff = a.budgetCents - b.budgetCents;
      else if (sortField === 'spent') diff = a.spentCents - b.spentCents;
      else if (sortField === 'impressions') diff = a.impressions - b.impressions;
      else if (sortField === 'reach') diff = a.reach - b.reach;
      else if (sortField === 'clicks') diff = a.clicks - b.clicks;
      else if (sortField === 'conversions') diff = a.conversions - b.conversions;
      return sortAsc ? diff : -diff;
    });
  }, [campaigns, searchQuery, sortAsc, sortField, statusFilter]);

  const filteredAdSets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return adSets.filter((s) => {
      if (s.status === 'archived') return false;
      if (drillCampaignId && s.campaignId !== drillCampaignId) return false;
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (q && !`${s.name} ${s.interests}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [adSets, drillCampaignId, searchQuery, statusFilter]);

  const filteredCreatives = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return creatives.filter((cr) => {
      if (cr.status === 'archived') return false;
      if (drillCampaignId && cr.campaignId !== drillCampaignId) return false;
      if (drillAdSetId && cr.adSetId !== drillAdSetId) return false;
      if (statusFilter !== 'all' && cr.status !== statusFilter) return false;
      if (q && !`${cr.name} ${cr.headline} ${cr.primaryText}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [creatives, drillAdSetId, drillCampaignId, searchQuery, statusFilter]);

  const toggleSort = (f: SortField) => {
    if (sortField === f) setSortAsc((p) => !p);
    else {
      setSortField(f);
      setSortAsc(false);
    }
  };

  // Open Drawer for New Campaign OR Edit Existing Campaign
  const openCreateDrawer = () => {
    setEditCampaignId('');
    setEditAdSetId('');
    setEditCreativeId('');
    setDraftIdentityId(activeIdentity.id);
    setDraftTitle('');
    setDraftGoal('traffic');
    setDraftBudgetStrategy('abo');
    setDraftBudgetType('lifetime');
    setDraftBudgetMajor(currency === 'EGP' ? '300' : '25');
    setDraftBidStrategy('auto_lowest_cost');
    setDraftStartAt(new Date().toISOString().slice(0, 16));
    setDraftEndAt('');
    setDraftAdSetName(isAr ? 'المجموعة الإعلانية الرئيسية' : 'Primary Ad Set');
    setDraftAudienceId('');
    setDraftExcludedAudienceIds([]);
    setDraftCountries(['EG']);
    setDraftCities([]);
    setDraftExcludedCountries([]);
    setDraftAgeMin(18);
    setDraftAgeMax(55);
    setDraftGender('all');
    setDraftInterests('تسوق، تقنية، أعمال');
    setDraftPlacements(['feed', 'stories', 'reels']);
    setDraftDevices(['mobile', 'desktop']);
    setDraftFreqCount(3);
    setDraftFreqHours(24);
    setDraftAdName(isAr ? 'الإعلان الرئيسي 1' : 'Primary Ad 1');
    setDraftPixelId(pixels[0]?.id || '');
    setDraftExistingPostId('');
    setDraftFormat('single_image');
    setDraftPrimaryText('');
    setDraftHeadline('');
    setDraftDescription('');
    setDraftMediaUrl('');
    setDraftBrandDomain('egygram.com');
    setDraftCta(isAr ? 'زيارة الموقع' : 'Learn More');
    setDraftDestUrl('https://egygram.com');
    setDraftLeadFormTitle(isAr ? 'سجّل بياناتك للتواصل السريع' : 'Leave your contact details');
    setDrawerStep(1);
    setDrawerOpen(true);
  };

  const openEditDrawer = (camp: AdCampaignRecord) => {
    const linkedSet: AdSetRecord | undefined = adSets.find((s) => s.campaignId === camp.id);
    const linkedCr: AdCreativeRecord | undefined = creatives.find((cr) => cr.campaignId === camp.id);

    setEditCampaignId(camp.id);
    setEditAdSetId(linkedSet?.id || '');
    setEditCreativeId(linkedCr?.id || '');
    setDraftIdentityId(camp.advertiserId);
    setDraftTitle(camp.title);
    setDraftGoal(camp.campaignGoal);
    setDraftBudgetStrategy(camp.budgetStrategy);
    setDraftBudgetType(camp.budgetType);
    setDraftBudgetMajor(String(camp.budgetMajor));
    setDraftBidStrategy(camp.bidStrategy);
    setDraftStartAt(camp.startAt ? camp.startAt.slice(0, 16) : new Date().toISOString().slice(0, 16));
    setDraftEndAt(camp.endAt ? camp.endAt.slice(0, 16) : '');

    setDraftAdSetName(linkedSet?.name || 'المجموعة الإعلانية الرئيسية');
    setDraftAudienceId(linkedSet?.audienceId || '');
    setDraftExcludedAudienceIds(linkedSet?.excludedAudienceIds || []);
    setDraftCountries(linkedSet?.countries || camp.targetCountries || ['EG']);
    setDraftCities(linkedSet?.cities || []);
    setDraftExcludedCountries(linkedSet?.excludedCountries || []);
    setDraftAgeMin(linkedSet?.ageMin || 18);
    setDraftAgeMax(linkedSet?.ageMax || 55);
    setDraftGender(linkedSet?.gender || camp.genderTarget || 'all');
    setDraftInterests(linkedSet?.interests || 'عام');
    setDraftPlacements((linkedSet?.placements || camp.placements || ['feed']) as AdPlacementSlot[]);
    setDraftDevices(linkedSet?.deviceTypes || ['mobile', 'desktop']);
    setDraftFreqCount(linkedSet?.frequencyCapCount || 3);
    setDraftFreqHours(linkedSet?.frequencyCapWindowHours || 24);

    setDraftAdName(linkedCr?.name || 'الإعلان الرئيسي 1');
    setDraftPixelId(linkedCr?.pixelId || '');
    setDraftExistingPostId(linkedCr?.existingPostId || '');
    setDraftFormat(linkedCr?.format || 'single_image');
    setDraftPrimaryText(linkedCr?.primaryText || camp.adText);
    setDraftHeadline(linkedCr?.headline || camp.title);
    setDraftDescription(linkedCr?.description || '');
    setDraftMediaUrl(linkedCr?.mediaUrl || camp.imageUrl || '');
    if (linkedCr?.carouselCards && linkedCr.carouselCards.length >= 2) {
      setDraftCarouselCards(linkedCr.carouselCards);
    }
    setDraftBrandDomain(camp.brandDomain || 'egygram.com');
    setDraftCta(linkedCr?.ctaLabel || camp.ctaLabel || 'زيارة الموقع');
    setDraftDestUrl(linkedCr?.destinationUrl || camp.destinationUrl || 'https://egygram.com');
    setDraftLeadFormTitle(linkedCr?.leadFormTitle || camp.leadFormTitle || '');
    setDrawerStep(1);
    setDrawerOpen(true);
  };

  const handleCreativeFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedMime = /^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm))$/i;
    if (!allowedMime.test(file.type)) {
      notify(isAr ? 'نوع الملف غير مدعوم. ارفع JPG/PNG/WebP أو فيديو MP4/WebM.' : 'Unsupported file type. Use JPG/PNG/WebP or MP4/WebM.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      notify(isAr ? 'حجم الملف يتجاوز الحد الأقصى (25 ميجابايت).' : 'File exceeds 25MB limit.');
      return;
    }
    if (!onUploadCreative) {
      notify(isAr ? 'يرجى تسجيل الدخول السحابي لرفع الوسائط.' : 'Sign in to upload media.');
      return;
    }
    setUploadingMedia(true);
    const uploadedUrl = await onUploadCreative(file);
    setUploadingMedia(false);
    if (uploadedUrl) {
      setDraftMediaUrl(uploadedUrl);
      if (file.type.startsWith('video/')) setDraftFormat('video');
      notify(isAr ? 'تم رفع وسائط الإعلان والتحقق منها بنجاح.' : 'Creative media uploaded and verified.');
    }
  };

  const isValidHttpsDest = useMemo(() => {
    const u = draftDestUrl.trim();
    if (!u) return draftGoal === 'leads';
    return /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(u) && !/(javascript:|data:)/i.test(u);
  }, [draftDestUrl, draftGoal]);

  const handleSaveOrSubmitCampaign = async (submitForReview: boolean) => {
    if (!account) return;
    if (draftTitle.trim().length < 2 || draftPrimaryText.trim().length < 2) {
      notify(isAr ? 'يرجى إدخال اسم الحملة والنص الأساسي للإعلان.' : 'Please enter campaign title and primary ad text.');
      return;
    }
    if (!isValidHttpsDest) {
      notify(isAr ? 'رابط الوجهة يجب أن يبدأ بـ https:// لنطاق صالح.' : 'Destination URL must be a valid https:// address.');
      return;
    }
    if (draftPlacements.length === 0) {
      notify(isAr ? 'اختر موضع عرض واحداً على الأقل.' : 'Select at least one placement.');
      return;
    }

    const budgetMajorNum = Number(draftBudgetMajor);
    if (!Number.isFinite(budgetMajorNum) || budgetMajorNum < 10) {
      notify(isAr ? 'الحد الأدنى للميزانية هو 10 وحدات عملة.' : 'Minimum budget is 10.00.');
      return;
    }
    const budgetCents = Math.round(budgetMajorNum * 100);

    if (submitForReview && !account.termsAcceptedAt) {
      notify(isAr ? 'يجب قبول شروط وسياسات الإعلانات أولاً قبل إرسال الحملة للمراجعة.' : 'Accept Advertising Terms first before submitting for review.');
      return;
    }

    const chosenIdentity =
      identities.find((i) => i.id === draftIdentityId) || activeIdentity;

    const mediaUrls =
      draftFormat === 'carousel'
        ? draftCarouselCards.map((c) => c.imageUrl.trim()).filter(Boolean)
        : draftMediaUrl.trim()
          ? [draftMediaUrl.trim()]
          : [];

    setBusyKey('save-campaign');
    const res = await upsertCampaignHierarchyCloud({
      adAccountId: account.id,
      campaignId: editCampaignId || undefined,
      adSetId: editAdSetId || undefined,
      creativeId: editCreativeId || undefined,
      submitForReview,
      advertiserType: chosenIdentity.kind === 'page' ? 'page' : 'profile',
      advertiserId: chosenIdentity.id,
      advertiserName: chosenIdentity.name,
      advertiserHandle: chosenIdentity.handle,
      advertiserAvatar: chosenIdentity.avatar,
      title: draftTitle.trim(),
      adSetName: draftAdSetName.trim() || 'Primary Ad Set',
      adName: draftAdName.trim() || 'Primary Ad',
      adText: draftPrimaryText.trim(),
      headline: draftHeadline.trim() || draftTitle.trim(),
      description: draftDescription.trim(),
      imageUrl: mediaUrls[0] || '',
      mediaUrls,
      carouselCards: draftFormat === 'carousel' ? draftCarouselCards : [],
      format: draftFormat,
      brandDomain: draftBrandDomain.trim() || 'egygram.com',
      ctaLabel: draftCta.trim() || 'اكتشف المزيد',
      campaignGoal: draftGoal,
      budgetType: draftBudgetType,
      budgetStrategy: draftBudgetStrategy,
      bidStrategy: draftBidStrategy,
      budgetCents,
      countries: draftCountries,
      cities: draftCities,
      excludedCountries: draftExcludedCountries,
      excludedAudienceIds: draftExcludedAudienceIds,
      ageMin: Math.max(18, draftAgeMin),
      ageMax: Math.max(18, draftAgeMax),
      gender: draftGender,
      interests: draftInterests.trim() || 'عام',
      placements: draftPlacements,
      devices: draftDevices,
      frequencyCapCount: draftFreqCount,
      frequencyCapHours: draftFreqHours,
      destinationUrl: draftDestUrl.trim(),
      leadFormTitle: draftGoal === 'leads' ? draftLeadFormTitle.trim() : '',
      startAt: draftStartAt ? new Date(draftStartAt).toISOString() : new Date().toISOString(),
      endAt: draftEndAt ? new Date(draftEndAt).toISOString() : null,
      pixelId: draftPixelId || undefined,
      audienceId: draftAudienceId || undefined,
      existingPostId: draftExistingPostId || undefined,
    });
    setBusyKey('');

    if (!res.ok) {
      if (res.error?.includes('INSUFFICIENT_AD_BALANCE')) {
        notify(
          isAr
            ? 'رصيد المحفظة الإعلانية غير كافٍ لحجز ميزانية الحملة — اشحن الرصيد أولاً أو احفظها كمسودة.'
            : 'Insufficient Ad Wallet balance to reserve campaign escrow — top up first or save as draft.'
        );
      } else {
        notify(res.error || (isAr ? 'تعذر حفظ الحملة.' : 'Failed to save campaign.'));
      }
      return;
    }

    setDrawerOpen(false);
    if (res.status === 'rejected') {
      notify(
        isAr
          ? 'تم رفض الحملة تلقائياً لمخالفة سياسات المحتوى الإعلاني دون خصم أي رصيد.'
          : 'Campaign auto-rejected by policy scanner with zero escrow deduction.'
      );
    } else if (submitForReview) {
      notify(
        isAr
          ? 'تم حجز الميزانية في الضمان (Escrow) وإرسال الحملة إلى طابور المراجعة.'
          : 'Budget reserved in Escrow and campaign submitted to moderation queue.'
      );
    } else {
      notify(isAr ? 'تم حفظ المسودة في قاعدة البيانات.' : 'Draft saved to database.');
    }
    await reloadPlatformData(account.id);
  };

  // Real KPI Rollup Metrics from Analytics Cube
  const kpiMetrics = (() => {
    const curr = analytics?.current || {
      impressions: 0,
      reach: 0,
      clicks: 0,
      leads: 0,
      conversions: 0,
      conversionValueCents: 0,
      spentMicroUsd: 0,
      spentNativeCents: 0,
    };
    const prev = analytics?.previous || {
      impressions: 0,
      reach: 0,
      clicks: 0,
      leads: 0,
      conversions: 0,
      conversionValueCents: 0,
      spentMicroUsd: 0,
      spentNativeCents: 0,
    };

    const ctr = curr.impressions > 0 ? (curr.clicks / curr.impressions) * 100 : 0;
    const prevCtr = prev.impressions > 0 ? (prev.clicks / prev.impressions) * 100 : 0;
    const freq = curr.reach > 0 ? curr.impressions / curr.reach : 0;
    const cpcCents = curr.clicks > 0 ? Math.round(curr.spentNativeCents / curr.clicks) : 0;
    const cpmCents =
      curr.impressions > 0 ? Math.round((curr.spentNativeCents * 1000) / curr.impressions) : 0;
    const cpaCents =
      curr.conversions > 0 ? Math.round(curr.spentNativeCents / curr.conversions) : 0;
    const roas =
      curr.spentNativeCents > 0 ? curr.conversionValueCents / curr.spentNativeCents : 0;

    return {
      curr,
      prev,
      ctr,
      prevCtr,
      freq,
      cpcCents,
      cpmCents,
      cpaCents,
      roas,
    };
  })();

  // SVG Daily Trend Polyline points
  const chartPoints = useMemo(() => {
    const pts = analytics?.dailySeries || [];
    if (pts.length === 0) return { impPath: '', clickPath: '', maxImp: 0 };
    const maxImp = Math.max(1, ...pts.map((p) => p.impressions));
    const maxClk = Math.max(1, ...pts.map((p) => p.clicks));
    const w = 680;
    const h = 150;
    const stepX = pts.length > 1 ? w / (pts.length - 1) : w;

    const impPath = pts
      .map((p, idx) => {
        const x = +(idx * stepX).toFixed(1);
        const y = +(h - (p.impressions / maxImp) * (h - 20) - 10).toFixed(1);
        return `${x},${y}`;
      })
      .join(' ');

    const clickPath = pts
      .map((p, idx) => {
        const x = +(idx * stepX).toFixed(1);
        const y = +(h - (p.clicks / maxClk) * (h - 20) - 10).toFixed(1);
        return `${x},${y}`;
      })
      .join(' ');

    return { impPath, clickPath, maxImp };
  }, [analytics]);

  if (!isCloudSession || !cloudUserId) {
    return (
      <div className="eg-ads-shell" dir={isAr ? 'rtl' : 'ltr'} data-ads-surface={surface}>
        <div style={{ margin: 'auto', maxWidth: 460, padding: 24 }} className="eg-ads-panel">
          <EgygramLockup size="sm" theme="dark" />
          <h2 style={{ fontSize: 19, fontWeight: 800, margin: '14px 0 8px' }}>
            {isAr ? 'تسجيل الدخول مطلوب لإدارة الحسابات الإعلانية' : 'Sign In Required for Ads Manager'}
          </h2>
          <p style={{ fontSize: 13.5, color: 'var(--ads-text-sub)', lineHeight: 1.6 }}>
            {isAr
              ? 'ترتبط لوحة Egygram Ads Manager بمحفظة الضمان السحابية وسجلات الفوترة وصلاحيات المعلنين على الخادم.'
              : 'Egygram Ads Manager requires an authenticated account for server-isolated ad accounts, escrow wallets, and analytics.'}
          </p>
          {onBackToApp && (
            <button type="button" className="eg-ads-btn is-publish" style={{ marginTop: 14 }} onClick={onBackToApp}>
              {isAr ? 'الانتقال لبوابة الدخول' : 'Go to Sign In'}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="eg-ads-shell" dir={isAr ? 'rtl' : 'ltr'} data-ads-surface={surface}>
      {/* Sidebar */}
      <aside className="eg-ads-sidebar" aria-label={isAr ? 'قائمة مدير الإعلانات' : 'Ads Manager Navigation'}>
        <div>
          <div className="eg-ads-brand-box">
            <div className="eg-ads-brand-row">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <EgygramLockup size="sm" theme={surface === 'dark' ? 'dark' : 'light'} />
              </div>
              <span className="eg-ads-brand-sub">Ads Manager</span>
            </div>

            {/* Multi-Account Switcher */}
            {bundle && (
              <>
                <select
                  className="eg-ads-account-switcher"
                  value={account?.id || ''}
                  aria-label={isAr ? 'تبديل الحساب الإعلاني' : 'Switch Ad Account'}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    if (nextId === '__new__') {
                      setNewAccOpen(true);
                      return;
                    }
                    setSelectedAccountId(nextId);
                  }}
                >
                  {bundle.accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.businessName} ({acc.accountCode} · {acc.currency})
                    </option>
                  ))}
                  <option value="__new__">
                    {isAr ? '+ إنشاء حساب إعلاني جديد...' : '+ Create New Ad Account...'}
                  </option>
                </select>

                <div className="eg-ads-account-meta">
                  <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    {account?.accountCode}
                  </span>
                  <span className="eg-ads-role-badge">{myRole}</span>
                </div>
              </>
            )}
          </div>

          <nav className="eg-ads-nav">
            {(
              [
                ['overview', isAr ? 'نظرة عامة والتأهيل' : 'Overview & Onboarding', <ChartBarIcon key="ov" size={16} />, undefined],
                ['campaigns', isAr ? 'الحملات الإعلانية' : 'Campaigns', <MegaphoneIcon key="cp" size={16} />, campaigns.filter((c) => c.status !== 'archived').length],
                ['reports', isAr ? 'التقارير والتحليلات' : 'Analytics & Reports', <EyeIcon key="rp" size={16} />, undefined],
                ['audiences', isAr ? 'الجماهير والاستهداف' : 'Audiences', <UsersIcon key="au" size={16} />, audiences.length],
                ['events', isAr ? 'مدير الأحداث (Pixel)' : 'Events & Pixel', <TargetIcon key="ev" size={16} />, pixels.length],
                ['billing', isAr ? 'المحفظة والفوترة' : 'Wallet & Billing', <WalletIcon key="bl" size={16} />, invoices.length],
                ['settings', isAr ? 'إعدادات الحساب والفريق' : 'Account & Team RBAC', <SettingsIcon key="st" size={16} />, members.length],
                [
                  'support',
                  isAr ? 'دعم الإعلانات والتذاكر' : 'Ads Support & Tickets',
                  <MessagesIcon key="sp" size={16} />,
                  supportTickets.filter((t) => t.unreadByUser || (t.status !== 'resolved' && t.status !== 'closed')).length || undefined,
                ],
              ] as const
            ).map(([id, label, icon, badge]) => (
              <button
                key={id}
                type="button"
                className={`eg-ads-nav-btn ${section === id ? 'is-active' : ''}`}
                onClick={() => setSection(id)}
              >
                {icon}
                <span>{label}</span>
                {typeof badge === 'number' && (
                  <span className="eg-ads-nav-badge tabular-nums">{badge}</span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="eg-ads-sidebar-foot">
          <button
            type="button"
            className="eg-ads-btn"
            style={{ width: '100%' }}
            onClick={() => setNewAccOpen(true)}
          >
            <PlusSquareIcon size={14} />
            <span>{isAr ? 'حساب إعلاني جديد' : 'New Ad Account'}</span>
          </button>

          {onOpenLandingPage && (
            <button
              type="button"
              className="eg-ads-btn"
              style={{ width: '100%' }}
              onClick={onOpenLandingPage}
            >
              <span>{isAr ? 'صفحة إعلانات الأعمال /ads' : 'Ads Landing (/ads)'}</span>
            </button>
          )}

          {onBackToApp && (
            <button
              type="button"
              className="eg-ads-btn"
              style={{ width: '100%' }}
              onClick={onBackToApp}
            >
              <ChevronRightIcon size={14} />
              <span>{isAr ? 'العودة لتطبيق إيجي غرام' : 'Back to Egygram'}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="eg-ads-main">
        {/* Sticky Topbar */}
        <header className="eg-ads-topbar">
          <div className="eg-ads-topbar-group">
            <button
              type="button"
              className="eg-ads-btn is-create"
              disabled={!canWriteCampaigns}
              title={
                !canWriteCampaigns
                  ? isAr
                    ? 'متاح فقط لأدوار Owner / Admin / Advertiser على حساب نشط'
                    : 'Requires Owner, Admin, or Advertiser role on an active account'
                  : undefined
              }
              onClick={openCreateDrawer}
            >
              <PlusSquareIcon size={15} />
              <span>{isAr ? 'إنشاء حملة' : 'Create Campaign'}</span>
            </button>

            {draftCampaigns.length > 0 && canWriteCampaigns && (
              <button
                type="button"
                className="eg-ads-btn is-publish"
                disabled={busyKey === 'pub-drafts'}
                onClick={async () => {
                  if (!account) return;
                  if (!account.termsAcceptedAt) {
                    notify(isAr ? 'اقبل شروط الإعلانات أولاً قبل إرسال المسودات للمراجعة.' : 'Accept Advertising Terms first.');
                    return;
                  }
                  setBusyKey('pub-drafts');
                  const res = await publishCampaignDraftsCloud(draftCampaigns.map((d) => d.id));
                  setBusyKey('');
                  if (!res.ok) {
                    notify(res.error || (isAr ? 'تعذر إرسال المسودات للمراجعة (تحقق من الرصيد).' : 'Failed to submit drafts (check wallet balance).'));
                    return;
                  }
                  notify(
                    isAr
                      ? `تم حجز الميزانية وإرسال ${res.publishedCount} مسودة للمراجعة.`
                      : `Reserved escrow and submitted ${res.publishedCount} draft(s) for review.`
                  );
                  await reloadPlatformData(account.id);
                }}
              >
                <span>
                  {isAr
                    ? `مراجعة ونشر المسودات (${draftCampaigns.length})`
                    : `Submit Drafts (${draftCampaigns.length})`}
                </span>
              </button>
            )}

            <button
              type="button"
              className="eg-ads-btn"
              disabled={loadingBundle}
              onClick={() => void reloadPlatformData(account?.id)}
              title={isAr ? 'تحديث البيانات من السحابة' : 'Refresh live data'}
            >
              <RefreshIcon size={14} />
              <span>{loadingBundle ? (isAr ? 'جارٍ التحديث...' : 'Syncing...') : isAr ? 'تحديث' : 'Refresh'}</span>
            </button>
          </div>

          <div className="eg-ads-topbar-group">
            {/* Wallet Balance & Escrow Pill */}
            {account && (
              <button
                type="button"
                className="eg-ads-score-pill"
                style={{ cursor: 'pointer' }}
                onClick={() => setSection('billing')}
              >
                <WalletIcon size={14} />
                <span>{isAr ? 'الرصيد:' : 'Balance:'}</span>
                <strong dir="ltr" style={{ unicodeBidi: 'isolate', color: '#4ADE80' }}>
                  {formatMoneyMinor(account.adBalanceCents, currency)}
                </strong>
                {account.escrowReservedCents > 0 && (
                  <span style={{ fontSize: 11, color: 'var(--ads-text-sub)' }}>
                    ({isAr ? 'محجوز:' : 'Escrow:'}{' '}
                    <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                      {formatMoneyMinor(account.escrowReservedCents, currency)}
                    </span>
                    )
                  </span>
                )}
              </button>
            )}

            {/* Real Computed Account Readiness Score */}
            <div className="eg-ads-score-pill">
              <span className="eg-ads-score-ring tabular-nums">
                {analytics?.opportunityScore ?? 20}
              </span>
              <span>{isAr ? 'جاهزية الحساب' : 'Readiness'}</span>
            </div>

            {/* Period Selector */}
            <select
              className="eg-ads-toolbar-select"
              value={dateDays}
              onChange={(e) => setDateDays(Number(e.target.value) as 7 | 14 | 30 | 90)}
              aria-label={isAr ? 'الفترة الزمنية' : 'Date range'}
            >
              <option value={7}>{isAr ? 'آخر 7 أيام' : 'Last 7 days'}</option>
              <option value={14}>{isAr ? 'آخر 14 يوماً' : 'Last 14 days'}</option>
              <option value={30}>{isAr ? 'آخر 30 يوماً' : 'Last 30 days'}</option>
              <option value={90}>{isAr ? 'آخر 90 يوماً' : 'Last 90 days'}</option>
            </select>

            {/* Surface Dark Navy / Light Slate */}
            <button
              type="button"
              className="eg-ads-btn"
              onClick={() => setSurface((s) => (s === 'dark' ? 'light' : 'dark'))}
              title={isAr ? 'تبديل مظهر لوحة الأعمال' : 'Toggle dark/light workspace'}
            >
              {surface === 'dark' ? <SunIcon size={14} /> : <MoonIcon size={14} />}
            </button>

            {/* RTL / LTR Bilingual Switch */}
            <button
              type="button"
              className="eg-ads-btn"
              onClick={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
            >
              <GlobeIcon size={14} />
              <span>{isAr ? 'EN' : 'عربي'}</span>
            </button>
          </div>
        </header>

        <main className="eg-ads-body">
          {/* Actionable Account Restriction or Onboarding Prerequisite Blockers */}
          {account?.status === 'restricted' && (
            <div className="eg-ads-blocker-banner is-restricted">
              <div>
                <strong>
                  {isAr ? 'هذا الحساب الإعلاني مقيّد حالياً من النشر:' : 'Ad Account Restricted:'}
                </strong>{' '}
                <span>{account.restrictionReason || (isAr ? 'مخالفة سياسات المنصة الإعلانية' : 'Policy restriction')}</span>
              </div>
            </div>
          )}

          {account && !account.termsAcceptedAt && (
            <div className="eg-ads-blocker-banner">
              <div>
                <strong>
                  {isAr ? 'خطوة مطلوبة قبل تفعيل الحملات:' : 'Action Required Before Launching Ads:'}
                </strong>{' '}
                <span>
                  {isAr
                    ? 'يجب قبول شروط وسياسات الإعلانات وحماية خصوصية المستخدمين لتتمكن من إرسال الحملات للمراجعة.'
                    : 'Please accept Egygram Advertising Policies & User Privacy Standards to submit campaigns for review.'}
                </span>
              </div>
              {canManageBillingAndTeam && (
                <button
                  type="button"
                  className="eg-ads-btn is-publish"
                  disabled={busyKey === 'accept-terms'}
                  onClick={async () => {
                    setBusyKey('accept-terms');
                    const res = await acceptAdAccountTermsCloud(account.id);
                    setBusyKey('');
                    if (res.ok) {
                      notify(isAr ? 'تم توثيق قبول شروط وسياسات الإعلانات.' : 'Advertising Terms accepted.');
                      await reloadPlatformData(account.id);
                    } else {
                      notify(res.error || 'Error');
                    }
                  }}
                >
                  <CheckCircleIcon size={14} />
                  <span>{isAr ? 'الموافقة على الشروط الآن' : 'Accept Advertising Terms'}</span>
                </button>
              )}
            </div>
          )}

          {myRole === 'analyst' && (
            <div className="eg-ads-blocker-banner">
              <span>
                {isAr
                  ? 'أنت تتصفح هذا الحساب بصلاحية محلل (Analyst — قراءة وتقارير فقط). لا يمكنك تعديل الحملات أو الفوترة.'
                  : 'You have Analyst (Read-Only) access on this Ad Account. Campaign edits and billing actions are disabled.'}
              </span>
            </div>
          )}

          {/* ================================================================
              1. OVERVIEW, GUIDED ONBOARDING & LIVE PLACEMENT TEST BENCH
             ================================================================ */}
          {section === 'overview' && account && (
            <>
              {/* Guided Advertiser Onboarding Progress */}
              <div className="eg-ads-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <strong style={{ fontSize: 16 }}>
                      {isAr ? 'رحلة تأهيل وإطلاق المعلن (Advertiser Onboarding)' : 'Guided Advertiser Onboarding'}
                    </strong>
                    <div style={{ fontSize: 12.5, color: 'var(--ads-text-sub)' }}>
                      {isAr
                        ? 'جميع الخطوات متصلة بقاعدة البيانات الفعلية ومحرك المزاد والتقارير.'
                        : 'Live checklist reflecting your actual account, escrow wallet, moderation, and delivery state.'}
                    </div>
                  </div>
                  <span dir="ltr" style={{ fontSize: 12, color: 'var(--ads-text-sub)', unicodeBidi: 'isolate' }}>
                    {account.accountCode} · {account.timezone}
                  </span>
                </div>

                <div className="eg-ads-onboarding-grid">
                  {[
                    {
                      done: Boolean(account.id && account.businessName),
                      title: isAr ? '1. إنشاء الحساب وبيانات النشاط' : '1. Business Profile & Currency',
                      desc: `${account.businessName} (${account.countryCode} · ${account.currency})`,
                      btn: isAr ? 'تعديل البيانات' : 'Edit Profile',
                      onClick: () => setSection('settings'),
                    },
                    {
                      done: Boolean(account.termsAcceptedAt),
                      title: isAr ? '2. قبول الشروط والسياسات' : '2. Accept Ad Policies',
                      desc: account.termsAcceptedAt
                        ? isAr
                          ? 'تم التوثيق في سجل التدقيق ✓'
                          : 'Verified in audit log ✓'
                        : isAr
                          ? 'مطلوب قبل إرسال أي حملة للمراجعة'
                          : 'Required before campaign submission',
                      btn: !account.termsAcceptedAt && canManageBillingAndTeam ? (isAr ? 'قبول الآن' : 'Accept') : undefined,
                      onClick: async () => {
                        await acceptAdAccountTermsCloud(account.id);
                        await reloadPlatformData(account.id);
                      },
                    },
                    {
                      done: account.adBalanceCents > 0 || account.escrowReservedCents > 0,
                      title: isAr ? '3. شحن المحفظة الإعلانية' : '3. Fund Ad Wallet',
                      desc:
                        account.adBalanceCents > 0 || account.escrowReservedCents > 0
                          ? `${isAr ? 'متاح:' : 'Available:'} ${formatMoneyMinor(account.adBalanceCents, currency)}`
                          : isAr
                            ? 'اشحن عبر Kashier / PayPal أو Sandbox المعزول'
                            : 'Fund via inline Kashier / PayPal or isolated Sandbox',
                      btn: isAr ? 'شحن المحفظة' : 'Fund Wallet',
                      onClick: () => setSection('billing'),
                    },
                    {
                      done: campaigns.some((c) => c.status !== 'archived'),
                      title: isAr ? '4. إنشاء الحملة والجمهور والإعلان' : '4. Create Campaign & Creative',
                      desc:
                        campaigns.length > 0
                          ? `${campaigns.length} ${isAr ? 'حملة مسجلة' : 'campaign(s)'}`
                          : isAr
                            ? 'حدد الهدف والمواضع وارفع التصميم'
                            : 'Set objective, placements & creative',
                      btn: canWriteCampaigns ? (isAr ? 'إنشاء حملة' : 'Create') : undefined,
                      onClick: openCreateDrawer,
                    },
                    {
                      done: campaigns.some((c) => c.status === 'active'),
                      title: isAr ? '5. اعتماد المراجعة والتشغيل الحي' : '5. Moderation Approval & Live Delivery',
                      desc: campaigns.some((c) => c.status === 'active')
                        ? isAr
                          ? 'حملة نشطة في محرك التوزيع ✓'
                          : 'Active in auction delivery ✓'
                        : campaigns.some((c) => c.status === 'pending_review')
                          ? isAr
                            ? 'في انتظار موافقة المشرف (/admin)'
                            : 'Awaiting admin review (/admin)'
                          : isAr
                            ? 'أرسل حملتك للمراجعة بعد شحن الرصيد'
                            : 'Submit funded campaign for review',
                      btn: isAr ? 'عرض الحملات' : 'View Campaigns',
                      onClick: () => setSection('campaigns'),
                    },
                  ].map((st, idx) => (
                    <div key={idx} className={`eg-ads-step-card ${st.done ? 'is-done' : ''}`}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontSize: 13 }}>{st.title}</strong>
                        <span style={{ color: st.done ? '#4ADE80' : '#94A3B8', fontSize: 12, fontWeight: 700 }}>
                          {st.done ? '✓' : '•'}
                        </span>
                      </div>
                      <span style={{ fontSize: 12, color: 'var(--ads-text-sub)' }}>{st.desc}</span>
                      {st.btn && (
                        <button
                          type="button"
                          className="eg-ads-btn"
                          style={{ alignSelf: 'flex-start', marginTop: 4, padding: '4px 10px', fontSize: 11.5 }}
                          onClick={() => void st.onClick()}
                        >
                          {st.btn}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* 6 Real Executive KPIs */}
              <div className="eg-ads-kpi-grid">
                {[
                  {
                    label: isAr ? 'إجمالي الإنفاق الفعلي' : 'Total Verified Spend',
                    val: formatMoneyMinor(kpiMetrics.curr.spentNativeCents, currency),
                    delta: computeDeltaLabel(kpiMetrics.curr.spentNativeCents, kpiMetrics.prev.spentNativeCents),
                  },
                  {
                    label: isAr ? 'مرات الظهور الموثّقة' : 'Impressions',
                    val: kpiMetrics.curr.impressions.toLocaleString('en-US'),
                    delta: computeDeltaLabel(kpiMetrics.curr.impressions, kpiMetrics.prev.impressions),
                  },
                  {
                    label: isAr ? 'الوصول الفريد والتكرار' : 'Unique Reach & Freq',
                    val: `${kpiMetrics.curr.reach.toLocaleString('en-US')} (${kpiMetrics.freq.toFixed(2)}x)`,
                    delta: computeDeltaLabel(kpiMetrics.curr.reach, kpiMetrics.prev.reach),
                  },
                  {
                    label: isAr ? 'النقرات ومعدل النقر (CTR)' : 'Clicks & CTR',
                    val: `${kpiMetrics.curr.clicks.toLocaleString('en-US')} (${kpiMetrics.ctr.toFixed(2)}%)`,
                    delta: computeDeltaLabel(kpiMetrics.curr.clicks, kpiMetrics.prev.clicks),
                  },
                  {
                    label: isAr ? 'التحويلات وتكلفة التحويل (CPA)' : 'Conversions & CPA',
                    val: `${kpiMetrics.curr.conversions.toLocaleString('en-US')} (${formatMoneyMinor(kpiMetrics.cpaCents, currency)})`,
                    delta: computeDeltaLabel(kpiMetrics.curr.conversions, kpiMetrics.prev.conversions),
                  },
                  {
                    label: isAr ? 'عائد الإنفاق الإعلاني (ROAS)' : 'Purchase ROAS',
                    val: kpiMetrics.roas > 0 ? `${kpiMetrics.roas.toFixed(2)}x` : '0.00x',
                    delta: computeDeltaLabel(kpiMetrics.curr.conversionValueCents, kpiMetrics.prev.conversionValueCents),
                  },
                ].map((k, idx) => (
                  <div key={idx} className="eg-ads-kpi-card">
                    <span className="eg-ads-kpi-label">{k.label}</span>
                    <strong className="eg-ads-kpi-value tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                      {k.val}
                    </strong>
                    <span
                      className={`eg-ads-kpi-delta tabular-nums ${
                        k.delta.dir === 'up' ? 'is-up' : k.delta.dir === 'down' ? 'is-down' : ''
                      }`}
                      dir="ltr"
                    >
                      {k.delta.text}{' '}
                      <span style={{ fontWeight: 500, color: 'var(--ads-text-sub)' }}>
                        {isAr ? `مقارنة بآخر ${dateDays} يوم` : `vs prev ${dateDays}d`}
                      </span>
                    </span>
                  </div>
                ))}
              </div>

              {/* Daily SVG Trend Chart + Live Placement Delivery Test Bench */}
              <div className="eg-ads-two-col">
                <div className="eg-ads-panel">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <strong style={{ fontSize: 15 }}>
                      {isAr ? 'منحنى الظهور والنقرات اليومي الفعلي' : 'Daily Impressions & Clicks Trend'}
                    </strong>
                    <div style={{ display: 'flex', gap: 12, fontSize: 11.5, color: 'var(--ads-text-sub)' }}>
                      <span style={{ color: '#3B82F6' }}>● {isAr ? 'الظهور' : 'Impressions'}</span>
                      <span style={{ color: '#10B981' }}>● {isAr ? 'النقرات' : 'Clicks'}</span>
                    </div>
                  </div>
                  <svg
                    viewBox="0 0 680 150"
                    style={{ width: '100%', height: 155, background: 'var(--ads-bg-elevated)', borderRadius: 8 }}
                    role="img"
                    aria-label="Daily Ad Performance Chart"
                  >
                    {chartPoints.impPath && (
                      <polyline
                        fill="none"
                        stroke="#3B82F6"
                        strokeWidth="2.4"
                        points={chartPoints.impPath}
                      />
                    )}
                    {chartPoints.clickPath && (
                      <polyline
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="2"
                        strokeDasharray="4 3"
                        points={chartPoints.clickPath}
                      />
                    )}
                  </svg>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--ads-text-sub)', marginTop: 6 }} dir="ltr">
                    <span>{dateRangeStrings.startDate}</span>
                    <span>Peak: {chartPoints.maxImp.toLocaleString('en-US')} imp/day</span>
                    <span>{dateRangeStrings.endDate}</span>
                  </div>
                </div>

                {/* Live Placement Delivery Sandbox Test Bench */}
                <div className="eg-ads-panel">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                    <div>
                      <strong style={{ fontSize: 15 }}>
                        {isAr ? 'منصة اختبار محرك التوزيع الحي (Delivery Test Bench)' : 'Live Ad Delivery Engine Test Bench'}
                      </strong>
                      <div style={{ fontSize: 12, color: 'var(--ads-text-sub)' }}>
                        {isAr
                          ? 'اختبر استدعاء serve_targeted_ads لحملاتك النشطة وتسجيل الظهور والنقر الفعلي في بيئة الاختبار.'
                          : 'Test real serve_targeted_ads auction selection and verified token impression/click settlement.'}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                    <select
                      className="eg-ads-toolbar-select"
                      value={testPlacement}
                      onChange={(e) => setTestPlacement(e.target.value as AdPlacementSlot)}
                    >
                      {PLACEMENTS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {isAr ? p.ar : p.en}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="eg-ads-btn is-publish"
                      disabled={testingServe}
                      onClick={async () => {
                        setTestingServe(true);
                        setTestLogMsg('');
                        const ads = await serveTargetedAds({
                          placement: testPlacement,
                          limit: 1,
                          includeSelfForTest: true,
                        });
                        setTestingServe(false);
                        if (ads.length === 0) {
                          setTestServedAd(null);
                          setTestLogMsg(
                            isAr
                              ? 'لا يوجد إعلان نشط ومعتمد يطابق هذا الموضع والجدولة والميزانية حالياً.'
                              : 'No active, approved, funded ad currently matches this placement and frequency cap.'
                          );
                        } else {
                          setTestServedAd(ads[0]);
                          setDiagEgclid(ads[0].deliveryTokenId);
                          setTestLogMsg(
                            isAr
                              ? `تم إصدار رمز تسليم مشفر (${ads[0].deliveryTokenId.slice(0, 8)}...) — سيوثق الظهور بعد 1.5 ثانية من المشاهدة الحية.`
                              : `Issued cryptographic delivery token (${ads[0].deliveryTokenId.slice(0, 8)}...) — impression settles after 1.5s dwell.`
                          );
                        }
                      }}
                    >
                      <span>{testingServe ? (isAr ? 'جارٍ الفحص...' : 'Serving...') : isAr ? 'طلب إعلان للموضع' : 'Serve Ad in Placement'}</span>
                    </button>
                  </div>

                  {testLogMsg && (
                    <div style={{ fontSize: 12, color: '#93C5FD', marginBottom: 10 }}>
                      {testLogMsg}
                    </div>
                  )}

                  {testServedAd && (
                    <TargetedPlacementAdSlot
                      placement={testPlacement}
                      compact
                      includeSelfForTest
                      preloadedAd={testServedAd}
                      onEventLogged={(msg) => {
                        setTestLogMsg(msg);
                        void reloadPlatformData(account.id);
                      }}
                    />
                  )}
                </div>
              </div>
            </>
          )}

          {/* ================================================================
              2. 3-TIER CAMPAIGNS -> AD SETS -> ADS MANAGEMENT
             ================================================================ */}
          {section === 'campaigns' && (
            <>
              <div className="eg-ads-filter-bar">
                <div className="eg-ads-search-box">
                  <SearchIcon size={15} />
                  <input
                    type="text"
                    placeholder={
                      isAr
                        ? 'ابحث باسم الحملة، المجموعة الإعلانية، الإعلان، أو النطاق...'
                        : 'Search campaigns, ad sets, ads, or domain...'
                    }
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(
                    [
                      ['all', isAr ? 'الكل' : 'All'],
                      ['active', isAr ? 'نشطة' : 'Active'],
                      ['pending_review', isAr ? 'قيد المراجعة' : 'In Review'],
                      ['draft', isAr ? 'مسودة' : 'Draft'],
                      ['paused', isAr ? 'متوقفة' : 'Paused'],
                      ['rejected', isAr ? 'مرفوضة' : 'Rejected'],
                      ['exhausted', isAr ? 'منتهية الميزانية' : 'Exhausted'],
                    ] as const
                  ).map(([stKey, stLbl]) => (
                    <button
                      key={stKey}
                      type="button"
                      className={`eg-ads-filter-chip ${statusFilter === stKey ? 'is-active' : ''}`}
                      onClick={() => setStatusFilter(stKey)}
                    >
                      {stLbl}
                    </button>
                  ))}
                </div>
              </div>

              {(drillCampaignId || drillAdSetId) && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
                  <span>{isAr ? 'تصفية نشطة:' : 'Drill-down filter:'}</span>
                  <button
                    type="button"
                    className="eg-ads-btn"
                    style={{ padding: '4px 10px', fontSize: 11.5 }}
                    onClick={() => {
                      setDrillCampaignId('');
                      setDrillAdSetId('');
                    }}
                  >
                    {isAr ? 'إلغاء التصفية وعرض الكل ×' : 'Clear Filter ×'}
                  </button>
                </div>
              )}

              <div className="eg-ads-sheet-card">
                <div className="eg-ads-tier-tabs">
                  <button
                    type="button"
                    className={`eg-ads-tier-tab ${hierarchyTab === 'campaigns' ? 'is-active' : ''}`}
                    onClick={() => setHierarchyTab('campaigns')}
                  >
                    <span>{isAr ? 'الحملات الإعلانية' : 'Campaigns'}</span>
                    <span className="eg-ads-tier-count tabular-nums">{filteredCampaigns.length}</span>
                  </button>
                  <button
                    type="button"
                    className={`eg-ads-tier-tab ${hierarchyTab === 'adsets' ? 'is-active' : ''}`}
                    onClick={() => setHierarchyTab('adsets')}
                  >
                    <span>{isAr ? 'المجموعات الإعلانية' : 'Ad Sets'}</span>
                    <span className="eg-ads-tier-count tabular-nums">{filteredAdSets.length}</span>
                  </button>
                  <button
                    type="button"
                    className={`eg-ads-tier-tab ${hierarchyTab === 'ads' ? 'is-active' : ''}`}
                    onClick={() => setHierarchyTab('ads')}
                  >
                    <span>{isAr ? 'الإعلانات' : 'Ads'}</span>
                    <span className="eg-ads-tier-count tabular-nums">{filteredCreatives.length}</span>
                  </button>
                </div>

                <div className="eg-ads-toolbar">
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <select
                      className="eg-ads-toolbar-select"
                      value={columnsPreset}
                      onChange={(e) => setColumnsPreset(e.target.value as ColumnsPreset)}
                    >
                      <option value="performance">{isAr ? 'الأعمدة: الأداء والإنفاق' : 'Columns: Performance & Spend'}</option>
                      <option value="engagement">{isAr ? 'الأعمدة: النقرات ومعدل النقر' : 'Columns: Clicks & CTR'}</option>
                      <option value="conversions">{isAr ? 'الأعمدة: التحويلات وعائد ROAS' : 'Columns: Conversions & ROAS'}</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    className="eg-ads-btn"
                    onClick={() => {
                      downloadCsvFile(
                        `egygram-campaigns-${dateRangeStrings.endDate}.csv`,
                        ['Campaign ID', 'Title', 'Status', 'Goal', 'Currency', 'Budget', 'Escrow', 'Spent', 'Impressions', 'Reach', 'Clicks', 'Conversions'],
                        filteredCampaigns.map((c) => [
                          c.id,
                          c.title,
                          c.status,
                          c.campaignGoal,
                          currency,
                          c.budgetMajor,
                          c.escrowReservedMajor,
                          c.spentMajor,
                          c.impressions,
                          c.reach,
                          c.clicks,
                          c.conversions,
                        ])
                      );
                      notify(isAr ? 'تم تصدير جدول الحملات CSV بنجاح.' : 'Exported Campaigns CSV.');
                    }}
                  >
                    <DownloadIcon size={14} />
                    <span>{isAr ? 'تصدير CSV' : 'Export CSV'}</span>
                  </button>
                </div>

                {/* LEVEL 1: CAMPAIGNS TABLE */}
                {hierarchyTab === 'campaigns' && (
                  <div className="eg-ads-table-wrap">
                    <table className="eg-ads-table">
                      <thead>
                        <tr>
                          <th>{isAr ? 'تشغيل' : 'On/Off'}</th>
                          <th className="is-sortable" onClick={() => toggleSort('name')}>
                            {isAr ? 'اسم الحملة' : 'Campaign'}
                          </th>
                          <th>{isAr ? 'الحالة' : 'Delivery'}</th>
                          <th className="is-sortable" onClick={() => toggleSort('budget')}>
                            {isAr ? 'الميزانية والضمان' : 'Budget & Escrow'}
                          </th>
                          <th className="is-sortable" onClick={() => toggleSort('spent')}>
                            {isAr ? 'المبلغ المُنفَق' : 'Amount Spent'}
                          </th>
                          <th className="is-sortable" onClick={() => toggleSort('impressions')}>
                            {isAr ? 'مرات الظهور' : 'Impressions'}
                          </th>
                          <th className="is-sortable" onClick={() => toggleSort('reach')}>
                            {isAr ? 'الوصول' : 'Reach'}
                          </th>
                          <th className="is-sortable" onClick={() => toggleSort('clicks')}>
                            {columnsPreset === 'engagement'
                              ? isAr
                                ? 'النقرات (CTR)'
                                : 'Clicks (CTR)'
                              : isAr
                                ? 'النقرات'
                                : 'Clicks'}
                          </th>
                          <th className="is-sortable" onClick={() => toggleSort('conversions')}>
                            {columnsPreset === 'conversions'
                              ? isAr
                                ? 'التحويلات (ROAS)'
                                : 'Conversions (ROAS)'
                              : isAr
                                ? 'التحويلات / Leads'
                                : 'Conversions'}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredCampaigns.length === 0 ? (
                          <tr>
                            <td colSpan={9} style={{ textAlign: 'center', padding: 28, color: 'var(--ads-text-sub)' }}>
                              {isAr
                                ? 'لا توجد حملات مطابقة حالياً — اضغط «إنشاء حملة» للبدء.'
                                : 'No campaigns match the current filter — click Create Campaign to launch.'}
                            </td>
                          </tr>
                        ) : (
                          filteredCampaigns.map((c) => {
                            const rowCtr = c.impressions > 0 ? ((c.clicks / c.impressions) * 100).toFixed(2) : '0.00';
                            const rowRoas = c.spentCents > 0 ? (c.conversionValueCents / c.spentCents).toFixed(2) : '0.00';
                            const canTogglePause =
                              canWriteCampaigns &&
                              (c.status === 'active' || (c.status === 'paused' && Boolean(c.reviewedAt)));

                            return (
                              <tr key={c.id}>
                                <td>
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={c.status === 'active'}
                                    disabled={!canTogglePause || busyKey === c.id}
                                    className={`eg-ads-switch ${c.status === 'active' ? 'is-on' : ''}`}
                                    title={
                                      canTogglePause
                                        ? isAr
                                          ? 'إيقاف مؤقت أو استئناف الحملة المعتمدة'
                                          : 'Pause or resume approved campaign'
                                        : isAr
                                          ? 'يجب اعتماد الحملة من المراجعة أولاً قبل التشغيل'
                                          : 'Campaign must pass review before activation'
                                    }
                                    onClick={async () => {
                                      setBusyKey(c.id);
                                      const res = await toggleCampaignPauseCloud(c.id, c.status === 'active');
                                      setBusyKey('');
                                      if (!res.ok) {
                                        notify(res.error || 'Error');
                                        return;
                                      }
                                      await reloadPlatformData(account?.id);
                                    }}
                                  >
                                    <span className="eg-ads-switch-knob" />
                                  </button>
                                </td>

                                <td>
                                  <span
                                    className="eg-ads-row-name"
                                    style={{ cursor: 'pointer' }}
                                    onClick={() => {
                                      setDrillCampaignId(c.id);
                                      setHierarchyTab('adsets');
                                    }}
                                  >
                                    {c.title}
                                  </span>
                                  <div className="eg-ads-row-actions">
                                    {canWriteCampaigns && (
                                      <button type="button" onClick={() => openEditDrawer(c)}>
                                        {isAr ? 'تعديل' : 'Edit'}
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setDrillCampaignId(c.id);
                                        setHierarchyTab('adsets');
                                      }}
                                    >
                                      {isAr ? 'المجموعات' : 'Ad Sets'}
                                    </button>
                                    {c.status === 'draft' && canWriteCampaigns && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            setBusyKey(c.id);
                                            const res = await publishCampaignDraftsCloud([c.id]);
                                            setBusyKey('');
                                            if (!res.ok) notify(res.error || 'Error');
                                            else {
                                              notify(isAr ? 'تم إرسال الحملة للمراجعة وحجز الميزانية.' : 'Submitted for review.');
                                              await reloadPlatformData(account?.id);
                                            }
                                          }}
                                        >
                                          {isAr ? 'إرسال للمراجعة' : 'Submit Review'}
                                        </button>
                                        <button
                                          type="button"
                                          className="is-danger"
                                          onClick={async () => {
                                            setBusyKey(c.id);
                                            const res = await archiveUnfundedDraftCampaignCloud(c.id);
                                            setBusyKey('');
                                            if (res.ok) {
                                              notify(isAr ? 'تمت أرشفة المسودة.' : 'Draft archived.');
                                              await reloadPlatformData(account?.id);
                                            } else notify(res.error || 'Error');
                                          }}
                                        >
                                          {isAr ? 'أرشفة' : 'Archive'}
                                        </button>
                                      </>
                                    )}
                                    {c.escrowReservedCents > c.spentCents &&
                                      c.status !== 'completed' &&
                                      c.status !== 'archived' &&
                                      canWriteCampaigns && (
                                        <button
                                          type="button"
                                          className="is-danger"
                                          onClick={async () => {
                                            setBusyKey(c.id);
                                            const res = await stopAndRefundCampaignCloud(c.id, 'completed');
                                            setBusyKey('');
                                            if (!res.ok) {
                                              notify(res.error || 'Error');
                                              return;
                                            }
                                            notify(
                                              isAr
                                                ? `تم إيقاف الحملة واسترجاع ${formatMoneyMinor(res.refundedCents || 0, currency)} إلى محفظتك فوراً.`
                                                : `Campaign stopped and ${formatMoneyMinor(res.refundedCents || 0, currency)} refunded to your wallet.`
                                            );
                                            await reloadPlatformData(account?.id);
                                          }}
                                        >
                                          {isAr ? 'إيقاف واسترداد الرصيد' : 'Stop & Refund Escrow'}
                                        </button>
                                      )}
                                    {c.status === 'rejected' && canWriteCampaigns && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setAppealTarget(c);
                                          setAppealReason('');
                                        }}
                                      >
                                        {isAr ? 'تقديم طعن (Appeal)' : 'Submit Appeal'}
                                      </button>
                                    )}
                                  </div>
                                  {c.rejectionReason && (
                                    <span className="eg-ads-cell-sub" style={{ color: '#FCA5A5' }}>
                                      {isAr ? 'سبب الرفض:' : 'Reason:'} {c.rejectionReason}
                                    </span>
                                  )}
                                </td>

                                <td>
                                  <span className={`eg-ads-status-pill st-${c.status}`}>
                                    {statusLabel(c.status, isAr)}
                                  </span>
                                  <span className="eg-ads-cell-sub">
                                    {c.placements.join(' · ')}
                                  </span>
                                </td>

                                <td className="tabular-nums">
                                  <strong dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                                    {formatMoneyMinor(c.budgetCents, currency)}
                                  </strong>
                                  <span className="eg-ads-cell-sub">
                                    {c.budgetType === 'daily'
                                      ? isAr
                                        ? 'يومياً'
                                        : 'Daily'
                                      : isAr
                                        ? 'إجمالية'
                                        : 'Lifetime'}{' '}
                                    · {isAr ? 'محجوز:' : 'Escrow:'}{' '}
                                    <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                                      {formatMoneyMinor(c.escrowReservedCents, currency)}
                                    </span>
                                  </span>
                                </td>

                                <td className="tabular-nums" dir="ltr">
                                  <strong>{formatMoneyMinor(c.spentCents, currency)}</strong>
                                </td>

                                <td className="tabular-nums">{c.impressions.toLocaleString('en-US')}</td>
                                <td className="tabular-nums">{c.reach.toLocaleString('en-US')}</td>
                                <td className="tabular-nums">
                                  {c.clicks.toLocaleString('en-US')}
                                  <span className="eg-ads-cell-sub" dir="ltr">
                                    CTR {rowCtr}%
                                  </span>
                                </td>
                                <td className="tabular-nums">
                                  {c.conversions.toLocaleString('en-US')}
                                  <span className="eg-ads-cell-sub" dir="ltr">
                                    {c.conversionValueCents > 0
                                      ? `ROAS ${rowRoas}x`
                                      : c.leads > 0
                                        ? `${c.leads} Leads`
                                        : '—'}
                                  </span>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                      {filteredCampaigns.length > 0 && (
                        <tfoot>
                          <tr>
                            <td colSpan={3}>{isAr ? 'الإجمالي' : 'Total'}</td>
                            <td className="tabular-nums" dir="ltr">
                              {formatMoneyMinor(
                                filteredCampaigns.reduce((s, c) => s + c.budgetCents, 0),
                                currency
                              )}
                            </td>
                            <td className="tabular-nums" dir="ltr">
                              {formatMoneyMinor(
                                filteredCampaigns.reduce((s, c) => s + c.spentCents, 0),
                                currency
                              )}
                            </td>
                            <td className="tabular-nums">
                              {filteredCampaigns.reduce((s, c) => s + c.impressions, 0).toLocaleString('en-US')}
                            </td>
                            <td className="tabular-nums">
                              {filteredCampaigns.reduce((s, c) => s + c.reach, 0).toLocaleString('en-US')}
                            </td>
                            <td className="tabular-nums">
                              {filteredCampaigns.reduce((s, c) => s + c.clicks, 0).toLocaleString('en-US')}
                            </td>
                            <td className="tabular-nums">
                              {filteredCampaigns.reduce((s, c) => s + c.conversions, 0).toLocaleString('en-US')}
                            </td>
                          </tr>
                        </tfoot>
                      )}
                    </table>
                  </div>
                )}

                {/* LEVEL 2: AD SETS TABLE */}
                {hierarchyTab === 'adsets' && (
                  <div className="eg-ads-table-wrap">
                    <table className="eg-ads-table">
                      <thead>
                        <tr>
                          <th>{isAr ? 'تشغيل' : 'On/Off'}</th>
                          <th>{isAr ? 'المجموعة الإعلانية' : 'Ad Set'}</th>
                          <th>{isAr ? 'الحالة' : 'Status'}</th>
                          <th>{isAr ? 'الجمهور والاستثناءات' : 'Targeting & Exclusions'}</th>
                          <th>{isAr ? 'المواضع وحد التكرار' : 'Placements & Freq Cap'}</th>
                          <th>{isAr ? 'الإنفاق' : 'Spent'}</th>
                          <th>{isAr ? 'الظهور' : 'Impressions'}</th>
                          <th>{isAr ? 'النقرات' : 'Clicks'}</th>
                          <th>{isAr ? 'التحويلات' : 'Conversions'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredAdSets.length === 0 ? (
                          <tr>
                            <td colSpan={9} style={{ textAlign: 'center', padding: 24, color: 'var(--ads-text-sub)' }}>
                              {isAr ? 'لا توجد مجموعات إعلانية.' : 'No Ad Sets found.'}
                            </td>
                          </tr>
                        ) : (
                          filteredAdSets.map((s) => (
                            <tr key={s.id}>
                              <td>
                                <button
                                  type="button"
                                  disabled={!canWriteCampaigns || (s.status !== 'active' && s.status !== 'paused')}
                                  className={`eg-ads-switch ${s.status === 'active' ? 'is-on' : ''}`}
                                  onClick={async () => {
                                    await toggleAdSetStatusCloud(
                                      s.id,
                                      s.status === 'active' ? 'paused' : 'active'
                                    );
                                    await reloadPlatformData(account?.id);
                                  }}
                                >
                                  <span className="eg-ads-switch-knob" />
                                </button>
                              </td>
                              <td>
                                <span
                                  className="eg-ads-row-name"
                                  style={{ cursor: 'pointer' }}
                                  onClick={() => {
                                    setDrillAdSetId(s.id);
                                    setHierarchyTab('ads');
                                  }}
                                >
                                  {s.name}
                                </span>
                                <span className="eg-ads-cell-sub">
                                  {s.scheduleStart ? s.scheduleStart.slice(0, 10) : ''}
                                  {s.scheduleEnd ? ` -> ${s.scheduleEnd.slice(0, 10)}` : ''}
                                </span>
                              </td>
                              <td>
                                <span className={`eg-ads-status-pill st-${s.status}`}>
                                  {statusLabel(s.status, isAr)}
                                </span>
                              </td>
                              <td>
                                <span>
                                  {s.countries.join(', ')}
                                  {s.cities.length > 0 ? ` (${s.cities.join('، ')})` : ''} · {s.ageMin}-{s.ageMax} · {s.gender}
                                </span>
                                {s.excludedCountries.length > 0 && (
                                  <span className="eg-ads-cell-sub" style={{ color: '#FCA5A5' }}>
                                    {isAr ? 'مستبعد:' : 'Excl:'} {s.excludedCountries.join(', ')}
                                  </span>
                                )}
                              </td>
                              <td>
                                <span>{s.placements.join(', ')}</span>
                                <span className="eg-ads-cell-sub" dir="ltr">
                                  Cap: {s.frequencyCapCount} / {s.frequencyCapWindowHours}h · {s.deviceTypes.join(', ')}
                                </span>
                              </td>
                              <td className="tabular-nums" dir="ltr">
                                {formatMoneyMinor(s.spentCents, currency)}
                              </td>
                              <td className="tabular-nums">{s.impressions.toLocaleString('en-US')}</td>
                              <td className="tabular-nums">{s.clicks.toLocaleString('en-US')}</td>
                              <td className="tabular-nums">{s.conversions.toLocaleString('en-US')}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* LEVEL 3: ADS / CREATIVES TABLE */}
                {hierarchyTab === 'ads' && (
                  <div className="eg-ads-table-wrap">
                    <table className="eg-ads-table">
                      <thead>
                        <tr>
                          <th>{isAr ? 'تشغيل' : 'On/Off'}</th>
                          <th>{isAr ? 'الإعلان والمعاينة' : 'Ad Creative'}</th>
                          <th>{isAr ? 'الصيغة' : 'Format'}</th>
                          <th>{isAr ? 'الحالة' : 'Status'}</th>
                          <th>{isAr ? 'الوجهة و CTA' : 'Destination & CTA'}</th>
                          <th>{isAr ? 'الإنفاق' : 'Spent'}</th>
                          <th>{isAr ? 'الظهور' : 'Impressions'}</th>
                          <th>{isAr ? 'النقرات' : 'Clicks'}</th>
                          <th>{isAr ? 'التحويلات' : 'Conversions'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredCreatives.length === 0 ? (
                          <tr>
                            <td colSpan={9} style={{ textAlign: 'center', padding: 24, color: 'var(--ads-text-sub)' }}>
                              {isAr ? 'لا توجد إعلانات.' : 'No Ads found.'}
                            </td>
                          </tr>
                        ) : (
                          filteredCreatives.map((cr) => (
                            <tr key={cr.id}>
                              <td>
                                <button
                                  type="button"
                                  disabled={!canWriteCampaigns || (cr.status !== 'active' && cr.status !== 'paused')}
                                  className={`eg-ads-switch ${cr.status === 'active' ? 'is-on' : ''}`}
                                  onClick={async () => {
                                    await toggleAdCreativeStatusCloud(
                                      cr.id,
                                      cr.status === 'active' ? 'paused' : 'active'
                                    );
                                    await reloadPlatformData(account?.id);
                                  }}
                                >
                                  <span className="eg-ads-switch-knob" />
                                </button>
                              </td>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                  {cr.mediaUrl && (
                                    <img
                                      src={cr.mediaUrl}
                                      alt={cr.name}
                                      width={44}
                                      height={44}
                                      style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6 }}
                                    />
                                  )}
                                  <div>
                                    <span className="eg-ads-row-name">{cr.name}</span>
                                    <span className="eg-ads-cell-sub">{cr.headline}</span>
                                  </div>
                                </div>
                              </td>
                              <td>{cr.format}</td>
                              <td>
                                <span className={`eg-ads-status-pill st-${cr.status}`}>
                                  {statusLabel(cr.status, isAr)}
                                </span>
                              </td>
                              <td>
                                <span>{cr.ctaLabel}</span>
                                {cr.destinationUrl && (
                                  <span className="eg-ads-cell-sub" dir="ltr">
                                    {cr.destinationUrl.slice(0, 38)}
                                  </span>
                                )}
                              </td>
                              <td className="tabular-nums" dir="ltr">
                                {formatMoneyMinor(cr.spentCents, currency)}
                              </td>
                              <td className="tabular-nums">{cr.impressions.toLocaleString('en-US')}</td>
                              <td className="tabular-nums">{cr.clicks.toLocaleString('en-US')}</td>
                              <td className="tabular-nums">{cr.conversions.toLocaleString('en-US')}</td>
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

          {/* ================================================================
              3. ANALYTICS, SEGMENTED BREAKDOWNS & LEADS EXPORT
             ================================================================ */}
          {section === 'reports' && (
            <>
              <div className="eg-ads-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                  <div>
                    <strong style={{ fontSize: 16 }}>
                      {isAr ? 'تقارير التوزيع المفصّلة (Real Segmented Breakdowns)' : 'Segmented Delivery & Conversion Reports'}
                    </strong>
                    <div style={{ fontSize: 12.5, color: 'var(--ads-text-sub)' }}>
                      {isAr
                        ? 'جميع الأرقام محسوبة مباشرة من مكعب ad_daily_metrics و ad_reach_dedup بدون أي نسب تقديرية.'
                        : '100% live rollups from ad_daily_metrics and ad_reach_dedup with zero synthetic ratios.'}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <select
                      className="eg-ads-toolbar-select"
                      value={breakdownDim}
                      onChange={(e) => setBreakdownDim(e.target.value as BreakdownDimension)}
                    >
                      <option value="placement">{isAr ? 'تقسيم حسب: الموضع الإعلاني' : 'Breakdown: Placement'}</option>
                      <option value="country">{isAr ? 'تقسيم حسب: الدولة' : 'Breakdown: Country'}</option>
                      <option value="device">{isAr ? 'تقسيم حسب: نوع الجهاز' : 'Breakdown: Device'}</option>
                      <option value="age">{isAr ? 'تقسيم حسب: الفئة العمرية' : 'Breakdown: Age Bucket'}</option>
                      <option value="gender">{isAr ? 'تقسيم حسب: الجنس' : 'Breakdown: Gender'}</option>
                    </select>

                    <button
                      type="button"
                      className="eg-ads-btn"
                      onClick={() => {
                        const rows = analytics?.breakdowns || [];
                        downloadCsvFile(
                          `egygram-report-${breakdownDim}-${dateRangeStrings.endDate}.csv`,
                          ['Segment', 'Impressions', 'Reach', 'Clicks', 'CTR %', 'CPC', 'CPM', 'Conversions', 'CPA', 'ROAS', 'Spent'],
                          rows.map((r) => {
                            const ctr = r.impressions > 0 ? ((r.clicks / r.impressions) * 100).toFixed(2) : '0.00';
                            const cpc = r.clicks > 0 ? (r.spentNativeCents / 100 / r.clicks).toFixed(2) : '0.00';
                            const cpm = r.impressions > 0 ? (((r.spentNativeCents / 100) * 1000) / r.impressions).toFixed(2) : '0.00';
                            const cpa = r.conversions > 0 ? (r.spentNativeCents / 100 / r.conversions).toFixed(2) : '0.00';
                            const roas = r.spentNativeCents > 0 ? (r.conversionValueCents / r.spentNativeCents).toFixed(2) : '0.00';
                            return [
                              r.segment,
                              r.impressions,
                              r.reach,
                              r.clicks,
                              ctr,
                              cpc,
                              cpm,
                              r.conversions,
                              cpa,
                              roas,
                              (r.spentNativeCents / 100).toFixed(2),
                            ];
                          })
                        );
                        notify(isAr ? 'تم تصدير تقرير التقسيم CSV.' : 'Breakdown CSV exported.');
                      }}
                    >
                      <DownloadIcon size={14} />
                      <span>{isAr ? 'تصدير التقرير CSV' : 'Export Report CSV'}</span>
                    </button>
                  </div>
                </div>

                <div className="eg-ads-table-wrap">
                  <table className="eg-ads-table">
                    <thead>
                      <tr>
                        <th>{isAr ? 'الشريحة (Segment)' : 'Segment'}</th>
                        <th>{isAr ? 'الظهور' : 'Impressions'}</th>
                        <th>{isAr ? 'الوصول' : 'Reach'}</th>
                        <th>{isAr ? 'النقرات' : 'Clicks'}</th>
                        <th>CTR</th>
                        <th>CPC</th>
                        <th>CPM</th>
                        <th>{isAr ? 'التحويلات' : 'Conversions'}</th>
                        <th>CPA</th>
                        <th>ROAS</th>
                        <th>{isAr ? 'الإنفاق' : 'Spend'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(analytics?.breakdowns || []).length === 0 ? (
                        <tr>
                          <td colSpan={11} style={{ textAlign: 'center', padding: 24, color: 'var(--ads-text-sub)' }}>
                            {isAr
                              ? 'لا توجد أحداث توزيع مسجلة في هذه الفترة بعد.'
                              : 'No delivery events recorded in this date window yet.'}
                          </td>
                        </tr>
                      ) : (
                        (analytics?.breakdowns || []).map((b, i) => {
                          const ctr = b.impressions > 0 ? ((b.clicks / b.impressions) * 100).toFixed(2) : '0.00';
                          const cpc = b.clicks > 0 ? Math.round(b.spentNativeCents / b.clicks) : 0;
                          const cpm = b.impressions > 0 ? Math.round((b.spentNativeCents * 1000) / b.impressions) : 0;
                          const cpa = b.conversions > 0 ? Math.round(b.spentNativeCents / b.conversions) : 0;
                          const roas = b.spentNativeCents > 0 ? (b.conversionValueCents / b.spentNativeCents).toFixed(2) : '0.00';
                          return (
                            <tr key={i}>
                              <td>
                                <strong dir="ltr">{b.segment}</strong>
                              </td>
                              <td className="tabular-nums">{b.impressions.toLocaleString('en-US')}</td>
                              <td className="tabular-nums">{b.reach.toLocaleString('en-US')}</td>
                              <td className="tabular-nums">{b.clicks.toLocaleString('en-US')}</td>
                              <td className="tabular-nums" dir="ltr">{ctr}%</td>
                              <td className="tabular-nums" dir="ltr">{formatMoneyMinor(cpc, currency)}</td>
                              <td className="tabular-nums" dir="ltr">{formatMoneyMinor(cpm, currency)}</td>
                              <td className="tabular-nums">{b.conversions.toLocaleString('en-US')}</td>
                              <td className="tabular-nums" dir="ltr">{formatMoneyMinor(cpa, currency)}</td>
                              <td className="tabular-nums" dir="ltr">{roas}x</td>
                              <td className="tabular-nums" dir="ltr">
                                <strong>{formatMoneyMinor(b.spentNativeCents, currency)}</strong>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Captured Leads CRM Table */}
              <div className="eg-ads-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <strong style={{ fontSize: 15 }}>
                    {isAr ? `العملاء المحتملون المُسجّلون (Leads: ${leads.length})` : `Captured Campaign Leads (${leads.length})`}
                  </strong>
                  {leads.length > 0 && (
                    <button
                      type="button"
                      className="eg-ads-btn"
                      onClick={() =>
                        downloadCsvFile(
                          `egygram-leads-${dateRangeStrings.endDate}.csv`,
                          ['Name', 'Phone', 'Email', 'Note', 'Campaign ID', 'Created At'],
                          leads.map((l) => [l.leadName, l.leadPhone, l.leadEmail, l.leadNote, l.campaignId, l.createdAt])
                        )
                      }
                    >
                      <DownloadIcon size={14} />
                      <span>{isAr ? 'تصدير Leads CSV' : 'Export Leads CSV'}</span>
                    </button>
                  )}
                </div>
                {leads.length === 0 ? (
                  <div style={{ fontSize: 13, color: 'var(--ads-text-sub)' }}>
                    {isAr
                      ? 'لا توجد نماذج عملاء مستلمة بعد. أنشئ حملة بهدف (Leads) لجمع الطلبات مباشرة.'
                      : 'No leads captured yet. Launch a Lead Generation campaign to collect instant form submissions.'}
                  </div>
                ) : (
                  <div className="eg-ads-table-wrap">
                    <table className="eg-ads-table" style={{ minWidth: 680 }}>
                      <thead>
                        <tr>
                          <th>{isAr ? 'الاسم' : 'Name'}</th>
                          <th>{isAr ? 'الهاتف' : 'Phone'}</th>
                          <th>{isAr ? 'البريد' : 'Email'}</th>
                          <th>{isAr ? 'التوقيت' : 'Timestamp'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {leads.map((l) => (
                          <tr key={l.id}>
                            <td><strong>{l.leadName}</strong></td>
                            <td dir="ltr">{l.leadPhone}</td>
                            <td dir="ltr">{l.leadEmail || '—'}</td>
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

          {/* ================================================================
              4. AUDIENCES & PRIVACY-SAFE TARGETING
             ================================================================ */}
          {section === 'audiences' && account && (
            <div className="eg-ads-two-col">
              <form
                className="eg-ads-panel"
                style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!canWriteCampaigns || !cloudUserId || audName.trim().length < 2) return;
                  setBusyKey('create-aud');
                  const est = await estimateTargetAudienceCloud({
                    countries: audCountries,
                    cities: audCities,
                    ageMin: audAgeMin,
                    ageMax: audAgeMax,
                    gender: audGender,
                  });
                  const res = await createAudienceCloud({
                    ownerUserId: cloudUserId,
                    adAccountId: account.id,
                    name: audName.trim(),
                    audienceType: audType,
                    countries: audCountries,
                    cities: audCities,
                    excludedCountries: audExclCountries,
                    ageMin: Math.max(18, audAgeMin),
                    ageMax: Math.max(18, audAgeMax),
                    gender: audGender,
                    interests: audInterests.split(/[،,]/).map((s) => s.trim()).filter(Boolean),
                    estimatedSize: est?.eligibleProfiles ?? 0,
                  });
                  setBusyKey('');
                  if (res.error) {
                    notify(res.error);
                    return;
                  }
                  setAudName('');
                  notify(isAr ? 'تم حفظ شريحة الجمهور بنجاح.' : 'Audience saved.');
                  await reloadPlatformData(account.id);
                }}
              >
                <strong style={{ fontSize: 16 }}>
                  {isAr ? 'إنشاء جمهور مستهدف أو جمهور استثناء' : 'Create Saved / Custom Audience'}
                </strong>
                <div className="form-field">
                  <label>{isAr ? 'اسم الجمهور' : 'Audience Name'}</label>
                  <input
                    className="form-input"
                    value={audName}
                    onChange={(e) => setAudName(e.target.value)}
                    placeholder={isAr ? 'مثال: عملاء القاهرة والإسكندرية +24' : 'e.g. Cairo & Alexandria Shoppers 24+'}
                    required
                  />
                </div>
                <div className="form-grid-2">
                  <div className="form-field">
                    <label>{isAr ? 'النوع' : 'Audience Type'}</label>
                    <select
                      className="form-input"
                      value={audType}
                      onChange={(e) => setAudType(e.target.value as 'saved' | 'custom')}
                    >
                      <option value="saved">{isAr ? 'جمهور محفوظ (Saved)' : 'Saved Audience'}</option>
                      <option value="custom">{isAr ? 'جمهور مخصص (Custom)' : 'Custom Audience'}</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label>{isAr ? 'الجنس' : 'Gender'}</label>
                    <select
                      className="form-input"
                      value={audGender}
                      onChange={(e) => setAudGender(e.target.value as 'all' | 'male' | 'female')}
                    >
                      <option value="all">{isAr ? 'الجميع' : 'All'}</option>
                      <option value="male">{isAr ? 'رجال' : 'Male'}</option>
                      <option value="female">{isAr ? 'نساء' : 'Female'}</option>
                    </select>
                  </div>
                </div>

                <div className="form-field">
                  <label>{isAr ? 'الدول المستهدفة' : 'Included Countries'}</label>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {COUNTRIES.map((c) => {
                      const active = audCountries.includes(c.code);
                      return (
                        <button
                          key={c.code}
                          type="button"
                          className={`eg-ads-filter-chip ${active ? 'is-active' : ''}`}
                          onClick={() =>
                            setAudCountries((prev) =>
                              active
                                ? prev.filter((x) => x !== c.code)
                                : [...prev, c.code]
                            )
                          }
                        >
                          {isAr ? c.ar : c.en}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="form-field">
                  <label>{isAr ? 'المحافظات والمدن (اختياري)' : 'Governorates / Cities (Optional)'}</label>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {EGYPT_GOVERNORATES.map((city) => {
                      const active = audCities.includes(city);
                      return (
                        <button
                          key={city}
                          type="button"
                          className={`eg-ads-filter-chip ${active ? 'is-active' : ''}`}
                          onClick={() =>
                            setAudCities((prev) =>
                              active ? prev.filter((x) => x !== city) : [...prev, city]
                            )
                          }
                        >
                          {city}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="form-field">
                  <label>{isAr ? 'استثناء دول (Exclusions)' : 'Excluded Countries'}</label>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {COUNTRIES.map((c) => {
                      const active = audExclCountries.includes(c.code);
                      return (
                        <button
                          key={c.code}
                          type="button"
                          className={`eg-ads-filter-chip ${active ? 'is-active' : ''}`}
                          onClick={() =>
                            setAudExclCountries((prev) =>
                              active ? prev.filter((x) => x !== c.code) : [...prev, c.code]
                            )
                          }
                        >
                          {c.code}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field">
                    <label>{isAr ? 'الحد الأدنى للعمر (18+ إلزامي)' : 'Min Age (18+ Legal Minimum)'}</label>
                    <input
                      type="number"
                      min={18}
                      max={65}
                      dir="ltr"
                      className="form-input tabular-nums"
                      value={audAgeMin}
                      onChange={(e) => setAudAgeMin(Math.max(18, Number(e.target.value) || 18))}
                    />
                  </div>
                  <div className="form-field">
                    <label>{isAr ? 'الحد الأقصى للعمر' : 'Max Age'}</label>
                    <input
                      type="number"
                      min={18}
                      max={65}
                      dir="ltr"
                      className="form-input tabular-nums"
                      value={audAgeMax}
                      onChange={(e) => setAudAgeMax(Math.max(audAgeMin, Number(e.target.value) || 55))}
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label>{isAr ? 'الاهتمامات المسموح بها (فئات غير حساسة فقط)' : 'Allowed Interests (Non-sensitive categories)'}</label>
                  <input
                    className="form-input"
                    value={audInterests}
                    onChange={(e) => setAudInterests(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  className="eg-ads-btn is-publish"
                  disabled={!canWriteCampaigns || busyKey === 'create-aud'}
                >
                  {isAr ? 'حفظ الجمهور في السحابة' : 'Save Audience'}
                </button>
              </form>

              <div className="eg-ads-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <strong style={{ fontSize: 16 }}>
                  {isAr ? `الجماهير المحفوظة (${audiences.length})` : `Saved Audiences (${audiences.length})`}
                </strong>
                <div style={{ fontSize: 12, color: 'var(--ads-text-sub)' }}>
                  {isAr
                    ? 'يحترم محرك التوزيع إعدادات خصوصية المستخدمين ولا يطبق الاستهداف الديموغرافي إلا على الحسابات الموافِقة (+18).'
                    : 'Demographic targeting only matches 18+ users who explicitly granted personalized_ads_consent.'}
                </div>
                {audiences.length === 0 ? (
                  <div style={{ fontSize: 13, color: 'var(--ads-text-sub)', padding: '14px 0' }}>
                    {isAr ? 'لم تنشئ جماهير محفوظة بعد.' : 'No saved audiences created yet.'}
                  </div>
                ) : (
                  audiences.map((aud) => (
                    <div key={aud.id} className="eg-ads-card-tile">
                      <div>
                        <strong>{aud.name}</strong>
                        <div style={{ fontSize: 12, color: 'var(--ads-text-sub)', marginTop: 3 }}>
                          {aud.countries.join(', ')} · {aud.ageMin}-{aud.ageMax} · {aud.gender} ·{' '}
                          {isAr ? 'المؤهلون فعلياً:' : 'Eligible profiles:'}{' '}
                          <strong className="tabular-nums">{aud.estimatedSize.toLocaleString('en-US')}</strong>
                        </div>
                      </div>
                      {canWriteCampaigns && (
                        <button
                          type="button"
                          className="eg-ads-btn is-danger"
                          onClick={async () => {
                            await deleteAudienceCloud(aud.id);
                            await reloadPlatformData(account.id);
                          }}
                        >
                          <TrashIcon size={14} />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* ================================================================
              5. EVENTS MANAGER & EGYGRAM PIXEL SDK + DIAGNOSTICS
             ================================================================ */}
          {section === 'events' && account && (
            <>
              <div className="eg-ads-two-col">
                <form
                  className="eg-ads-panel"
                  style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!canWriteCampaigns || !cloudUserId || pxName.trim().length < 2) return;
                    setBusyKey('create-px');
                    const res = await createPixelCloud({
                      ownerUserId: cloudUserId,
                      adAccountId: account.id,
                      name: pxName.trim(),
                      domain: pxDomain.trim(),
                      requireConsent: pxRequireConsent,
                    });
                    setBusyKey('');
                    if (res.error) {
                      notify(res.error);
                      return;
                    }
                    setPxName('');
                    notify(isAr ? 'تم إنشاء Egygram Pixel بنجاح.' : 'Egygram Pixel created.');
                    await reloadPlatformData(account.id);
                  }}
                >
                  <strong style={{ fontSize: 16 }}>
                    {isAr ? 'إنشاء وإعداد Egygram Pixel' : 'Create & Configure Egygram Pixel'}
                  </strong>
                  <div className="form-field">
                    <label>{isAr ? 'اسم البكسل / المتجر' : 'Pixel / Store Name'}</label>
                    <input
                      className="form-input"
                      value={pxName}
                      onChange={(e) => setPxName(e.target.value)}
                      placeholder={isAr ? 'مثال: متجر الملابس الرسمي' : 'e.g. Official Online Store'}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label>{isAr ? 'نطاق الموقع (Domain)' : 'Website Domain'}</label>
                    <input
                      className="form-input"
                      dir="ltr"
                      value={pxDomain}
                      onChange={(e) => setPxDomain(e.target.value)}
                      placeholder="store.example.com"
                      required
                    />
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={pxRequireConsent}
                      onChange={(e) => setPxRequireConsent(e.target.checked)}
                    />
                    <span>
                      {isAr
                        ? 'إلزام موافقة ملفات تعريف الارتباط للزائر (Strict Consent Required)'
                        : 'Enforce explicit visitor cookie/tracking consent'}
                    </span>
                  </label>
                  <button
                    type="submit"
                    className="eg-ads-btn is-publish"
                    disabled={!canWriteCampaigns || busyKey === 'create-px'}
                  >
                    {isAr ? 'توليد كود Pixel جديد' : 'Generate New Pixel'}
                  </button>
                </form>

                {/* Live Pixel Event Diagnostic Tester */}
                <div className="eg-ads-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <strong style={{ fontSize: 16 }}>
                    {isAr ? 'اختبار استقبال الأحداث ومنع التكرار والإسناد (Live Diagnostics)' : 'Live Event Ingestion, Deduplication & Attribution Test'}
                  </strong>
                  {pixels.length === 0 ? (
                    <div style={{ fontSize: 13, color: 'var(--ads-text-sub)' }}>
                      {isAr ? 'أنشئ البكسل أولاً لتفعيل أداة التشخيص الحية.' : 'Create a Pixel first to send live diagnostic events.'}
                    </div>
                  ) : (
                    <>
                      <div className="form-grid-2">
                        <div className="form-field">
                          <label>{isAr ? 'نوع الحدث' : 'Standard / Custom Event'}</label>
                          <select
                            className="form-input"
                            value={diagEventName}
                            onChange={(e) => setDiagEventName(e.target.value)}
                          >
                            <option value="PageView">PageView</option>
                            <option value="ViewContent">ViewContent</option>
                            <option value="Lead">Lead</option>
                            <option value="AddToCart">AddToCart</option>
                            <option value="Purchase">Purchase</option>
                          </select>
                        </div>
                        <div className="form-field">
                          <label>{isAr ? `القيمة (${currency})` : `Value (${currency})`}</label>
                          <input
                            type="number"
                            min={0}
                            dir="ltr"
                            className="form-input tabular-nums"
                            value={diagValueMajor}
                            onChange={(e) => setDiagValueMajor(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="form-grid-2">
                        <div className="form-field">
                          <label>{isAr ? 'معرّف منع التكرار (event_id)' : 'Deduplication event_id'}</label>
                          <input
                            className="form-input"
                            dir="ltr"
                            value={diagEventId}
                            onChange={(e) => setDiagEventId(e.target.value)}
                          />
                        </div>
                        <div className="form-field">
                          <label>{isAr ? 'رمز النقر (egclid اختياري للإسناد)' : 'Optional egclid Token UUID'}</label>
                          <input
                            className="form-input"
                            dir="ltr"
                            placeholder="UUID from Delivery Test Bench"
                            value={diagEgclid}
                            onChange={(e) => setDiagEgclid(e.target.value)}
                          />
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="eg-ads-btn is-publish"
                          disabled={busyKey === 'diag-px'}
                          onClick={async () => {
                            const px = pixels[0];
                            if (!px) return;
                            setBusyKey('diag-px');
                            const res = await sendLivePixelDiagnosticEvent({
                              pixelCode: px.pixelCode,
                              eventName: diagEventName,
                              eventId: diagEventId.trim(),
                              egclid: diagEgclid.trim() || null,
                              valueCents: Math.round((Number(diagValueMajor) || 0) * 100),
                              currency,
                              consentGranted: true,
                            });
                            setBusyKey('');
                            if (!res.ok) {
                              notify(res.reason || res.error || 'Pixel error');
                              return;
                            }
                            if (res.deduplicated) {
                              notify(
                                isAr
                                  ? `تم رصد تكرار نفس event_id (${diagEventId}) ومنع احتسابه مرتين بنجاح!`
                                  : `Duplicate event_id (${diagEventId}) detected and deduplicated!`
                              );
                            } else {
                              notify(
                                isAr
                                  ? `وصل الحدث ${diagEventName} إلى pixel-ingest بنجاح${res.conversionCounted ? ' وتم إسناد التحويل للحملة!' : '.'}`
                                  : `Event ${diagEventName} ingested${res.conversionCounted ? ' & attributed to campaign!' : '.'}`
                              );
                            }
                            await reloadPlatformData(account.id);
                          }}
                        >
                          <span>{isAr ? 'إرسال حدث حي إلى pixel-ingest' : 'Fire Real HTTP Event'}</span>
                        </button>

                        <button
                          type="button"
                          className="eg-ads-btn"
                          onClick={() => setDiagEventId(`ord_${Date.now().toString(36)}`)}
                        >
                          <span>{isAr ? 'توليد event_id جديد' : 'New event_id'}</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Installed Pixels & Snippet */}
              {pixels.map((px) => {
                const snippet = `<script async src="https://egygram.com/pixel.js"></script>\n<script>\n  window.egygramPixel = window.egygramPixel || function(){(window.egygramPixel.q=window.egygramPixel.q||[]).push(arguments);};\n  egygramPixel('init', '${px.pixelCode}', { defaultConsent: ${px.requireConsent ? 'false' : 'true'} });\n  egygramPixel('track', 'PageView');\n</script>`;
                return (
                  <div key={px.id} className="eg-ads-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                      <div>
                        <strong>{px.name}</strong>{' '}
                        <span dir="ltr" style={{ fontSize: 12.5, color: '#60A5FA', unicodeBidi: 'isolate' }}>
                          ({px.pixelCode})
                        </span>
                        <div style={{ fontSize: 12, color: 'var(--ads-text-sub)' }}>
                          {px.domain} · {isAr ? 'إجمالي الأحداث الفريدة:' : 'Verified unique events:'}{' '}
                          <strong className="tabular-nums">{px.eventsCount}</strong>
                          {px.lastEventAt ? ` · ${px.lastEventAt}` : ''}
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <label style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <input
                            type="checkbox"
                            checked={px.requireConsent}
                            disabled={!canWriteCampaigns}
                            onChange={async (e) => {
                              await updatePixelConsentModeCloud(px.id, e.target.checked);
                              await reloadPlatformData(account.id);
                            }}
                          />
                          <span>{isAr ? 'إلزام Consent' : 'Require Consent'}</span>
                        </label>
                        <button
                          type="button"
                          className="eg-ads-btn"
                          onClick={() => {
                            void navigator.clipboard?.writeText(snippet);
                            notify(isAr ? 'تم نسخ كود تركيب البكسل.' : 'Pixel snippet copied.');
                          }}
                        >
                          <CopyIcon size={14} />
                          <span>{isAr ? 'نسخ الكود' : 'Copy Code'}</span>
                        </button>
                      </div>
                    </div>
                    <pre className="eg-ads-pixel-code">{snippet}</pre>
                  </div>
                );
              })}

              {/* Live Pixel Events Stream */}
              <div className="eg-ads-panel">
                <strong style={{ fontSize: 15, display: 'block', marginBottom: 10 }}>
                  {isAr ? `سجل الأحداث الواردة الفعلي (${pixelEvents.length})` : `Live Ingested Pixel Events (${pixelEvents.length})`}
                </strong>
                {pixelEvents.length === 0 ? (
                  <div style={{ fontSize: 13, color: 'var(--ads-text-sub)' }}>
                    {isAr ? 'لم تصل أحداث بعد.' : 'No ingested pixel events yet.'}
                  </div>
                ) : (
                  <div className="eg-ads-table-wrap">
                    <table className="eg-ads-table" style={{ minWidth: 760 }}>
                      <thead>
                        <tr>
                          <th>Event</th>
                          <th>event_id</th>
                          <th>{isAr ? 'القيمة' : 'Value'}</th>
                          <th>{isAr ? 'الحملة المُسنَدة (Attribution)' : 'Attributed Campaign'}</th>
                          <th>{isAr ? 'المصدر' : 'Source'}</th>
                          <th>{isAr ? 'التوقيت' : 'Received At'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pixelEvents.map((ev) => (
                          <tr key={ev.id}>
                            <td><strong dir="ltr">{ev.eventName}</strong></td>
                            <td dir="ltr">{ev.eventId}</td>
                            <td className="tabular-nums" dir="ltr">
                              {ev.valueCents > 0
                                ? formatMoneyMinor(ev.valueCents, ev.currency === 'USD' ? 'USD' : 'EGP')
                                : '—'}
                            </td>
                            <td dir="ltr">
                              {ev.attributedCampaignId ? (
                                <span className="eg-ads-status-pill st-active">
                                  {ev.attributedCampaignId.slice(0, 8)}...
                                </span>
                              ) : (
                                'Unattributed'
                              )}
                            </td>
                            <td dir="ltr">{ev.source}</td>
                            <td>{ev.createdAt}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {/* ================================================================
              6. UNIFIED PREPAID WALLET — INLINE KASHIER + PAYPAL + SANDBOX
             ================================================================ */}
          {section === 'billing' && account && (
            <>
              <div className="eg-ads-kpi-grid">
                <div className="eg-ads-kpi-card">
                  <span className="eg-ads-kpi-label">
                    {isAr ? 'الرصيد المتاح غير المحجوز' : 'Available Unreserved Balance'}
                  </span>
                  <strong className="eg-ads-kpi-value tabular-nums" dir="ltr" style={{ color: '#4ADE80' }}>
                    {formatMoneyMinor(account.adBalanceCents, currency)}
                  </strong>
                </div>
                <div className="eg-ads-kpi-card">
                  <span className="eg-ads-kpi-label">
                    {isAr ? 'الميزانيات المحجوزة في الضمان (Escrow)' : 'Reserved Campaign Escrow'}
                  </span>
                  <strong className="eg-ads-kpi-value tabular-nums" dir="ltr">
                    {formatMoneyMinor(account.escrowReservedCents, currency)}
                  </strong>
                </div>
                <div className="eg-ads-kpi-card">
                  <span className="eg-ads-kpi-label">
                    {isAr ? 'سقف الإنفاق الكلي للحساب' : 'Account Spend Cap'}
                  </span>
                  <strong className="eg-ads-kpi-value tabular-nums" dir="ltr">
                    {account.spendCapCents > 0
                      ? formatMoneyMinor(account.spendCapCents, currency)
                      : isAr
                        ? 'غير محدد'
                        : 'No Cap'}
                  </strong>
                </div>
                <div className="eg-ads-kpi-card">
                  <span className="eg-ads-kpi-label">
                    {isAr ? 'قنوات الدفع المدمجة' : 'Inline Payment Rails'}
                  </span>
                  <strong
                    style={{
                      fontSize: 13.5,
                      color: kashierConfigured || paypalConfigured ? '#4ADE80' : '#FBBF24',
                    }}
                  >
                    {kashierConfigured && paypalConfigured
                      ? isAr
                        ? 'Kashier + PayPal مفعّلان'
                        : 'Kashier & PayPal Live'
                      : kashierConfigured
                        ? isAr
                          ? 'Kashier مفعّل (البطاقات والمحافظ)'
                          : 'Kashier Cards & Wallets Live'
                        : paypalConfigured
                          ? isAr
                            ? 'PayPal Business مفعّل'
                            : 'PayPal Business Live'
                          : isAr
                            ? 'بيئة Sandbox التجريبية المعزولة'
                            : 'Isolated Sandbox Mode'}
                  </strong>
                </div>
              </div>

              {inlineCheckoutSession && (
                <div
                  className="eg-ads-panel"
                  style={{
                    border: '1px solid #1D4ED8',
                    background: '#0F172A',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <LockIcon size={16} />
                      <strong>
                        {inlineCheckoutSession.mode === 'kashier_inline'
                          ? isAr
                            ? `نافذة الدفع البنكي المدمجة داخل إيجي غرام (${inlineCheckoutSession.amountMajorLabel})`
                            : `Egygram Embedded Card & 3DS Checkout (${inlineCheckoutSession.amountMajorLabel})`
                          : isAr
                            ? `اعتماد دفعة PayPal Business (${inlineCheckoutSession.amountMajorLabel})`
                            : `PayPal Business In-Context Approval (${inlineCheckoutSession.amountMajorLabel})`}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {inlineCheckoutSession.mode === 'paypal_inline' ? (
                        <button
                          type="button"
                          className="eg-ads-btn is-publish"
                          disabled={busyKey === 'paypal-capture'}
                          onClick={async () => {
                            setBusyKey('paypal-capture');
                            const cap = await capturePayPalAdIntentCloud({
                              intentId: inlineCheckoutSession.intentId,
                              paypalOrderId: inlineCheckoutSession.paypalOrderId,
                            });
                            setBusyKey('');
                            if (!cap.ok) {
                              notify(
                                cap.error ||
                                  (isAr
                                    ? 'لم تكتمل الموافقة في نافذة PayPal بعد.'
                                    : 'PayPal order has not been approved yet.')
                              );
                              return;
                            }
                            setInlineCheckoutSession(null);
                            notify(
                              isAr
                                ? `تم تحصيل دفعة PayPal وشحن المحفظة الإعلانية (${cap.invoiceNumber || ''})!`
                                : `PayPal payment captured and wallet credited (${cap.invoiceNumber || ''})!`
                            );
                            await reloadPlatformData(account.id);
                          }}
                        >
                          <CheckCircleIcon size={14} />
                          <span>
                            {isAr
                              ? 'تأكيد واعتماد دفعة PayPal الآن'
                              : 'Verify & Capture PayPal Order'}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="eg-ads-btn is-publish"
                          disabled={busyKey === 'kashier-verify'}
                          onClick={async () => {
                            setBusyKey('kashier-verify');
                            const ver = await verifyKashierAdIntentCloud({
                              intentId: inlineCheckoutSession.intentId,
                            });
                            setBusyKey('');
                            if (ver.ok && ver.paid) {
                              setInlineCheckoutSession(null);
                              notify(
                                isAr
                                  ? `تم تأكيد الدفع البنكي وشحن المحفظة الإعلانية (${ver.invoiceNumber || ''})!`
                                  : `Payment verified and wallet credited (${ver.invoiceNumber || ''})!`
                              );
                            } else {
                              notify(
                                ver.error ||
                                  (isAr
                                    ? 'تم تحديث حالة المحفظة الإعلانية وسجل الفواتير.'
                                    : 'Refreshed wallet balance and payment intents.')
                              );
                            }
                            await reloadPlatformData(account.id);
                          }}
                        >
                          <CheckCircleIcon size={14} />
                          <span>
                            {isAr ? 'التحقق من حالة الدفع وتحديث الرصيد' : 'Verify Payment & Refresh Balance'}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="eg-ads-btn"
                        onClick={() => setInlineCheckoutSession(null)}
                      >
                        <CloseIcon size={14} />
                        <span>{isAr ? 'إغلاق' : 'Close'}</span>
                      </button>
                    </div>
                  </div>

                  {inlineCheckoutSession.mode === 'kashier_inline' ? (
                    <div
                      style={{
                        borderRadius: 10,
                        overflow: 'hidden',
                        border: '1px solid rgba(148, 163, 184, 0.22)',
                        background: '#0B1220',
                      }}
                    >
                      <iframe
                        src={inlineCheckoutSession.embedUrl}
                        title="Egygram Inline Secure Card Checkout"
                        style={{
                          width: '100%',
                          minHeight: 520,
                          border: 'none',
                          display: 'block',
                          background: '#0F172A',
                        }}
                        allow="payment *"
                      />
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: 18,
                        borderRadius: 10,
                        background: '#111827',
                        border: '1px solid rgba(148, 163, 184, 0.2)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 12,
                        alignItems: 'center',
                      }}
                    >
                      <div
                        ref={paypalButtonsRef}
                        style={{ width: '100%', maxWidth: 420, minHeight: 48 }}
                      />
                      {paypalSdkFallbackHint && (
                        <span style={{ fontSize: 12, color: 'var(--ads-text-sub)' }}>
                          {paypalSdkFallbackHint}
                        </span>
                      )}
                      {inlineCheckoutSession.embedUrl && (
                        <button
                          type="button"
                          className="eg-ads-btn"
                          onClick={() => {
                            window.open(
                              inlineCheckoutSession.embedUrl,
                              'egygram_paypal_incontext',
                              'width=460,height=660,menubar=no,toolbar=no,location=yes,status=no'
                            );
                          }}
                        >
                          <span>
                            {isAr
                              ? 'فتح نافذة PayPal المصغّرة (بديل احتياطي)'
                              : 'Open PayPal Mini-Window (Fallback)'}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="eg-ads-two-col">
                {/* Create Payment Intent & Fund Wallet */}
                <div className="eg-ads-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <strong style={{ fontSize: 16 }}>
                    {isAr ? `شحن المحفظة الإعلانية (${currency})` : `Fund Prepaid Ad Wallet (${currency})`}
                  </strong>
                  <div style={{ fontSize: 12, color: 'var(--ads-text-sub)', lineHeight: 1.55 }}>
                    {isAr
                      ? 'يتم الدفع داخل واجهة مدير إعلانات إيجي غرام مباشرة (PCI-DSS Tokenization + 3D Secure) عبر حسابَي Kashier للبطاقات والمحافظ وPayPal للدفع الدولي، دون تخزين أرقام البطاقات أو رمز CVV.'
                      : 'Embedded checkout runs directly inside Egygram Ads Manager via merchant Kashier (Cards & Wallets) and PayPal Business (Orders v2) with zero PAN/CVV storage.'}
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {(currency === 'EGP' ? ['250', '500', '1000', '2500'] : ['25', '50', '100', '250']).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        className={`eg-ads-filter-chip ${topupAmountMajor === preset ? 'is-active' : ''}`}
                        onClick={() => setTopupAmountMajor(preset)}
                      >
                        <span dir="ltr">{currency === 'USD' ? `$${preset}` : `${preset} EGP`}</span>
                      </button>
                    ))}
                  </div>

                  <div className="form-grid-2">
                    <div className="form-field">
                      <label>{isAr ? `المبلغ (${currency})` : `Amount (${currency})`}</label>
                      <input
                        type="number"
                        min={currency === 'EGP' ? 100 : 10}
                        dir="ltr"
                        className="form-input tabular-nums"
                        value={topupAmountMajor}
                        onChange={(e) => setTopupAmountMajor(e.target.value)}
                      />
                    </div>
                    <div className="form-field">
                      <label>{isAr ? 'وسيلة الدفع المدمجة' : 'Embedded Payment Method'}</label>
                      <select
                        className="form-input"
                        value={topupMethod}
                        onChange={(e) =>
                          setTopupMethod(
                            e.target.value as
                              | 'kashier_card'
                              | 'kashier_wallet'
                              | 'paypal'
                              | 'sandbox'
                          )
                        }
                      >
                        <option value="kashier_card">
                          {isAr
                            ? `البطاقات البنكية داخل الموقع (Visa / Mastercard / Meeza)${!kashierConfigured ? ' — يتطلب مفاتيح Kashier' : ''}`
                            : `Inline Bank Cards (Visa / Mastercard / Meeza)${!kashierConfigured ? ' — Requires Kashier Keys' : ''}`}
                        </option>
                        <option value="kashier_wallet">
                          {isAr
                            ? `المحافظ الذكية داخل الموقع (فودافون كاش / محافظ بنكية)${!kashierConfigured ? ' — يتطلب مفاتيح Kashier' : ''}`
                            : `Inline Smart Wallets (Vodafone Cash / Bank Wallets)${!kashierConfigured ? ' — Requires Kashier Keys' : ''}`}
                        </option>
                        <option value="paypal">
                          {isAr
                            ? `محفظة PayPal التجارية الدولية (USD In-Context)${!paypalConfigured ? ' — يتطلب مفاتيح PayPal' : ''}`
                            : `PayPal Business International (USD In-Context)${!paypalConfigured ? ' — Requires PayPal Keys' : ''}`}
                        </option>
                        <option value="sandbox">
                          {isAr ? 'شحن تجريبي معزول بدون خصم حقيقي (Sandbox QA)' : 'Isolated Sandbox Test Wallet'}
                        </option>
                      </select>
                    </div>
                  </div>

                  {topupMethod === 'sandbox' && (
                    <div className="form-grid-2">
                      <div className="form-field">
                        <label>{isAr ? 'نوع البطاقة الرمزية للاختبار' : 'Test Tokenized Brand'}</label>
                        <select
                          className="form-input"
                          value={sandboxCardBrand}
                          onChange={(e) => setSandboxCardBrand(e.target.value as 'visa' | 'mastercard')}
                        >
                          <option value="visa">Visa Test Token</option>
                          <option value="mastercard">Mastercard Test Token</option>
                        </select>
                      </div>
                      <div className="form-field">
                        <label>{isAr ? 'آخر 4 أرقام رمزية فقط' : 'Token Last 4 Digits'}</label>
                        <input
                          className="form-input tabular-nums"
                          dir="ltr"
                          maxLength={4}
                          value={sandboxCardLast4}
                          onChange={(e) => setSandboxCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        />
                      </div>
                    </div>
                  )}

                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
                    <input
                      type="checkbox"
                      checked={topupSaveCard}
                      onChange={(e) => setTopupSaveCard(e.target.checked)}
                    />
                    <span>
                      {isAr
                        ? 'حفظ رمز وسيلة الدفع المشفّر (Gateway Token) للشحن المستقبلي بعد تأكيد الدفع'
                        : 'Save gateway payment token after verified settlement'}
                    </span>
                  </label>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="eg-ads-btn is-publish"
                      disabled={!canManageBillingAndTeam || busyKey === 'topup'}
                      onClick={async () => {
                        const major = Number(topupAmountMajor);
                        if (!Number.isFinite(major) || major <= 0) return;
                        setBusyKey('topup');
                        const intentRes = await createAdPaymentIntentCloud({
                          adAccountId: account.id,
                          amountCents: Math.round(major * 100),
                          paymentMethod: topupMethod,
                          saveCard: topupSaveCard,
                        });

                        if (!intentRes.ok || !intentRes.intentId) {
                          setBusyKey('');
                          notify(intentRes.error || 'Payment intent failed');
                          return;
                        }

                        if (intentRes.mode === 'kashier_inline' && intentRes.embedUrl) {
                          setBusyKey('');
                          setInlineCheckoutSession({
                            mode: 'kashier_inline',
                            intentId: intentRes.intentId,
                            embedUrl: intentRes.embedUrl,
                            amountMajorLabel:
                              currency === 'USD' ? `$${major.toFixed(2)}` : `${major.toFixed(2)} EGP`,
                          });
                          notify(
                            isAr
                              ? 'تم فتح نموذج الدفع البنكي المدمج داخل الصفحة دون مغادرة مدير الإعلانات.'
                              : 'Opened embedded card checkout directly inside Ads Manager.'
                          );
                          await reloadPlatformData(account.id);
                          return;
                        }

                        if (intentRes.mode === 'paypal_inline' && intentRes.paypalOrderId) {
                          setBusyKey('');
                          const usdLabel = intentRes.usdEquivalentCents
                            ? `$${(intentRes.usdEquivalentCents / 100).toFixed(2)} USD`
                            : `$${major.toFixed(2)} USD`;
                          setInlineCheckoutSession({
                            mode: 'paypal_inline',
                            intentId: intentRes.intentId,
                            embedUrl: intentRes.checkoutUrl || '',
                            paypalOrderId: intentRes.paypalOrderId,
                            paypalClientId: intentRes.paypalClientId || paypalClientId,
                            amountMajorLabel: usdLabel,
                          });
                          notify(
                            isAr
                              ? 'تم تجهيز زر الدفع المدمج لـ PayPal داخل الصفحة مباشرة.'
                              : 'Mounted inline PayPal checkout directly inside Ads Manager.'
                          );
                          await reloadPlatformData(account.id);
                          return;
                        }

                        // Settle Sandbox intent server-side
                        const settled = await settleSandboxPaymentIntentCloud({
                          intentId: intentRes.intentId,
                          outcome: 'succeeded',
                          cardBrand: sandboxCardBrand,
                          cardLast4: sandboxCardLast4 || '4242',
                        });
                        setBusyKey('');

                        if (!settled.ok) {
                          notify(settled.error || 'Sandbox settlement failed');
                          return;
                        }

                        notify(
                          isAr
                            ? `تم شحن المحفظة التجريبية وإصدار الفاتورة ${settled.invoiceNumber || ''} بنجاح!`
                            : `Sandbox wallet funded and invoice ${settled.invoiceNumber || ''} issued!`
                        );
                        await reloadPlatformData(account.id);
                      }}
                    >
                      <LockIcon size={14} />
                      <span>
                        {topupMethod === 'sandbox'
                          ? isAr
                            ? 'تنفيذ شحن Sandbox مؤكد وإصدار فاتورة'
                            : 'Execute Verified Sandbox Top-Up'
                          : topupMethod === 'paypal'
                            ? isAr
                              ? 'الدفع عبر PayPal داخل الصفحة'
                              : 'Pay with PayPal In-Context'
                            : isAr
                              ? 'فتح نموذج الدفع البنكي المدمج داخل الموقع'
                              : 'Open Inline Card / Wallet Checkout'}
                      </span>
                    </button>

                    {topupMethod === 'sandbox' && canManageBillingAndTeam && (
                      <button
                        type="button"
                        className="eg-ads-btn"
                        disabled={busyKey === 'topup-fail'}
                        onClick={async () => {
                          const major = Number(topupAmountMajor) || 200;
                          setBusyKey('topup-fail');
                          const intentRes = await createAdPaymentIntentCloud({
                            adAccountId: account.id,
                            amountCents: Math.round(major * 100),
                            paymentMethod: 'sandbox',
                            saveCard: false,
                          });
                          if (intentRes.ok && intentRes.intentId) {
                            await settleSandboxPaymentIntentCloud({
                              intentId: intentRes.intentId,
                              outcome: 'failed',
                            });
                            notify(
                              isAr
                                ? 'تم اختبار رفض الدفع البنكي — لم يتغير رصيد المحفظة.'
                                : 'Simulated bank decline — wallet balance remained unchanged.'
                            );
                            await reloadPlatformData(account.id);
                          }
                          setBusyKey('');
                        }}
                      >
                        <span>{isAr ? 'محاكاة فشل الدفع' : 'Simulate Failed Payment'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Saved Tokenized Payment Methods & Payment Intents */}
                <div className="eg-ads-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <strong style={{ fontSize: 16 }}>
                    {isAr ? 'وسائل الدفع المرمّزة وعمليات الشحن الأخيرة' : 'Tokenized Payment Methods & Intents'}
                  </strong>
                  {paymentMethods.length === 0 ? (
                    <div style={{ fontSize: 12.5, color: 'var(--ads-text-sub)' }}>
                      {isAr
                        ? 'لا توجد بطاقات مرمّزة محفوظة بعد — تُحفظ تلقائياً بعد أول عملية دفع مؤكدة.'
                        : 'No tokenized cards saved yet — tokens save automatically after verified payment.'}
                    </div>
                  ) : (
                    paymentMethods.map((pm) => (
                      <div key={pm.id} className="eg-ads-card-tile">
                        <div>
                          <strong dir="ltr">{pm.label}</strong>
                          <div style={{ fontSize: 11.5, color: 'var(--ads-text-sub)' }}>
                            {pm.gatewayProvider.toUpperCase()} · {pm.status}
                          </div>
                        </div>
                        {canManageBillingAndTeam && (
                          <button
                            type="button"
                            className="eg-ads-btn is-danger"
                            onClick={async () => {
                              await removeAdPaymentMethodCloud(pm.id);
                              await reloadPlatformData(account.id);
                            }}
                          >
                            <TrashIcon size={13} />
                          </button>
                        )}
                      </div>
                    ))
                  )}

                  {paymentIntents.slice(0, 5).map((pi) => (
                    <div key={pi.id} className="eg-ads-card-tile" style={{ fontSize: 12 }}>
                      <div>
                        <strong dir="ltr">{formatMoneyMinor(pi.amountCents, pi.currency)}</strong>{' '}
                        <span>({pi.provider})</span>
                        <div style={{ color: 'var(--ads-text-sub)', fontSize: 11 }}>
                          {pi.createdAt} {pi.failureReason ? `· ${pi.failureReason}` : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span
                          className={`eg-ads-status-pill ${
                            pi.status === 'succeeded'
                              ? 'st-active'
                              : pi.status === 'failed'
                                ? 'st-rejected'
                                : 'st-draft'
                          }`}
                        >
                          {pi.status}
                        </span>
                        {pi.provider.startsWith('kashier') &&
                          pi.status.startsWith('pending') &&
                          canManageBillingAndTeam && (
                            <button
                              type="button"
                              className="eg-ads-btn"
                              style={{ padding: '3px 8px', fontSize: 11 }}
                              disabled={busyKey === `ver-${pi.id}`}
                              onClick={async () => {
                                setBusyKey(`ver-${pi.id}`);
                                const ver = await verifyKashierAdIntentCloud({ intentId: pi.id });
                                setBusyKey('');
                                if (ver.ok && ver.paid) {
                                  notify(
                                    isAr
                                      ? `تم تأكيد عملية الدفع وشحن الرصيد (${ver.invoiceNumber || ''})!`
                                      : `Payment verified and credited (${ver.invoiceNumber || ''})!`
                                  );
                                } else {
                                  notify(
                                    ver.error ||
                                      (isAr
                                        ? 'العملية لم تكتمل بعد لدى البنك/كاشير.'
                                        : 'Payment is still pending upstream.')
                                  );
                                }
                                await reloadPlatformData(account.id);
                              }}
                            >
                              {isAr ? 'تحقق' : 'Verify'}
                            </button>
                          )}
                        <button
                          type="button"
                          className="eg-ads-btn"
                          style={{ padding: '3px 8px', fontSize: 11 }}
                          onClick={() => {
                            setSupCategory('billing_payment');
                            setSupPriority('high');
                            setSupPaymentIntentId(pi.id);
                            setSupCampaignId('');
                            setSupSubject(
                              isAr
                                ? `استفسار عن عملية شحن ${formatMoneyMinor(pi.amountCents, pi.currency)} (${pi.provider})`
                                : `Billing inquiry: ${formatMoneyMinor(pi.amountCents, pi.currency)} (${pi.provider})`
                            );
                            setSection('support');
                          }}
                        >
                          {isAr ? 'تذكرة دعم' : 'Support'}
                        </button>
                        {pi.provider === 'sandbox' &&
                          pi.status === 'succeeded' &&
                          canManageBillingAndTeam && (
                            <button
                              type="button"
                              className="eg-ads-btn is-danger"
                              style={{ padding: '3px 8px', fontSize: 11 }}
                              onClick={async () => {
                                const r = await settleSandboxPaymentIntentCloud({
                                  intentId: pi.id,
                                  outcome: 'refunded',
                                });
                                if (!r.ok) notify(r.error || 'Refund failed');
                                else {
                                  notify(isAr ? 'تم استرداد عملية الشحن وتحديث الفاتورة.' : 'Top-up refunded.');
                                  await reloadPlatformData(account.id);
                                }
                              }}
                            >
                              {isAr ? 'استرداد' : 'Refund'}
                            </button>
                          )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Immutable Wallet Ledger */}
              <div className="eg-ads-panel">
                <strong style={{ fontSize: 15, display: 'block', marginBottom: 10 }}>
                  {isAr
                    ? `دفتر المعاملات المالية الموحد غير القابل للتعديل (${walletTransactions.length})`
                    : `Immutable Ad Wallet Ledger (${walletTransactions.length})`}
                </strong>
                <div className="eg-ads-table-wrap">
                  <table className="eg-ads-table" style={{ minWidth: 780 }}>
                    <thead>
                      <tr>
                        <th>{isAr ? 'النوع' : 'Type'}</th>
                        <th>{isAr ? 'البيان' : 'Description'}</th>
                        <th>{isAr ? 'القيمة' : 'Amount'}</th>
                        <th>{isAr ? 'الرصيد المتاح بعدها' : 'Balance After'}</th>
                        <th>{isAr ? 'الضمان المحجوز بعدها' : 'Escrow After'}</th>
                        <th>{isAr ? 'التاريخ' : 'Timestamp'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {walletTransactions.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', padding: 20, color: 'var(--ads-text-sub)' }}>
                            {isAr ? 'لا توجد حركات مالية بعد.' : 'No wallet transactions yet.'}
                          </td>
                        </tr>
                      ) : (
                        walletTransactions.map((tx) => (
                          <tr key={tx.id}>
                            <td>
                              <span
                                className={`eg-ads-status-pill ${
                                  tx.txType === 'credit' || tx.txType === 'release'
                                    ? 'st-active'
                                    : tx.txType === 'reservation'
                                      ? 'st-pending_review'
                                      : 'st-rejected'
                                }`}
                              >
                                {tx.txType}
                              </span>
                            </td>
                            <td>{tx.description}</td>
                            <td className="tabular-nums" dir="ltr">
                              <strong>{formatMoneyMinor(tx.amountCents, tx.currency)}</strong>
                            </td>
                            <td className="tabular-nums" dir="ltr">
                              {formatMoneyMinor(tx.balanceAfterCents, tx.currency)}
                            </td>
                            <td className="tabular-nums" dir="ltr">
                              {formatMoneyMinor(tx.escrowAfterCents, tx.currency)}
                            </td>
                            <td>{tx.createdAt}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* VAT Tax Invoices */}
              <div className="eg-ads-panel">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <strong style={{ fontSize: 15 }}>
                    {isAr ? `الفواتير الضريبية الرسمية (${invoices.length})` : `VAT Tax Invoices (${invoices.length})`}
                  </strong>
                  {invoices.length > 0 && (
                    <button
                      type="button"
                      className="eg-ads-btn"
                      onClick={() =>
                        downloadCsvFile(
                          `egygram-invoices-${account.accountCode}.csv`,
                          ['Invoice Number', 'Subtotal', 'VAT 14%', 'Total', 'Currency', 'Tax ID', 'Method', 'Status', 'Date'],
                          invoices.map((inv) => [
                            inv.invoiceNumber,
                            (inv.subtotalCents / 100).toFixed(2),
                            (inv.vatCents / 100).toFixed(2),
                            (inv.amountCents / 100).toFixed(2),
                            inv.currency,
                            inv.taxId,
                            inv.paymentMethodLabel,
                            inv.status,
                            inv.createdAt,
                          ])
                        )
                      }
                    >
                      <DownloadIcon size={14} />
                      <span>{isAr ? 'تصدير الفواتير CSV' : 'Export Invoices CSV'}</span>
                    </button>
                  )}
                </div>
                <div className="eg-ads-table-wrap">
                  <table className="eg-ads-table" style={{ minWidth: 780 }}>
                    <thead>
                      <tr>
                        <th>{isAr ? 'رقم الفاتورة' : 'Invoice #'}</th>
                        <th>{isAr ? 'الصافي قبل الضريبة' : 'Subtotal'}</th>
                        <th>{isAr ? 'ضريبة القيمة المضافة (14%)' : 'VAT (14%)'}</th>
                        <th>{isAr ? 'الإجمالي' : 'Total'}</th>
                        <th>{isAr ? 'وسيلة الدفع' : 'Method'}</th>
                        <th>{isAr ? 'الحالة' : 'Status'}</th>
                        <th>{isAr ? 'التاريخ' : 'Date'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoices.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: 20, color: 'var(--ads-text-sub)' }}>
                            {isAr ? 'لا توجد فواتير صادرة بعد.' : 'No invoices issued yet.'}
                          </td>
                        </tr>
                      ) : (
                        invoices.map((inv) => (
                          <tr key={inv.id}>
                            <td dir="ltr"><strong>{inv.invoiceNumber}</strong></td>
                            <td className="tabular-nums" dir="ltr">{formatMoneyMinor(inv.subtotalCents, inv.currency)}</td>
                            <td className="tabular-nums" dir="ltr">{formatMoneyMinor(inv.vatCents, inv.currency)}</td>
                            <td className="tabular-nums" dir="ltr"><strong>{formatMoneyMinor(inv.amountCents, inv.currency)}</strong></td>
                            <td dir="ltr">{inv.paymentMethodLabel}</td>
                            <td>
                              <span className={`eg-ads-status-pill ${inv.status === 'paid' ? 'st-active' : 'st-rejected'}`}>
                                {inv.status}
                              </span>
                            </td>
                            <td>{inv.createdAt}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ================================================================
              7. AD ACCOUNT SETTINGS, TEAM RBAC, INVITATIONS & AUDIT LOGS
             ================================================================ */}
          {section === 'settings' && account && (
            <>
              <div className="eg-ads-two-col">
                {/* Business Profile Settings */}
                <form
                  className="eg-ads-panel"
                  style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!canManageBillingAndTeam) return;
                    setBusyKey('save-biz');
                    const res = await updateAdAccountBusinessProfileCloud(account.id, {
                      businessName: bizNameDraft,
                      countryCode: bizCountryDraft,
                      currency: bizCurrencyDraft,
                      timezone: bizTzDraft,
                      industry: bizIndustryDraft,
                      taxId: bizTaxDraft,
                      businessAddress: bizAddrDraft,
                      websiteUrl: bizWebDraft,
                      spendCapMajor: Number(bizSpendCapDraft) || 0,
                      acceptTerms: true,
                    });
                    setBusyKey('');
                    if (res.error) {
                      notify(res.error);
                      return;
                    }
                    notify(isAr ? 'تم تحديث بيانات النشاط التجاري وحفظها في سجل التدقيق.' : 'Business profile updated.');
                    await reloadPlatformData(account.id);
                  }}
                >
                  <strong style={{ fontSize: 16 }}>
                    {isAr ? 'بيانات النشاط التجاري والحساب الإعلاني' : 'Business Profile & Account Controls'}
                  </strong>
                  <div className="form-field">
                    <label>{isAr ? 'اسم النشاط التجاري / الشركة' : 'Business Name'}</label>
                    <input
                      className="form-input"
                      value={bizNameDraft}
                      onChange={(e) => setBizNameDraft(e.target.value)}
                      disabled={!canManageBillingAndTeam}
                      required
                    />
                  </div>
                  <div className="form-grid-2">
                    <div className="form-field">
                      <label>{isAr ? 'بلد النشاط' : 'Business Country'}</label>
                      <select
                        className="form-input"
                        value={bizCountryDraft}
                        disabled={!canManageBillingAndTeam}
                        onChange={(e) => setBizCountryDraft(e.target.value)}
                      >
                        {COUNTRIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {isAr ? c.ar : c.en} ({c.code})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-field">
                      <label>{isAr ? 'العملة (تُقفل بعد أول معاملة)' : 'Currency (Locked after 1st tx)'}</label>
                      <select
                        className="form-input"
                        value={bizCurrencyDraft}
                        disabled={!canManageBillingAndTeam || walletTransactions.length > 0}
                        onChange={(e) => setBizCurrencyDraft(e.target.value as AdCurrency)}
                      >
                        <option value="EGP">EGP — الجنيه المصري</option>
                        <option value="USD">USD — US Dollar</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-grid-2">
                    <div className="form-field">
                      <label>{isAr ? 'المنطقة الزمنية' : 'Timezone'}</label>
                      <select
                        className="form-input"
                        value={bizTzDraft}
                        disabled={!canManageBillingAndTeam}
                        onChange={(e) => setBizTzDraft(e.target.value)}
                      >
                        <option value="Africa/Cairo">Africa/Cairo (GMT+2)</option>
                        <option value="Asia/Riyadh">Asia/Riyadh (GMT+3)</option>
                        <option value="Asia/Dubai">Asia/Dubai (GMT+4)</option>
                        <option value="UTC">UTC</option>
                      </select>
                    </div>
                    <div className="form-field">
                      <label>{isAr ? 'الرقم الضريبي (اختياري للفواتير)' : 'Tax / VAT Registration ID'}</label>
                      <input
                        className="form-input"
                        dir="ltr"
                        value={bizTaxDraft}
                        disabled={!canManageBillingAndTeam}
                        onChange={(e) => setBizTaxDraft(e.target.value)}
                        placeholder="e.g. 412-889-102"
                      />
                    </div>
                  </div>
                  <div className="form-grid-2">
                    <div className="form-field">
                      <label>{isAr ? 'الموقع الإلكتروني (https://)' : 'Website URL (https://)'}</label>
                      <input
                        className="form-input"
                        dir="ltr"
                        value={bizWebDraft}
                        disabled={!canManageBillingAndTeam}
                        onChange={(e) => setBizWebDraft(e.target.value)}
                        placeholder="https://egygram.com"
                      />
                    </div>
                    <div className="form-field">
                      <label>{isAr ? `سقف الإنفاق الكلي (${currency} — 0 لبلا سقف)` : `Account Spend Cap (${currency}, 0 = none)`}</label>
                      <input
                        type="number"
                        min={0}
                        dir="ltr"
                        className="form-input tabular-nums"
                        value={bizSpendCapDraft}
                        disabled={!canManageBillingAndTeam}
                        onChange={(e) => setBizSpendCapDraft(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="form-field">
                    <label>{isAr ? 'عنوان النشاط التجاري' : 'Business Address'}</label>
                    <input
                      className="form-input"
                      value={bizAddrDraft}
                      disabled={!canManageBillingAndTeam}
                      onChange={(e) => setBizAddrDraft(e.target.value)}
                    />
                  </div>
                  {canManageBillingAndTeam && (
                    <button type="submit" className="eg-ads-btn is-publish" disabled={busyKey === 'save-biz'}>
                      {isAr ? 'حفظ إعدادات الحساب الإعلاني' : 'Save Business Profile'}
                    </button>
                  )}
                </form>

                {/* Team RBAC & Agency Access */}
                <div className="eg-ads-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <strong style={{ fontSize: 16 }}>
                    {isAr ? 'صلاحيات الفريق والوكالات (Owner / Admin / Advertiser / Analyst)' : 'Team & Agency Access Control (RBAC)'}
                  </strong>

                  {canManageBillingAndTeam && (
                    <form
                      style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!inviteHandle.trim()) return;
                        setBusyKey('invite-mem');
                        const res = await inviteAdAccountMemberCloud({
                          adAccountId: account.id,
                          identifier: inviteHandle.trim(),
                          role: inviteRole,
                        });
                        setBusyKey('');
                        if (!res.ok) {
                          notify(res.error || 'Invite failed');
                          return;
                        }
                        setInviteHandle('');
                        notify(
                          res.directAssigned
                            ? isAr
                              ? 'تم منح العضو الصلاحية فوراً على هذا الحساب الإعلاني.'
                              : 'Member assigned directly to Ad Account.'
                            : isAr
                              ? `تم إنشاء رمز دعوة آمن (${res.inviteToken}) لقبوله.`
                              : `Invitation token generated: ${res.inviteToken}`
                        );
                        await reloadPlatformData(account.id);
                      }}
                    >
                      <input
                        className="form-input"
                        style={{ flex: '1 1 160px' }}
                        dir="ltr"
                        placeholder="@username"
                        value={inviteHandle}
                        onChange={(e) => setInviteHandle(e.target.value)}
                        required
                      />
                      <select
                        className="form-input"
                        style={{ width: 'auto' }}
                        value={inviteRole}
                        onChange={(e) =>
                          setInviteRole(e.target.value as 'admin' | 'advertiser' | 'analyst')
                        }
                      >
                        <option value="admin">Admin</option>
                        <option value="advertiser">Advertiser</option>
                        <option value="analyst">Analyst (Read-Only)</option>
                      </select>
                      <button type="submit" className="eg-ads-btn is-publish" disabled={busyKey === 'invite-mem'}>
                        {isAr ? 'إضافة / دعوة' : 'Invite'}
                      </button>
                    </form>
                  )}

                  {/* Accept an invitation token to join another agency/client account */}
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <input
                      className="form-input"
                      style={{ flex: '1 1 180px' }}
                      dir="ltr"
                      placeholder={isAr ? 'لديك رمز دعوة لحساب آخر؟ الصقه هنا' : 'Paste invite token to join another account'}
                      value={acceptTokenDraft}
                      onChange={(e) => setAcceptTokenDraft(e.target.value)}
                    />
                    <button
                      type="button"
                      className="eg-ads-btn"
                      onClick={async () => {
                        if (!acceptTokenDraft.trim()) return;
                        const res = await acceptAdAccountInvitationCloud(acceptTokenDraft.trim());
                        if (!res.ok) notify(res.error || 'Invalid token');
                        else {
                          setAcceptTokenDraft('');
                          notify(isAr ? 'تم الانضمام للحساب الإعلاني بنجاح!' : 'Joined Ad Account!');
                          await reloadPlatformData(res.adAccountId);
                        }
                      }}
                    >
                      {isAr ? 'قبول الدعوة' : 'Join'}
                    </button>
                  </div>

                  {/* Active Team Members */}
                  {members.map((m) => (
                    <div key={m.id} className="eg-ads-card-tile">
                      <div>
                        <strong>{m.fullName}</strong>{' '}
                        <span dir="ltr" style={{ fontSize: 12, color: 'var(--ads-text-sub)' }}>
                          @{m.handle}
                        </span>
                        <div style={{ marginTop: 3 }}>
                          <span className="eg-ads-role-badge">{m.role}</span>
                        </div>
                      </div>
                      {canManageBillingAndTeam && m.role !== 'owner' && (
                        <button
                          type="button"
                          className="eg-ads-btn is-danger"
                          onClick={async () => {
                            const r = await removeAdAccountMemberCloud(account.id, m.userId);
                            if (r.ok) await reloadPlatformData(account.id);
                            else notify(r.error || 'Error');
                          }}
                        >
                          {isAr ? 'إلغاء الوصول' : 'Revoke'}
                        </button>
                      )}
                    </div>
                  ))}

                  {/* Pending Invitations */}
                  {invitations.filter((i) => i.status === 'pending').map((inv) => (
                    <div key={inv.id} className="eg-ads-card-tile" style={{ fontSize: 12 }}>
                      <div>
                        <strong dir="ltr">{inv.inviteeIdentifier}</strong> · {inv.role}
                        <div dir="ltr" style={{ fontSize: 11, color: 'var(--ads-text-sub)' }}>
                          Token: {inv.inviteToken}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="eg-ads-btn"
                        onClick={() => {
                          void navigator.clipboard?.writeText(inv.inviteToken);
                          notify(isAr ? 'تم نسخ رمز الدعوة.' : 'Invite token copied.');
                        }}
                      >
                        <CopyIcon size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Immutable Ad Account Audit Log */}
              <div className="eg-ads-panel">
                <strong style={{ fontSize: 15, display: 'block', marginBottom: 10 }}>
                  {isAr ? `سجل تدقيق تغييرات الحساب الإعلاني (${auditLogs.length})` : `Ad Account Audit Log (${auditLogs.length})`}
                </strong>
                <div className="eg-ads-table-wrap">
                  <table className="eg-ads-table" style={{ minWidth: 680 }}>
                    <thead>
                      <tr>
                        <th>{isAr ? 'الإجراء' : 'Action'}</th>
                        <th>{isAr ? 'الدور' : 'Actor Role'}</th>
                        <th>{isAr ? 'العنصر' : 'Entity'}</th>
                        <th>{isAr ? 'التوقيت' : 'Timestamp'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLogs.map((al) => (
                        <tr key={al.id}>
                          <td dir="ltr"><strong>{al.action}</strong></td>
                          <td><span className="eg-ads-role-badge">{al.actorRole}</span></td>
                          <td dir="ltr">{al.entityType}: {al.entityId.slice(0, 12)}</td>
                          <td>{al.createdAt}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ================================================================
              8. ENTERPRISE ADS SUPPORT & TICKETS HELPDESK
             ================================================================ */}
          {section === 'support' && account && (
            <>
              <div className="eg-ads-kpi-grid">
                <div className="eg-ads-kpi-card">
                  <span className="eg-ads-kpi-label">
                    {isAr ? 'إجمالي تذاكر الحساب الإعلاني' : 'Total Support Tickets'}
                  </span>
                  <strong className="eg-ads-kpi-value tabular-nums">
                    {supportTickets.length}
                  </strong>
                </div>
                <div className="eg-ads-kpi-card">
                  <span className="eg-ads-kpi-label">
                    {isAr ? 'تذاكر مفتوحة / قيد المعالجة' : 'Open / In Progress'}
                  </span>
                  <strong className="eg-ads-kpi-value tabular-nums">
                    {supportTickets.filter((t) => t.status === 'open' || t.status === 'in_progress').length}
                  </strong>
                </div>
                <div className="eg-ads-kpi-card">
                  <span className="eg-ads-kpi-label">
                    {isAr ? 'ردود فريق دعم إيجي غرام' : 'Replies from Support'}
                  </span>
                  <strong
                    className="eg-ads-kpi-value tabular-nums"
                    style={{
                      color: supportTickets.some((t) => t.unreadByUser)
                        ? '#22C55E'
                        : undefined,
                    }}
                  >
                    {supportTickets.filter((t) => t.status === 'answered' || t.unreadByUser).length}
                  </strong>
                </div>
                <div className="eg-ads-kpi-card">
                  <span className="eg-ads-kpi-label">
                    {isAr ? 'تذاكر محلولة ومكتملة' : 'Resolved Tickets'}
                  </span>
                  <strong className="eg-ads-kpi-value tabular-nums">
                    {supportTickets.filter((t) => t.status === 'resolved' || t.status === 'closed').length}
                  </strong>
                </div>
              </div>

              <div className="eg-ads-two-col">
                {/* Create New Advertiser Support Ticket */}
                <form
                  className="eg-ads-panel"
                  style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!supSubject.trim() || !supBody.trim()) return;
                    setBusyKey('create-ticket');
                    const res = await createSupportTicketCloud({
                      subject: supSubject,
                      body: supBody,
                      category: supCategory,
                      priority: supPriority,
                      source: 'ads_manager',
                      adAccountId: account.id,
                      relatedCampaignId: supCampaignId || null,
                      relatedPaymentIntentId: supPaymentIntentId || null,
                      attachmentUrl: supAttachmentUrl,
                    });
                    setBusyKey('');
                    if (!res.ok) {
                      notify(res.error || 'تعذر إرسال تذكرة الدعم');
                      return;
                    }
                    setSupSubject('');
                    setSupBody('');
                    setSupAttachmentUrl('');
                    setSupCampaignId('');
                    setSupPaymentIntentId('');
                    notify(
                      isAr
                        ? `تم فتح تذكرة الدعم (${res.ticketCode || ''}) وإرسالها لفريق الإدارة بنجاح.`
                        : `Support ticket (${res.ticketCode || ''}) submitted to Admin Support.`
                    );
                    const refreshed = await fetchUserSupportTicketsCloud(account.id);
                    setSupportTickets(refreshed);
                    if (res.ticketId) setSelectedTicketId(res.ticketId);
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 16, display: 'block' }}>
                      {isAr ? 'فتح تذكرة دعم إعلاني جديدة' : 'Submit New Ads Support Ticket'}
                    </strong>
                    <span style={{ fontSize: 12, color: 'var(--ads-text-sub)' }}>
                      {isAr
                        ? 'أرسل استفسارك بخصوص حملة إعلانية، عملية دفع أو شحن رصيد، مراجعة سياسات، أو Pixel ليصلك الرد الرسمي هنا مباشرة مع إشعار فوري.'
                        : 'Get direct help on ad campaigns, payments/top-ups, policy reviews, or Pixel tracking directly from Egygram Support.'}
                    </span>
                  </div>

                  <div className="form-grid-2">
                    <div className="form-field">
                      <label>{isAr ? 'تصنيف الاستفسار' : 'Inquiry Category'}</label>
                      <select
                        className="form-input"
                        value={supCategory}
                        onChange={(e) => setSupCategory(e.target.value as SupportTicketCategory)}
                      >
                        <option value="ad_campaign">
                          {isAr ? 'استفسار بخصوص حملة أو إعلان' : 'Campaign or Ad Delivery'}
                        </option>
                        <option value="billing_payment">
                          {isAr ? 'استفسار دفع أو شحن رصيد أو فاتورة' : 'Billing, Payment & Invoices'}
                        </option>
                        <option value="policy_account">
                          {isAr ? 'مراجعة سياسات أو حالة الحساب الإعلاني' : 'Ad Policy Review & Account Status'}
                        </option>
                        <option value="pixel_technical">
                          {isAr ? 'بكسل التتبع (Pixel) أو مشكلة تقنية' : 'Egygram Pixel & Technical Issue'}
                        </option>
                        <option value="general">
                          {isAr ? 'استفسار عام أو طلب شراكة / وكالة' : 'General Inquiry / Agency Partnership'}
                        </option>
                      </select>
                    </div>

                    <div className="form-field">
                      <label>{isAr ? 'مستوى الأولوية' : 'Priority Level'}</label>
                      <select
                        className="form-input"
                        value={supPriority}
                        onChange={(e) => setSupPriority(e.target.value as SupportTicketPriority)}
                      >
                        <option value="normal">{isAr ? 'عادية — استفسار عام' : 'Normal'}</option>
                        <option value="high">{isAr ? 'مرتفعة — تؤثر على حملة' : 'High'}</option>
                        <option value="urgent">
                          {isAr ? 'عاجلة — مشكلة دفع أو توقف حساب' : 'Urgent — Billing / Account Blocker'}
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="form-field">
                      <label>{isAr ? 'ربط بحملة إعلانية (اختياري)' : 'Related Campaign (Optional)'}</label>
                      <select
                        className="form-input"
                        value={supCampaignId}
                        onChange={(e) => setSupCampaignId(e.target.value)}
                      >
                        <option value="">{isAr ? '— بدون تحديد حملة —' : '— None —'}</option>
                        {campaigns.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title} ({statusLabel(c.status, isAr)})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-field">
                      <label>{isAr ? 'ربط بعملية دفع / شحن (اختياري)' : 'Related Payment (Optional)'}</label>
                      <select
                        className="form-input"
                        value={supPaymentIntentId}
                        onChange={(e) => setSupPaymentIntentId(e.target.value)}
                      >
                        <option value="">{isAr ? '— بدون تحديد دفعة —' : '— None —'}</option>
                        {paymentIntents.map((pi) => (
                          <option key={pi.id} value={pi.id}>
                            {formatMoneyMinor(pi.amountCents, pi.currency)} · {pi.provider} ({pi.status})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-field">
                    <label>{isAr ? 'عنوان التذكرة' : 'Subject'}</label>
                    <input
                      className="form-input"
                      required
                      minLength={4}
                      maxLength={180}
                      value={supSubject}
                      onChange={(e) => setSupSubject(e.target.value)}
                      placeholder={
                        isAr
                          ? 'مثال: استفسار عن مراجعة حملة أو تأكيد دفعة محفظة إلكترونية'
                          : 'e.g. Question about campaign approval or wallet top-up'
                      }
                    />
                  </div>

                  <div className="form-field">
                    <label>{isAr ? 'تفاصيل الاستفسار أو المشكلة' : 'Detailed Description'}</label>
                    <textarea
                      className="form-input"
                      rows={4}
                      required
                      minLength={6}
                      maxLength={3800}
                      value={supBody}
                      onChange={(e) => setSupBody(e.target.value)}
                      placeholder={
                        isAr
                          ? 'اكتب كل التفاصيل أو رقم المرجع حتى يتمكن فريق دعم إيجي غرام من مساعدتك بأسرع وقت...'
                          : 'Describe your inquiry or issue in detail so our support team can resolve it quickly...'
                      }
                    />
                  </div>

                  {onUploadCreative && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <label className="eg-ads-btn" style={{ cursor: 'pointer' }}>
                        <UploadIcon size={14} />
                        <span>
                          {busyKey === 'sup-upload'
                            ? isAr
                              ? 'جاري رفع المرفق...'
                              : 'Uploading...'
                            : isAr
                              ? 'إرفاق لقطة شاشة أو إيصال (اختياري)'
                              : 'Attach Screenshot / Receipt'}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          style={{ display: 'none' }}
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setBusyKey('sup-upload');
                            const url = await onUploadCreative(f);
                            setBusyKey('');
                            if (url) {
                              setSupAttachmentUrl(url);
                              notify(isAr ? 'تم إرفاق الصورة بالتذكرة.' : 'Screenshot attached.');
                            }
                          }}
                        />
                      </label>
                      {supAttachmentUrl && (
                        <span style={{ fontSize: 12, color: '#22C55E' }}>
                          {isAr ? '✓ تم إرفاق صورة' : '✓ Image attached'}{' '}
                          <button
                            type="button"
                            className="eg-ads-btn"
                            style={{ padding: '2px 6px', fontSize: 11 }}
                            onClick={() => setSupAttachmentUrl('')}
                          >
                            {isAr ? 'إزالة' : 'Remove'}
                          </button>
                        </span>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="eg-ads-btn is-publish"
                    disabled={busyKey === 'create-ticket'}
                  >
                    <MessagesIcon size={15} />
                    <span>
                      {busyKey === 'create-ticket'
                        ? isAr
                          ? 'جاري إرسال التذكرة...'
                          : 'Submitting Ticket...'
                        : isAr
                          ? 'إرسال تذكرة الدعم لفريق الإدارة'
                          : 'Submit Support Ticket'}
                    </span>
                  </button>
                </form>

                {/* Ticket List & Interactive Conversation Thread */}
                <div className="eg-ads-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 16 }}>
                      {isAr
                        ? `تذاكر الدعم والردود (${supportTickets.length})`
                        : `Your Support Tickets (${supportTickets.length})`}
                    </strong>
                    <button
                      type="button"
                      className="eg-ads-btn"
                      onClick={async () => {
                        const refreshed = await fetchUserSupportTicketsCloud(account.id);
                        setSupportTickets(refreshed);
                      }}
                    >
                      <RefreshIcon size={13} />
                      <span>{isAr ? 'تحديث' : 'Refresh'}</span>
                    </button>
                  </div>

                  {supportTickets.length === 0 ? (
                    <div
                      style={{
                        padding: 24,
                        textAlign: 'center',
                        color: 'var(--ads-text-sub)',
                        fontSize: 13,
                        border: '1px dashed var(--ads-border)',
                        borderRadius: 10,
                      }}
                    >
                      {isAr
                        ? 'لا توجد تذاكر دعم مفتوحة لهذا الحساب الإعلاني حالياً. يمكنك إرسال أي استفسار من النموذج المجاور وسنرد عليك هنا مباشرة.'
                        : 'No support tickets yet for this Ad Account. Submit any inquiry using the form and track replies right here.'}
                    </div>
                  ) : (
                    <>
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                          maxHeight: 240,
                          overflowY: 'auto',
                        }}
                      >
                        {supportTickets.map((tck) => {
                          const isSelected =
                            (selectedTicketId || supportTickets[0]?.id) === tck.id;
                          const statusBadgeClass =
                            tck.status === 'answered'
                              ? 'st-active'
                              : tck.status === 'open' || tck.status === 'in_progress'
                                ? 'st-pending_review'
                                : 'st-draft';
                          const statusAr =
                            tck.status === 'open'
                              ? 'مفتوحة — بانتظار الدعم'
                              : tck.status === 'in_progress'
                                ? 'قيد المراجعة'
                                : tck.status === 'answered'
                                  ? 'تم الرد من الإدارة'
                                  : 'تم الحل';
                          return (
                            <button
                              key={tck.id}
                              type="button"
                              className="eg-ads-card-tile"
                              style={{
                                textAlign: 'start',
                                cursor: 'pointer',
                                borderColor: isSelected
                                  ? '#3B82F6'
                                  : tck.unreadByUser
                                    ? '#22C55E'
                                    : undefined,
                                background: isSelected
                                  ? 'rgba(59, 130, 246, 0.12)'
                                  : undefined,
                              }}
                              onClick={() => {
                                setSelectedTicketId(tck.id);
                                if (tck.unreadByUser) {
                                  void markSupportTicketReadCloud(tck.id);
                                  setSupportTickets((prev) =>
                                    prev.map((x) =>
                                      x.id === tck.id ? { ...x, unreadByUser: false } : x
                                    )
                                  );
                                }
                              }}
                            >
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                  <strong dir="ltr" style={{ fontSize: 12, color: '#60A5FA' }}>
                                    {tck.ticketCode}
                                  </strong>
                                  {tck.unreadByUser && (
                                    <span
                                      className="eg-ads-status-pill st-active"
                                      style={{ fontSize: 10.5 }}
                                    >
                                      {isAr ? 'رد جديد ●' : 'New Reply ●'}
                                    </span>
                                  )}
                                  {tck.priority === 'urgent' && (
                                    <span
                                      className="eg-ads-status-pill st-rejected"
                                      style={{ fontSize: 10.5 }}
                                    >
                                      {isAr ? 'عاجلة' : 'Urgent'}
                                    </span>
                                  )}
                                </div>
                                <div
                                  style={{
                                    fontWeight: 700,
                                    fontSize: 13.5,
                                    marginTop: 3,
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {tck.subject}
                                </div>
                                <div style={{ fontSize: 11.5, color: 'var(--ads-text-sub)', marginTop: 2 }}>
                                  {tck.lastMessageAt} · {tck.messagesCount}{' '}
                                  {isAr ? 'رسائل' : 'msgs'}
                                </div>
                              </div>
                              <span className={`eg-ads-status-pill ${statusBadgeClass}`}>
                                {isAr ? statusAr : tck.status}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Active Ticket Thread View */}
                      {(() => {
                        const activeTicket =
                          supportTickets.find((t) => t.id === selectedTicketId) ||
                          supportTickets[0];
                        if (!activeTicket) return null;

                        const catLabelMap: Record<SupportTicketCategory, { ar: string; en: string }> = {
                          ad_campaign: { ar: 'حملات وإعلانات', en: 'Ad Campaign' },
                          billing_payment: { ar: 'دفع وفوترة', en: 'Billing & Payment' },
                          policy_account: { ar: 'سياسات وحساب إعلاني', en: 'Policy & Account' },
                          pixel_technical: { ar: 'Pixel وتقني', en: 'Pixel & Technical' },
                          general: { ar: 'استفسار عام', en: 'General Inquiry' },
                        };

                        return (
                          <div
                            style={{
                              borderTop: '1px solid var(--ads-border)',
                              paddingTop: 12,
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 10,
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'flex-start',
                                gap: 8,
                                flexWrap: 'wrap',
                              }}
                            >
                              <div>
                                <div style={{ fontSize: 12, color: 'var(--ads-text-sub)' }}>
                                  <strong dir="ltr" style={{ color: '#60A5FA' }}>
                                    {activeTicket.ticketCode}
                                  </strong>{' '}
                                  ·{' '}
                                  {isAr
                                    ? catLabelMap[activeTicket.category].ar
                                    : catLabelMap[activeTicket.category].en}
                                </div>
                                <strong style={{ fontSize: 14.5 }}>{activeTicket.subject}</strong>
                                {(activeTicket.relatedCampaignTitle ||
                                  activeTicket.relatedPaymentAmountCents > 0) && (
                                  <div
                                    style={{
                                      fontSize: 11.5,
                                      color: 'var(--ads-text-sub)',
                                      marginTop: 3,
                                    }}
                                  >
                                    {activeTicket.relatedCampaignTitle && (
                                      <span>
                                        {isAr ? 'الحملة المرتبطة: ' : 'Campaign: '}
                                        <strong>{activeTicket.relatedCampaignTitle}</strong>{' '}
                                      </span>
                                    )}
                                    {activeTicket.relatedPaymentAmountCents > 0 && (
                                      <span>
                                        {isAr ? 'الدفعة المرتبطة: ' : 'Payment: '}
                                        <strong dir="ltr">
                                          {formatMoneyMinor(
                                            activeTicket.relatedPaymentAmountCents,
                                            activeTicket.relatedPaymentCurrency
                                          )}{' '}
                                          ({activeTicket.relatedPaymentProvider} ·{' '}
                                          {activeTicket.relatedPaymentStatus})
                                        </strong>
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>

                              <button
                                type="button"
                                className="eg-ads-btn"
                                style={{ fontSize: 11.5 }}
                                disabled={busyKey === `st-${activeTicket.id}`}
                                onClick={async () => {
                                  const isResolved =
                                    activeTicket.status === 'resolved' ||
                                    activeTicket.status === 'closed';
                                  setBusyKey(`st-${activeTicket.id}`);
                                  const r = await updateSupportTicketStatusUserCloud({
                                    ticketId: activeTicket.id,
                                    action: isResolved ? 'reopen' : 'resolve',
                                  });
                                  setBusyKey('');
                                  if (!r.ok) {
                                    notify(r.error || 'Error');
                                    return;
                                  }
                                  notify(
                                    isResolved
                                      ? isAr
                                        ? 'تمت إعادة فتح التذكرة.'
                                        : 'Ticket reopened.'
                                      : isAr
                                        ? 'تم إغلاق التذكرة كمحلولة. شكراً لتواصلك معنا!'
                                        : 'Ticket marked as resolved.'
                                  );
                                  const refreshed = await fetchUserSupportTicketsCloud(account.id);
                                  setSupportTickets(refreshed);
                                }}
                              >
                                {activeTicket.status === 'resolved' ||
                                activeTicket.status === 'closed'
                                  ? isAr
                                    ? 'إعادة فتح التذكرة'
                                    : 'Reopen Ticket'
                                  : isAr
                                    ? 'تم الحل — إغلاق التذكرة'
                                    : 'Mark Resolved'}
                              </button>
                            </div>

                            {/* Thread Messages */}
                            <div
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 8,
                                maxHeight: 300,
                                overflowY: 'auto',
                                padding: 10,
                                borderRadius: 10,
                                background: 'rgba(15, 23, 42, 0.55)',
                                border: '1px solid var(--ads-border)',
                              }}
                            >
                              {activeTicket.messages.map((m) => {
                                const isAdminMsg = m.senderRole === 'admin';
                                return (
                                  <div
                                    key={m.id}
                                    style={{
                                      padding: '10px 12px',
                                      borderRadius: 10,
                                      background: isAdminMsg
                                        ? 'rgba(37, 99, 235, 0.16)'
                                        : 'rgba(255, 255, 255, 0.04)',
                                      border: isAdminMsg
                                        ? '1px solid rgba(59, 130, 246, 0.45)'
                                        : '1px solid var(--ads-border)',
                                    }}
                                  >
                                    <div
                                      style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        gap: 8,
                                        marginBottom: 4,
                                      }}
                                    >
                                      <strong
                                        style={{
                                          fontSize: 12.5,
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: 5,
                                          color: isAdminMsg ? '#93C5FD' : undefined,
                                        }}
                                      >
                                        <span>
                                          {isAdminMsg
                                            ? isAr
                                              ? 'فريق دعم إيجي غرام الرسمي'
                                              : 'Egygram Official Support'
                                            : m.senderName}
                                        </span>
                                        {isAdminMsg && <VerifiedBadge size={13} />}
                                      </strong>
                                      <span style={{ fontSize: 11, color: 'var(--ads-text-sub)' }}>
                                        {m.createdAt}
                                      </span>
                                    </div>
                                    <div
                                      style={{
                                        fontSize: 13,
                                        lineHeight: 1.6,
                                        whiteSpace: 'pre-wrap',
                                      }}
                                    >
                                      {m.body}
                                    </div>
                                    {m.attachmentUrl && (
                                      <a
                                        href={m.attachmentUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{
                                          display: 'inline-block',
                                          marginTop: 6,
                                          fontSize: 12,
                                          color: '#60A5FA',
                                        }}
                                      >
                                        {isAr ? 'فتح المرفق / الصورة ↗' : 'View Attachment ↗'}
                                      </a>
                                    )}
                                  </div>
                                );
                              })}
                            </div>

                            {/* Follow-up Reply Box */}
                            <form
                              style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
                              onSubmit={async (e) => {
                                e.preventDefault();
                                if (!supReplyBody.trim()) return;
                                setBusyKey(`reply-${activeTicket.id}`);
                                const r = await replySupportTicketUserCloud({
                                  ticketId: activeTicket.id,
                                  body: supReplyBody,
                                  attachmentUrl: supReplyAttachmentUrl,
                                });
                                setBusyKey('');
                                if (!r.ok) {
                                  notify(r.error || 'تعذر إرسال الرد');
                                  return;
                                }
                                setSupReplyBody('');
                                setSupReplyAttachmentUrl('');
                                notify(
                                  isAr
                                    ? 'تم إرسال ردك إلى فريق دعم إيجي غرام.'
                                    : 'Reply sent to Egygram Support.'
                                );
                                const refreshed = await fetchUserSupportTicketsCloud(account.id);
                                setSupportTickets(refreshed);
                              }}
                            >
                              <textarea
                                className="form-input"
                                rows={2}
                                value={supReplyBody}
                                onChange={(e) => setSupReplyBody(e.target.value)}
                                placeholder={
                                  isAr
                                    ? 'اكتب رداً أو توضيحاً إضافياً على هذه التذكرة...'
                                    : 'Write a follow-up reply on this ticket...'
                                }
                              />
                              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                                {onUploadCreative ? (
                                  <label className="eg-ads-btn" style={{ cursor: 'pointer', fontSize: 12 }}>
                                    <UploadIcon size={13} />
                                    <span>
                                      {supReplyAttachmentUrl
                                        ? isAr
                                          ? '✓ مرفق جاهز'
                                          : '✓ Attached'
                                        : isAr
                                          ? 'إرفاق صورة'
                                          : 'Attach Image'}
                                    </span>
                                    <input
                                      type="file"
                                      accept="image/jpeg,image/png,image/webp"
                                      style={{ display: 'none' }}
                                      onChange={async (e) => {
                                        const f = e.target.files?.[0];
                                        if (!f) return;
                                        const url = await onUploadCreative(f);
                                        if (url) setSupReplyAttachmentUrl(url);
                                      }}
                                    />
                                  </label>
                                ) : (
                                  <span />
                                )}
                                <button
                                  type="submit"
                                  className="eg-ads-btn is-publish"
                                  disabled={
                                    busyKey === `reply-${activeTicket.id}` || !supReplyBody.trim()
                                  }
                                >
                                  <span>{isAr ? 'إرسال الرد' : 'Send Reply'}</span>
                                </button>
                              </div>
                            </form>
                          </div>
                        );
                      })()}
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      {/* ====================================================================
          3-TIER CAMPAIGN -> AD SET -> AD SLIDE-OVER DRAWER
         ==================================================================== */}
      {drawerOpen && account && (
        <div className="eg-ads-drawer-backdrop" onClick={() => setDrawerOpen(false)}>
          <div
            className="eg-ads-drawer"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="eg-ads-drawer-head">
              <div>
                <strong style={{ fontSize: 16 }}>
                  {editCampaignId
                    ? isAr
                      ? 'تعديل الحملة الإعلانية وإعادة المراجعة'
                      : 'Edit Campaign Hierarchy'
                    : isAr
                      ? 'إنشاء حملة إعلانية جديدة (Campaign -> Ad Set -> Ad)'
                      : 'Create New Campaign Hierarchy'}
                </strong>
                <div style={{ fontSize: 12, color: 'var(--ads-text-sub)' }}>
                  {isAr ? 'الرصيد المتاح حالياً:' : 'Available Wallet Balance:'}{' '}
                  <strong dir="ltr" style={{ color: '#4ADE80' }}>
                    {formatMoneyMinor(account.adBalanceCents, currency)}
                  </strong>
                </div>
              </div>
              <button type="button" className="eg-ads-btn" onClick={() => setDrawerOpen(false)}>
                <CloseIcon size={16} />
              </button>
            </div>

            <div className="eg-ads-drawer-grid">
              {/* Left/Right Hierarchy Stepper */}
              <div className="eg-ads-drawer-tree">
                <button
                  type="button"
                  className={`eg-ads-tree-step ${drawerStep === 1 ? 'is-active' : ''}`}
                  onClick={() => setDrawerStep(1)}
                >
                  <strong style={{ fontSize: 13 }}>
                    {isAr ? '1. الحملة والميزانية' : '1. Campaign & Budget'}
                  </strong>
                  <span style={{ fontSize: 11 }}>{draftTitle || (isAr ? 'حملة جديدة' : 'Untitled')}</span>
                </button>
                <button
                  type="button"
                  className={`eg-ads-tree-step ${drawerStep === 2 ? 'is-active' : ''}`}
                  onClick={() => setDrawerStep(2)}
                >
                  <strong style={{ fontSize: 13 }}>
                    {isAr ? '2. المجموعة والاستهداف' : '2. Ad Set & Targeting'}
                  </strong>
                  <span style={{ fontSize: 11 }}>{draftAdSetName}</span>
                </button>
                <button
                  type="button"
                  className={`eg-ads-tree-step ${drawerStep === 3 ? 'is-active' : ''}`}
                  onClick={() => setDrawerStep(3)}
                >
                  <strong style={{ fontSize: 13 }}>
                    {isAr ? '3. التصميم والوجهة' : '3. Ad Creative & URL'}
                  </strong>
                  <span style={{ fontSize: 11 }}>{draftAdName}</span>
                </button>
              </div>

              {/* Center Form */}
              <div className="eg-ads-drawer-form">
                {drawerStep === 1 && (
                  <>
                    <div className="form-grid-2">
                      <div className="form-field">
                        <label>{isAr ? 'الهوية المُعلِنة (حساب أو صفحة)' : 'Advertiser Identity'}</label>
                        <select
                          className="form-input"
                          value={draftIdentityId}
                          onChange={(e) => setDraftIdentityId(e.target.value)}
                        >
                          {identities.map((idn) => (
                            <option key={idn.id} value={idn.id}>
                              {idn.name} (@{idn.handle}) — {idn.kind === 'page' ? 'Page' : 'Profile'}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="form-field">
                        <label>{isAr ? 'اسم الحملة الإعلانية' : 'Campaign Name'}</label>
                        <input
                          className="form-input"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          placeholder={isAr ? 'مثال: حملة عروض الصيف 2026' : 'e.g. Summer 2026 Launch'}
                        />
                      </div>
                    </div>

                    <div className="form-field">
                      <label>{isAr ? 'هدف الحملة (Campaign Objective)' : 'Campaign Objective'}</label>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 8 }}>
                        {OBJECTIVES.map((obj) => (
                          <button
                            key={obj.id}
                            type="button"
                            className={`eg-ads-step-card ${draftGoal === obj.id ? 'is-done' : ''}`}
                            style={{ cursor: 'pointer', textAlign: 'start' }}
                            onClick={() => {
                              setDraftGoal(obj.id);
                              setDraftCta(isAr ? obj.ctaAr : obj.ctaEn);
                            }}
                          >
                            <strong style={{ fontSize: 13 }}>{isAr ? obj.ar : obj.en}</strong>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="form-grid-2">
                      <div className="form-field">
                        <label>{isAr ? 'نوع الميزانية' : 'Budget Type'}</label>
                        <select
                          className="form-input"
                          value={draftBudgetType}
                          onChange={(e) => setDraftBudgetType(e.target.value as 'daily' | 'lifetime')}
                        >
                          <option value="lifetime">{isAr ? 'ميزانية إجمالية للحملة (Lifetime)' : 'Lifetime Budget'}</option>
                          <option value="daily">{isAr ? 'ميزانية يومية (Daily Paced)' : 'Daily Budget'}</option>
                        </select>
                      </div>
                      <div className="form-field">
                        <label>{isAr ? `قيمة الميزانية (${currency})` : `Budget Amount (${currency})`}</label>
                        <input
                          type="number"
                          min={10}
                          dir="ltr"
                          className="form-input tabular-nums"
                          value={draftBudgetMajor}
                          onChange={(e) => setDraftBudgetMajor(e.target.value)}
                        />
                      </div>
                    </div>

                    <div className="form-grid-2">
                      <div className="form-field">
                        <label>{isAr ? 'تاريخ البداية' : 'Start Schedule'}</label>
                        <input
                          type="datetime-local"
                          dir="ltr"
                          className="form-input"
                          value={draftStartAt}
                          onChange={(e) => setDraftStartAt(e.target.value)}
                        />
                      </div>
                      <div className="form-field">
                        <label>{isAr ? 'تاريخ النهاية (اختياري)' : 'End Schedule (Optional)'}</label>
                        <input
                          type="datetime-local"
                          dir="ltr"
                          className="form-input"
                          value={draftEndAt}
                          onChange={(e) => setDraftEndAt(e.target.value)}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button type="button" className="eg-ads-btn is-publish" onClick={() => setDrawerStep(2)}>
                        {isAr ? 'التالي: الجمهور والمواضع ->' : 'Next: Ad Set & Targeting ->'}
                      </button>
                    </div>
                  </>
                )}

                {drawerStep === 2 && (
                  <>
                    <div className="form-grid-2">
                      <div className="form-field">
                        <label>{isAr ? 'اسم المجموعة الإعلانية' : 'Ad Set Name'}</label>
                        <input
                          className="form-input"
                          value={draftAdSetName}
                          onChange={(e) => setDraftAdSetName(e.target.value)}
                        />
                      </div>
                      <div className="form-field">
                        <label>{isAr ? 'استخدام جمهور محفوظ (اختياري)' : 'Saved Audience (Optional)'}</label>
                        <select
                          className="form-input"
                          value={draftAudienceId}
                          onChange={(e) => {
                            const id = e.target.value;
                            setDraftAudienceId(id);
                            const found = audiences.find((a) => a.id === id);
                            if (found) {
                              setDraftCountries(found.countries);
                              setDraftCities(found.cities);
                              setDraftExcludedCountries(found.excludedCountries);
                              setDraftAgeMin(found.ageMin);
                              setDraftAgeMax(found.ageMax);
                              setDraftGender(found.gender);
                            }
                          }}
                        >
                          <option value="">{isAr ? '— تخصيص يدوي —' : '— Custom Manual —'}</option>
                          {audiences.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="form-field">
                      <label>{isAr ? 'الدول المستهدفة' : 'Target Countries'}</label>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {COUNTRIES.map((c) => {
                          const on = draftCountries.includes(c.code);
                          return (
                            <button
                              key={c.code}
                              type="button"
                              className={`eg-ads-filter-chip ${on ? 'is-active' : ''}`}
                              onClick={() =>
                                setDraftCountries((prev) =>
                                  on ? prev.filter((x) => x !== c.code) : [...prev, c.code]
                                )
                              }
                            >
                              {isAr ? c.ar : c.en}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="form-field">
                      <label>{isAr ? 'المحافظات والمدن (اتركها فارغة لكل مدن الدولة)' : 'Cities / Governorates (Optional)'}</label>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {EGYPT_GOVERNORATES.map((city) => {
                          const on = draftCities.includes(city);
                          return (
                            <button
                              key={city}
                              type="button"
                              className={`eg-ads-filter-chip ${on ? 'is-active' : ''}`}
                              onClick={() =>
                                setDraftCities((prev) =>
                                  on ? prev.filter((x) => x !== city) : [...prev, city]
                                )
                              }
                            >
                              {city}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="form-grid-2">
                      <div className="form-field">
                        <label>{isAr ? 'العمر (18 إلى 65)' : 'Age Range (18..65)'}</label>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <input
                            type="number"
                            min={18}
                            max={65}
                            dir="ltr"
                            className="form-input tabular-nums"
                            value={draftAgeMin}
                            onChange={(e) => setDraftAgeMin(Math.max(18, Number(e.target.value) || 18))}
                          />
                          <input
                            type="number"
                            min={18}
                            max={65}
                            dir="ltr"
                            className="form-input tabular-nums"
                            value={draftAgeMax}
                            onChange={(e) => setDraftAgeMax(Math.max(draftAgeMin, Number(e.target.value) || 55))}
                          />
                        </div>
                      </div>
                      <div className="form-field">
                        <label>{isAr ? 'الجنس' : 'Gender'}</label>
                        <select
                          className="form-input"
                          value={draftGender}
                          onChange={(e) => setDraftGender(e.target.value as 'all' | 'male' | 'female')}
                        >
                          <option value="all">{isAr ? 'الجميع' : 'All'}</option>
                          <option value="male">{isAr ? 'رجال' : 'Male'}</option>
                          <option value="female">{isAr ? 'نساء' : 'Female'}</option>
                        </select>
                      </div>
                    </div>

                    <div className="form-field">
                      <label>{isAr ? 'مواضع العرض داخل إيجي غرام' : 'Ad Placements'}</label>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {PLACEMENTS.map((pl) => {
                          const on = draftPlacements.includes(pl.id);
                          return (
                            <button
                              key={pl.id}
                              type="button"
                              className={`eg-ads-filter-chip ${on ? 'is-active' : ''}`}
                              onClick={() =>
                                setDraftPlacements((prev) =>
                                  on ? prev.filter((x) => x !== pl.id) : [...prev, pl.id]
                                )
                              }
                            >
                              {isAr ? pl.ar : pl.en}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="form-grid-2">
                      <div className="form-field">
                        <label>{isAr ? 'أنواع الأجهزة' : 'Devices'}</label>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {DEVICES.map((dv) => {
                            const on = draftDevices.includes(dv.id);
                            return (
                              <button
                                key={dv.id}
                                type="button"
                                className={`eg-ads-filter-chip ${on ? 'is-active' : ''}`}
                                onClick={() =>
                                  setDraftDevices((prev) =>
                                    on ? prev.filter((x) => x !== dv.id) : [...prev, dv.id]
                                  )
                                }
                              >
                                {isAr ? dv.ar : dv.en}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="form-field">
                        <label>{isAr ? 'سقف تكرار العرض لكل مستخدم (Frequency Cap)' : 'Frequency Cap (Impressions / Hours)'}</label>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <input
                            type="number"
                            min={1}
                            max={50}
                            dir="ltr"
                            className="form-input tabular-nums"
                            value={draftFreqCount}
                            onChange={(e) => setDraftFreqCount(Math.max(1, Number(e.target.value) || 3))}
                          />
                          <input
                            type="number"
                            min={1}
                            max={168}
                            dir="ltr"
                            className="form-input tabular-nums"
                            value={draftFreqHours}
                            onChange={(e) => setDraftFreqHours(Math.max(1, Number(e.target.value) || 24))}
                          />
                        </div>
                      </div>
                    </div>

                    {audiences.length > 0 && (
                      <div className="form-field">
                        <label>{isAr ? 'استثناء جماهير محفوظة (Excluded Audiences)' : 'Exclude Saved Audiences'}</label>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {audiences
                            .filter((a) => a.id !== draftAudienceId)
                            .map((a) => {
                              const excl = draftExcludedAudienceIds.includes(a.id);
                              return (
                                <button
                                  key={a.id}
                                  type="button"
                                  className={`eg-ads-filter-chip ${excl ? 'is-active' : ''}`}
                                  onClick={() =>
                                    setDraftExcludedAudienceIds((prev) =>
                                      excl ? prev.filter((x) => x !== a.id) : [...prev, a.id]
                                    )
                                  }
                                >
                                  {a.name}
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <button type="button" className="eg-ads-btn" onClick={() => setDrawerStep(1)}>
                        {isAr ? 'السابق' : 'Back'}
                      </button>
                      <button type="button" className="eg-ads-btn is-publish" onClick={() => setDrawerStep(3)}>
                        {isAr ? 'التالي: الإعلان والوسائط ->' : 'Next: Ad Creative ->'}
                      </button>
                    </div>
                  </>
                )}

                {drawerStep === 3 && (
                  <>
                    <div className="form-grid-2">
                      <div className="form-field">
                        <label>{isAr ? 'اسم الإعلان' : 'Ad Name'}</label>
                        <input
                          className="form-input"
                          value={draftAdName}
                          onChange={(e) => setDraftAdName(e.target.value)}
                        />
                      </div>
                      <div className="form-field">
                        <label>{isAr ? 'ربط Egygram Pixel للتحويلات' : 'Conversion Pixel'}</label>
                        <select
                          className="form-input"
                          value={draftPixelId}
                          onChange={(e) => setDraftPixelId(e.target.value)}
                        >
                          <option value="">{isAr ? '— بدون بكسل —' : '— None —'}</option>
                          {pixels.map((px) => (
                            <option key={px.id} value={px.id}>
                              {px.name} ({px.pixelCode})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {existingPosts.filter((p) => p.kind !== 'ad').length > 0 && (
                      <div className="form-field">
                        <label>{isAr ? 'استخدام منشور موجود من حسابك (اختياري)' : 'Boost Existing Organic Post (Optional)'}</label>
                        <select
                          className="form-input"
                          value={draftExistingPostId}
                          onChange={(e) => {
                            const pid = e.target.value;
                            setDraftExistingPostId(pid);
                            const found = existingPosts.find((p) => p.id === pid);
                            if (found) {
                              setDraftPrimaryText(found.text);
                              if (found.image) setDraftMediaUrl(found.image);
                            }
                          }}
                        >
                          <option value="">{isAr ? '— إنشاء تصميم إعلاني جديد —' : '— Create New Ad Creative —'}</option>
                          {existingPosts
                            .filter((p) => p.kind !== 'ad' && p.isCloud)
                            .slice(0, 15)
                            .map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.text.slice(0, 55)}
                              </option>
                            ))}
                        </select>
                      </div>
                    )}

                    <div className="form-field">
                      <label>{isAr ? 'صيغة الإعلان' : 'Ad Format'}</label>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {(
                          [
                            ['single_image', isAr ? 'صورة مفردة' : 'Single Image'],
                            ['video', isAr ? 'فيديو' : 'Video'],
                            ['carousel', isAr ? 'كاروسيل متعدد البطاقات' : 'Carousel'],
                          ] as const
                        ).map(([fmt, lbl]) => (
                          <button
                            key={fmt}
                            type="button"
                            className={`eg-ads-filter-chip ${draftFormat === fmt ? 'is-active' : ''}`}
                            onClick={() => setDraftFormat(fmt)}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="form-field">
                      <label>{isAr ? 'النص الأساسي للإعلان' : 'Primary Ad Text'}</label>
                      <textarea
                        className="form-input"
                        rows={3}
                        value={draftPrimaryText}
                        onChange={(e) => setDraftPrimaryText(e.target.value)}
                        placeholder={isAr ? 'اكتب رسالة واضحة وجذابة لعملائك...' : 'Write clear, compelling ad copy...'}
                      />
                    </div>

                    <div className="form-grid-2">
                      <div className="form-field">
                        <label>{isAr ? 'العنوان البارز (Headline)' : 'Headline'}</label>
                        <input
                          className="form-input"
                          value={draftHeadline}
                          onChange={(e) => setDraftHeadline(e.target.value)}
                        />
                      </div>
                      <div className="form-field">
                        <label>{isAr ? 'زر الإجراء (CTA)' : 'Call to Action'}</label>
                        <input
                          className="form-input"
                          value={draftCta}
                          onChange={(e) => setDraftCta(e.target.value)}
                        />
                      </div>
                    </div>

                    {draftFormat !== 'carousel' ? (
                      <div className="form-field">
                        <label>{isAr ? 'رابط الصورة أو الفيديو (أو ارفع ملفاً)' : 'Creative Media URL or Upload'}</label>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <input
                            className="form-input"
                            style={{ flex: 1 }}
                            dir="ltr"
                            value={draftMediaUrl}
                            onChange={(e) => setDraftMediaUrl(e.target.value)}
                            placeholder="https://..."
                          />
                          <label className="eg-ads-btn" style={{ cursor: 'pointer' }}>
                            <UploadIcon size={14} />
                            <span>{uploadingMedia ? '...' : isAr ? 'رفع ملف' : 'Upload'}</span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
                              style={{ display: 'none' }}
                              onChange={(e) => void handleCreativeFileSelect(e)}
                            />
                          </label>
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <strong style={{ fontSize: 12.5 }}>
                          {isAr ? 'بطاقات الكاروسيل' : 'Carousel Cards'}
                        </strong>
                        {draftCarouselCards.map((card, idx) => (
                          <div key={idx} className="form-grid-2">
                            <input
                              className="form-input"
                              placeholder={`${isAr ? 'عنوان البطاقة' : 'Card Headline'} #${idx + 1}`}
                              value={card.headline}
                              onChange={(e) =>
                                setDraftCarouselCards((prev) =>
                                  prev.map((c, i) => (i === idx ? { ...c, headline: e.target.value } : c))
                                )
                              }
                            />
                            <input
                              className="form-input"
                              dir="ltr"
                              placeholder="https://... image URL"
                              value={card.imageUrl}
                              onChange={(e) =>
                                setDraftCarouselCards((prev) =>
                                  prev.map((c, i) => (i === idx ? { ...c, imageUrl: e.target.value } : c))
                                )
                              }
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="form-grid-2">
                      <div className="form-field">
                        <label>
                          {isAr ? 'رابط الوجهة الآمن (https://)' : 'Destination URL (https://)'}{' '}
                          <span style={{ color: isValidHttpsDest ? '#4ADE80' : '#F87171' }}>
                            {isValidHttpsDest ? '✓' : '✗'}
                          </span>
                        </label>
                        <input
                          className="form-input"
                          dir="ltr"
                          value={draftDestUrl}
                          onChange={(e) => setDraftDestUrl(e.target.value)}
                          placeholder="https://store.example.com/offer"
                        />
                      </div>
                      <div className="form-field">
                        <label>{isAr ? 'النطاق المعروض' : 'Display Domain'}</label>
                        <input
                          className="form-input"
                          dir="ltr"
                          value={draftBrandDomain}
                          onChange={(e) => setDraftBrandDomain(e.target.value)}
                          placeholder="store.example.com"
                        />
                      </div>
                    </div>

                    {draftGoal === 'leads' && (
                      <div className="form-field">
                        <label>{isAr ? 'عنوان نموذج جمع العملاء الفوري' : 'Instant Lead Form Headline'}</label>
                        <input
                          className="form-input"
                          value={draftLeadFormTitle}
                          onChange={(e) => setDraftLeadFormTitle(e.target.value)}
                        />
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Right/Left Real Audience Estimate + Multi-Placement Preview */}
              <div className="eg-ads-drawer-preview">
                <div className="eg-ads-step-card">
                  <strong style={{ fontSize: 13 }}>
                    {isAr ? 'تقدير الجمهور المؤهل من قاعدة البيانات' : 'Live Database Audience Estimate'}
                  </strong>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#60A5FA' }} className="tabular-nums">
                    {(audienceEstimate?.eligibleProfiles ?? 0).toLocaleString('en-US')}{' '}
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ads-text-sub)' }}>
                      {isAr ? 'حساب نشط مطابق' : 'matching profiles'}
                    </span>
                  </div>
                  <span style={{ fontSize: 11.5, color: 'var(--ads-text-sub)' }}>
                    {isAr ? 'إجمالي المنصة:' : 'Total active profiles:'}{' '}
                    {(audienceEstimate?.totalPlatformProfiles ?? 0).toLocaleString('en-US')} ·{' '}
                    {isAr ? 'موافقون على التخصيص:' : 'Consented personalized:'}{' '}
                    {(audienceEstimate?.consentingPersonalizedProfiles ?? 0).toLocaleString('en-US')}
                  </span>
                </div>

                {/* Multi-Placement Live Preview */}
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  {(
                    [
                      ['feed', 'Feed'],
                      ['stories', 'Stories'],
                      ['reels', 'Clips'],
                      ['channels', 'Channel'],
                    ] as const
                  ).map(([pm, lbl]) => (
                    <button
                      key={pm}
                      type="button"
                      className={`eg-ads-filter-chip ${previewPlacement === pm ? 'is-active' : ''}`}
                      style={{ padding: '4px 8px', fontSize: 11 }}
                      onClick={() => setPreviewPlacement(pm)}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                <div
                  style={{
                    borderRadius: 12,
                    border: '1px solid var(--ads-border)',
                    background: 'var(--ads-bg-elevated)',
                    overflow: 'hidden',
                    aspectRatio: previewPlacement === 'stories' || previewPlacement === 'reels' ? '9 / 14' : undefined,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ padding: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <img
                      src={
                        (identities.find((i) => i.id === draftIdentityId) || activeIdentity).avatar ||
                        MEDIA.postDesk
                      }
                      alt=""
                      width={32}
                      height={32}
                      style={{ width: 32, height: 32, borderRadius: '50%' }}
                    />
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span>{(identities.find((i) => i.id === draftIdentityId) || activeIdentity).name}</span>
                        <VerifiedBadge size={12} />
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--ads-text-sub)' }}>
                        {isAr ? 'مُموّل' : 'Sponsored'} · {previewPlacement.toUpperCase()}
                      </div>
                    </div>
                  </div>

                  {draftPrimaryText && (
                    <div style={{ padding: '0 12px 10px', fontSize: 12.5, lineHeight: 1.5 }}>
                      {draftPrimaryText}
                    </div>
                  )}

                  {(draftMediaUrl || draftCarouselCards[0]?.imageUrl) && (
                    <img
                      src={
                        draftFormat === 'carousel'
                          ? draftCarouselCards[0]?.imageUrl || MEDIA.postDesk
                          : draftMediaUrl
                      }
                      alt="Preview"
                      style={{ width: '100%', maxHeight: 200, objectFit: 'cover' }}
                    />
                  )}

                  <div
                    style={{
                      padding: 12,
                      borderTop: '1px solid var(--ads-border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 10.5, color: 'var(--ads-text-sub)' }} dir="ltr">
                        {draftBrandDomain}
                      </div>
                      <strong style={{ fontSize: 12.5, display: 'block' }}>
                        {draftHeadline || draftTitle || (isAr ? 'عنوان الإعلان' : 'Ad Headline')}
                      </strong>
                    </div>
                    <span className="eg-ads-btn is-publish" style={{ padding: '5px 10px', fontSize: 11.5 }}>
                      {draftCta}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="eg-ads-drawer-foot">
              <span style={{ fontSize: 12, color: 'var(--ads-text-sub)' }}>
                {Number(draftBudgetMajor || 0) * 100 > account.adBalanceCents
                  ? isAr
                    ? 'تنبيه: الميزانية أكبر من الرصيد المتاح — يمكنك حفظها كمسودة الآن ثم شحن الرصيد.'
                    : 'Note: Budget exceeds available balance — you can Save as Draft now and fund wallet next.'
                  : isAr
                    ? `سيتم حجز ${formatMoneyMinor(Math.round(Number(draftBudgetMajor || 0) * 100), currency)} في الضمان عند الإرسال للمراجعة.`
                    : `${formatMoneyMinor(Math.round(Number(draftBudgetMajor || 0) * 100), currency)} will be held in escrow upon review submission.`}
              </span>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="eg-ads-btn"
                  disabled={busyKey === 'save-campaign'}
                  onClick={() => void handleSaveOrSubmitCampaign(false)}
                >
                  {isAr ? 'حفظ كمسودة (بدون حجز رصيد)' : 'Save as Draft'}
                </button>
                <button
                  type="button"
                  className="eg-ads-btn is-publish"
                  disabled={busyKey === 'save-campaign'}
                  onClick={() => void handleSaveOrSubmitCampaign(true)}
                >
                  <ShieldCheckIcon size={14} />
                  <span>
                    {busyKey === 'save-campaign'
                      ? isAr
                        ? 'جارٍ المعالجة...'
                        : 'Submitting...'
                      : isAr
                        ? 'حجز الميزانية وإرسال للمراجعة'
                        : 'Reserve Escrow & Submit for Review'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          CREATE NEW AD ACCOUNT MODAL
         ==================================================================== */}
      {newAccOpen && (
        <div className="eg-ads-modal-backdrop" onClick={() => setNewAccOpen(false)}>
          <form
            className="eg-ads-modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (newAccName.trim().length < 2) return;
              setBusyKey('new-acc');
              const res = await createNewAdAccountCloud({
                businessName: newAccName.trim(),
                countryCode: newAccCountry,
                currency: newAccCurrency,
                timezone: newAccTimezone,
                industry: newAccIndustry,
                taxId: newAccTaxId,
                acceptTerms: newAccTerms,
              });
              setBusyKey('');
              if (res.error || !res.account) {
                notify(res.error || 'Failed to create Ad Account');
                return;
              }
              setNewAccOpen(false);
              setNewAccName('');
              notify(
                isAr
                  ? `تم إنشاء الحساب الإعلاني ${res.account.accountCode} بنجاح!`
                  : `Created Ad Account ${res.account.accountCode}!`
              );
              await reloadPlatformData(res.account.id);
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 16 }}>
                {isAr ? 'إنشاء حساب إعلاني جديد' : 'Create New Ad Account'}
              </strong>
              <button type="button" className="eg-ads-btn" onClick={() => setNewAccOpen(false)}>
                <CloseIcon size={15} />
              </button>
            </div>
            <div className="form-field">
              <label>{isAr ? 'اسم النشاط التجاري' : 'Business Name'}</label>
              <input
                className="form-input"
                value={newAccName}
                onChange={(e) => setNewAccName(e.target.value)}
                placeholder={isAr ? 'مثال: شركة النيل للتجارة' : 'e.g. Nile Commerce LLC'}
                required
              />
            </div>
            <div className="form-grid-2">
              <div className="form-field">
                <label>{isAr ? 'الدولة' : 'Country'}</label>
                <select
                  className="form-input"
                  value={newAccCountry}
                  onChange={(e) => setNewAccCountry(e.target.value)}
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {isAr ? c.ar : c.en}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label>{isAr ? 'العملة' : 'Currency'}</label>
                <select
                  className="form-input"
                  value={newAccCurrency}
                  onChange={(e) => setNewAccCurrency(e.target.value as AdCurrency)}
                >
                  <option value="EGP">EGP — الجنيه المصري</option>
                  <option value="USD">USD — US Dollar</option>
                </select>
              </div>
            </div>
            <div className="form-grid-2">
              <div className="form-field">
                <label>{isAr ? 'المنطقة الزمنية' : 'Timezone'}</label>
                <select
                  className="form-input"
                  value={newAccTimezone}
                  onChange={(e) => setNewAccTimezone(e.target.value)}
                >
                  <option value="Africa/Cairo">Africa/Cairo</option>
                  <option value="Asia/Riyadh">Asia/Riyadh</option>
                  <option value="Asia/Dubai">Asia/Dubai</option>
                  <option value="UTC">UTC</option>
                </select>
              </div>
              <div className="form-field">
                <label>{isAr ? 'القطاع التجاري' : 'Industry'}</label>
                <select
                  className="form-input"
                  value={newAccIndustry}
                  onChange={(e) => setNewAccIndustry(e.target.value)}
                >
                  <option value="ecommerce">{isAr ? 'تجارة إلكترونية' : 'E-Commerce'}</option>
                  <option value="real_estate">{isAr ? 'عقارات' : 'Real Estate'}</option>
                  <option value="tech">{isAr ? 'تقنية وتطبيقات' : 'Tech & Apps'}</option>
                  <option value="retail">{isAr ? 'تجزئة ومطاعم' : 'Retail & F&B'}</option>
                  <option value="services">{isAr ? 'خدمات وشركات' : 'Services & B2B'}</option>
                  <option value="general">{isAr ? 'نشاط عام' : 'General Business'}</option>
                </select>
              </div>
              <div className="form-field">
                <label>{isAr ? 'الرقم الضريبي (اختياري)' : 'Tax ID (Optional)'}</label>
                <input
                  className="form-input"
                  dir="ltr"
                  value={newAccTaxId}
                  onChange={(e) => setNewAccTaxId(e.target.value)}
                />
              </div>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
              <input
                type="checkbox"
                checked={newAccTerms}
                onChange={(e) => setNewAccTerms(e.target.checked)}
              />
              <span>
                {isAr
                  ? 'أوافق على شروط وسياسات إعلانات إيجي غرام وضوابط الخصوصية'
                  : 'I accept Egygram Advertising Policies & Privacy Terms'}
              </span>
            </label>
            <button type="submit" className="eg-ads-btn is-publish" disabled={busyKey === 'new-acc'}>
              {isAr ? 'إنشاء الحساب وتفعيله' : 'Create Ad Account'}
            </button>
          </form>
        </div>
      )}

      {/* ====================================================================
          SUBMIT CAMPAIGN APPEAL MODAL
         ==================================================================== */}
      {appealTarget && (
        <div className="eg-ads-modal-backdrop" onClick={() => setAppealTarget(null)}>
          <form
            className="eg-ads-modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={async (e) => {
              e.preventDefault();
              if (appealReason.trim().length < 10) return;
              setBusyKey('appeal');
              const res = await submitCampaignAppealCloud(appealTarget.id, appealReason.trim());
              setBusyKey('');
              if (!res.ok) {
                notify(res.error || 'Appeal error');
                return;
              }
              setAppealTarget(null);
              notify(isAr ? 'تم إرسال طلب الطعن لفريق مراجعة الإعلانات.' : 'Appeal submitted to moderation team.');
              await reloadPlatformData(account?.id);
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 16 }}>
                {isAr ? `تقديم طعن على رفض حملة "${appealTarget.title}"` : `Appeal Rejection: ${appealTarget.title}`}
              </strong>
              <button type="button" className="eg-ads-btn" onClick={() => setAppealTarget(null)}>
                <CloseIcon size={15} />
              </button>
            </div>
            {appealTarget.rejectionReason && (
              <div style={{ fontSize: 12.5, color: '#FCA5A5' }}>
                {isAr ? 'سبب الرفض المسجل:' : 'Recorded rejection reason:'} {appealTarget.rejectionReason}
              </div>
            )}
            <div className="form-field">
              <label>{isAr ? 'توضيح الطعن (10 أحرف على الأقل)' : 'Appeal Explanation (min 10 chars)'}</label>
              <textarea
                className="form-input"
                rows={4}
                minLength={10}
                value={appealReason}
                onChange={(e) => setAppealReason(e.target.value)}
                placeholder={isAr ? 'اشرح سبب التزام الإعلان بالسياسات أو التعديلات التي أجريتها...' : 'Explain why this ad complies with policy...'}
                required
              />
            </div>
            <button type="submit" className="eg-ads-btn is-publish" disabled={busyKey === 'appeal'}>
              {isAr ? 'إرسال الطعن للمراجعة' : 'Submit Appeal'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
