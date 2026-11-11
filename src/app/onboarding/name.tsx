import { router } from 'expo-router';
import { useState } from 'react';
import { OnboardingFrame } from '../../components/OnboardingFrame';
import { Field } from '../../components/ui';
import { getProfile, updateProfile } from '../../db/repos/profile';
import { useOnboarding } from '../../stores/onboarding';

export default function NameStep() {
  const stored = useOnboarding((s) => s.name);
  const set = useOnboarding((s) => s.set);
  const [name, setName] = useState(stored || getProfile()?.display_name || '');
  const trimmed = name.trim();
  const next = () => {
    set({ name: trimmed });
    updateProfile({ display_name: trimmed });
    router.push('/onboarding/motivation');
  };
  return (
    <OnboardingFrame step={1} title="What should we call you?" subtitle="So the app can cheer you on by name." canContinue={trimmed.length > 0} onContinue={next} back={false}>
      <Field value={name} onChangeText={setName} placeholder="Your first name" autoFocus autoCapitalize="words" autoComplete="given-name" returnKeyType="next" onSubmitEditing={() => trimmed && next()} maxLength={40} />
    </OnboardingFrame>
  );
}
