import { Alert } from 'react-native';
import { deleteGoal, setGoalArchived } from '../db/repos/goals';
import type { GoalRow } from '../db/types';
import { haptic } from '../services/haptics';
import { toast } from '../stores/ui';

export function toggleArchiveGoal(goal: Pick<GoalRow, 'id' | 'archived_at'>) {
  setGoalArchived(goal.id, !goal.archived_at);
  haptic.light();
  toast(goal.archived_at ? 'Goal restored' : 'Goal archived', 'success');
}

/** Asks before deleting; calls onDeleted after the goal is removed. */
export function confirmDeleteGoal(goal: Pick<GoalRow, 'id' | 'title'>, onDeleted?: () => void, onCancel?: () => void) {
  haptic.warning();
  Alert.alert(`Delete “${goal.title}”?`, 'Its milestones and progress history will be deleted and earned XP removed. This can’t be undone.', [
    { text: 'Cancel', style: 'cancel', onPress: onCancel },
    {
      text: 'Delete',
      style: 'destructive',
      onPress: () => {
        deleteGoal(goal.id);
        toast('Goal deleted', 'info');
        onDeleted?.();
      },
    },
  ]);
}
