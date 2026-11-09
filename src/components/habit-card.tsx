import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Motion, Pillars, Radii, Spacing, concentric } from '@/constants/theme';
import type { Habit } from '@/data/habits';
import { useTheme } from '@/hooks/use-theme';

const CARD_RADIUS = Radii.lg;
const CARD_PADDING = 14;
const ICON_RADIUS = concentric(CARD_RADIUS, CARD_PADDING);

type HabitCardProps = {
  habit: Habit;
  onToggle: (id: string) => void;
};

/**
 * İçerik katmanı elemanı — kasıtlı olarak cam DEĞİL. Opak `surface` üzerinde canlı pillar rengi taşır;
 * kaydırıldığında üstteki cam header ve tab bar bu rengi kırar.
 * İkon kutusunun köşesi kartla eş merkezli: CARD_RADIUS − CARD_PADDING.
 */
export function HabitCard({ habit, onToggle }: HabitCardProps) {
  const theme = useTheme();
  const pillar = Pillars[habit.pillar];

  return (
    <Animated.View layout={LinearTransition.springify().damping(Motion.morph.damping)}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: habit.done }}
        accessibilityLabel={habit.title}
        onPress={() => onToggle(habit.id)}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: theme.surface,
            borderColor: theme.surfaceStroke,
            opacity: pressed ? 0.85 : 1,
          },
        ]}>
        <View
          style={[
            styles.icon,
            {
              backgroundColor: habit.done ? pillar.color : `${pillar.color}26`,
            },
          ]}>
          <SymbolView name={habit.icon} size={22} tintColor={habit.done ? '#FFFFFF' : pillar.color} />
        </View>

        <View style={styles.text}>
          <ThemedText
            type="headline"
            themeColor={habit.done ? 'textSecondary' : 'text'}
            style={habit.done && styles.doneTitle}>
            {habit.title}
          </ThemedText>
          <ThemedText type="callout" themeColor="textSecondary">
            {pillar.label} · {habit.detail}
          </ThemedText>
        </View>

        <View
          style={[
            styles.check,
            habit.done
              ? { backgroundColor: pillar.color, borderColor: pillar.color }
              : { borderColor: theme.track },
          ]}>
          {habit.done ? (
            <SymbolView
              name={{ ios: 'checkmark', android: 'check', web: 'check' }}
              size={14}
              weight="bold"
              tintColor="#FFFFFF"
            />
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: CARD_PADDING,
    borderRadius: CARD_RADIUS,
    borderCurve: 'continuous',
    borderWidth: StyleSheet.hairlineWidth,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: ICON_RADIUS,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  doneTitle: {
    textDecorationLine: 'line-through',
  },
  check: {
    width: 28,
    height: 28,
    borderRadius: Radii.capsule,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
