import { addDays, type DateKey } from './dates';
import type { PeriodProgress } from './types';

/**
 * Streaks are counted in completed recurrence periods (days for daily goals,
 * weeks for weekly goals …). The current period never breaks a streak while
 * it is still in progress.
 */
export function goalStreak(results: PeriodProgress[], today: DateKey): { current: number; best: number } {
  const sorted = [...results].sort((a, b) => (a.period.start < b.period.start ? -1 : 1));
  let best = 0;
  let run = 0;
  for (const r of sorted) {
    if (r.complete) {
      run++;
      best = Math.max(best, run);
    } else if (r.period.end < today) {
      run = 0;
    }
  }
  let current = 0;
  for (let i = sorted.length - 1; i >= 0; i--) {
    const r = sorted[i];
    if (r.complete) current++;
    else if (r.period.end >= today && i === sorted.length - 1) continue; // in-progress period
    else break;
  }
  return { current, best: Math.max(best, current) };
}

/** Consecutive active days (any logged progress or focus). Today may still be empty. */
export function activityStreak(activeDays: Set<DateKey>, today: DateKey): number {
  let day = activeDays.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (activeDays.has(day)) {
    count++;
    day = addDays(day, -1);
  }
  return count;
}
