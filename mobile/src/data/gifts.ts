export type GiftCategory = 'classic' | 'royal' | 'supercars' | 'mythic';
export type GiftMotionStyle = 'levitate' | 'drive-in' | 'soar-in' | 'descend-crown' | 'prism-pulse';

export interface NativeGiftItem {
  id: string;
  name: string;
  subtitle: string;
  starsCost: number;
  tier: 'classic' | 'limited' | 'premium';
  category: GiftCategory;
  motion: GiftMotionStyle;
  accentColor: string;
  burstTag: string;
  source: number;
  totalEdition?: number;
  remaining?: number;
}

export const NATIVE_GIFT_CATALOG: NativeGiftItem[] = [
  {
    id: 'gift-velvet-rose',
    name: 'وردة الكريستال والذهب',
    subtitle: 'وردة مخملية مطعّمة بالذهب عيار 24',
    starsCost: 5,
    tier: 'classic',
    category: 'classic',
    motion: 'levitate',
    accentColor: '#E11D48',
    burstTag: 'إهداء راقٍ',
    source: require('../../assets/gifts/gift-velvet-rose.jpg') as number,
  },
  {
    id: 'gift-royal-coffee',
    name: 'إسبريسو الذهب الملكي',
    subtitle: 'إسبريسو أوبسيديان بحواف ذهبية خالصة',
    starsCost: 10,
    tier: 'classic',
    category: 'classic',
    motion: 'levitate',
    accentColor: '#D4AF37',
    burstTag: 'ضيافة فاخرة',
    source: require('../../assets/gifts/gift-royal-coffee.jpg') as number,
  },
  {
    id: 'gift-ruby-heart',
    name: 'قلب الياقوت النابض',
    subtitle: 'قلب ياقوت قرمزي داخل هالة ذهبية مرصّعة',
    starsCost: 20,
    tier: 'classic',
    category: 'classic',
    motion: 'prism-pulse',
    accentColor: '#DC2626',
    burstTag: 'جوهرة نادرة',
    source: require('../../assets/gifts/gift-ruby-heart.jpg') as number,
  },
  {
    id: 'gift-emerald-perfume',
    name: 'عطر إيجي غرام الملكي',
    subtitle: 'قارورة كريستال أوبسيديان بإكسير ذهبي',
    starsCost: 35,
    tier: 'classic',
    category: 'classic',
    motion: 'levitate',
    accentColor: '#C89B3C',
    burstTag: 'إصدار خاص',
    source: require('../../assets/gifts/gift-emerald-perfume.jpg') as number,
  },
  {
    id: 'gift-diamond-ring',
    name: 'خاتم الألماس السوليتير',
    subtitle: 'سوليتير بلاتينيوم وألماس نقي عالي النقاء',
    starsCost: 50,
    tier: 'classic',
    category: 'classic',
    motion: 'prism-pulse',
    accentColor: '#E2E8F0',
    burstTag: 'فخامة خالدة',
    source: require('../../assets/gifts/gift-diamond-ring.jpg') as number,
  },
  {
    id: 'gift-golden-lion',
    name: 'الأسد الملكي الذهبي',
    subtitle: 'تمثال الأسد الملكي المنحوت من الذهب الخالص',
    starsCost: 75,
    tier: 'classic',
    category: 'royal',
    motion: 'descend-crown',
    accentColor: '#D97706',
    burstTag: 'هيبة ملكية',
    source: require('../../assets/gifts/gift-golden-lion.jpg') as number,
  },
  {
    id: 'gift-royal-falcon',
    name: 'الصقر المصري الذهبي',
    subtitle: 'الصقر المصري الذهبي بأجنحة مفرودة',
    starsCost: 100,
    tier: 'limited',
    category: 'royal',
    motion: 'soar-in',
    accentColor: '#E5A00D',
    burstTag: 'رمز الأصالة',
    totalEdition: 1000,
    remaining: 920,
    source: require('../../assets/gifts/gift-royal-falcon.jpg') as number,
  },
  {
    id: 'gift-royal-crown',
    name: 'التاج الملكي الإمبراطوري',
    subtitle: 'تاج إمبراطوري من الذهب والألماس والياقوت',
    starsCost: 150,
    tier: 'limited',
    category: 'royal',
    motion: 'descend-crown',
    accentColor: '#F59E0B',
    burstTag: 'تتويج ملكي',
    totalEdition: 800,
    remaining: 685,
    source: require('../../assets/gifts/gift-royal-crown.jpg') as number,
  },
  {
    id: 'gift-luxury-watch',
    name: 'ساعة توربيون سويسرية',
    subtitle: 'توربيون ميكانيكي مكشوف بالذهب الوردي والكربون',
    starsCost: 200,
    tier: 'limited',
    category: 'royal',
    motion: 'prism-pulse',
    accentColor: '#C89B3C',
    burstTag: 'دقة سويسرية',
    totalEdition: 600,
    remaining: 480,
    source: require('../../assets/gifts/gift-luxury-watch.jpg') as number,
  },
  {
    id: 'gift-ferrari-gt',
    name: 'فيراري روسو كورسا V12',
    subtitle: 'فيراري V12 إيطالية بلون روسو كورسا الأيقوني',
    starsCost: 500,
    tier: 'limited',
    category: 'supercars',
    motion: 'drive-in',
    accentColor: '#DC2626',
    burstTag: 'سيارة خارقة',
    totalEdition: 300,
    remaining: 242,
    source: require('../../assets/gifts/gift-ferrari-gt.jpg') as number,
  },
  {
    id: 'gift-lamborghini-svj',
    name: 'لامبورجيني الذهبية SVJ',
    subtitle: 'لامبورجيني ذهب مطفي وألياف كربون مكشوفة',
    starsCost: 1000,
    tier: 'premium',
    category: 'supercars',
    motion: 'drive-in',
    accentColor: '#F59E0B',
    burstTag: 'دخول ناري VIP',
    totalEdition: 200,
    remaining: 164,
    source: require('../../assets/gifts/gift-lamborghini-svj.jpg') as number,
  },
  {
    id: 'gift-mythic-phoenix',
    name: 'عنقاء الذهب الأسطورية',
    subtitle: 'عنقاء الذهب واللهب تنهض بأجنحة متوهجة',
    starsCost: 1500,
    tier: 'premium',
    category: 'mythic',
    motion: 'soar-in',
    accentColor: '#F97316',
    burstTag: 'تحليق أسطوري',
    totalEdition: 150,
    remaining: 118,
    source: require('../../assets/gifts/gift-mythic-phoenix.jpg') as number,
  },
  {
    id: 'gift-private-jet',
    name: 'الطائرة الخاصة الفاخرة',
    subtitle: 'طائرة خاصة عابرة للقارات من التيتانيوم والأوبسيديان',
    starsCost: 3000,
    tier: 'premium',
    category: 'mythic',
    motion: 'soar-in',
    accentColor: '#CBD5E1',
    burstTag: 'نخبة العالم',
    totalEdition: 100,
    remaining: 74,
    source: require('../../assets/gifts/gift-private-jet.jpg') as number,
  },
  {
    id: 'gift-cyber-pyramid',
    name: 'هرم الجيزة المستقبلي',
    subtitle: 'هرم الجيزة الكريستالي العائم بحلقات ضوئية مستقبلية',
    starsCost: 5000,
    tier: 'premium',
    category: 'mythic',
    motion: 'prism-pulse',
    accentColor: '#38BDF8',
    burstTag: 'تحفة المستقبل',
    totalEdition: 50,
    remaining: 38,
    source: require('../../assets/gifts/gift-cyber-pyramid.jpg') as number,
  },
  {
    id: 'gift-bugatti-hyper',
    name: 'بوجاتي هايبيركار W16',
    subtitle: 'بوجاتي هايبيركار من الكربون والذهب الشامبانيا',
    starsCost: 7500,
    tier: 'premium',
    category: 'supercars',
    motion: 'drive-in',
    accentColor: '#D4AF37',
    burstTag: 'أسطورة السرعة',
    totalEdition: 25,
    remaining: 18,
    source: require('../../assets/gifts/gift-bugatti-hyper.jpg') as number,
  },
  {
    id: 'gift-imperial-palace',
    name: 'قصر المستقبل العائم',
    subtitle: 'قصر المستقبل العائم بالرخام الأبيض وقباب الذهب',
    starsCost: 10000,
    tier: 'premium',
    category: 'mythic',
    motion: 'descend-crown',
    accentColor: '#FBBF24',
    burstTag: 'القمة الإمبراطورية',
    totalEdition: 10,
    remaining: 7,
    source: require('../../assets/gifts/gift-imperial-palace.jpg') as number,
  },
];

export function getNativeGiftById(idOrName?: string): NativeGiftItem {
  if (idOrName) {
    const exact = NATIVE_GIFT_CATALOG.find((g) => g.id === idOrName || g.name === idOrName);
    if (exact) return exact;
    const key = idOrName.toLowerCase();
    if (key.includes('قصر') || key.includes('palace')) return NATIVE_GIFT_CATALOG[15];
    if (key.includes('بوجاتي') || key.includes('bugatti')) return NATIVE_GIFT_CATALOG[14];
    if (key.includes('هرم') || key.includes('pyramid')) return NATIVE_GIFT_CATALOG[13];
    if (key.includes('طائرة') || key.includes('jet') || key.includes('صاروخ')) return NATIVE_GIFT_CATALOG[12];
    if (key.includes('عنقاء') || key.includes('phoenix')) return NATIVE_GIFT_CATALOG[11];
    if (key.includes('لامبورجيني') || key.includes('lamborghini')) return NATIVE_GIFT_CATALOG[10];
    if (key.includes('فيراري') || key.includes('ferrari') || key.includes('سيارة')) return NATIVE_GIFT_CATALOG[9];
    if (key.includes('ساعة') || key.includes('watch')) return NATIVE_GIFT_CATALOG[8];
    if (key.includes('تاج') || key.includes('crown')) return NATIVE_GIFT_CATALOG[7];
    if (key.includes('صقر') || key.includes('falcon')) return NATIVE_GIFT_CATALOG[6];
    if (key.includes('أسد') || key.includes('lion')) return NATIVE_GIFT_CATALOG[5];
    if (key.includes('ألماس') || key.includes('خاتم') || key.includes('diamond')) return NATIVE_GIFT_CATALOG[4];
    if (key.includes('عطر') || key.includes('perfume')) return NATIVE_GIFT_CATALOG[3];
    if (key.includes('قلب') || key.includes('heart')) return NATIVE_GIFT_CATALOG[2];
    if (key.includes('قهوة') || key.includes('coffee')) return NATIVE_GIFT_CATALOG[1];
  }
  return NATIVE_GIFT_CATALOG[7];
}

export interface StoreStarPack {
  id: 'stars_250' | 'stars_1000' | 'stars_2500';
  storeProductId: string;
  stars: number;
  priceUsdLabel: string;
}

export const STORE_STAR_PACKS: StoreStarPack[] = [
  { id: 'stars_250', storeProductId: 'com.egygram.stars.250', stars: 250, priceUsdLabel: '$4.99' },
  { id: 'stars_1000', storeProductId: 'com.egygram.stars.1000', stars: 1000, priceUsdLabel: '$17.99' },
  { id: 'stars_2500', storeProductId: 'com.egygram.stars.2500', stars: 2500, priceUsdLabel: '$39.99' },
];

export interface StorePromotePack {
  id: 'boost_5' | 'boost_10' | 'boost_25' | 'boost_50' | 'boost_100';
  storeProductId: string;
  priceUsdLabel: string;
  budgetUsd: number;
  durationLabel: string;
  estViewsLabel: string;
  popular?: boolean;
}

export const STORE_PROMOTE_PACKS: StorePromotePack[] = [
  {
    id: 'boost_5',
    storeProductId: 'com.egygram.promote.5',
    priceUsdLabel: '$4.99',
    budgetUsd: 5,
    durationLabel: '24 ساعة',
    estViewsLabel: '3.5K – 6K مشاهدة',
  },
  {
    id: 'boost_10',
    storeProductId: 'com.egygram.promote.10',
    priceUsdLabel: '$9.99',
    budgetUsd: 10,
    durationLabel: 'يومان',
    estViewsLabel: '8K – 14K مشاهدة',
    popular: true,
  },
  {
    id: 'boost_25',
    storeProductId: 'com.egygram.promote.25',
    priceUsdLabel: '$24.99',
    budgetUsd: 25,
    durationLabel: '4 أيام',
    estViewsLabel: '22K – 38K مشاهدة',
  },
  {
    id: 'boost_50',
    storeProductId: 'com.egygram.promote.50',
    priceUsdLabel: '$49.99',
    budgetUsd: 50,
    durationLabel: '7 أيام',
    estViewsLabel: '48K – 80K مشاهدة',
  },
  {
    id: 'boost_100',
    storeProductId: 'com.egygram.promote.100',
    priceUsdLabel: '$99.99',
    budgetUsd: 100,
    durationLabel: '14 يوماً',
    estViewsLabel: '100K – 170K مشاهدة',
  },
];
