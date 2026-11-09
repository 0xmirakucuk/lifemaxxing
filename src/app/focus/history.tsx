import { Alert, View } from 'react-native';
import { BarChart } from '../../components/BarChart';
import { Card, EmptyState, IconButton, Screen, ScreenHeader, SectionHeader, Txt } from '../../components/ui';
import { deleteFocusSession, listSessions } from '../../db/repos/focus';
import { listGoals } from '../../db/repos/goals';
import { userTimeZone } from '../../db/repos/profile';
import { addDays, formatKey, formatTime, toDateKey } from '../../domain/dates';
import { useData, useToday } from '../../hooks/useData';
import { toast } from '../../stores/ui';
import { spacing } from '../../theme/tokens';

export default function FocusHistory() {
  const today = useToday();
  const data = useData(() => ({ sessions: listSessions(200), goals: new Map(listGoals({ includeArchived: true }).map((g) => [g.id, g.title])) }));
  if (!data) return null;
  const tz = userTimeZone();
  const byDay = new Map<string, number>();
  for (const s of data.sessions) {
    const d = toDateKey(s.started_at, tz);
    byDay.set(d, (byDay.get(d) ?? 0) + s.focus_seconds / 60);
  }
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const total = days.reduce((a, d) => a + (byDay.get(d) ?? 0), 0);

  return (
    <Screen>
      <ScreenHeader title="Focus history" />
      <Card>
        <Txt variant="label" tone="muted">
          Last 7 days
        </Txt>
        <Txt variant="display" style={{ marginBottom: spacing.sm }}>
          {Math.floor(total / 60)}h {Math.round(total % 60)}m
        </Txt>
        <BarChart
          accessibilityLabel={`Focus minutes for the last 7 days, total ${Math.round(total)} minutes`}
          data={days.map((d) => ({ label: formatKey(d, 'weekday').slice(0, 2), value: Math.round(byDay.get(d) ?? 0) }))}
          formatValue={(v) => `${v}`}
        />
      </Card>
      <SectionHeader title="Sessions" />
      {data.sessions.length === 0 ? (
        <EmptyState icon="hourglass-outline" title="No sessions yet" message="Finished focus sessions appear here." />
      ) : (
        data.sessions.map((s) => (
          <Card key={s.id} style={{ marginBottom: spacing.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Txt variant="bodyMedium">
                  {Math.round(s.focus_seconds / 60)} min · {s.mode === 'pomodoro' ? 'Pomodoro' : 'Stopwatch'}
                </Txt>
                <Txt variant="caption" tone="muted">
                  {formatKey(toDateKey(s.started_at, tz))} · {formatTime(s.started_at)}–{formatTime(s.ended_at)}
                  {s.goal_id && data.goals.get(s.goal_id) ? ` · ${data.goals.get(s.goal_id)}` : ''}
                </Txt>
                {s.note ? (
                  <Txt variant="caption" style={{ marginTop: 2 }}>
                    {s.note}
                  </Txt>
                ) : null}
              </View>
              <IconButton
                icon="trash-outline"
                label="Delete session"
                tone="clear"
                size={34}
                onPress={() =>
                  Alert.alert('Delete session?', 'Any progress it added to a goal is removed too.', [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: () => {
                        deleteFocusSession(s.id);
                        toast('Session deleted', 'info');
                      },
                    },
                  ])
                }
              />
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}
