import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { createNote } from '../db/repos/notes';
import { haptic } from '../services/haptics';
import { useTheme } from '../theme/ThemeProvider';
import { spacing } from '../theme/tokens';
import { useTabBarInset } from './FloatingTabBar';
import { GlassSurface } from './glass/GlassSurface';
import { Group, Icon, Pressy, Sheet, Txt, type IconName } from './ui';

const FAB = 56;

type Option = { key: string; title: string; detail: string; icon: IconName; go: () => void };

/**
 * The screen's single tinted glass element (DESIGN.md §5.1). Opens a glass
 * bottom sheet to pick what to add, instead of a menu (DESIGN.md §8.3).
 */
export function AddFab() {
  const { c } = useTheme();
  const tabInset = useTabBarInset();
  const [open, setOpen] = useState(false);

  const options: Option[] = [
    { key: 'goal', title: 'Goal or habit', detail: 'Something to do regularly', icon: 'flag-outline', go: () => router.push('/goal/new') },
    { key: 'event', title: 'Event', detail: 'A plan or focus session on your calendar', icon: 'calendar-clear-outline', go: () => router.push('/event/new') },
    {
      key: 'note',
      title: 'Note',
      detail: 'A thought, a journal entry, a list',
      icon: 'book-outline',
      go: () => {
        const n = createNote({});
        router.push({ pathname: '/note/[id]', params: { id: n.id, fresh: '1' } });
      },
    },
    { key: 'area', title: 'Life Area', detail: 'A part of your life to grow', icon: 'sparkles-outline', go: () => router.push('/area/new') },
  ];

  return (
    <>
      <View pointerEvents="box-none" style={[styles.anchor, { bottom: (tabInset || spacing.xl) + spacing.sm }]}>
        <Pressy
          onPress={() => {
            haptic.tap();
            setOpen(true);
          }}
          scaleTo={0.94}
          accessibilityRole="button"
          accessibilityLabel="Add"
          accessibilityHint="Choose a goal, event, note or life area to add"
        >
          <GlassSurface interactive tint={c.accent} radius={FAB / 2} style={styles.fab}>
            <Icon name="add" size={28} color={c.onAccent} />
          </GlassSurface>
        </Pressy>
      </View>

      <Sheet visible={open} onClose={() => setOpen(false)} title="Add">
        <Group inset={24 + spacing.md}>
          {options.map((o) => (
            <Pressy
              key={o.key}
              scaleTo={0.99}
              accessibilityRole="button"
              accessibilityLabel={o.title}
              onPress={() => {
                setOpen(false);
                o.go();
              }}
              style={styles.row}
            >
              <Icon name={o.icon} size={22} color={c.textMuted} />
              <View style={{ flex: 1 }}>
                <Txt variant="bodyMedium">{o.title}</Txt>
                <Txt variant="caption" tone="muted">
                  {o.detail}
                </Txt>
              </View>
              <Icon name="chevron-forward" size={16} color={c.textFaint} />
            </Pressy>
          ))}
        </Group>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  anchor: { position: 'absolute', right: spacing.lg },
  fab: { width: FAB, height: FAB, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, minHeight: 56 },
});
