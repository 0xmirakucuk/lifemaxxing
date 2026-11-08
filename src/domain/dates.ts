/**
 * Calendar-date utilities operating on timezone-free "date keys" (YYYY-MM-DD).
 *
 * All period math (days, weeks, months) is done on date keys so that results
 * do not depend on device timezone or DST transitions. Timestamps are converted
 * to date keys exactly once, using the user's configured IANA timezone.
 */

export type DateKey = string; // YYYY-MM-DD
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sunday

const KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isDateKey(value: unknown): value is DateKey {
  if (typeof value !== 'string') return false;
  const m = KEY_RE.exec(value);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}

function toUtc(key: DateKey): Date {
  const m = KEY_RE.exec(key);
  if (!m) throw new Error(`Invalid date key: ${key}`);
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
}

function fromUtc(d: Date): DateKey {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${String(y).padStart(4, '0')}-${m}-${day}`;
}

export function makeKey(year: number, month1: number, day: number): DateKey {
  return fromUtc(new Date(Date.UTC(year, month1 - 1, day)));
}

export function parts(key: DateKey): { year: number; month: number; day: number } {
  const d = toUtc(key);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

export function addDays(key: DateKey, n: number): DateKey {
  const d = toUtc(key);
  d.setUTCDate(d.getUTCDate() + n);
  return fromUtc(d);
}

/** Whole days from a to b (b - a). */
export function diffDays(a: DateKey, b: DateKey): number {
  return Math.round((toUtc(b).getTime() - toUtc(a).getTime()) / 86_400_000);
}

export function weekday(key: DateKey): Weekday {
  return toUtc(key).getUTCDay() as Weekday;
}

export function startOfWeek(key: DateKey, weekStart: Weekday = 1): DateKey {
  const offset = (weekday(key) - weekStart + 7) % 7;
  return addDays(key, -offset);
}

export function endOfWeek(key: DateKey, weekStart: Weekday = 1): DateKey {
  return addDays(startOfWeek(key, weekStart), 6);
}

export function startOfMonth(key: DateKey): DateKey {
  const { year, month } = parts(key);
  return makeKey(year, month, 1);
}

export function endOfMonth(key: DateKey): DateKey {
  const { year, month } = parts(key);
  // Day 0 of next month = last day of this month.
  return makeKey(year, month + 1, 0);
}

export function daysInMonth(key: DateKey): number {
  return parts(endOfMonth(key)).day;
}

/** Calendar-aware month addition; clamps the day (Jan 31 + 1 month = Feb 28/29). */
export function addMonths(key: DateKey, n: number): DateKey {
  const { year, month, day } = parts(key);
  const first = makeKey(year, month + n, 1);
  return makeKey(parts(first).year, parts(first).month, Math.min(day, daysInMonth(first)));
}

export function compare(a: DateKey, b: DateKey): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function minKey(a: DateKey, b: DateKey): DateKey {
  return a <= b ? a : b;
}

export function maxKey(a: DateKey, b: DateKey): DateKey {
  return a >= b ? a : b;
}

export function inRange(key: DateKey, start: DateKey, end: DateKey): boolean {
  return key >= start && key <= end;
}

export function eachDay(start: DateKey, end: DateKey): DateKey[] {
  const out: DateKey[] = [];
  for (let k = start; k <= end; k = addDays(k, 1)) out.push(k);
  return out;
}

const formatterCache = new Map<string, Intl.DateTimeFormat>();

/** Converts an instant to the calendar date in the given IANA timezone. */
export function toDateKey(instant: Date | string | number, timeZone?: string): DateKey {
  const date = instant instanceof Date ? instant : new Date(instant);
  if (timeZone) {
    try {
      let fmt = formatterCache.get(timeZone);
      if (!fmt) {
        fmt = new Intl.DateTimeFormat('en-CA', {
          timeZone,
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        });
        formatterCache.set(timeZone, fmt);
      }
      const p = fmt.formatToParts(date);
      const get = (t: string) => p.find((x) => x.type === t)?.value ?? '';
      const key = `${get('year')}-${get('month')}-${get('day')}`;
      if (isDateKey(key)) return key;
    } catch {
      // Unknown timezone or missing Intl support: fall back to device local time.
    }
  }
  return makeKey(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/** Local Date object at noon of a date key (safe for display formatting). */
export function keyToLocalDate(key: DateKey, hours = 12, minutes = 0): Date {
  const { year, month, day } = parts(key);
  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const weekdayShort = (d: number) => WEEKDAYS[d];
export const weekdayLong = (d: number) => WEEKDAYS_LONG[d];
export const monthShort = (m1: number) => MONTHS[m1 - 1];
export const monthLong = (m1: number) => MONTHS_LONG[m1 - 1];

export function formatKey(key: DateKey, style: 'short' | 'long' | 'weekday' = 'short'): string {
  const { year, month, day } = parts(key);
  if (style === 'weekday') return `${WEEKDAYS_LONG[weekday(key)]}, ${MONTHS_LONG[month - 1]} ${day}`;
  if (style === 'long') return `${MONTHS_LONG[month - 1]} ${day}, ${year}`;
  return `${MONTHS[month - 1]} ${day}`;
}

export function formatTime(iso: string | Date): string {
  const d = iso instanceof Date ? iso : new Date(iso);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}
