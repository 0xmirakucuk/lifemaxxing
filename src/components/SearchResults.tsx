import { StyleSheet, View } from 'react-native';
import { listAreas } from '../db/repos/areas';
import { listGoals } from '../db/repos/goals';
import { listNotes } from '../db/repos/notes';
import { useData } from '../hooks/useData';
import { useTheme } from '../theme/ThemeProvider';
import { radii, spacing } from '../theme/tokens';
import { EmptyState, Group, Icon, Pressy, SectionHeader, Txt, type IconName } from './ui';

type Hit = { id: string; title: string; detail?: string; icon: IconName; href: string };

const SHORTCUTS: { label: string; icon: IconName; href: string }[] = [
  { label: 'Analytics', icon: 'stats-chart', href: '/analytics' },
  { label: 'Achievements', icon: 'trophy', href: '/achievements' },
  { label: 'Life Areas', icon: 'sparkles', href: '/areas' },
  { label: 'Settings', icon: 'settings', href: '/settings' },
];

/**
 * Content of the expanded search in the top bar: shortcuts while the query is
 * empty, then one search across goals, notes and life areas.
 */
export function SearchResults({ query, onOpen, onClear }: { query: string; onOpen: (href: string) => void; onClear: () => void }) {
  const q = query.trim().toLowerCase();
  const results = useData(() => {
    if (!q) return null;
    const match = (s?: string | null) => !!s && s.toLowerCase().includes(q);
    const goals: Hit[] = listGoals()
      .filter((g) => match(g.title) || match(g.description))
      .slice(0, 20)
      .map((g) => ({ id: g.id, title: g.title, detail: g.description ?? undefined, icon: 'flag-outline', href: `/goal/${g.id}` }));
    const notes: Hit[] = listNotes({ search: query })
      .slice(0, 20)
      .map((n) => ({ id: n.id, title: n.title || 'Untitled note', detail: n.body?.split('\n').find((l) => l.trim())?.slice(0, 80), icon: 'book-outline', href: `/note/${n.id}` }));
    const areas: Hit[] = listAreas()
      .filter((a) => match(a.name) || match(a.description))
      .map((a) => ({ id: a.id, title: a.name, detail: a.description ?? undefined, icon: (a.icon as IconName) ?? 'sparkles-outline', href: `/area/${a.id}` }));
    return { goals, notes, areas };
  }, [q]);

  if (!results) return <Shortcuts onOpen={onOpen} />;
  if (!results.goals.length && !results.notes.length && !results.areas.length) {
    return (
      <EmptyState
        icon="search"
        title="No results"
        message={`Nothing matches “${query.trim()}”. Check the spelling or try a shorter word.`}
        action="Clear search"
        onAction={onClear}
      />
    );
  }
  return (
    <>
      <Section title="Goals" hits={results.goals} onOpen={onOpen} />
      <Section title="Notes" hits={results.notes} onOpen={onOpen} />
      <Section title="Life Areas" hits={results.areas} onOpen={onOpen} />
    </>
  );
}

function Shortcuts({ onOpen }: { onOpen: (href: string) => void }) {
  const { c } = useTheme();
  return (
    <View style={styles.tiles}>
      {SHORTCUTS.map((s) => (
        <Pressy key={s.href} onPress={() => onOpen(s.href)} scaleTo={0.94} accessibilityRole="button" accessibilityLabel={s.label} style={[styles.tile, { backgroundColor: c.surface }]}>
          <Icon name={s.icon} size={24} color={c.text} />
          <Txt variant="caption" tone="muted" numberOfLines={1}>
            {s.label}
          </Txt>
        </Pressy>
      ))}
    </View>
  );
}

function Section({ title, hits, onOpen }: { title: string; hits: Hit[]; onOpen: (href: string) => void }) {
  const { c } = useTheme();
  if (!hits.length) return null;
  return (
    <>
      <SectionHeader title={title} />
      <Group inset={22 + spacing.md}>
        {hits.map((h) => (
          <Pressy key={h.id} onPress={() => onOpen(h.href)} scaleTo={0.99} accessibilityRole="button" accessibilityLabel={h.title} style={styles.row}>
            <Icon name={h.icon} size={22} color={c.textMuted} />
            <View style={{ flex: 1 }}>
              <Txt variant="bodyMedium" numberOfLines={1}>
                {h.title}
              </Txt>
              {h.detail ? (
                <Txt variant="caption" tone="muted" numberOfLines={1}>
                  {h.detail}
                </Txt>
              ) : null}
            </View>
            <Icon name="chevron-forward" size={16} color={c.textFaint} />
          </Pressy>
        ))}
      </Group>
    </>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', gap: spacing.sm },
  tile: { flex: 1, aspectRatio: 1, borderRadius: radii.lg, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, padding: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, minHeight: 56 },
});
