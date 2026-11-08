import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { AreaCard } from '../../components/AreaCard';
import { Avatar } from '../../components/Avatar';
import { Illustration } from '../../components/Illustration';
import { QuestCard } from '../../components/QuestCard';
import { SyncBadge } from '../../components/SyncBadge';
import { Card, EmptyState, Icon, Pressy, ProgressBar, Screen, SectionHeader, Txt } from '../../components/ui';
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
    <Screen onRefresh={() => syncManager.syncNow()}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Txt variant="caption" tone="muted">
            {formatKey(today, 'weekday')}
          </Txt>
          <Txt variant="display" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} accessibilityRole="header">
            {greeting()}
            {profile?.display_name ? `, ${profile.display_name.split(' ')[0]}` : ''}
          </Txt>
        </View>
        <View style={[styles.streak, { backgroundColor: c.peachSoft }]} accessibilityLabel={`${streak} day activity streak`}>
          <Icon name="flame" size={16} color={c.peach} />
          <Txt variant="bodyMedium" tone="peach">
            {streak}
          </Txt>
        </View>
        <Pressy onPress={() => router.push('/profile')} accessibilityRole="button" accessibilityLabel="Open profile">
          <Avatar uri={profile?.avatar_url} name={profile?.display_name} size={42} />
        </Pressy>
      </View>
      <SyncBadge />

      {/* Hero */}
      <Animated.View entering={FadeInDown.duration(500)}>
        <Pressy onPress={() => router.push('/achievements')} accessibilityRole="button" accessibilityLabel={`Level ${level.level}, ${level.current} of ${level.needed} XP. Open achievements`} style={styles.hero}>
          <Illustration cover="cosmos" style={StyleSheet.absoluteFill} dim />
          <View style={styles.heroBody}>
            <Txt variant="label" tone="light" style={{ opacity: 0.85 }}>
              Level {level.level} · {levelTitle(level.level)}
            </Txt>
            <Txt variant="title" tone="light" style={{ marginTop: spacing.xs, marginBottom: spacing.md }}>
              {headline}
            </Txt>
            <ProgressBar ratio={level.ratio} color="#F4AE79" track="rgba(246,241,233,0.22)" height={6} />
            <View style={styles.heroMeta}>
              <Txt variant="caption" tone="light" style={{ opacity: 0.85 }}>
                {level.current} / {level.needed} XP
              </Txt>
              <Txt variant="caption" tone="light" style={{ opacity: 0.85 }}>
                {quests.length ? `${done} of ${quests.length} quests today` : 'No quests today'}
              </Txt>
            </View>
          </View>
        </Pressy>
      </Animated.View>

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
          {quests.map((v, i) => (
            <Animated.View key={v.goal.id} entering={FadeInDown.delay(60 * Math.min(i, 6)).duration(400)}>
              <QuestCard view={v} />
            </Animated.View>
          ))}
          {done === quests.length ? (
            <Card alt style={{ alignItems: 'center' }}>
              <Txt variant="quote" center>
                Every quest complete. Well done — take a breath.
              </Txt>
            </Card>
          ) : null}
        </>
      )}

      {/* Life areas */}
      <SectionHeader title="Life Areas" action="Manage" onAction={() => router.push('/areas')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md, paddingRight: spacing.xl }} style={{ marginHorizontal: -spacing.xl, paddingLeft: spacing.xl }}>
        {areas.map((a) => {
          const vs = views.filter((v) => v.goal.area_id === a.id);
          const active = vs.filter((v) => v.current);
          const ratio = active.length ? active.reduce((s, v) => s + Math.min(1, v.current!.ratio), 0) / active.length : 0;
          return <AreaCard key={a.id} area={a} goalsCount={vs.length} ratio={ratio} onPress={() => router.push(`/area/${a.id}`)} />;
        })}
        <Pressy
          onPress={() => router.push('/area/new')}
          accessibilityRole="button"
          accessibilityLabel="Create a Life Area"
          style={[styles.newArea, { borderColor: c.border }]}
        >
          <Icon name="add" size={26} color={c.accent} />
          <Txt variant="bodyMedium" tone="accent">
            New area
          </Txt>
        </Pressy>
      </ScrollView>

      {/* Upcoming */}
      <SectionHeader title="Upcoming" action="Calendar" onAction={() => router.push('/calendar')} />
      {data.upcoming.length === 0 ? (
        <Card alt>
          <Txt tone="muted">Nothing scheduled in the next week.</Txt>
        </Card>
      ) : (
        data.upcoming.map((o) => (
          <Card key={o.key} onPress={() => router.push(`/event/${o.event.id}`)} style={{ marginBottom: spacing.sm }} accessibilityLabel={`${o.event.title}, ${formatKey(o.date)} ${formatTime(o.startAt)}`}>
            <View style={styles.upRow}>
              <View style={[styles.upDate, { backgroundColor: c.accentSoft }]}>
                <Txt variant="caption" tone="accent" style={{ fontFamily: 'Inter_600SemiBold' }}>
                  {o.date === today ? 'Today' : o.date === toDateKey(new Date(Date.now() + 86_400_000)) ? 'Tmrw' : formatKey(o.date)}
                </Txt>
              </View>
              <View style={{ flex: 1 }}>
                <Txt variant="bodyMedium" numberOfLines={1}>
                  {o.event.title}
                </Txt>
                <Txt variant="caption" tone="muted">
                  {o.event.all_day ? 'All day' : `${formatTime(o.startAt)} – ${formatTime(o.endAt)}`}
                  {o.event.kind === 'focus' ? ' · Focus session' : o.event.kind === 'task' ? ' · Task' : ''}
                </Txt>
              </View>
              <Icon name="chevron-forward" size={18} color={c.textFaint} />
            </View>
          </Card>
        ))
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
              <Txt variant="caption" tone="muted" style={{ fontSize: 11 }}>
                {formatKey(d.date, 'weekday').slice(0, 2)}
              </Txt>
            </View>
          ))}
        </View>
      </Card>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Txt variant="title">{value}</Txt>
      <Txt variant="caption" tone="muted">
        {label}
      </Txt>
    </View>
  );
}

const prio = (p: string) => (p === 'high' ? 2 : p === 'medium' ? 1 : 0);

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: spacing.md, height: 36, borderRadius: radii.pill },
  hero: { borderRadius: radii.xl, overflow: 'hidden', minHeight: 190, backgroundColor: '#17171F' },
  heroBody: { flex: 1, justifyContent: 'flex-end', padding: spacing.xl },
  heroMeta: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  newArea: { width: 130, height: 150, borderRadius: radii.lg, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  upRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  upDate: { minWidth: 56, paddingHorizontal: spacing.sm, height: 40, borderRadius: radii.sm, alignItems: 'center', justifyContent: 'center' },
  snap: { flexDirection: 'row', marginBottom: spacing.lg },
  bars: { flexDirection: 'row', gap: spacing.sm, height: 90, alignItems: 'flex-end' },
  barTrack: { width: '70%', height: 64, borderRadius: 6, justifyContent: 'flex-end', overflow: 'hidden', marginBottom: 4 },
});
