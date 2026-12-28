export type FilterCategory = 'beauty' | 'cinema' | 'mood' | 'art';
export type OverlayCategory = 'funny' | 'frames' | 'stamps';

export interface CameraColorFilter {
  id: string;
  name: string;
  category: FilterCategory;
  /** 20-element 4x5 RGBA ColorMatrix for Skia GPU rendering */
  matrix: number[];
  /** Translucent live camera preview tint (renders at 60 FPS over live CameraView) */
  previewTint: string;
  /** Optional vignette/glow accent */
  glowColor?: string;
  /** Soft beauty bloom flag */
  softGlow?: boolean;
  /** Thumbnail swatch color */
  swatch: string;
}

export interface CameraFunnyOverlay {
  id: string;
  name: string;
  category: OverlayCategory;
  badge: string;
  /** Visual rendering type handled cleanly by our crisp SVG/View overlay renderer */
  renderKind:
    | 'none'
    | 'pharaoh_crown'
    | 'royal_crown'
    | 'shades_classic'
    | 'shades_pixel'
    | 'shades_hearts'
    | 'shades_stars'
    | 'cat_ears'
    | 'bunny_ears'
    | 'puppy_ears'
    | 'angel_halo'
    | 'party_horns'
    | 'pasha_mustache'
    | 'heart_eyes'
    | 'fire_aura'
    | 'flower_crown'
    | 'hero_mask'
    | 'breaking_news'
    | 'magazine_cover'
    | 'vhs_1998'
    | 'polaroid_frame'
    | 'rec_4k'
    | 'cinema_bars'
    | 'wanted_poster'
    | 'vip_gold'
    | 'cairo_postcard'
    | 'film_strip'
    | 'neon_frame'
    | 'verified_stamp'
    | 'star_card'
    | 'travel_boarding'
    | 'music_vinyl'
    | 'ring_light'
    | 'live_clock'
    | 'live_date'
    | 'live_badge'
    | 'mood_chill'
    | 'mood_focus'
    | 'coffee_stamp'
    | 'energy_100'
    | 'sparkle_frame'
    | 'warm_leak'
    | 'sun_flare'
    | 'white_border'
    | 'egygram_stamp'
    | 'floating_hearts'
    | 'gold_border'
    | 'minimal_caption';
  accent: string;
}

export const IDENTITY_MATRIX: number[] = [
  1, 0, 0, 0, 0,
  0, 1, 0, 0, 0,
  0, 0, 1, 0, 0,
  0, 0, 0, 1, 0,
];

/** Blend smoothly between natural (0) and full filter grade (1) for VSCO/Instagram intensity slider */
export function interpolateColorMatrix(target: number[], intensity: number): number[] {
  const t = Math.max(0, Math.min(1, intensity));
  if (t >= 0.99) return target;
  if (t <= 0.01) return IDENTITY_MATRIX;
  return target.map((val, i) => IDENTITY_MATRIX[i] + (val - IDENTITY_MATRIX[i]) * t);
}

/** Multi-stop subtle photographic viewfinder grading (never a flat muddy color wash) */
export function getLiveViewfinderGradient(
  filter: CameraColorFilter,
  intensity: number
): [string, string, string] {
  if (filter.id === 'normal' || intensity <= 0.02 || filter.previewTint === 'transparent') {
    return ['transparent', 'transparent', 'transparent'];
  }
  const m = filter.previewTint.match(
    /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)/i
  );
  if (!m) {
    return [filter.previewTint, 'transparent', filter.previewTint];
  }
  const r = Number(m[1]);
  const g = Number(m[2]);
  const b = Number(m[3]);
  const baseA = m[4] ? Number(m[4]) : 0.14;
  const scaled = Math.min(0.26, baseA * intensity * 1.15);
  const softMid = Math.max(0.02, scaled * 0.42);
  const edge = Math.min(0.28, scaled * 1.1);
  return [
    `rgba(${r},${g},${b},${scaled.toFixed(3)})`,
    `rgba(${r},${g},${b},${softMid.toFixed(3)})`,
    `rgba(${Math.round(r * 0.72)},${Math.round(g * 0.72)},${Math.round(b * 0.72)},${edge.toFixed(3)})`,
  ];
}

// Helper to build accurate 4x5 ColorMatrix for Skia GPU shader
function buildMatrix(opts: {
  r?: number;
  g?: number;
  b?: number;
  brightness?: number;
  contrast?: number;
  saturation?: number;
  sepia?: number;
  invert?: boolean;
}): number[] {
  const rScale = opts.r ?? 1;
  const gScale = opts.g ?? 1;
  const bScale = opts.b ?? 1;
  const br = opts.brightness ?? 0;
  const c = opts.contrast ?? 1;
  const s = opts.saturation ?? 1;
  const t = (1 - c) * 0.5 + br;

  const invS = 1 - s;
  const lr = 0.2126 * invS;
  const lg = 0.7152 * invS;
  const lb = 0.0722 * invS;

  let m = [
    (lr + s) * c * rScale, lg * c * rScale, lb * c * rScale, 0, t,
    lr * c * gScale, (lg + s) * c * gScale, lb * c * gScale, 0, t,
    lr * c * bScale, lg * c * bScale, (lb + s) * c * bScale, 0, t,
    0, 0, 0, 1, 0,
  ];

  if (opts.sepia && opts.sepia > 0) {
    const k = opts.sepia;
    const ik = 1 - k;
    m = [
      (0.393 * k + ik) * c, 0.769 * k * c, 0.189 * k * c, 0, t,
      0.349 * k * c, (0.686 * k + ik) * c, 0.168 * k * c, 0, t,
      0.272 * k * c, 0.534 * k * c, (0.131 * k + ik) * c, 0, t,
      0, 0, 0, 1, 0,
    ];
  }

  if (opts.invert) {
    m = [
      -1, 0, 0, 0, 1,
      0, -1, 0, 0, 1,
      0, 0, -1, 0, 1,
      0, 0, 0, 1, 0,
    ];
  }

  return m;
}

// 64 Real GPU ColorMatrix, Beauty, Cinema, Mood & Art Filters ($0 forever)
export const CAMERA_COLOR_FILTERS: CameraColorFilter[] = [
  // === Beauty & Portrait (12) ===
  { id: 'normal', name: 'طبيعي', category: 'beauty', matrix: buildMatrix({}), previewTint: 'transparent', swatch: '#E5E7EB' },
  { id: 'beauty_soft', name: 'نعومة البشرة', category: 'beauty', matrix: buildMatrix({ r: 1.05, g: 1.02, b: 1.0, brightness: 0.06, contrast: 0.94, saturation: 1.06 }), previewTint: 'rgba(255,244,236,0.12)', softGlow: true, swatch: '#FDE8D7' },
  { id: 'beauty_glass', name: 'بشرة زجاجية', category: 'beauty', matrix: buildMatrix({ r: 1.03, g: 1.04, b: 1.07, brightness: 0.08, contrast: 0.96, saturation: 1.08 }), previewTint: 'rgba(235,248,255,0.12)', softGlow: true, swatch: '#E0F2FE' },
  { id: 'beauty_morning', name: 'إشراقة الصباح', category: 'beauty', matrix: buildMatrix({ r: 1.08, g: 1.04, b: 0.96, brightness: 0.07, contrast: 1.02, saturation: 1.12 }), previewTint: 'rgba(255,237,204,0.14)', softGlow: true, swatch: '#FEF3C7' },
  { id: 'beauty_pure', name: 'تبييض لطيف', category: 'beauty', matrix: buildMatrix({ r: 1.02, g: 1.03, b: 1.05, brightness: 0.1, contrast: 0.95, saturation: 0.94 }), previewTint: 'rgba(255,255,255,0.14)', softGlow: true, swatch: '#F8FAFC' },
  { id: 'beauty_honey', name: 'دفء عسلي', category: 'beauty', matrix: buildMatrix({ r: 1.12, g: 1.03, b: 0.88, brightness: 0.03, contrast: 1.04, saturation: 1.14 }), previewTint: 'rgba(245,184,46,0.13)', swatch: '#FCD34D' },
  { id: 'beauty_bronze', name: 'برونزي صيفي', category: 'beauty', matrix: buildMatrix({ r: 1.14, g: 1.0, b: 0.84, brightness: 0.0, contrast: 1.08, saturation: 1.18 }), previewTint: 'rgba(217,119,6,0.14)', swatch: '#D97706' },
  { id: 'beauty_rose', name: 'وردية ناعمة', category: 'beauty', matrix: buildMatrix({ r: 1.09, g: 0.98, b: 1.03, brightness: 0.05, contrast: 0.96, saturation: 1.1 }), previewTint: 'rgba(255,192,203,0.14)', softGlow: true, swatch: '#FBCFE8' },
  { id: 'beauty_studio', name: 'إضاءة استوديو', category: 'beauty', matrix: buildMatrix({ r: 1.02, g: 1.02, b: 1.02, brightness: 0.05, contrast: 1.12, saturation: 1.04 }), previewTint: 'rgba(255,255,255,0.08)', swatch: '#CBD5E1' },
  { id: 'beauty_velvet', name: 'بورتريه مخملي', category: 'beauty', matrix: buildMatrix({ r: 1.06, g: 0.99, b: 0.97, brightness: -0.02, contrast: 1.1, saturation: 0.95 }), previewTint: 'rgba(180,120,120,0.1)', swatch: '#D6B4B4' },
  { id: 'beauty_gold', name: 'توهج ذهبي', category: 'beauty', matrix: buildMatrix({ r: 1.11, g: 1.05, b: 0.91, brightness: 0.05, contrast: 1.03, saturation: 1.1 }), previewTint: 'rgba(255,215,120,0.14)', softGlow: true, swatch: '#FDE047' },
  { id: 'beauty_peach', name: 'خوخي ناعم', category: 'beauty', matrix: buildMatrix({ r: 1.1, g: 1.01, b: 0.94, brightness: 0.06, contrast: 0.95, saturation: 1.09 }), previewTint: 'rgba(255,204,179,0.14)', softGlow: true, swatch: '#FDBA74' },

  // === Cinema & Film (16) ===
  { id: 'cinema_kodak', name: 'كوداك جولد', category: 'cinema', matrix: buildMatrix({ r: 1.12, g: 1.05, b: 0.89, brightness: 0.02, contrast: 1.09, saturation: 1.15 }), previewTint: 'rgba(234,179,8,0.12)', swatch: '#CA8A04' },
  { id: 'cinema_fuji', name: 'فوجي فيلفيا', category: 'cinema', matrix: buildMatrix({ r: 0.98, g: 1.07, b: 1.04, brightness: 0.0, contrast: 1.14, saturation: 1.28 }), previewTint: 'rgba(16,185,129,0.1)', swatch: '#10B981' },
  { id: 'cinema_90s', name: 'أفلام التسعينات', category: 'cinema', matrix: buildMatrix({ r: 1.04, g: 1.02, b: 0.92, brightness: 0.04, contrast: 0.92, saturation: 0.85 }), previewTint: 'rgba(214,202,165,0.14)', swatch: '#A8A29E' },
  { id: 'cinema_teal', name: 'تيل وأورانج', category: 'cinema', matrix: buildMatrix({ r: 1.12, g: 0.99, b: 1.09, brightness: -0.02, contrast: 1.16, saturation: 1.2 }), previewTint: 'rgba(14,116,144,0.14)', swatch: '#0E7490' },
  { id: 'cinema_noir', name: 'نوار كلاسيك', category: 'cinema', matrix: buildMatrix({ contrast: 1.32, saturation: 0, brightness: -0.04 }), previewTint: 'rgba(0,0,0,0.22)', swatch: '#18181B' },
  { id: 'cinema_silver', name: 'فضة مطفية', category: 'cinema', matrix: buildMatrix({ contrast: 1.06, saturation: 0, brightness: 0.06 }), previewTint: 'rgba(148,163,184,0.16)', swatch: '#64748B' },
  { id: 'cinema_dramatic', name: 'تباين درامي', category: 'cinema', matrix: buildMatrix({ contrast: 1.48, saturation: 0, brightness: -0.08 }), previewTint: 'rgba(15,23,42,0.26)', swatch: '#09090B' },
  { id: 'cinema_cairo', name: 'غروب القاهرة', category: 'cinema', matrix: buildMatrix({ r: 1.18, g: 0.97, b: 0.82, brightness: 0.01, contrast: 1.12, saturation: 1.22 }), previewTint: 'rgba(249,115,22,0.16)', swatch: '#EA580C' },
  { id: 'cinema_sahara', name: 'شمس الصحراء', category: 'cinema', matrix: buildMatrix({ r: 1.16, g: 1.06, b: 0.8, brightness: 0.03, contrast: 1.05, saturation: 1.1 }), previewTint: 'rgba(217,160,60,0.15)', swatch: '#B45309' },
  { id: 'cinema_nile', name: 'أزرق النيل', category: 'cinema', matrix: buildMatrix({ r: 0.9, g: 1.02, b: 1.16, brightness: 0.0, contrast: 1.1, saturation: 1.12 }), previewTint: 'rgba(2,132,199,0.15)', swatch: '#0284C7' },
  { id: 'cinema_alex', name: 'ليالي الإسكندرية', category: 'cinema', matrix: buildMatrix({ r: 0.88, g: 0.96, b: 1.18, brightness: -0.05, contrast: 1.18, saturation: 1.05 }), previewTint: 'rgba(30,58,138,0.18)', swatch: '#1E3A8A' },
  { id: 'cinema_sepia', name: 'فينتاج سيبيا', category: 'cinema', matrix: buildMatrix({ sepia: 0.85, contrast: 1.04 }), previewTint: 'rgba(146,104,58,0.18)', swatch: '#92400E' },
  { id: 'cinema_polaroid', name: 'بولارويد 77', category: 'cinema', matrix: buildMatrix({ r: 1.09, g: 1.03, b: 0.9, brightness: 0.05, contrast: 0.95, saturation: 0.9 }), previewTint: 'rgba(254,243,199,0.16)', swatch: '#D9B99B' },
  { id: 'cinema_35mm', name: 'فيلم 35mm', category: 'cinema', matrix: buildMatrix({ r: 1.05, g: 1.01, b: 0.95, brightness: 0.04, contrast: 0.9, saturation: 0.88 }), previewTint: 'rgba(120,113,108,0.14)', swatch: '#78716C' },
  { id: 'cinema_matte', name: 'دافئ مطفي', category: 'cinema', matrix: buildMatrix({ r: 1.07, g: 1.01, b: 0.93, brightness: 0.06, contrast: 0.88, saturation: 0.92 }), previewTint: 'rgba(231,229,228,0.14)', swatch: '#A68A64' },
  { id: 'cinema_nordic', name: 'بارد نقي', category: 'cinema', matrix: buildMatrix({ r: 0.93, g: 1.01, b: 1.12, brightness: 0.03, contrast: 1.06, saturation: 0.88 }), previewTint: 'rgba(186,230,253,0.14)', swatch: '#38BDF8' },

  // === Aesthetic & Mood (16) ===
  { id: 'mood_dreamy', name: 'سحابة حالمة', category: 'mood', matrix: buildMatrix({ r: 1.04, g: 1.03, b: 1.08, brightness: 0.08, contrast: 0.9, saturation: 0.92 }), previewTint: 'rgba(241,245,249,0.16)', softGlow: true, swatch: '#CBD5E1' },
  { id: 'mood_rose', name: 'باستيل وردي', category: 'mood', matrix: buildMatrix({ r: 1.12, g: 0.98, b: 1.06, brightness: 0.06, contrast: 0.93, saturation: 1.08 }), previewTint: 'rgba(244,114,182,0.13)', swatch: '#F472B6' },
  { id: 'mood_emerald', name: 'أخضر زمردي', category: 'mood', matrix: buildMatrix({ r: 0.9, g: 1.12, b: 0.96, brightness: -0.02, contrast: 1.1, saturation: 1.16 }), previewTint: 'rgba(5,150,105,0.15)', swatch: '#059669' },
  { id: 'mood_sky', name: 'سماوي منعش', category: 'mood', matrix: buildMatrix({ r: 0.92, g: 1.06, b: 1.14, brightness: 0.05, contrast: 1.02, saturation: 1.15 }), previewTint: 'rgba(56,189,248,0.14)', swatch: '#0EA5E9' },
  { id: 'mood_autumn', name: 'خريف دافئ', category: 'mood', matrix: buildMatrix({ r: 1.18, g: 1.02, b: 0.78, brightness: 0.0, contrast: 1.12, saturation: 1.2 }), previewTint: 'rgba(194,65,12,0.15)', swatch: '#C2410C' },
  { id: 'mood_espresso', name: 'قهوة إسبرسو', category: 'mood', matrix: buildMatrix({ r: 1.08, g: 0.96, b: 0.84, brightness: -0.06, contrast: 1.16, saturation: 0.78 }), previewTint: 'rgba(69,26,3,0.2)', swatch: '#451A03' },
  { id: 'mood_mist', name: 'ضباب صباحي', category: 'mood', matrix: buildMatrix({ r: 0.97, g: 0.99, b: 1.04, brightness: 0.09, contrast: 0.86, saturation: 0.8 }), previewTint: 'rgba(226,232,240,0.18)', swatch: '#94A3B8' },
  { id: 'mood_ocean', name: 'محيط عميق', category: 'mood', matrix: buildMatrix({ r: 0.82, g: 1.03, b: 1.18, brightness: -0.04, contrast: 1.14, saturation: 1.18 }), previewTint: 'rgba(3,105,161,0.18)', swatch: '#0369A1' },
  { id: 'mood_dusk', name: 'شفق مسائي', category: 'mood', matrix: buildMatrix({ r: 1.14, g: 0.92, b: 1.04, brightness: -0.03, contrast: 1.12, saturation: 1.15 }), previewTint: 'rgba(190,24,93,0.13)', swatch: '#BE185D' },
  { id: 'mood_moon', name: 'ضوء القمر', category: 'mood', matrix: buildMatrix({ r: 0.86, g: 0.95, b: 1.16, brightness: -0.07, contrast: 1.14, saturation: 0.65 }), previewTint: 'rgba(30,41,59,0.24)', swatch: '#334155' },
  { id: 'mood_sunbeam', name: 'أشعة شمس', category: 'mood', matrix: buildMatrix({ r: 1.15, g: 1.09, b: 0.88, brightness: 0.07, contrast: 1.04, saturation: 1.16 }), previewTint: 'rgba(250,204,21,0.14)', swatch: '#EAB308' },
  { id: 'mood_creamy', name: 'كريمي ناعم', category: 'mood', matrix: buildMatrix({ r: 1.06, g: 1.04, b: 0.96, brightness: 0.07, contrast: 0.91, saturation: 0.88 }), previewTint: 'rgba(255,251,235,0.16)', swatch: '#F5E6CA' },
  { id: 'mood_crimson', name: 'أحمر مخملي', category: 'mood', matrix: buildMatrix({ r: 1.2, g: 0.9, b: 0.92, brightness: -0.03, contrast: 1.14, saturation: 1.12 }), previewTint: 'rgba(185,28,28,0.15)', swatch: '#B91C1C' },
  { id: 'mood_hdr', name: 'كريستال HDR', category: 'mood', matrix: buildMatrix({ contrast: 1.24, saturation: 1.32, brightness: 0.02 }), previewTint: 'rgba(255,255,255,0.06)', swatch: '#0284C7' },
  { id: 'mood_pop', name: 'تباين فائق', category: 'mood', matrix: buildMatrix({ contrast: 1.28, saturation: 1.42, brightness: 0.01 }), previewTint: 'rgba(249,115,22,0.07)', swatch: '#F97316' },
  { id: 'mood_editorial', name: 'أحادي أنيق', category: 'mood', matrix: buildMatrix({ contrast: 1.18, saturation: 0.18, brightness: 0.02 }), previewTint: 'rgba(39,39,42,0.16)', swatch: '#3F3F46' },

  // === Art, Neon, Glitch & Fun Color Effects (20) ===
  { id: 'art_cyber', name: 'سايبر نيون', category: 'art', matrix: buildMatrix({ r: 1.15, g: 0.92, b: 1.32, contrast: 1.26, saturation: 1.45 }), previewTint: 'rgba(14,165,233,0.18)', glowColor: '#00E5FF', swatch: '#06B6D4' },
  { id: 'art_thermal', name: 'رؤية حرارية', category: 'art', matrix: buildMatrix({ r: 1.45, g: 0.72, b: 1.35, contrast: 1.4, saturation: 1.9 }), previewTint: 'rgba(239,68,68,0.2)', swatch: '#EF4444' },
  { id: 'art_xray', name: 'أشعة إكس', category: 'art', matrix: buildMatrix({ invert: true }), previewTint: 'rgba(15,23,42,0.3)', swatch: '#1E293B' },
  { id: 'art_night', name: 'ليلي عسكري', category: 'art', matrix: buildMatrix({ r: 0.45, g: 1.38, b: 0.52, contrast: 1.25, saturation: 1.2 }), previewTint: 'rgba(22,163,74,0.24)', swatch: '#16A34A' },
  { id: 'art_vhs', name: 'ريترو VHS', category: 'art', matrix: buildMatrix({ r: 1.1, g: 0.95, b: 1.12, contrast: 1.15, saturation: 1.2, brightness: 0.03 }), previewTint: 'rgba(236,72,153,0.14)', swatch: '#EC4899' },
  { id: 'art_arcade', name: 'أركيد 80s', category: 'art', matrix: buildMatrix({ r: 1.22, g: 0.88, b: 1.26, contrast: 1.22, saturation: 1.5 }), previewTint: 'rgba(217,70,239,0.15)', swatch: '#D946EF' },
  { id: 'art_aqua', name: 'أكوا نيون', category: 'art', matrix: buildMatrix({ r: 0.72, g: 1.24, b: 1.28, contrast: 1.18, saturation: 1.35 }), previewTint: 'rgba(6,182,212,0.2)', swatch: '#22D3EE' },
  { id: 'art_fire', name: 'لهب ناري', category: 'art', matrix: buildMatrix({ r: 1.38, g: 0.94, b: 0.58, contrast: 1.26, saturation: 1.45 }), previewTint: 'rgba(234,88,12,0.22)', swatch: '#F97316' },
  { id: 'art_ghost', name: 'شبح جليدي', category: 'art', matrix: buildMatrix({ r: 0.78, g: 1.06, b: 1.34, brightness: 0.08, contrast: 1.12, saturation: 0.75 }), previewTint: 'rgba(125,211,252,0.22)', swatch: '#7DD3FC' },
  { id: 'art_candy', name: 'حلم وردي', category: 'art', matrix: buildMatrix({ r: 1.22, g: 0.98, b: 1.16, brightness: 0.07, contrast: 1.06, saturation: 1.35 }), previewTint: 'rgba(249,168,212,0.18)', swatch: '#F9A8D4' },
  { id: 'art_comic', name: 'مانجا كوميك', category: 'art', matrix: buildMatrix({ contrast: 1.65, saturation: 1.6, brightness: 0.02 }), previewTint: 'rgba(250,204,21,0.1)', swatch: '#FACC15' },
  { id: 'art_tropical', name: 'استوائي', category: 'art', matrix: buildMatrix({ r: 1.08, g: 1.14, b: 0.92, contrast: 1.14, saturation: 1.38 }), previewTint: 'rgba(34,197,94,0.12)', swatch: '#22C55E' },
  { id: 'art_pharaoh', name: 'ذهبي فرعوني', category: 'art', matrix: buildMatrix({ r: 1.26, g: 1.12, b: 0.68, contrast: 1.2, saturation: 1.32 }), previewTint: 'rgba(245,158,11,0.2)', swatch: '#F59E0B' },
  { id: 'art_jade', name: 'زمرد ملكي', category: 'art', matrix: buildMatrix({ r: 0.76, g: 1.18, b: 0.98, contrast: 1.16, saturation: 1.24 }), previewTint: 'rgba(13,148,136,0.2)', swatch: '#0D9488' },
  { id: 'art_surreal', name: 'سريالي', category: 'art', matrix: buildMatrix({ r: 1.28, g: 1.06, b: 1.28, contrast: 1.3, saturation: 1.65 }), previewTint: 'rgba(244,63,94,0.14)', swatch: '#F43F5E' },
  { id: 'art_pearl', name: 'بريق لؤلؤي', category: 'art', matrix: buildMatrix({ r: 1.04, g: 1.05, b: 1.09, brightness: 0.12, contrast: 0.92, saturation: 0.78 }), previewTint: 'rgba(248,250,252,0.2)', softGlow: true, swatch: '#E2E8F0' },
  { id: 'art_shadow', name: 'ظل سينمائي', category: 'art', matrix: buildMatrix({ r: 0.92, g: 0.95, b: 1.04, brightness: -0.1, contrast: 1.36, saturation: 0.72 }), previewTint: 'rgba(9,9,11,0.25)', swatch: '#27272A' },
  { id: 'art_redpulse', name: 'موجة حمراء', category: 'art', matrix: buildMatrix({ r: 1.42, g: 0.76, b: 0.76, contrast: 1.2, saturation: 1.2 }), previewTint: 'rgba(220,38,38,0.2)', swatch: '#DC2626' },
  { id: 'art_electric', name: 'أزرق كهربائي', category: 'art', matrix: buildMatrix({ r: 0.72, g: 0.96, b: 1.42, contrast: 1.24, saturation: 1.3 }), previewTint: 'rgba(37,99,235,0.2)', swatch: '#2563EB' },
  { id: 'art_solar', name: 'شمس مضيئة', category: 'art', matrix: buildMatrix({ r: 1.32, g: 1.18, b: 0.72, brightness: 0.08, contrast: 1.18, saturation: 1.4 }), previewTint: 'rgba(251,191,36,0.2)', swatch: '#FBBF24' },
];

// 48 Interactive Funny Face Masks, Frames & Live Stamps (64 + 48 = 112 Free Filters & Effects!)
export const CAMERA_FUNNY_OVERLAYS: CameraFunnyOverlay[] = [
  { id: 'ov_none', name: 'بدون ملصق', category: 'funny', badge: 'أصلي', renderKind: 'none', accent: '#6B7280' },
  // Funny Face Masks & Props (16)
  { id: 'ov_pharaoh', name: 'تاج فرعوني', category: 'funny', badge: 'مصري', renderKind: 'pharaoh_crown', accent: '#F59E0B' },
  { id: 'ov_crown', name: 'تاج ملكي', category: 'funny', badge: 'VIP', renderKind: 'royal_crown', accent: '#EAB308' },
  { id: 'ov_shades', name: 'نظارة شمس', category: 'funny', badge: 'كول', renderKind: 'shades_classic', accent: '#111827' },
  { id: 'ov_pixel', name: 'نظارة بكسل', category: 'funny', badge: 'مضحك', renderKind: 'shades_pixel', accent: '#000000' },
  { id: 'ov_heart_shades', name: 'نظارة قلوب', category: 'funny', badge: 'مرح', renderKind: 'shades_hearts', accent: '#EF4444' },
  { id: 'ov_star_shades', name: 'نظارة نجوم', category: 'funny', badge: 'نجوم', renderKind: 'shades_stars', accent: '#F59E0B' },
  { id: 'ov_cat', name: 'أذني قطة', category: 'funny', badge: 'كيوت', renderKind: 'cat_ears', accent: '#F472B6' },
  { id: 'ov_bunny', name: 'أذني أرنب', category: 'funny', badge: 'كيوت', renderKind: 'bunny_ears', accent: '#F9A8D4' },
  { id: 'ov_puppy', name: 'فلتر الجرو', category: 'funny', badge: 'سناب', renderKind: 'puppy_ears', accent: '#B45309' },
  { id: 'ov_halo', name: 'هالة نور', category: 'funny', badge: 'ملاك', renderKind: 'angel_halo', accent: '#FDE047' },
  { id: 'ov_horns', name: 'قرون مرحة', category: 'funny', badge: 'مضحك', renderKind: 'party_horns', accent: '#DC2626' },
  { id: 'ov_mustache', name: 'شارب باشا', category: 'funny', badge: 'كوميدي', renderKind: 'pasha_mustache', accent: '#1F2937' },
  { id: 'ov_heart_eyes', name: 'عيون قلوب', category: 'funny', badge: 'حب', renderKind: 'heart_eyes', accent: '#E11D48' },
  { id: 'ov_fire', name: 'هالة نار', category: 'funny', badge: 'حماس', renderKind: 'fire_aura', accent: '#F97316' },
  { id: 'ov_flower', name: 'تاج ورود', category: 'funny', badge: 'تجميل', renderKind: 'flower_crown', accent: '#EC4899' },
  { id: 'ov_hero', name: 'قناع بطل', category: 'funny', badge: 'بطل', renderKind: 'hero_mask', accent: '#0EA5E9' },

  // Creative Frames & Magazine Covers (16)
  { id: 'ov_breaking', name: 'خبر عاجل', category: 'frames', badge: 'مضحك', renderKind: 'breaking_news', accent: '#DC2626' },
  { id: 'ov_magazine', name: 'غلاف مجلة', category: 'frames', badge: 'فخم', renderKind: 'magazine_cover', accent: '#111827' },
  { id: 'ov_vhs', name: 'كاميرا 1998', category: 'frames', badge: 'VHS', renderKind: 'vhs_1998', accent: '#22C55E' },
  { id: 'ov_polaroid', name: 'بولارويد', category: 'frames', badge: 'فوري', renderKind: 'polaroid_frame', accent: '#FFFFFF' },
  { id: 'ov_rec4k', name: 'تصوير 4K', category: 'frames', badge: 'REC', renderKind: 'rec_4k', accent: '#EF4444' },
  { id: 'ov_cinema', name: 'سينما 21:9', category: 'frames', badge: 'فيلم', renderKind: 'cinema_bars', accent: '#000000' },
  { id: 'ov_wanted', name: 'مطلوب WANTED', category: 'frames', badge: 'مضحك', renderKind: 'wanted_poster', accent: '#92400E' },
  { id: 'ov_vip', name: 'بطاقة VIP', category: 'frames', badge: 'ذهبي', renderKind: 'vip_gold', accent: '#D97706' },
  { id: 'ov_cairo', name: 'بطاقة القاهرة', category: 'frames', badge: 'مصر', renderKind: 'cairo_postcard', accent: '#0284C7' },
  { id: 'ov_filmstrip', name: 'شريط 35mm', category: 'frames', badge: 'فيلم', renderKind: 'film_strip', accent: '#18181B' },
  { id: 'ov_neon', name: 'إطار نيون', category: 'frames', badge: 'نيون', renderKind: 'neon_frame', accent: '#06B6D4' },
  { id: 'ov_verified', name: 'ختم موثّق', category: 'frames', badge: 'أزرق', renderKind: 'verified_stamp', accent: '#0095F6' },
  { id: 'ov_starcard', name: 'نجم اليوم', category: 'frames', badge: 'نجوم', renderKind: 'star_card', accent: '#F5B82E' },
  { id: 'ov_travel', name: 'تذكرة سفر', category: 'frames', badge: 'سفر', renderKind: 'travel_boarding', accent: '#0F172A' },
  { id: 'ov_vinyl', name: 'غلاف ألبوم', category: 'frames', badge: 'صوت', renderKind: 'music_vinyl', accent: '#111827' },
  { id: 'ov_ringlight', name: 'رينج لايت', category: 'frames', badge: 'تجميل', renderKind: 'ring_light', accent: '#FFFFFF' },

  // Live Stamps & Vibes (15)
  { id: 'ov_clock', name: 'الساعة الآن', category: 'stamps', badge: 'وقت', renderKind: 'live_clock', accent: '#FFFFFF' },
  { id: 'ov_date', name: 'تاريخ اليوم', category: 'stamps', badge: 'تاريخ', renderKind: 'live_date', accent: '#FFFFFF' },
  { id: 'ov_live', name: 'شارة LIVE', category: 'stamps', badge: 'مباشر', renderKind: 'live_badge', accent: '#EF4444' },
  { id: 'ov_chill', name: 'مود رايق', category: 'stamps', badge: 'مزاج', renderKind: 'mood_chill', accent: '#0EA5E9' },
  { id: 'ov_focus', name: 'وضع التركيز', category: 'stamps', badge: 'عمل', renderKind: 'mood_focus', accent: '#111827' },
  { id: 'ov_coffee', name: 'وقت القهوة', category: 'stamps', badge: 'قهوة', renderKind: 'coffee_stamp', accent: '#78350F' },
  { id: 'ov_energy', name: 'طاقة 100%', category: 'stamps', badge: 'حماس', renderKind: 'energy_100', accent: '#16A34A' },
  { id: 'ov_sparkle', name: 'بريق نجوم', category: 'stamps', badge: 'تجميل', renderKind: 'sparkle_frame', accent: '#FDE047' },
  { id: 'ov_warmleak', name: 'تسرب ضوء', category: 'stamps', badge: 'فيلم', renderKind: 'warm_leak', accent: '#F97316' },
  { id: 'ov_sunflare', name: 'إشعاع شمسي', category: 'stamps', badge: 'شمس', renderKind: 'sun_flare', accent: '#FBBF24' },
  { id: 'ov_whiteborder', name: 'إطار أبيض', category: 'stamps', badge: 'نظيف', renderKind: 'white_border', accent: '#FFFFFF' },
  { id: 'ov_egygram', name: 'علامة إيجي غرام', category: 'stamps', badge: 'رسمي', renderKind: 'egygram_stamp', accent: '#0B224E' },
  { id: 'ov_hearts', name: 'قلوب متطايرة', category: 'stamps', badge: 'تفاعل', renderKind: 'floating_hearts', accent: '#F43F5E' },
  { id: 'ov_goldborder', name: 'إطار ذهبي', category: 'stamps', badge: 'ملكي', renderKind: 'gold_border', accent: '#D98E04' },
  { id: 'ov_caption', name: 'تعليق أنيق', category: 'stamps', badge: 'نص', renderKind: 'minimal_caption', accent: '#111827' },
];

export function getColorFilterById(id?: string | null): CameraColorFilter {
  if (!id) return CAMERA_COLOR_FILTERS[0];
  return CAMERA_COLOR_FILTERS.find((f) => f.id === id) || CAMERA_COLOR_FILTERS[0];
}

export function getOverlayById(id?: string | null): CameraFunnyOverlay {
  if (!id) return CAMERA_FUNNY_OVERLAYS[0];
  return CAMERA_FUNNY_OVERLAYS.find((o) => o.id === id) || CAMERA_FUNNY_OVERLAYS[0];
}
