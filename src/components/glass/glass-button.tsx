import * as Haptics from 'expo-haptics';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { Platform, Pressable, StyleSheet, Text, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { GlassSurface } from '@/components/glass/glass-surface';
import { Motion, Radii, Spacing } from '@/constants/theme';
import { useGlassCapability } from '@/hooks/use-glass-capability';
import { useTheme } from '@/hooks/use-theme';

type GlassButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  label?: string;
  icon?: SymbolViewProps['name'];
  /** `glass`: nötr cam (varsayılan). `prominent`: accent tint'li cam — ekranda tek birincil aksiyon. */
  kind?: 'glass' | 'prominent';
  size?: 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
};

const SIZES = {
  sm: { height: 36, icon: 16, font: 14, pad: Spacing.three },
  md: { height: 48, icon: 20, font: 16, pad: Spacing.four },
  lg: { height: 60, icon: 24, font: 17, pad: Spacing.four },
} as const;

/**
 * Kapsül (etiketli) ya da daire (sadece ikon) cam buton.
 * iOS 26'da basma tepkisini native interactive glass verir; diğer platformlarda yaylı ölçek animasyonu.
 */
export function GlassButton({
  label,
  icon,
  kind = 'glass',
  size = 'md',
  style,
  onPressIn,
  onPressOut,
  onPress,
  ...rest
}: GlassButtonProps) {
  const theme = useTheme();
  const capability = useGlassCapability();
  const s = SIZES[size];
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const prominent = kind === 'prominent';
  const fg = prominent ? theme.onAccent : theme.text;
  const iconOnly = !label;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPressIn={(e) => {
        if (capability !== 'liquid') scale.value = withSpring(Motion.pressScale, Motion.press);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.value = withSpring(1, Motion.press);
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.(e);
      }}
      style={style}
      {...rest}>
      <Animated.View style={animatedStyle}>
        <GlassSurface
          interactive
          radius={Radii.capsule}
          tint={prominent ? theme.accent : undefined}
          style={[
            styles.base,
            { height: s.height, gap: Spacing.two },
            iconOnly ? { width: s.height } : { paddingHorizontal: s.pad },
          ]}>
          {icon ? <SymbolView name={icon} size={s.icon} tintColor={fg} weight="semibold" /> : null}
          {label ? <Text style={[styles.label, { color: fg, fontSize: s.font }]}>{label}</Text> : null}
        </GlassSurface>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontWeight: '600',
    letterSpacing: -0.2,
  },
});
