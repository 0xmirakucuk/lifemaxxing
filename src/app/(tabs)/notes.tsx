import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Card, Chip, ChipRow, EmptyState, Field, Icon, IconButton, Pressy, Screen, Sheet, Txt } from '../../components/ui';
import { listAreas } from '../../db/repos/areas';
import { listTags } from '../../db/repos/goals';
import { createNote, listNotes, noteCategories } from '../../db/repos/notes';
import { formatKey, toDateKey } from '../../domain/dates';
import { NOTE_TEMPLATES } from '../../features/noteTemplates';
import { useData, useToday } from '../../hooks/useData';
import { useTheme } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/tokens';

export default function Notes() {
  const { c } = useTheme();
  const today = useToday();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [tagId, setTagId] = useState<string | null>(null);
  const [areaId, setAreaId] = useState<string | null>(null);
  const [picker, setPicker] = useState(false);

  const data = useData(
    () => ({
      notes: listNotes({ search: query, category: category ?? undefined, tagId: tagId ?? undefined, areaId: areaId ?? undefined }),
      categories: noteCategories(),
      tags: listTags(),
      areas: listAreas(),
    }),
    [query, category, tagId, areaId],
  );
  if (!data) return null;
  const areaById = new Map(data.areas.map((a) => [a.id, a]));

  const create = (tplKey?: string) => {
    const t = NOTE_TEMPLATES.find((x) => x.key === tplKey);
    const n = createNote(t ? { title: t.title(formatKey(today, 'long')), body: t.body, category: t.category, template: t.key } : {});
    setPicker(false);
    router.push({ pathname: '/note/[id]', params: { id: n.id, fresh: '1' } });
  };

  const filtering = !!(query || category || tagId || areaId);

  return (
    <Screen>
      <View style={styles.head}>
        <Txt variant="display" style={{ flex: 1 }} accessibilityRole="header">
          Notes
        </Txt>
        <IconButton icon="add" label="New note" tone="accent" onPress={() => setPicker(true)} />
      </View>
      <Field placeholder="Search notes" value={query} onChangeText={setQuery} clearButtonMode="while-editing" returnKeyType="search" />
      {data.categories.length || data.areas.length ? (
        <View style={{ marginBottom: spacing.sm }}>
          <ChipRow>
            {data.categories.map((cat) => (
              <Chip key={cat} label={cat} selected={category === cat} onPress={() => setCategory(category === cat ? null : cat)} />
            ))}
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

      {!filtering ? (
        <>
          <Txt variant="label" tone="muted" style={{ marginTop: spacing.sm, marginBottom: spacing.sm }}>
            Start from a template
          </Txt>
          <ChipRow>
            {NOTE_TEMPLATES.map((t) => (
              <Pressy key={t.key} onPress={() => create(t.key)} accessibilityRole="button" accessibilityLabel={`New ${t.name}`} style={[styles.tpl, { backgroundColor: c.surface, borderColor: c.border }]}>
                <Icon name={t.icon} size={20} color={c.accent} />
                <Txt variant="caption" style={{ fontFamily: 'Inter_500Medium' }}>
                  {t.name}
                </Txt>
              </Pressy>
            ))}
          </ChipRow>
        </>
      ) : null}

      <Txt variant="title" style={{ marginTop: spacing.xl, marginBottom: spacing.md }}>
        {filtering ? `${data.notes.length} result${data.notes.length === 1 ? '' : 's'}` : 'Recent'}
      </Txt>
      {data.notes.length === 0 ? (
        <EmptyState
          icon="book-outline"
          title={filtering ? 'No matching notes' : 'Your private notebook'}
          message={filtering ? 'Try another search or filter.' : 'Journal, reflect, plan. Everything stays on your device and syncs privately.'}
          action={filtering ? undefined : 'Write a note'}
          onAction={() => create()}
        />
      ) : (
        data.notes.map((n) => {
          const area = n.area_id ? areaById.get(n.area_id) : null;
          return (
            <Card key={n.id} onPress={() => router.push(`/note/${n.id}`)} style={{ marginBottom: spacing.sm }} accessibilityLabel={n.title || 'Untitled note'}>
              <View style={styles.noteHead}>
                {n.pinned ? <Icon name="pin" size={14} color={c.peach} /> : null}
                <Txt variant="heading" numberOfLines={1} style={{ flex: 1 }}>
                  {n.title || 'Untitled'}
                </Txt>
                <Txt variant="caption" tone="muted">
                  {formatKey(toDateKey(n.updated_at))}
                </Txt>
              </View>
              <Txt tone="muted" numberOfLines={2} style={{ marginTop: 2 }}>
                {n.body.replace(/^#+\s/gm, '').replace(/[*>\[\]]/g, '').replace(/\n+/g, ' ').trim() || 'Empty note'}
              </Txt>
              {area || n.category ? (
                <Txt variant="caption" style={{ marginTop: spacing.xs, color: area?.color ?? c.textMuted }}>
                  {[area?.name, n.category].filter(Boolean).join(' · ')}
                </Txt>
              ) : null}
            </Card>
          );
        })
      )}

      <Sheet visible={picker} onClose={() => setPicker(false)} title="New note">
        <Pressy onPress={() => create()} style={[styles.row, { borderColor: c.border }]} accessibilityRole="button" accessibilityLabel="Blank note">
          <Icon name="document-outline" color={c.accent} />
          <Txt variant="bodyMedium">Blank note</Txt>
        </Pressy>
        {NOTE_TEMPLATES.map((t) => (
          <Pressy key={t.key} onPress={() => create(t.key)} style={[styles.row, { borderColor: c.border }]} accessibilityRole="button" accessibilityLabel={t.name}>
            <Icon name={t.icon} color={c.accent} />
            <Txt variant="bodyMedium">{t.name}</Txt>
          </Pressy>
        ))}
        <View style={{ height: spacing.lg }} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  tpl: { width: 116, padding: spacing.md, borderRadius: radii.md, borderWidth: 1, gap: spacing.sm },
  noteHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg, borderBottomWidth: StyleSheet.hairlineWidth },
});
