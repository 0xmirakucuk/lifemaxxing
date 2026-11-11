import { pickCopy, type Lang } from './notificationCopy';
import { inQuietHours } from './quietHours';

/**
 * Engagement notifications (daily reminder, streak at risk, come-back), planned
 * as a pure function of the current state so it can be unit tested.
 *
 * Local notifications cannot check data when they fire, so the next 7 days are
 * planned assuming the app is NOT opened again. The plan is rebuilt on every app
 * open and data change, so anything that no longer applies is cancelled.
 *
 * Rules (DESIGN/notification plan):
 *  - At most 2 per day: one daily reminder + one evening streak reminder.
 *  - Today's streak reminder only if there is no activity today.
 *  - 1–2 days after the last open: normal flow. Day 3: one come-back nudge
 *    instead. Day 7: a final, gentler one. After that: nothing.
 *  - Quiet hours: daily/come-back move to when quiet hours end; streak is skipped.
 */

export interface EngagementPrefs {
  daily: boolean;
  smartTiming: boolean;
  dailyTime: string; // HH:MM, used when smart timing is off or there is not enough history
  streak: boolean;
  comeback: boolean;
  quietStart: string | null;
  quietEnd: string | null;
}

export interface EngagementState {
  now: Date; // device-local
  lang: Lang;
  name?: string | null;
  lastActive: Date; // last time the app was opened
  todayActive: boolean; // any progress or focus today
  todayOpen: number; // today's quests not yet complete
  streak: number; // activity streak, counting today if active, else ending yesterday
  logMinutes: number[]; // minute-of-day of recent manual logs (for smart timing)
}

export interface EngagementNotification {
  ref: string;
  at: Date;
  title: string;
  body: string;
  url: string;
}

export const STREAK_TIME = 20 * 60 + 30; // 20:30
export const PLAN_DAYS = 7;
const MIN_HISTORY = 5;
const SMART_EARLY = 60; // remind about an hour before the usual time
const SMART_MIN = 8 * 60;
const SMART_MAX = 20 * 60;

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

/** Daily reminder time in minutes: learned from history, else the chosen time. */
export function reminderMinute(prefs: Pick<EngagementPrefs, 'smartTiming' | 'dailyTime'>, logMinutes: number[]): number {
  if (!prefs.smartTiming || logMinutes.length < MIN_HISTORY) return toMin(prefs.dailyTime || '09:00');
  const sorted = [...logMinutes].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const target = Math.round((median - SMART_EARLY) / 5) * 5;
  return Math.min(SMART_MAX, Math.max(SMART_MIN, target));
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dayNumber = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
const daysBetween = (a: Date, b: Date) => dayNumber(b) - dayNumber(a);
const atMinute = (day: Date, minute: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(minute / 60), minute % 60);

function outOfQuiet(minute: number, prefs: EngagementPrefs): number {
  return inQuietHours(minute, prefs.quietStart, prefs.quietEnd) && prefs.quietEnd ? toMin(prefs.quietEnd) : minute;
}

export function planEngagement(state: EngagementState, prefs: EngagementPrefs): EngagementNotification[] {
  const out: EngagementNotification[] = [];
  const today = startOfDay(state.now);
  const dailyMin = outOfQuiet(reminderMinute(prefs, state.logMinutes), prefs);
  // The streak nudge only makes sense after the daily reminder, with some room.
  const streakAllowed = prefs.streak && !inQuietHours(STREAK_TIME, prefs.quietStart, prefs.quietEnd) && dailyMin <= STREAK_TIME - 60;

  for (let d = 0; d < PLAN_DAYS; d++) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + d);
    const gap = daysBetween(state.lastActive, day);
    const n = dayNumber(day);
    const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
    const push = (kind: string, minute: number, copy: { title: string; body: string }) => {
      const at = atMinute(day, minute);
      if (at.getTime() <= state.now.getTime() + 60_000) return; // past or too soon
      out.push({ ref: `engage:${kind}:${key}`, at, ...copy, url: '/home' });
    };

    if (gap <= 2) {
      if (prefs.daily) {
        const isToday = d === 0;
        const allDoneToday = isToday && state.todayActive && state.todayOpen === 0;
        if (!allDoneToday) {
          const copy = isToday && state.todayOpen > 0
            ? pickCopy(state.lang, 'dailyCount', n, { name: state.name, count: state.todayOpen })
            : pickCopy(state.lang, 'dailyGeneric', n, { name: state.name });
          push('daily', dailyMin, copy);
        }
      }
      if (streakAllowed && !(d === 0 && state.todayActive)) {
        // Streak still alive at that evening: today (ending yesterday), or tomorrow if active today.
        const alive = d === 0 ? state.streak : d === 1 && state.todayActive ? state.streak : 0;
        const kind = alive >= 2 ? 'streakKeep' : 'streakStart';
        push('streak', STREAK_TIME, pickCopy(state.lang, kind, n, { name: state.name, streak: alive }));
      }
    } else if (prefs.comeback && (gap === 3 || gap === 7)) {
      push(`comeback${gap}`, dailyMin, pickCopy(state.lang, gap === 3 ? 'comeback1' : 'comeback2', n, { name: state.name }));
    }
  }
  return out;
}
