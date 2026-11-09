import { Text, type TextProps } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { type as typeScale, type TypeVariant } from '../../theme/tokens';

type Tone = 'default' | 'muted' | 'faint' | 'accent' | 'peach' | 'danger' | 'success' | 'onAccent' | 'light';

export interface TxtProps extends TextProps {
  variant?: TypeVariant;
  tone?: Tone;
  center?: boolean;
}

export function Txt({ variant = 'body', tone = 'default', center, style, ...rest }: TxtProps) {
  const { c } = useTheme();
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
      style={[typeScale[variant], { color }, center && { textAlign: 'center' }, style]}
      {...rest}
    />
  );
}
