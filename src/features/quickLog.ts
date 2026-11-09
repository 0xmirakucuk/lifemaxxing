import { DuplicateLogError, addLog, deleteLog, logsForGoal } from '../db/repos/logs';
import { toggleMilestone } from '../db/repos/goals';
import { haptic } from '../services/haptics';
import { toast } from '../stores/ui';
import { formatAmount } from '../domain/progress';
import type { GoalView } from './goalViews';

function celebrate(view: GoalView, before: boolean, after: boolean) {
  if (!before && after) {
    haptic.success();
    toast(`Quest complete · +${view.xpReward} XP`, 'xp');
  } else {
    haptic.light();
  }
}

/** Adds an amount to a quantitative goal for today. */
export function quickAdd(view: GoalView, amount: number) {
  const before = !!view.current?.complete;
  try {
    addLog({ goalId: view.goal.id, amount, source: 'quick' });
  } catch (e) {
    if (e instanceof DuplicateLogError) return toast(e.message, 'info');
    return toast(e instanceof Error ? e.message : 'Could not log progress', 'error');
  }
  const target = view.current?.target ?? 0;
  const value = (view.current?.value ?? 0) + amount;
  celebrate(view, before, target > 0 && value >= target);
  if (before || value < target) toast(`+${formatAmount(amount, view.rule?.unit ?? '')} · ${view.goal.title}`, 'success');
}

/** Toggles a binary goal for the current period. Undo removes this period's logs. */
export function toggleBinary(view: GoalView) {
  const period = view.current?.period;
  if (!period) return;
  if (view.current?.complete) {
    const inPeriod = logsForGoal(view.goal.id).filter((l) => l.local_date >= period.start && l.local_date <= period.end);
    inPeriod.forEach((l) => deleteLog(l.id));
    haptic.light();
    toast('Marked as not done', 'info');
    return;
  }
  addLog({ goalId: view.goal.id, amount: 1, source: 'quick' });
  celebrate(view, false, true);
}

/** Completes the next open milestone. */
export function completeNextMilestone(view: GoalView) {
  const next = view.milestones.find((m) => !m.completed_at && !m.deleted_at);
  if (!next) return;
  toggleMilestone(next);
  haptic.success();
  toast(`Milestone done · +50 XP`, 'xp');
}
