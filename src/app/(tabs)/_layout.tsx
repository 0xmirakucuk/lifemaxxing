import { usePathname } from 'expo-router';
import { Tabs } from 'expo-router/tabs';
import { View } from 'react-native';
import { FloatingTabBar, TabInsetProvider, type TabMeta } from '../../components/FloatingTabBar';
import { TopBar } from '../../components/TopBar';
import { TopBarInsetProvider } from '../../components/topBarInset';
import { useTheme } from '../../theme/ThemeProvider';

export const unstable_settings = { anchor: 'home' };

const TABS: Record<string, TabMeta> = {
  home: { title: 'Home', icon: 'planet-outline', iconActive: 'planet' },
  goals: { title: 'Goals', icon: 'flag-outline', iconActive: 'flag' },
  calendar: { title: 'Calendar', icon: 'calendar-clear-outline', iconActive: 'calendar-clear' },
  notes: { title: 'Notes', icon: 'book-outline', iconActive: 'book' },
  focus: { title: 'Focus', icon: 'hourglass-outline', iconActive: 'hourglass' },
};

export default function TabsLayout() {
  const { c } = useTheme();
  // The shared glass top bar is on every tab except Focus, which keeps its full-screen timer.
  const showTopBar = !usePathname().startsWith('/focus');
  return (
    <TabInsetProvider>
      <TopBarInsetProvider enabled={showTopBar}>
      <View style={{ flex: 1 }}>
      <Tabs
        tabBar={(props) => <FloatingTabBar {...props} meta={TABS} />}
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg } }}
      >
        {Object.entries(TABS).map(([name, t]) => (
          <Tabs.Screen key={name} name={name} options={{ title: t.title, tabBarAccessibilityLabel: t.title }} />
        ))}
      </Tabs>
      {showTopBar ? <TopBar /> : null}
      </View>
      </TopBarInsetProvider>
    </TabInsetProvider>
  );
}
