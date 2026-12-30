export type GiftCategory = 'classic' | 'royal' | 'supercars' | 'mythic';
export type GiftMotionStyle = 'levitate' | 'drive-in' | 'soar-in' | 'descend-crown' | 'prism-pulse';

export interface GiftThemeMeta {
  id: string;
  image: string;
  burstTag: string;
  category: GiftCategory;
  motion: GiftMotionStyle;
  accentColor: string;
  particleColors: string[];
  subtitle: string;
}

/**
 * Egygram v14 Ultra-Luxury 3D CGI Gift Vault (16 Photorealistic Studio Renders)
 * Exported under both LUXURY_V14_GIFT_IDS and ANIMATED_V6_GIFT_IDS for clean backwards compatibility.
 */
export const LUXURY_V14_GIFT_IDS = new Set([
  'gift-velvet-rose',
  'gift-royal-coffee',
  'gift-ruby-heart',
  'gift-emerald-perfume',
  'gift-diamond-ring',
  'gift-golden-lion',
  'gift-royal-falcon',
  'gift-royal-crown',
  'gift-luxury-watch',
  'gift-ferrari-gt',
  'gift-lamborghini-svj',
  'gift-mythic-phoenix',
  'gift-private-jet',
  'gift-cyber-pyramid',
  'gift-bugatti-hyper',
  'gift-imperial-palace',
]);

export const ANIMATED_V6_GIFT_IDS = LUXURY_V14_GIFT_IDS;

const GIFT_ARTWORK_MAP: Record<string, GiftThemeMeta> = {
  'gift-velvet-rose': {
    id: 'gift-velvet-rose',
    image: './gifts/gift-velvet-rose.webp',
    burstTag: 'إهداء راقٍ',
    category: 'classic',
    motion: 'levitate',
    accentColor: '#E11D48',
    particleColors: ['#F43F5E', '#FBBF24', '#FFFFFF'],
    subtitle: 'وردة مخملية مطعّمة بالذهب عيار 24',
  },
  'gift-royal-coffee': {
    id: 'gift-royal-coffee',
    image: './gifts/gift-royal-coffee.webp',
    burstTag: 'ضيافة فاخرة',
    category: 'classic',
    motion: 'levitate',
    accentColor: '#D4AF37',
    particleColors: ['#F59E0B', '#FDE68A', '#FFFFFF'],
    subtitle: 'إسبريسو أوبسيديان بحواف ذهبية خالصة',
  },
  'gift-ruby-heart': {
    id: 'gift-ruby-heart',
    image: './gifts/gift-ruby-heart.webp',
    burstTag: 'جوهرة نادرة',
    category: 'classic',
    motion: 'prism-pulse',
    accentColor: '#DC2626',
    particleColors: ['#EF4444', '#FBBF24', '#FFE4E6'],
    subtitle: 'قلب ياقوت قرمزي داخل هالة ذهبية مرصّعة',
  },
  'gift-emerald-perfume': {
    id: 'gift-emerald-perfume',
    image: './gifts/gift-emerald-perfume.webp',
    burstTag: 'إصدار خاص',
    category: 'classic',
    motion: 'levitate',
    accentColor: '#C89B3C',
    particleColors: ['#F59E0B', '#FDE68A', '#E2E8F0'],
    subtitle: 'قارورة كريستال أوبسيديان بإكسير ذهبي',
  },
  'gift-diamond-ring': {
    id: 'gift-diamond-ring',
    image: './gifts/gift-diamond-ring.webp',
    burstTag: 'فخامة خالدة',
    category: 'classic',
    motion: 'prism-pulse',
    accentColor: '#E2E8F0',
    particleColors: ['#FFFFFF', '#BAE6FD', '#FDE68A'],
    subtitle: 'سوليتير بلاتينيوم وألماس نقي عالي النقاء',
  },
  'gift-golden-lion': {
    id: 'gift-golden-lion',
    image: './gifts/gift-golden-lion.webp',
    burstTag: 'هيبة ملكية',
    category: 'royal',
    motion: 'descend-crown',
    accentColor: '#D97706',
    particleColors: ['#F59E0B', '#FDE68A', '#FFFFFF'],
    subtitle: 'تمثال الأسد الملكي المنحوت من الذهب الخالص',
  },
  'gift-royal-falcon': {
    id: 'gift-royal-falcon',
    image: './gifts/gift-royal-falcon.webp',
    burstTag: 'رمز الأصالة',
    category: 'royal',
    motion: 'soar-in',
    accentColor: '#E5A00D',
    particleColors: ['#FBBF24', '#F59E0B', '#FFFFFF'],
    subtitle: 'الصقر المصري الذهبي بأجنحة مفرودة',
  },
  'gift-royal-crown': {
    id: 'gift-royal-crown',
    image: './gifts/gift-royal-crown.webp',
    burstTag: 'تتويج ملكي',
    category: 'royal',
    motion: 'descend-crown',
    accentColor: '#F59E0B',
    particleColors: ['#FDE047', '#F59E0B', '#EF4444', '#FFFFFF'],
    subtitle: 'تاج إمبراطوري من الذهب والألماس والياقوت',
  },
  'gift-luxury-watch': {
    id: 'gift-luxury-watch',
    image: './gifts/gift-luxury-watch.webp',
    burstTag: 'دقة سويسرية',
    category: 'royal',
    motion: 'prism-pulse',
    accentColor: '#C89B3C',
    particleColors: ['#F59E0B', '#E2E8F0', '#FFFFFF'],
    subtitle: 'توربيون ميكانيكي مكشوف بالذهب الوردي والكربون',
  },
  'gift-ferrari-gt': {
    id: 'gift-ferrari-gt',
    image: './gifts/gift-ferrari-gt.webp',
    burstTag: 'سيارة خارقة',
    category: 'supercars',
    motion: 'drive-in',
    accentColor: '#DC2626',
    particleColors: ['#EF4444', '#F97316', '#FFFFFF', '#FDE047'],
    subtitle: 'فيراري V12 إيطالية بلون روسو كورسا الأيقوني',
  },
  'gift-lamborghini-svj': {
    id: 'gift-lamborghini-svj',
    image: './gifts/gift-lamborghini-svj.webp',
    burstTag: 'دخول ناري VIP',
    category: 'supercars',
    motion: 'drive-in',
    accentColor: '#F59E0B',
    particleColors: ['#FBBF24', '#F59E0B', '#FFFFFF', '#F97316'],
    subtitle: 'لامبورجيني ذهب مطفي وألياف كربون مكشوفة',
  },
  'gift-mythic-phoenix': {
    id: 'gift-mythic-phoenix',
    image: './gifts/gift-mythic-phoenix.webp',
    burstTag: 'تحليق أسطوري',
    category: 'mythic',
    motion: 'soar-in',
    accentColor: '#F97316',
    particleColors: ['#F97316', '#FBBF24', '#EF4444', '#FFFBEB'],
    subtitle: 'عنقاء الذهب واللهب تنهض بأجنحة متوهجة',
  },
  'gift-private-jet': {
    id: 'gift-private-jet',
    image: './gifts/gift-private-jet.webp',
    burstTag: 'نخبة العالم',
    category: 'mythic',
    motion: 'soar-in',
    accentColor: '#CBD5E1',
    particleColors: ['#FFFFFF', '#94A3B8', '#38BDF8', '#FDE68A'],
    subtitle: 'طائرة خاصة عابرة للقارات من التيتانيوم والأوبسيديان',
  },
  'gift-cyber-pyramid': {
    id: 'gift-cyber-pyramid',
    image: './gifts/gift-cyber-pyramid.webp',
    burstTag: 'تحفة المستقبل',
    category: 'mythic',
    motion: 'prism-pulse',
    accentColor: '#38BDF8',
    particleColors: ['#38BDF8', '#FBBF24', '#FFFFFF', '#7DD3FC'],
    subtitle: 'هرم الجيزة الكريستالي العائم بحلقات ضوئية مستقبلية',
  },
  'gift-bugatti-hyper': {
    id: 'gift-bugatti-hyper',
    image: './gifts/gift-bugatti-hyper.webp',
    burstTag: 'أسطورة السرعة',
    category: 'supercars',
    motion: 'drive-in',
    accentColor: '#D4AF37',
    particleColors: ['#FDE68A', '#D4AF37', '#FFFFFF', '#38BDF8'],
    subtitle: 'بوجاتي هايبيركار W16 من الكربون والذهب الشامبانيا',
  },
  'gift-imperial-palace': {
    id: 'gift-imperial-palace',
    image: './gifts/gift-imperial-palace.webp',
    burstTag: 'القمة الإمبراطورية',
    category: 'mythic',
    motion: 'descend-crown',
    accentColor: '#FBBF24',
    particleColors: ['#FDE047', '#F59E0B', '#FFFFFF', '#FEF08A'],
    subtitle: 'قصر المستقبل العائم بالرخام الأبيض وقباب الذهب',
  },
};

export function getGiftThemeMeta(giftIdOrName?: string): GiftThemeMeta {
  if (giftIdOrName && GIFT_ARTWORK_MAP[giftIdOrName]) {
    return GIFT_ARTWORK_MAP[giftIdOrName];
  }

  const key = (giftIdOrName || '').toLowerCase();
  if (key.includes('قصر') || key.includes('palace')) return GIFT_ARTWORK_MAP['gift-imperial-palace'];
  if (key.includes('بوجاتي') || key.includes('bugatti')) return GIFT_ARTWORK_MAP['gift-bugatti-hyper'];
  if (key.includes('هرم') || key.includes('pyramid') || key.includes('prism')) return GIFT_ARTWORK_MAP['gift-cyber-pyramid'];
  if (key.includes('طائرة') || key.includes('jet') || key.includes('صاروخ') || key.includes('rocket')) return GIFT_ARTWORK_MAP['gift-private-jet'];
  if (key.includes('عنقاء') || key.includes('phoenix')) return GIFT_ARTWORK_MAP['gift-mythic-phoenix'];
  if (key.includes('لامبورجيني') || key.includes('lamborghini') || key.includes('hyper-car')) return GIFT_ARTWORK_MAP['gift-lamborghini-svj'];
  if (key.includes('فيراري') || key.includes('ferrari') || key.includes('سباق') || key.includes('car')) return GIFT_ARTWORK_MAP['gift-ferrari-gt'];
  if (key.includes('ساعة') || key.includes('توربيون') || key.includes('watch')) return GIFT_ARTWORK_MAP['gift-luxury-watch'];
  if (key.includes('تاج') || key.includes('crown')) return GIFT_ARTWORK_MAP['gift-royal-crown'];
  if (key.includes('صقر') || key.includes('falcon')) return GIFT_ARTWORK_MAP['gift-royal-falcon'];
  if (key.includes('أسد') || key.includes('lion')) return GIFT_ARTWORK_MAP['gift-golden-lion'];
  if (key.includes('ألماس') || key.includes('خاتم') || key.includes('ماسة') || key.includes('diamond') || key.includes('crystal')) return GIFT_ARTWORK_MAP['gift-diamond-ring'];
  if (key.includes('عطر') || key.includes('perfume')) return GIFT_ARTWORK_MAP['gift-emerald-perfume'];
  if (key.includes('ياقوت') || key.includes('قلب') || key.includes('heart') || key.includes('fire')) return GIFT_ARTWORK_MAP['gift-ruby-heart'];
  if (key.includes('قهوة') || key.includes('إسبريسو') || key.includes('coffee') || key.includes('latte')) return GIFT_ARTWORK_MAP['gift-royal-coffee'];
  if (key.includes('ورد') || key.includes('rose')) return GIFT_ARTWORK_MAP['gift-velvet-rose'];

  return GIFT_ARTWORK_MAP['gift-royal-crown'];
}
