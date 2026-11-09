import { sortRules } from '../../domain/recurrence';
import type { GoalSchedule, Milestone, ProgressLog } from '../../domain/types';
import type { GoalRow, GoalRuleRow, MilestoneRow, ProgressLogRow } from '../types';

export function toSchedule(goal: GoalRow, rules: GoalRuleRow[]): GoalSchedule {
  return {
    id: goal.id,
    type: goal.type,
    startDate: goal.start_date,
    endDate: goal.end_date,
    rules: sortRules(
      rules
        .filter((r) => !r.deleted_at)
        .map((r) => ({
          id: r.id,
          goalId: r.goal_id,
          effectiveFrom: r.effective_from,
          recurrence: r.recurrence,
          targetValue: r.target_value,
          unit: r.unit,
        })),
    ),
  };
}

export const toMilestone = (m: MilestoneRow): Milestone => ({
  id: m.id,
  goalId: m.goal_id,
  title: m.title,
  position: m.position,
  completedAt: m.completed_at,
  deletedAt: m.deleted_at,
});

export const toLog = (l: ProgressLogRow): ProgressLog => ({
  id: l.id,
  goalId: l.goal_id,
  amount: l.amount,
  occurredAt: l.occurred_at,
  localDate: l.local_date,
  source: l.source,
  sourceRef: l.source_ref,
  deletedAt: l.deleted_at,
});
