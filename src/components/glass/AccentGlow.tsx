import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useTheme } from '../../theme/ThemeProvider';

/**
 * The only background decoration (DESIGN.md §1.4): one static, very faint accent
 * glow in the top-right corner. It gives the glass something to refract while the
 * content area stays neutral.
 *
 * Onboarding uses it instead of a mascot: `strength` (0–1) makes it grow with each
 * step, and changing `pulse` makes it "breathe" once.
 */
export function AccentGlow({ strength = 0, pulse }: { strength?: number; pulse?: unknown }) {
  const { scheme, coral } = useTheme();
  const reduce = useReducedMotion();
  const s = Math.max(0, Math.min(1, strength));
  const alpha = (scheme === 'dark' ? 0.16 : 0.1) + s * 0.1;
  const color = scheme === 'dark' ? `rgba(167,139,250,${alpha.toFixed(3)})` : `rgba(118,81,189,${alpha.toFixed(3)})`;
  const reach = Math.round(60 + s * 30);

  const breath = useSharedValue(1);
  useEffect(() => {
    if (pulse === undefined || reduce) return;
    breath.value = withSequence(withTiming(1.08, { duration: 180 }), withSpring(1, { damping: 12, stiffness: 120 }));
  }, [pulse, reduce, breath]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: breath.value }] }));
  // Coral Stack is flat stone: no glow.
  if (coral) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { transformOrigin: 'top right', backgroundImage: `radial-gradient(circle at 100% 0%, ${color} 0%, transparent ${reach}%)` },
        style,
      ]}
    />
  );
}
