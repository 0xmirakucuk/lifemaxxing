import { router } from 'expo-router';
import { OnboardingFrame, OptionGroup } from '../../components/OnboardingFrame';
import { Icon, Txt } from '../../components/ui';
import { View, StyleSheet } from 'react-native';
import { finishOnboarding } from '../../features/finishOnboarding';
import { useSession } from '../../stores/session';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';

const PERKS = [
  { icon: 'cloud-done-outline', text: 'Your streak and goals are backed up' },
  { icon: 'phone-portrait-outline', text: 'Pick up on any device' },
  { icon: 'lock-closed-outline', text: 'Private to you; only you can see your data' },
] as const;

/** Account last, after the first win (local data is uploaded when you sign up). */
export default function SaveProgress() {
  const { c } = useTheme();
  const createAccount = () => {
    finishOnboarding();
    useSession.getState().switchToAccount();
    setTimeout(() => router.replace('/sign-up'), 0);
  };
  return (
    <OnboardingFrame title="Save your progress" subtitle="Create a free account so you never lose your streak." cta="Create account" onContinue={createAccount} secondary={{ label: 'Keep it on this device for now', onPress: finishOnboarding }} back={false}>
      <OptionGroup>
        {PERKS.map((p) => (
          <View key={p.icon} style={styles.row}>
            <Icon name={p.icon} size={22} color={c.textMuted} />
            <Txt style={{ flex: 1 }}>{p.text}</Txt>
          </View>
        ))}
      </OptionGroup>
    </OnboardingFrame>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, minHeight: 56 },
});
