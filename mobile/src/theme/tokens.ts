export type ThemeMode = 'light' | 'dark';

export interface AppThemeColors {
  mode: ThemeMode;
  bgPage: string;
  bgSurface: string;
  bgElevated: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  borderHairline: string;
  borderSubtle: string;
  accentBlue: string;
  accentBlueSoft: string;
  accentGold: string;
  accentGoldSoft: string;
  accentGreen: string;
  accentGreenSoft: string;
  accentRed: string;
  accentRedSoft: string;
  glassBg: string;
  storyRingStart: string;
  storyRingEnd: string;
}

// Strict Monochrome Invariants matching AGENTS.md v7/v8
export const LIGHT_COLORS: AppThemeColors = {
  mode: 'light',
  bgPage: '#FAFAFA',
  bgSurface: '#FFFFFF',
  bgElevated: '#F0F2F5',
  textPrimary: '#050505',
  textSecondary: '#65676B',
  textMuted: '#8E8E8E',
  borderHairline: '#DBDBDB',
  borderSubtle: '#EFEFEF',
  accentBlue: '#0095F6',
  accentBlueSoft: 'rgba(0, 149, 246, 0.12)',
  accentGold: '#D98E04',
  accentGoldSoft: 'rgba(245, 184, 46, 0.14)',
  accentGreen: '#0E9F6E',
  accentGreenSoft: 'rgba(14, 159, 110, 0.12)',
  accentRed: '#ED4956',
  accentRedSoft: 'rgba(237, 73, 86, 0.12)',
  glassBg: 'rgba(255, 255, 255, 0.88)',
  storyRingStart: '#0B224E',
  storyRingEnd: '#FFB84D',
};

export const DARK_COLORS: AppThemeColors = {
  mode: 'dark',
  bgPage: '#000000',
  bgSurface: '#121212',
  bgElevated: '#1E1E1E',
  textPrimary: '#F5F5F5',
  textSecondary: '#A8A8A8',
  textMuted: '#737373',
  borderHairline: '#262626',
  borderSubtle: '#1C1C1C',
  accentBlue: '#0095F6',
  accentBlueSoft: 'rgba(0, 149, 246, 0.18)',
  accentGold: '#F5B82E',
  accentGoldSoft: 'rgba(245, 184, 46, 0.16)',
  accentGreen: '#22C55E',
  accentGreenSoft: 'rgba(34, 197, 94, 0.16)',
  accentRed: '#FF4D5E',
  accentRedSoft: 'rgba(255, 77, 94, 0.16)',
  glassBg: 'rgba(18, 18, 18, 0.86)',
  storyRingStart: '#5CE1FF',
  storyRingEnd: '#FFB84D',
};

export const BRAND_ASSETS = {
  pyramidIcon: require('../../assets/brand/pyramid-icon.jpg') as number,
  wordmarkLight: require('../../assets/brand/wordmark-light.png') as number,
  wordmarkDark: require('../../assets/brand/wordmark-dark.png') as number,
};
