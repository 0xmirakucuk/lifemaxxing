import type { GoalRule, GoalSchedule, GoalType, ProgressLog, Recurrence } from '../src/domain/types';

let n = 0;
export function rule(recurrence: Recurrence, targetValue = 1, effectiveFrom = '2026-01-01', unit = 'minutes'): GoalRule {
  return { id: `r${++n}`, goalId: 'g1', effectiveFrom, recurrence, targetValue, unit };
}
export function goal(rules: GoalRule[], type: GoalType = 'quantitative', startDate = '2026-01-01', endDate: string | null = null): GoalSchedule {
  return { id: 'g1', type, startDate, endDate, rules };
}
export function log(localDate: string, amount = 1, extra: Partial<ProgressLog> = {}): ProgressLog {
  return {
    id: `l${++n}`, goalId: 'g1', amount, localDate, occurredAt: `${localDate}T10:00:00Z`,
    source: 'manual', sourceRef: null, deletedAt: null, ...extra,
  };
}
export const MON = { weekStart: 1 as const };
export const SUN = { weekStart: 0 as const };
