import star3dImg from '../assets/gifts/star-3d.jpg?inline';
import giftCelestialDiamond from '../assets/gifts-v4/gift-celestial-diamond.webp?inline';
import giftChampionTrophy from '../assets/gifts-v4/gift-champion-trophy.webp?inline';
import giftCrystalPerfume from '../assets/gifts-v4/gift-crystal-perfume.webp?inline';
import giftDiamondRing from '../assets/gifts-v4/gift-diamond-ring.webp?inline';
import giftGlassHeart from '../assets/gifts-v4/gift-glass-heart.webp?inline';
import giftGoldenLion from '../assets/gifts-v4/gift-golden-lion.webp?inline';
import giftHyperCar from '../assets/gifts-v4/gift-hyper-car.webp?inline';
import giftLatteCup from '../assets/gifts-v4/gift-latte-cup.webp?inline';
import giftLuxuryBouquet from '../assets/gifts-v4/gift-luxury-bouquet.webp?inline';
import giftLuxuryYacht from '../assets/gifts-v4/gift-luxury-yacht.webp?inline';
import giftPartyCupcake from '../assets/gifts-v4/gift-party-cupcake.webp?inline';
import giftPlushBear from '../assets/gifts-v4/gift-plush-bear.webp?inline';
import giftRoyalCrown from '../assets/gifts-v4/gift-royal-crown.webp?inline';
import giftSpaceRocket from '../assets/gifts-v4/gift-space-rocket.webp?inline';
import giftVelvetRose from '../assets/gifts-v4/gift-velvet-rose.webp?inline';
import giftVipSunglasses from '../assets/gifts-v4/gift-vip-sunglasses.webp?inline';

export type GiftMotionKind = 'float' | 'pulse' | 'sway' | 'launch' | 'gleam';

export interface GiftThemeMeta {
  image: string;
  motion: GiftMotionKind;
  particleShape: 'dot' | 'spark';
  burstTag: string;
}

export const STAR_3D_ARTWORK = star3dImg;

export const STUDIO_V5_GIFT_IDS = new Set([
  'gift-velvet-rose',
  'gift-glass-heart',
  'gift-latte-cup',
  'gift-party-cupcake',
  'gift-plush-bear',
  'gift-luxury-bouquet',
  'gift-crystal-perfume',
  'gift-diamond-ring',
  'gift-vip-sunglasses',
  'gift-champion-trophy',
  'gift-space-rocket',
  'gift-royal-crown',
  'gift-celestial-diamond',
  'gift-hyper-car',
  'gift-luxury-yacht',
  'gift-golden-lion',
]);

const GIFT_ARTWORK_MAP: Record<string, GiftThemeMeta> = {
  'gift-velvet-rose': {
    image: giftVelvetRose,
    motion: 'sway',
    particleShape: 'dot',
    burstTag: 'لمسة أنيقة',
  },
  'gift-glass-heart': {
    image: giftGlassHeart,
    motion: 'pulse',
    particleShape: 'dot',
    burstTag: 'إعجاب خاص',
  },
  'gift-latte-cup': {
    image: giftLatteCup,
    motion: 'float',
    particleShape: 'dot',
    burstTag: 'تحية دافئة',
  },
  'gift-party-cupcake': {
    image: giftPartyCupcake,
    motion: 'pulse',
    particleShape: 'spark',
    burstTag: 'تهنئة واحتفال',
  },
  'gift-plush-bear': {
    image: giftPlushBear,
    motion: 'sway',
    particleShape: 'dot',
    burstTag: 'تقدير لطيف',
  },
  'gift-luxury-bouquet': {
    image: giftLuxuryBouquet,
    motion: 'float',
    particleShape: 'dot',
    burstTag: 'هدية راقية',
  },
  'gift-crystal-perfume': {
    image: giftCrystalPerfume,
    motion: 'gleam',
    particleShape: 'spark',
    burstTag: 'لمعان فاخر',
  },
  'gift-diamond-ring': {
    image: giftDiamondRing,
    motion: 'gleam',
    particleShape: 'spark',
    burstTag: 'إصدار محدود',
  },
  'gift-vip-sunglasses': {
    image: giftVipSunglasses,
    motion: 'gleam',
    particleShape: 'spark',
    burstTag: 'أسلوب VIP',
  },
  'gift-champion-trophy': {
    image: giftChampionTrophy,
    motion: 'float',
    particleShape: 'spark',
    burstTag: 'تكريم الأبطال',
  },
  'gift-space-rocket': {
    image: giftSpaceRocket,
    motion: 'launch',
    particleShape: 'spark',
    burstTag: 'دعم انطلاقة',
  },
  'gift-royal-crown': {
    image: giftRoyalCrown,
    motion: 'float',
    particleShape: 'spark',
    burstTag: 'تتويج ملكي',
  },
  'gift-celestial-diamond': {
    image: giftCelestialDiamond,
    motion: 'gleam',
    particleShape: 'spark',
    burstTag: 'جوهرة نادرة',
  },
  'gift-hyper-car': {
    image: giftHyperCar,
    motion: 'launch',
    particleShape: 'spark',
    burstTag: 'حضور استثنائي',
  },
  'gift-luxury-yacht': {
    image: giftLuxuryYacht,
    motion: 'sway',
    particleShape: 'spark',
    burstTag: 'إهداء النخبة',
  },
  'gift-golden-lion': {
    image: giftGoldenLion,
    motion: 'pulse',
    particleShape: 'spark',
    burstTag: 'الهدية الأسطورية',
  },
};

export function getGiftThemeMeta(giftIdOrName?: string): GiftThemeMeta {
  if (giftIdOrName && GIFT_ARTWORK_MAP[giftIdOrName]) {
    return GIFT_ARTWORK_MAP[giftIdOrName];
  }

  const key = (giftIdOrName || '').toLowerCase();
  if (key.includes('أسد') || key.includes('lion')) return GIFT_ARTWORK_MAP['gift-golden-lion'];
  if (key.includes('يخت') || key.includes('yacht')) return GIFT_ARTWORK_MAP['gift-luxury-yacht'];
  if (key.includes('سيارة') || key.includes('car')) return GIFT_ARTWORK_MAP['gift-hyper-car'];
  if (key.includes('ماسة') || key.includes('diamond') || key.includes('ألماس')) {
    return key.includes('خاتم') || key.includes('ring')
      ? GIFT_ARTWORK_MAP['gift-diamond-ring']
      : GIFT_ARTWORK_MAP['gift-celestial-diamond'];
  }
  if (key.includes('تاج') || key.includes('crown')) return GIFT_ARTWORK_MAP['gift-royal-crown'];
  if (key.includes('صاروخ') || key.includes('rocket')) return GIFT_ARTWORK_MAP['gift-space-rocket'];
  if (key.includes('كأس') || key.includes('trophy')) return GIFT_ARTWORK_MAP['gift-champion-trophy'];
  if (key.includes('نظارة') || key.includes('sunglass')) return GIFT_ARTWORK_MAP['gift-vip-sunglasses'];
  if (key.includes('عطر') || key.includes('perfume')) return GIFT_ARTWORK_MAP['gift-crystal-perfume'];
  if (key.includes('باقة') || key.includes('bouquet')) return GIFT_ARTWORK_MAP['gift-luxury-bouquet'];
  if (key.includes('دبدوب') || key.includes('bear')) return GIFT_ARTWORK_MAP['gift-plush-bear'];
  if (key.includes('كب كيك') || key.includes('cupcake')) return GIFT_ARTWORK_MAP['gift-party-cupcake'];
  if (key.includes('لاتيه') || key.includes('coffee') || key.includes('قهوة')) {
    return GIFT_ARTWORK_MAP['gift-latte-cup'];
  }
  if (key.includes('قلب') || key.includes('heart')) return GIFT_ARTWORK_MAP['gift-glass-heart'];
  if (key.includes('وردة') || key.includes('rose')) return GIFT_ARTWORK_MAP['gift-velvet-rose'];

  return GIFT_ARTWORK_MAP['gift-velvet-rose'];
}
