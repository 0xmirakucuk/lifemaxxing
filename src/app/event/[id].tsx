import { goBack } from '../../services/nav';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, View } from 'react-native';
import { EventForm, draftFromEvent, toEventInput } from '../../components/EventForm';
import { Button, EmptyState, Screen, ScreenHeader } from '../../components/ui';
import { deleteEvent, getEvent, occurrencesBetween, updateEvent } from '../../db/repos/events';
import { today } from '../../db/repos/profile';
import { toDateKey } from '../../domain/dates';
import { toggleOccurrence } from '../../features/eventProgress';
import { useData } from '../../hooks/useData';
import { toast } from '../../stores/ui';
import { spacing } from '../../theme/tokens';

export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const event = useData(() => getEvent(id), [id]);
  if (event === undefined) return null;
  if (!event) {
    return (
      <Screen>
        <ScreenHeader title="Event" />
        <EmptyState title="Not found" message="This item may have been deleted." />
      </Screen>
    );
  }
  const recurring = event.recurrence && event.recurrence.kind !== 'none';
  const base = toDateKey(event.start_at);
  const day = recurring && base < today() ? today() : base;
  const occ = occurrencesBetween(day, day).find((o) => o.event.id === id);
  const minutes = Math.max(5, Math.round((new Date(event.end_at).getTime() - new Date(event.start_at).getTime()) / 60000));

  return (
    <Screen keyboard>
      <ScreenHeader title={event.kind === 'focus' ? 'Focus session' : event.kind === 'task' ? 'Task' : 'Event'} />
      <View style={{ gap: spacing.sm, marginBottom: spacing.xl }}>
        {occ ? (
          <Button
            title={occ.completed ? 'Mark incomplete' : recurring ? 'Complete today’s occurrence' : 'Mark complete'}
            icon={occ.completed ? 'arrow-undo' : 'checkmark'}
            variant={occ.completed ? 'secondary' : 'primary'}
            onPress={() => toggleOccurrence(occ)}
          />
        ) : null}
        {event.kind === 'focus' ? (
          <Button
            title="Start focus session"
            icon="play"
            variant="peach"
            onPress={() => router.push({ pathname: '/focus', params: { goalId: event.goal_id ?? '', eventId: event.id, minutes: String(minutes) } })}
          />
        ) : null}
      </View>
      <EventForm
        key={event.id}
        initial={draftFromEvent(event)}
        submitLabel="Save changes"
        onSubmit={(d) => {
          updateEvent(id, toEventInput(d));
          toast('Saved', 'success');
          goBack();
        }}
      />
      <Button
        title={recurring ? 'Delete all occurrences' : 'Delete'}
        variant="danger"
        style={{ marginTop: spacing.md }}
        onPress={() =>
          Alert.alert('Delete this item?', recurring ? 'All repeating occurrences will be removed.' : undefined, [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Delete',
              style: 'destructive',
              onPress: () => {
                deleteEvent(id);
                toast('Deleted', 'info');
                goBack();
              },
            },
          ])
        }
      />
    </Screen>
  );
}
