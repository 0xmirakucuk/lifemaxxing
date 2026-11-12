import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AreaCard } from '../../components/AreaCard';
import { AddSheet } from '../../components/AddSheet';
import { CardStack, Sparkle, StackCard, WeekCurve } from '../../components/CoralStack';
import { QuestCard } from '../../components/QuestCard';
import { SyncBadge } from '../../components/SyncBadge';
import { Card, EmptyState, Group, Icon, Pressy, ProgressBar, Screen, SectionHeader, Txt } from '../../components/ui';
import { listAreas } from '../../db/repos/areas';
import { upcoming } from '../../db/repos/events';
import { scheduleContext } from '../../db/repos/profile';
import { levelInfo } from '../../db/repos/xp';
import { formatKey, formatTime, toDateKey } from '../../domain/dates';
import { levelTitle } from '../../domain/levels';
import { buildGoalViews } from '../../features/goalViews';
import { currentActivityStreak, weekSnapshot } from '../../features/stats';
import { useData, useToday } from '../../hooks/useData';
import { syncManager } from '../../services/sync';
import { useTopBarAdd } from '../../stores/topBar';
import { useTheme } from '../../theme/ThemeProvider';
import { areaTint, radii, spacing } from '../../theme/tokens';

const HEADLINES = [
  'Small steps, every day.',
  'Consistency over intensity.',
  'Show up for future you.',
  'Progress, not perfection.',
  'Today is a good day to grow.',
  'Rest is part of the journey.',
  'Make it a little better.',
];

export default function Home() {
  const { c, coral, scheme } = useTheme();
  const today = useToday();
  const [adding, setAdding] = useState(false);
  useTopBarAdd('Add', () => setAdding(true));
  const data = useData(() => {
    const views = buildGoalViews(today);
    const areas = listAreas();
    return {
      level: levelInfo(),
      streak: currentActivityStreak(today),
      views,
      areas,
      upcoming: upcoming(today, 7, 3),
      week: weekSnapshot(today, scheduleContext().weekStart),
    };
  }, [today]);

  if (!data) return null;
  const { level, streak, views, areas, week } = data;
  const quests = views
    .filter((v) => v.current)
    .sort((a, b) => Number(!!a.current?.complete) - Number(!!b.current?.complete) || prio(b.goal.priority) - prio(a.goal.priority));
  const done = quests.filter((q) => q.current?.complete).length;
  const headline = HEADLINES[new Date(`${today}T12:00:00Z`).getUTCDate() % HEADLINES.length];

  return (
    <View style={{ flex: 1 }}>
    <Screen onRefresh={() => syncManager.syncNow()}>
      <SyncBadge />

      {coral ? (
        <CoralTop
          today={today}
          quests={quests}
          done={done}
          streak={streak}
          level={level}
          headline={headline}
          week={week}
          hasGoals={views.length > 0}
          tint={(color) => areaTint(color, scheme)}
        />
      ) : (
      <>
      {/* One-line progress for today, streak locked to the right */}
      <View style={styles.today}>
        <View style={{ flex: 1 }} accessibilityLabel={quests.length ? `${done} of ${quests.length} quests done today` : 'No quests today'}>
          <ProgressBar ratio={quests.length ? done / quests.length : 0} height={6} />
        </View>
        {quests.length ? (
          <Txt variant="subhead" tone="muted" style={styles.num}>
            {done}/{quests.length}
          </Txt>
        ) : null}
        <View style={styles.streak} accessibilityLabel={`${streak} day activity streak`}>
          <Icon name="flame" size={16} color={c.accent} />
          <Txt variant="subhead" tone="muted" style={styles.num}>
            {streak}
          </Txt>
        </View>
      </View>

      {/* Today's quests */}
      <SectionHeader title="Today’s quests" action="All goals" onAction={() => router.push('/goals')} />
      {quests.length === 0 ? (
        <EmptyState
          icon="flag-outline"
          title={views.length ? 'A free day' : 'Set your first goal'}
          message={views.length ? 'Nothing is scheduled for today. Enjoy it, or plan something.' : 'Goals turn into daily quests you can log in one tap.'}
          action="New goal"
          onAction={() => router.push('/goal/new')}
        />
      ) : (
        <>
          <Group inset={52 + spacing.md}>
            {quests.filter((q) => !q.current?.complete).map((v) => (
              <QuestCard key={v.goal.id} view={v} grouped compact />
            ))}
          </Group>
          {done > 0 ? (
            <>
              <SectionHeader title="Completed" />
              <Group inset={44 + spacing.md}>
                {quests.filter((q) => q.current?.complete).map((v) => (
                  <QuestCard key={v.goal.id} view={v} grouped compact />
                ))}
              </Group>
            </>
          ) : null}
        </>
      )}

      {/* Level */}
      <SectionHeader title="Level" action="Achievements" onAction={() => router.push('/achievements')} />
      <Group>
        <Pressy onPress={() => router.push('/achievements')} scaleTo={0.99} accessibilityRole="button" accessibilityLabel={`Level ${level.level}, ${level.current} of ${level.needed} XP. Open achievements`} style={styles.row}>
          <View style={styles.rowHead}>
            <Txt variant="heading">
              Level {level.level} · {levelTitle(level.level)}
            </Txt>
            <Txt variant="subhead" tone="muted" style={styles.num}>
              {level.current} / {level.needed} XP
            </Txt>
          </View>
          <ProgressBar ratio={level.ratio} height={6} />
          <Txt variant="caption" tone="muted" style={{ marginTop: spacing.sm }}>
            {headline}
          </Txt>
        </Pressy>
      </Group>
      </>
      )}

      {/* Life areas: one horizontal row (1D) */}
      <SectionHeader title="Life Areas" action="Manage" onAction={() => router.push('/areas')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.xl }} style={{ marginHorizontal: -spacing.xl, paddingLeft: spacing.xl }}>
        {areas.map((a) => {
          const vs = views.filter((v) => v.goal.area_id === a.id);
          const active = vs.filter((v) => v.current);
          const ratio = active.length ? active.reduce((s, v) => s + Math.min(1, v.current!.ratio), 0) / active.length : 0;
          return <AreaCard key={a.id} area={a} goalsCount={vs.length} ratio={ratio} onPress={() => router.push(`/area/${a.id}`)} />;
        })}
        <Pressy onPress={() => router.push('/area/new')} accessibilityRole="button" accessibilityLabel="Create a Life Area" style={[styles.newArea, { borderColor: c.border }]}>
          <Icon name="add" size={22} color={c.textMuted} />
          <Txt variant="subhead" tone="muted">
            New area
          </Txt>
        </Pressy>
      </ScrollView>

      {/* Upcoming */}
      <SectionHeader title="Upcoming" action="Calendar" onAction={() => router.push('/calendar')} />
      {data.upcoming.length === 0 ? (
        <Group>
          <View style={styles.row}>
            <Txt tone="muted">Nothing scheduled in the next week.</Txt>
          </View>
        </Group>
      ) : (
        <Group>
          {data.upcoming.map((o) => (
            <Pressy key={o.key} onPress={() => router.push(`/event/${o.event.id}`)} scaleTo={0.99} accessibilityRole="button" accessibilityLabel={`${o.event.title}, ${formatKey(o.date)} ${formatTime(o.startAt)}`} style={styles.row}>
              <View style={styles.upRow}>
                <View style={{ flex: 1 }}>
                  <Txt variant="bodyMedium" numberOfLines={1}>
                    {o.event.title}
                  </Txt>
                  <Txt variant="caption" tone="muted">
                    {o.event.all_day ? 'All day' : `${formatTime(o.startAt)} – ${formatTime(o.endAt)}`}
                    {o.event.kind === 'focus' ? ' · Focus session' : o.event.kind === 'task' ? ' · Task' : ''}
                  </Txt>
                </View>
                <Txt variant="subhead" tone="muted">
                  {o.date === today ? 'Today' : o.date === toDateKey(new Date(Date.now() + 86_400_000)) ? 'Tomorrow' : formatKey(o.date)}
                </Txt>
                <Icon name="chevron-forward" size={16} color={c.textFaint} />
              </View>
            </Pressy>
          ))}
        </Group>
      )}

      {/* Weekly snapshot (Coral Stack shows it in the Today card instead) */}
      {coral ? null : (
      <>
      <SectionHeader title="This week" action="Analytics" onAction={() => router.push('/analytics')} />
      <Card>
        <View style={styles.snap}>
          <Stat label="Daily quests" value={week.scheduled ? `${Math.round(week.completionRate * 100)}%` : '—'} />
          <Stat label="Focus" value={week.focusMinutes >= 60 ? `${Math.floor(week.focusMinutes / 60)}h ${week.focusMinutes % 60}m` : `${week.focusMinutes}m`} />
          <Stat label="XP earned" value={String(week.xp)} />
        </View>
        <View style={styles.bars} accessibilityLabel="Daily completion this week">
          {week.days.map((d) => (
            <View key={d.date} style={{ flex: 1, alignItems: 'center' }}>
              <View style={[styles.barTrack, { backgroundColor: c.surfaceAlt }]}>
                <View style={{ height: `${d.scheduled ? (d.completed / d.scheduled) * 100 : 0}%`, backgroundColor: c.accent, borderRadius: 6, width: '100%' }} />
              </View>
              <Txt variant="caption" tone="muted">
                {formatKey(d.date, 'weekday').slice(0, 2)}
              </Txt>
            </View>
          ))}
        </View>
      </Card>
      </>
      )}
    </Screen>
    <AddSheet visible={adding} onClose={() => setAdding(false)} />
    </View>
  );
}

type HomeQuest = ReturnType<typeof buildGoalViews>[number];

/** Coral Stack home: Today, Level and today's quests as one tucked paper stack. */
function CoralTop({
  today,
  quests,
  done,
  streak,
  level,
  headline,
  week,
  hasGoals,
  tint,
}: {
  today: string;
  quests: HomeQuest[];
  done: number;
  streak: number;
  level: ReturnType<typeof levelInfo>;
  headline: string;
  week: ReturnType<typeof weekSnapshot>;
  hasGoals: boolean;
  tint: (color: string | null | undefined) => string;
}) {
  const { c } = useTheme();
  const upTo = week.days.findIndex((d) => d.date === today);
  const focus = week.focusMinutes >= 60 ? `${Math.floor(week.focusMinutes / 60)}h ${week.focusMinutes % 60}m` : `${week.focusMinutes}m`;
  const ordered = [...quests.filter((q) => !q.current?.complete), ...quests.filter((q) => q.current?.complete)];
  return (
    <>
      <CardStack style={styles.stack}>
        <StackCard>
          <View style={styles.cardHead}>
            <Txt variant="label" style={styles.over} accessibilityRole="header">
              Today
            </Txt>
            <Pressy onPress={() => router.push('/analytics')} scaleTo={0.96} accessibilityRole="button" accessibilityLabel="Open analytics" style={[styles.pill, { borderColor: c.border }]}>
              <Txt variant="caption" style={{ fontWeight: '500' }}>
                This week
              </Txt>
              <Icon name="chevron-forward" size={14} color={c.text} />
            </Pressy>
          </View>
          <View style={styles.coralStats}>
            <View accessibilityLabel={quests.length ? `${done} of ${quests.length} quests done today` : 'No quests today'}>
              <Txt style={[styles.big, styles.num]}>{quests.length ? `${done}/${quests.length}` : '0'}</Txt>
              <Txt variant="caption" tone="muted">
                Quests done
              </Txt>
            </View>
            <View accessibilityLabel={`${streak} day activity streak`}>
              <View style={styles.flameRow}>
                <Icon name="flame" size={17} color={c.peach} />
                <Txt variant="heading" style={styles.num}>
                  {streak}
                </Txt>
              </View>
              <Txt variant="caption" tone="muted">
                Day streak
              </Txt>
            </View>
            <View>
              <Txt variant="heading" style={styles.num}>
                {focus}
              </Txt>
              <Txt variant="caption" tone="muted">
                Focus this week
              </Txt>
            </View>
          </View>
          <View accessibilityLabel={`Daily completion this week: ${Math.round(week.completionRate * 100)}%`} style={{ marginTop: spacing.lg }}>
            <WeekCurve values={week.days.map((d) => (d.scheduled ? d.completed / d.scheduled : 0))} upTo={upTo < 0 ? week.days.length - 1 : upTo} />
            <View style={styles.axis}>
              {week.days.map((d) => (
                <Txt key={d.date} variant="caption" tone={d.date === today ? 'default' : 'muted'} style={{ fontSize: 11 }}>
                  {formatKey(d.date, 'weekday').slice(0, 3)}
                </Txt>
              ))}
            </View>
          </View>
        </StackCard>

        <StackCard tint={tint('#F4AE79')}>
          <Pressy onPress={() => router.push('/achievements')} scaleTo={0.99} accessibilityRole="button" accessibilityLabel={`Level ${level.level}, ${level.current} of ${level.needed} XP. Open achievements`}>
            <View style={styles.cardHead}>
              <Txt variant="label" style={styles.over}>
                Level {level.level} · {levelTitle(level.level)}
              </Txt>
              <Sparkle size={24} color={c.peach} />
            </View>
            <Txt variant="title" style={{ fontWeight: '400', marginTop: spacing.sm }}>
              {headline}
            </Txt>
            <View style={{ marginTop: spacing.lg }}>
              <ProgressBar ratio={level.ratio} height={4} color={c.text} track={c.border} />
            </View>
            <View style={[styles.cardHead, { marginTop: spacing.sm }]}>
              <Txt variant="caption" tone="muted" style={styles.num}>
                {level.current} / {level.needed} XP
              </Txt>
              <Txt variant="caption" tone="muted">
                Achievements ›
              </Txt>
            </View>
          </Pressy>
        </StackCard>

        {ordered.map((v) => (
          <StackCard key={v.goal.id} tint={tint(v.area?.color)} flush>
            <QuestCard view={v} bare compact />
          </StackCard>
        ))}
      </CardStack>

      {quests.length === 0 ? (
        <View style={{ marginTop: spacing.lg }}>
          <EmptyState
            icon="flag-outline"
            title={hasGoals ? 'A free day' : 'Set your first goal'}
            message={hasGoals ? 'Nothing is scheduled for today. Enjoy it, or plan something.' : 'Goals turn into daily quests you can log in one tap.'}
            action="New goal"
            onAction={() => router.push('/goal/new')}
          />
        </View>
      ) : null}
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Txt variant="title" style={styles.num}>{value}</Txt>
      <Txt variant="caption" tone="muted">
        {label}
      </Txt>
    </View>
  );
}

const prio = (p: string) => (p === 'high' ? 2 : p === 'medium' ? 1 : 0);

const styles = StyleSheet.create({
  streak: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 44 },
  today: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  num: { fontVariant: ['tabular-nums'] },
  row: { paddingVertical: spacing.md, paddingHorizontal: spacing.lg, minHeight: 56, justifyContent: 'center' },
  rowHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: spacing.sm, gap: spacing.md },
  newArea: { width: 128, height: 128, borderRadius: radii.lg, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  upRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  snap: { flexDirection: 'row', marginBottom: spacing.lg },
  bars: { flexDirection: 'row', gap: spacing.sm, height: 88, alignItems: 'flex-end' },
  stack: { marginHorizontal: -spacing.sm },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  over: { textTransform: 'uppercase', letterSpacing: 1.1 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 2, borderWidth: 1, borderRadius: radii.pill, height: 32, paddingLeft: spacing.md, paddingRight: spacing.sm },
  coralStats: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xl, marginTop: spacing.lg },
  big: { fontSize: 42, lineHeight: 46, letterSpacing: -1.4, fontWeight: '400' },
  flameRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  axis: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 0, marginTop: spacing.xs },
  barTrack: { width: '70%', height: 64, borderRadius: 6, justifyContent: 'flex-end', overflow: 'hidden', marginBottom: 4 },
});
