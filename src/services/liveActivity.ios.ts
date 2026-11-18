/**
 * iOS Live Activity for the focus timer. One activity at a time; every call reconciles what is on
 * screen with `next`. Calls are queued so start/update/end never overlap.
 */
import { requireOptionalNativeModule } from 'expo';
import type { LiveActivity } from 'expo-widgets';
import { sameActivity, staleDateMs, type FocusActivityProps } from '../domain/liveActivity';
import { isLiveActivityEnabled } from './liveActivitySettings';

/**
 * The widget module is native code: it exists in development and store builds, not in Expo Go.
 * Without it, importing expo-widgets throws, so the layout is loaded lazily and only when present.
 */
export const liveActivitySupported = requireOptionalNativeModule('ExpoWidgets') != null;

type Factory = typeof import('../widgets/FocusActivity').FocusActivity;
let factory: Factory | null = null;
function getFactory(): Factory {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  factory ??= (require('../widgets/FocusActivity') as typeof import('../widgets/FocusActivity')).FocusActivity;
  return factory;
}

const URL = 'lifemaxxing://focus';

let current: LiveActivity<FocusActivityProps> | null = null;
let shown: FocusActivityProps | null = null;
/** Set when the person swiped the activity away: stay hidden until this session ends. */
let dismissed = false;
let queue: Promise<void> = Promise.resolve();

export function syncLiveActivity(next: FocusActivityProps | null): Promise<void> {
  if (!liveActivitySupported) return Promise.resolve();
  queue = queue
    .then(() => apply(next))
    .catch((e) => console.warn('Live Activity sync failed', e));
  return queue;
}

async function apply(requested: FocusActivityProps | null) {
  const FocusActivity = getFactory();
  const next = isLiveActivityEnabled() ? requested : null;
  const instances = FocusActivity.getInstances();

  // Adopt an activity left over from a previous launch, or notice ours is gone.
  if (current && !instances.some((a) => a.getId() === current?.getId())) {
    // We started it and the system no longer lists it: swiped away (or the 8-hour limit).
    current = null;
    shown = null;
    dismissed = true;
  }
  if (!current && instances.length) {
    current = instances[0];
    shown = null; // unknown content: always send the first update
  }
  // Never more than one.
  for (const extra of instances) {
    if (extra.getId() !== current?.getId()) await extra.end('immediate');
  }

  if (!next) {
    dismissed = false; // a new session may show again
    if (current) await current.end('immediate');
    current = null;
    shown = null;
    return;
  }
  if (dismissed) return;
  if (current && sameActivity(shown, next)) return;

  const stale = staleDateMs(next);
  const staleDate = stale !== undefined ? new Date(stale) : undefined;
  if (current) {
    await current.update(next, staleDate);
  } else {
    try {
      current = FocusActivity.start(next, URL, staleDate);
    } catch {
      // Live Activities are turned off for the app in iOS Settings, or unsupported: stay quiet.
      return;
    }
  }
  shown = next;
}
