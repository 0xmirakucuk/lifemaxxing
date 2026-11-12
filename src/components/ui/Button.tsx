import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { haptic } from '../../services/haptics';
import { useTheme } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/tokens';
import { Icon, type IconName } from './Icon';
import { Pressy } from './Pressy';
import { Txt } from './Txt';

/** `peach` is the screen's one loud action (coral in Coral Stack); `outline` is a hairline ink pill. */
type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'peach' | 'outline';

interface Props {
  title: string;
  onPress: () => void;
  variant?: Variant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
}

export function Button({ title, onPress, variant = 'primary', icon, loading, disabled, small, style, accessibilityHint }: Props) {
  const { c } = useTheme();
  const bg = { primary: c.accent, secondary: c.surfaceAlt, ghost: 'transparent', danger: c.dangerSoft, peach: c.cta, outline: 'transparent' }[variant];
  const fg = { primary: c.onAccent, secondary: c.text, ghost: c.accent, danger: c.danger, peach: c.onCta, outline: c.text }[variant];
  const inactive = disabled || loading;
  return (
    <Pressy
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={[
        styles.base,
        small && styles.small,
        { backgroundColor: bg, opacity: disabled ? 0.45 : 1 },
        variant === 'ghost' && { paddingHorizontal: spacing.sm },
        variant === 'outline' && { borderWidth: 1, borderColor: c.text },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          {icon ? <Icon name={icon} size={small ? 16 : 18} color={fg} /> : null}
          <Txt variant="bodyMedium" style={{ color: fg, fontSize: small ? 14 : 15 }}>
            {title}
          </Txt>
        </View>
      )}
    </Pressy>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  size = 40,
  tone = 'surface',
  color,
}: {
  icon: IconName;
  onPress: () => void;
  label: string;
  size?: number;
  tone?: 'surface' | 'accent' | 'clear' | 'glass' | 'outline';
  color?: string;
}) {
  const { c } = useTheme();
  const bg = { surface: c.surfaceAlt, accent: c.accent, clear: 'transparent', glass: 'rgba(16,16,22,0.45)', outline: 'transparent' }[tone];
  const fg = color ?? (tone === 'accent' ? c.onAccent : tone === 'glass' ? '#ECEEF2' : c.text);
  return (
    <Pressy
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', borderWidth: tone === 'outline' ? 1 : 0, borderColor: fg }}
    >
      <Icon name={icon} size={size * 0.48} color={fg} />
    </Pressy>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 50,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  small: { minHeight: 38, paddingHorizontal: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
