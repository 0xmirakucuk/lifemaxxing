import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import type { GoalRow } from '../db/types';
import { confirmDeleteGoal, toggleArchiveGoal } from '../features/goalActions';
import { useTheme } from '../theme/ThemeProvider';
import { spacing } from '../theme/tokens';
import { Icon, type IconName, Pressy, Sheet, Txt } from './ui';

interface Props {
  goal: GoalRow | null;
  unit?: string;
  onClose: () => void;
  onDeleted?: () => void;
}

/** All actions for a goal in one sheet (used by swipe "More" and the goal screen menu). */
export function GoalActionsSheet({ goal, unit, onClose, onDeleted }: Props) {
  const { c } = useTheme();
  if (!goal) return <Sheet visible={false} onClose={onClose}>{null}</Sheet>;
  const isTime = ['minutes', 'hours'].includes((unit ?? '').toLowerCase());
  const go = (fn: () => void) => () => {
    onClose();
    fn();
  };
  const items: { icon: IconName; label: string; onPress: () => void; danger?: boolean; show?: boolean }[] = [
    { icon: 'open-outline', label: 'Open', onPress: go(() => router.push(`/goal/${goal.id}`)) },
    { icon: 'create-outline', label: 'Log progress', onPress: go(() => router.push(`/goal/${goal.id}/log`)), show: goal.type !== 'milestone' && !goal.archived_at },
    {
      icon: 'timer-outline',
      label: 'Start focus timer',
      onPress: go(() => router.push({ pathname: '/focus', params: { goalId: goal.id } })),
      show: !goal.archived_at && (isTime || goal.type === 'binary'),
    },
    { icon: 'calendar-outline', label: 'Schedule in calendar', onPress: go(() => router.push({ pathname: '/event/new', params: { goalId: goal.id } })), show: !goal.archived_at },
    { icon: 'pencil-outline', label: 'Edit goal', onPress: go(() => router.push(`/goal/${goal.id}/edit`)) },
    { icon: goal.archived_at ? 'arrow-undo-outline' : 'archive-outline', label: goal.archived_at ? 'Restore from archive' : 'Archive', onPress: go(() => toggleArchiveGoal(goal)) },
    { icon: 'trash-outline', label: 'Delete', danger: true, onPress: go(() => confirmDeleteGoal(goal, onDeleted)) },
  ];
  return (
    <Sheet visible onClose={onClose} title={goal.title}>
      {items
        .filter((i) => i.show !== false)
        .map((i) => (
          <Pressy key={i.label} onPress={i.onPress} accessibilityRole="button" accessibilityLabel={i.label} style={[styles.row, { borderColor: c.border }]}>
            <Icon name={i.icon} color={i.danger ? c.danger : c.accent} />
            <Txt variant="bodyMedium" tone={i.danger ? 'danger' : 'default'}>
              {i.label}
            </Txt>
          </Pressy>
        ))}
      <View style={{ height: spacing.lg }} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg, borderBottomWidth: StyleSheet.hairlineWidth },
});
