import { goBack } from '../../../services/nav';
import { useLocalSearchParams } from 'expo-router';
import { GoalForm } from '../../../components/GoalForm';
import { EmptyState, Screen, ScreenHeader, Txt } from '../../../components/ui';
import { currentRule, getGoalFull, updateGoal } from '../../../db/repos/goals';
import { toast } from '../../../stores/ui';
import { spacing } from '../../../theme/tokens';

export default function EditGoal() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const full = getGoalFull(id);
  if (!full) {
    return (
      <Screen>
        <ScreenHeader title="Edit goal" />
        <EmptyState title="Goal not found" message="It may have been deleted." />
      </Screen>
    );
  }
  const rule = currentRule(full.rules);
  return (
    <Screen keyboard>
      <ScreenHeader title="Edit goal" />
      <Txt tone="muted" style={{ marginBottom: spacing.xl }}>
        Changing the schedule or target applies from the current period on. Past progress keeps the rules it was earned under.
      </Txt>
      <GoalForm
        editing
        initial={{
          title: full.goal.title,
          description: full.goal.description,
          areaId: full.goal.area_id,
          type: full.goal.type,
          priority: full.goal.priority,
          recurrence: rule?.recurrence ?? { kind: 'daily' },
          targetValue: rule?.target_value ?? 1,
          unit: rule?.unit ?? '',
          startDate: full.goal.start_date,
          endDate: full.goal.end_date,
          reminderTime: full.goal.reminder_time,
          quickAmounts: full.goal.quick_amounts,
          tagIds: full.tags.map((t) => t.id),
        }}
        submitLabel="Save changes"
        onSubmit={(input) => {
          updateGoal(id, input);
          toast('Goal updated', 'success');
          goBack();
        }}
      />
    </Screen>
  );
}
