import { goBack } from '../../services/nav';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View, type TextInputSelectionChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Markdown, toggleChecklistLine } from '../../components/Markdown';
import { Button, Chip, ChipRow, EmptyState, Field, IconButton, Pressy, Screen, ScreenHeader, Segmented, Sheet, Txt } from '../../components/ui';
import { listAreas } from '../../db/repos/areas';
import { createTag, listGoals, listTags } from '../../db/repos/goals';
import { deleteNote, getNote, saveNote, setNoteTags, tagsForNote } from '../../db/repos/notes';
import { toast } from '../../stores/ui';
import { useTheme } from '../../theme/ThemeProvider';
import { coralFontFamily, radii, spacing } from '../../theme/tokens';

type Mode = 'write' | 'read';

/** Markdown note editor with a formatting toolbar and automatic saving. */
export default function NoteEditor() {
  const { id, fresh } = useLocalSearchParams<{ id: string; fresh?: string }>();
  const { c, coral } = useTheme();
  const insets = useSafeAreaInsets();
  const initial = getNote(id);
  const [title, setTitle] = useState(initial?.title ?? '');
  const [body, setBody] = useState(initial?.body ?? '');
  const [mode, setMode] = useState<Mode>(initial && initial.body.trim() && !fresh ? 'read' : 'write');
  const [saved, setSaved] = useState(true);
  const [details, setDetails] = useState(false);
  const selection = useRef({ start: 0, end: 0 });
  const bodyRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [forcedSel, setForcedSel] = useState<{ start: number; end: number } | undefined>(undefined);
  const latest = useRef({ title, body });
  latest.current = { title, body };

  const flush = useCallback(() => {
    if (!getNote(id)) return;
    saveNote(id, { title: latest.current.title.trim(), body: latest.current.body });
    setSaved(true);
  }, [id]);

  // Debounced autosave.
  useEffect(() => {
    if (!initial) return;
    if (title === initial.title && body === initial.body && saved) return;
    setSaved(false);
    const h = setTimeout(flush, 700);
    return () => clearTimeout(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, body]);

  // Save on leave; drop untouched empty notes.
  useEffect(
    () => () => {
      const n = getNote(id);
      if (!n) return;
      const { title: t, body: b } = latest.current;
      if (!t.trim() && !b.trim() && !n.goal_id && !n.area_id) deleteNote(id);
      else saveNote(id, { title: t.trim(), body: b });
    },
    [id],
  );

  if (!initial) {
    return (
      <Screen>
        <ScreenHeader />
        <EmptyState title="Note not found" message="It may have been deleted." />
      </Screen>
    );
  }

  const insert = (prefix: string, suffix = '', linePrefix = false) => {
    const { start, end } = selection.current;
    let next: string;
    let cursor: number;
    if (linePrefix) {
      const lineStart = body.lastIndexOf('\n', start - 1) + 1;
      const nl = body.indexOf('\n', start);
      const lineEnd = nl === -1 ? body.length : nl;
      const line = body.slice(lineStart, lineEnd);
      const isList = /^(- |\d+\. |> )/.test(prefix);
      if (isList && line.trim() === prefix.trim()) {
        // Already an empty item of this kind: just place the cursor in it.
        next = body;
        cursor = lineEnd;
      } else if (line.trim() === '') {
        // Empty line: turn it into the block.
        next = body.slice(0, lineStart) + prefix + body.slice(lineEnd);
        cursor = lineStart + prefix.length;
      } else if (isList) {
        // Non-empty line: start a new item on the next line.
        next = body.slice(0, lineEnd) + '\n' + prefix + body.slice(lineEnd);
        cursor = lineEnd + 1 + prefix.length;
      } else if (line.startsWith(prefix)) {
        // Toggle off (e.g. heading).
        next = body.slice(0, lineStart) + line.slice(prefix.length) + body.slice(lineEnd);
        cursor = Math.max(lineStart, start - prefix.length);
      } else {
        next = body.slice(0, lineStart) + prefix + body.slice(lineStart);
        cursor = start + prefix.length;
      }
    } else {
      const sel = body.slice(start, end);
      next = body.slice(0, start) + prefix + sel + suffix + body.slice(end);
      cursor = start + prefix.length + sel.length + (sel ? suffix.length : 0);
    }
    setBody(next);
    selection.current = { start: cursor, end: cursor };
    setForcedSel({ start: cursor, end: cursor });
    requestAnimationFrame(() => bodyRef.current?.focus());
  };

  const tools: { label: string; a11y: string; run: () => void }[] = [
    { label: 'H', a11y: 'Heading', run: () => insert('## ', '', true) },
    { label: 'B', a11y: 'Bold', run: () => insert('**', '**') },
    { label: 'I', a11y: 'Italic', run: () => insert('*', '*') },
    { label: '•', a11y: 'Bullet list', run: () => insert('- ', '', true) },
    { label: '1.', a11y: 'Numbered list', run: () => insert('1. ', '', true) },
    { label: '☐', a11y: 'Checklist item', run: () => insert('- [ ] ', '', true) },
    { label: '❝', a11y: 'Quote', run: () => insert('> ', '', true) },
    { label: '🔗', a11y: 'Link', run: () => insert('[', '](https://)') },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ paddingTop: insets.top + spacing.sm, paddingHorizontal: spacing.xl }}>
          <ScreenHeader
            onBack={() => {
              flush();
              goBack();
            }}
            subtitle={saved ? 'Saved on this device' : 'Saving…'}
            right={
              <>
                <IconButton icon={initial.pinned ? 'pin' : 'pin-outline'} label={initial.pinned ? 'Unpin' : 'Pin'} onPress={() => saveNote(id, { pinned: !getNote(id)?.pinned })} />
                <IconButton icon="options-outline" label="Note details" onPress={() => setDetails(true)} />
              </>
            }
          />
          <Segmented<Mode>
            options={[
              { value: 'write', label: 'Write' },
              { value: 'read', label: 'Preview' },
            ]}
            value={mode}
            onChange={(m) => {
              flush();
              setMode(m);
            }}
          />
        </View>
        <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingBottom: spacing.xxxl }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Title"
            placeholderTextColor={c.textFaint}
            style={[styles.title, { color: c.text }, coral && { fontFamily: coralFontFamily('700'), fontWeight: undefined }]}
            accessibilityLabel="Note title"
            multiline
            maxLength={200}
          />
          {mode === 'write' ? (
            <TextInput
              ref={bodyRef}
              value={body}
              selection={forcedSel}
              onChangeText={setBody}
              onSelectionChange={(e: TextInputSelectionChangeEvent) => {
                selection.current = e.nativeEvent.selection;
                if (forcedSel) setForcedSel(undefined);
              }}
              placeholder="Start writing… Use the toolbar for headings, lists and checklists."
              placeholderTextColor={c.textFaint}
              multiline
              scrollEnabled={false}
              textAlignVertical="top"
              style={[styles.body, { color: c.text }, coral && { fontFamily: coralFontFamily('400'), fontWeight: undefined }]}
              accessibilityLabel="Note body"
              autoFocus={!initial.body || !!fresh}
            />
          ) : (
            <Markdown source={body} onToggle={(line) => setBody(toggleChecklistLine(body, line))} />
          )}
        </ScrollView>
        {mode === 'write' ? (
          <View style={[styles.toolbar, { backgroundColor: c.surface, borderColor: c.border, paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" contentContainerStyle={{ gap: spacing.xs, paddingHorizontal: spacing.md }}>
              {tools.map((t) => (
                <Pressy key={t.a11y} onPress={t.run} accessibilityRole="button" accessibilityLabel={t.a11y} style={[styles.tool, { backgroundColor: c.surfaceAlt }]}>
                  <Txt variant="bodyMedium" style={t.label === 'I' ? { fontStyle: 'italic' } : t.label === 'B' ? { fontWeight: '600' } : undefined}>
                    {t.label}
                  </Txt>
                </Pressy>
              ))}
            </ScrollView>
          </View>
        ) : null}
      </KeyboardAvoidingView>
      <NoteDetails id={id} visible={details} onClose={() => setDetails(false)} />
    </View>
  );
}

function NoteDetails({ id, visible, onClose }: { id: string; visible: boolean; onClose: () => void }) {
  const note = getNote(id);
  const [tags, setTags] = useState(listTags());
  const [selectedTags, setSelectedTags] = useState(tagsForNote(id).map((t) => t.id));
  const [newTag, setNewTag] = useState('');
  const [category, setCategory] = useState(note?.category ?? '');
  const areas = listAreas();
  const goals = listGoals();
  const [areaId, setAreaId] = useState(note?.area_id ?? null);
  const [goalId, setGoalId] = useState(note?.goal_id ?? null);
  if (!note) return null;

  const close = () => {
    saveNote(id, { area_id: areaId, goal_id: goalId, category: category.trim() || null });
    setNoteTags(id, selectedTags);
    onClose();
  };

  return (
    <Sheet visible={visible} onClose={close} title="Organize">
      <Field label="Category" value={category} onChangeText={setCategory} placeholder="e.g. Journal, Study, Ideas" />
      <Txt variant="label" tone="muted" style={{ marginBottom: spacing.sm }}>
        Life Area
      </Txt>
      <View style={{ marginBottom: spacing.lg }}>
        <ChipRow>
          <Chip label="None" selected={!areaId} onPress={() => setAreaId(null)} />
          {areas.map((a) => (
            <Chip key={a.id} label={a.name} color={a.color} selected={areaId === a.id} onPress={() => setAreaId(a.id)} />
          ))}
        </ChipRow>
      </View>
      <Txt variant="label" tone="muted" style={{ marginBottom: spacing.sm }}>
        Goal
      </Txt>
      <View style={{ marginBottom: spacing.lg }}>
        <ChipRow>
          <Chip label="None" selected={!goalId} onPress={() => setGoalId(null)} />
          {goals.map((g) => (
            <Chip key={g.id} label={g.title} selected={goalId === g.id} onPress={() => setGoalId(g.id)} />
          ))}
        </ChipRow>
      </View>
      <Txt variant="label" tone="muted" style={{ marginBottom: spacing.sm }}>
        Tags
      </Txt>
      <ChipRow wrap>
        {tags.map((t) => {
          const on = selectedTags.includes(t.id);
          return <Chip key={t.id} label={`#${t.name}`} selected={on} onPress={() => setSelectedTags(on ? selectedTags.filter((x) => x !== t.id) : [...selectedTags, t.id])} />;
        })}
      </ChipRow>
      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Field placeholder="New tag" value={newTag} onChangeText={setNewTag} autoCapitalize="none" />
        </View>
        <Button
          title="Add"
          small
          variant="secondary"
          style={{ marginTop: 6 }}
          onPress={() => {
            if (!newTag.trim()) return;
            const t = createTag(newTag);
            setTags(listTags());
            setSelectedTags([...new Set([...selectedTags, t.id])]);
            setNewTag('');
          }}
        />
      </View>
      <Button title="Done" onPress={close} style={{ marginTop: spacing.md }} />
      <Button
        title="Delete note"
        variant="danger"
        style={{ marginTop: spacing.md, marginBottom: spacing.lg }}
        onPress={() =>
          Alert.alert('Delete this note?', 'This can’t be undone.', [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Delete',
              style: 'destructive',
              onPress: () => {
                deleteNote(id);
                onClose();
                toast('Note deleted', 'info');
                goBack();
              },
            },
          ])
        }
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  title: { fontWeight: '700', fontSize: 28, lineHeight: 34, marginBottom: spacing.md, padding: 0 },
  body: { fontWeight: '400', fontSize: 16, lineHeight: 25, minHeight: 300, padding: 0 },
  toolbar: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.sm },
  tool: { minWidth: 42, height: 38, borderRadius: radii.sm, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.sm },
});
