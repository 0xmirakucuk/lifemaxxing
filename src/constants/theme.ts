/**
 * Lifemaxxing design tokens — Liquid Glass dili.
 *
 * İki katman var:
 *  - İçerik katmanı (content): kartlar, listeler, grafikler. Opak/yarı opak `surface` renkleri kullanır.
 *  - Kontrol katmanı (chrome): tab bar, header, FAB, sheet. Sadece burası cam (`glass*` token'ları).
 *
 * Ayrıntılar için DESIGN.md.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#0B0B10',
    textSecondary: 'rgba(11, 11, 16, 0.58)',
    textTertiary: 'rgba(11, 11, 16, 0.36)',
    background: '#F3F2F8',

    /** İçerik katmanı — cam DEĞİL. */
    surface: 'rgba(255, 255, 255, 0.78)',
    surfaceStroke: 'rgba(11, 11, 16, 0.06)',
    track: 'rgba(11, 11, 16, 0.08)',

    /** Kontrol katmanı — fallback cam (iOS < 26, Android, web). */
    glassFill: 'rgba(255, 255, 255, 0.30)',
    glassStroke: 'rgba(255, 255, 255, 0.65)',
    glassHighlight: 'rgba(255, 255, 255, 0.95)',
    glassShade: 'rgba(11, 11, 16, 0.06)',
    glassShadow: 'rgba(24, 22, 48, 0.18)',
    /** "Reduce Transparency" açıkken camın yerini alan opak yüzey. */
    glassSolid: '#FFFFFF',

    accent: '#22C55E',
    onAccent: '#FFFFFF',
  },
  dark: {
    text: '#F5F5F7',
    textSecondary: 'rgba(245, 245, 247, 0.62)',
    textTertiary: 'rgba(245, 245, 247, 0.38)',
    background: '#07070B',

    surface: 'rgba(28, 28, 34, 0.72)',
    surfaceStroke: 'rgba(255, 255, 255, 0.07)',
    track: 'rgba(255, 255, 255, 0.10)',

    glassFill: 'rgba(40, 40, 52, 0.30)',
    glassStroke: 'rgba(255, 255, 255, 0.16)',
    glassHighlight: 'rgba(255, 255, 255, 0.38)',
    glassShade: 'rgba(0, 0, 0, 0.25)',
    glassShadow: 'rgba(0, 0, 0, 0.45)',
    glassSolid: '#1C1C22',

    accent: '#30D158',
    onAccent: '#03210E',
  },
} as const;

export type Scheme = keyof typeof Colors;
export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

/**
 * Alan (pillar) renkleri. Camın kırabileceği "canlı" renkler — içerikte ve ambient arka planda kullanılır,
 * cam yüzeylerin kendisini boyamak için değil.
 */
export const Pillars = {
  body: { label: 'Beden', color: '#FF7A45' },
  mind: { label: 'Zihin', color: '#A86BFF' },
  sleep: { label: 'Uyku', color: '#5B8CFF' },
  social: { label: 'Sosyal', color: '#FF5E9C' },
  wealth: { label: 'Finans', color: '#2BD67B' },
} as const;

export type Pillar = keyof typeof Pillars;

/** Ambient arka plan blob renkleri. Cam bu renkleri kırarak "sıvı" görünür. */
export const Ambient = {
  light: {
    base: '#F3F2F8',
    blobs: ['#B9F5D0', '#D9C8FF', '#FFE1B8', '#BFD6FF'],
  },
  dark: {
    base: '#07070B',
    blobs: ['#0F5F3A', '#3F1D8A', '#7A2E10', '#123C8C'],
  },
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

/**
 * Köşe yarıçapları. Liquid Glass'ta keskin köşe yok; kapsül ve büyük yarıçaplar baskın.
 * İç içe şekillerde `concentric()` kullan.
 */
export const Radii = {
  sm: 12,
  md: 20,
  lg: 28,
  xl: 36,
  capsule: 999,
} as const;

/**
 * Eş merkezli köşe: iç şeklin yarıçapı = dış yarıçap − aradaki boşluk.
 * Böylece iç içe şekiller birbirine (ve cihaz köşelerine) paralel kalır.
 */
export function concentric(outerRadius: number, inset: number, min = 6) {
  return Math.max(outerRadius - inset, min);
}

/** Hareket token'ları — cam "sıvı" hissetsin diye yaylı (spring) animasyonlar. */
export const Motion = {
  press: { damping: 15, stiffness: 320, mass: 0.6 },
  morph: { damping: 18, stiffness: 180, mass: 0.9 },
  pressScale: 0.94,
  ambientDurationMs: 18000,
} as const;

/** Cam elemanların birbirine yaklaşınca birleşmeye başladığı mesafe (GlassContainer spacing). */
export const GlassMergeSpacing = 24;

/** Yüzen tab bar'ın altında bırakılacak boşluk. */
export const BottomTabInset = Platform.select({ ios: 88, android: 96, web: 96 }) ?? 0;
export const MaxContentWidth = 720;
