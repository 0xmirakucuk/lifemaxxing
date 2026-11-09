import { goBack } from '../../../services/nav';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { Button, DateField, EmptyState, ErrorState, Field, Screen, ScreenHeader, Txt } from '../../../components/ui';
import { currentRule, getGoalFull } from '../../../db/repos/goals';
import { addLog, deleteLog, getLog, updateLog } from '../../../db/repos/logs';
import { scheduleContext, today } from '../../../db/repos/profile';
import { haptic } from '../../../services/haptics';
import { toast } from '../../../stores/ui';
import { spacing } from '../../../theme/tokens';

/** Detailed log: amount, date (backdating), duration, activity type and notes. Also edits/deletes logs. */
export default function LogEntry() {
  const { id, logId } = useLocalSearchParams<{ id: string; logId?: string }>();
  const full = getGoalFull(id);
  const existing = logId ? getLog(logId) : null;
  const rule = full ? currentRule(full.rules) : undefined;
  const [amount, setAmount] = useState(existing ? String(existing.amount) : full?.goal.type === 'binary' ? '1' : '');
  const [date, setDate] = useState(existing?.local_date ?? today());
  const [duration, setDuration] = useState(existing?.duration_minutes ? String(existing.duration_minutes) : '');
  const [activity, setActivity] = useState(existing?.activity_type ?? '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [error, setError] = useState<string | null>(null);

  if (!full || (logId && !existing)) {
    return (
      <Screen>
        <ScreenHeader title="Log progress" />
        <EmptyState title="Not found" message="This goal or entry no longer exists." />
      </Screen>
    );
  }
  const isBinary = full.goal.type === 'binary';
  const unit = rule?.unit ?? '';

  const save = () => {
    const n = isBinary ? 1 : Number(amount.replace(',', '.'));
    if (!Number.isFinite(n) || n <= 0) return setError(`Enter how many ${unit || 'units'}.`);
    if (date > today()) return setError('Entries can’t be in the future.');
    const d = duration ? Number(duration.replace(',', '.')) : null;
    if (d !== null && (!Number.isFinite(d) || d < 0)) return setError('Duration must be a number of minutes.');
    try {
      if (existing) {
        updateLog(existing.id, { amount: n, localDate: date, note, durationMinutes: d, activityType: activity });
        toast('Entry updated', 'success');
      } else {
        const occurredAt = date === today() ? new Date().toISOString() : new Date(`${date}T12:00:00`).toISOString();
        addLog({ goalId: id, amount: n, localDate: date, occurredAt, note, durationMinutes: d, activityType: activity, source: 'manual' });
        haptic.success();
        toast('Progress logged', 'success');
      }
      goBack();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.');
    }
  };

  const remove = () =>
    Alert.alert('Delete this entry?', 'Progress and XP will be recalculated.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteLog(existing!.id);
          toast('Entry deleted', 'info');
          goBack();
        },
      },
    ]);

  return (
    <Screen keyboard>
      <ScreenHeader title={existing ? 'Edit entry' : 'Log progress'} subtitle={full.goal.title} />
      {existing?.source === 'timer' ? (
        <Txt variant="caption" tone="muted" style={{ marginBottom: spacing.lg }}>
          This entry was recorded by the focus timer.
        </Txt>
      ) : null}
      {!isBinary ? (
        <Field label={`Amount${unit ? ` (${unit})` : ''}`} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" autoFocus={!existing} placeholder="0" />
      ) : (
        <Txt tone="muted" style={{ marginBottom: spacing.lg }}>
          Records this goal as done for the chosen day’s period.
        </Txt>
      )}
      <DateField label="When" value={date} onChange={(d) => d && setDate(d)} weekStart={scheduleContext().weekStart} />
      <Field label="Duration in minutes (optional)" value={duration} onChangeText={setDuration} keyboardType="decimal-pad" />
      <Field label="Activity (optional)" value={activity} onChangeText={setActivity} placeholder="e.g. Library session, Run, Podcast" />
      <Field label="Notes (optional)" value={note} onChangeText={setNote} multiline placeholder="How did it go?" />
      {error ? <ErrorState message={error} /> : null}
      <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
        <Button title={existing ? 'Save changes' : 'Save entry'} onPress={save} />
        {existing ? <Button title="Delete entry" variant="danger" onPress={remove} /> : null}
      </View>
    </Screen>
  );
}
