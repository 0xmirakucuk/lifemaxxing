import { BlurView } from 'expo-blur';
import { GlassView, type GlassStyle } from 'expo-glass-effect';
import { Platform, StyleSheet, View, type ColorValue, type ViewProps } from 'react-native';

import { useBlurTarget } from '@/components/glass/blur-target';
import { Radii } from '@/constants/theme';
import { useGlassCapability } from '@/hooks/use-glass-capability';
import { useScheme, useTheme } from '@/hooks/use-theme';

export type GlassSurfaceProps = ViewProps & {
  /** `regular`: okunabilirlik öncelikli (bar, sheet). `clear`: medyanın üstünde, daha şeffaf. */
  variant?: Exclude<GlassStyle, 'none'>;
  /** Sadece birincil aksiyonlarda kullan. Camı renklendirir ama şeffaflığını korur. */
  tint?: ColorValue;
  /** Dokunulduğunda camın parlayıp esnemesi (iOS 26). Butonlar için açık olmalı. */
  interactive?: boolean;
  /** Köşe yarıçapı. Varsayılan kapsül. */
  radius?: number;
  /** Gölgeyi kapat (iç içe kullanımlar için). */
  flat?: boolean;
};

/**
 * Tasarım dilinin temel yapı taşı. Kontrol katmanındaki her yüzey bunu kullanır.
 *
 * Üç kademeli:
 *  1. iOS 26+: native `GlassView` (gerçek kırılma, specular ışık, morph).
 *  2. Diğerleri: `BlurView` + yarı saydam dolgu + üst kenarda specular parlama + ince ışık çizgisi.
 *  3. Reduce Transparency: opak yüzey, aynı şekil ve gölge.
 */
export function GlassSurface({
  variant = 'regular',
  tint,
  interactive = false,
  radius = Radii.capsule,
  flat = false,
  style,
  children,
  ...rest
}: GlassSurfaceProps) {
  const capability = useGlassCapability();
  const scheme = useScheme();
  const theme = useTheme();
  const blurTarget = useBlurTarget();

  const shape = { borderRadius: radius, borderCurve: 'continuous' as const };
  const shadow = flat ? null : { boxShadow: `0 10px 30px -8px ${theme.glassShadow}` };

  if (capability === 'liquid') {
    return (
      <GlassView
        glassEffectStyle={variant}
        tintColor={tint}
        isInteractive={interactive}
        style={[shape, style]}
        {...rest}>
        {children}
      </GlassView>
    );
  }

  if (capability === 'solid') {
    return (
      <View
        style={[
          shape,
          shadow,
          { backgroundColor: tint ?? theme.glassSolid, borderWidth: 1, borderColor: theme.surfaceStroke },
          style,
        ]}
        {...rest}>
        {children}
      </View>
    );
  }

  return (
    <View style={[shape, shadow, style]} {...rest}>
      {/* Arkadakini bulanıklaştır */}
      <BlurView
        intensity={variant === 'clear' ? 24 : 48}
        tint={scheme === 'dark' ? 'systemUltraThinMaterialDark' : 'systemUltraThinMaterialLight'}
        blurTarget={blurTarget ?? undefined}
        blurMethod={Platform.OS === 'android' && blurTarget ? 'dimezisBlurViewSdk31Plus' : 'none'}
        style={[StyleSheet.absoluteFill, shape, styles.clip]}
      />
      {/* Dolgu + isteğe bağlı tint */}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          shape,
          { backgroundColor: tint ?? theme.glassFill, opacity: tint ? 0.82 : 1 },
        ]}
      />
      {/* Specular: üstten gelen ışık, alta doğru sönen gölge — camın kalınlık hissi */}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          shape,
          {
            backgroundImage: `linear-gradient(180deg, ${theme.glassHighlight} 0%, transparent 38%, transparent 70%, ${theme.glassShade} 100%)`,
            opacity: variant === 'clear' ? 0.35 : 0.55,
          },
        ]}
      />
      {/* Kenar ışığı: ince, üstte parlak hairline */}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          shape,
          {
            borderWidth: StyleSheet.hairlineWidth * 2,
            borderColor: theme.glassStroke,
            boxShadow: `inset 0 1px 0 ${theme.glassHighlight}`,
          },
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
});
