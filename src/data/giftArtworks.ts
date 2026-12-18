export type GiftVisualKind =
  | 'coffee'
  | 'lotus'
  | 'heart'
  | 'medallion'
  | 'crown'
  | 'prism'
  | 'diamond'
  | 'pharaoh'
  | 'star';

export interface GiftThemeMeta {
  kind: GiftVisualKind;
  accent: string;
  glow: string;
  badgeText: string;
}

export function getGiftThemeMeta(giftIdOrName?: string): GiftThemeMeta {
  const key = (giftIdOrName || '').toLowerCase();

  if (key.includes('pharaoh') || key.includes('mask') || key.includes('فرعون') || key.includes('قناع')) {
    return {
      kind: 'pharaoh',
      accent: '#F59E0B',
      glow: 'rgba(245, 158, 11, 0.36)',
      badgeText: 'أسطوري · توهج ملكي',
    };
  }
  if (key.includes('diamond') || key.includes('ماسة')) {
    return {
      kind: 'diamond',
      accent: '#38BDF8',
      glow: 'rgba(56, 189, 248, 0.38)',
      badgeText: 'انكسار كريستالي',
    };
  }
  if (key.includes('prism') || key.includes('pyramid') || key.includes('هرم') || key.includes('موشور')) {
    return {
      kind: 'prism',
      accent: '#3B82F6',
      glow: 'rgba(59, 130, 246, 0.38)',
      badgeText: 'نبض ضوئي حي',
    };
  }
  if (key.includes('crown') || key.includes('تاج')) {
    return {
      kind: 'crown',
      accent: '#FBBF24',
      glow: 'rgba(251, 191, 36, 0.38)',
      badgeText: 'بريق ملكي 24K',
    };
  }
  if (
    key.includes('wing') ||
    key.includes('falcon') ||
    key.includes('medallion') ||
    key.includes('ميدالية') ||
    key.includes('نسر')
  ) {
    return {
      kind: 'medallion',
      accent: '#F97316',
      glow: 'rgba(249, 115, 22, 0.35)',
      badgeText: 'انطلاق ثلاثي الأبعاد',
    };
  }
  if (key.includes('heart') || key.includes('قلب')) {
    return {
      kind: 'heart',
      accent: '#FB7185',
      glow: 'rgba(251, 113, 133, 0.38)',
      badgeText: 'نبض قلبي متفاعل',
    };
  }
  if (key.includes('lotus') || key.includes('rose') || key.includes('وردة') || key.includes('لوتس') || key.includes('زهرة')) {
    return {
      kind: 'lotus',
      accent: '#22D3EE',
      glow: 'rgba(34, 211, 238, 0.35)',
      badgeText: 'تفتح زجاجي ناعم',
    };
  }
  if (key.includes('coffee') || key.includes('قهوة')) {
    return {
      kind: 'coffee',
      accent: '#D97706',
      glow: 'rgba(217, 119, 6, 0.32)',
      badgeText: 'بخار دافئ متحرك',
    };
  }
  return {
    kind: 'star',
    accent: '#F59E0B',
    glow: 'rgba(245, 158, 11, 0.36)',
    badgeText: 'بريق النجوم',
  };
}
