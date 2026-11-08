import { Tabs } from 'expo-router/tabs';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '../../components/ui';
import { haptic } from '../../services/haptics';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts } from '../../theme/tokens';

const TABS: { name: string; title: string; icon: IconName; iconActive: IconName }[] = [
  { name: 'home', title: 'Home', icon: 'planet-outline', iconActive: 'planet' },
  { name: 'goals', title: 'Goals', icon: 'flag-outline', iconActive: 'flag' },
  { name: 'calendar', title: 'Calendar', icon: 'calendar-clear-outline', iconActive: 'calendar-clear' },
  { name: 'notes', title: 'Notes', icon: 'book-outline', iconActive: 'book' },
  { name: 'focus', title: 'Focus', icon: 'hourglass-outline', iconActive: 'hourglass' },
];

export const unstable_settings = { anchor: 'home' };

export default function TabsLayout() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.accent,
        tabBarInactiveTintColor: c.textMuted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11 },
        tabBarStyle: {
          backgroundColor: c.tabBar,
          borderTopColor: c.border,
          borderTopWidth: Platform.OS === 'ios' ? 0.5 : 1,
          height: 58 + insets.bottom,
          paddingTop: 6,
        },
        sceneStyle: { backgroundColor: c.bg },
      }}
      screenListeners={{ tabPress: () => haptic.tap() }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarAccessibilityLabel: t.title,
            tabBarIcon: ({ focused, color }) => <Icon name={focused ? t.iconActive : t.icon} size={23} color={String(color)} />,
          }}
        />
      ))}
    </Tabs>
  );
}
