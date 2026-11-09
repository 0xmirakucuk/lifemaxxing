export type ColorScheme = 'light' | 'dark';

export interface Palette {
  bg: string;
  bgDeep: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  textFaint: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  peach: string;
  peachSoft: string;
  border: string;
  success: string;
  successSoft: string;
  warning: string;
  danger: string;
  dangerSoft: string;
  overlay: string;
  tabBar: string;
}

/**
 * Palette — see DESIGN.md §1. Neutral cool grays, one accent (lavender).
 * `peach` is kept as a key for existing call sites but now resolves to the accent,
 * so streaks, XP and timers share the single highlight color.
 */
export const palettes: Record<ColorScheme, Palette> = {
  dark: {
    bg: '#0E1014',
    bgDeep: '#0A0C0F',
    surface: '#171A20',
    surfaceAlt: '#1F232B',
    text: '#ECEEF2',
    textMuted: '#9AA1AC',
    textFaint: '#6B727D',
    accent: '#A78BFA',
    accentSoft: 'rgba(167,139,250,0.16)',
    onAccent: '#0E1014',
    peach: '#A78BFA',
    peachSoft: 'rgba(167,139,250,0.16)',
    border: '#262A32',
    success: '#A78BFA',
    successSoft: 'rgba(167,139,250,0.16)',
    warning: '#F5A524',
    danger: '#E5484D',
    dangerSoft: 'rgba(229,72,77,0.14)',
    overlay: 'rgba(5,6,8,0.55)',
    tabBar: 'rgba(23,26,32,0.72)',
  },
  light: {
    bg: '#F2F3F5',
    bgDeep: '#E8EAED',
    surface: '#FCFCFD',
    surfaceAlt: '#ECEDF0',
    text: '#14161A',
    textMuted: '#5B616B',
    textFaint: '#8A9099', // decoration and large text only
    accent: '#7651BD',
    accentSoft: 'rgba(118,81,189,0.10)',
    onAccent: '#FFFFFF',
    peach: '#7651BD',
    peachSoft: 'rgba(118,81,189,0.10)',
    border: '#E2E4E8',
    success: '#7651BD',
    successSoft: 'rgba(118,81,189,0.10)',
    warning: '#B45309',
    danger: '#D93036',
    dangerSoft: 'rgba(217,48,54,0.10)',
    overlay: 'rgba(20,22,26,0.35)',
    tabBar: 'rgba(252,252,253,0.72)',
  },
};

/** 4/8 grid (DESIGN.md §3). `xl` is the screen gutter, `xxl` the gap between sections. */
export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 16, xxl: 32, xxxl: 48 } as const;
/** `lg` = grouped list / card, `xl` = bottom sheet. Nested shapes: outer − inset. */
export const radii = { sm: 12, md: 16, lg: 20, xl: 32, pill: 999 } as const;

/**
 * One family: the system font (SF Pro / Roboto). Weights instead of font files.
 * See DESIGN.md §2 — six sizes: 34, 22, 17, 15, 13 (+ tabular numbers).
 */
export const weight = {
  regular: { fontWeight: '400' },
  medium: { fontWeight: '500' },
  semibold: { fontWeight: '600' },
  bold: { fontWeight: '700' },
} as const;

export const type = {
  hero: { fontSize: 34, lineHeight: 40, letterSpacing: -0.8, fontWeight: '700' },
  display: { fontSize: 34, lineHeight: 40, letterSpacing: -0.8, fontWeight: '700' },
  title: { fontSize: 22, lineHeight: 26, letterSpacing: -0.4, fontWeight: '600' },
  heading: { fontSize: 17, lineHeight: 22, letterSpacing: -0.2, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' },
  bodyMedium: { fontSize: 17, lineHeight: 22, fontWeight: '500' },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  quote: { fontSize: 17, lineHeight: 22, fontWeight: '400', fontStyle: 'italic' },
} as const;

export type TypeVariant = keyof typeof type;

/** User-selectable colors for Life Areas, readable in both themes. */
export const AREA_COLORS = [
  '#A78BFA', // lavender
  '#F4AE79', // peach
  '#7FB4E8', // sky
  '#7FD1AE', // sage
  '#E88FB4', // rose
  '#E8C66A', // gold
  '#8FA3E8', // periwinkle
  '#D98B6A', // terracotta
] as const;

export const AREA_ICONS = [
  'school-outline',
  'briefcase-outline',
  'bulb-outline',
  'barbell-outline',
  'chatbubbles-outline',
  'airplane-outline',
  'heart-outline',
  'leaf-outline',
  'musical-notes-outline',
  'brush-outline',
  'cash-outline',
  'code-slash-outline',
  'home-outline',
  'people-outline',
  'book-outline',
  'sparkles-outline',
] as const;
