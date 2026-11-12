import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { haptic } from '../../services/haptics';
import { useTheme } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/tokens';
import { Icon, type IconName } from './Icon';
import { Pressy } from './Pressy';
import { Txt } from './Txt';

export function Chip({
  label,
  selected,
  onPress,
  icon,
  color,
  onLongPress,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  color?: string;
  onLongPress?: () => void;
}) {
  const { c } = useTheme();
  // Area colors are not shown: one accent only (DESIGN.md §1.1).
  void color;
  const accent = c.accent;
  return (
    <Pressy
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      onPress={() => {
        haptic.tap();
        onPress?.();
      }}
      onLongPress={onLongPress}
      disabled={!onPress && !onLongPress}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? accent : c.surface,
          borderColor: selected ? accent : c.border,
        },
      ]}
    >
      {icon ? <Icon name={icon} size={15} color={selected ? c.onAccent : c.textMuted} /> : null}
      <Txt variant="caption" style={{ color: selected ? c.onAccent : c.text, fontWeight: '500' }}>
        {label}
      </Txt>
    </Pressy>
  );
}

export function ChipRow({ children, wrap }: { children: React.ReactNode; wrap?: boolean }) {
  if (wrap) return <View style={styles.wrap}>{children}</View>;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const { c, coral } = useTheme();
  // Coral Stack: a hairline ink capsule with the selected option filled in ink.
  return (
    <View style={[styles.seg, coral ? { borderWidth: 1, borderColor: c.text, padding: 3 } : { backgroundColor: c.surfaceAlt }]} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressy
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              haptic.tap();
              onChange(o.value);
            }}
            style={[styles.segItem, active && { backgroundColor: coral ? c.text : c.surface }]}
          >
            <Txt variant="caption" style={{ fontWeight: '600', color: active ? (coral ? c.bg : c.text) : coral ? c.text : c.textMuted }}>
              {o.label}
            </Txt>
          </Pressy>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    minHeight: 36,
  },
  row: { gap: spacing.sm, paddingRight: spacing.xl },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  seg: { flexDirection: 'row', borderRadius: radii.pill, padding: 4 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radii.pill, minHeight: 36, justifyContent: 'center' },
});
