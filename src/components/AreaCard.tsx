import { StyleSheet, View } from 'react-native';
import type { AreaRow } from '../db/types';
import { radii, spacing } from '../theme/tokens';
import { Illustration } from './Illustration';
import { Icon, Pressy, ProgressBar, Txt } from './ui';

export function AreaCard({
  area,
  goalsCount,
  ratio,
  onPress,
  width = 220,
  height = 150,
}: {
  area: Pick<AreaRow, 'name' | 'cover' | 'color' | 'icon'>;
  goalsCount?: number;
  ratio?: number;
  onPress?: () => void;
  width?: number | `${number}%`;
  height?: number;
}) {
  const content = (
    <>
      <Illustration cover={area.cover} tint={area.color} style={StyleSheet.absoluteFill} dim />
      <View style={styles.badge}>
        <Icon name={area.icon} size={16} color="#F6F1E9" />
      </View>
      <View style={styles.bottom}>
        <Txt variant="title" tone="light" numberOfLines={2} style={{ fontSize: 19, lineHeight: 24 }}>
          {area.name}
        </Txt>
        {goalsCount !== undefined ? (
          <Txt variant="caption" tone="light" style={{ opacity: 0.85, marginTop: 2 }}>
            {goalsCount === 1 ? '1 goal' : `${goalsCount} goals`}
          </Txt>
        ) : null}
        {ratio !== undefined ? (
          <View style={{ marginTop: spacing.sm }}>
            <ProgressBar ratio={ratio} color={area.color} height={4} track="rgba(246,241,233,0.25)" />
          </View>
        ) : null}
      </View>
    </>
  );
  if (!onPress) {
    return (
      <View style={[styles.card, { width, height }]}>
        {content}
      </View>
    );
  }
  return (
    <Pressy
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${area.name}${goalsCount !== undefined ? `, ${goalsCount} goals` : ''}`}
      style={[styles.card, { width, height }]}
    >
      {content}
    </Pressy>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radii.lg, overflow: 'hidden', backgroundColor: '#292733' },
  badge: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(16,16,22,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottom: { position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: spacing.md },
});
