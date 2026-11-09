import React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/tokens';

/**
 * Grouped list (DESIGN.md §4.1): one surface per section, rows separated by a
 * hairline that starts at the text edge. Never nest a Group or Card inside a row.
 */
export function Group({ children, inset = 0, style }: { children: React.ReactNode; inset?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const rows = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[styles.group, { backgroundColor: c.surface }, style]}>
      {rows.map((row, i) => (
        <React.Fragment key={i}>
          {i > 0 ? <View style={[styles.sep, { backgroundColor: c.border, marginLeft: spacing.lg + inset }]} /> : null}
          {row}
        </React.Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { borderRadius: radii.lg, borderCurve: 'continuous', overflow: 'hidden' },
  sep: { height: StyleSheet.hairlineWidth },
});
