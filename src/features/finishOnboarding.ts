import { updateProfile } from '../db/repos/profile';
import { haptic } from '../services/haptics';
import { useOnboarding } from '../stores/onboarding';
import { useSession } from '../stores/session';

/** Marks onboarding done; the root navigator then shows the tabs. */
export function finishOnboarding() {
  updateProfile({ onboarded: true });
  haptic.success();
  useOnboarding.getState().reset();
  useSession.getState().completeOnboarding();
}
