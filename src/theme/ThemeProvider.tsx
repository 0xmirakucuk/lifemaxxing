import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useUi } from '../stores/ui';
import { palettes, type ColorScheme, type Palette, type ThemeStyle } from './tokens';

interface ThemeValue {
  scheme: ColorScheme;
  /** Visual style; `coral` switches layouts that differ beyond color (stacked cards, Focus ground). */
  style: ThemeStyle;
  coral: boolean;
  c: Palette;
}

const ThemeContext = createContext<ThemeValue>({ scheme: 'dark', style: 'lavender', coral: false, c: palettes.lavender.dark });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const pref = useUi((s) => s.themePref);
  const style = useUi((s) => s.themeStyle);
  const scheme: ColorScheme = pref === 'system' ? (system === 'light' ? 'light' : 'dark') : pref;
  const value = useMemo(() => ({ scheme, style, coral: style === 'coral', c: palettes[style][scheme] }), [scheme, style]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
