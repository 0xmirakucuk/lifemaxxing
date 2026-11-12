export type ColorScheme = 'light' | 'dark';
/** Visual style. `lavender` is the original theme; `coral` is Coral Stack (docs/coral-stack.md). */
export type ThemeStyle = 'lavender' | 'coral';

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
  /** The one loud action per screen (Start focus). Lavender: same as accent. */
  cta: string;
  onCta: string;
  /** Blur-fallback glass fill and light edge. */
  glassFill: string;
  glassEdge: string;
  /** Focus screen ground and its watermark shape. */
  focusBg: string;
  focusMark: string;
}

/**
 * Palette — see DESIGN.md §1. Neutral cool grays, one accent (lavender).
 * `peach` is kept as a key for existing call sites but now resolves to the accent,
 * so streaks, XP and timers share the single highlight color.
 */
const lavender: Record<ColorScheme, Palette> = {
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
    cta: '#A78BFA',
    onCta: '#0E1014',
    glassFill: 'rgba(31,35,43,0.55)',
    glassEdge: 'rgba(255,255,255,0.10)',
    focusBg: '#101016',
    focusMark: '#A78BFA',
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
    cta: '#7651BD',
    onCta: '#FFFFFF',
    glassFill: 'rgba(252,252,253,0.6)',
    glassEdge: 'rgba(255,255,255,0.8)',
    focusBg: '#101016',
    focusMark: '#A78BFA',
  },
};

/**
 * Coral Stack (docs/coral-stack.md): warm stone ground, near-black ink as the working
 * accent, coral only for the single main action, cards tinted by Life Area.
 * The dark theme is warm charcoal; cards are one step lighter than the ground.
 */
const coral: Record<ColorScheme, Palette> = {
  dark: {
    bg: '#161513',
    bgDeep: '#100F0E',
    surface: '#22201D',
    surfaceAlt: '#2C2A26',
    text: '#F2EFE8',
    textMuted: '#A29D93',
    textFaint: '#77736B',
    accent: '#F2EFE8',
    accentSoft: 'rgba(242,239,232,0.10)',
    onAccent: '#161513',
    peach: '#F67462',
    peachSoft: 'rgba(246,116,98,0.16)',
    border: '#34312C',
    success: '#F2EFE8',
    successSoft: 'rgba(242,239,232,0.10)',
    warning: '#F5A524',
    danger: '#F2555A',
    dangerSoft: 'rgba(242,85,90,0.14)',
    overlay: 'rgba(0,0,0,0.5)',
    tabBar: 'rgba(40,38,34,0.72)',
    cta: '#F67462',
    onCta: '#141311',
    glassFill: 'rgba(40,38,34,0.55)',
    glassEdge: 'rgba(255,255,255,0.12)',
    focusBg: '#2A1A16',
    focusMark: '#4D2A21',
  },
  light: {
    bg: '#E3E1D8',
    bgDeep: '#D8D6CC',
    surface: '#F6F5F0',
    surfaceAlt: '#EAE8E0',
    text: '#141311',
    textMuted: '#6A665D',
    textFaint: '#8E8A80', // decoration and large text only
    accent: '#141311',
    accentSoft: 'rgba(20,19,17,0.07)',
    onAccent: '#F6F5F0',
    peach: '#E65F4C',
    peachSoft: 'rgba(230,95,76,0.12)',
    border: '#D6D3C9',
    success: '#141311',
    successSoft: 'rgba(20,19,17,0.07)',
    warning: '#B45309',
    danger: '#C9302C',
    dangerSoft: 'rgba(201,48,44,0.10)',
    overlay: 'rgba(30,28,24,0.32)',
    tabBar: 'rgba(244,242,234,0.72)',
    cta: '#F67462',
    onCta: '#141311',
    glassFill: 'rgba(244,242,234,0.58)',
    glassEdge: 'rgba(255,255,255,0.7)',
    focusBg: '#EFE6DF',
    focusMark: '#E8D3C8',
  },
};

export const palettes: Record<ThemeStyle, Record<ColorScheme, Palette>> = { lavender, coral };

/** Mix two #RRGGBB colors; `t` is the share of `a`. */
export function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1, 7), 16);
  const pb = parseInt(b.slice(1, 7), 16);
  const ch = (shift: number) => Math.round(((pa >> shift) & 255) * t + ((pb >> shift) & 255) * (1 - t));
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1).toUpperCase()}`;
}

/**
 * Coral Stack card fill for a Life Area color: a low-chroma tint of the area color
 * over the card tone, so text stays plain ink/cream in both themes.
 */
export function areaTint(color: string | null | undefined, scheme: ColorScheme): string {
  const base = scheme === 'dark' ? '#1A1917' : '#F7F6F1';
  if (!color || !/^#[0-9a-f]{6}/i.test(color)) return scheme === 'dark' ? coral.dark.surface : coral.light.surface;
  return mix(color, base, scheme === 'dark' ? 0.18 : 0.14);
}

/** Coral Stack uses Google Sans Flex; one registered family per weight (loaded in app/_layout). */
export const coralFonts = {
  '400': 'GoogleSansFlex_400Regular',
  '500': 'GoogleSansFlex_500Medium',
  '600': 'GoogleSansFlex_600SemiBold',
  '700': 'GoogleSansFlex_700Bold',
} as const;

export function coralFontFamily(weight: string | number | undefined): string {
  const w = String(weight ?? '400');
  if (w === 'bold') return coralFonts['700'];
  if (w === 'normal') return coralFonts['400'];
  return coralFonts[(w in coralFonts ? w : Number(w) >= 700 ? '700' : Number(w) >= 600 ? '600' : Number(w) >= 500 ? '500' : '400') as keyof typeof coralFonts];
}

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
