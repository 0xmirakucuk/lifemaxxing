import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { coralFontFamily, type as typeScale, type TypeVariant } from '../../theme/tokens';

type Tone = 'default' | 'muted' | 'faint' | 'accent' | 'peach' | 'danger' | 'success' | 'onAccent' | 'light';

export interface TxtProps extends TextProps {
  variant?: TypeVariant;
  tone?: Tone;
  center?: boolean;
}

export function Txt({ variant = 'body', tone = 'default', center, style, ...rest }: TxtProps) {
  const { c, coral } = useTheme();
  const color = {
    default: c.text,
    muted: c.textMuted,
    faint: c.textFaint,
    accent: c.accent,
    peach: c.peach,
    danger: c.danger,
    success: c.success,
    onAccent: c.onAccent,
    light: '#ECEEF2',
  }[tone];
  return (
    <Text
      maxFontSizeMultiplier={variant === 'hero' || variant === 'display' ? 1.4 : 1.8}
      style={coral ? withCoralFont([typeScale[variant], { color }, center && { textAlign: 'center' }, style]) : [typeScale[variant], { color }, center && { textAlign: 'center' }, style]}
      {...rest}
    />
  );
}

/**
 * Coral Stack: map the resolved weight onto the matching Google Sans Flex face.
 * Custom fonts register one family per weight, so fontWeight is dropped to avoid
 * synthetic bolding or a fallback to the system font.
 */
export function withCoralFont(style: Parameters<typeof StyleSheet.flatten>[0]): TextStyle {
  const flat = (StyleSheet.flatten(style) ?? {}) as TextStyle;
  return { ...flat, fontFamily: coralFontFamily(flat.fontWeight), fontWeight: undefined };
}
