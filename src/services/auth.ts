import * as Linking from 'expo-linking';
import { requireSupabase, supabase } from './supabase';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string | null {
  if (!email.trim()) return 'Enter your email.';
  if (!EMAIL_RE.test(email.trim())) return 'That email doesn’t look right.';
  return null;
}

export function validatePassword(pw: string): string | null {
  if (pw.length < 8) return 'Use at least 8 characters.';
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return 'Mix letters and numbers.';
  return null;
}

function friendly(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login')) return 'Email or password is incorrect.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'An account with this email already exists. Try logging in.';
  if (m.includes('email not confirmed')) return 'Please confirm your email first — check your inbox.';
  if (m.includes('network') || m.includes('fetch')) return 'Can’t reach the server. Check your connection.';
  if (m.includes('rate limit')) return 'Too many attempts. Please wait a moment.';
  return message;
}

async function wrap<R extends { data: unknown; error: { message: string } | null }>(p: Promise<R>): Promise<R['data']> {
  const { data, error } = await p;
  if (error) throw new Error(friendly(error.message));
  return data;
}

export async function signUp(email: string, password: string, displayName?: string) {
  const sb = requireSupabase();
  const data = await wrap(
    sb.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { display_name: displayName?.trim() || null }, emailRedirectTo: Linking.createURL('/') },
    }),
  );
  return { session: data.session, user: data.user, needsConfirmation: !data.session };
}

export async function signIn(email: string, password: string) {
  return wrap(requireSupabase().auth.signInWithPassword({ email: email.trim(), password }));
}

/** Sends a reset email. The email can contain a deep link and/or a 6-digit code ({{ .Token }}). */
export async function requestPasswordReset(email: string) {
  await wrap(requireSupabase().auth.resetPasswordForEmail(email.trim(), { redirectTo: Linking.createURL('/reset-password') }));
}

export async function verifyRecoveryCode(email: string, code: string) {
  return wrap(requireSupabase().auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'recovery' }));
}

export async function exchangeCode(code: string) {
  return wrap(requireSupabase().auth.exchangeCodeForSession(code));
}

export async function updatePassword(password: string) {
  return wrap(requireSupabase().auth.updateUser({ password }));
}

export async function signOutRemote() {
  if (supabase) await supabase.auth.signOut().catch(() => undefined);
}

/** Deletes the account server-side via a SECURITY DEFINER function limited to auth.uid(). */
export async function deleteRemoteAccount() {
  const sb = requireSupabase();
  const { error } = await sb.rpc('delete_my_account');
  if (error) throw new Error(friendly(error.message));
  await sb.auth.signOut().catch(() => undefined);
}

export async function currentSession() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session;
}

/**
 * Apple / Google sign-in (prepared, not enabled in the UI yet).
 * Wire this to `expo-apple-authentication` (identityToken) or Google Sign-In
 * (idToken) once provider credentials and native configuration exist, then
 * enable the provider in Supabase Auth. See README → "Apple & Google sign-in".
 */
export async function signInWithIdToken(provider: 'apple' | 'google', token: string, nonce?: string) {
  return wrap(requireSupabase().auth.signInWithIdToken({ provider, token, nonce }));
}
