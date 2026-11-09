import type { BottomTabBarProps } from 'expo-router/tabs';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { haptic } from '../services/haptics';
import { useTheme } from '../theme/ThemeProvider';
import { fonts, spacing } from '../theme/tokens';
import { Icon, type IconName } from './ui/Icon';
import { Pressy } from './ui/Pressy';
import { Txt } from './ui/Txt';

export const TAB_BAR_HEIGHT = 68;
const PILL_HEIGHT = 50;
const BAR_PADDING = 9;
const MAX_BAR_WIDTH = 520;
/** How much wider the selected tab is than the others. */
const FOCUS_RATIO = 2.6;
const SLIDE = { duration: 320, easing: Easing.out(Easing.cubic) };

export interface TabMeta {
  title: string;
  icon: IconName;
  iconActive: IconName;
}

/** Space screens should leave at the bottom so content clears the floating bar. */
const TabInsetContext = createContext(0);
export const useTabBarInset = () => useContext(TabInsetContext);

const bottomGap = (inset: number) => Math.max(inset, spacing.md);

export function TabInsetProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return <TabInsetContext.Provider value={TAB_BAR_HEIGHT + bottomGap(insets.bottom) + spacing.md}>{children}</TabInsetContext.Provider>;
}

function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setVisible(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

/**
 * Layout model: `active` is a continuous tab position (e.g. 1.4 while moving
 * from tab 1 to tab 2). Each tab's width blends between the narrow and wide
 * size by its distance from `active`; the total always stays the same, so the
 * pill and the tabs move together without jumping.
 */
function sizes(inner: number, count: number) {
  'worklet';
  const narrow = inner / (FOCUS_RATIO + count - 1);
  return { narrow, wide: narrow * FOCUS_RATIO };
}

function weight(i: number, active: number) {
  'worklet';
  return Math.max(0, 1 - Math.abs(i - active));
}

function TabItem({
  meta,
  index,
  count,
  focused,
  revealable,
  active,
  inner,
  palette,
  onPress,
  onLongPress,
}: {
  meta: TabMeta;
  index: number;
  count: number;
  focused: boolean;
  /** Only the tab being left and the destination show a label; tabs passed over stay as icons. */
  revealable: boolean;
  active: SharedValue<number>;
  inner: SharedValue<number>;
  palette: { onPill: string; idle: string };
  onPress: () => void;
  onLongPress: () => void;
}) {
  const width = useAnimatedStyle(() => {
    const { narrow, wide } = sizes(inner.value, count);
    return { width: narrow + (wide - narrow) * weight(index, active.value) };
  });
  // Cross-fade between the idle icon and the selected icon + label.
  const activeLayer = useAnimatedStyle(() => ({ opacity: revealable ? weight(index, active.value) : 0 }), [revealable]);
  const idleLayer = useAnimatedStyle(() => ({ opacity: revealable ? 1 - weight(index, active.value) : 1 }), [revealable]);
  return (
    <Animated.View style={[styles.item, width]}>
      <Pressy
        onPress={onPress}
        onLongPress={onLongPress}
        scaleTo={0.94}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={`${meta.title}, tab ${index + 1} of ${count}`}
        style={styles.press}
      >
        <Animated.View style={[StyleSheet.absoluteFill, styles.center, idleLayer]} pointerEvents="none">
          <Icon name={meta.icon} size={22} color={palette.idle} />
        </Animated.View>
        <Animated.View style={[StyleSheet.absoluteFill, styles.center, activeLayer]} pointerEvents="none">
          <View style={styles.content}>
            <Icon name={meta.iconActive} size={22} color={palette.onPill} />
            <Txt numberOfLines={1} maxFontSizeMultiplier={1.2} style={[styles.label, { color: palette.onPill }]}>
              {meta.title}
            </Txt>
          </View>
        </Animated.View>
      </Pressy>
    </Animated.View>
  );
}

/** Floating pill tab bar: a single pill slides to the selected tab and reveals its label. */
export function FloatingTabBar({ state, emitter, navigateToTab, meta }: BottomTabBarProps & { meta: Record<string, TabMeta> }) {
  const { scheme, c } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const keyboard = useKeyboardVisible();
  const reduce = useReducedMotion();
  const routes = state.routes.filter((r) => meta[r.name]);
  const count = routes.length;
  const focusedIndex = Math.max(0, routes.findIndex((r) => r.key === state.routes[state.index]?.key));

  const active = useSharedValue(focusedIndex);
  const prevIndex = useRef(focusedIndex);
  const [from, setFrom] = useState(focusedIndex);
  if (prevIndex.current !== focusedIndex) {
    setFrom(prevIndex.current);
    prevIndex.current = focusedIndex;
  }
  // Estimate before the first layout so the initial frame is already correct.
  const inner = useSharedValue(Math.min(windowWidth - spacing.lg * 2, MAX_BAR_WIDTH) - BAR_PADDING * 2);

  useEffect(() => {
    active.value = reduce ? focusedIndex : withTiming(focusedIndex, SLIDE);
  }, [focusedIndex, reduce, active]);

  const pill = useAnimatedStyle(() => {
    const { narrow, wide } = sizes(inner.value, count);
    // Left edge = widths of the tabs before the active position.
    let left = 0;
    for (let j = 0; j < count; j++) {
      const w = narrow + (wide - narrow) * weight(j, active.value);
      left += w * Math.min(1, Math.max(0, active.value - j));
    }
    return { width: wide, transform: [{ translateX: left }] };
  });

  if (keyboard) return null;

  // Dark bar in both themes, like the reference.
  const bar = scheme === 'dark' ? '#0E0D13' : '#1C1A24';
  const palette = { pill: '#F6F1E9', onPill: '#17171F', idle: 'rgba(246,241,233,0.62)' };

  return (
    <View pointerEvents="box-none" style={[styles.host, { bottom: bottomGap(insets.bottom) }]}>
      <View
        accessibilityRole="tablist"
        onLayout={(e) => {
          inner.value = e.nativeEvent.layout.width - BAR_PADDING * 2;
        }}
        style={[styles.bar, { backgroundColor: bar, borderColor: scheme === 'dark' ? c.border : 'transparent' }]}
      >
        <Animated.View pointerEvents="none" style={[styles.pill, { backgroundColor: palette.pill }, pill]} />
        {routes.map((route, index) => {
          const focused = index === focusedIndex;
          return (
            <TabItem
              key={route.key}
              meta={meta[route.name]}
              index={index}
              count={count}
              focused={focused}
              revealable={index === focusedIndex || index === from}
              active={active}
              inner={inner}
              palette={palette}
              onPress={() => {
                haptic.tap();
                const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              }}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: spacing.lg, right: spacing.lg, alignItems: 'center' },
  bar: {
    width: '100%',
    maxWidth: MAX_BAR_WIDTH,
    height: TAB_BAR_HEIGHT,
    borderRadius: TAB_BAR_HEIGHT / 2,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: BAR_PADDING,
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  pill: {
    position: 'absolute',
    left: BAR_PADDING,
    top: (TAB_BAR_HEIGHT - PILL_HEIGHT) / 2 - StyleSheet.hairlineWidth,
    height: PILL_HEIGHT,
    borderRadius: PILL_HEIGHT / 2,
  },
  item: { height: PILL_HEIGHT },
  press: { flex: 1, borderRadius: PILL_HEIGHT / 2, overflow: 'hidden' },
  center: { alignItems: 'center', justifyContent: 'center' },
  content: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: spacing.sm },
  label: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
});
