export interface GiftThemeMeta {
  image: string;
  burstTag: string;
}

export const ANIMATED_V6_GIFT_IDS = new Set([
  'gift-sparkling-heart',
  'gift-fire-flame',
  'gift-hot-coffee',
  'gift-heart-ribbon',
  'gift-teddy-bear',
  'gift-party-popper',
  'gift-birthday-cake',
  'gift-heart-fire',
  'gift-crystal-ball',
  'gift-unicorn',
  'gift-space-rocket',
  'gift-glowing-star',
  'gift-racing-car',
  'gift-luxury-yacht',
  'gift-galaxy-planet',
  'gift-golden-lion',
]);

const GIFT_ARTWORK_MAP: Record<string, GiftThemeMeta> = {
  'gift-sparkling-heart': { image: './gifts/gift-sparkling-heart.png', burstTag: 'هدية تليجرام متحركة' },
  'gift-fire-flame': { image: './gifts/gift-fire-flame.png', burstTag: 'تفاعل مشتعل' },
  'gift-hot-coffee': { image: './gifts/gift-hot-coffee.png', burstTag: 'دعوة دافئة' },
  'gift-heart-ribbon': { image: './gifts/gift-heart-ribbon.png', burstTag: 'هدية خاصة' },
  'gift-teddy-bear': { image: './gifts/gift-teddy-bear.png', burstTag: 'تحفة تليجرام' },
  'gift-party-popper': { image: './gifts/gift-party-popper.png', burstTag: 'أجواء احتفال' },
  'gift-birthday-cake': { image: './gifts/gift-birthday-cake.png', burstTag: 'مناسبة سعيدة' },
  'gift-heart-fire': { image: './gifts/gift-heart-fire.png', burstTag: 'إصدار محدود' },
  'gift-crystal-ball': { image: './gifts/gift-crystal-ball.png', burstTag: 'إصدار محدود' },
  'gift-unicorn': { image: './gifts/gift-unicorn.png', burstTag: 'تحفة نادرة' },
  'gift-space-rocket': { image: './gifts/gift-space-rocket.png', burstTag: 'انطلاقة تيك توك' },
  'gift-glowing-star': { image: './gifts/gift-glowing-star.png', burstTag: 'بريق النجوم' },
  'gift-racing-car': { image: './gifts/gift-racing-car.png', burstTag: 'دعم VIP' },
  'gift-luxury-yacht': { image: './gifts/gift-luxury-yacht.png', burstTag: 'إهداء النخبة' },
  'gift-galaxy-planet': { image: './gifts/gift-galaxy-planet.png', burstTag: 'مجموعة المجرة' },
  'gift-golden-lion': { image: './gifts/gift-golden-lion.png', burstTag: 'الهدية الأسطورية' },
};

export function getGiftThemeMeta(giftIdOrName?: string): GiftThemeMeta {
  if (giftIdOrName && GIFT_ARTWORK_MAP[giftIdOrName]) {
    return GIFT_ARTWORK_MAP[giftIdOrName];
  }

  const key = (giftIdOrName || '').toLowerCase();
  if (key.includes('أسد') || key.includes('lion')) return GIFT_ARTWORK_MAP['gift-golden-lion'];
  if (key.includes('مجرة') || key.includes('كوكب') || key.includes('galaxy') || key.includes('planet')) {
    return GIFT_ARTWORK_MAP['gift-galaxy-planet'];
  }
  if (key.includes('يخت') || key.includes('yacht')) return GIFT_ARTWORK_MAP['gift-luxury-yacht'];
  if (key.includes('سيارة') || key.includes('سباق') || key.includes('car')) return GIFT_ARTWORK_MAP['gift-racing-car'];
  if (key.includes('نجم') || key.includes('تاج') || key.includes('crown') || key.includes('star')) {
    return GIFT_ARTWORK_MAP['gift-glowing-star'];
  }
  if (key.includes('صاروخ') || key.includes('rocket')) return GIFT_ARTWORK_MAP['gift-space-rocket'];
  if (key.includes('وحيد') || key.includes('unicorn')) return GIFT_ARTWORK_MAP['gift-unicorn'];
  if (key.includes('كرة') || key.includes('ماسة') || key.includes('crystal')) return GIFT_ARTWORK_MAP['gift-crystal-ball'];
  if (key.includes('لهب') || key.includes('fire')) return GIFT_ARTWORK_MAP['gift-heart-fire'];
  if (key.includes('كعك') || key.includes('كيك') || key.includes('cake')) return GIFT_ARTWORK_MAP['gift-birthday-cake'];
  if (key.includes('احتفال') || key.includes('party')) return GIFT_ARTWORK_MAP['gift-party-popper'];
  if (key.includes('دبدوب') || key.includes('bear')) return GIFT_ARTWORK_MAP['gift-teddy-bear'];
  if (key.includes('قهوة') || key.includes('coffee')) return GIFT_ARTWORK_MAP['gift-hot-coffee'];
  if (key.includes('شريط') || key.includes('ribbon')) return GIFT_ARTWORK_MAP['gift-heart-ribbon'];
  if (key.includes('قلب') || key.includes('heart')) return GIFT_ARTWORK_MAP['gift-sparkling-heart'];

  return GIFT_ARTWORK_MAP['gift-teddy-bear'];
}
