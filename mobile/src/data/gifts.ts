export type GiftCategory = 'classic' | 'romance' | 'royal' | 'supercars' | 'landmarks' | 'mythic';
export type NativeGiftFilterTab = 'featured' | 'all' | GiftCategory;

export const NATIVE_FEATURED_GIFT_IDS = new Set([
  'gift-mythic-phoenix',
  'gift-royal-emerald',
  'gift-imperial-palace',
  'gift-golden-lion',
  'gift-lamborghini-svj',
  'gift-ferrari-gt',
  'gift-pharaoh-chariot',
  'gift-diamond-sphinx',
  'gift-golden-scarab',
  'gift-egygram-lantern',
  'gift-cyber-pyramid',
  'gift-egygram-galaxy',
  'gift-arabian-horse',
  'gift-golden-dragon',
  'gift-space-rocket',
  'gift-luxury-watch',
]);
export type GiftMotionStyle =
  | 'car-drift'
  | 'beast-roar'
  | 'aerial-soar'
  | 'royal-descend'
  | 'cosmic-blast'
  | 'jewel-pop';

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

export const NATIVE_GIFT_CATEGORIES: { id: NativeGiftFilterTab; label: string }[] = [
  { id: 'featured', label: 'حصرية إيجي غرام والأشهر' },
  { id: 'all', label: 'الكل (71)' },
  { id: 'supercars', label: 'سيارات وعربات (11)' },
  { id: 'mythic', label: 'أساطير وفضاء (10)' },
  { id: 'royal', label: 'ملكي وتراثي (13)' },
  { id: 'landmarks', label: 'معالم ويخوت (10)' },
  { id: 'romance', label: 'مجوهرات وزمرد (13)' },
  { id: 'classic', label: 'سريعة (14)' },
];

export const NATIVE_GIFT_CATALOG: NativeGiftItem[] = [
  // --- Daily & Classic (14) ---
  { id: 'gift-red-heart', name: 'قلب أحمر', subtitle: 'قلب ياقوتي 3D', starsCost: 1, tier: 'classic', category: 'classic', motion: 'jewel-pop', accentColor: '#E11D48', burstTag: 'دعم سريع', source: require('../../assets/gifts/gift-red-heart.webp') as number },
  { id: 'gift-mint-tea', name: 'شاي نعناع', subtitle: 'شاي نعناع مصري ذهبي', starsCost: 2, tier: 'classic', category: 'classic', motion: 'jewel-pop', accentColor: '#16A34A', burstTag: 'أصالة مصرية', source: require('../../assets/gifts/gift-mint-tea.webp') as number },
  { id: 'gift-gold-chocolate', name: 'شوكولاتة', subtitle: 'شوكولاتة برقائق الذهب', starsCost: 3, tier: 'classic', category: 'classic', motion: 'jewel-pop', accentColor: '#B45309', burstTag: 'ذوق رفيع', source: require('../../assets/gifts/gift-gold-chocolate.webp') as number },
  { id: 'gift-velvet-rose', name: 'وردة', subtitle: 'وردة مخملية بالذهب', starsCost: 5, tier: 'classic', category: 'classic', motion: 'jewel-pop', accentColor: '#E11D48', burstTag: 'إهداء راقٍ', source: require('../../assets/gifts/gift-velvet-rose.webp') as number },
  { id: 'gift-ice-cream', name: 'آيس كريم', subtitle: 'آيس كريم ذهبي فاخر', starsCost: 8, tier: 'classic', category: 'classic', motion: 'jewel-pop', accentColor: '#F59E0B', burstTag: 'انتعاش فاخر', source: require('../../assets/gifts/gift-ice-cream.webp') as number },
  { id: 'gift-royal-coffee', name: 'قهوة', subtitle: 'إسبريسو أوبسيديان وذهب', starsCost: 10, tier: 'classic', category: 'classic', motion: 'jewel-pop', accentColor: '#D4AF37', burstTag: 'ضيافة فاخرة', source: require('../../assets/gifts/gift-royal-coffee.webp') as number },
  { id: 'gift-party-balloons', name: 'بالونات', subtitle: 'بالونات هيليوم ذهبية', starsCost: 12, tier: 'classic', category: 'classic', motion: 'aerial-soar', accentColor: '#EF4444', burstTag: 'احتفال لايف', source: require('../../assets/gifts/gift-party-balloons.webp') as number },
  { id: 'gift-glow-star', name: 'نجمة مضيئة', subtitle: 'نجمة ذهب وألماس 3D', starsCost: 15, tier: 'classic', category: 'classic', motion: 'cosmic-blast', accentColor: '#F59E0B', burstTag: 'نجم اللحظة', source: require('../../assets/gifts/gift-glow-star.webp') as number },
  { id: 'gift-crystal-butterfly', name: 'فراشة', subtitle: 'فراشة كريستال وذهب', starsCost: 18, tier: 'classic', category: 'classic', motion: 'aerial-soar', accentColor: '#0284C7', burstTag: 'تحليق ناعم', source: require('../../assets/gifts/gift-crystal-butterfly.webp') as number },
  { id: 'gift-ruby-heart', name: 'ياقوت', subtitle: 'قلب ياقوت قرمزي 3D', starsCost: 20, tier: 'classic', category: 'romance', motion: 'cosmic-blast', accentColor: '#DC2626', burstTag: 'جوهرة نادرة', source: require('../../assets/gifts/gift-ruby-heart.webp') as number },
  { id: 'gift-studio-mic', name: 'ميكروفون', subtitle: 'ميكروفون استوديو ذهبي', starsCost: 25, tier: 'classic', category: 'classic', motion: 'jewel-pop', accentColor: '#D4AF37', burstTag: 'صوت النجوم', source: require('../../assets/gifts/gift-studio-mic.webp') as number },
  { id: 'gift-pro-camera', name: 'كاميرا', subtitle: 'كاميرا سينما احترافية', starsCost: 28, tier: 'classic', category: 'classic', motion: 'jewel-pop', accentColor: '#94A3B8', burstTag: 'عدسة سينمائية', source: require('../../assets/gifts/gift-pro-camera.webp') as number },
  { id: 'gift-gold-headphones', name: 'سماعة ذهب', subtitle: 'سماعة استوديو ذهبية', starsCost: 30, tier: 'classic', category: 'classic', motion: 'jewel-pop', accentColor: '#D4AF37', burstTag: 'إيقاع فاخر', source: require('../../assets/gifts/gift-gold-headphones.webp') as number },
  { id: 'gift-emerald-perfume', name: 'عطر', subtitle: 'قارورة عطر كريستال', starsCost: 35, tier: 'classic', category: 'romance', motion: 'jewel-pop', accentColor: '#C89B3C', burstTag: 'إصدار خاص', source: require('../../assets/gifts/gift-emerald-perfume.webp') as number },
  { id: 'gift-aviator-shades', name: 'نظارة شمس', subtitle: 'نظارة أفياتور ذهبية', starsCost: 40, tier: 'classic', category: 'classic', motion: 'jewel-pop', accentColor: '#D97706', burstTag: 'إطلالة نجم', source: require('../../assets/gifts/gift-aviator-shades.webp') as number },
  { id: 'gift-birthday-cake', name: 'كعكة احتفال', subtitle: 'كعكة فاخرة وشموع ذهب', starsCost: 45, tier: 'classic', category: 'classic', motion: 'royal-descend', accentColor: '#F59E0B', burstTag: 'احتفال ملكي', source: require('../../assets/gifts/gift-birthday-cake.webp') as number },

  // --- Romance, Jewels & Royal Starters ---
  { id: 'gift-diamond-ring', name: 'خاتم ألماس', subtitle: 'سوليتير بلاتينيوم وألماس', starsCost: 50, tier: 'classic', category: 'romance', motion: 'cosmic-blast', accentColor: '#E2E8F0', burstTag: 'فخامة خالدة', source: require('../../assets/gifts/gift-diamond-ring.webp') as number },
  { id: 'gift-rose-bouquet', name: 'باقة ورد', subtitle: 'باقة ورد مخملي وذهب', starsCost: 60, tier: 'classic', category: 'romance', motion: 'jewel-pop', accentColor: '#BE123C', burstTag: 'باقة فاخرة', source: require('../../assets/gifts/gift-rose-bouquet.webp') as number },
  { id: 'gift-golden-lion', name: 'أسد ذهبي', subtitle: 'زئير وموجات صدمة 3D', starsCost: 75, tier: 'classic', category: 'royal', motion: 'beast-roar', accentColor: '#D97706', burstTag: 'زئير ملكي 3D', source: require('../../assets/gifts/gift-golden-lion.webp') as number },
  { id: 'gift-luxury-giftbox', name: 'صندوق هدايا', subtitle: 'صندوق هدايا ملكي', starsCost: 80, tier: 'classic', category: 'romance', motion: 'jewel-pop', accentColor: '#D4AF37', burstTag: 'مفاجأة فاخرة', source: require('../../assets/gifts/gift-luxury-giftbox.webp') as number },
  { id: 'gift-ocean-pearl', name: 'لؤلؤة', subtitle: 'لؤلؤة نادرة في محارة ذهب', starsCost: 90, tier: 'classic', category: 'romance', motion: 'cosmic-blast', accentColor: '#F1F5F9', burstTag: 'درّة البحار', source: require('../../assets/gifts/gift-ocean-pearl.webp') as number },
  { id: 'gift-royal-falcon', name: 'صقر', subtitle: 'الصقر المصري الذهبي', starsCost: 100, tier: 'limited', category: 'royal', motion: 'aerial-soar', accentColor: '#E5A00D', burstTag: 'رمز الأصالة', totalEdition: 1000, remaining: 920, source: require('../../assets/gifts/gift-royal-falcon.webp') as number },
  { id: 'gift-egygram-lantern', name: 'فانوس إيجي غرام', subtitle: 'فانوس كريستال بشعلة حية', starsCost: 120, tier: 'limited', category: 'royal', motion: 'jewel-pop', accentColor: '#F59E0B', burstTag: 'إشراقة إيجي غرام', totalEdition: 1000, remaining: 1000, source: require('../../assets/gifts/gift-egygram-lantern.webp') as number },
  { id: 'gift-crystal-heart', name: 'قلب كريستال', subtitle: 'قلب كريستال ألماسي', starsCost: 120, tier: 'classic', category: 'romance', motion: 'cosmic-blast', accentColor: '#38BDF8', burstTag: 'نقاء ألماسي', source: require('../../assets/gifts/gift-crystal-heart.webp') as number },
  { id: 'gift-heart-key', name: 'مفتاح القلب', subtitle: 'مفتاح ذهب وياقوت', starsCost: 140, tier: 'classic', category: 'romance', motion: 'jewel-pop', accentColor: '#D4AF37', burstTag: 'رمز الوفاء', source: require('../../assets/gifts/gift-heart-key.webp') as number },
  { id: 'gift-royal-crown', name: 'تاج ملكي', subtitle: 'تاج إمبراطوري 3D', starsCost: 150, tier: 'limited', category: 'royal', motion: 'royal-descend', accentColor: '#F59E0B', burstTag: 'تتويج ملكي', totalEdition: 800, remaining: 685, source: require('../../assets/gifts/gift-royal-crown.webp') as number },
  { id: 'gift-gold-butterfly', name: 'فراشة ذهب', subtitle: 'فراشة ذهب مرصّعة', starsCost: 160, tier: 'limited', category: 'romance', motion: 'aerial-soar', accentColor: '#F59E0B', burstTag: 'تحليق ذهبي', totalEdition: 900, remaining: 900, source: require('../../assets/gifts/gift-gold-butterfly.webp') as number },
  { id: 'gift-pharaoh-ankh', name: 'مفتاح الحياة', subtitle: 'عنخ فرعوني بالذهب', starsCost: 180, tier: 'limited', category: 'royal', motion: 'royal-descend', accentColor: '#0EA5E9', burstTag: 'تراث مصري', totalEdition: 800, remaining: 800, source: require('../../assets/gifts/gift-pharaoh-ankh.webp') as number },
  { id: 'gift-luxury-watch', name: 'ساعة سويسرية', subtitle: 'توربيون ذهب وردي', starsCost: 200, tier: 'limited', category: 'romance', motion: 'cosmic-blast', accentColor: '#C89B3C', burstTag: 'دقة سويسرية', totalEdition: 600, remaining: 480, source: require('../../assets/gifts/gift-luxury-watch.webp') as number },
  { id: 'gift-princess-tiara', name: 'تاج أميرة', subtitle: 'تاج بلاتينيوم وألماس', starsCost: 220, tier: 'limited', category: 'romance', motion: 'royal-descend', accentColor: '#CBD5E1', burstTag: 'تتويج أنيق', totalEdition: 700, remaining: 700, source: require('../../assets/gifts/gift-princess-tiara.webp') as number },
  { id: 'gift-golden-scarab', name: 'جعران الذهب', subtitle: 'أجنحة زمرد ترفرف 3D', starsCost: 250, tier: 'limited', category: 'royal', motion: 'aerial-soar', accentColor: '#10B981', burstTag: 'تحفة إيجي غرام', totalEdition: 750, remaining: 750, source: require('../../assets/gifts/gift-golden-scarab.webp') as number },
  { id: 'gift-pharaoh-sword', name: 'سيف فرعوني', subtitle: 'سيف خوبيش ذهبي', starsCost: 280, tier: 'limited', category: 'royal', motion: 'royal-descend', accentColor: '#D4AF37', burstTag: 'هيبة الفراعنة', totalEdition: 500, remaining: 500, source: require('../../assets/gifts/gift-pharaoh-sword.webp') as number },
  { id: 'gift-royal-emerald', name: 'زمردة ملكية', subtitle: 'زمردة كولومبية وألماس 3D', starsCost: 300, tier: 'limited', category: 'romance', motion: 'cosmic-blast', accentColor: '#10B981', burstTag: 'جوهرة الزمرد 3D', totalEdition: 600, remaining: 600, source: require('../../assets/gifts/gift-royal-emerald.webp') as number },
  { id: 'gift-diamond-necklace', name: 'عقد ألماس', subtitle: 'عقد بلاتينيوم وزمرد', starsCost: 350, tier: 'limited', category: 'romance', motion: 'cosmic-blast', accentColor: '#10B981', burstTag: 'مجوهرات راقية', totalEdition: 500, remaining: 500, source: require('../../assets/gifts/gift-diamond-necklace.webp') as number },

  // --- Supercars, Heritage & Beasts ---
  { id: 'gift-superbike', name: 'دراجة نارية', subtitle: 'انطلاق ناري بشرار', starsCost: 400, tier: 'limited', category: 'supercars', motion: 'car-drift', accentColor: '#DC2626', burstTag: 'انطلاق ناري', totalEdition: 450, remaining: 450, source: require('../../assets/gifts/gift-superbike.webp') as number },
  { id: 'gift-nile-felucca', name: 'مركب نيلي', subtitle: 'فلوكة نيلية ذهبية', starsCost: 450, tier: 'limited', category: 'royal', motion: 'aerial-soar', accentColor: '#B45309', burstTag: 'نسيم النيل', totalEdition: 400, remaining: 400, source: require('../../assets/gifts/gift-nile-felucca.webp') as number },
  { id: 'gift-ferrari-gt', name: 'فيراري', subtitle: 'دريفت ودخان ولهب V12', starsCost: 500, tier: 'limited', category: 'supercars', motion: 'car-drift', accentColor: '#DC2626', burstTag: 'دريفت فيراري', totalEdition: 300, remaining: 242, source: require('../../assets/gifts/gift-ferrari-gt.webp') as number },
  { id: 'gift-tut-mask', name: 'قناع توت', subtitle: 'قناع توت عنخ آمون ذهبي', starsCost: 650, tier: 'limited', category: 'royal', motion: 'royal-descend', accentColor: '#EAB308', burstTag: 'كنز الملوك', totalEdition: 350, remaining: 350, source: require('../../assets/gifts/gift-tut-mask.webp') as number },
  { id: 'gift-porsche-gt', name: 'بورش', subtitle: 'دخول وتفحيط بورش GT3', starsCost: 700, tier: 'limited', category: 'supercars', motion: 'car-drift', accentColor: '#94A3B8', burstTag: 'سرعة فائقة', totalEdition: 300, remaining: 300, source: require('../../assets/gifts/gift-porsche-gt.webp') as number },
  { id: 'gift-arabian-horse', name: 'حصان عربي', subtitle: 'اندفاع حصان عربي أصيل', starsCost: 850, tier: 'limited', category: 'royal', motion: 'beast-roar', accentColor: '#D4AF37', burstTag: 'أصالة وقوة', totalEdition: 300, remaining: 300, source: require('../../assets/gifts/gift-arabian-horse.webp') as number },
  { id: 'gift-speedboat', name: 'قارب سريع', subtitle: 'انطلاق بحري سريع', starsCost: 900, tier: 'limited', category: 'landmarks', motion: 'car-drift', accentColor: '#0284C7', burstTag: 'انطلاق بحري', totalEdition: 250, remaining: 250, source: require('../../assets/gifts/gift-speedboat.webp') as number },
  { id: 'gift-lamborghini-svj', name: 'لامبورجيني', subtitle: 'دخول ناري بدخان وانفجارات', starsCost: 1000, tier: 'premium', category: 'supercars', motion: 'car-drift', accentColor: '#F59E0B', burstTag: 'دخول ناري VIP', totalEdition: 200, remaining: 164, source: require('../../assets/gifts/gift-lamborghini-svj.webp') as number },
  { id: 'gift-snow-wolf', name: 'ذئب ثلجي', subtitle: 'عواء القطب وموجات طاقة', starsCost: 1400, tier: 'premium', category: 'mythic', motion: 'beast-roar', accentColor: '#38BDF8', burstTag: 'عواء القطب', totalEdition: 180, remaining: 180, source: require('../../assets/gifts/gift-snow-wolf.webp') as number },
  { id: 'gift-mythic-phoenix', name: 'عنقاء', subtitle: 'تحليق ناري أسطوري', starsCost: 1500, tier: 'premium', category: 'mythic', motion: 'aerial-soar', accentColor: '#F97316', burstTag: 'تحليق أسطوري', totalEdition: 150, remaining: 118, source: require('../../assets/gifts/gift-mythic-phoenix.webp') as number },
  { id: 'gift-g-wagon', name: 'مرسيدس G-Class', subtitle: 'دخول مهيب بدخان نيترو', starsCost: 1600, tier: 'premium', category: 'supercars', motion: 'car-drift', accentColor: '#D4AF37', burstTag: 'هيبة الشارع', totalEdition: 160, remaining: 160, source: require('../../assets/gifts/gift-g-wagon.webp') as number },
  { id: 'gift-white-tiger', name: 'نمر أبيض', subtitle: 'هجوم النمر الملكي 3D', starsCost: 1800, tier: 'premium', category: 'mythic', motion: 'beast-roar', accentColor: '#38BDF8', burstTag: 'هجوم النمر', totalEdition: 150, remaining: 150, source: require('../../assets/gifts/gift-white-tiger.webp') as number },
  { id: 'gift-vip-helicopter', name: 'هليكوبتر', subtitle: 'تحليق جوي فوق البث', starsCost: 2000, tier: 'premium', category: 'landmarks', motion: 'aerial-soar', accentColor: '#D4AF37', burstTag: 'وصول جوي VIP', totalEdition: 140, remaining: 140, source: require('../../assets/gifts/gift-vip-helicopter.webp') as number },
  { id: 'gift-royal-throne', name: 'عرش ملكي', subtitle: 'عرش الذهب والمخمل', starsCost: 2200, tier: 'premium', category: 'royal', motion: 'royal-descend', accentColor: '#DC2626', burstTag: 'عرش الإمبراطور', totalEdition: 120, remaining: 120, source: require('../../assets/gifts/gift-royal-throne.webp') as number },
  { id: 'gift-mclaren-p1', name: 'مكلارين', subtitle: 'انفجار تيربو وسرعة خارقة', starsCost: 2500, tier: 'premium', category: 'supercars', motion: 'car-drift', accentColor: '#F97316', burstTag: 'انفجار تيربو', totalEdition: 120, remaining: 120, source: require('../../assets/gifts/gift-mclaren-p1.webp') as number },
  { id: 'gift-space-rocket', name: 'صاروخ فضائي', subtitle: 'إطلاق نفاث بلهب ذهبي', starsCost: 2800, tier: 'premium', category: 'mythic', motion: 'aerial-soar', accentColor: '#F59E0B', burstTag: 'إطلاق فضائي', totalEdition: 120, remaining: 120, source: require('../../assets/gifts/gift-space-rocket.webp') as number },
  { id: 'gift-private-jet', name: 'طائرة خاصة', subtitle: 'اختراق جوي نفاث VIP', starsCost: 3000, tier: 'premium', category: 'landmarks', motion: 'aerial-soar', accentColor: '#CBD5E1', burstTag: 'نخبة العالم', totalEdition: 100, remaining: 74, source: require('../../assets/gifts/gift-private-jet.webp') as number },
  { id: 'gift-rolls-royce', name: 'رولز رويس', subtitle: 'موكب فخامة ملكي', starsCost: 3500, tier: 'premium', category: 'supercars', motion: 'car-drift', accentColor: '#D4AF37', burstTag: 'قمة الفخامة', totalEdition: 90, remaining: 90, source: require('../../assets/gifts/gift-rolls-royce.webp') as number },
  { id: 'gift-blazing-meteor', name: 'نيزك مشتعل', subtitle: 'اصطدام ناري وانفجار', starsCost: 3800, tier: 'premium', category: 'mythic', motion: 'aerial-soar', accentColor: '#F97316', burstTag: 'اصطدام ناري', totalEdition: 90, remaining: 90, source: require('../../assets/gifts/gift-blazing-meteor.webp') as number },
  { id: 'gift-eiffel-tower', name: 'برج إيفل', subtitle: 'ألعاب نارية ذهبية', starsCost: 4000, tier: 'premium', category: 'landmarks', motion: 'royal-descend', accentColor: '#F59E0B', burstTag: 'سحر باريس', totalEdition: 80, remaining: 80, source: require('../../assets/gifts/gift-eiffel-tower.webp') as number },
  { id: 'gift-diamond-sphinx', name: 'أبو الهول الألماسي', subtitle: 'كريستال ألماسي وذهب 3D', starsCost: 4200, tier: 'premium', category: 'royal', motion: 'royal-descend', accentColor: '#38BDF8', burstTag: 'أسطورة مصرية 3D', totalEdition: 60, remaining: 60, source: require('../../assets/gifts/gift-diamond-sphinx.webp') as number },
  { id: 'gift-formula-one', name: 'فورمولا 1', subtitle: 'انطلاق برق وانفجار شرر', starsCost: 4500, tier: 'premium', category: 'supercars', motion: 'car-drift', accentColor: '#EF4444', burstTag: 'سرعة البرق', totalEdition: 75, remaining: 75, source: require('../../assets/gifts/gift-formula-one.webp') as number },

  // --- Ultra-VIP Legends (5,000★ – 50,000★) ---
  { id: 'gift-cyber-pyramid', name: 'هرم الجيزة', subtitle: 'هرم المستقبل الكريستالي', starsCost: 5000, tier: 'premium', category: 'royal', motion: 'royal-descend', accentColor: '#38BDF8', burstTag: 'تحفة المستقبل', totalEdition: 50, remaining: 38, source: require('../../assets/gifts/gift-cyber-pyramid.webp') as number },
  { id: 'gift-mega-yacht', name: 'يخت فاخر', subtitle: 'يخت المليارديرات 3D', starsCost: 6000, tier: 'premium', category: 'landmarks', motion: 'royal-descend', accentColor: '#0EA5E9', burstTag: 'يخت المليارديرات', totalEdition: 50, remaining: 50, source: require('../../assets/gifts/gift-mega-yacht.webp') as number },
  { id: 'gift-saturn-planet', name: 'كوكب زحل', subtitle: 'مدار كوني ذهبي', starsCost: 6500, tier: 'premium', category: 'mythic', motion: 'cosmic-blast', accentColor: '#D97706', burstTag: 'مدار كوني', totalEdition: 45, remaining: 45, source: require('../../assets/gifts/gift-saturn-planet.webp') as number },
  { id: 'gift-pharaoh-chariot', name: 'عربة فرعونية نارية', subtitle: 'عجلات نارية وانفجارات 3D', starsCost: 6800, tier: 'premium', category: 'supercars', motion: 'car-drift', accentColor: '#F59E0B', burstTag: 'عاصفة الفراعنة', totalEdition: 40, remaining: 40, source: require('../../assets/gifts/gift-pharaoh-chariot.webp') as number },
  { id: 'gift-bugatti-hyper', name: 'بوجاتي', subtitle: 'بوجاتي W16 بعاصفة نيترو', starsCost: 7500, tier: 'premium', category: 'supercars', motion: 'car-drift', accentColor: '#D4AF37', burstTag: 'أسطورة السرعة', totalEdition: 25, remaining: 18, source: require('../../assets/gifts/gift-bugatti-hyper.webp') as number },
  { id: 'gift-burj-khalifa', name: 'برج خليفة', subtitle: 'قمة السحاب بألعاب نارية', starsCost: 8500, tier: 'premium', category: 'landmarks', motion: 'royal-descend', accentColor: '#38BDF8', burstTag: 'قمة السحاب', totalEdition: 35, remaining: 35, source: require('../../assets/gifts/gift-burj-khalifa.webp') as number },
  { id: 'gift-golden-dragon', name: 'تنين ذهبي', subtitle: 'تنين أسطوري بعاصفة نار', starsCost: 9000, tier: 'premium', category: 'mythic', motion: 'beast-roar', accentColor: '#F59E0B', burstTag: 'غضب التنين 3D', totalEdition: 30, remaining: 30, source: require('../../assets/gifts/gift-golden-dragon.webp') as number },
  { id: 'gift-imperial-palace', name: 'قصر', subtitle: 'قصر المستقبل الإمبراطوري', starsCost: 10000, tier: 'premium', category: 'landmarks', motion: 'royal-descend', accentColor: '#FBBF24', burstTag: 'القمة الإمبراطورية', totalEdition: 10, remaining: 7, source: require('../../assets/gifts/gift-imperial-palace.webp') as number },
  { id: 'gift-flying-car', name: 'سيارة طائرة', subtitle: 'دخول ليزر مستقبلي', starsCost: 12000, tier: 'premium', category: 'supercars', motion: 'car-drift', accentColor: '#06B6D4', burstTag: 'سيارة المستقبل', totalEdition: 20, remaining: 20, source: require('../../assets/gifts/gift-flying-car.webp') as number },
  { id: 'gift-cruise-ship', name: 'سفينة كروز', subtitle: 'سفينة كروز ملكية مضيئة', starsCost: 14000, tier: 'premium', category: 'landmarks', motion: 'royal-descend', accentColor: '#0284C7', burstTag: 'رحلة الملوك', totalEdition: 18, remaining: 18, source: require('../../assets/gifts/gift-cruise-ship.webp') as number },
  { id: 'gift-private-island', name: 'جزيرة خاصة', subtitle: 'جزيرة استوائية خاصة', starsCost: 15000, tier: 'premium', category: 'landmarks', motion: 'royal-descend', accentColor: '#10B981', burstTag: 'فردوس خاص', totalEdition: 15, remaining: 15, source: require('../../assets/gifts/gift-private-island.webp') as number },
  { id: 'gift-starship', name: 'مركبة فضائية', subtitle: 'قفزة بسرعة الضوء 3D', starsCost: 18000, tier: 'premium', category: 'mythic', motion: 'aerial-soar', accentColor: '#38BDF8', burstTag: 'قفزة ضوئية', totalEdition: 12, remaining: 12, source: require('../../assets/gifts/gift-starship.webp') as number },
  { id: 'gift-future-city', name: 'مدينة مستقبلية', subtitle: 'عاصمة المستقبل العائمة', starsCost: 25000, tier: 'premium', category: 'landmarks', motion: 'royal-descend', accentColor: '#06B6D4', burstTag: 'عاصمة المستقبل', totalEdition: 10, remaining: 10, source: require('../../assets/gifts/gift-future-city.webp') as number },
  { id: 'gift-black-hole', name: 'ثقب أسود', subtitle: 'دوامة جاذبية كونية', starsCost: 30000, tier: 'premium', category: 'mythic', motion: 'cosmic-blast', accentColor: '#F59E0B', burstTag: 'جاذبية كونية', totalEdition: 8, remaining: 8, source: require('../../assets/gifts/gift-black-hole.webp') as number },
  { id: 'gift-egygram-galaxy', name: 'مجرة إيجي غرام', subtitle: 'أعلى هدية كونية (50,000 ★)', starsCost: 50000, tier: 'premium', category: 'mythic', motion: 'cosmic-blast', accentColor: '#38BDF8', burstTag: 'سوبرنوفا إيجي غرام', totalEdition: 5, remaining: 5, source: require('../../assets/gifts/gift-egygram-galaxy.webp') as number },
];

export function getNativeGiftById(idOrName?: string): NativeGiftItem {
  if (idOrName) {
    const exact = NATIVE_GIFT_CATALOG.find((g) => g.id === idOrName || g.name === idOrName);
    if (exact) return exact;
    const key = idOrName.toLowerCase();
    const partial = NATIVE_GIFT_CATALOG.find((g) => key.includes(g.name.toLowerCase()) || key.includes(g.id.replace('gift-', '')));
    if (partial) return partial;
  }
  return NATIVE_GIFT_CATALOG.find((g) => g.id === 'gift-royal-crown') || NATIVE_GIFT_CATALOG[0];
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
  { id: 'boost_5', storeProductId: 'com.egygram.promote.5', priceUsdLabel: '$4.99', budgetUsd: 5, durationLabel: '24 ساعة', estViewsLabel: '3.5K – 6K مشاهدة' },
  { id: 'boost_10', storeProductId: 'com.egygram.promote.10', priceUsdLabel: '$9.99', budgetUsd: 10, durationLabel: 'يومان', estViewsLabel: '8K – 14K مشاهدة', popular: true },
  { id: 'boost_25', storeProductId: 'com.egygram.promote.25', priceUsdLabel: '$24.99', budgetUsd: 25, durationLabel: '4 أيام', estViewsLabel: '22K – 38K مشاهدة' },
  { id: 'boost_50', storeProductId: 'com.egygram.promote.50', priceUsdLabel: '$49.99', budgetUsd: 50, durationLabel: '7 أيام', estViewsLabel: '48K – 80K مشاهدة' },
  { id: 'boost_100', storeProductId: 'com.egygram.promote.100', priceUsdLabel: '$99.99', budgetUsd: 100, durationLabel: '14 يوماً', estViewsLabel: '100K – 170K مشاهدة' },
];
