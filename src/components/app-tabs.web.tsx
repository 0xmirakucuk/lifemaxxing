import { Tabs, TabList, TabSlot, TabTrigger, type TabListProps, type TabTriggerSlotProps } from 'expo-router/ui';
import { Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { GlassSurface } from '@/components/glass/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { Radii, Spacing, concentric } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const BAR_HEIGHT = 60;
const BAR_PADDING = 6;

/** Web: native tab bar yok, aynı dili taklit eden yüzen cam kapsül. */
export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <FloatingTabList>
          <TabTrigger name="index" href="/" asChild>
            <TabButton>Bugün</TabButton>
          </TabTrigger>
          <TabTrigger name="progress" href="/progress" asChild>
            <TabButton>İlerleme</TabButton>
          </TabTrigger>
        </FloatingTabList>
      </TabList>
    </Tabs>
  );
}

function TabButton({ children, isFocused, ...props }: TabTriggerSlotProps) {
  const theme = useTheme();
  return (
    <Pressable {...(props as PressableProps)} style={({ pressed }) => [styles.tab, pressed && { opacity: 0.7 }]}>
      <View style={[styles.tabInner, isFocused && { backgroundColor: theme.track }]}>
        <ThemedText type="headline" themeColor={isFocused ? 'text' : 'textSecondary'}>
          {children}
        </ThemedText>
      </View>
    </Pressable>
  );
}

function FloatingTabList({ children, ...props }: TabListProps) {
  return (
    <View {...props} style={styles.anchor} pointerEvents="box-none">
      <GlassSurface style={styles.bar}>{children}</GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    bottom: Spacing.four,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  bar: {
    flexDirection: 'row',
    height: BAR_HEIGHT,
    padding: BAR_PADDING,
    gap: BAR_PADDING,
    borderRadius: Radii.capsule,
  },
  tab: {
    height: '100%',
  },
  tabInner: {
    height: '100%',
    paddingHorizontal: Spacing.four,
    justifyContent: 'center',
    // Eş merkezli: bar yarıçapı (30) − padding (6)
    borderRadius: concentric(BAR_HEIGHT / 2, BAR_PADDING),
  },
});
