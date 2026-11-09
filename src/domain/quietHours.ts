const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

/** Whether a minute-of-day falls inside quiet hours (handles windows past midnight). */
export function inQuietHours(minuteOfDay: number, quietStart: string | null, quietEnd: string | null): boolean {
  if (!quietStart || !quietEnd) return false;
  const s = toMin(quietStart);
  const e = toMin(quietEnd);
  if (s === e) return false;
  return s < e ? minuteOfDay >= s && minuteOfDay < e : minuteOfDay >= s || minuteOfDay < e;
}

/** Moves a reminder time out of quiet hours to when quiet hours end. */
export function respectQuiet(hhmm: string, prefs: { quiet_start: string | null; quiet_end: string | null }): string {
  return inQuietHours(toMin(hhmm), prefs.quiet_start, prefs.quiet_end) ? (prefs.quiet_end as string) : hhmm;
}
