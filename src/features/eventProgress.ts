import { Alert } from 'react-native';
import { setOccurrenceCompleted, type Occurrence } from '../db/repos/events';
import { currentRule, getGoalFull } from '../db/repos/goals';
import { DuplicateLogError, addLog, findLogBySource } from '../db/repos/logs';
import { formatAmount } from '../domain/progress';
import { haptic } from '../services/haptics';
import { toast } from '../stores/ui';

/** Suggested goal progress for a completed calendar occurrence. */
export function suggestedAmount(o: Occurrence, unit: string, type: string): number {
  if (type === 'binary') return 1;
  const minutes = Math.max(0, Math.round((new Date(o.endAt).getTime() - new Date(o.startAt).getTime()) / 60000));
  const u = unit.toLowerCase();
  if (u === 'minutes') return minutes;
  if (u === 'hours') return Math.round((minutes / 60) * 100) / 100;
  return 1;
}

/**
 * Completing a calendar item never counts toward a goal by itself. If the
 * item is linked to a goal, the user is asked to confirm recording progress.
 * The log carries the occurrence key, so it can't be recorded twice.
 */
export function toggleOccurrence(o: Occurrence) {
  const completing = !o.completed;
  setOccurrenceCompleted(o.event, o.date, completing);
  haptic.light();
  if (!completing || !o.event.goal_id) return;
  const full = getGoalFull(o.event.goal_id);
  if (!full || full.goal.type === 'milestone') return;
  const ref = `event:${o.key}`;
  if (findLogBySource(full.goal.id, ref)) return;
  const unit = currentRule(full.rules)?.unit ?? '';
  const amount = suggestedAmount(o, unit, full.goal.type);
  if (amount <= 0) return;
  Alert.alert(
    'Record progress?',
    `Add ${full.goal.type === 'binary' ? 'a completion' : formatAmount(amount, unit)} to “${full.goal.title}”?`,
    [
      { text: 'Not now', style: 'cancel' },
      {
        text: 'Record',
        onPress: () => {
          try {
            addLog({
              goalId: full.goal.id,
              amount,
              localDate: o.date,
              occurredAt: o.endAt,
              durationMinutes: Math.round((new Date(o.endAt).getTime() - new Date(o.startAt).getTime()) / 60000),
              activityType: o.event.title,
              source: 'event',
              sourceRef: ref,
            });
            haptic.success();
            toast('Progress recorded', 'success');
          } catch (e) {
            toast(e instanceof DuplicateLogError ? e.message : 'Could not record progress', e instanceof DuplicateLogError ? 'info' : 'error');
          }
        },
      },
    ],
  );
}
