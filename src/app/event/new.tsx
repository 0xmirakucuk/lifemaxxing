import { goBack } from '../../services/nav';
import { useLocalSearchParams } from 'expo-router';
import { EventForm, toEventInput } from '../../components/EventForm';
import { Screen, ScreenHeader } from '../../components/ui';
import { createEvent } from '../../db/repos/events';
import { getGoal } from '../../db/repos/goals';
import { today } from '../../db/repos/profile';
import { isDateKey } from '../../domain/dates';
import { toast } from '../../stores/ui';

export default function NewEvent() {
  const params = useLocalSearchParams<{ date?: string; goalId?: string; areaId?: string }>();
  const goal = params.goalId ? getGoal(params.goalId) : null;
  const now = new Date();
  const startH = Math.min(22, now.getHours() + 1);
  return (
    <Screen keyboard>
      <ScreenHeader title="Plan something" />
      <EventForm
        initial={{
          title: goal ? goal.title : '',
          description: '',
          kind: goal ? 'focus' : 'event',
          date: params.date && isDateKey(params.date) ? params.date : today(),
          start: `${String(startH).padStart(2, '0')}:00`,
          end: `${String(startH + 1).padStart(2, '0')}:00`,
          allDay: false,
          areaId: params.areaId ?? goal?.area_id ?? null,
          goalId: goal?.id ?? null,
          reminderMinutes: 10,
          recurrence: 'none',
        }}
        submitLabel="Add to calendar"
        onSubmit={(d) => {
          createEvent(toEventInput(d));
          toast('Added to your calendar', 'success');
          goBack();
        }}
      />
    </Screen>
  );
}
