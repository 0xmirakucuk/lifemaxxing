import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { listAreas } from '../db/repos/areas';
import type { EventInput } from '../db/repos/events';
import { listGoals } from '../db/repos/goals';
import { scheduleContext } from '../db/repos/profile';
import type { EventKind, EventRecurrence } from '../db/types';
import { toDateKey, type DateKey } from '../domain/dates';
import { useTheme } from '../theme/ThemeProvider';
import { spacing } from '../theme/tokens';
import { Button, Chip, ChipRow, DateField, ErrorState, Field, Segmented, TimeField, Txt } from './ui';

export interface EventDraft {
  title: string;
  description: string;
  kind: EventKind;
  date: DateKey;
  start: string; // HH:MM
  end: string;
  allDay: boolean;
  areaId: string | null;
  goalId: string | null;
  reminderMinutes: number | null;
  recurrence: EventRecurrence['kind'];
}

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export function draftFromEvent(e: { title: string; description: string | null; kind: EventKind; start_at: string; end_at: string; all_day: boolean; area_id: string | null; goal_id: string | null; reminder_minutes: number | null; recurrence: EventRecurrence | null }): EventDraft {
  const s = new Date(e.start_at);
  const en = new Date(e.end_at);
  return {
    title: e.title,
    description: e.description ?? '',
    kind: e.kind,
    date: toDateKey(s),
    start: hhmm(s),
    end: hhmm(en),
    allDay: e.all_day,
    areaId: e.area_id,
    goalId: e.goal_id,
    reminderMinutes: e.reminder_minutes,
    recurrence: e.recurrence?.kind ?? 'none',
  };
}

export function toEventInput(d: EventDraft): EventInput {
  const start = new Date(`${d.date}T${d.allDay ? '00:00' : d.start}:00`);
  let end = new Date(`${d.date}T${d.allDay ? '23:59' : d.end}:00`);
  if (!d.allDay && end.getTime() <= start.getTime()) end = new Date(end.getTime() + 86_400_000); // crosses midnight
  return {
    title: d.title,
    description: d.description,
    kind: d.kind,
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    allDay: d.allDay,
    areaId: d.areaId,
    goalId: d.goalId,
    reminderMinutes: d.reminderMinutes,
    recurrence: { kind: d.recurrence } as EventRecurrence,
  };
}

const REMINDERS: { label: string; value: number | null }[] = [
  { label: 'None', value: null },
  { label: 'At start', value: 0 },
  { label: '10 min', value: 10 },
  { label: '30 min', value: 30 },
  { label: '1 hour', value: 60 },
  { label: '1 day', value: 1440 },
];

export function EventForm({ initial, submitLabel, onSubmit }: { initial: EventDraft; submitLabel: string; onSubmit: (d: EventDraft) => void }) {
  const { c } = useTheme();
  const [d, setD] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const areas = listAreas();
  const goals = listGoals();
  const set = (p: Partial<EventDraft>) => setD((s) => ({ ...s, ...p }));
  const submit = () => {
    if (!d.title.trim()) return setError('Give it a title.');
    try {
      setError(null);
      onSubmit(d);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.');
    }
  };
  return (
    <View>
      <Segmented<EventKind>
        options={[
          { value: 'event', label: 'Event' },
          { value: 'task', label: 'Task' },
          { value: 'focus', label: 'Focus session' },
        ]}
        value={d.kind}
        onChange={(k) => set({ kind: k })}
      />
      <View style={{ height: spacing.lg }} />
      <Field label="Title" value={d.title} onChangeText={(t) => set({ title: t })} placeholder={d.kind === 'focus' ? 'e.g. Deep work: thesis' : 'e.g. Career fair'} />
      <DateField label="Date" value={d.date} onChange={(v) => v && set({ date: v })} weekStart={scheduleContext().weekStart} />
      <View style={styles.switchRow}>
        <Txt variant="bodyMedium">All day</Txt>
        <Switch value={d.allDay} onValueChange={(v) => set({ allDay: v })} trackColor={{ true: c.accent, false: c.border }} accessibilityLabel="All day" />
      </View>
      {!d.allDay ? (
        <View style={styles.times}>
          <View style={{ flex: 1 }}>
            <TimeField label="Starts" value={d.start} onChange={(v) => v && set({ start: v })} />
          </View>
          <View style={{ flex: 1 }}>
            <TimeField label="Ends" value={d.end} onChange={(v) => v && set({ end: v })} />
          </View>
        </View>
      ) : null}

      <Txt variant="label" tone="muted" style={styles.label}>
        Repeats
      </Txt>
      <View style={styles.block}>
        <ChipRow>
          {(['none', 'daily', 'weekly', 'monthly'] as const).map((r) => (
            <Chip key={r} label={r === 'none' ? 'Never' : r[0].toUpperCase() + r.slice(1)} selected={d.recurrence === r} onPress={() => set({ recurrence: r })} />
          ))}
        </ChipRow>
      </View>

      <Txt variant="label" tone="muted" style={styles.label}>
        Reminder
      </Txt>
      <View style={styles.block}>
        <ChipRow>
          {REMINDERS.map((r) => (
            <Chip key={r.label} label={r.label} selected={d.reminderMinutes === r.value} onPress={() => set({ reminderMinutes: r.value })} />
          ))}
        </ChipRow>
      </View>

      {areas.length ? (
        <>
          <Txt variant="label" tone="muted" style={styles.label}>
            Life Area
          </Txt>
          <View style={styles.block}>
            <ChipRow>
              <Chip label="None" selected={!d.areaId} onPress={() => set({ areaId: null })} />
              {areas.map((a) => (
                <Chip key={a.id} label={a.name} color={a.color} selected={d.areaId === a.id} onPress={() => set({ areaId: a.id })} />
              ))}
            </ChipRow>
          </View>
        </>
      ) : null}

      {goals.length ? (
        <>
          <Txt variant="label" tone="muted" style={styles.label}>
            Linked goal (optional)
          </Txt>
          <View style={styles.block}>
            <ChipRow>
              <Chip label="None" selected={!d.goalId} onPress={() => set({ goalId: null })} />
              {goals.map((g) => (
                <Chip key={g.id} label={g.title} selected={d.goalId === g.id} onPress={() => set({ goalId: g.id, areaId: d.areaId ?? g.area_id })} />
              ))}
            </ChipRow>
            <Txt variant="caption" tone="muted" style={{ marginTop: spacing.sm }}>
              Scheduling doesn’t count as progress. When you complete it, you’ll be asked whether to record progress.
            </Txt>
          </View>
        </>
      ) : null}

      <Field label="Notes (optional)" value={d.description} onChangeText={(t) => set({ description: t })} multiline />
      {error ? <ErrorState message={error} /> : null}
      <Button title={submitLabel} onPress={submit} style={{ marginTop: spacing.md }} />
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: spacing.sm },
  block: { marginBottom: spacing.xl },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  times: { flexDirection: 'row', gap: spacing.md, flexWrap: 'wrap' },
});
