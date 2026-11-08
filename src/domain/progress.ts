import { periodAt, periodsBetween, type ScheduleContext } from './recurrence';
import type { DateKey } from './dates';
import type { GoalSchedule, Milestone, Period, PeriodProgress, ProgressLog } from './types';

export const activeLogs = (logs: ProgressLog[]) => logs.filter((l) => !l.deletedAt);
export const activeMilestones = (ms: Milestone[]) =>
  ms.filter((m) => !m.deletedAt).sort((a, b) => a.position - b.position);

/**
 * Inserts a log, refusing duplicates. A duplicate is the same log id, or a log
 * with the same non-null sourceRef for the same goal (e.g. the same focus
 * session or calendar event recorded twice).
 */
export function addLogDeduped(
  logs: ProgressLog[],
  log: ProgressLog,
): { logs: ProgressLog[]; added: boolean; reason?: 'duplicate-id' | 'duplicate-source' } {
  if (logs.some((l) => l.id === log.id)) return { logs, added: false, reason: 'duplicate-id' };
  if (
    log.sourceRef &&
    logs.some((l) => !l.deletedAt && l.goalId === log.goalId && l.sourceRef === log.sourceRef)
  ) {
    return { logs, added: false, reason: 'duplicate-source' };
  }
  return { logs: [...logs, log], added: true };
}

export function sumInPeriod(logs: ProgressLog[], goalId: string, period: { start: DateKey; end: DateKey }): number {
  let total = 0;
  for (const l of logs) {
    if (l.deletedAt || l.goalId !== goalId) continue;
    if (l.localDate >= period.start && l.localDate <= period.end) total += l.amount;
  }
  return total;
}

export function milestoneProgress(milestones: Milestone[]): { done: number; total: number; ratio: number } {
  const ms = activeMilestones(milestones);
  const done = ms.filter((m) => m.completedAt).length;
  return { done, total: ms.length, ratio: ms.length === 0 ? 0 : done / ms.length };
}

/** Evaluates one period with logic appropriate to the goal type. */
export function evaluatePeriod(
  goal: GoalSchedule,
  period: Period,
  logs: ProgressLog[],
  milestones: Milestone[] = [],
): PeriodProgress {
  if (goal.type === 'milestone') {
    const mp = milestoneProgress(milestones.filter((m) => m.goalId === goal.id));
    return {
      period,
      value: mp.done,
      target: mp.total,
      ratio: mp.ratio,
      complete: mp.total > 0 && mp.done >= mp.total,
    };
  }
  const value = sumInPeriod(logs, goal.id, period);
  if (goal.type === 'binary') {
    const complete = value > 0;
    return { period, value: complete ? 1 : 0, target: 1, ratio: complete ? 1 : 0, complete };
  }
  const target = Math.max(0, period.rule.targetValue);
  const ratio = target === 0 ? (value > 0 ? 1 : 0) : value / target;
  return { period, value, target, ratio, complete: target === 0 ? value > 0 : value >= target };
}

export function progressOn(
  goal: GoalSchedule,
  date: DateKey,
  logs: ProgressLog[],
  milestones: Milestone[],
  ctx: ScheduleContext,
): PeriodProgress | null {
  const p = periodAt(goal, date, ctx);
  return p ? evaluatePeriod(goal, p, logs, milestones) : null;
}

export function history(
  goal: GoalSchedule,
  from: DateKey,
  to: DateKey,
  logs: ProgressLog[],
  milestones: Milestone[],
  ctx: ScheduleContext,
): PeriodProgress[] {
  return periodsBetween(goal, from, to, ctx).map((p) => evaluatePeriod(goal, p, logs, milestones));
}

/** Completion rate across periods that have ended (or the current one if complete). */
export function completionRate(results: PeriodProgress[], today: DateKey): number {
  const judged = results.filter((r) => r.period.end < today || r.complete);
  if (judged.length === 0) return 0;
  return judged.filter((r) => r.complete).length / judged.length;
}

export function formatAmount(value: number, unit: string): string {
  const rounded = Math.round(value * 10) / 10;
  const u = unit.trim();
  if (u === 'minutes' && rounded >= 60) {
    const h = Math.floor(rounded / 60);
    const m = Math.round(rounded % 60);
    return m ? `${h}h ${m}m` : `${h}h`;
  }
  const n = rounded >= 1000 ? rounded.toLocaleString('en-US') : String(rounded);
  return u ? `${n} ${u}` : n;
}
