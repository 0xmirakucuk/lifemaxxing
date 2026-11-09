import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import type { Occurrence } from '../db/repos/events';
import { formatTime } from '../domain/dates';
import { toggleOccurrence } from '../features/eventProgress';
import { useTheme } from '../theme/ThemeProvider';
import { radii, spacing } from '../theme/tokens';
import { Card, Icon, IconButton, Pressy, Txt } from './ui';

const KIND_ICON = { event: 'calendar-outline', task: 'checkbox-outline', focus: 'hourglass-outline' } as const;

export function OccurrenceRow({ o, color }: { o: Occurrence; color?: string }) {
  const { c } = useTheme();
  const accent = color ?? c.accent;
  return (
    <Card onPress={() => router.push(`/event/${o.event.id}`)} style={styles.card} padded={false} accessibilityLabel={`${o.event.title}, ${o.event.all_day ? 'all day' : formatTime(o.startAt)}${o.completed ? ', completed' : ''}`}>
      <View style={[styles.stripe, { backgroundColor: accent }]} />
      <View style={styles.row}>
        <Pressy
          accessibilityRole="checkbox"
          accessibilityState={{ checked: o.completed }}
          accessibilityLabel={o.completed ? `Mark ${o.event.title} incomplete` : `Complete ${o.event.title}`}
          onPress={() => toggleOccurrence(o)}
          style={[styles.check, { borderColor: o.completed ? c.success : c.border, backgroundColor: o.completed ? c.success : 'transparent' }]}
        >
          {o.completed ? <Icon name="checkmark" size={16} color={c.onAccent} /> : null}
        </Pressy>
        <View style={{ flex: 1 }}>
          <Txt variant="bodyMedium" numberOfLines={1} style={o.completed ? { textDecorationLine: 'line-through', opacity: 0.6 } : undefined}>
            {o.event.title}
          </Txt>
          <View style={styles.meta}>
            <Icon name={KIND_ICON[o.event.kind]} size={13} color={c.textMuted} />
            <Txt variant="caption" tone="muted">
              {o.event.all_day ? 'All day' : `${formatTime(o.startAt)} – ${formatTime(o.endAt)}`}
              {o.event.recurrence && o.event.recurrence.kind !== 'none' ? ` · repeats ${o.event.recurrence.kind}` : ''}
            </Txt>
          </View>
        </View>
        {o.event.kind === 'focus' && !o.completed ? (
          <IconButton
            icon="play"
            label={`Start focus session ${o.event.title}`}
            tone="accent"
            size={36}
            onPress={() => router.push({ pathname: '/focus', params: { goalId: o.event.goal_id ?? '', eventId: o.event.id, minutes: String(Math.max(5, Math.round((new Date(o.endAt).getTime() - new Date(o.startAt).getTime()) / 60000))) } })}
          />
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.sm, flexDirection: 'row' },
  stripe: { width: 4 },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md },
  check: { width: 26, height: 26, borderRadius: radii.sm - 2, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
});
