import { StyleSheet, View } from 'react-native';
import type { AreaRow } from '../db/types';
import { useTheme } from '../theme/ThemeProvider';
import { radii, spacing } from '../theme/tokens';
import { Icon, Pressy, ProgressBar, Txt } from './ui';

/**
 * Life Area tile. Flat surface, muted icon, single-accent progress —
 * areas are told apart by icon and name, not color (DESIGN.md §1.1).
 */
export function AreaCard({
  area,
  goalsCount,
  ratio,
  onPress,
  width = 160,
  height = 128,
}: {
  area: Pick<AreaRow, 'name' | 'cover' | 'color' | 'icon'>;
  goalsCount?: number;
  ratio?: number;
  onPress?: () => void;
  width?: number | `${number}%`;
  height?: number;
}) {
  const { c } = useTheme();
  const content = (
    <>
      <Icon name={area.icon} size={22} color={c.textMuted} />
      <View style={styles.bottom}>
        <Txt variant="heading" numberOfLines={1}>
          {area.name}
        </Txt>
        {goalsCount !== undefined ? (
          <Txt variant="caption" tone="muted">
            {goalsCount === 1 ? '1 goal' : `${goalsCount} goals`}
          </Txt>
        ) : null}
        {ratio !== undefined ? (
          <View style={{ marginTop: spacing.sm }}>
            <ProgressBar ratio={ratio} height={4} />
          </View>
        ) : null}
      </View>
    </>
  );
  const style = [styles.card, { width, height, backgroundColor: c.surface }];
  if (!onPress) return <View style={style}>{content}</View>;
  return (
    <Pressy onPress={onPress} accessibilityRole="button" accessibilityLabel={`${area.name}${goalsCount !== undefined ? `, ${goalsCount} goals` : ''}`} style={style}>
      {content}
    </Pressy>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radii.lg, borderCurve: 'continuous', padding: spacing.lg, justifyContent: 'space-between' },
  bottom: { gap: 2 },
});
