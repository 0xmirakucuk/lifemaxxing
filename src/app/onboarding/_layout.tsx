import { Stack } from 'expo-router';
import { useTheme } from '../../theme/ThemeProvider';

export const unstable_settings = { initialRouteName: 'areas' };

export default function OnboardingLayout() {
  const { c } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }} />;
}
