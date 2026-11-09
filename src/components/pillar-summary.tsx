import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Pillars, Radii, Spacing, concentric, type Pillar } from '@/constants/theme';
import type { Habit } from '@/data/habits';
import { useTheme } from '@/hooks/use-theme';

const OUTER_RADIUS = Radii.xl;
const OUTER_PADDING = 12;

/**
 * Alan bazlı ilerleme. İçerik katmanında, opak yüzey üzerinde canlı renkli çubuklar —
 * header altına kaydığında cam bu renkleri kırar. İç kutular dış kartla eş merkezli.
 */
export function PillarSummary({ habits }: { habits: Habit[] }) {
  const theme = useTheme();
  const pillars = (Object.keys(Pillars) as Pillar[])
    .map((key) => {
      const items = habits.filter((h) => h.pillar === key);
      return { key, total: items.length, done: items.filter((h) => h.done).length };
    })
    .filter((p) => p.total > 0);

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.surfaceStroke }]}>
      {pillars.map(({ key, total, done }) => {
        const pillar = Pillars[key];
        return (
          <View key={key} style={[styles.cell, { backgroundColor: `${pillar.color}14` }]}>
            <ThemedText type="number" style={{ color: pillar.color }}>
              {done}
              <ThemedText type="callout" themeColor="textTertiary">
                /{total}
              </ThemedText>
            </ThemedText>
            <View style={[styles.track, { backgroundColor: theme.track }]}>
              <View
                style={[styles.fill, { width: `${(done / total) * 100}%`, backgroundColor: pillar.color }]}
              />
            </View>
            <ThemedText type="callout" themeColor="textSecondary" numberOfLines={1}>
              {pillar.label}
            </ThemedText>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    padding: OUTER_PADDING,
    borderRadius: OUTER_RADIUS,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
  },
  cell: {
    flexGrow: 1,
    flexBasis: 90,
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: concentric(OUTER_RADIUS, OUTER_PADDING),
    borderCurve: 'continuous',
  },
  track: {
    height: 4,
    borderRadius: Radii.capsule,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radii.capsule,
  },
});
