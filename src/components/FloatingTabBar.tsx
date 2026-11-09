import type { BottomTabBarProps } from 'expo-router/tabs';
import { createContext, useContext, useEffect, useState } from 'react';
import { Keyboard, Platform, StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  withSpring,
  withTiming,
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
const SPRING = { damping: 18, stiffness: 190, mass: 0.8 };

export interface TabMeta {
  title: string;
  icon: IconName;
  iconActive: IconName;
}

/** Space screens should leave at the bottom so content clears the floating bar. */
const TabInsetContext = createContext(0);
export const useTabBarInset = () => useContext(TabInsetContext);

export function TabInsetProvider({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return <TabInsetContext.Provider value={TAB_BAR_HEIGHT + bottomGap(insets.bottom) + spacing.md}>{children}</TabInsetContext.Provider>;
}

const bottomGap = (inset: number) => Math.max(inset, spacing.md);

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

function TabItem({
  meta,
  focused,
  onPress,
  onLongPress,
  palette,
  index,
  count,
}: {
  meta: TabMeta;
  focused: boolean;
  onPress: () => void;
  onLongPress: () => void;
  palette: { pill: string; onPill: string; idle: string };
  index: number;
  count: number;
}) {
  const reduce = useReducedMotion();
  // The focused tab grows to fit its label; the others share the remaining space.
  const grow = useAnimatedStyle(() => ({
    flexGrow: reduce ? (focused ? 2.6 : 1) : withSpring(focused ? 2.6 : 1, SPRING),
  }));
  const pill = useAnimatedStyle(() => ({
    opacity: reduce ? (focused ? 1 : 0) : withTiming(focused ? 1 : 0, { duration: 180 }),
    transform: [{ scale: reduce ? 1 : withSpring(focused ? 1 : 0.6, SPRING) }],
  }));
  return (
    <Animated.View style={[styles.item, grow]}>
      <Pressy
        onPress={onPress}
        onLongPress={onLongPress}
        scaleTo={0.92}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={`${meta.title}, tab ${index + 1} of ${count}`}
        style={styles.press}
      >
        <Animated.View style={[StyleSheet.absoluteFill, styles.pill, { backgroundColor: palette.pill }, pill]} />
        <View style={styles.content}>
          <Icon name={focused ? meta.iconActive : meta.icon} size={22} color={focused ? palette.onPill : palette.idle} />
          {focused ? (
            <Animated.View entering={reduce ? undefined : FadeIn.duration(220).delay(60)} exiting={reduce ? undefined : FadeOut.duration(100)}>
              <Txt numberOfLines={1} maxFontSizeMultiplier={1.2} style={[styles.label, { color: palette.onPill }]}>
                {meta.title}
              </Txt>
            </Animated.View>
          ) : null}
        </View>
      </Pressy>
    </Animated.View>
  );
}

/** Floating pill tab bar: the selected tab expands into a pill with its label. */
export function FloatingTabBar({ state, emitter, navigateToTab, meta }: BottomTabBarProps & { meta: Record<string, TabMeta> }) {
  const { scheme, c } = useTheme();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardVisible();
  if (keyboard) return null;

  // Dark bar in both themes, like the reference; slightly lifted from the dark background.
  const bar = scheme === 'dark' ? '#0E0D13' : '#1C1A24';
  const palette = { pill: '#F6F1E9', onPill: '#17171F', idle: 'rgba(246,241,233,0.62)' };

  return (
    <View pointerEvents="box-none" style={[styles.host, { bottom: bottomGap(insets.bottom) }]}>
      <View
        accessibilityRole="tablist"
        style={[styles.bar, { backgroundColor: bar, borderColor: scheme === 'dark' ? c.border : 'transparent' }]}
      >
        {state.routes.map((route, index) => {
          const m = meta[route.name];
          if (!m) return null;
          const focused = index === state.index;
          return (
            <TabItem
              key={route.key}
              meta={m}
              focused={focused}
              index={index}
              count={state.routes.length}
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
    maxWidth: 520,
    height: TAB_BAR_HEIGHT,
    borderRadius: TAB_BAR_HEIGHT / 2,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  item: { flexBasis: 0, height: PILL_HEIGHT },
  press: { flex: 1, borderRadius: PILL_HEIGHT / 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  pill: { borderRadius: PILL_HEIGHT / 2 },
  content: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: spacing.md },
  label: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20 },
});
