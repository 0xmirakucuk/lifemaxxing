export type ColorScheme = 'light' | 'dark';

export interface Palette {
  bg: string;
  bgDeep: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  textFaint: string;
  accent: string; // lavender
  accentSoft: string;
  onAccent: string;
  peach: string;
  peachSoft: string;
  border: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  overlay: string;
  tabBar: string;
}

export const palettes: Record<ColorScheme, Palette> = {
  dark: {
    bg: '#17171F',
    bgDeep: '#101016',
    surface: '#292733',
    surfaceAlt: '#332F3F',
    text: '#F6F1E9',
    textMuted: '#C5BDCC',
    textFaint: '#958DA0',
    accent: '#A78BFA',
    accentSoft: 'rgba(167,139,250,0.16)',
    onAccent: '#17171F',
    peach: '#F4AE79',
    peachSoft: 'rgba(244,174,121,0.16)',
    border: '#484353',
    success: '#7FD1AE',
    successSoft: 'rgba(127,209,174,0.16)',
    danger: '#F28B8B',
    dangerSoft: 'rgba(242,139,139,0.14)',
    overlay: 'rgba(8,8,12,0.6)',
    tabBar: 'rgba(23,23,31,0.96)',
  },
  light: {
    bg: '#F6F1E9',
    bgDeep: '#EDE6DB',
    surface: '#FFFFFF',
    surfaceAlt: '#F1ECF4',
    text: '#24212B',
    textMuted: '#665F70',
    textFaint: '#8A8293', // used only for non-essential decoration and large text
    accent: '#7651BD',
    accentSoft: 'rgba(118,81,189,0.12)',
    onAccent: '#FFFFFF',
    peach: '#AD622C',
    peachSoft: 'rgba(173,98,44,0.12)',
    border: '#DDD6DE',
    success: '#2E7D5B',
    successSoft: 'rgba(46,125,91,0.12)',
    danger: '#B3423F',
    dangerSoft: 'rgba(179,66,63,0.10)',
    overlay: 'rgba(36,33,43,0.45)',
    tabBar: 'rgba(255,255,255,0.97)',
  },
};

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;
export const radii = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 } as const;

export const fonts = {
  display: 'Fraunces_600SemiBold',
  displayRegular: 'Fraunces_400Regular',
  displayItalic: 'Fraunces_400Regular_Italic',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
} as const;

export const type = {
  hero: { fontFamily: fonts.display, fontSize: 34, lineHeight: 40, letterSpacing: -0.5 },
  display: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34, letterSpacing: -0.3 },
  title: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, letterSpacing: -0.2 },
  heading: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22 },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22 },
  caption: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 16, letterSpacing: 0.6, textTransform: 'uppercase' as const },
  quote: { fontFamily: fonts.displayItalic, fontSize: 18, lineHeight: 26 },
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
