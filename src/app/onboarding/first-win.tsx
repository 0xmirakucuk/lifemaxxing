import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { OnboardingFrame } from '../../components/OnboardingFrame';
import { Field, Icon, Txt } from '../../components/ui';
import { createGoal } from '../../db/repos/goals';
import { addLog } from '../../db/repos/logs';
import { createNote } from '../../db/repos/notes';
import { today } from '../../db/repos/profile';
import { finishOnboarding } from '../../features/finishOnboarding';
import { haptic } from '../../services/haptics';
import { cloudConfigured } from '../../services/supabase';
import { useOnboarding } from '../../stores/onboarding';
import { toast } from '../../stores/ui';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';

const WHY_GOAL = 'Write why I started';

/**
 * The first win: one sentence about why you're starting. It's saved as your first
 * note and logged as today's first quest, so the activity streak starts at 1.
 */
export default function FirstWin() {
  const name = useOnboarding((s) => s.name);
  const [why, setWhy] = useState('');
  const [done, setDone] = useState(false);

  const save = () => {
    const text = why.trim();
    try {
      createNote({ title: 'Why I started', body: text, category: 'Reflection' });
      const day = today();
      const goal = createGoal({
        title: WHY_GOAL,
        areaId: null,
        type: 'binary',
        priority: 'medium',
        recurrence: { kind: 'once' },
        targetValue: 1,
        unit: 'done',
        startDate: day,
        endDate: day,
        reminderTime: null,
      });
      addLog({ goalId: goal.id, amount: 1, source: 'manual', note: text });
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not save', 'error');
      return;
    }
    haptic.success();
    setDone(true);
  };

  const next = () => (cloudConfigured ? router.push('/onboarding/save') : finishOnboarding());

  if (done) {
    return (
      <OnboardingFrame title={name ? `Day one, done. Proud of you, ${name}.` : 'Day one, done.'} subtitle="That’s your first quest. Come back tomorrow to make it two." cta="Let’s go" onContinue={next} back={false} pulse>
        <Celebration />
      </OnboardingFrame>
    );
  }

  return (
    <OnboardingFrame title="Your first quest" subtitle="Why are you starting today? One sentence is enough. Only you will see it." cta="Complete quest" canContinue={why.trim().length > 2} onContinue={save} back={false}>
      <Field value={why} onChangeText={setWhy} placeholder="I’m starting because…" multiline autoFocus maxLength={280} style={{ minHeight: 110 }} />
    </OnboardingFrame>
  );
}

function Celebration() {
  const { c } = useTheme();
  const reduce = useReducedMotion();
  const scale = useSharedValue(reduce ? 1 : 0.3);
  const glow = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    scale.value = withSpring(1, { damping: 9, stiffness: 140 });
    glow.value = withDelay(150, withSequence(withTiming(1, { duration: 300 }), withTiming(0.4, { duration: 900 })));
  }, [reduce, scale, glow]);
  const flame = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const halo = useAnimatedStyle(() => ({ opacity: glow.value, transform: [{ scale: 1 + glow.value * 0.35 }] }));
  return (
    <View style={styles.wrap} accessibilityLabel="1 day streak">
      <View style={styles.flameBox}>
        <Animated.View style={[styles.halo, { backgroundColor: c.accentSoft }, halo]} />
        <Animated.View style={[styles.flame, { backgroundColor: c.accent }, flame]}>
          <Icon name="flame" size={56} color={c.onAccent} />
        </Animated.View>
      </View>
      <Animated.View entering={FadeIn.delay(350)}>
        <Txt variant="title" center>
          1-day streak
        </Txt>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: spacing.lg, marginTop: spacing.xxl },
  flameBox: { width: 160, height: 160, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: 160, height: 160, borderRadius: 80 },
  flame: { width: 112, height: 112, borderRadius: 56, alignItems: 'center', justifyContent: 'center' },
});
