import { router } from 'expo-router';
import { useState } from 'react';
import { Button, ErrorState, Field, Screen, ScreenHeader, Txt } from '../../components/ui';
import { requestPasswordReset, validateEmail } from '../../services/auth';
import { spacing } from '../../theme/tokens';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async () => {
    const e = validateEmail(email);
    if (e) return setError(e);
    setLoading(true);
    setError(null);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send the email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen keyboard>
      <ScreenHeader />
      <Txt variant="display" accessibilityRole="header">
        Reset your password
      </Txt>
      {sent ? (
        <>
          <Txt tone="muted" style={{ marginVertical: spacing.lg }}>
            If an account exists for {email.trim()}, you’ll receive an email. Open the link on this device, or enter the code from the email.
          </Txt>
          <Button title="I have a code" onPress={() => router.push({ pathname: '/reset-password', params: { email: email.trim() } })} />
        </>
      ) : (
        <>
          <Txt tone="muted" style={{ marginTop: spacing.sm, marginBottom: spacing.xxl }}>
            We’ll email you a reset link and code.
          </Txt>
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            onSubmitEditing={submit}
          />
          {error ? <ErrorState message={error} /> : null}
          <Button title="Send reset email" onPress={submit} loading={loading} style={{ marginTop: spacing.lg }} />
        </>
      )}
    </Screen>
  );
}
