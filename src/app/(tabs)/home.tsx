import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AreaCard } from '../../components/AreaCard';
import { Avatar } from '../../components/Avatar';
import { AddFab } from '../../components/AddFab';
import { QuestCard } from '../../components/QuestCard';
import { SyncBadge } from '../../components/SyncBadge';
import { Card, EmptyState, Group, Icon, Pressy, ProgressBar, Screen, SectionHeader, Txt } from '../../components/ui';
import { listAreas } from '../../db/repos/areas';
import { upcoming } from '../../db/repos/events';
import { getProfile, scheduleContext } from '../../db/repos/profile';
import { levelInfo } from '../../db/repos/xp';
import { formatKey, formatTime, toDateKey } from '../../domain/dates';
import { levelTitle } from '../../domain/levels';
import { buildGoalViews } from '../../features/goalViews';
import { currentActivityStreak, weekSnapshot } from '../../features/stats';
import { useData, useToday } from '../../hooks/useData';
import { syncManager } from '../../services/sync';
import { useTheme } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/tokens';

const HEADLINES = [
  'Small steps, every day.',
  'Consistency over intensity.',
  'Show up for future you.',
  'Progress, not perfection.',
  'Today is a good day to grow.',
  'Rest is part of the journey.',
  'Make it a little better.',
];

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function Home() {
  const { c } = useTheme();
  const today = useToday();
  const data = useData(() => {
    const views = buildGoalViews(today);
    const areas = listAreas();
    return {
      profile: getProfile(),
      level: levelInfo(),
      streak: currentActivityStreak(today),
      views,
      areas,
      upcoming: upcoming(today, 7, 3),
      week: weekSnapshot(today, scheduleContext().weekStart),
    };
  }, [today]);

  if (!data) return null;
  const { profile, level, streak, views, areas, week } = data;
  const quests = views
    .filter((v) => v.current)
    .sort((a, b) => Number(!!a.current?.complete) - Number(!!b.current?.complete) || prio(b.goal.priority) - prio(a.goal.priority));
  const done = quests.filter((q) => q.current?.complete).length;
  const headline = HEADLINES[new Date(`${today}T12:00:00Z`).getUTCDate() % HEADLINES.length];

  return (
    <View style={{ flex: 1 }}>
    <Screen onRefresh={() => syncManager.syncNow()}>
      {/* Header: date, large title, streak and avatar locked to the right edge */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Txt variant="caption" tone="muted">
            {formatKey(today, 'weekday')}
          </Txt>
          <Txt variant="hero" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} accessibilityRole="header">
            {greeting()}
            {profile?.display_name ? `, ${profile.display_name.split(' ')[0]}` : ''}
          </Txt>
        </View>
        <View style={styles.streak} accessibilityLabel={`${streak} day activity streak`}>
          <Icon name="flame" size={16} color={c.accent} />
          <Txt variant="subhead" tone="muted">
            {streak}
          </Txt>
        </View>
        <Pressy onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel="Open profile">
          <Avatar uri={profile?.avatar_url} name={profile?.display_name} size={40} />
        </Pressy>
      </View>
      <SyncBadge />

      {/* One-line progress for today */}
      {quests.length ? (
        <View style={styles.today} accessibilityLabel={`${done} of ${quests.length} quests done today`}>
          <View style={{ flex: 1 }}>
            <ProgressBar ratio={done / quests.length} height={6} />
          </View>
          <Txt variant="subhead" tone="muted" style={styles.num}>
            {done}/{quests.length}
          </Txt>
        </View>
      ) : null}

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

      {/* Weekly snapshot */}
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
    </Screen>
    <AddFab />
    </View>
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
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg },
  streak: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 44 },
  today: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  num: { fontVariant: ['tabular-nums'] },
  row: { paddingVertical: spacing.md, paddingHorizontal: spacing.lg, minHeight: 56, justifyContent: 'center' },
  rowHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: spacing.sm, gap: spacing.md },
  newArea: { width: 128, height: 128, borderRadius: radii.lg, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  upRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  snap: { flexDirection: 'row', marginBottom: spacing.lg },
  bars: { flexDirection: 'row', gap: spacing.sm, height: 88, alignItems: 'flex-end' },
  barTrack: { width: '70%', height: 64, borderRadius: 6, justifyContent: 'flex-end', overflow: 'hidden', marginBottom: 4 },
});
