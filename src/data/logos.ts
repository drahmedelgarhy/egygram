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

export interface LogoConcept {
  id: number;
  name: string;
  englishName: string;
  tagline: string;
  recommended?: boolean;
  image: string;
}

export const LOGO_CONCEPTS: LogoConcept[] = [
  {
    id: 1,
    name: 'النواة المغناطيسية',
    englishName: 'Magnetic Core',
    tagline: 'نواة ذهبية مضيئة تحيط بها حلقات التيتانيوم والزجاج كرمز لالتقاء كل المميزات في مدار واحد.',
    recommended: true,
    image: logo01,
  },
  {
    id: 2,
    name: 'الموشور الضوئي العائم',
    englishName: 'Floating Prism',
    tagline: 'هرم كريستالي مستقبلي مشطور بنور ذهبي داخلي يجمع الهوية المصرية بالأصالة التقنية.',
    recommended: true,
    image: logo02,
  },
  {
    id: 3,
    name: 'عقدة اللانهاية السائلة',
    englishName: 'Möbius Knot',
    tagline: 'شريط متصل من الكروم السائل والزجاج الأزرق يرمز للتدفق المستمر بين الدردشة والمحتوى.',
    image: logo03,
  },
  {
    id: 4,
    name: 'جناح الصقر السيبراني',
    englishName: 'Cyber Falcon',
    tagline: 'جناحان هندسيان من التيتانيوم الداكن يفصلهما خط طاقة ذهبي للسرعة والهيبة.',
    image: logo04,
  },
  {
    id: 5,
    name: 'النجمة الكريستالية',
    englishName: 'Quantum Star',
    tagline: 'نجمة زجاجية مصنفرة تحتضن شرارة ذهبية دافئة تختصر نظام النجوم ومكافأة المبدعين.',
    image: logo05,
  },
  {
    id: 6,
    name: 'البوابة التفاعلية',
    englishName: 'Sonic Portal',
    tagline: 'أقواس زجاجية متدرجة الأبعاد تدعو المستخدم للدخول إلى عالم متكامل من القنوات والريلز.',
    image: logo06,
  },
  {
    id: 7,
    name: 'التقاء الشرارتين',
    englishName: 'Dual Spark',
    tagline: 'قطرتان من الزجاج السائل (المبدع والمتصفح) تتعانقان لتوليد اللؤلؤة الذهبية في المنتصف.',
    image: logo07,
  },
  {
    id: 8,
    name: 'المكعب الحيّ',
    englishName: 'Living Tesseract',
    tagline: 'إطار تيتانيوم صلب للأمان والمحفظة المالية يحتضن بلورة ذهبية لامعة في قلبه.',
    image: logo08,
  },
  {
    id: 9,
    name: 'موجات النبض',
    englishName: 'Pulse Ribbon',
    tagline: 'أشرطة موجية من الذهب الشمباني والزجاج تصعد بإيقاع واحد يرمز للنمو والحركة.',
    image: logo09,
  },
  {
    id: 10,
    name: 'الكسوف الذهبي',
    englishName: 'Eclipse Horizon',
    tagline: 'كوكب أسود مخملي يطوّقه مدار من الذهب المنصهر كرمز لعالم اجتماعي مستقل.',
    recommended: true,
    image: logo10,
  },
];

export function getLogoById(id: number): LogoConcept {
  return LOGO_CONCEPTS.find((l) => l.id === id) || LOGO_CONCEPTS[1];
}
