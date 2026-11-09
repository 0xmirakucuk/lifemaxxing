import { BlurView } from 'expo-blur';
import { GlassView } from 'expo-glass-effect';
import { StyleSheet, View, type ColorValue, type ViewProps } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radii } from '../../theme/tokens';
import { useGlassCapability } from './useGlassCapability';

export type GlassSurfaceProps = ViewProps & {
  /** `regular` for bars and sheets (legibility first), `clear` over media. */
  variant?: 'regular' | 'clear';
  /** Primary action only (one per screen, DESIGN.md §5.1). */
  tint?: ColorValue;
  /** Glass reacts to touch on iOS 26. On for buttons. */
  interactive?: boolean;
  radius?: number;
  flat?: boolean;
};

/**
 * The single glass primitive. Used only in the navigation layer:
 * tab bar, FAB and bottom sheets (DESIGN.md §5).
 */
export function GlassSurface({ variant = 'regular', tint, interactive = false, radius = radii.pill, flat = false, style, children, ...rest }: GlassSurfaceProps) {
  const capability = useGlassCapability();
  const { c, scheme } = useTheme();
  const shape = { borderRadius: radius, borderCurve: 'continuous' as const };
  const shadow = flat || scheme === 'dark' ? null : { boxShadow: '0 8px 24px -8px rgba(20,22,26,0.18)' };

  if (capability === 'liquid') {
    return (
      <GlassView glassEffectStyle={variant} tintColor={tint} isInteractive={interactive} style={[shape, style]} {...rest}>
        {children}
      </GlassView>
    );
  }

  if (capability === 'solid') {
    return (
      <View style={[shape, shadow, { backgroundColor: tint ?? c.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border }, style]} {...rest}>
        {children}
      </View>
    );
  }

  const fill = scheme === 'dark' ? 'rgba(31,35,43,0.55)' : 'rgba(252,252,253,0.6)';
  const edge = scheme === 'dark' ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.8)';
  return (
    // zIndex 0 makes a stacking context; the decorative layers sit at -1 so content (incl. plain Text on web) always paints above them.
    <View style={[shape, shadow, { zIndex: 0 }, style]} {...rest}>
      <BlurView
        intensity={variant === 'clear' ? 20 : 40}
        tint={scheme === 'dark' ? 'systemThinMaterialDark' : 'systemThinMaterialLight'}
        style={[StyleSheet.absoluteFill, shape, styles.layer, { overflow: 'hidden' }]}
      />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, shape, styles.layer, { backgroundColor: tint ?? fill, opacity: tint ? 0.9 : 1 }]} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, shape, styles.layer, { borderWidth: StyleSheet.hairlineWidth * 2, borderColor: edge }]} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { zIndex: -1 },
});
