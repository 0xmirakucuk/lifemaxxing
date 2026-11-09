import React from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/tokens';
import { Pressy } from './Pressy';

interface Props {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
  padded?: boolean;
  alt?: boolean;
}

export function Card({ children, style, onPress, onLongPress, accessibilityLabel, padded = true, alt }: Props) {
  const { c } = useTheme();
  // Flat surface: no border, no shadow (DESIGN.md §4.1). Depth comes from the surface/bg contrast.
  const base: ViewStyle = {
    backgroundColor: alt ? c.surfaceAlt : c.surface,
    borderRadius: radii.lg,
    borderCurve: 'continuous',
    padding: padded ? spacing.lg : 0,
    overflow: 'hidden',
  };
  if (onPress || onLongPress) {
    return (
      // On web a "button" role renders <button>, which can't contain the card's own action buttons.
      <Pressy accessibilityRole={Platform.OS === 'web' ? undefined : 'button'} accessibilityLabel={accessibilityLabel} onPress={onPress} onLongPress={onLongPress} style={[base, style]}>
        {children}
      </Pressy>
    );
  }
  return <View style={[base, style]}>{children}</View>;
}
