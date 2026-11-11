import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AccentGlow } from '../../components/glass/AccentGlow';
import { Button, Txt } from '../../components/ui';
import { cloudConfigured } from '../../services/supabase';
import { useSession } from '../../stores/session';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';

/**
 * Welcome. "Get started" goes straight into onboarding on this device; the account
 * is offered at the end, after the first win (local data is uploaded on sign-up).
 */
export default function Welcome() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const continueLocally = useSession((s) => s.continueLocally);
  return (
    <View style={[styles.root, { backgroundColor: c.bg }]}>
      <AccentGlow strength={1} />
      <View style={[styles.content, { paddingBottom: insets.bottom + spacing.lg, paddingTop: insets.top + spacing.xl }]}>
        <Animated.View entering={FadeInDown.duration(600)}>
          <Txt variant="label" tone="muted">
            LifeMaxxing
          </Txt>
        </Animated.View>
        <View style={{ flex: 1 }} />
        <Animated.View entering={FadeInDown.delay(150).duration(700)}>
          <Txt variant="hero" accessibilityRole="header">
            Become who you want to be.
          </Txt>
          <Txt tone="muted" style={{ marginTop: spacing.sm, marginBottom: spacing.xxl }}>
            Small daily quests, real progress. It takes about a minute to set up.
          </Txt>
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(300).duration(700)} style={{ gap: spacing.xs }}>
          <Button title="Get started" onPress={continueLocally} />
          {cloudConfigured ? (
            <Button title="I already have an account" variant="ghost" onPress={() => router.push('/sign-in')} />
          ) : (
            <Txt variant="caption" tone="muted" center style={{ marginTop: spacing.sm }}>
              Your data stays private on this device.
            </Txt>
          )}
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1, paddingHorizontal: spacing.lg },
});
