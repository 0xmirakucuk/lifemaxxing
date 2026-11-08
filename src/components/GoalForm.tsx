import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { createTag, listTags, type GoalInput } from '../db/repos/goals';
import { listAreas } from '../db/repos/areas';
import { scheduleContext, today } from '../db/repos/profile';
import type { Weekday } from '../domain/dates';
import type { GoalType, Priority, Recurrence } from '../domain/types';
import { UNIT_PRESETS } from '../features/templates';
import { useTheme } from '../theme/ThemeProvider';
import { spacing } from '../theme/tokens';
import { Button, Chip, ChipRow, DateField, ErrorState, Field, IconButton, Segmented, TimeField, Txt } from './ui';

type RecKind = Recurrence['kind'] | 'biweekly';

const REC_OPTIONS: { kind: RecKind; label: string }[] = [
  { kind: 'daily', label: 'Daily' },
  { kind: 'weekly', label: 'Weekly' },
  { kind: 'biweekly', label: 'Every 2 weeks' },
  { kind: 'monthly', label: 'Monthly' },
  { kind: 'weekdays', label: 'Specific days' },
  { kind: 'everyNDays', label: 'Every N days' },
  { kind: 'once', label: 'One-time' },
  { kind: 'range', label: 'Date range / semester' },
];

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function toKind(r: Recurrence): RecKind {
  return r.kind === 'weekly' && r.interval === 2 ? 'biweekly' : r.kind;
}

export function emptyGoalInput(areaId: string | null = null): GoalInput {
  return {
    title: '',
    description: '',
    areaId,
    type: 'quantitative',
    priority: 'medium',
    recurrence: { kind: 'daily' },
    targetValue: 30,
    unit: 'minutes',
    startDate: today(),
    endDate: null,
    reminderTime: null,
    quickAmounts: null,
    milestones: [''],
    tagIds: [],
  };
}

export function GoalForm({
  initial,
  editing,
  submitLabel,
  onSubmit,
}: {
  initial: GoalInput;
  editing?: boolean;
  submitLabel: string;
  onSubmit: (input: GoalInput) => void;
}) {
  const { c } = useTheme();
  const ctx = scheduleContext();
  const areas = listAreas();
  const [tags, setTags] = useState(listTags());
  const [v, setV] = useState<GoalInput>(initial);
  const [kind, setKind] = useState<RecKind>(toKind(initial.recurrence));
  const [days, setDays] = useState<Weekday[]>(initial.recurrence.kind === 'weekdays' ? initial.recurrence.days : [1, 3, 5]);
  const [n, setN] = useState(initial.recurrence.kind === 'everyNDays' ? String(initial.recurrence.n) : '3');
  const [target, setTarget] = useState(String(initial.targetValue || ''));
  const [customUnit, setCustomUnit] = useState(UNIT_PRESETS.includes(initial.unit as never) ? '' : initial.unit);
  const [quick, setQuick] = useState((initial.quickAmounts ?? []).join(', '));
  const [newTag, setNewTag] = useState('');
  const [error, setError] = useState<string | null>(null);

  const set = (patch: Partial<GoalInput>) => setV((s) => ({ ...s, ...patch }));

  const buildRecurrence = (): Recurrence => {
    switch (kind) {
      case 'biweekly':
        return { kind: 'weekly', interval: 2 };
      case 'weekly':
        return { kind: 'weekly', interval: 1 };
      case 'weekdays':
        return { kind: 'weekdays', days: [...days].sort() };
      case 'everyNDays':
        return { kind: 'everyNDays', n: Math.floor(Number(n)) || 0 };
      default:
        return { kind } as Recurrence;
    }
  };

  const submit = () => {
    const unit = (customUnit.trim() || v.unit).trim();
    const quickAmounts = quick
      .split(/[,\s]+/)
      .map((x) => Number(x.replace(',', '.')))
      .filter((x) => Number.isFinite(x) && x > 0)
      .slice(0, 4);
    const input: GoalInput = {
      ...v,
      unit,
      recurrence: buildRecurrence(),
      targetValue: Number(target.replace(',', '.')) || 0,
      quickAmounts: v.type === 'quantitative' && quickAmounts.length ? quickAmounts : v.type === 'quantitative' ? null : null,
      milestones: (v.milestones ?? []).filter((m) => m.trim()),
    };
    try {
      setError(null);
      onSubmit(input);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.');
    }
  };

  const addTag = () => {
    if (!newTag.trim()) return;
    try {
      const t = createTag(newTag);
      setTags(listTags());
      set({ tagIds: [...new Set([...(v.tagIds ?? []), t.id])] });
      setNewTag('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add tag');
    }
  };

  return (
    <View>
      <Field label="Title" value={v.title} onChangeText={(t) => set({ title: t })} placeholder="e.g. Read 30 minutes" maxLength={120} />
      <Field label="Description (optional)" value={v.description ?? ''} onChangeText={(t) => set({ description: t })} multiline placeholder="Why does this matter to you?" />

      <Txt variant="label" tone="muted" style={styles.label}>
        Life Area
      </Txt>
      <View style={styles.block}>
        <ChipRow>
          <Chip label="None" selected={!v.areaId} onPress={() => set({ areaId: null })} />
          {areas.map((a) => (
            <Chip key={a.id} label={a.name} color={a.color} selected={v.areaId === a.id} onPress={() => set({ areaId: a.id })} />
          ))}
        </ChipRow>
      </View>

      <Txt variant="label" tone="muted" style={styles.label}>
        Type {editing ? '(fixed after creation)' : ''}
      </Txt>
      <View style={[styles.block, editing && { opacity: 0.6 }]} pointerEvents={editing ? 'none' : 'auto'}>
        <Segmented<GoalType>
          options={[
            { value: 'quantitative', label: 'Amount' },
            { value: 'binary', label: 'Yes / No' },
            { value: 'milestone', label: 'Milestones' },
          ]}
          value={v.type}
          onChange={(t) => {
            set({ type: t });
            if (t === 'milestone' && (kind === 'daily' || kind === 'weekly')) setKind('range');
          }}
        />
        <Txt variant="caption" tone="muted" style={{ marginTop: spacing.sm }}>
          {v.type === 'quantitative'
            ? 'Track an amount like minutes, steps or pages toward a target.'
            : v.type === 'binary'
              ? 'Simply mark it done for each period.'
              : 'Break a project into steps; progress follows completed milestones.'}
        </Txt>
      </View>

      {v.type === 'quantitative' ? (
        <>
          <Field label="Target per period" value={target} onChangeText={setTarget} keyboardType="decimal-pad" placeholder="30" />
          <Txt variant="label" tone="muted" style={styles.label}>
            Unit
          </Txt>
          <View style={styles.block}>
            <ChipRow wrap>
              {UNIT_PRESETS.map((u) => (
                <Chip key={u} label={u} selected={!customUnit && v.unit === u} onPress={() => { set({ unit: u }); setCustomUnit(''); }} />
              ))}
            </ChipRow>
            <Field placeholder="Custom unit (e.g. contacts, km)" value={customUnit} onChangeText={setCustomUnit} style={{ marginTop: spacing.sm }} />
          </View>
          <Field
            label="Quick-log amounts (optional)"
            value={quick}
            onChangeText={setQuick}
            placeholder="e.g. 15, 30, 60"
            hint="Shown as one-tap buttons on your quests."
          />
        </>
      ) : null}

      {v.type === 'milestone' && !editing ? (
        <View style={styles.block}>
          <Txt variant="label" tone="muted" style={styles.label}>
            Milestones
          </Txt>
          {(v.milestones ?? []).map((m, i) => (
            <View key={i} style={styles.msRow}>
              <View style={{ flex: 1 }}>
                <Field
                  value={m}
                  placeholder={`Step ${i + 1}`}
                  onChangeText={(t) => set({ milestones: (v.milestones ?? []).map((x, j) => (j === i ? t : x)) })}
                />
              </View>
              <IconButton icon="close" label={`Remove step ${i + 1}`} size={36} tone="clear" onPress={() => set({ milestones: (v.milestones ?? []).filter((_, j) => j !== i) })} />
            </View>
          ))}
          <Button title="Add milestone" icon="add" variant="secondary" small onPress={() => set({ milestones: [...(v.milestones ?? []), ''] })} style={{ alignSelf: 'flex-start' }} />
        </View>
      ) : null}

      <Txt variant="label" tone="muted" style={styles.label}>
        Repeats
      </Txt>
      <View style={styles.block}>
        <ChipRow wrap>
          {REC_OPTIONS.filter((o) => v.type !== 'milestone' || ['once', 'range', 'monthly', 'weekly', 'biweekly'].includes(o.kind)).map((o) => (
            <Chip key={o.kind} label={o.label} selected={kind === o.kind} onPress={() => setKind(o.kind)} />
          ))}
        </ChipRow>
        {kind === 'weekdays' ? (
          <View style={styles.days}>
            {DAY_LABELS.map((d, i) => {
              const on = days.includes(i as Weekday);
              return (
                <Chip
                  key={i}
                  label={d}
                  selected={on}
                  onPress={() => setDays(on ? days.filter((x) => x !== i) : [...days, i as Weekday])}
                  onLongPress={undefined}
                />
              );
            })}
            <Txt variant="caption" tone="muted" style={{ width: '100%' }} accessibilityLabel={days.map((d) => DAY_NAMES[d]).join(', ')}>
              {days.length ? `On ${days.sort().map((d) => DAY_NAMES[d].slice(0, 3)).join(', ')}` : 'Pick at least one day'}
            </Txt>
          </View>
        ) : null}
        {kind === 'everyNDays' ? <Field label="Every how many days?" value={n} onChangeText={setN} keyboardType="number-pad" style={{ marginTop: spacing.sm }} /> : null}
        {kind === 'weekly' || kind === 'biweekly' ? (
          <Txt variant="caption" tone="muted" style={{ marginTop: spacing.sm }}>
            Any day of the {kind === 'weekly' ? 'week' : 'two weeks'} counts — no fixed weekdays needed.
          </Txt>
        ) : null}
        {kind === 'monthly' ? (
          <Txt variant="caption" tone="muted" style={{ marginTop: spacing.sm }}>
            Follows calendar months.
          </Txt>
        ) : null}
      </View>

      <DateField label="Start date" value={v.startDate} onChange={(d) => d && set({ startDate: d })} weekStart={ctx.weekStart} />
      <DateField
        label={kind === 'range' ? 'End date' : 'End date (optional)'}
        value={v.endDate}
        onChange={(d) => set({ endDate: d })}
        weekStart={ctx.weekStart}
        allowClear={kind !== 'range'}
        min={v.startDate}
      />

      <Txt variant="label" tone="muted" style={styles.label}>
        Priority
      </Txt>
      <View style={styles.block}>
        <Segmented<Priority>
          options={[
            { value: 'low', label: 'Low' },
            { value: 'medium', label: 'Medium' },
            { value: 'high', label: 'High' },
          ]}
          value={v.priority}
          onChange={(p) => set({ priority: p })}
        />
      </View>

      <TimeField label="Daily reminder (optional)" value={v.reminderTime} onChange={(t) => set({ reminderTime: t })} allowClear />

      <Txt variant="label" tone="muted" style={styles.label}>
        Tags
      </Txt>
      <View style={styles.block}>
        {tags.length ? (
          <ChipRow wrap>
            {tags.map((t) => {
              const on = (v.tagIds ?? []).includes(t.id);
              return (
                <Chip
                  key={t.id}
                  label={`#${t.name}`}
                  selected={on}
                  onPress={() => set({ tagIds: on ? (v.tagIds ?? []).filter((x) => x !== t.id) : [...(v.tagIds ?? []), t.id] })}
                />
              );
            })}
          </ChipRow>
        ) : null}
        <View style={[styles.msRow, { marginTop: spacing.sm }]}>
          <View style={{ flex: 1 }}>
            <Field placeholder="New tag" value={newTag} onChangeText={setNewTag} onSubmitEditing={addTag} autoCapitalize="none" />
          </View>
          <Button title="Add" small variant="secondary" onPress={addTag} style={{ marginTop: 6 }} />
        </View>
      </View>

      {error ? <ErrorState message={error} /> : null}
      <Button title={submitLabel} onPress={submit} style={{ marginTop: spacing.lg }} />
      <View style={{ height: spacing.lg, backgroundColor: c.bg }} />
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: spacing.sm },
  block: { marginBottom: spacing.xl },
  msRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
});
