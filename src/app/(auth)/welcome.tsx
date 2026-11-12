import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sparkle } from '../../components/CoralStack';
import { AccentGlow } from '../../components/glass/AccentGlow';
import { Button, Txt } from '../../components/ui';
import { cloudConfigured } from '../../services/supabase';
import { useSession } from '../../stores/session';
import { useTheme } from '../../theme/ThemeProvider';
import { mix, spacing } from '../../theme/tokens';

const WORDS = ['Discipline', 'Momentum', 'Consistency', 'Balance', 'Health', 'Curiosity', 'Patience'];

/**
 * Welcome. "Get started" goes straight into onboarding on this device; the account
 * is offered at the end, after the first win (local data is uploaded on sign-up).
 */
export default function Welcome() {
  const { c, coral } = useTheme();
  const insets = useSafeAreaInsets();
  const continueLocally = useSession((s) => s.continueLocally);
  if (coral) return <CoralWelcome onStart={continueLocally} />;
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

/**
 * Coral Stack welcome: the splash from the reference. A stack of values in a
 * tone-on-tone coral, the sparkle behind them, the last line in ink, and
 * "Get started" as the screen's one coral action.
 */
function CoralWelcome({ onStart }: { onStart: () => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const wordColor = mix(c.peach, c.focusBg, 0.38);
  return (
    <View style={[styles.root, { backgroundColor: c.focusBg }]}>
      <Sparkle size={560} color={c.focusMark} style={styles.spark} />
      <View style={[styles.content, { paddingBottom: insets.bottom + spacing.lg, paddingTop: insets.top + spacing.xl }]}>
        <View accessible accessibilityLabel="LifeMaxxing. Become who you want to be.">
          {WORDS.map((w, i) => (
            <Animated.View key={w} entering={FadeInDown.delay(60 * i).duration(500)}>
              <Txt style={[styles.word, { color: wordColor }]}>{w}</Txt>
            </Animated.View>
          ))}
          <Animated.View entering={FadeInDown.delay(60 * WORDS.length + 120).duration(600)}>
            <Txt style={styles.word}>Lifemaxx.</Txt>
          </Animated.View>
        </View>
        <View style={{ flex: 1 }} />
        <Animated.View entering={FadeInDown.delay(700).duration(700)} style={{ gap: spacing.xs }}>
          <Txt tone="muted" style={{ marginBottom: spacing.lg }}>
            Small daily quests, real progress. It takes about a minute to set up.
          </Txt>
          <Button title="Get started" variant="peach" onPress={onStart} />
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
  word: { fontSize: 46, lineHeight: 46, letterSpacing: -1.8, fontWeight: '400' },
  spark: { position: 'absolute', left: -150, top: 150 },
  content: { flex: 1, paddingHorizontal: spacing.lg },
});
