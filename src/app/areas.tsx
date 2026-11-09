import { router } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';
import { Illustration } from '../components/Illustration';
import { Button, Card, EmptyState, IconButton, Screen, ScreenHeader, SectionHeader, Txt } from '../components/ui';
import { countGoalsByArea, deleteArea, listAreas, reorderAreas, setAreaArchived } from '../db/repos/areas';
import { useData } from '../hooks/useData';
import { toast } from '../stores/ui';
import { radii, spacing } from '../theme/tokens';

export default function ManageAreas() {
  const data = useData(() => ({ areas: listAreas(true), counts: countGoalsByArea() }));
  if (!data) return null;
  const active = data.areas.filter((a) => !a.archived_at);
  const archived = data.areas.filter((a) => a.archived_at);

  const move = (i: number, dir: -1 | 1) => {
    const ids = active.map((a) => a.id);
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    reorderAreas(ids);
  };

  const confirmDelete = (id: string, name: string) =>
    Alert.alert(`Delete “${name}”?`, 'Goals, notes and events in this area are kept but become unassigned.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteArea(id);
          toast('Area deleted', 'info');
        },
      },
    ]);

  const row = (a: (typeof data.areas)[number], i: number, isArchived: boolean) => (
    <Card key={a.id} padded={false} style={{ marginBottom: spacing.sm }}>
      <View style={styles.row}>
        <Illustration cover={a.cover} tint="#6B727D" style={styles.thumb} />
        <View style={{ flex: 1 }}>
          <Txt variant="bodyMedium" numberOfLines={1} onPress={() => router.push(`/area/${a.id}`)}>
            {a.name}
          </Txt>
          <Txt variant="caption" tone="muted">
            {data.counts[a.id] ?? 0} goals
          </Txt>
        </View>
        {!isArchived ? (
          <>
            <IconButton icon="chevron-up" label={`Move ${a.name} up`} size={32} tone="clear" onPress={() => move(i, -1)} />
            <IconButton icon="chevron-down" label={`Move ${a.name} down`} size={32} tone="clear" onPress={() => move(i, 1)} />
            <IconButton icon="archive-outline" label={`Archive ${a.name}`} size={32} tone="clear" onPress={() => setAreaArchived(a.id, true)} />
          </>
        ) : (
          <IconButton icon="arrow-undo-outline" label={`Restore ${a.name}`} size={32} tone="clear" onPress={() => setAreaArchived(a.id, false)} />
        )}
        <IconButton icon="trash-outline" label={`Delete ${a.name}`} size={32} tone="clear" onPress={() => confirmDelete(a.id, a.name)} />
      </View>
    </Card>
  );

  return (
    <Screen>
      <ScreenHeader title="Life Areas" right={<IconButton icon="add" label="New area" tone="accent" onPress={() => router.push('/area/new')} />} />
      {active.length === 0 ? (
        <EmptyState title="No Life Areas" message="Areas group your goals: health, career, creativity — anything." action="Create one" onAction={() => router.push('/area/new')} />
      ) : (
        active.map((a, i) => row(a, i, false))
      )}
      {archived.length ? (
        <>
          <SectionHeader title="Archived" />
          {archived.map((a, i) => row(a, i, true))}
        </>
      ) : null}
      <Button title="New Life Area" icon="add" variant="secondary" onPress={() => router.push('/area/new')} style={{ marginTop: spacing.lg }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm },
  thumb: { width: 56, height: 42, borderRadius: radii.sm },
});
