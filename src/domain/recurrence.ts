import {
  addDays,
  addMonths,
  diffDays,
  endOfMonth,
  maxKey,
  minKey,
  startOfMonth,
  startOfWeek,
  weekday,
  type DateKey,
  type Weekday,
} from './dates';
import type { GoalRule, GoalSchedule, Period, Recurrence } from './types';

export const FAR_FUTURE: DateKey = '9999-12-31';

export interface ScheduleContext {
  weekStart: Weekday;
}

export function sortRules(rules: GoalRule[]): GoalRule[] {
  return [...rules].sort((a, b) => (a.effectiveFrom < b.effectiveFrom ? -1 : a.effectiveFrom > b.effectiveFrom ? 1 : 0));
}

function ruleIndexAt(rules: GoalRule[], date: DateKey): number {
  let idx = -1;
  for (let i = 0; i < rules.length; i++) {
    if (rules[i].effectiveFrom <= date) idx = i;
    else break;
  }
  return idx;
}

/** Number of days in a period of this recurrence, if fixed. */
export function nominalPeriodDays(r: Recurrence): number | null {
  switch (r.kind) {
    case 'daily':
    case 'weekdays':
      return 1;
    case 'weekly':
      return 7 * r.interval;
    case 'everyNDays':
      return Math.max(1, Math.floor(r.n));
    default:
      return null;
  }
}

export function isDailyLike(r: Recurrence): boolean {
  return nominalPeriodDays(r) === 1;
}

/**
 * The raw (unclipped) period of a recurrence containing `date`, or null if the
 * recurrence does not schedule anything on that date.
 * `anchor` is the first day the rule applies (used for multi-week and N-day cycles).
 */
export function basePeriod(
  r: Recurrence,
  date: DateKey,
  anchor: DateKey,
  ctx: ScheduleContext,
): { start: DateKey; end: DateKey } | null {
  switch (r.kind) {
    case 'daily':
      return { start: date, end: date };
    case 'weekdays':
      return r.days.includes(weekday(date)) ? { start: date, end: date } : null;
    case 'weekly': {
      const ws = startOfWeek(date, ctx.weekStart);
      if (r.interval === 1) return { start: ws, end: addDays(ws, 6) };
      const anchorWeek = startOfWeek(anchor, ctx.weekStart);
      const weeks = Math.floor(diffDays(anchorWeek, ws) / 7);
      const offset = ((weeks % r.interval) + r.interval) % r.interval;
      const start = addDays(ws, -7 * offset);
      return { start, end: addDays(start, 7 * r.interval - 1) };
    }
    case 'monthly':
      return { start: startOfMonth(date), end: endOfMonth(date) };
    case 'everyNDays': {
      const n = Math.max(1, Math.floor(r.n));
      const d = diffDays(anchor, date);
      const block = Math.floor(d / n);
      const start = addDays(anchor, block * n);
      return { start, end: addDays(start, n - 1) };
    }
    case 'once':
    case 'range':
      return { start: anchor, end: FAR_FUTURE };
  }
}

/**
 * The period of a goal containing `date`, honoring rule versions and the goal's
 * start/end dates. Returns null if the goal is not scheduled on that date.
 */
export function periodAt(goal: GoalSchedule, date: DateKey, ctx: ScheduleContext): Period | null {
  if (date < goal.startDate) return null;
  if (goal.endDate && date > goal.endDate) return null;
  const rules = sortRules(goal.rules);
  if (rules.length === 0) return null;
  // The first rule always applies from the goal's start date.
  let idx = ruleIndexAt(rules, date);
  if (idx === -1) idx = 0;
  const rule = rules[idx];
  const ruleStart = idx === 0 ? minKey(rule.effectiveFrom, goal.startDate) : rule.effectiveFrom;
  const anchor = idx === 0 ? goal.startDate : rule.effectiveFrom;
  const raw = basePeriod(rule.recurrence, date, anchor, ctx);
  if (!raw) return null;
  const nextRule = rules[idx + 1];
  const segEnd = nextRule ? addDays(nextRule.effectiveFrom, -1) : FAR_FUTURE;
  const start = maxKey(maxKey(raw.start, ruleStart), goal.startDate);
  let end = minKey(raw.end, segEnd);
  if (goal.endDate) end = minKey(end, goal.endDate);
  if (start > end) return null;
  return { key: start, start, end, rule };
}

/** All periods overlapping [from, to], in chronological order. */
export function periodsBetween(
  goal: GoalSchedule,
  from: DateKey,
  to: DateKey,
  ctx: ScheduleContext,
): Period[] {
  const out: Period[] = [];
  let cursor = maxKey(from, goal.startDate);
  const last = goal.endDate ? minKey(to, goal.endDate) : to;
  let guard = 0;
  while (cursor <= last && guard++ < 20000) {
    const p = periodAt(goal, cursor, ctx);
    if (p) {
      out.push(p);
      if (p.end >= FAR_FUTURE) break;
      cursor = addDays(p.end, 1);
    } else {
      cursor = addDays(cursor, 1);
    }
  }
  return out;
}

/** Whether a goal should be shown as actionable on a given day. */
export function isScheduledOn(goal: GoalSchedule, date: DateKey, ctx: ScheduleContext): boolean {
  return periodAt(goal, date, ctx) !== null;
}

/**
 * When a goal's schedule or target is edited on `today`, the new rule takes
 * effect from the start of the period that contains today under the new
 * recurrence (so the current week/month is judged by the new target) — but
 * never earlier than the previous rule's start, so completed history is kept.
 */
export function effectiveFromForEdit(
  goal: GoalSchedule,
  newRecurrence: Recurrence,
  today: DateKey,
  ctx: ScheduleContext,
): DateKey {
  const rules = sortRules(goal.rules);
  const current = rules[Math.max(0, ruleIndexAt(rules, today))];
  if (!current) return goal.startDate;
  const currentStart = rules.indexOf(current) === 0 ? goal.startDate : current.effectiveFrom;
  if (today < goal.startDate) return goal.startDate;
  let candidate: DateKey = today;
  if (newRecurrence.kind === 'weekly' && newRecurrence.interval === 1) candidate = startOfWeek(today, ctx.weekStart);
  else if (newRecurrence.kind === 'monthly') candidate = startOfMonth(today);
  else if (newRecurrence.kind === 'once' || newRecurrence.kind === 'range') candidate = currentStart;
  return maxKey(candidate, currentStart);
}

/** Add/replace a rule version. Rules starting on or after `effectiveFrom` are superseded. */
export function applyRuleEdit(rules: GoalRule[], next: GoalRule): GoalRule[] {
  const kept = sortRules(rules).filter((r) => r.effectiveFrom < next.effectiveFrom);
  return [...kept, next];
}

export function describeRecurrence(r: Recurrence): string {
  switch (r.kind) {
    case 'daily':
      return 'Daily';
    case 'weekly':
      return r.interval === 2 ? 'Every two weeks' : 'Weekly';
    case 'monthly':
      return 'Monthly';
    case 'weekdays': {
      const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const sorted = [...r.days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
      if (sorted.length === 7) return 'Every day';
      return sorted.map((d) => names[d]).join(', ');
    }
    case 'everyNDays':
      return `Every ${r.n} days`;
    case 'once':
      return 'One-time';
    case 'range':
      return 'Date range';
  }
}

export function periodNoun(r: Recurrence): string {
  switch (r.kind) {
    case 'daily':
    case 'weekdays':
      return 'today';
    case 'weekly':
      return r.interval === 2 ? 'these two weeks' : 'this week';
    case 'monthly':
      return 'this month';
    case 'everyNDays':
      return `this ${r.n}-day block`;
    default:
      return 'overall';
  }
}

export { addMonths };
