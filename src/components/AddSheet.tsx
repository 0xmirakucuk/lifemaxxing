import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { createNote } from '../db/repos/notes';
import { useTheme } from '../theme/ThemeProvider';
import { areaTint, radii, spacing } from '../theme/tokens';
import { Group, Icon, Pressy, Sheet, Txt, type IconName } from './ui';

type Option = { key: string; title: string; detail: string; icon: IconName; hue: string; go: () => void };

/** Glass bottom sheet to pick what to add (DESIGN.md §8.3). Opened by Home's "+" in the top bar. */
export function AddSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { c, coral, scheme } = useTheme();

  const options: Option[] = [
    { key: 'goal', title: 'Goal or habit', detail: 'Something to do regularly', icon: 'flag-outline', hue: '#A78BFA', go: () => router.push('/goal/new') },
    { key: 'event', title: 'Event', detail: 'A plan or focus session on your calendar', icon: 'calendar-clear-outline', hue: '#7FB4E8', go: () => router.push('/event/new') },
    {
      key: 'note',
      title: 'Note',
      detail: 'A thought, a journal entry, a list',
      icon: 'book-outline',
      hue: '#F4AE79',
      go: () => {
        const n = createNote({});
        router.push({ pathname: '/note/[id]', params: { id: n.id, fresh: '1' } });
      },
    },
    { key: 'area', title: 'Life Area', detail: 'A part of your life to grow', icon: 'sparkles-outline', hue: '#7FD1AE', go: () => router.push('/area/new') },
  ];

  return (
    <>
      <Sheet visible={visible} onClose={onClose} title="Add">
        {coral ? (
          // Coral Stack: a 2×2 grid of tinted tiles, each in its own hue.
          <View style={styles.grid}>
            {options.map((o) => (
              <Pressy
                key={o.key}
                scaleTo={0.97}
                accessibilityRole="button"
                accessibilityLabel={o.title}
                accessibilityHint={o.detail}
                onPress={() => {
                  onClose();
                  o.go();
                }}
                style={[styles.tile, { backgroundColor: areaTint(o.hue, scheme) }]}
              >
                <Icon name={o.icon} size={24} color={c.text} />
                <View>
                  <Txt variant="heading">{o.title}</Txt>
                  <Txt variant="caption" tone="muted" numberOfLines={2}>
                    {o.detail}
                  </Txt>
                </View>
              </Pressy>
            ))}
          </View>
        ) : (
        <Group inset={24 + spacing.md}>
          {options.map((o) => (
            <Pressy
              key={o.key}
              scaleTo={0.99}
              accessibilityRole="button"
              accessibilityLabel={o.title}
              onPress={() => {
                onClose();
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
        )}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: { flexBasis: '48%', flexGrow: 1, minHeight: 120, borderRadius: radii.xl - spacing.sm, borderCurve: 'continuous', padding: spacing.lg, justifyContent: 'space-between', gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, minHeight: 56 },
});
