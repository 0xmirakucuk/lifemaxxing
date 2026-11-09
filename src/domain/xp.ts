import { isDailyLike, periodsBetween, type ScheduleContext } from './recurrence';
import { activeMilestones, evaluatePeriod } from './progress';
import type { DateKey } from './dates';
import type { GoalSchedule, Milestone, ProgressLog } from './types';

/** Configurable initial reward values. */
export const XP_REWARDS = {
  dailyGoal: 15,
  periodGoal: 40, // weekly / biweekly / monthly / multi-day targets
  focusSession: 10,
  milestone: 50,
  oneTimeGoal: 40,
} as const;

export const MIN_QUALIFYING_FOCUS_SECONDS = 10 * 60;

export interface XpEvent {
  id: string;
  sourceKey: string; // unique per user; the idempotency key
  amount: number;
  reason: string;
  revokedAt: string | null;
}

export interface DesiredXp {
  sourceKey: string;
  amount: number;
  reason: string;
}

export const goalScope = (goalId: string) => `goal:${goalId}:`;
export const milestoneKey = (milestoneId: string) => `milestone:${milestoneId}`;
export const focusKey = (sessionId: string) => `focus:${sessionId}`;

/** All XP a goal should currently have earned, derived from its full history. */
export function desiredGoalXp(
  goal: GoalSchedule,
  logs: ProgressLog[],
  milestones: Milestone[],
  today: DateKey,
  ctx: ScheduleContext,
): DesiredXp[] {
  const out: DesiredXp[] = [];
  if (goal.type === 'milestone') {
    for (const m of activeMilestones(milestones.filter((x) => x.goalId === goal.id))) {
      if (m.completedAt) {
        out.push({ sourceKey: milestoneKey(m.id), amount: XP_REWARDS.milestone, reason: `Milestone: ${m.title}` });
      }
    }
    return out;
  }
  for (const period of periodsBetween(goal, goal.startDate, today, ctx)) {
    const res = evaluatePeriod(goal, period, logs, milestones);
    if (!res.complete) continue;
    const r = period.rule.recurrence;
    const amount =
      r.kind === 'once' || r.kind === 'range'
        ? XP_REWARDS.oneTimeGoal
        : isDailyLike(r)
          ? XP_REWARDS.dailyGoal
          : XP_REWARDS.periodGoal;
    out.push({ sourceKey: `${goalScope(goal.id)}${period.key}`, amount, reason: 'Goal completed' });
  }
  return out;
}

export interface XpReconciliation {
  insert: DesiredXp[]; // brand-new reward keys
  revive: XpEvent[]; // previously revoked rewards that are earned again (same row, no duplicate)
  revoke: XpEvent[]; // rewards no longer earned (progress reversed or deleted)
  update: { event: XpEvent; amount: number }[]; // reward value changed
}

/**
 * Idempotent reconciliation between existing XP events within a scope and
 * the rewards that should exist. Running it twice yields no further changes.
 * `inScope` decides which existing events this reconciliation owns.
 */
export function reconcileXp(
  existing: XpEvent[],
  desired: DesiredXp[],
  inScope: (sourceKey: string) => boolean,
): XpReconciliation {
  const result: XpReconciliation = { insert: [], revive: [], revoke: [], update: [] };
  const byKey = new Map(existing.map((e) => [e.sourceKey, e]));
  const desiredKeys = new Set<string>();
  for (const d of desired) {
    if (desiredKeys.has(d.sourceKey)) continue;
    desiredKeys.add(d.sourceKey);
    const e = byKey.get(d.sourceKey);
    if (!e) result.insert.push(d);
    else if (e.revokedAt) result.revive.push(e);
    else if (e.amount !== d.amount) result.update.push({ event: e, amount: d.amount });
  }
  for (const e of existing) {
    if (!inScope(e.sourceKey) || e.revokedAt) continue;
    if (!desiredKeys.has(e.sourceKey)) result.revoke.push(e);
  }
  return result;
}

export function totalXp(events: XpEvent[]): number {
  return events.reduce((sum, e) => (e.revokedAt ? sum : sum + e.amount), 0);
}

export function goalXpScope(goalId: string, milestoneIds: string[]): (key: string) => boolean {
  const ms = new Set(milestoneIds.map(milestoneKey));
  return (key) => key.startsWith(goalScope(goalId)) || ms.has(key);
}
