import { useEffect } from 'react';
import { AppState } from 'react-native';
import { getGoalFull } from '../db/repos/goals';
import { toActivityProps } from '../domain/liveActivity';
import { liveActivitySupported, syncLiveActivity } from '../services/liveActivity';
import { useTimer } from '../stores/timer';
import { useUi } from '../stores/ui';
import { palettes } from '../theme/tokens';

/** Pushes the current timer state to the Live Activity (no-op where unsupported). */
export function syncLiveActivityNow() {
  if (!liveActivitySupported) return;
  const s = useTimer.getState();
  const style = useUi.getState().themeStyle;
  let goalTitle: string | null = null;
  try {
    goalTitle = s.goalId ? getGoalFull(s.goalId)?.goal.title ?? null : null;
  } catch {
    // DB not ready yet; the next sync fills it in.
  }
  const props = toActivityProps(s, Date.now(), {
    goalTitle,
    completedPomodoros: s.completedPomodoros,
    // The activity is always dark, so it takes the dark palette's loud color.
    accent: palettes[style].dark.cta,
    sparkle: style === 'coral',
  });
  void syncLiveActivity(props);
}

/**
 * Keeps the lock screen / Dynamic Island timer in step with the focus timer. Mount once, after the
 * timer store is hydrated. Only state transitions are sent; the system draws the countdown.
 */
export function useLiveActivitySync(ready: boolean) {
  useEffect(() => {
    if (!ready || !liveActivitySupported) return;
    syncLiveActivityNow();
    const unTimer = useTimer.subscribe((s, prev) => {
      if (
        s.phase !== prev.phase ||
        s.running !== prev.running ||
        s.mode !== prev.mode ||
        s.goalId !== prev.goalId ||
        s.completedPomodoros !== prev.completedPomodoros ||
        s.accumulatedFocusMs !== prev.accumulatedFocusMs
      ) {
        syncLiveActivityNow();
      }
    });
    const unUi = useUi.subscribe((s, prev) => {
      if (s.themeStyle !== prev.themeStyle) syncLiveActivityNow();
    });
    // Coming back to the app: pick up a finished phase or an activity the person swiped away.
    const app = AppState.addEventListener('change', (st) => st === 'active' && syncLiveActivityNow());
    return () => {
      unTimer();
      unUi();
      app.remove();
    };
  }, [ready]);
}
