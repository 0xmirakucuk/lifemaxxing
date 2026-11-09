import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { EmptyState, Field, Group, Icon, Pressy, Screen, ScreenHeader, SectionHeader, Txt, type IconName } from '../components/ui';
import { listAreas } from '../db/repos/areas';
import { listGoals } from '../db/repos/goals';
import { listNotes } from '../db/repos/notes';
import { useData } from '../hooks/useData';
import { useTheme } from '../theme/ThemeProvider';
import { spacing } from '../theme/tokens';

type Hit = { id: string; title: string; detail?: string; icon: IconName; href: string };

/** One search across goals, notes and life areas (opened from the top bar). */
export default function Search() {
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();

  const results = useData(() => {
    if (!query) return null;
    const match = (s?: string | null) => !!s && s.toLowerCase().includes(query);
    const goals: Hit[] = listGoals()
      .filter((g) => match(g.title) || match(g.description))
      .slice(0, 20)
      .map((g) => ({ id: g.id, title: g.title, detail: g.description ?? undefined, icon: 'flag-outline', href: `/goal/${g.id}` }));
    const notes: Hit[] = listNotes({ search: q })
      .slice(0, 20)
      .map((n) => ({ id: n.id, title: n.title || 'Untitled note', detail: n.body?.split('\n').find((l) => l.trim())?.slice(0, 80), icon: 'book-outline', href: `/note/${n.id}` }));
    const areas: Hit[] = listAreas()
      .filter((a) => match(a.name) || match(a.description))
      .map((a) => ({ id: a.id, title: a.name, detail: a.description ?? undefined, icon: (a.icon as IconName) ?? 'sparkles-outline', href: `/area/${a.id}` }));
    return { goals, notes, areas };
  }, [query]);

  const empty = results && !results.goals.length && !results.notes.length && !results.areas.length;

  return (
    <Screen keyboard>
      <ScreenHeader title="Search" />
      <Field value={q} onChangeText={setQ} placeholder="Goals, notes, life areas" autoFocus autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing" />
      {empty ? (
        <EmptyState
          icon="search"
          title="No results"
          message={`Nothing matches “${q.trim()}”. Check the spelling or try a shorter word.`}
          action="Clear search"
          onAction={() => setQ('')}
        />
      ) : null}
      {results ? (
        <>
          <Section title="Goals" hits={results.goals} />
          <Section title="Notes" hits={results.notes} />
          <Section title="Life Areas" hits={results.areas} />
        </>
      ) : null}
    </Screen>
  );
}

function Section({ title, hits }: { title: string; hits: Hit[] }) {
  const { c } = useTheme();
  if (!hits.length) return null;
  return (
    <>
      <SectionHeader title={title} />
      <Group inset={22 + spacing.md}>
        {hits.map((h) => (
          <Pressy key={h.id} onPress={() => router.push(h.href as never)} scaleTo={0.99} accessibilityRole="button" accessibilityLabel={h.title} style={styles.row}>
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
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, minHeight: 56 },
});
