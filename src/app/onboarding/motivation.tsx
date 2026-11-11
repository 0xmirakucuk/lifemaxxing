import { router } from 'expo-router';
import { OnboardingFrame, OptionGroup, OptionRow } from '../../components/OnboardingFrame';
import { MOTIVATIONS, type Motivation } from '../../features/onboarding';
import { haptic } from '../../services/haptics';
import { useOnboarding } from '../../stores/onboarding';
import { spacing } from '../../theme/tokens';

export default function MotivationStep() {
  const name = useOnboarding((s) => s.name);
  const selected = useOnboarding((s) => s.motivations);
  const set = useOnboarding((s) => s.set);
  const toggle = (m: Motivation) => {
    haptic.tap();
    set({ motivations: selected.includes(m) ? selected.filter((x) => x !== m) : [...selected, m], drafts: [] });
  };
  return (
    <OnboardingFrame
      step={2}
      title={name ? `Nice to meet you, ${name}. What do you want to change?` : 'What do you want to change?'}
      subtitle="Pick as many as you like. You can add more areas later."
      canContinue={selected.length > 0}
      onContinue={() => router.push('/onboarding/time')}
      pulse={selected.length}
    >
      <OptionGroup inset={22 + spacing.md}>
        {MOTIVATIONS.map((m) => (
          <OptionRow key={m.key} icon={m.icon} label={m.label} detail={m.detail} selected={selected.includes(m.key)} onPress={() => toggle(m.key)} multi />
        ))}
      </OptionGroup>
    </OnboardingFrame>
  );
}
