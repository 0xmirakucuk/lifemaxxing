import { router } from 'expo-router';

/** Goes back, or to Home when the screen was opened directly (deep link / notification). */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/home');
}
