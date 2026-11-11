import { router } from 'expo-router';
import { OnboardingFrame, OptionGroup, OptionRow } from '../../components/OnboardingFrame';
import { TIME_OPTIONS } from '../../features/onboarding';
import { haptic } from '../../services/haptics';
import { useOnboarding } from '../../stores/onboarding';

export default function TimeStep() {
  const minutes = useOnboarding((s) => s.minutes);
  const set = useOnboarding((s) => s.set);
  return (
    <OnboardingFrame
      step={3}
      title="How much time can you give each day?"
      subtitle="Be honest: small and steady beats big and rare."
      canContinue={minutes !== null}
      onContinue={() => router.push('/onboarding/plan')}
      pulse={minutes}
    >
      <OptionGroup>
        {TIME_OPTIONS.map((o) => (
          <OptionRow
            key={o.minutes}
            label={o.label}
            detail={o.detail}
            selected={minutes === o.minutes}
            onPress={() => {
              haptic.tap();
              set({ minutes: o.minutes, drafts: [] });
            }}
          />
        ))}
      </OptionGroup>
    </OnboardingFrame>
  );
}
