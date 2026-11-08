import { goBack } from '../../../services/nav';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Illustration } from '../../../components/Illustration';
import { QuestCard } from '../../../components/QuestCard';
import { Button, Card, EmptyState, Icon, IconButton, ProgressBar, Screen, ScreenHeader, SectionHeader, Txt } from '../../../components/ui';
import { deleteArea, getArea, setAreaArchived } from '../../../db/repos/areas';
import { eventsForArea } from '../../../db/repos/events';
import { recentLogs } from '../../../db/repos/logs';
import { createNote, listNotes } from '../../../db/repos/notes';
import { formatKey, formatTime } from '../../../domain/dates';
import { formatAmount } from '../../../domain/progress';
import { buildGoalViews } from '../../../features/goalViews';
import { useData, useToday } from '../../../hooks/useData';
import { toast } from '../../../stores/ui';
import { useTheme } from '../../../theme/ThemeProvider';
import { radii, spacing } from '../../../theme/tokens';

export default function AreaDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const data = useData(() => {
    const area = getArea(id);
    if (!area) return null;
    const views = buildGoalViews(today, { areaId: id });
    const goalIds = new Set(views.map((v) => v.goal.id));
    return {
      area,
      views,
      notes: listNotes({ areaId: id }).slice(0, 5),
      events: eventsForArea(id).slice(0, 5),
      activity: recentLogs(100).filter((l) => goalIds.has(l.goal_id)).slice(0, 6),
    };
  }, [id, today]);

  if (data === undefined) return null;
  if (!data) {
    return (
      <Screen>
        <ScreenHeader />
        <EmptyState title="Area not found" message="It may have been deleted." />
      </Screen>
    );
  }
  const { area, views, notes, events, activity } = data;
  const active = views.filter((v) => v.current);
  const ratio = active.length ? active.reduce((s, v) => s + Math.min(1, v.current!.ratio), 0) / active.length : 0;
  const goalTitle = new Map(views.map((v) => [v.goal.id, v]));

  const menu = () =>
    Alert.alert(area.name, undefined, [
      { text: 'Edit', onPress: () => router.push(`/area/${id}/edit`) },
      {
        text: area.archived_at ? 'Restore' : 'Archive',
        onPress: () => {
          setAreaArchived(id, !area.archived_at);
          toast(area.archived_at ? 'Area restored' : 'Area archived', 'success');
        },
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          Alert.alert(`Delete “${area.name}”?`, 'Its goals, notes and events are kept but will no longer belong to an area.', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Delete area',
              style: 'destructive',
              onPress: () => {
                deleteArea(id);
                toast('Area deleted', 'info');
                goBack();
              },
            },
          ]),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);

  return (
    <Screen padded={false} edgesTop={false}>
      <View style={styles.hero}>
        <Illustration cover={area.cover} tint={area.color} style={StyleSheet.absoluteFill} dim />
        <View style={[styles.heroTop, { paddingTop: insets.top + spacing.sm }]}>
          <IconButton icon="chevron-back" label="Back" tone="glass" onPress={() => goBack()} />
          <IconButton icon="ellipsis-horizontal" label="Area options" tone="glass" onPress={menu} />
        </View>
        <View style={styles.heroBody}>
          <View style={styles.iconBadge}>
            <Icon name={area.icon} size={18} color="#F6F1E9" />
          </View>
          <Txt variant="hero" tone="light" accessibilityRole="header">
            {area.name}
          </Txt>
          {area.description ? (
            <Txt tone="light" style={{ opacity: 0.85 }}>
              {area.description}
            </Txt>
          ) : null}
          <View style={{ marginTop: spacing.md }}>
            <ProgressBar ratio={ratio} color={area.color} track="rgba(246,241,233,0.25)" height={6} />
            <Txt variant="caption" tone="light" style={{ opacity: 0.85, marginTop: spacing.xs }}>
              {active.length ? `${Math.round(ratio * 100)}% of today’s progress · ${views.length} goals` : `${views.length} goals`}
            </Txt>
          </View>
        </View>
      </View>

      <View style={{ paddingHorizontal: spacing.xl }}>
        <SectionHeader title="Goals" action="Add goal" onAction={() => router.push({ pathname: '/goal/new', params: { areaId: id } })} />
        {views.length === 0 ? (
          <EmptyState icon="flag-outline" title="No goals here yet" message="What would progress in this area look like?" action="Add a goal" onAction={() => router.push({ pathname: '/goal/new', params: { areaId: id } })} />
        ) : (
          views.map((v) => <QuestCard key={v.goal.id} view={v} compact />)
        )}

        <SectionHeader title="Recent activity" />
        {activity.length === 0 ? (
          <Txt tone="muted">Logged progress will appear here.</Txt>
        ) : (
          activity.map((l) => {
            const v = goalTitle.get(l.goal_id);
            return (
              <View key={l.id} style={styles.activity}>
                <View style={[styles.dot, { backgroundColor: area.color }]} />
                <Txt style={{ flex: 1 }} numberOfLines={1}>
                  {v?.goal.title} · {v?.goal.type === 'binary' ? 'done' : formatAmount(l.amount, v?.rule?.unit ?? '')}
                </Txt>
                <Txt variant="caption" tone="muted">
                  {formatKey(l.local_date)}
                </Txt>
              </View>
            );
          })
        )}

        <SectionHeader title="Events" action="Schedule" onAction={() => router.push({ pathname: '/event/new', params: { areaId: id } })} />
        {events.length === 0 ? (
          <Txt tone="muted">Nothing scheduled for this area.</Txt>
        ) : (
          events.map((e) => (
            <Card key={e.id} onPress={() => router.push(`/event/${e.id}`)} style={{ marginBottom: spacing.sm }}>
              <Txt variant="bodyMedium">{e.title}</Txt>
              <Txt variant="caption" tone="muted">
                {formatKey(e.start_at.slice(0, 10))} · {formatTime(e.start_at)}
              </Txt>
            </Card>
          ))
        )}

        <SectionHeader
          title="Notes"
          action="New note"
          onAction={() => {
            const n = createNote({ area_id: id });
            router.push({ pathname: '/note/[id]', params: { id: n.id, fresh: '1' } });
          }}
        />
        {notes.length === 0 ? (
          <Txt tone="muted">Reflections linked to this area show up here.</Txt>
        ) : (
          notes.map((n) => (
            <Card key={n.id} onPress={() => router.push(`/note/${n.id}`)} style={{ marginBottom: spacing.sm }}>
              <Txt variant="bodyMedium" numberOfLines={1}>
                {n.title || 'Untitled'}
              </Txt>
              <Txt variant="caption" tone="muted" numberOfLines={1}>
                {n.body.replace(/[#*>\-\[\]]/g, '').trim() || 'Empty note'}
              </Txt>
            </Card>
          ))
        )}
        {area.archived_at ? <Button title="Restore this area" variant="secondary" onPress={() => setAreaArchived(id, false)} style={{ marginTop: spacing.xl }} /> : null}
        <View style={{ height: spacing.lg, backgroundColor: c.bg }} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { height: 340, backgroundColor: '#17171F', borderBottomLeftRadius: radii.xl, borderBottomRightRadius: radii.xl, overflow: 'hidden' },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.lg },
  heroBody: { flex: 1, justifyContent: 'flex-end', padding: spacing.xl },
  iconBadge: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(16,16,22,0.4)', alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  activity: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
