import { goBack } from '../../../services/nav';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActionSheetIOS, Alert, Platform, StyleSheet, View } from 'react-native';
import { BarChart } from '../../../components/BarChart';
import { Illustration } from '../../../components/Illustration';
import { progressLabel } from '../../../components/QuestCard';
import { Button, Card, Chip, ChipRow, EmptyState, Field, Icon, IconButton, Pressy, ProgressBar, Screen, ScreenHeader, SectionHeader, Txt } from '../../../components/ui';
import { addMilestone, deleteGoal, deleteMilestone, getGoalFull, moveMilestone, renameMilestone, setGoalArchived, toggleMilestone } from '../../../db/repos/goals';
import { logsForGoal } from '../../../db/repos/logs';
import { toLog, toMilestone } from '../../../db/repos/mappers';
import { createNote, listNotes } from '../../../db/repos/notes';
import { scheduleContext } from '../../../db/repos/profile';
import { addDays, formatKey } from '../../../domain/dates';
import { completionRate, formatAmount, history } from '../../../domain/progress';
import { describeRecurrence } from '../../../domain/recurrence';
import { goalStreak } from '../../../domain/streaks';
import { buildGoalViews } from '../../../features/goalViews';
import { completeNextMilestone, quickAdd, toggleBinary } from '../../../features/quickLog';
import { useData, useToday } from '../../../hooks/useData';
import { toast } from '../../../stores/ui';
import { useTheme } from '../../../theme/ThemeProvider';
import { radii, spacing } from '../../../theme/tokens';

const SOURCE_LABEL: Record<string, string> = { manual: 'Manual', quick: 'Quick log', timer: 'Focus timer', event: 'Calendar' };

export default function GoalDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const today = useToday();
  const [newMs, setNewMs] = useState('');
  const [renaming, setRenaming] = useState<{ id: string; title: string } | null>(null);

  const data = useData(() => {
    const full = getGoalFull(id);
    if (!full) return null;
    const view = buildGoalViews(today, { includeArchived: true }).find((v) => v.goal.id === id) ?? null;
    const logs = logsForGoal(id);
    const ctx = scheduleContext();
    const hist = full.goal.type === 'milestone' ? [] : history(view!.schedule, addDays(today, -120) > full.goal.start_date ? addDays(today, -120) : full.goal.start_date, today, logs.map(toLog), full.milestones.map(toMilestone), ctx);
    return { full, view, logs, hist, notes: listNotes({ goalId: id }) };
  }, [id, today]);

  if (data === undefined) return null;
  if (!data || !data.view) {
    return (
      <Screen>
        <ScreenHeader />
        <EmptyState title="Goal not found" message="It may have been deleted." action="Back to goals" onAction={() => router.replace('/goals')} />
      </Screen>
    );
  }

  const { full, view, logs, hist, notes } = data;
  const { goal } = full;
  const accent = view.area?.color ?? c.accent;
  const unit = view.rule?.unit ?? '';
  const cur = view.current;
  const streak = goalStreak(hist, today);
  const rate = completionRate(hist, today);
  const recent = hist.slice(-12);
  const isTime = ['minutes', 'hours'].includes(unit.toLowerCase());

  const menu = () => {
    const archiveLabel = goal.archived_at ? 'Restore from archive' : 'Archive';
    const run = (i: number) => {
      if (i === 0) router.push(`/goal/${id}/edit`);
      if (i === 1) {
        setGoalArchived(id, !goal.archived_at);
        toast(goal.archived_at ? 'Goal restored' : 'Goal archived', 'success');
      }
      if (i === 2)
        Alert.alert('Delete this goal?', 'Its milestones and progress history will be deleted and earned XP removed. This can’t be undone.', [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => {
              deleteGoal(id);
              toast('Goal deleted', 'info');
              goBack();
            },
          },
        ]);
    };
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions({ options: ['Edit', archiveLabel, 'Delete', 'Cancel'], destructiveButtonIndex: 2, cancelButtonIndex: 3 }, run);
    } else {
      Alert.alert(goal.title, undefined, [
        { text: 'Edit', onPress: () => run(0) },
        { text: archiveLabel, onPress: () => run(1) },
        { text: 'Delete', style: 'destructive', onPress: () => run(2) },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  return (
    <Screen keyboard>
      <ScreenHeader right={<IconButton icon="ellipsis-horizontal" label="Goal options" onPress={menu} />} />

      <View style={styles.banner}>
        <Illustration cover={view.area?.cover ?? 'cosmos'} tint={accent} style={StyleSheet.absoluteFill} dim />
        <View style={styles.bannerBody}>
          {view.area ? (
            <Txt variant="label" tone="light" style={{ opacity: 0.85 }}>
              {view.area.name}
            </Txt>
          ) : null}
          <Txt variant="display" tone="light" accessibilityRole="header">
            {goal.title}
          </Txt>
          <Txt variant="caption" tone="light" style={{ opacity: 0.85, marginTop: spacing.xs }}>
            {describeRecurrence(view.rule?.recurrence ?? { kind: 'daily' })}
            {goal.type === 'quantitative' && view.rule ? ` · ${formatAmount(view.rule.target_value, unit)}` : ''}
            {goal.end_date ? ` · until ${formatKey(goal.end_date, 'long')}` : ''}
            {goal.archived_at ? ' · Archived' : ''}
          </Txt>
        </View>
      </View>

      {goal.description ? (
        <Txt tone="muted" style={{ marginTop: spacing.lg }}>
          {goal.description}
        </Txt>
      ) : null}
      {full.tags.length ? (
        <View style={{ marginTop: spacing.md }}>
          <ChipRow wrap>
            {full.tags.map((t) => (
              <Chip key={t.id} label={`#${t.name}`} />
            ))}
          </ChipRow>
        </View>
      ) : null}

      {/* Current period */}
      <Card style={{ marginTop: spacing.xl }}>
        <Txt variant="label" tone="muted">
          {goal.type === 'milestone' ? 'Project progress' : cur ? `${formatKey(cur.period.start)}${cur.period.end !== cur.period.start && cur.period.end < '9999' ? ` – ${formatKey(cur.period.end)}` : ''}` : 'Not scheduled today'}
        </Txt>
        <Txt variant="hero" style={{ marginTop: spacing.xs }}>
          {progressLabel(view)}
        </Txt>
        {cur && cur.ratio > 1 && goal.type === 'quantitative' ? (
          <Txt tone="success" variant="caption">
            {Math.round(cur.ratio * 100)}% of target — beyond the goal ✦
          </Txt>
        ) : null}
        <View style={{ marginVertical: spacing.md }}>
          <ProgressBar ratio={goal.type === 'milestone' ? (view.milestones.length ? view.milestones.filter((m) => m.completed_at).length / view.milestones.length : 0) : (cur?.ratio ?? 0)} color={cur?.complete ? c.success : accent} height={10} />
        </View>
        {!goal.archived_at && cur ? (
          <View style={styles.actions}>
            {goal.type === 'quantitative'
              ? (goal.quick_amounts ?? [1]).map((a) => (
                  <Button key={a} title={`+${formatAmount(a, unit)}`} small variant="secondary" onPress={() => quickAdd(view, a)} />
                ))
              : null}
            {goal.type === 'binary' ? (
              <Button title={cur.complete ? 'Mark not done' : 'Mark done'} small icon={cur.complete ? 'arrow-undo' : 'checkmark'} variant={cur.complete ? 'secondary' : 'primary'} onPress={() => toggleBinary(view)} />
            ) : null}
            {goal.type === 'milestone' && view.milestones.some((m) => !m.completed_at) ? (
              <Button title="Complete next" small icon="flag" onPress={() => completeNextMilestone(view)} />
            ) : null}
          </View>
        ) : null}
        <View style={[styles.actions, { marginTop: spacing.sm }]}>
          {goal.type !== 'milestone' ? <Button title="Detailed log" small variant="ghost" icon="create-outline" onPress={() => router.push(`/goal/${id}/log`)} /> : null}
          {isTime || goal.type === 'binary' ? (
            <Button title="Focus timer" small variant="ghost" icon="timer-outline" onPress={() => router.push({ pathname: '/focus', params: { goalId: id } })} />
          ) : null}
          <Button title="Schedule" small variant="ghost" icon="calendar-outline" onPress={() => router.push({ pathname: '/event/new', params: { goalId: id } })} />
        </View>
      </Card>

      {/* Milestones */}
      {goal.type === 'milestone' ? (
        <>
          <SectionHeader title="Milestones" />
          {full.milestones.map((m) => (
            <Card key={m.id} style={{ marginBottom: spacing.sm }} padded={false}>
              <View style={styles.msRow}>
                <Pressy
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: !!m.completed_at }}
                  accessibilityLabel={m.title}
                  onPress={() => toggleMilestone(m)}
                  style={[styles.check, { borderColor: m.completed_at ? c.success : c.border, backgroundColor: m.completed_at ? c.success : 'transparent' }]}
                >
                  {m.completed_at ? <Icon name="checkmark" size={16} color={c.onAccent} /> : null}
                </Pressy>
                {renaming?.id === m.id ? (
                  <View style={{ flex: 1 }}>
                    <Field
                      value={renaming.title}
                      autoFocus
                      onChangeText={(t) => setRenaming({ id: m.id, title: t })}
                      onSubmitEditing={() => {
                        if (renaming.title.trim()) renameMilestone(m.id, renaming.title);
                        setRenaming(null);
                      }}
                      onBlur={() => setRenaming(null)}
                    />
                  </View>
                ) : (
                  <Txt style={{ flex: 1, textDecorationLine: m.completed_at ? 'line-through' : 'none', opacity: m.completed_at ? 0.6 : 1 }} onLongPress={() => setRenaming({ id: m.id, title: m.title })}>
                    {m.title}
                  </Txt>
                )}
                <IconButton icon="chevron-up" label="Move up" size={30} tone="clear" onPress={() => moveMilestone(id, m.id, -1)} />
                <IconButton icon="chevron-down" label="Move down" size={30} tone="clear" onPress={() => moveMilestone(id, m.id, 1)} />
                <IconButton
                  icon="trash-outline"
                  label={`Delete ${m.title}`}
                  size={30}
                  tone="clear"
                  onPress={() =>
                    Alert.alert('Delete milestone?', m.title, [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Delete', style: 'destructive', onPress: () => deleteMilestone(m) },
                    ])
                  }
                />
              </View>
            </Card>
          ))}
          <View style={styles.addMs}>
            <View style={{ flex: 1 }}>
              <Field
                placeholder="Add a milestone"
                value={newMs}
                onChangeText={setNewMs}
                onSubmitEditing={() => {
                  if (newMs.trim()) addMilestone(id, newMs);
                  setNewMs('');
                }}
              />
            </View>
            <Button
              title="Add"
              small
              variant="secondary"
              onPress={() => {
                if (newMs.trim()) addMilestone(id, newMs);
                setNewMs('');
              }}
              style={{ marginTop: 6 }}
            />
          </View>
          <Txt variant="caption" tone="muted">
            Long-press a milestone to rename it.
          </Txt>
        </>
      ) : (
        <>
          {/* Stats */}
          <View style={styles.stats}>
            <Card style={{ flex: 1 }}>
              <Icon name="flame" color={c.peach} />
              <Txt variant="title" style={{ marginTop: spacing.xs }}>
                {streak.current}
              </Txt>
              <Txt variant="caption" tone="muted">
                Current streak
              </Txt>
            </Card>
            <Card style={{ flex: 1 }}>
              <Icon name="trophy-outline" color={c.accent} />
              <Txt variant="title" style={{ marginTop: spacing.xs }}>
                {streak.best}
              </Txt>
              <Txt variant="caption" tone="muted">
                Best streak
              </Txt>
            </Card>
            <Card style={{ flex: 1 }}>
              <Icon name="pie-chart-outline" color={c.success} />
              <Txt variant="title" style={{ marginTop: spacing.xs }}>
                {Math.round(rate * 100)}%
              </Txt>
              <Txt variant="caption" tone="muted">
                Completion
              </Txt>
            </Card>
          </View>
          {recent.length > 1 ? (
            <Card style={{ marginTop: spacing.md }}>
              <Txt variant="label" tone="muted" style={{ marginBottom: spacing.sm }}>
                Recent periods
              </Txt>
              <BarChart
                accessibilityLabel={`Last ${recent.length} periods: ${recent.filter((r) => r.complete).length} completed`}
                data={recent.map((r) => ({ label: formatKey(r.period.start).replace(/^\w+ /, ''), value: r.value, highlight: r.complete }))}
                target={goal.type === 'quantitative' ? (view.rule?.target_value ?? undefined) : 1}
                color={accent}
                formatValue={goal.type === 'quantitative' ? (v) => formatAmount(v, '') : undefined}
              />
            </Card>
          ) : null}

          {/* Logs */}
          <SectionHeader title="History" action="Add entry" onAction={() => router.push(`/goal/${id}/log`)} />
          {logs.length === 0 ? (
            <Card alt>
              <Txt tone="muted">No entries yet. Log progress from here, your quests, or the focus timer.</Txt>
            </Card>
          ) : (
            logs.slice(0, 50).map((l) => (
              <Card key={l.id} onPress={() => router.push({ pathname: '/goal/[id]/log', params: { id, logId: l.id } })} style={{ marginBottom: spacing.sm }} accessibilityLabel={`${formatKey(l.local_date)}, ${formatAmount(l.amount, unit)}, ${SOURCE_LABEL[l.source]}. Tap to edit`}>
                <View style={styles.logRow}>
                  <View style={{ flex: 1 }}>
                    <Txt variant="bodyMedium">{goal.type === 'binary' ? 'Done' : formatAmount(l.amount, unit)}</Txt>
                    <Txt variant="caption" tone="muted">
                      {formatKey(l.local_date, 'long')}
                      {l.activity_type ? ` · ${l.activity_type}` : ''}
                    </Txt>
                    {l.note ? (
                      <Txt variant="caption" style={{ marginTop: 2 }} numberOfLines={2}>
                        {l.note}
                      </Txt>
                    ) : null}
                  </View>
                  <View style={[styles.source, { backgroundColor: l.source === 'timer' ? c.peachSoft : l.source === 'event' ? c.successSoft : c.accentSoft }]}>
                    <Txt variant="caption" style={{ fontSize: 11, color: l.source === 'timer' ? c.peach : l.source === 'event' ? c.success : c.accent }}>
                      {SOURCE_LABEL[l.source] ?? l.source}
                    </Txt>
                  </View>
                </View>
              </Card>
            ))
          )}
        </>
      )}

      {/* Notes */}
      <SectionHeader
        title="Notes"
        action="New note"
        onAction={() => {
          const n = createNote({ goal_id: id, area_id: goal.area_id, title: goal.title });
          router.push({ pathname: '/note/[id]', params: { id: n.id, fresh: '1' } });
        }}
      />
      {notes.length === 0 ? (
        <Txt tone="muted">Reflections and plans linked to this goal show up here.</Txt>
      ) : (
        notes.map((n) => (
          <Card key={n.id} onPress={() => router.push(`/note/${n.id}`)} style={{ marginBottom: spacing.sm }}>
            <Txt variant="bodyMedium" numberOfLines={1}>
              {n.title || 'Untitled'}
            </Txt>
            <Txt variant="caption" tone="muted" numberOfLines={2}>
              {n.body.replace(/[#*>\-\[\]]/g, '').trim() || 'Empty note'}
            </Txt>
          </Card>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: { height: 200, borderRadius: radii.xl, overflow: 'hidden', backgroundColor: '#17171F' },
  bannerBody: { flex: 1, justifyContent: 'flex-end', padding: spacing.xl },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  msRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, paddingLeft: spacing.lg },
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  addMs: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start', marginTop: spacing.sm },
  stats: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl },
  logRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  source: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radii.pill },
});
