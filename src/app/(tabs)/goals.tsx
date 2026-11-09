import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { GoalActionsSheet } from '../../components/GoalActionsSheet';
import { QuestCard } from '../../components/QuestCard';
import { SwipeableGoalRow } from '../../components/SwipeableGoalRow';
import { Button, Chip, ChipRow, EmptyState, Field, IconButton, Screen, Segmented, Txt } from '../../components/ui';
import { kvGet, kvSet } from '../../db/client';
import { listAreas } from '../../db/repos/areas';
import { listTags, tagsForGoal } from '../../db/repos/goals';
import { confirmDeleteGoal, toggleArchiveGoal } from '../../features/goalActions';
import { buildGoalViews, type GoalView } from '../../features/goalViews';
import { useData, useToday } from '../../hooks/useData';
import { spacing } from '../../theme/tokens';

type Filter = 'active' | 'today' | 'archived';

export default function Goals() {
  const today = useToday();
  const [filter, setFilter] = useState<Filter>('active');
  const [areaId, setAreaId] = useState<string | null>(null);
  const [tagId, setTagId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [menuFor, setMenuFor] = useState<GoalView | null>(null);
  const [showHint, setShowHint] = useState(() => !kvGet('hint_swipe_goals'));
  const data = useData(() => ({
    views: buildGoalViews(today, { includeArchived: true }),
    areas: listAreas(),
    tags: listTags(),
  }), [today]);
  if (!data) return null;

  const tagged = tagId ? new Set(data.views.filter((v) => tagsForGoal(v.goal.id).some((t) => t.id === tagId)).map((v) => v.goal.id)) : null;
  const q = query.trim().toLowerCase();
  const visible = data.views.filter((v) => {
    if (filter === 'archived' ? !v.goal.archived_at : v.goal.archived_at) return false;
    if (filter === 'today' && !v.current) return false;
    if (areaId && v.goal.area_id !== areaId) return false;
    if (tagged && !tagged.has(v.goal.id)) return false;
    if (q && !v.goal.title.toLowerCase().includes(q)) return false;
    return true;
  });
  const groups = new Map<string, typeof visible>();
  for (const v of visible) {
    const key = v.area?.name ?? 'No area';
    groups.set(key, [...(groups.get(key) ?? []), v]);
  }

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg }}>
        <Txt variant="display" style={{ flex: 1 }} accessibilityRole="header">
          Goals
        </Txt>
        <IconButton icon="add" label="New goal" tone="accent" onPress={() => router.push('/goal/new')} />
      </View>
      <Segmented<Filter>
        options={[
          { value: 'active', label: 'Active' },
          { value: 'today', label: 'Today' },
          { value: 'archived', label: 'Archived' },
        ]}
        value={filter}
        onChange={setFilter}
      />
      <View style={{ marginTop: spacing.md }}>
        <Field placeholder="Search goals" value={query} onChangeText={setQuery} clearButtonMode="while-editing" />
      </View>
      {data.areas.length ? (
        <View style={{ marginBottom: spacing.sm }}>
          <ChipRow>
            <Chip label="All areas" selected={!areaId} onPress={() => setAreaId(null)} />
            {data.areas.map((a) => (
              <Chip key={a.id} label={a.name} color={a.color} selected={areaId === a.id} onPress={() => setAreaId(areaId === a.id ? null : a.id)} />
            ))}
          </ChipRow>
        </View>
      ) : null}
      {data.tags.length ? (
        <View style={{ marginBottom: spacing.md }}>
          <ChipRow>
            {data.tags.map((t) => (
              <Chip key={t.id} label={`#${t.name}`} selected={tagId === t.id} onPress={() => setTagId(tagId === t.id ? null : t.id)} />
            ))}
          </ChipRow>
        </View>
      ) : null}

      {showHint && visible.length > 0 ? (
        <Txt
          variant="caption"
          tone="muted"
          style={{ marginTop: spacing.sm }}
          onPress={() => {
            kvSet('hint_swipe_goals', '1');
            setShowHint(false);
          }}
          accessibilityHint="Dismisses this tip"
        >
          Tip: swipe a goal left for quick actions. Tap to dismiss.
        </Txt>
      ) : null}
      {visible.length === 0 ? (
        <EmptyState
          icon="flag-outline"
          title={filter === 'archived' ? 'Nothing archived' : data.views.length ? 'No matching goals' : 'No goals yet'}
          message={filter === 'archived' ? 'Archived goals keep their history and can be restored.' : 'Create a goal: an amount to reach, a yes/no habit, or a project with milestones.'}
          action={filter === 'archived' ? undefined : 'Create a goal'}
          onAction={() => router.push('/goal/new')}
        />
      ) : (
        [...groups.entries()].map(([name, vs]) => (
          <View key={name} style={{ marginTop: spacing.lg }}>
            <Txt variant="label" tone="muted" style={{ marginBottom: spacing.sm }}>
              {name}
            </Txt>
            {vs.map((v) => (
              <SwipeableGoalRow
                key={v.goal.id}
                label={v.goal.title}
                onOpen={() => {
                  if (!showHint) return;
                  kvSet('hint_swipe_goals', '1');
                  setShowHint(false);
                }}
                actions={[
                  { key: 'more', label: 'More', icon: 'ellipsis-horizontal', tone: 'neutral', onPress: () => setMenuFor(v) },
                  {
                    key: 'archive',
                    label: v.goal.archived_at ? 'Restore' : 'Archive',
                    icon: v.goal.archived_at ? 'arrow-undo-outline' : 'archive-outline',
                    tone: 'warn',
                    onPress: () => toggleArchiveGoal(v.goal),
                  },
                  { key: 'delete', label: 'Delete', icon: 'trash-outline', tone: 'danger', onPress: () => confirmDeleteGoal(v.goal) },
                ]}
              >
                <QuestCard view={v} compact flush />
              </SwipeableGoalRow>
            ))}
          </View>
        ))
      )}
      {visible.length > 0 ? <Button title="New goal" icon="add" variant="secondary" onPress={() => router.push('/goal/new')} style={{ marginTop: spacing.lg }} /> : null}
      <GoalActionsSheet goal={menuFor?.goal ?? null} unit={menuFor?.rule?.unit} onClose={() => setMenuFor(null)} />
    </Screen>
  );
}
