import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Swipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { haptic } from '../services/haptics';
import { useTheme } from '../theme/ThemeProvider';
import { radii, spacing } from '../theme/tokens';
import { Icon, type IconName, Pressy, Txt } from './ui';

const ACTION_W = 76;

// Only one row stays open at a time.
let openRow: SwipeableMethods | null = null;
let lastSwipeAt = 0;
const markSwipe = () => {
  lastSwipeAt = Date.now();
};

/**
 * Call at the start of a tap handler inside a swipeable row. Returns true if
 * the tap should be ignored: it ended a swipe, or it closes an open row.
 */
export function consumeSwipeTap(): boolean {
  if (Date.now() - lastSwipeAt < 400) return true;
  if (openRow) {
    openRow.close();
    openRow = null;
    return true;
  }
  return false;
}

export interface SwipeAction {
  key: string;
  label: string;
  icon: IconName;
  tone: 'neutral' | 'warn' | 'danger';
  onPress: () => void;
}

function Action({ a, index, count, progress }: { a: SwipeAction; index: number; count: number; progress: SharedValue<number> }) {
  const { c } = useTheme();
  const bg = { neutral: c.surfaceAlt, warn: c.peach, danger: c.danger }[a.tone];
  const fg = a.tone === 'neutral' ? c.text : '#FFFFFF';
  // Slide in from the right, staggered.
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: interpolate(progress.value, [0, 1], [(count - index) * ACTION_W * 0.6, 0], 'clamp') }],
    opacity: interpolate(progress.value, [0, 0.4, 1], [0, 0.6, 1], 'clamp'),
  }));
  return (
    <Animated.View style={[{ width: ACTION_W }, style]}>
      <Pressy
        onPress={a.onPress}
        accessibilityRole="button"
        accessibilityLabel={a.label}
        style={[styles.action, { backgroundColor: bg }]}
      >
        <Icon name={a.icon} size={22} color={fg} />
        <Txt variant="caption" style={{ color: fg, fontFamily: 'Inter_600SemiBold', fontSize: 12 }} numberOfLines={1}>
          {a.label}
        </Txt>
      </Pressy>
    </Animated.View>
  );
}

/**
 * Swipe a row left to reveal quick actions. Screen readers get the same
 * actions through the accessibilityActions on the row.
 */
export function SwipeableGoalRow({ children, actions, label, onOpen }: { children: React.ReactNode; actions: SwipeAction[]; label: string; onOpen?: () => void }) {
  const ref = useRef<SwipeableMethods>(null);
  const run = (a: SwipeAction) => {
    ref.current?.close();
    // Let the row finish closing before the action can remove it.
    setTimeout(a.onPress, 220);
  };
  return (
    <View
      style={styles.wrap}
      accessible={false}
      accessibilityActions={actions.map((a) => ({ name: a.key, label: `${a.label} ${label}` }))}
      onAccessibilityAction={(e) => {
        const a = actions.find((x) => x.key === e.nativeEvent.actionName);
        if (a) a.onPress();
      }}
    >
      <Swipeable
        ref={ref}
        friction={1.6}
        rightThreshold={ACTION_W / 2}
        overshootRight={false}
        dragOffsetFromRight={-12}
        onSwipeableOpenStartDrag={markSwipe}
        onSwipeableCloseStartDrag={markSwipe}
        onSwipeableWillClose={markSwipe}
        onSwipeableWillOpen={() => {
          markSwipe();
          if (openRow && openRow !== ref.current) openRow.close();
          openRow = ref.current;
          haptic.tap();
          onOpen?.();
        }}
        onSwipeableClose={() => {
          if (openRow === ref.current) openRow = null;
        }}
        renderRightActions={(progress) => (
          <View style={[styles.actions, { width: ACTION_W * actions.length }]}>
            {actions.map((a, i) => (
              <Action key={a.key} a={{ ...a, onPress: () => run(a) }} index={i} count={actions.length} progress={progress} />
            ))}
          </View>
        )}
      >
        {children}
      </Swipeable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  actions: { flexDirection: 'row', paddingLeft: spacing.sm, gap: 0 },
  action: { flex: 1, marginLeft: spacing.xs, borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center', gap: 4 },
});
