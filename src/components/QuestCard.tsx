import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { formatAmount } from '../domain/progress';
import { describeRecurrence, periodNoun } from '../domain/recurrence';
import type { GoalView } from '../features/goalViews';
import { completeNextMilestone, quickAdd, toggleBinary } from '../features/quickLog';
import { useTheme } from '../theme/ThemeProvider';
import { radii, spacing } from '../theme/tokens';
import { consumeSwipeTap } from './SwipeableGoalRow';
import { Card, Icon, IconButton, Pressy, ProgressRing, Txt } from './ui';

const TIME_UNITS = new Set(['minutes', 'hours']);

/** Compact quick-log label: +15m, +1h, +1,000, +1. */
export function quickLabel(amount: number, unit: string): string {
  const u = unit.toLowerCase();
  const n = amount >= 1000 ? amount.toLocaleString('en-US') : String(amount);
  if (u === 'minutes') return `+${n}m`;
  if (u === 'hours') return `+${n}h`;
  return `+${n}`;
}

export function progressLabel(v: GoalView): string {
  const cur = v.current;
  if (v.goal.type === 'milestone') {
    const done = v.milestones.filter((m) => m.completed_at).length;
    return `${done} of ${v.milestones.length} milestones`;
  }
  if (!cur) return describeRecurrence(v.rule?.recurrence ?? { kind: 'daily' });
  if (v.goal.type === 'binary') return cur.complete ? `Done ${periodNoun(cur.period.rule.recurrence)}` : `Not yet ${periodNoun(cur.period.rule.recurrence)}`;
  const unit = v.rule?.unit ?? '';
  return `${formatAmount(cur.value, unit)} / ${formatAmount(cur.target, unit)}`;
}

/**
 * `grouped`: render as a plain row inside a `Group` (no card of its own).
 * `bare`: just the pressable row, for a Coral Stack card that supplies the surface.
 */
export function QuestCard({ view, compact, flush, grouped, bare }: { view: GoalView; compact?: boolean; flush?: boolean; grouped?: boolean; bare?: boolean }) {
  const { c, coral } = useTheme();
  const accent = c.accent;
  const cur = view.current;
  const ratio = view.goal.type === 'milestone'
    ? view.milestones.length ? view.milestones.filter((m) => m.completed_at).length / view.milestones.length : 0
    : (cur?.ratio ?? 0);
  const complete = !!cur?.complete;
  const quick = view.goal.quick_amounts?.[0] ?? 1;
  const unit = view.rule?.unit ?? '';
  const isTime = TIME_UNITS.has(unit.toLowerCase());

  const open = () => !consumeSwipeTap() && router.push(`/goal/${view.goal.id}`);
  const label = `${view.goal.title}, ${progressLabel(view)}`;
  const body = (
      <View style={styles.row}>
        <ProgressRing ratio={ratio} size={compact ? 44 : 52} stroke={5} color={complete ? c.success : accent} track={coral ? c.border : undefined}>
          {complete ? (
            <Icon name="checkmark" size={20} color={c.success} />
          ) : (
            <Txt variant="caption" style={{ fontWeight: '600', fontSize: 11 }}>
              {Math.min(999, Math.round(ratio * 100))}%
            </Txt>
          )}
        </ProgressRing>
        <View style={{ flex: 1, marginHorizontal: spacing.md }}>
          {view.area ? (
            <Txt variant="caption" tone="muted" numberOfLines={1} style={coral ? { fontSize: 11, letterSpacing: 0.9, textTransform: 'uppercase', fontWeight: '500' } : undefined}>
              {view.area.name}
            </Txt>
          ) : null}
          <Txt variant="heading" numberOfLines={2} style={complete ? { opacity: 0.75 } : undefined}>
            {view.goal.title}
          </Txt>
          <View style={styles.meta}>
            <Txt variant="caption" tone="muted">
              {progressLabel(view)}
            </Txt>
            {view.streak.current > 1 ? (
              <View style={styles.streak}>
                <Icon name="flame" size={12} color={c.peach} />
                <Txt variant="caption" tone="peach">
                  {view.streak.current}
                </Txt>
              </View>
            ) : null}
          </View>
        </View>
        <View style={styles.actions}>
          {view.goal.type === 'binary' && cur ? (
            <Pressy
              accessibilityRole="checkbox"
              accessibilityState={{ checked: complete }}
              accessibilityLabel={complete ? `Mark ${view.goal.title} as not done` : `Mark ${view.goal.title} as done`}
              onPress={() => !consumeSwipeTap() && toggleBinary(view)}
              style={[styles.check, { borderColor: complete ? c.success : c.border, backgroundColor: complete ? c.success : 'transparent' }]}
            >
              {complete ? <Icon name="checkmark" size={20} color={c.onAccent} /> : null}
            </Pressy>
          ) : null}
          {view.goal.type === 'quantitative' && cur ? (
            <>
              {isTime && !compact ? (
                <IconButton icon="timer-outline" tone={coral ? 'outline' : 'surface'} label={`Start focus timer for ${view.goal.title}`} size={36} onPress={() => !consumeSwipeTap() && router.push({ pathname: '/focus', params: { goalId: view.goal.id } })} />
              ) : null}
              <Pressy
                accessibilityRole="button"
                accessibilityLabel={`Add ${formatAmount(quick, unit)} to ${view.goal.title}`}
                accessibilityHint="Long press for a detailed log"
                onPress={() => !consumeSwipeTap() && quickAdd(view, quick)}
                onLongPress={() => router.push(`/goal/${view.goal.id}/log`)}
                style={[styles.plus, coral ? { borderWidth: 1, borderColor: complete ? c.border : c.text } : { backgroundColor: complete ? c.surfaceAlt : c.accentSoft }]}
              >
                <Txt variant="caption" style={{ color: complete ? c.textMuted : coral ? c.text : c.accent, fontWeight: '600' }}>
                  {quickLabel(quick, unit)}
                </Txt>
              </Pressy>
            </>
          ) : null}
          {view.goal.type === 'milestone' && view.milestones.some((m) => !m.completed_at) ? (
            <IconButton icon="flag-outline" tone={coral ? 'outline' : 'surface'} label="Complete next milestone" size={36} onPress={() => !consumeSwipeTap() && completeNextMilestone(view)} />
          ) : null}
        </View>
      </View>
  );
  if (bare) {
    return (
      <Pressy onPress={open} scaleTo={0.99} accessibilityLabel={label} style={styles.bareRow}>
        {body}
      </Pressy>
    );
  }
  if (grouped) {
    return (
      <Pressy onPress={open} scaleTo={0.99} accessibilityLabel={label} style={styles.groupedRow}>
        {body}
      </Pressy>
    );
  }
  return (
    <Card onPress={open} accessibilityLabel={label} style={flush ? undefined : styles.card}>
      {body}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.md },
  bareRow: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, minHeight: 56 },
  groupedRow: { paddingVertical: spacing.md, paddingHorizontal: spacing.lg, minHeight: 56 },
  row: { flexDirection: 'row', alignItems: 'center' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 2 },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  check: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  plus: { minWidth: 52, height: 38, borderRadius: radii.pill, paddingHorizontal: spacing.md, alignItems: 'center', justifyContent: 'center' },
});
