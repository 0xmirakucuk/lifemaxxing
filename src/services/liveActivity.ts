/**
 * Lock screen / Dynamic Island timer. Live Activities exist only on iOS; see liveActivity.ios.ts.
 * Android (ongoing notification) is phase 2 in docs/focus-live-activity.md.
 */
import type { FocusActivityProps } from '../domain/liveActivity';

export const liveActivitySupported = false;

export function syncLiveActivity(_next: FocusActivityProps | null): Promise<void> {
  return Promise.resolve();
}
