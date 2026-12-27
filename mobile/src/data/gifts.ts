export interface NativeGiftItem {
  id: string;
  name: string;
  starsCost: number;
  tier: 'classic' | 'limited' | 'premium';
  burstTag: string;
  source: number;
  totalEdition?: number;
  remaining?: number;
}

export const NATIVE_GIFT_CATALOG: NativeGiftItem[] = [
  {
    id: 'gift-sparkling-heart',
    name: 'قلب متلألئ',
    starsCost: 5,
    tier: 'classic',
    burstTag: 'هدية متحركة',
    source: require('../../assets/gifts/gift-sparkling-heart.webp') as number,
  },
  {
    id: 'gift-fire-flame',
    name: 'شعلة حماس',
    starsCost: 10,
    tier: 'classic',
    burstTag: 'تفاعل مشتعل',
    source: require('../../assets/gifts/gift-fire-flame.webp') as number,
  },
  {
    id: 'gift-hot-coffee',
    name: 'قهوة ساخنة',
    starsCost: 15,
    tier: 'classic',
    burstTag: 'دعوة دافئة',
    source: require('../../assets/gifts/gift-hot-coffee.webp') as number,
  },
  {
    id: 'gift-heart-ribbon',
    name: 'قلب بشريط',
    starsCost: 20,
    tier: 'classic',
    burstTag: 'هدية خاصة',
    source: require('../../assets/gifts/gift-heart-ribbon.webp') as number,
  },
  {
    id: 'gift-teddy-bear',
    name: 'دبدوب لطيف',
    starsCost: 25,
    tier: 'classic',
    burstTag: 'تحفة لطيفة',
    source: require('../../assets/gifts/gift-teddy-bear.webp') as number,
  },
  {
    id: 'gift-party-popper',
    name: 'احتفال مبهج',
    starsCost: 35,
    tier: 'classic',
    burstTag: 'أجواء احتفال',
    source: require('../../assets/gifts/gift-party-popper.webp') as number,
  },
  {
    id: 'gift-birthday-cake',
    name: 'كعكة احتفال',
    starsCost: 50,
    tier: 'classic',
    burstTag: 'مناسبة سعيدة',
    source: require('../../assets/gifts/gift-birthday-cake.webp') as number,
  },
  {
    id: 'gift-heart-fire',
    name: 'قلب مشتعل',
    starsCost: 75,
    tier: 'limited',
    burstTag: 'إصدار محدود',
    totalEdition: 1000,
    remaining: 742,
    source: require('../../assets/gifts/gift-heart-fire.webp') as number,
  },
  {
    id: 'gift-crystal-ball',
    name: 'كرة كريستال',
    starsCost: 100,
    tier: 'limited',
    burstTag: 'إصدار محدود',
    totalEdition: 750,
    remaining: 512,
    source: require('../../assets/gifts/gift-crystal-ball.webp') as number,
  },
  {
    id: 'gift-unicorn',
    name: 'يونيكورن سحري',
    starsCost: 150,
    tier: 'limited',
    burstTag: 'تحفة نادرة',
    totalEdition: 500,
    remaining: 318,
    source: require('../../assets/gifts/gift-unicorn.webp') as number,
  },
  {
    id: 'gift-space-rocket',
    name: 'صاروخ الفضاء',
    starsCost: 200,
    tier: 'limited',
    burstTag: 'انطلاقة قوية',
    totalEdition: 400,
    remaining: 264,
    source: require('../../assets/gifts/gift-space-rocket.webp') as number,
  },
  {
    id: 'gift-glowing-star',
    name: 'النجمة المتوهجة',
    starsCost: 250,
    tier: 'premium',
    burstTag: 'بريق النجوم',
    totalEdition: 300,
    remaining: 184,
    source: require('../../assets/gifts/gift-glowing-star.webp') as number,
  },
  {
    id: 'gift-racing-car',
    name: 'سيارة السباق',
    starsCost: 350,
    tier: 'premium',
    burstTag: 'دعم VIP',
    totalEdition: 200,
    remaining: 112,
    source: require('../../assets/gifts/gift-racing-car.webp') as number,
  },
  {
    id: 'gift-luxury-yacht',
    name: 'اليخت الفاخر',
    starsCost: 500,
    tier: 'premium',
    burstTag: 'إهداء النخبة',
    totalEdition: 150,
    remaining: 74,
    source: require('../../assets/gifts/gift-luxury-yacht.webp') as number,
  },
  {
    id: 'gift-galaxy-planet',
    name: 'كوكب المجرة',
    starsCost: 750,
    tier: 'premium',
    burstTag: 'مجموعة المجرة',
    totalEdition: 100,
    remaining: 41,
    source: require('../../assets/gifts/gift-galaxy-planet.webp') as number,
  },
  {
    id: 'gift-golden-lion',
    name: 'الأسد الذهبي',
    starsCost: 1000,
    tier: 'premium',
    burstTag: 'الهدية الأسطورية',
    totalEdition: 50,
    remaining: 19,
    source: require('../../assets/gifts/gift-golden-lion.webp') as number,
  },
];

export function getNativeGiftById(idOrName?: string): NativeGiftItem {
  if (idOrName) {
    const exact = NATIVE_GIFT_CATALOG.find((g) => g.id === idOrName || g.name === idOrName);
    if (exact) return exact;
  }
  return NATIVE_GIFT_CATALOG[4];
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
