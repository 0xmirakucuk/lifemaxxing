import { listAreas } from '../db/repos/areas';
import { listAllMilestones, listAllRules, listGoals } from '../db/repos/goals';
import { logsSince } from '../db/repos/logs';
import { toLog, toMilestone, toSchedule } from '../db/repos/mappers';
import { scheduleContext } from '../db/repos/profile';
import type { AreaRow, GoalRow, GoalRuleRow, MilestoneRow } from '../db/types';
import { addDays, type DateKey } from '../domain/dates';
import { evaluatePeriod, history } from '../domain/progress';
import { isDailyLike, periodAt } from '../domain/recurrence';
import { goalStreak } from '../domain/streaks';
import type { GoalSchedule, PeriodProgress, ProgressLog } from '../domain/types';

export interface GoalView {
  goal: GoalRow;
  area: AreaRow | null;
  schedule: GoalSchedule;
  rule: GoalRuleRow | null; // rule active today (or the latest)
  current: PeriodProgress | null; // null when not scheduled today
  streak: { current: number; best: number };
  milestones: MilestoneRow[];
  xpReward: number;
}

const HISTORY_DAYS = 400;

/** Builds per-goal progress for the dashboard and lists. */
export function buildGoalViews(today: DateKey, opts: { areaId?: string; includeArchived?: boolean } = {}): GoalView[] {
  const ctx = scheduleContext();
  const goals = listGoals(opts);
  if (!goals.length) return [];
  const areas = new Map(listAreas(true).map((a) => [a.id, a]));
  const rulesBy = groupBy(listAllRules(), (r) => r.goal_id);
  const msBy = groupBy(listAllMilestones(), (m) => m.goal_id);
  const since = addDays(today, -HISTORY_DAYS);
  const logsBy = groupBy(logsSince(since).map(toLog), (l: ProgressLog) => l.goalId);
  return goals.map((goal) => {
    const rules = rulesBy.get(goal.id) ?? [];
    const schedule = toSchedule(goal, rules);
    const logs = logsBy.get(goal.id) ?? [];
    const milestones = msBy.get(goal.id) ?? [];
    const ms = milestones.map(toMilestone);
    const period = periodAt(schedule, today, ctx);
    const current = period ? evaluatePeriod(schedule, period, logs, ms) : null;
    const hist = goal.type === 'milestone' ? [] : history(schedule, maxDate(since, goal.start_date), today, logs, ms, ctx);
    const activeRuleId = period?.rule.id ?? schedule.rules[schedule.rules.length - 1]?.id;
    const rule = rules.find((r) => r.id === activeRuleId) ?? null;
    const rec = period?.rule.recurrence;
    const xpReward = goal.type === 'milestone' ? 50 : rec && isDailyLike(rec) ? 15 : 40;
    return {
      goal,
      area: goal.area_id ? (areas.get(goal.area_id) ?? null) : null,
      schedule,
      rule,
      current,
      streak: goalStreak(hist, today),
      milestones,
      xpReward,
    };
  });
}

function groupBy<T>(items: T[], key: (t: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const it of items) {
    const k = key(it);
    const arr = m.get(k);
    if (arr) arr.push(it);
    else m.set(k, [it]);
  }
  return m;
}

const maxDate = (a: string, b: string) => (a > b ? a : b);
