import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';

/**
 * The only background decoration (DESIGN.md §1.4): one static, very faint accent
 * glow in the top-right corner. It gives the glass something to refract while the
 * content area stays neutral.
 */
export function AccentGlow() {
  const { scheme } = useTheme();
  const color = scheme === 'dark' ? 'rgba(167,139,250,0.16)' : 'rgba(118,81,189,0.10)';
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { backgroundImage: `radial-gradient(circle at 100% 0%, ${color} 0%, transparent 60%)` },
      ]}
    />
  );
}
