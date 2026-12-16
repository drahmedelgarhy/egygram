import giftCairoCoffee from '../assets/gifts/gift-cairo-coffee.jpg?inline';
import giftCrystalLotus from '../assets/gifts/gift-crystal-lotus.jpg?inline';
import giftEliteDiamond from '../assets/gifts/gift-elite-diamond.jpg?inline';
import giftPharaohMask from '../assets/gifts/gift-pharaoh-mask.jpg?inline';
import giftPrismPyramid from '../assets/gifts/gift-prism-pyramid.jpg?inline';
import giftRoyalCrown from '../assets/gifts/gift-royal-crown.jpg?inline';
import giftRubyHeart from '../assets/gifts/gift-ruby-heart.jpg?inline';
import giftWingedMedallion from '../assets/gifts/gift-winged-medallion.jpg?inline';
import star3dImg from '../assets/gifts/star-3d.jpg?inline';

export const STAR_3D_ARTWORK = star3dImg;

export const GIFT_3D_ARTWORKS: Record<string, string> = {
  'gift-cairo-coffee': giftCairoCoffee,
  'gift-coffee': giftCairoCoffee,
  'gift-crystal-lotus': giftCrystalLotus,
  'gift-nile-star': giftWingedMedallion,
  'gift-ruby-heart': giftRubyHeart,
  'gift-winged-medallion': giftWingedMedallion,
  'gift-royal-crown': giftRoyalCrown,
  'gift-crown': giftRoyalCrown,
  'gift-prism-pyramid': giftPrismPyramid,
  'gift-elite-diamond': giftEliteDiamond,
  'gift-diamond': giftEliteDiamond,
  'gift-pharaoh-mask': giftPharaohMask,
};

export function resolveGiftArtwork(giftIdOrName?: string): string {
  if (!giftIdOrName) return giftRoyalCrown;
  if (GIFT_3D_ARTWORKS[giftIdOrName]) return GIFT_3D_ARTWORKS[giftIdOrName];
  const lower = giftIdOrName.toLowerCase();
  if (lower.includes('قهوة') || lower.includes('coffee')) return giftCairoCoffee;
  if (lower.includes('لوتس') || lower.includes('lotus')) return giftCrystalLotus;
  if (lower.includes('قلب') || lower.includes('heart')) return giftRubyHeart;
  if (
    lower.includes('ميدالية') ||
    lower.includes('نسر') ||
    lower.includes('وسام') ||
    lower.includes('أجنح') ||
    lower.includes('medallion')
  ) {
    return giftWingedMedallion;
  }
  if (lower.includes('تاج') || lower.includes('crown')) return giftRoyalCrown;
  if (lower.includes('هرم') || lower.includes('موشور') || lower.includes('prism')) {
    return giftPrismPyramid;
  }
  if (lower.includes('ماس') || lower.includes('diamond')) return giftEliteDiamond;
  if (lower.includes('فرعون') || lower.includes('pharaoh')) return giftPharaohMask;
  return giftRoyalCrown;
}
