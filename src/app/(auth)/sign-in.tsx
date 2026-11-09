import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, ErrorState, Field, Screen, ScreenHeader, Txt } from '../../components/ui';
import { signIn, validateEmail } from '../../services/auth';
import { useSession } from '../../stores/session';
import { spacing } from '../../theme/tokens';

export default function SignIn() {
  const signedIn = useSession((s) => s.signedIn);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const ee = validateEmail(email);
    setEmailError(ee);
    if (ee || !password) {
      if (!password) setError('Enter your password.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { user } = await signIn(email, password);
      if (user) signedIn(user.id, user.email ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Log in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen keyboard>
      <ScreenHeader />
      <Txt variant="display" accessibilityRole="header">
        Welcome back
      </Txt>
      <Txt tone="muted" style={{ marginTop: spacing.sm, marginBottom: spacing.xxl }}>
        Pick up where you left off.
      </Txt>
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        error={emailError}
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        onSubmitEditing={submit}
      />
      {error ? <ErrorState message={error} /> : null}
      <View style={{ height: spacing.lg }} />
      <Button title="Log in" onPress={submit} loading={loading} />
      <Button title="Forgot password?" variant="ghost" onPress={() => router.push('/forgot-password')} style={{ marginTop: spacing.md }} />
      <Txt variant="caption" tone="muted" center style={{ marginTop: spacing.xl }}>
        Sign in with Apple and Google is prepared and will be enabled once provider credentials are configured.
      </Txt>
    </Screen>
  );
}
