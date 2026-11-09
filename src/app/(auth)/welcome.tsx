import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Illustration } from '../../components/Illustration';
import { Button, Txt } from '../../components/ui';
import { cloudConfigured } from '../../services/supabase';
import { useSession } from '../../stores/session';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';

export default function Welcome() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const continueLocally = useSession((s) => s.continueLocally);
  return (
    <View style={[styles.root, { backgroundColor: '#17171F' }]}>
      <Illustration cover="temple" style={StyleSheet.absoluteFill} dim />
      <View style={[styles.content, { paddingBottom: insets.bottom + spacing.xl, paddingTop: insets.top + spacing.xl }]}>
        <Animated.View entering={FadeInDown.duration(600)}>
          <Txt variant="label" tone="light" style={{ opacity: 0.8, marginBottom: spacing.md }}>
            LifeMaxxing
          </Txt>
        </Animated.View>
        <View style={{ flex: 1 }} />
        <Animated.View entering={FadeInDown.delay(150).duration(700)}>
          <Txt variant="hero" tone="light" style={{ fontSize: 40, lineHeight: 46 }} accessibilityRole="header">
            Become who you want to be.
          </Txt>
          <Txt tone="light" style={{ opacity: 0.85, marginTop: spacing.md, marginBottom: spacing.xxl, fontSize: 16, lineHeight: 24 }}>
            Build better habits, pursue meaningful goals, and level up every area of your life.
          </Txt>
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(300).duration(700)} style={{ gap: spacing.md }}>
          {cloudConfigured ? (
            <>
              <Button title="Create your account" onPress={() => router.push('/sign-up')} />
              <Button
                title="I already have an account"
                variant="secondary"
                onPress={() => router.push('/sign-in')}
                style={{ backgroundColor: 'rgba(246,241,233,0.14)' }}
              />
              <Button title="Continue without an account" variant="ghost" onPress={continueLocally} style={{ alignSelf: 'center' }} />
            </>
          ) : (
            <>
              <Button title="Get started" onPress={continueLocally} />
              <Txt variant="caption" tone="light" center style={{ opacity: 0.75 }}>
                Cloud sync isn’t configured in this build, so your data stays private on this device.
              </Txt>
            </>
          )}
        </Animated.View>
      </View>
      <View style={{ height: 0, backgroundColor: c.bg }} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flex: 1, paddingHorizontal: spacing.xl },
});
