import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BarChart } from '../components/BarChart';
import { Card, EmptyState, Icon, ProgressBar, Screen, ScreenHeader, Segmented, SectionHeader, Txt } from '../components/ui';
import { listAreas } from '../db/repos/areas';
import { addDays, formatKey } from '../domain/dates';
import { currentActivityStreak, dailyStats, goalStats } from '../features/stats';
import { useData, useToday } from '../hooks/useData';
import { useTheme } from '../theme/ThemeProvider';
import { spacing } from '../theme/tokens';

type Range = 7 | 30;

export default function Analytics() {
  const { c } = useTheme();
  const today = useToday();
  const [range, setRange] = useState<Range>(7);
  const data = useData(() => {
    const days = dailyStats(addDays(today, -(range - 1)), today);
    return { days, goals: goalStats(today, range === 7 ? 28 : 90), areas: listAreas(), streak: currentActivityStreak(today) };
  }, [today, range]);
  if (!data) return null;
  const { days, goals, areas, streak } = data;
  const scheduled = days.reduce((a, d) => a + d.scheduled, 0);
  const completed = days.reduce((a, d) => a + d.completed, 0);
  const focus = days.reduce((a, d) => a + d.focusMinutes, 0);
  const periodGoals = goals.filter((g) => g.type !== 'milestone');
  const weeklyish = periodGoals.filter((g) => g.periods > 0);
  const weeklyRate = weeklyish.length ? weeklyish.reduce((a, g) => a + g.rate, 0) / weeklyish.length : 0;
  const bestStreak = Math.max(0, ...goals.map((g) => g.streak));
  const label = (d: string) => (range === 7 ? formatKey(d, 'weekday').slice(0, 2) : String(Number(d.slice(8))));

  return (
    <Screen>
      <ScreenHeader title="Analytics" />
      <Segmented<string>
        options={[
          { value: '7', label: 'Last 7 days' },
          { value: '30', label: 'Last 30 days' },
        ]}
        value={String(range)}
        onChange={(v) => setRange(Number(v) as Range)}
      />

      <View style={styles.kpis}>
        <Kpi icon="today-outline" label="Daily completion" value={scheduled ? `${Math.round((completed / scheduled) * 100)}%` : '—'} color={c.accent} />
        <Kpi icon="repeat-outline" label="Goal periods hit" value={weeklyish.length ? `${Math.round(weeklyRate * 100)}%` : '—'} color={c.success} />
      </View>
      <View style={styles.kpis}>
        <Kpi icon="hourglass-outline" label="Focus time" value={`${Math.floor(focus / 60)}h ${focus % 60}m`} color={c.peach} />
        <Kpi icon="flame-outline" label="Active streak" value={`${streak} day${streak === 1 ? '' : 's'}`} color={c.peach} />
      </View>

      <SectionHeader title="Daily completion" />
      <Card>
        <Txt variant="caption" tone="muted" style={{ marginBottom: spacing.sm }}>
          Share of daily quests completed each day.
        </Txt>
        <BarChart
          accessibilityLabel={`Daily completion over ${range} days: ${completed} of ${scheduled}`}
          data={days.map((d) => ({ label: label(d.date), value: d.scheduled ? Math.round((d.completed / d.scheduled) * 100) : 0 }))}
          max={100}
          formatValue={range === 7 ? (v) => `${v}%` : undefined}
        />
      </Card>

      <SectionHeader title="Focus" />
      <Card>
        <BarChart
          accessibilityLabel={`Focus minutes over ${range} days, total ${focus}`}
          data={days.map((d) => ({ label: label(d.date), value: d.focusMinutes }))}
          color={c.peach}
          formatValue={range === 7 ? (v) => `${v}m` : undefined}
        />
      </Card>

      <SectionHeader title="Life Areas" />
      {areas.length === 0 ? (
        <Txt tone="muted">Create Life Areas to compare progress across your life.</Txt>
      ) : (
        <Card>
          {areas.map((a) => {
            const gs = goals.filter((g) => g.areaId === a.id);
            const rate = gs.length ? gs.reduce((s, g) => s + g.rate, 0) / gs.length : 0;
            return (
              <View key={a.id} style={{ marginBottom: spacing.md }}>
                <View style={styles.rowBetween}>
                  <Txt variant="bodyMedium">{a.name}</Txt>
                  <Txt variant="caption" tone="muted">
                    {gs.length ? `${Math.round(rate * 100)}%` : 'No goals'}
                  </Txt>
                </View>
                <ProgressBar ratio={rate} color={a.color} height={6} />
              </View>
            );
          })}
        </Card>
      )}

      <SectionHeader title="Goals" />
      {goals.length === 0 ? (
        <EmptyState icon="stats-chart-outline" title="No data yet" message="Create goals and log progress to see your trends." />
      ) : (
        <Card>
          {goals.map((g) => (
            <View key={g.goalId} style={{ marginBottom: spacing.md }}>
              <View style={styles.rowBetween}>
                <Txt variant="bodyMedium" numberOfLines={1} style={{ flex: 1, marginRight: spacing.sm }}>
                  {g.title}
                </Txt>
                <Txt variant="caption" tone="muted">
                  {g.type === 'milestone' ? `${g.completed}/${g.periods} milestones` : g.periods ? `${g.completed}/${g.periods} periods` : 'In progress'}
                </Txt>
              </View>
              <ProgressBar ratio={g.rate} color={g.type === 'milestone' ? c.peach : c.accent} height={6} />
            </View>
          ))}
          <Txt variant="caption" tone="muted">
            Habits are measured by completed periods (days, weeks, months); projects by completed milestones. Best current streak: {bestStreak}.
          </Txt>
        </Card>
      )}
    </Screen>
  );
}

function Kpi({ icon, label, value, color }: { icon: string; label: string; value: string; color: string }) {
  return (
    <Card style={{ flex: 1 }}>
      <Icon name={icon} color={color} />
      <Txt variant="title" style={{ marginTop: spacing.xs }}>
        {value}
      </Txt>
      <Txt variant="caption" tone="muted">
        {label}
      </Txt>
    </Card>
  );
}

const styles = StyleSheet.create({
  kpis: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xs },
});
