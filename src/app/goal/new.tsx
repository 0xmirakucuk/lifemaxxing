import { router, useLocalSearchParams } from 'expo-router';
import { GoalForm, emptyGoalInput } from '../../components/GoalForm';
import { Screen, ScreenHeader, Txt } from '../../components/ui';
import { createGoal } from '../../db/repos/goals';
import { haptic } from '../../services/haptics';
import { toast } from '../../stores/ui';
import { spacing } from '../../theme/tokens';

export default function NewGoal() {
  const { areaId } = useLocalSearchParams<{ areaId?: string }>();
  return (
    <Screen keyboard>
      <ScreenHeader title="New goal" />
      <Txt variant="display" style={{ marginBottom: spacing.xl }}>
        What do you want to grow?
      </Txt>
      <GoalForm
        initial={emptyGoalInput(areaId ?? null)}
        submitLabel="Create goal"
        onSubmit={(input) => {
          const g = createGoal(input);
          haptic.success();
          toast('Goal created', 'success');
          router.replace(`/goal/${g.id}`);
        }}
      />
    </Screen>
  );
}
