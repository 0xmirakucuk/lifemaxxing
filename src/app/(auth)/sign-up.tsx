import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Field, Screen, ScreenHeader, Txt, ErrorState } from '../../components/ui';
import { signUp, validateEmail, validatePassword } from '../../services/auth';
import { useSession } from '../../stores/session';
import { spacing } from '../../theme/tokens';

export default function SignUp() {
  const signedIn = useSession((s) => s.signedIn);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null }>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const submit = async () => {
    const e = { email: validateEmail(email), password: validatePassword(password) };
    setErrors(e);
    if (e.email || e.password) return;
    setLoading(true);
    setError(null);
    try {
      const res = await signUp(email, password, name);
      if (res.needsConfirmation) setSentTo(email.trim());
      else if (res.user) signedIn(res.user.id, res.user.email ?? null, name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed.');
    } finally {
      setLoading(false);
    }
  };

  if (sentTo) {
    return (
      <Screen>
        <ScreenHeader />
        <Txt variant="display">Check your inbox</Txt>
        <Txt tone="muted" style={{ marginTop: spacing.md }}>
          We sent a confirmation link to {sentTo}. Confirm your email, then log in.
        </Txt>
        <Button title="Go to log in" onPress={() => router.replace('/sign-in')} style={{ marginTop: spacing.xxl }} />
      </Screen>
    );
  }

  return (
    <Screen keyboard>
      <ScreenHeader />
      <Txt variant="display" accessibilityRole="header">
        Create your account
      </Txt>
      <Txt tone="muted" style={{ marginTop: spacing.sm, marginBottom: spacing.xxl }}>
        Your goals, notes and progress stay private to you.
      </Txt>
      <Field label="Display name (optional)" value={name} onChangeText={setName} autoCapitalize="words" textContentType="name" returnKeyType="next" />
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        error={errors.email}
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        error={errors.password}
        hint="At least 8 characters, with letters and numbers."
        onSubmitEditing={submit}
      />
      {error ? <ErrorState message={error} /> : null}
      <View style={{ height: spacing.lg }} />
      <Button title="Create account" onPress={submit} loading={loading} />
      <Button title="I already have an account" variant="ghost" onPress={() => router.replace('/sign-in')} style={{ marginTop: spacing.md }} />
    </Screen>
  );
}
