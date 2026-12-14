import logo01 from '../assets/logos/logo-01.jpg';
import logo02 from '../assets/logos/logo-02.jpg';
import logo03 from '../assets/logos/logo-03.jpg';
import logo04 from '../assets/logos/logo-04.jpg';
import logo05 from '../assets/logos/logo-05.jpg';
import logo06 from '../assets/logos/logo-06.jpg';
import logo07 from '../assets/logos/logo-07.jpg';
import logo08 from '../assets/logos/logo-08.jpg';
import logo09 from '../assets/logos/logo-09.jpg';
import logo10 from '../assets/logos/logo-10.jpg';
import logo11 from '../assets/logos/logo-11.jpg';
import logo12 from '../assets/logos/logo-12.jpg';
import logo13 from '../assets/logos/logo-13.jpg';
import logo14 from '../assets/logos/logo-14.jpg';
import logo15 from '../assets/logos/logo-15.jpg';
import logo16 from '../assets/logos/logo-16.jpg';
import logo17 from '../assets/logos/logo-17.jpg';
import logo18 from '../assets/logos/logo-18.jpg';
import logo19 from '../assets/logos/logo-19.jpg';
import logo20 from '../assets/logos/logo-20.jpg';

export interface LogoConcept {
  id: number;
  batch: 1 | 2;
  displayLabel: string;
  name: string;
  englishName: string;
  tagline: string;
  recommended?: boolean;
  benchmark?: boolean;
  image: string;
}

export const LOGO_CONCEPTS: LogoConcept[] = [
  {
    id: 1,
    batch: 1,
    displayLabel: '#1',
    name: 'النواة المغناطيسية',
    englishName: 'Magnetic Core',
    tagline: 'نواة ذهبية مضيئة تحيط بها حلقات التيتانيوم والزجاج كرمز لالتقاء كل المميزات في مدار واحد.',
    image: logo01,
  },
  {
    id: 2,
    batch: 1,
    displayLabel: 'الهرم المفضل ⭐',
    name: 'الموشور الضوئي العائم',
    englishName: 'Floating Prism',
    tagline: 'الهرم الكريستالي المفضل حالياً — مقسوم بنور ذهبي-سماوي يجمع الهوية المصرية بالأصالة التقنية.',
    recommended: true,
    benchmark: true,
    image: logo02,
  },
  {
    id: 3,
    batch: 1,
    displayLabel: '#3',
    name: 'عقدة اللانهاية السائلة',
    englishName: 'Möbius Knot',
    tagline: 'شريط متصل من الكروم السائل والزجاج الأزرق يرمز للتدفق المستمر بين الدردشة والمحتوى.',
    image: logo03,
  },
  {
    id: 4,
    batch: 1,
    displayLabel: '#4',
    name: 'جناح الصقر السيبراني',
    englishName: 'Cyber Falcon',
    tagline: 'جناحان هندسيان من التيتانيوم الداكن يفصلهما خط طاقة ذهبي للسرعة والهيبة.',
    image: logo04,
  },
  {
    id: 5,
    batch: 1,
    displayLabel: '#5',
    name: 'النجمة الكريستالية',
    englishName: 'Quantum Star',
    tagline: 'نجمة زجاجية مصنفرة تحتضن شرارة ذهبية دافئة تختصر نظام النجوم ومكافأة المبدعين.',
    image: logo05,
  },
  {
    id: 6,
    batch: 1,
    displayLabel: '#6',
    name: 'البوابة التفاعلية',
    englishName: 'Sonic Portal',
    tagline: 'أقواس زجاجية متدرجة الأبعاد تدعو المستخدم للدخول إلى عالم متكامل من القنوات والريلز.',
    image: logo06,
  },
  {
    id: 7,
    batch: 1,
    displayLabel: '#7',
    name: 'التقاء الشرارتين',
    englishName: 'Dual Spark',
    tagline: 'قطرتان من الزجاج السائل (المبدع والمتصفح) تتعانقان لتوليد اللؤلؤة الذهبية في المنتصف.',
    image: logo07,
  },
  {
    id: 8,
    batch: 1,
    displayLabel: '#8',
    name: 'المكعب الحيّ',
    englishName: 'Living Tesseract',
    tagline: 'إطار تيتانيوم صلب للأمان والمحفظة المالية يحتضن بلورة ذهبية لامعة في قلبه.',
    image: logo08,
  },
  {
    id: 9,
    batch: 1,
    displayLabel: '#9',
    name: 'موجات النبض',
    englishName: 'Pulse Ribbon',
    tagline: 'أشرطة موجية من الذهب الشمباني والزجاج تصعد بإيقاع واحد يرمز للنمو والحركة.',
    image: logo09,
  },
  {
    id: 10,
    batch: 1,
    displayLabel: '#10',
    name: 'الكسوف الذهبي',
    englishName: 'Eclipse Horizon',
    tagline: 'كوكب أسود مخملي يطوّقه مدار من الذهب المنصهر كرمز لعالم اجتماعي مستقل.',
    image: logo10,
  },
  // Batch 2 — 10 Brand-New Concepts
  {
    id: 11,
    batch: 2,
    displayLabel: 'جديد 1',
    name: 'هرم القمة الذهبية',
    englishName: 'Golden Benben',
    tagline: 'قاعدة أوبسيديان وتيتانيوم تعلوها قمة ذهب 24 قيراط تطفو فوق هالة ضوئية مشرقة.',
    recommended: true,
    image: logo11,
  },
  {
    id: 12,
    batch: 2,
    displayLabel: 'جديد 2',
    name: 'بوابة مفتاح الحياة',
    englishName: 'Cyber Ankh Portal',
    tagline: 'مفتاح الحياة المصري بتصميم مستقبلي مفكك من التيتانيوم والياقوت حول شرارة نور.',
    image: logo12,
  },
  {
    id: 13,
    batch: 2,
    displayLabel: 'جديد 3',
    name: 'نقطة الالتقاء الهرمية',
    englishName: 'Dual Apex Nexus',
    tagline: 'هرمان متقابلان رأساً برأس يلتقيان حول نجمة طاقة تجمع المبدع والمتصفح.',
    image: logo13,
  },
  {
    id: 14,
    batch: 2,
    displayLabel: 'جديد 4',
    name: 'النواة الكريستالية المشطورة',
    englishName: 'Tectonic Sphere',
    tagline: 'كرة تيتانيوم منقسمة قطرياً لتكشف عن نواة بلورية مشتعلة بالذهب والأزرق.',
    image: logo14,
  },
  {
    id: 15,
    batch: 2,
    displayLabel: 'جديد 5',
    name: 'مسلّة الضوء العائمة',
    englishName: 'Light Obelisk',
    tagline: 'مسلّة مستقبلية مقطّعة إلى 3 طبقات عائمة تتوجها قمة ذهبية خالصة.',
    image: logo15,
  },
  {
    id: 16,
    batch: 2,
    displayLabel: 'جديد 6',
    name: 'درع الأجنحة الشمسية',
    englishName: 'Aero Crest',
    tagline: 'درع تيتانيوم مجنّح ينفتح عن نواة شمسية ذهبية بهيبة السيارات الخارقة.',
    image: logo16,
  },
  {
    id: 17,
    batch: 2,
    displayLabel: 'جديد 7',
    name: 'البصيرة السداسية',
    englishName: 'Spatial Prism',
    tagline: 'قوسان معدنيان يحيطان بموشور ياقوتي سداسي مع نقطة ضوء ذهبية بالداخل.',
    image: logo17,
  },
  {
    id: 18,
    batch: 2,
    displayLabel: 'جديد 8',
    name: 'التاج الثلاثي العائم',
    englishName: 'Sovereign Crown Triad',
    tagline: 'ثلاث قمم هرمية تحيط بشمس ذهبية (المتصفح + صانع المحتوى + المعلن).',
    image: logo18,
  },
  {
    id: 19,
    batch: 2,
    displayLabel: 'جديد 9',
    name: 'بوابة الأفق',
    englishName: 'Horizon Monolith',
    tagline: 'كتلتان من التيتانيوم والياقوت تفتحان بوابة ضوء عمودية حادة عالية الوضوح.',
    recommended: true,
    image: logo19,
  },
  {
    id: 20,
    batch: 2,
    displayLabel: 'جديد 10',
    name: 'الهرم البلوري المحمي',
    englishName: 'Crystal Vault Pyramid',
    tagline: 'إطار هرمي من التيتانيوم يحتضن هرماً بلورياً ذهبياً يطفو وزنياً في قلبه.',
    recommended: true,
    image: logo20,
  },
];

export function getLogoById(id: number): LogoConcept {
  return LOGO_CONCEPTS.find((l) => l.id === id) || LOGO_CONCEPTS[1];
}
