import { kvGet, kvSet } from '../db/client';

/** Device-only preference (not synced), like the theme choice. On unless turned off. */
const KEY = 'live_activity_enabled';

export function isLiveActivityEnabled(): boolean {
  try {
    return kvGet(KEY) !== '0';
  } catch {
    return true;
  }
}

export function setLiveActivityEnabled(on: boolean) {
  kvSet(KEY, on ? '1' : '0');
}
