import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, Keyboard, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getProfile } from '../db/repos/profile';
import { useData } from '../hooks/useData';
import { haptic } from '../services/haptics';
import { useTopBar } from '../stores/topBar';
import { useTheme } from '../theme/ThemeProvider';
import { coralFontFamily, spacing } from '../theme/tokens';
import { Avatar } from './Avatar';
import { GlassSurface } from './glass/GlassSurface';
import { SearchResults } from './SearchResults';
import { TOP_BAR_HEIGHT } from './topBarInset';
import { Icon, Pressy, Txt } from './ui';

const GAP = spacing.sm;
const SPRING = { damping: 22, stiffness: 220, mass: 0.9 };

/**
 * Floating glass top bar for the tab screens (DESIGN.md §5.1):
 * avatar · search capsule · the focused tab's "+".
 *
 * Tapping search expands it in place: the avatar slides out, the capsule grows to
 * full width and becomes a field, "+" turns into "×", the screen dims and
 * shortcuts / results appear. "×" reverses it. The pieces are separate glass
 * shapes (no GlassContainer), so they never visually join.
 */
export function TopBar() {
  const { c, coral } = useTheme();
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  const profile = useData(() => getProfile(), []);
  const add = useTopBar((s) => s.add);

  const [searching, setSearching] = useState(false);
  const [mounted, setMounted] = useState(false); // overlay stays mounted while it animates out
  const [query, setQuery] = useState('');
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const p = useSharedValue(0);

  const animate = (to: 0 | 1) => {
    p.value = reduce ? withTiming(to, { duration: 150 }) : withSpring(to, SPRING);
  };

  const open = () => {
    haptic.tap();
    setMounted(true);
    setSearching(true);
    animate(1);
    setTimeout(() => input.current?.focus(), 180);
  };

  const close = () => {
    Keyboard.dismiss();
    setSearching(false);
    setQuery('');
    animate(0);
    setTimeout(() => setMounted(false), 450);
  };

  // Android back closes the search instead of leaving the screen.
  useEffect(() => {
    if (!searching) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => sub.remove();
  });

  const openHref = (href: string) => {
    close();
    router.push(href as never);
  };

  const avatarStyle = useAnimatedStyle(() => ({
    width: interpolate(p.value, [0, 1], [TOP_BAR_HEIGHT, 0], 'clamp'),
    marginRight: interpolate(p.value, [0, 1], [GAP, 0], 'clamp'),
    opacity: interpolate(p.value, [0, 0.5], [1, 0], 'clamp'),
    transform: [{ translateX: interpolate(p.value, [0, 1], [0, -24]) }, { scale: interpolate(p.value, [0, 1], [1, 0.6]) }],
  }));
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${interpolate(p.value, [0, 1], [0, 135])}deg` }] }));
  const scrimStyle = useAnimatedStyle(() => ({ opacity: p.value }));
  const panelStyle = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0.3, 1], [0, 1], 'clamp'),
    transform: [{ translateY: interpolate(p.value, [0, 1], [-12, 0]) }, { scale: interpolate(p.value, [0, 1], [0.97, 1]) }],
  }));

  const barTop = insets.top + spacing.sm;
  const right = searching ? { label: 'Close search', run: close } : add;

  return (
    <View pointerEvents="box-none" style={[styles.host, mounted && styles.full]}>
      {/* Scroll edge: content fades under the bar so the glass stays legible */}
      <View
        pointerEvents="none"
        style={[styles.edge, { height: barTop + TOP_BAR_HEIGHT + spacing.lg, backgroundImage: `linear-gradient(180deg, ${c.bg} 0%, ${c.bg}CC 55%, ${c.bg}00 100%)` }]}
      />

      {mounted ? (
        <>
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.bg }, scrimStyle]} pointerEvents={searching ? 'auto' : 'none'} />
          <Animated.View style={[styles.panel, { paddingTop: barTop + TOP_BAR_HEIGHT + spacing.lg }, panelStyle]} pointerEvents={searching ? 'box-none' : 'none'}>
            <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: insets.bottom + spacing.xxl }} showsVerticalScrollIndicator={false}>
              <SearchResults query={query} onOpen={openHref} onClear={() => setQuery('')} />
            </ScrollView>
          </Animated.View>
        </>
      ) : null}

      <View style={[styles.row, { marginTop: barTop }]}>
        <Animated.View style={[styles.avatarWrap, avatarStyle]} pointerEvents={searching ? 'none' : 'auto'}>
          <Pressy
            onPress={() => {
              haptic.tap();
              router.push('/profile');
            }}
            scaleTo={0.94}
            accessibilityRole="button"
            accessibilityLabel="Open profile"
          >
            <GlassSurface interactive radius={TOP_BAR_HEIGHT / 2} style={styles.circle}>
              <Avatar uri={profile?.avatar_url} name={profile?.display_name} size={TOP_BAR_HEIGHT - 8} />
            </GlassSurface>
          </Pressy>
        </Animated.View>

        <GlassSurface interactive radius={TOP_BAR_HEIGHT / 2} style={styles.search}>
          <Icon name="search" size={20} color={c.textMuted} />
          {searching ? (
            <TextInput
              ref={input}
              value={query}
              onChangeText={setQuery}
              placeholder="Goals, notes, life areas"
              placeholderTextColor={c.textMuted}
              autoCorrect={false}
              returnKeyType="search"
              accessibilityLabel="Search goals, notes and life areas"
              style={[styles.input, { color: c.text }, coral && { fontFamily: coralFontFamily('400') }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]}
            />
          ) : (
            <>
              <Txt variant="body" tone="muted" style={{ flex: 1 }}>
                Search
              </Txt>
              <Pressy onPress={open} scaleTo={0.98} accessibilityRole="search" accessibilityLabel="Search goals, notes and life areas" style={StyleSheet.absoluteFill} />
            </>
          )}
        </GlassSurface>

        {right ? (
          <Pressy
            onPress={() => {
              haptic.tap();
              right.run();
            }}
            scaleTo={0.94}
            accessibilityRole="button"
            accessibilityLabel={right.label}
            style={{ marginLeft: GAP }}
          >
            {/* Coral Stack keeps the "+" as plain glass: coral is reserved for the one main action. */}
            <GlassSurface interactive tint={searching || coral ? undefined : c.accent} radius={TOP_BAR_HEIGHT / 2} style={styles.circle}>
              <Animated.View style={iconStyle}>
                <Icon name="add" size={26} color={searching || coral ? c.text : c.onAccent} />
              </Animated.View>
            </GlassSurface>
          </Pressy>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', top: 0, left: 0, right: 0 },
  full: { bottom: 0 },
  edge: { position: 'absolute', top: 0, left: 0, right: 0 },
  panel: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
  avatarWrap: { overflow: 'hidden', height: TOP_BAR_HEIGHT },
  circle: { width: TOP_BAR_HEIGHT, height: TOP_BAR_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  search: { flex: 1, height: TOP_BAR_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg },
  input: { flex: 1, fontSize: 17, height: TOP_BAR_HEIGHT, padding: 0 },
});
