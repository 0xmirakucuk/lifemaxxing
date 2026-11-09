import { router } from 'expo-router';
import { createContext, useContext } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getProfile } from '../db/repos/profile';
import { useData } from '../hooks/useData';
import { haptic } from '../services/haptics';
import { useTheme } from '../theme/ThemeProvider';
import { spacing } from '../theme/tokens';
import { Avatar } from './Avatar';
import { GlassGroup } from './glass/GlassGroup';
import { GlassSurface } from './glass/GlassSurface';
import { Icon, Pressy, Txt, type IconName } from './ui';

export const TOP_BAR_HEIGHT = 48;

/** Space screens leave at the top so content starts below the floating bar. */
const TopBarInsetContext = createContext(0);
export const useTopBarInset = () => useContext(TopBarInsetContext);

export function TopBarInsetProvider({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const value = enabled ? insets.top + spacing.sm + TOP_BAR_HEIGHT + spacing.lg : 0;
  return <TopBarInsetContext.Provider value={value}>{children}</TopBarInsetContext.Provider>;
}

/**
 * Floating glass top bar shared by the tab screens (navigation layer, DESIGN.md §5.1):
 * avatar on the left edge, search capsule, analytics and achievements on the right.
 * The four pieces sit in one GlassGroup so they merge like liquid on iOS 26.
 */
export function TopBar() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const profile = useData(() => getProfile(), []);

  return (
    <View pointerEvents="box-none" style={[styles.host, { paddingTop: insets.top + spacing.sm }]}>
      {/* Scroll edge: content fades under the bar so the glass stays legible */}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundImage: `linear-gradient(180deg, ${c.bg} 0%, ${c.bg}CC 55%, ${c.bg}00 100%)` },
        ]}
      />
      <GlassGroup style={styles.row}>
        <Pressy onPress={() => go('/profile')} scaleTo={0.94} accessibilityRole="button" accessibilityLabel="Open profile">
          <GlassSurface interactive radius={TOP_BAR_HEIGHT / 2} style={styles.circle}>
            <Avatar uri={profile?.avatar_url} name={profile?.display_name} size={TOP_BAR_HEIGHT - 8} />
          </GlassSurface>
        </Pressy>

        <Pressy onPress={() => go('/search')} scaleTo={0.98} accessibilityRole="search" accessibilityLabel="Search goals, notes and life areas" style={{ flex: 1 }}>
          <GlassSurface interactive radius={TOP_BAR_HEIGHT / 2} style={styles.search}>
            <Icon name="search" size={20} color={c.textMuted} />
            <Txt variant="body" tone="muted">
              Search
            </Txt>
          </GlassSurface>
        </Pressy>

        <BarButton icon="stats-chart" label="Analytics" onPress={() => go('/analytics')} />
        <BarButton icon="trophy" label="Achievements" onPress={() => go('/achievements')} />
      </GlassGroup>
    </View>
  );
}

function BarButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressy onPress={onPress} scaleTo={0.94} accessibilityRole="button" accessibilityLabel={label}>
      <GlassSurface interactive radius={TOP_BAR_HEIGHT / 2} style={styles.circle}>
        <Icon name={icon} size={20} color={c.text} />
      </GlassSurface>
    </Pressy>
  );
}

function go(path: '/profile' | '/search' | '/analytics' | '/achievements') {
  haptic.tap();
  router.push(path);
}

const styles = StyleSheet.create({
  host: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  circle: { width: TOP_BAR_HEIGHT, height: TOP_BAR_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  search: { height: TOP_BAR_HEIGHT, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg },
});
