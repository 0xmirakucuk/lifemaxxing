import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { OnboardingHeader } from '../../components/OnboardingHeader';
import { Button, Card, Chip, ChipRow, Field, Icon, IconButton, Pressy, Screen, Segmented, Txt } from '../../components/ui';
import { listAreas } from '../../db/repos/areas';
import { createGoal } from '../../db/repos/goals';
import { today } from '../../db/repos/profile';
import { formatAmount } from '../../domain/progress';
import { describeRecurrence } from '../../domain/recurrence';
import { createGoalFromTemplate, loadDemoData } from '../../features/demo';
import { AREA_TEMPLATES, GOAL_TEMPLATES, type GoalTemplate } from '../../features/templates';
import { toast } from '../../stores/ui';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';

interface Draft extends GoalTemplate {
  id: string;
  areaId: string | null;
  selected: boolean;
}

export default function FirstGoals() {
  const { c } = useTheme();
  const areas = useMemo(() => listAreas(), []);
  const [drafts, setDrafts] = useState<Draft[]>(() => {
    const byName = new Map(areas.map((a) => [a.name, a.id]));
    return GOAL_TEMPLATES.flatMap((t, i) => {
      const tpl = AREA_TEMPLATES.find((a) => a.key === t.area)!;
      const areaId = byName.get(tpl.name);
      return areaId ? [{ ...t, id: String(i), areaId, selected: false }] : [];
    });
  });
  const [editing, setEditing] = useState<string | null>(null);
  const [custom, setCustom] = useState({ title: '', areaId: areas[0]?.id ?? null, cadence: 'daily' as 'daily' | 'weekly' });

  const update = (id: string, patch: Partial<Draft>) => setDrafts((ds) => ds.map((d) => (d.id === id ? { ...d, ...patch } : d)));

  const addCustom = () => {
    if (!custom.title.trim()) return toast('Give your goal a title', 'info');
    setDrafts((ds) => [
      ...ds,
      {
        id: `c${ds.length}`,
        area: '',
        title: custom.title.trim(),
        type: 'binary',
        recurrence: custom.cadence === 'daily' ? { kind: 'daily' } : { kind: 'weekly', interval: 1 },
        target: 1,
        unit: 'done',
        areaId: custom.areaId,
        selected: true,
      },
    ]);
    setCustom({ ...custom, title: '' });
  };

  const next = () => {
    let created = 0;
    for (const d of drafts.filter((x) => x.selected)) {
      try {
        if (d.area) createGoalFromTemplate(d, d.areaId);
        else
          createGoal({
            title: d.title, areaId: d.areaId, type: d.type, priority: 'medium', recurrence: d.recurrence,
            targetValue: d.target, unit: d.unit, startDate: today(), endDate: null, reminderTime: null,
          });
        created++;
      } catch (e) {
        toast(e instanceof Error ? e.message : 'Could not create a goal', 'error');
        return;
      }
    }
    if (created) toast(`${created} goal${created > 1 ? 's' : ''} created`, 'success');
    router.push('/onboarding/personalize');
  };

  const demo = () =>
    Alert.alert('Load demo system?', 'Adds six example Life Areas, their goals and two weeks of sample progress. You can delete them later.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Load demo',
        onPress: () => {
          loadDemoData();
          toast('Demo system loaded', 'success');
          router.push('/onboarding/personalize');
        },
      },
    ]);

  return (
    <Screen keyboard>
      <OnboardingHeader step={2} onSkip={() => router.push('/onboarding/personalize')} />
      <Txt variant="display" accessibilityRole="header">
        Create your first goals
      </Txt>
      <Txt tone="muted" style={{ marginTop: spacing.sm, marginBottom: spacing.xl }}>
        Start small. Pick a few templates and adjust them, or write your own.
      </Txt>

      {drafts.length === 0 ? (
        <Txt tone="muted" style={{ marginBottom: spacing.lg }}>
          Choose a suggested Life Area to see templates, or add your own goal below.
        </Txt>
      ) : null}

      {drafts.map((d) => {
        const area = areas.find((a) => a.id === d.areaId);
        const isEditing = editing === d.id;
        return (
          <Card key={d.id} style={{ marginBottom: spacing.sm }} padded={false}>
            <View style={styles.row}>
              <Pressy
                accessibilityRole="checkbox"
                accessibilityState={{ checked: d.selected }}
                accessibilityLabel={d.title}
                onPress={() => update(d.id, { selected: !d.selected })}
                style={[styles.check, { borderColor: d.selected ? c.accent : c.border, backgroundColor: d.selected ? c.accent : 'transparent' }]}
              >
                {d.selected ? <Icon name="checkmark" size={16} color={c.onAccent} /> : null}
              </Pressy>
              <Pressy style={{ flex: 1 }} onPress={() => update(d.id, { selected: !d.selected })} accessibilityRole="button" accessibilityLabel={`Select ${d.title}`}>
                <Txt variant="bodyMedium">{d.title}</Txt>
                <Txt variant="caption" tone="muted">
                  {area ? `${area.name} · ` : ''}
                  {describeRecurrence(d.recurrence)}
                  {d.type === 'quantitative' ? ` · ${formatAmount(d.target, d.unit)}` : ''}
                  {d.type === 'milestone' ? ` · ${d.milestones?.length ?? 0} milestones` : ''}
                </Txt>
              </Pressy>
              <IconButton icon={isEditing ? 'chevron-up' : 'create-outline'} label={`Edit ${d.title}`} tone="clear" size={36} onPress={() => setEditing(isEditing ? null : d.id)} />
            </View>
            {isEditing ? (
              <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.sm }}>
                <Field label="Title" value={d.title} onChangeText={(t) => update(d.id, { title: t, selected: true })} />
                {d.type === 'quantitative' ? (
                  <Field
                    label={`Target (${d.unit})`}
                    value={String(d.target)}
                    keyboardType="decimal-pad"
                    onChangeText={(t) => update(d.id, { target: Number(t.replace(',', '.')) || 0, selected: true })}
                  />
                ) : null}
              </View>
            ) : null}
          </Card>
        );
      })}

      <Txt variant="heading" style={{ marginTop: spacing.xl, marginBottom: spacing.md }}>
        Write your own
      </Txt>
      <Field placeholder="e.g. Meditate, Call grandma, Practice piano" value={custom.title} onChangeText={(t) => setCustom({ ...custom, title: t })} />
      {areas.length ? (
        <View style={{ marginBottom: spacing.md }}>
          <ChipRow>
            {areas.map((a) => (
              <Chip key={a.id} label={a.name} color={a.color} selected={custom.areaId === a.id} onPress={() => setCustom({ ...custom, areaId: a.id })} />
            ))}
          </ChipRow>
        </View>
      ) : null}
      <Segmented
        options={[
          { value: 'daily', label: 'Daily' },
          { value: 'weekly', label: 'Weekly' },
        ]}
        value={custom.cadence}
        onChange={(v) => setCustom({ ...custom, cadence: v })}
      />
      <Button title="Add goal" variant="secondary" icon="add" small onPress={addCustom} style={{ marginTop: spacing.md, alignSelf: 'flex-start' }} />
      <Txt variant="caption" tone="muted" style={{ marginTop: spacing.sm }}>
        You can add targets, units, milestones and reminders from the Goals tab later.
      </Txt>

      <Button title={drafts.some((d) => d.selected) ? 'Create goals & continue' : 'Continue'} onPress={next} style={{ marginTop: spacing.xxl }} />
      <Button title="Or load the full demo system" variant="ghost" onPress={demo} style={{ marginTop: spacing.sm }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, paddingLeft: spacing.lg },
  check: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
