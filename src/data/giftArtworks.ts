import type { GiftItem } from '../types/social';

export type GiftCategory = 'classic' | 'romance' | 'royal' | 'supercars' | 'landmarks' | 'mythic';
export type GiftFilterTab = 'featured' | 'all' | GiftCategory;
export type GiftMotionStyle =
  | 'car-drift'
  | 'beast-roar'
  | 'aerial-soar'
  | 'royal-descend'
  | 'cosmic-blast'
  | 'jewel-pop';

export const GIFT_ASSET_VERSION = 'v20';

export const FEATURED_SIGNATURE_GIFT_IDS = new Set([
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

export interface GiftThemeMeta {
  id: string;
  name: string;
  starsCost: number;
  tier: 'classic' | 'limited' | 'premium';
  totalEdition?: number;
  remaining?: number;
  image: string;
  alphaVideoUrl?: string;
  burstTag: string;
  category: GiftCategory;
  motion: GiftMotionStyle;
  accentColor: string;
  particleColors: string[];
  subtitle: string;
}

export const GIFT_CATEGORY_TABS: { id: GiftFilterTab; label: string }[] = [
  { id: 'featured', label: 'حصرية إيجي غرام والأشهر' },
  { id: 'all', label: 'الكل (71)' },
  { id: 'supercars', label: 'سيارات وعربات (11)' },
  { id: 'mythic', label: 'أساطير وفضاء (10)' },
  { id: 'royal', label: 'ملكي وتراثي (13)' },
  { id: 'landmarks', label: 'معالم ويخوت (10)' },
  { id: 'romance', label: 'مجوهرات وزمرد (13)' },
  { id: 'classic', label: 'سريعة (14)' },
];

type RawGiftSpec = [
  id: string,
  name: string,
  starsCost: number,
  tier: 'classic' | 'limited' | 'premium',
  category: GiftCategory,
  motion: GiftMotionStyle,
  accentColor: string,
  particleColors: string[],
  burstTag: string,
  subtitle: string,
  totalEdition?: number,
  remaining?: number,
];

const RAW_66_GIFTS: RawGiftSpec[] = [
  // --- Daily & Classic (14) ---
  ['gift-red-heart', 'قلب أحمر', 1, 'classic', 'classic', 'jewel-pop', '#E11D48', ['#F43F5E', '#FB7185', '#FFFFFF'], 'دعم سريع', 'قلب ياقوتي لامع لدعم المبدعين'],
  ['gift-mint-tea', 'شاي نعناع', 2, 'classic', 'classic', 'jewel-pop', '#16A34A', ['#22C55E', '#FBBF24', '#FFFFFF'], 'أصالة مصرية', 'كوب شاي نعناع في حامل ذهبي فاخر'],
  ['gift-gold-chocolate', 'شوكولاتة', 3, 'classic', 'classic', 'jewel-pop', '#B45309', ['#F59E0B', '#FDE68A', '#FFFFFF'], 'ذوق رفيع', 'علبة شوكولاتة داكنة برقائق الذهب'],
  ['gift-velvet-rose', 'وردة', 5, 'classic', 'classic', 'jewel-pop', '#E11D48', ['#F43F5E', '#FBBF24', '#FFFFFF'], 'إهداء راقٍ', 'وردة مخملية مطعّمة بالذهب عيار 24'],
  ['gift-ice-cream', 'آيس كريم', 8, 'classic', 'classic', 'jewel-pop', '#F59E0B', ['#FDE68A', '#F59E0B', '#FFFFFF'], 'انتعاش فاخر', 'آيس كريم فانيليا وكراميل برقائق الذهب'],
  ['gift-royal-coffee', 'قهوة', 10, 'classic', 'classic', 'jewel-pop', '#D4AF37', ['#F59E0B', '#FDE68A', '#FFFFFF'], 'ضيافة فاخرة', 'إسبريسو أوبسيديان بحواف ذهبية خالصة'],
  ['gift-party-balloons', 'بالونات', 12, 'classic', 'classic', 'aerial-soar', '#EF4444', ['#EF4444', '#FBBF24', '#FFFFFF'], 'احتفال لايف', 'بالونات هيليوم ذهبية وحمراء متطايرة'],
  ['gift-glow-star', 'نجمة مضيئة', 15, 'classic', 'classic', 'cosmic-blast', '#F59E0B', ['#FDE047', '#F59E0B', '#FFFFFF'], 'نجم اللحظة', 'نجمة ذهبية مرصّعة بالألماس المتألق'],
  ['gift-crystal-butterfly', 'فراشة', 18, 'classic', 'classic', 'aerial-soar', '#0284C7', ['#38BDF8', '#BAE6FD', '#FBBF24'], 'تحليق ناعم', 'فراشة كريستال ياقوتي بأجنحة ذهبية'],
  ['gift-studio-mic', 'ميكروفون', 25, 'classic', 'classic', 'jewel-pop', '#D4AF37', ['#FBBF24', '#E2E8F0', '#FFFFFF'], 'صوت النجوم', 'ميكروفون استوديو احترافي بالذهب والأسود'],
  ['gift-pro-camera', 'كاميرا', 28, 'classic', 'classic', 'jewel-pop', '#94A3B8', ['#FFFFFF', '#FBBF24', '#94A3B8'], 'عدسة سينمائية', 'كاميرا سينما احترافية بلمسات ذهبية'],
  ['gift-gold-headphones', 'سماعة ذهب', 30, 'classic', 'classic', 'jewel-pop', '#D4AF37', ['#F59E0B', '#FDE68A', '#FFFFFF'], 'إيقاع فاخر', 'سماعة استوديو جلدية مطعّمة بالذهب'],
  ['gift-aviator-shades', 'نظارة شمس', 40, 'classic', 'classic', 'jewel-pop', '#D97706', ['#FBBF24', '#FFFFFF', '#94A3B8'], 'إطلالة نجم', 'نظارة أفياتور ذهبية فاخرة'],
  ['gift-birthday-cake', 'كعكة احتفال', 45, 'classic', 'classic', 'royal-descend', '#F59E0B', ['#FDE047', '#F43F5E', '#FFFFFF'], 'احتفال ملكي', 'كعكة فاخرة بطبقتين وشموع ذهبية'],

  // --- Romance & High Jewelry (12) ---
  ['gift-ruby-heart', 'ياقوت', 20, 'classic', 'romance', 'cosmic-blast', '#DC2626', ['#EF4444', '#FBBF24', '#FFE4E6'], 'جوهرة نادرة', 'قلب ياقوت قرمزي داخل إطار ذهبي مرصّع'],
  ['gift-emerald-perfume', 'عطر', 35, 'classic', 'romance', 'jewel-pop', '#C89B3C', ['#F59E0B', '#FDE68A', '#E2E8F0'], 'إصدار خاص', 'قارورة كريستال أوبسيديان بإكسير ذهبي'],
  ['gift-diamond-ring', 'خاتم ألماس', 50, 'classic', 'romance', 'cosmic-blast', '#E2E8F0', ['#FFFFFF', '#BAE6FD', '#FDE68A'], 'فخامة خالدة', 'سوليتير بلاتينيوم وألماس نقي عالي النقاء'],
  ['gift-rose-bouquet', 'باقة ورد', 60, 'classic', 'romance', 'jewel-pop', '#BE123C', ['#F43F5E', '#FBBF24', '#FFFFFF'], 'باقة فاخرة', 'باقة ورد مخملي مغلفة بالحرير والذهب'],
  ['gift-luxury-giftbox', 'صندوق هدايا', 80, 'classic', 'romance', 'jewel-pop', '#D4AF37', ['#FBBF24', '#FDE68A', '#FFFFFF'], 'مفاجأة فاخرة', 'صندوق هدايا أسود ملكي بشريط ذهب عيار 24'],
  ['gift-ocean-pearl', 'لؤلؤة', 90, 'classic', 'romance', 'cosmic-blast', '#F1F5F9', ['#FFFFFF', '#FDE68A', '#BAE6FD'], 'درّة البحار', 'لؤلؤة نادرة داخل محارة من الذهب الخالص'],
  ['gift-crystal-heart', 'قلب كريستال', 120, 'classic', 'romance', 'cosmic-blast', '#38BDF8', ['#FFFFFF', '#7DD3FC', '#E0F2FE'], 'نقاء ألماسي', 'قلب كريستال شفاف بقطع ألماسي باهر'],
  ['gift-heart-key', 'مفتاح القلب', 140, 'classic', 'romance', 'jewel-pop', '#D4AF37', ['#FBBF24', '#EF4444', '#FFFFFF'], 'رمز الوفاء', 'مفتاح ملكي ذهبي مرصّع بقلب الياقوت'],
  ['gift-gold-butterfly', 'فراشة ذهب', 160, 'limited', 'romance', 'aerial-soar', '#F59E0B', ['#FDE047', '#F59E0B', '#FFFFFF'], 'تحليق ذهبي', 'فراشة ذهب عيار 24 مرصّعة بالألماس', 900, 900],
  ['gift-luxury-watch', 'ساعة سويسرية', 200, 'limited', 'romance', 'cosmic-blast', '#C89B3C', ['#F59E0B', '#E2E8F0', '#FFFFFF'], 'دقة سويسرية', 'توربيون ميكانيكي مكشوف بالذهب الوردي', 600, 480],
  ['gift-princess-tiara', 'تاج أميرة', 220, 'limited', 'romance', 'royal-descend', '#CBD5E1', ['#FFFFFF', '#BAE6FD', '#FDE68A'], 'تتويج أنيق', 'تاج أميرة من البلاتينيوم والألماس النقي', 700, 700],
  ['gift-royal-emerald', 'زمردة ملكية', 300, 'limited', 'romance', 'cosmic-blast', '#10B981', ['#10B981', '#34D399', '#FDE047', '#FFFFFF'], 'جوهرة الزمرد 3D', 'زمردة كولومبية ملكية بقطع مثمّن وإطار ذهب وألماس', 600, 600],
  ['gift-diamond-necklace', 'عقد ألماس', 350, 'limited', 'romance', 'cosmic-blast', '#10B981', ['#FFFFFF', '#34D399', '#BAE6FD'], 'مجوهرات راقية', 'عقد ألماس بلاتينيوم بزمردة نادرة', 500, 500],

  // --- Egyptian Heritage & Egygram Signature Collectibles (13) ---
  ['gift-golden-lion', 'أسد ذهبي', 75, 'classic', 'royal', 'beast-roar', '#D97706', ['#F59E0B', '#FDE047', '#F97316', '#FFFFFF'], 'زئير ملكي 3D', 'الأسد الملكي الذهبي يدخل بزئير وموجات صدمة'],
  ['gift-royal-falcon', 'صقر', 100, 'limited', 'royal', 'aerial-soar', '#E5A00D', ['#FBBF24', '#38BDF8', '#FFFFFF'], 'رمز الأصالة', 'الصقر المصري الذهبي يرفرف بأجنحة مفرودة', 1000, 920],
  ['gift-egygram-lantern', 'فانوس إيجي غرام', 120, 'limited', 'royal', 'jewel-pop', '#F59E0B', ['#FDE047', '#F59E0B', '#FFFFFF'], 'إشراقة إيجي غرام', 'فانوس كريستالي ملكي بشعلة ذهبية حية حصرية لإيجي غرام', 1000, 1000],
  ['gift-royal-crown', 'تاج ملكي', 150, 'limited', 'royal', 'royal-descend', '#F59E0B', ['#FDE047', '#F59E0B', '#EF4444', '#FFFFFF'], 'تتويج ملكي', 'تاج إمبراطوري من الذهب والألماس والياقوت', 800, 685],
  ['gift-pharaoh-ankh', 'مفتاح الحياة', 180, 'limited', 'royal', 'royal-descend', '#0EA5E9', ['#38BDF8', '#FBBF24', '#FFFFFF'], 'تراث مصري', 'مفتاح الحياة (عنخ) بالذهب واللازورد الملكي', 800, 800],
  ['gift-golden-scarab', 'جعران الذهب', 250, 'limited', 'royal', 'aerial-soar', '#10B981', ['#34D399', '#F59E0B', '#EF4444'], 'تحفة إيجي غرام', 'جعران فرعوني مجنّح يرفرف بأجنحة الزمرد وقرص الياقوت', 750, 750],
  ['gift-pharaoh-sword', 'سيف فرعوني', 280, 'limited', 'royal', 'royal-descend', '#D4AF37', ['#FBBF24', '#EF4444', '#FFFFFF'], 'هيبة الفراعنة', 'سيف خوبيش فرعوني ذهبي بياقوتة ملكية', 500, 500],
  ['gift-nile-felucca', 'مركب نيلي', 450, 'limited', 'royal', 'aerial-soar', '#B45309', ['#F59E0B', '#38BDF8', '#FFFFFF'], 'نسيم النيل', 'مركب فلوكة نيلية فاخرة بشراع ذهبي', 400, 400],
  ['gift-tut-mask', 'قناع توت', 650, 'limited', 'royal', 'royal-descend', '#EAB308', ['#FDE047', '#0284C7', '#FFFFFF'], 'كنز الملوك', 'قناع توت عنخ آمون من الذهب الخالص واللازورد', 350, 350],
  ['gift-arabian-horse', 'حصان عربي', 850, 'limited', 'royal', 'beast-roar', '#D4AF37', ['#FFFFFF', '#FBBF24', '#FDE68A'], 'أصالة وقوة', 'حصان عربي أصيل بسروج ذهبية يندفع ويرفع قوائمه بحيوية', 300, 300],
  ['gift-royal-throne', 'عرش ملكي', 2200, 'premium', 'royal', 'royal-descend', '#DC2626', ['#FDE047', '#EF4444', '#F59E0B'], 'عرش الإمبراطور', 'عرش ملكي من الذهب الخالص والمخمل القرمزي', 120, 120],
  ['gift-diamond-sphinx', 'أبو الهول الألماسي', 4200, 'premium', 'royal', 'royal-descend', '#38BDF8', ['#FFFFFF', '#38BDF8', '#FDE047'], 'أسطورة مصرية 3D', 'أبو الهول منحوت من الكريستال الألماسي والذهب بعيون متوهجة', 60, 60],
  ['gift-cyber-pyramid', 'هرم الجيزة', 5000, 'premium', 'royal', 'royal-descend', '#38BDF8', ['#38BDF8', '#FBBF24', '#FFFFFF', '#7DD3FC'], 'تحفة المستقبل', 'هرم الجيزة الكريستالي العائم بحلقات ضوئية', 50, 38],

  // --- Supercars & Pharaoh Chariot (11) ---
  ['gift-pharaoh-chariot', 'عربة فرعونية نارية', 6800, 'premium', 'supercars', 'car-drift', '#F59E0B', ['#FDE047', '#F97316', '#EF4444', '#FFFFFF'], 'عاصفة الفراعنة', 'عربة فرعونية ذهبية مستقبلية تدخل بعجلات مشتعلة وانفجارات', 40, 40],
  ['gift-superbike', 'دراجة نارية', 400, 'limited', 'supercars', 'car-drift', '#DC2626', ['#EF4444', '#F97316', '#FFFFFF'], 'انطلاق ناري', 'دراجة سباق إيطالية تنطلق بشرار نيترو', 450, 450],
  ['gift-ferrari-gt', 'فيراري', 500, 'limited', 'supercars', 'car-drift', '#DC2626', ['#EF4444', '#F97316', '#FFFFFF', '#FDE047'], 'دريفت فيراري V12', 'فيراري إيطالية تدخل مسرعة بدخان ولهب عادم', 300, 242],
  ['gift-porsche-gt', 'بورش', 700, 'limited', 'supercars', 'car-drift', '#94A3B8', ['#E2E8F0', '#38BDF8', '#F97316'], 'سرعة فائقة', 'بورش 911 GT3 RS تدخل بتفحيط وانفجار نيترو', 300, 300],
  ['gift-lamborghini-svj', 'لامبورجيني', 1000, 'premium', 'supercars', 'car-drift', '#F59E0B', ['#FBBF24', '#F97316', '#FFFFFF', '#EF4444'], 'دخول ناري VIP', 'لامبورجيني ذهبية تدخل مسرعة بانفجارات ودخان', 200, 164],
  ['gift-g-wagon', 'مرسيدس G-Class', 1600, 'premium', 'supercars', 'car-drift', '#D4AF37', ['#FBBF24', '#FFFFFF', '#F97316'], 'هيبة الشارع', 'مرسيدس G-Class سوداء وذهبية بدخول مهيب', 160, 160],
  ['gift-mclaren-p1', 'مكلارين', 2500, 'premium', 'supercars', 'car-drift', '#F97316', ['#F97316', '#FDE047', '#FFFFFF'], 'انفجار تيربو', 'مكلارين P1 خارقة بلهب عادم وسرعة خارقة', 120, 120],
  ['gift-rolls-royce', 'رولز رويس', 3500, 'premium', 'supercars', 'car-drift', '#D4AF37', ['#FDE68A', '#D4AF37', '#FFFFFF'], 'قمة الفخامة', 'رولز رويس فانتوم ملكية بموكب إضاءة فاخر', 90, 90],
  ['gift-formula-one', 'فورمولا 1', 4500, 'premium', 'supercars', 'car-drift', '#EF4444', ['#EF4444', '#FBBF24', '#FFFFFF'], 'سرعة البرق', 'سيارة فورمولا 1 تخترق الشاشة بانفجار شرر', 75, 75],
  ['gift-bugatti-hyper', 'بوجاتي', 7500, 'premium', 'supercars', 'car-drift', '#D4AF37', ['#FDE68A', '#D4AF37', '#FFFFFF', '#38BDF8'], 'أسطورة السرعة', 'بوجاتي شيرون W16 تدخل بعاصفة نيترو ودخان', 25, 18],
  ['gift-flying-car', 'سيارة طائرة', 12000, 'premium', 'supercars', 'car-drift', '#06B6D4', ['#22D3EE', '#38BDF8', '#FFFFFF', '#FBBF24'], 'سيارة المستقبل', 'سيارة مستقبلية طائرة بمحركات ليزر زرقاء', 20, 20],

  // --- Aviation, Yachts & World Landmarks (10) ---
  ['gift-speedboat', 'قارب سريع', 900, 'limited', 'landmarks', 'car-drift', '#0284C7', ['#38BDF8', '#FFFFFF', '#F59E0B'], 'انطلاق بحري', 'قارب سباق خشبي وأسود يشق الأمواج بسرعة', 250, 250],
  ['gift-vip-helicopter', 'هليكوبتر', 2000, 'premium', 'landmarks', 'aerial-soar', '#D4AF37', ['#FBBF24', '#FFFFFF', '#94A3B8'], 'وصول جوي VIP', 'هليكوبتر خاصة سوداء وذهبية تحلّق فوق البث', 140, 140],
  ['gift-private-jet', 'طائرة خاصة', 3000, 'premium', 'landmarks', 'aerial-soar', '#CBD5E1', ['#FFFFFF', '#94A3B8', '#38BDF8', '#FDE68A'], 'نخبة العالم', 'طائرة خاصة نفاثة تخترق الشاشة بدخان نفاث', 100, 74],
  ['gift-eiffel-tower', 'برج إيفل', 4000, 'premium', 'landmarks', 'royal-descend', '#F59E0B', ['#FDE047', '#F59E0B', '#FFFFFF'], 'سحر باريس', 'برج إيفل الذهبي المتلألئ بالألعاب النارية', 80, 80],
  ['gift-mega-yacht', 'يخت فاخر', 6000, 'premium', 'landmarks', 'royal-descend', '#0EA5E9', ['#38BDF8', '#FFFFFF', '#FBBF24'], 'يخت المليارديرات', 'يخت عملاق متعدد الطوابق بإضاءة ذهبية', 50, 50],
  ['gift-burj-khalifa', 'برج خليفة', 8500, 'premium', 'landmarks', 'royal-descend', '#38BDF8', ['#38BDF8', '#FDE047', '#FFFFFF'], 'قمة السحاب', 'برج خليفة المضيء بعرض ألعاب نارية كامل', 35, 35],
  ['gift-imperial-palace', 'قصر', 10000, 'premium', 'landmarks', 'royal-descend', '#FBBF24', ['#FDE047', '#F59E0B', '#FFFFFF', '#FEF08A'], 'القمة الإمبراطورية', 'قصر المستقبل العائم بالرخام وقباب الذهب', 10, 7],
  ['gift-cruise-ship', 'سفينة كروز', 14000, 'premium', 'landmarks', 'royal-descend', '#0284C7', ['#38BDF8', '#FBBF24', '#FFFFFF'], 'رحلة الملوك', 'سفينة كروز عملاقة مضيئة في عرض البحر', 18, 18],
  ['gift-private-island', 'جزيرة خاصة', 15000, 'premium', 'landmarks', 'royal-descend', '#10B981', ['#34D399', '#38BDF8', '#FDE047'], 'فردوس خاص', 'جزيرة استوائية خاصة بفيلا فاخرة وبحيرة فيروزية', 15, 15],
  ['gift-future-city', 'مدينة مستقبلية', 25000, 'premium', 'landmarks', 'royal-descend', '#06B6D4', ['#22D3EE', '#FBBF24', '#FFFFFF'], 'عاصمة المستقبل', 'مدينة مستقبلية عائمة بأبراج الذهب والزجاج', 10, 10],

  // --- Mythic Beasts & Cosmic Legends (10) ---
  ['gift-snow-wolf', 'ذئب ثلجي', 1400, 'premium', 'mythic', 'beast-roar', '#38BDF8', ['#7DD3FC', '#FFFFFF', '#38BDF8'], 'عواء القطب', 'ذئب ثلجي بعيون ياقوتية وعاصفة جليد لامعة', 180, 180],
  ['gift-mythic-phoenix', 'عنقاء', 1500, 'premium', 'mythic', 'aerial-soar', '#F97316', ['#F97316', '#FBBF24', '#EF4444', '#FFFBEB'], 'تحليق أسطوري', 'عنقاء الذهب واللهب تحلّق بأجنحة نارية', 150, 118],
  ['gift-white-tiger', 'نمر أبيض', 1800, 'premium', 'mythic', 'beast-roar', '#38BDF8', ['#FFFFFF', '#38BDF8', '#FBBF24'], 'هجوم النمر', 'نمر أبيض ملكي يقفز بزئير وموجات طاقة', 150, 150],
  ['gift-space-rocket', 'صاروخ فضائي', 2800, 'premium', 'mythic', 'aerial-soar', '#F59E0B', ['#F97316', '#FDE047', '#FFFFFF'], 'إطلاق فضائي', 'صاروخ فضائي ذهبي ينطلق بلهب نفاث قوي', 120, 120],
  ['gift-blazing-meteor', 'نيزك مشتعل', 3800, 'premium', 'mythic', 'aerial-soar', '#F97316', ['#EF4444', '#F97316', '#FDE047'], 'اصطدام ناري', 'نيزك ذهبي مشتعل يخترق الشاشة بانفجار ضخم', 90, 90],
  ['gift-saturn-planet', 'كوكب زحل', 6500, 'premium', 'mythic', 'cosmic-blast', '#D97706', ['#FBBF24', '#FDE68A', '#FFFFFF'], 'مدار كوني', 'كوكب زحل بحلقات الكريستال والغبار الذهبي', 45, 45],
  ['gift-golden-dragon', 'تنين ذهبي', 9000, 'premium', 'mythic', 'beast-roar', '#F59E0B', ['#FDE047', '#F97316', '#EF4444', '#FFFFFF'], 'غضب التنين 3D', 'تنين ذهبي أسطوري ينقض بعاصفة نار وانفجارات', 30, 30],
  ['gift-starship', 'مركبة فضائية', 18000, 'premium', 'mythic', 'aerial-soar', '#38BDF8', ['#38BDF8', '#FBBF24', '#FFFFFF'], 'قفزة ضوئية', 'مركبة فضائية عملاقة تدخل بسرعة الضوء', 12, 12],
  ['gift-black-hole', 'ثقب أسود', 30000, 'premium', 'mythic', 'cosmic-blast', '#F59E0B', ['#F59E0B', '#38BDF8', '#FFFFFF'], 'جاذبية كونية', 'ثقب أسود بهالة ذهبية يبتلع الشاشة في دوامة ضوئية', 8, 8],
  ['gift-egygram-galaxy', 'مجرة إيجي غرام', 50000, 'premium', 'mythic', 'cosmic-blast', '#38BDF8', ['#38BDF8', '#FDE047', '#FFFFFF', '#A855F7'], 'أعلى هدية كونية', 'مجرة إيجي غرام الأسطورية بانفجار سوبرنوفا كامل', 5, 5],
];

const GIFT_ARTWORK_MAP: Record<string, GiftThemeMeta> = {};

export const MASTER_GIFT_CATALOG_66: GiftItem[] = RAW_66_GIFTS.map(
  ([id, name, starsCost, tier, category, motion, accentColor, particleColors, burstTag, subtitle, totalEdition, remaining]) => {
    GIFT_ARTWORK_MAP[id] = {
      id,
      name,
      starsCost,
      tier,
      totalEdition,
      remaining,
      image: `./gifts/${id}.webp?v=${GIFT_ASSET_VERSION}`,
      burstTag,
      category,
      motion,
      accentColor,
      particleColors,
      subtitle,
    };
    return {
      id,
      name,
      starsCost,
      tier,
      totalEdition,
      remaining,
      accentColor,
    };
  }
).sort((a, b) => a.starsCost - b.starsCost);

export const LUXURY_V14_GIFT_IDS = new Set(Object.keys(GIFT_ARTWORK_MAP));
export const ANIMATED_V6_GIFT_IDS = LUXURY_V14_GIFT_IDS;

export function getGiftThemeMeta(giftIdOrName?: string): GiftThemeMeta {
  if (giftIdOrName && GIFT_ARTWORK_MAP[giftIdOrName]) {
    return GIFT_ARTWORK_MAP[giftIdOrName];
  }

  const key = (giftIdOrName || '').trim().toLowerCase();
  if (key) {
    const byName = Object.values(GIFT_ARTWORK_MAP).find(
      (g) => g.name.toLowerCase() === key || g.id.toLowerCase() === key
    );
    if (byName) return byName;
  }

  if (key.includes('زمرد') || key.includes('emerald')) return GIFT_ARTWORK_MAP['gift-royal-emerald'];
  if (key.includes('جعران') || key.includes('scarab')) return GIFT_ARTWORK_MAP['gift-golden-scarab'];
  if (key.includes('فانوس') || key.includes('lantern')) return GIFT_ARTWORK_MAP['gift-egygram-lantern'];
  if (key.includes('الهول') || key.includes('sphinx')) return GIFT_ARTWORK_MAP['gift-diamond-sphinx'];
  if (key.includes('عربة') || key.includes('chariot')) return GIFT_ARTWORK_MAP['gift-pharaoh-chariot'];
  if (key.includes('مجرة') || key.includes('galaxy')) return GIFT_ARTWORK_MAP['gift-egygram-galaxy'];
  if (key.includes('ثقب') || key.includes('black-hole')) return GIFT_ARTWORK_MAP['gift-black-hole'];
  if (key.includes('تنين') || key.includes('dragon')) return GIFT_ARTWORK_MAP['gift-golden-dragon'];
  if (key.includes('قصر') || key.includes('palace')) return GIFT_ARTWORK_MAP['gift-imperial-palace'];
  if (key.includes('بوجاتي') || key.includes('bugatti')) return GIFT_ARTWORK_MAP['gift-bugatti-hyper'];
  if (key.includes('هرم') || key.includes('pyramid')) return GIFT_ARTWORK_MAP['gift-cyber-pyramid'];
  if (key.includes('طائرة') || key.includes('jet')) return GIFT_ARTWORK_MAP['gift-private-jet'];
  if (key.includes('عنقاء') || key.includes('phoenix')) return GIFT_ARTWORK_MAP['gift-mythic-phoenix'];
  if (key.includes('لامبورجيني') || key.includes('lamborghini')) return GIFT_ARTWORK_MAP['gift-lamborghini-svj'];
  if (key.includes('فيراري') || key.includes('ferrari')) return GIFT_ARTWORK_MAP['gift-ferrari-gt'];
  if (key.includes('بورش') || key.includes('porsche')) return GIFT_ARTWORK_MAP['gift-porsche-gt'];
  if (key.includes('رولز') || key.includes('rolls')) return GIFT_ARTWORK_MAP['gift-rolls-royce'];
  if (key.includes('مكلارين') || key.includes('mclaren')) return GIFT_ARTWORK_MAP['gift-mclaren-p1'];
  if (key.includes('فورمولا') || key.includes('formula')) return GIFT_ARTWORK_MAP['gift-formula-one'];
  if (key.includes('نمر') || key.includes('tiger')) return GIFT_ARTWORK_MAP['gift-white-tiger'];
  if (key.includes('ذئب') || key.includes('wolf')) return GIFT_ARTWORK_MAP['gift-snow-wolf'];
  if (key.includes('أسد') || key.includes('lion')) return GIFT_ARTWORK_MAP['gift-golden-lion'];
  if (key.includes('صقر') || key.includes('falcon')) return GIFT_ARTWORK_MAP['gift-royal-falcon'];
  if (key.includes('تاج') || key.includes('crown')) return GIFT_ARTWORK_MAP['gift-royal-crown'];
  if (key.includes('ساعة') || key.includes('watch')) return GIFT_ARTWORK_MAP['gift-luxury-watch'];
  if (key.includes('ألماس') || key.includes('خاتم') || key.includes('diamond')) return GIFT_ARTWORK_MAP['gift-diamond-ring'];
  if (key.includes('عطر') || key.includes('perfume')) return GIFT_ARTWORK_MAP['gift-emerald-perfume'];
  if (key.includes('ياقوت') || key.includes('ruby')) return GIFT_ARTWORK_MAP['gift-ruby-heart'];
  if (key.includes('قهوة') || key.includes('coffee')) return GIFT_ARTWORK_MAP['gift-royal-coffee'];
  if (key.includes('ورد') || key.includes('rose')) return GIFT_ARTWORK_MAP['gift-velvet-rose'];

  return GIFT_ARTWORK_MAP['gift-royal-crown'];
}
