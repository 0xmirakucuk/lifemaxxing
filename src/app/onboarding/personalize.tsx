import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Avatar } from '../../components/Avatar';
import { OnboardingHeader } from '../../components/OnboardingHeader';
import { Button, Field, Screen, Segmented, Txt } from '../../components/ui';
import { getProfile, updateProfile } from '../../db/repos/profile';
import type { ThemePref } from '../../db/types';
import { pickAvatar } from '../../services/files';
import { useSession } from '../../stores/session';
import { toast, useUi } from '../../stores/ui';
import { spacing } from '../../theme/tokens';

export default function Personalize() {
  const profile = getProfile();
  const setTheme = useSession((s) => s.setTheme);
  const theme = useUi((s) => s.themePref);
  const [name, setName] = useState(profile?.display_name ?? '');
  const [avatar, setAvatar] = useState(profile?.avatar_url ?? null);

  const choose = async () => {
    try {
      const uri = await pickAvatar();
      if (uri) setAvatar(uri);
    } catch {
      toast('Could not open your photos', 'error');
    }
  };

  const next = () => {
    updateProfile({ display_name: name.trim() || null, avatar_url: avatar });
    router.push('/onboarding/ready');
  };

  return (
    <Screen keyboard>
      <OnboardingHeader step={3} onSkip={() => router.push('/onboarding/ready')} />
      <Txt variant="display" accessibilityRole="header">
        Make it yours
      </Txt>
      <Txt tone="muted" style={{ marginTop: spacing.sm, marginBottom: spacing.xxl }}>
        Choose how LifeMaxxing looks and what to call you.
      </Txt>
      <View style={{ alignItems: 'center', marginBottom: spacing.xl }}>
        <Avatar uri={avatar} name={name} size={96} />
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
          <Button title={avatar ? 'Change photo' : 'Add a photo'} variant="secondary" small onPress={choose} />
          {avatar ? <Button title="Remove" variant="ghost" small onPress={() => setAvatar(null)} /> : null}
        </View>
      </View>
      <Field label="Display name" value={name} onChangeText={setName} placeholder="What should we call you?" autoCapitalize="words" maxLength={40} />
      <Txt variant="label" tone="muted" style={{ marginBottom: spacing.sm }}>
        Theme
      </Txt>
      <Segmented<ThemePref>
        options={[
          { value: 'system', label: 'System' },
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
        ]}
        value={theme}
        onChange={setTheme}
      />
      <Button title="Continue" onPress={next} style={{ marginTop: spacing.xxxl }} />
    </Screen>
  );
}
