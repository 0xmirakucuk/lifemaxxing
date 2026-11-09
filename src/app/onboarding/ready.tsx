import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Illustration } from '../../components/Illustration';
import { Button, Txt } from '../../components/ui';
import { getProfile, updateProfile } from '../../db/repos/profile';
import { haptic } from '../../services/haptics';
import { useSession } from '../../stores/session';
import { spacing } from '../../theme/tokens';

export default function Ready() {
  const insets = useSafeAreaInsets();
  const complete = useSession((s) => s.completeOnboarding);
  const name = getProfile()?.display_name;
  const start = () => {
    updateProfile({ onboarded: true });
    haptic.success();
    complete();
  };
  return (
    <View style={{ flex: 1, backgroundColor: '#17171F' }}>
      <Illustration cover="mountains" style={StyleSheet.absoluteFill} dim />
      <View style={{ flex: 1, padding: spacing.xl, paddingBottom: insets.bottom + spacing.xl, justifyContent: 'flex-end' }}>
        <Animated.View entering={FadeInDown.duration(700)}>
          <Txt variant="label" tone="light" style={{ opacity: 0.8 }}>
            Level 1 · Wanderer
          </Txt>
          <Txt variant="hero" tone="light" style={{ marginTop: spacing.sm }} accessibilityRole="header">
            {name ? `Your journey begins, ${name}.` : 'Your journey begins.'}
          </Txt>
          <Txt tone="light" style={{ opacity: 0.85, marginTop: spacing.md, marginBottom: spacing.xxl, fontSize: 16, lineHeight: 24 }}>
            Small steps, taken consistently, become a different life. We’ll celebrate every one.
          </Txt>
        </Animated.View>
        <Button title="Start your journey" onPress={start} />
      </View>
    </View>
  );
}
