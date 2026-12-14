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
    displayLabel: 'سابق #1',
    name: 'النواة المغناطيسية',
    englishName: 'Magnetic Core',
    tagline: 'نواة ذهبية مضيئة تحيط بها حلقات التيتانيوم والزجاج لالتقاء كل المميزات في مدار واحد.',
    image: logo01,
  },
  {
    id: 2,
    batch: 1,
    displayLabel: 'الهرم المحفوظ ⭐',
    name: 'الموشور الضوئي العائم',
    englishName: 'Floating Prism',
    tagline: 'الخيار المحفوظ احتياطياً — هرم كريستالي مشطور بنور ذهبي وسماوي في المنتصف.',
    benchmark: true,
    image: logo02,
  },
  {
    id: 3,
    batch: 1,
    displayLabel: 'سابق #3',
    name: 'عقدة اللانهاية السائلة',
    englishName: 'Möbius Knot',
    tagline: 'شريط متصل من الكروم السائل والزجاج الأزرق يرمز للتدفق المستمر بين الدردشة والمحتوى.',
    image: logo03,
  },
  {
    id: 4,
    batch: 1,
    displayLabel: 'سابق #4',
    name: 'جناح الصقر السيبراني',
    englishName: 'Cyber Falcon',
    tagline: 'جناحان هندسيان من التيتانيوم الداكن يفصلهما خط طاقة ذهبي للسرعة والهيبة.',
    image: logo04,
  },
  {
    id: 5,
    batch: 1,
    displayLabel: 'سابق #5',
    name: 'النجمة الكريستالية',
    englishName: 'Quantum Star',
    tagline: 'نجمة زجاجية مصنفرة تحتضن شرارة ذهبية دافئة تختصر نظام النجوم ومكافأة المبدعين.',
    image: logo05,
  },
  {
    id: 6,
    batch: 1,
    displayLabel: 'سابق #6',
    name: 'البوابة التفاعلية',
    englishName: 'Sonic Portal',
    tagline: 'أقواس زجاجية متدرجة الأبعاد تدعو المستخدم للدخول إلى عالم متكامل من القنوات والريلز.',
    image: logo06,
  },
  {
    id: 7,
    batch: 1,
    displayLabel: 'سابق #7',
    name: 'التقاء الشرارتين',
    englishName: 'Dual Spark',
    tagline: 'قطرتان من الزجاج السائل (المبدع والمتصفح) تتعانقان لتوليد اللؤلؤة الذهبية في المنتصف.',
    image: logo07,
  },
  {
    id: 8,
    batch: 1,
    displayLabel: 'سابق #8',
    name: 'المكعب الحيّ',
    englishName: 'Living Tesseract',
    tagline: 'إطار تيتانيوم صلب للأمان والمحفظة المالية يحتضن بلورة ذهبية لامعة في قلبه.',
    image: logo08,
  },
  {
    id: 9,
    batch: 1,
    displayLabel: 'سابق #9',
    name: 'موجات النبض',
    englishName: 'Pulse Ribbon',
    tagline: 'أشرطة موجية من الذهب الشمباني والزجاج تصعد بإيقاع واحد يرمز للنمو والحركة.',
    image: logo09,
  },
  {
    id: 10,
    batch: 1,
    displayLabel: 'سابق #10',
    name: 'الكسوف الذهبي',
    englishName: 'Eclipse Horizon',
    tagline: 'كوكب أسود مخملي يطوّقه مدار من الذهب المنصهر كرمز لعالم اجتماعي مستقل.',
    image: logo10,
  },
  // Batch 2 — 10 Completely Diverse, Non-Pyramid Platform-Expressive Ideas
  {
    id: 11,
    batch: 2,
    displayLabel: 'فكرة 1',
    name: 'خلية التجمّع الزجاجية',
    englishName: 'Honeycomb Hub',
    tagline: 'أربع خلايا زجاجية مترابطة (الخلاصة، الجروبات، القنوات، والنجوم) في بيت رقمي واحد.',
    recommended: true,
    image: logo11,
  },
  {
    id: 12,
    batch: 2,
    displayLabel: 'فكرة 2',
    name: 'الطائر الكريستالي السريع',
    englishName: 'Crystal Hummingbird',
    tagline: 'طائر طنّان زجاجي بأطراف ذهبية يرمز للسرعة والخفة ونقل الرسائل والمنشورات.',
    image: logo12,
  },
  {
    id: 13,
    batch: 2,
    displayLabel: 'فكرة 3',
    name: 'لؤلؤة الحوار والمكافأة',
    englishName: 'Dialogue Pearl',
    tagline: 'فقاعتا محادثة وتواصل تحتضنان لؤلؤة ذهبية؛ كل تفاعل إنساني يولّد قيمة وعائداً.',
    recommended: true,
    image: logo13,
  },
  {
    id: 14,
    batch: 2,
    displayLabel: 'فكرة 4',
    name: 'كبسولة البث والموجات',
    englishName: 'Pulse Stream',
    tagline: 'كبسولة زجاجية دافئة تبث موجات الكروم والنور لتعبر عن الريلز والقنوات والحيوية.',
    image: logo14,
  },
  {
    id: 15,
    batch: 2,
    displayLabel: 'فكرة 5',
    name: 'ملتقى الأركان الأربعة',
    englishName: 'Crossroads Clover',
    tagline: 'أربع قطرات ملونة تتجه نحو شرارة ضوء مركزية ترمز لاجتماع جميع المجتمعات معاً.',
    image: logo15,
  },
  {
    id: 16,
    batch: 2,
    displayLabel: 'فكرة 6',
    name: 'شعلة الترند والإبداع',
    englishName: 'Creator Flame',
    tagline: 'شعلة نحتية من الياقوت والذهب تجسد طاقة صناع المحتوى والانتشار الفيروسي.',
    image: logo16,
  },
  {
    id: 17,
    batch: 2,
    displayLabel: 'فكرة 7',
    name: 'تاج المبدعين والهدايا',
    englishName: 'Creator Crown',
    tagline: 'تاج عصري ناعم الحواف من الذهب واللؤلؤ يحتفي بتكريم المبدعين واقتصاد الهدايا.',
    image: logo17,
  },
  {
    id: 18,
    batch: 2,
    displayLabel: 'فكرة 8',
    name: 'الحلقات المتشابكة',
    englishName: 'Synergy Links',
    tagline: 'أربع حلقات مترابطة (الأصدقاء، الصفحات، الجروبات، القنوات) في وحدة متكاملة.',
    recommended: true,
    image: logo18,
  },
  {
    id: 19,
    batch: 2,
    displayLabel: 'فكرة 9',
    name: 'الرفيق المبتسم بنجمة',
    englishName: 'Egy Buddy Mascot',
    tagline: 'شخصية أيقونية محبوبة تعلوها نجمة ذهبية تتحول بسهولة لملصقات وهدايا ورمز جماهيري.',
    recommended: true,
    image: logo19,
  },
  {
    id: 20,
    batch: 2,
    displayLabel: 'فكرة 10',
    name: 'منارة البث العالمية',
    englishName: 'Global Beacon',
    tagline: 'منارة مضيئة تبث موجات ذهبية وسماوية للعالم لتعبر عن القنوات ووصول صوت المبدع.',
    image: logo20,
  },
];

export function getLogoById(id: number): LogoConcept {
  return LOGO_CONCEPTS.find((l) => l.id === id) || LOGO_CONCEPTS[1];
}
