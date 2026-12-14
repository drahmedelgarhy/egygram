import React, { useId } from 'react';

export interface WordmarkConcept {
  id: number;
  name: string;
  englishName: string;
  description: string;
  recommended?: boolean;
}

export const WORDMARK_CONCEPTS: WordmarkConcept[] = [
  {
    id: 1,
    name: 'انشطار الموشور (متطابق مع الهرم)',
    englishName: 'Prism Split',
    description: 'حروف هندسية خاصة مشطورة أفقياً بمسافة انعدام جاذبية مع حرف A هرمي في داخله شرارة ذهبية تحاكي شعار الهرم.',
    recommended: true,
  },
  {
    id: 2,
    name: 'الشريط المتصل المستقبلي g·y·g',
    englishName: 'Quantum Ribbon',
    description: 'حروف مستديرة مرسومة يدوياً بأنبوب متوازن مع موجة متصلة تجمع ذيول g-y-g الفريدة في اسم egygram.',
    recommended: true,
  },
  {
    id: 3,
    name: 'تناظر الفجوات الهوائية',
    englishName: 'Mirror Open-Cut',
    description: 'تصميم معماري مفتوح الحواف بفتحات تنفس دقيقة بين الأقواس والأعمدة يمنح الكلمة خفة وتفرداً تكنولوجياً.',
  },
  {
    id: 4,
    name: 'الهندسة الكوفية الفضائية',
    englishName: 'Neo-Kufic Cyber',
    description: 'أول خط لاتيني مستلهم من التربيع الكوفي العربي الحديث؛ حواف صلبة بزاوية مكسورة وخط أساس موحد ونجمة ذهبية.',
    recommended: true,
  },
  {
    id: 5,
    name: 'شفرات السرعة المائلة',
    englishName: 'Aero Blade',
    description: 'حروف مائلة ديناميكية بحواف هوائية حادة توحي بالسرعة الفائقة والبث اللحظي والريلز.',
  },
  {
    id: 6,
    name: 'أقواس الأفق المفتوحة',
    englishName: 'Horizon Stencil',
    description: 'حروف مفككة بتباعد بصري ذكي في الفضاء السلبي، مع خط أفق ذهبي عائم داخل حرف A.',
  },
  {
    id: 7,
    name: 'التوقيع الضوئي المتموّج',
    englishName: 'Sonic Signature',
    description: 'دمج فني بين الحروف الهندسية الهادئة وقوس نبض متصل يمتد من ذيل الـ y ليعانق بقية الكلمة.',
  },
  {
    id: 8,
    name: 'الكتلة المزدوجة EGY · GRAM',
    englishName: 'Dual Monolith',
    description: 'تباين بصري ذكي بين ثقل EGY وخفة GRAM الدقيقة، تفصلهما ماسة موشورية ذهبية في المنتصف.',
  },
];

export function getWordmarkById(id: number): WordmarkConcept {
  return WORDMARK_CONCEPTS.find((w) => w.id === id) || WORDMARK_CONCEPTS[0];
}

interface CustomWordmarkProps {
  id?: number;
  height?: number;
}

export const CustomWordmark: React.FC<CustomWordmarkProps> = ({ id = 1, height = 26 }) => {
  const uid = useId().replace(/:/g, '');
  const maskId = `prism-cut-${uid}`;
  const gradId = `sonic-grad-${uid}`;
  const width = Math.round((260 / 56) * height);

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 260 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="egygram"
      style={{ display: 'block', flexShrink: 0, color: 'var(--text-primary)' }}
    >
      {/* 1. Prism Split: Uppercase EGYGRAM sliced horizontally to echo the Floating Prism Pyramid */}
      {id === 1 && (
        <>
          <defs>
            <mask id={maskId}>
              <rect x="0" y="0" width="260" height="56" fill="#FFFFFF" />
              <rect x="0" y="22.8" width="260" height="2.4" fill="#000000" />
            </mask>
          </defs>
          <g
            mask={`url(#${maskId})`}
            stroke="currentColor"
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* E */}
            <path d="M 33 12 H 13 V 44 H 33" />
            <path d="M 13 30 H 29" />
            {/* G */}
            <path d="M 69 17.5 C 67 13 62 11.5 56 11.5 C 48 11.5 43 17.5 43 28 C 43 38.5 48.5 44.5 57.5 44.5 C 64.5 44.5 69.5 40 69.5 32.5 V 29.5 H 58" />
            {/* Y */}
            <path d="M 79 12 L 91.5 29 L 104 12" />
            <path d="M 91.5 29 V 44" />
            {/* G */}
            <path d="M 139 17.5 C 137 13 132 11.5 126 11.5 C 118 11.5 113 17.5 113 28 C 113 38.5 118.5 44.5 127.5 44.5 C 134.5 44.5 139.5 40 139.5 32.5 V 29.5 H 128" />
            {/* R */}
            <path d="M 150 44 V 12 H 163.5 C 169.5 12 173 15.5 173 20.5 C 173 25.5 169.5 29 163.5 29 H 150" />
            <path d="M 162 29 L 173.5 44" />
            {/* A (Split Pyramid A) */}
            <path d="M 182.5 44 L 195.5 11.5 L 208.5 44" />
            {/* M */}
            <path d="M 218.5 44 V 12 L 234 31 L 249.5 12 V 44" />
          </g>
          {/* Floating Golden Prism Core inside A */}
          <polygon points="195.5,27 199.5,31.5 195.5,36 191.5,31.5" fill="#E5A00D" />
          <line x1="192" y1="24" x2="199" y2="24" stroke="#0095F6" strokeWidth="2.1" strokeLinecap="round" />
        </>
      )}

      {/* 2. Quantum Ribbon: Monoline futuristic lowercase with unified g-y-g orbital ribbon */}
      {id === 2 && (
        <>
          <defs>
            <linearGradient id={gradId} x1="48" y1="51" x2="136" y2="51" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0095F6" />
              <stop offset="50%" stopColor="#E5A00D" />
              <stop offset="100%" stopColor="#0095F6" />
            </linearGradient>
          </defs>
          <g
            stroke="currentColor"
            strokeWidth="4.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* e */}
            <path d="M 13.5 25.5 H 34.5 C 34.5 18.5 30 14 23.5 14 C 17 14 12.5 19 12.5 26 C 12.5 33 17 37.5 24.5 37.5 C 29 37.5 32.5 35.8 34 33.5" />
            {/* g */}
            <circle cx="54.5" cy="25.5" r="10.5" />
            <path d="M 65 15 V 37.5 C 65 43.5 60 46 52 45.5" />
            {/* y */}
            <path d="M 76.5 15 V 27.5 C 76.5 33.5 81 37 87 37 C 93 37 97.5 33.5 97.5 27.5 V 15" />
            <path d="M 97.5 26 V 38.5 C 97.5 43.5 92 46 85 45.5" />
            {/* g */}
            <circle cx="119.5" cy="25.5" r="10.5" />
            <path d="M 130 15 V 37.5 C 130 43.5 125 46 117 45.5" />
            {/* r */}
            <path d="M 142.5 37.5 V 15" />
            <path d="M 142.5 22.5 C 142.5 17 147 14.5 154 15" />
            {/* a */}
            <circle cx="173.5" cy="26" r="10.5" />
            <path d="M 184 15.5 V 37.5" />
            {/* m */}
            <path d="M 196.5 37.5 V 15" />
            <path d="M 196.5 22 C 196.5 16.5 201.5 14 206.5 14 C 212 14 216 17.5 216 23 V 37.5" />
            <path d="M 216 22 C 216 16.5 221 14 226 14 C 231.5 14 235.5 17.5 235.5 23 V 37.5" />
          </g>
          {/* Signature g-y-g Orbital Energy Ribbon + Spark */}
          <path d="M 48 52.5 Q 90 46.5 134 52.5" stroke={`url(#${gradId})`} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="87" cy="7" r="2.8" fill="#E5A00D" />
        </>
      )}

      {/* 3. Mirror Open-Cut: Futuristic air-gap open-counter lowercase */}
      {id === 3 && (
        <>
          <g
            stroke="currentColor"
            strokeWidth="3.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* e */}
            <path d="M 16 25.5 H 35 C 35 18.5 30 14 23.5 14 C 17 14 12.5 19 12.5 26 C 12.5 33 17 37.5 25 37.5 C 29.5 37.5 32.5 36 34 34" />
            {/* g1 open-cut */}
            <path d="M 63.5 17.5 C 61 15 58 14 54.5 14 C 48 14 43.5 19 43.5 25.5 C 43.5 32 48 37 54.5 37 C 58 37 61 35.8 63.5 33.5" />
            <path d="M 67.5 15 V 39 C 67.5 45.5 62 48.5 54 47.5" />
            {/* y open-cut */}
            <path d="M 78 15 V 27 C 78 33 82.5 37 88.5 37 C 94.5 37 99 33 99 27 V 15" />
            <path d="M 99 31.5 V 40.5 C 99 46 93.5 48.5 86.5 47.5" />
            {/* g2 open-cut */}
            <path d="M 130.5 17.5 C 128 15 125 14 121.5 14 C 115 14 110.5 19 110.5 25.5 C 110.5 32 115 37 121.5 37 C 125 37 128 35.8 130.5 33.5" />
            <path d="M 134.5 15 V 39 C 134.5 45.5 129 48.5 121 47.5" />
            {/* r open-cut */}
            <path d="M 146 37.5 V 21.5" />
            <path d="M 148 16 C 151.5 14.2 155 14 159 15" />
            {/* a open-cut */}
            <path d="M 186 17.5 C 183.5 15 180.5 14 177 14 C 170.5 14 166 19 166 25.5 C 166 32 170.5 37 177 37 C 180.5 37 183.5 35.8 186 33.5" />
            <path d="M 190 15 V 37.5" />
            {/* m open-cut */}
            <path d="M 202 37.5 V 15" />
            <path d="M 206.5 15.5 C 211.5 13.5 220 15.5 220 22.5 V 37.5" />
            <path d="M 225 15.5 C 230 13.5 238.5 15.5 238.5 22.5 V 37.5" />
          </g>
          <polygon points="88.5,5 91.8,8.3 88.5,11.6 85.2,8.3" fill="#0095F6" />
          <circle cx="146" cy="15.5" r="2.2" fill="#E5A00D" />
        </>
      )}

      {/* 4. Neo-Kufic Cyber: Architectural squared-geometry inspired by modern Arabic Kufic proportions */}
      {id === 4 && (
        <>
          <g
            stroke="currentColor"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* e */}
            <path d="M 13 24.5 H 35 V 14.5 H 13 V 37.5 H 34" />
            {/* g1 */}
            <path d="M 67 14.5 H 45 V 35.5 H 67 V 14.5 M 67 35.5 V 47.5 H 48" />
            {/* y */}
            <path d="M 78 14.5 V 35.5 H 100 V 14.5 M 100 35.5 V 47.5 H 81" />
            {/* g2 */}
            <path d="M 133 14.5 H 111 V 35.5 H 133 V 14.5 M 133 35.5 V 47.5 H 114" />
            {/* r */}
            <path d="M 145 37.5 V 14.5 H 161" />
            {/* a */}
            <path d="M 192 14.5 H 170 V 37.5 H 192 V 14.5 M 192 37.5 H 199" />
            {/* m */}
            <path d="M 204 37.5 V 14.5 H 224 V 37.5 M 224 14.5 H 244 V 37.5" />
          </g>
          {/* Kufic Square Golden Dot & Sapphire Runner */}
          <rect x="86.5" y="4.5" width="5" height="5" rx="1" transform="rotate(45 89 7)" fill="#E5A00D" />
          <line x1="13" y1="45.5" x2="35" y2="45.5" stroke="#0095F6" strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}

      {/* 5. Aero Blade: Forward-skewed kinetic typography with beveled speed lines */}
      {id === 5 && (
        <>
          <g transform="translate(5, 0) skewX(-8)">
            <g
              stroke="currentColor"
              strokeWidth="4.3"
              strokeLinecap="square"
              strokeLinejoin="miter"
            >
              {/* E */}
              <path d="M 32 12 H 13 V 44 H 32" />
              <path d="M 13 28 H 27" />
              {/* G */}
              <path d="M 66 12 H 44 V 44 H 66 V 28 H 56" />
              {/* Y */}
              <path d="M 77 12 L 89 28 L 101 12" />
              <path d="M 89 28 V 44" />
              {/* G */}
              <path d="M 135 12 H 113 V 44 H 135 V 28 H 125" />
              {/* R */}
              <path d="M 147 44 V 12 H 167 V 28 H 147" />
              <path d="M 159 28 L 169 44" />
              {/* A */}
              <path d="M 179 44 L 191.5 12 L 204 44" />
              {/* M */}
              <path d="M 214 44 V 12 L 228 30 L 242 12 V 44" />
            </g>
            {/* Kinetic energy crossbar on A + wing highlight */}
            <line x1="184" y1="32" x2="199" y2="32" stroke="#0095F6" strokeWidth="3.6" />
            <line x1="13" y1="28" x2="28" y2="28" stroke="#E5A00D" strokeWidth="2.2" />
          </g>
        </>
      )}

      {/* 6. Horizon Stencil: Negative-space floating arcs with golden horizon A */}
      {id === 6 && (
        <>
          <g
            stroke="currentColor"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* E stencil */}
            <path d="M 13 12 V 44" />
            <path d="M 20 12 H 33" />
            <path d="M 20 28 H 30" />
            <path d="M 20 44 H 33" />
            {/* G stencil */}
            <path d="M 68 16 C 65 12.5 61 11.5 56 11.5 C 48 11.5 43 17.5 43 28 C 43 38.5 48 44.5 56 44.5" />
            <path d="M 62 29 H 70 V 43" />
            {/* Y stencil */}
            <path d="M 80 12 L 90 25" />
            <path d="M 103 12 L 92 27 V 44" />
            {/* G stencil */}
            <path d="M 138 16 C 135 12.5 131 11.5 126 11.5 C 118 11.5 113 17.5 113 28 C 113 38.5 118 44.5 126 44.5" />
            <path d="M 132 29 H 140 V 43" />
            {/* R stencil */}
            <path d="M 150 12 V 44" />
            <path d="M 157 12 H 164 C 170 12 173 15.5 173 20.5 C 173 25.5 170 29 164 29 H 157" />
            <path d="M 163 29 L 173 44" />
            {/* A stencil */}
            <path d="M 183 44 L 195.5 12 L 208 44" />
            {/* M stencil */}
            <path d="M 218 44 V 12" />
            <path d="M 224 15 L 234 29 L 244 15" />
            <path d="M 250 12 V 44" />
          </g>
          {/* Floating Golden Horizon inside A */}
          <line x1="189" y1="32" x2="202" y2="32" stroke="#E5A00D" strokeWidth="3.6" strokeLinecap="round" />
        </>
      )}

      {/* 7. Sonic Signature: Fluid organic-geometric wordmark with sweeping pulse arc */}
      {id === 7 && (
        <>
          <defs>
            <linearGradient id={gradId} x1="88" y1="46" x2="244" y2="46" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0095F6" />
              <stop offset="55%" stopColor="#E5A00D" />
              <stop offset="100%" stopColor="#E5A00D" stopOpacity="0.2" />
            </linearGradient>
          </defs>
          <g
            stroke="currentColor"
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* e */}
            <path d="M 14 25 H 35 C 35 18 30 13.5 23.5 13.5 C 17 13.5 12.5 18.5 12.5 25.5 C 12.5 32.5 17 37 24.5 37 C 29 37 32.5 35.5 34.5 33" />
            {/* g */}
            <circle cx="54.5" cy="25" r="10.2" />
            <path d="M 65 14.5 V 37.5 C 65 44 59.5 47 52 46" />
            {/* y with flowing pulse tail */}
            <path d="M 76.5 14.5 V 26.5 C 76.5 32.5 81 36.5 87 36.5 C 93 36.5 97.5 32.5 97.5 26.5 V 14.5" />
            <path d="M 97.5 26 V 40 C 97.5 46 92 48.5 84 47.5" />
            {/* g */}
            <circle cx="119.5" cy="25" r="10.2" />
            <path d="M 130 14.5 V 37.5 C 130 44 124.5 47 117 46" />
            {/* r */}
            <path d="M 143 36.5 V 14.5" />
            <path d="M 143 21.5 C 143 16 147.5 14 154 14.5" />
            {/* a */}
            <circle cx="173.5" cy="25.5" r="10.2" />
            <path d="M 184 15 V 36.5" />
            {/* m */}
            <path d="M 196.5 36.5 V 14.5" />
            <path d="M 196.5 21.5 C 196.5 16 201.5 13.8 206.5 13.8 C 212 13.8 216 17 216 22.5 V 36.5" />
            <path d="M 216 21.5 C 216 16 221 13.8 226 13.8 C 231.5 13.8 235.5 17 235.5 22.5 V 36.5" />
          </g>
          {/* Sweeping Dual-Tone Signal Arc */}
          <path d="M 88 49.5 C 135 52 195 47 242 43.5" stroke={`url(#${gradId})`} strokeWidth="2.8" strokeLinecap="round" />
        </>
      )}

      {/* 8. Dual Monolith: Bold EGY + Golden Prism Diamond + Crisp Precision GRAM */}
      {id === 8 && (
        <>
          {/* Heavy EGY */}
          <g
            stroke="currentColor"
            strokeWidth="5.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* E */}
            <path d="M 30 12.5 H 12 V 43.5 H 30" />
            <path d="M 12 28 H 26" />
            {/* G */}
            <path d="M 64 17.5 C 62 13.5 58 12 52 12 C 44.5 12 39.5 17.5 39.5 28 C 39.5 38.5 44.5 44 53.5 44 C 60 44 65 39.5 65 32.5 V 29.5 H 54" />
            {/* Y */}
            <path d="M 74 12.5 L 86 28.5 L 98 12.5" />
            <path d="M 86 28.5 V 43.5" />
          </g>

          {/* Floating Golden Prism Separator */}
          <polygon points="110.5,21 116,28 110.5,35 105,28" fill="#E5A00D" />

          {/* Light Precision GRAM */}
          <g
            stroke="currentColor"
            strokeWidth="2.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {/* G */}
            <path d="M 150 17.5 C 148 13.5 144 12 138.5 12 C 131.5 12 126.5 17.5 126.5 28 C 126.5 38.5 131.5 44 139.5 44 C 146 44 150.5 39.5 150.5 32.5 V 29.5 H 140" />
            {/* R */}
            <path d="M 161 44 V 12 H 173.5 C 179 12 182.5 15.5 182.5 20.5 C 182.5 25.5 179 29 173.5 29 H 161" />
            <path d="M 172 29 L 182.5 44" />
            {/* A */}
            <path d="M 191 44 L 203.5 12 L 216 44" />
            <path d="M 196.5 33 H 210.5" />
            {/* M */}
            <path d="M 225 44 V 12 L 238 29.5 L 251 12 V 44" />
          </g>
        </>
      )}
    </svg>
  );
};
