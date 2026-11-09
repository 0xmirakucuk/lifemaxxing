import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Button, ErrorState, Field, Loading, Screen, ScreenHeader, Txt } from '../components/ui';
import { exchangeCode, updatePassword, validateEmail, validatePassword, verifyRecoveryCode } from '../services/auth';
import { useSession } from '../stores/session';
import { toast } from '../stores/ui';
import { spacing } from '../theme/tokens';

/** Handles both the emailed deep link (?code=…) and the 6-digit recovery code. */
export default function ResetPassword() {
  const params = useLocalSearchParams<{ code?: string; email?: string }>();
  const signedIn = useSession((s) => s.signedIn);
  const status = useSession((s) => s.status);
  const [stage, setStage] = useState<'verify' | 'exchanging' | 'newPassword'>(params.code ? 'exchanging' : 'verify');
  const [email, setEmail] = useState(params.email ?? '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [userInfo, setUserInfo] = useState<{ id: string; email: string | null } | null>(null);

  useEffect(() => {
    if (!params.code) return;
    exchangeCode(params.code)
      .then((d) => {
        if (d.user) setUserInfo({ id: d.user.id, email: d.user.email ?? null });
        setStage('newPassword');
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : 'This link is invalid or expired.');
        setStage('verify');
      });
  }, [params.code]);

  const verify = async () => {
    const e = validateEmail(email);
    if (e) return setError(e);
    if (!/^\d{6,10}$/.test(code.trim())) return setError('Enter the code from the email.');
    setLoading(true);
    setError(null);
    try {
      const d = await verifyRecoveryCode(email, code);
      if (d.user) setUserInfo({ id: d.user.id, email: d.user.email ?? null });
      setStage('newPassword');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid code.');
    } finally {
      setLoading(false);
    }
  };

  const save = async () => {
    const e = validatePassword(password);
    if (e) return setError(e);
    setLoading(true);
    setError(null);
    try {
      await updatePassword(password);
      toast('Password updated', 'success');
      if (userInfo && status !== 'ready') signedIn(userInfo.id, userInfo.email);
      else router.replace('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen keyboard>
      <ScreenHeader />
      <Txt variant="display" accessibilityRole="header">
        {stage === 'newPassword' ? 'Choose a new password' : 'Enter your code'}
      </Txt>
      <Txt tone="muted" style={{ marginTop: spacing.sm, marginBottom: spacing.xxl }}>
        {stage === 'newPassword' ? 'Make it something memorable to you.' : 'Use the code from the password reset email.'}
      </Txt>
      {stage === 'exchanging' ? <Loading label="Verifying link…" /> : null}
      {stage === 'verify' ? (
        <>
          <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          <Field label="Code" value={code} onChangeText={setCode} keyboardType="number-pad" textContentType="oneTimeCode" maxLength={10} />
          {error ? <ErrorState message={error} /> : null}
          <Button title="Verify" onPress={verify} loading={loading} style={{ marginTop: spacing.lg }} />
        </>
      ) : null}
      {stage === 'newPassword' ? (
        <>
          <Field label="New password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" hint="At least 8 characters, with letters and numbers." />
          {error ? <ErrorState message={error} /> : null}
          <Button title="Save password" onPress={save} loading={loading} style={{ marginTop: spacing.lg }} />
        </>
      ) : null}
    </Screen>
  );
}
