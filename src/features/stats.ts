import { activeDays } from '../db/repos/logs';
import { sessionsSince } from '../db/repos/focus';
import { listAllMilestones, listAllRules, listGoals } from '../db/repos/goals';
import { logsSince } from '../db/repos/logs';
import { toLog, toMilestone, toSchedule } from '../db/repos/mappers';
import { scheduleContext, userTimeZone } from '../db/repos/profile';
import { xpByDay } from '../db/repos/xp';
import { addDays, eachDay, endOfWeek, startOfWeek, toDateKey, type DateKey } from '../domain/dates';
import { evaluatePeriod, history } from '../domain/progress';
import { isDailyLike, periodsBetween } from '../domain/recurrence';
import { activityStreak } from '../domain/streaks';

export interface DayStat {
  date: DateKey;
  scheduled: number; // daily-style goal occurrences scheduled that day
  completed: number;
  focusMinutes: number;
  xp: number;
}

/**
 * Daily completion uses only day-sized periods (daily / weekday goals);
 * weekly, monthly and milestone goals are judged per their own period.
 */
export function dailyStats(from: DateKey, to: DateKey): DayStat[] {
  const ctx = scheduleContext();
  const tz = userTimeZone();
  const goals = listGoals({ includeArchived: true });
  const rules = listAllRules();
  const ms = listAllMilestones().map(toMilestone);
  const logs = logsSince(addDays(from, -1)).map(toLog);
  const days = eachDay(from, to);
  const map = new Map<DateKey, DayStat>(days.map((d) => [d, { date: d, scheduled: 0, completed: 0, focusMinutes: 0, xp: 0 }]));
  for (const g of goals) {
    if (g.type === 'milestone') continue;
    const s = toSchedule(g, rules.filter((r) => r.goal_id === g.id));
    for (const p of periodsBetween(s, from, to, ctx)) {
      if (!isDailyLike(p.rule.recurrence)) continue;
      const st = map.get(p.start);
      if (!st) continue;
      st.scheduled++;
      if (evaluatePeriod(s, p, logs, ms).complete) st.completed++;
    }
  }
  for (const f of sessionsSince(new Date(`${addDays(from, -1)}T00:00:00Z`).toISOString())) {
    const st = map.get(toDateKey(f.started_at, tz));
    if (st) st.focusMinutes += Math.round(f.focus_seconds / 60);
  }
  const xp = xpByDay(from);
  for (const [d, v] of Object.entries(xp)) {
    const st = map.get(d);
    if (st) st.xp += v;
  }
  return days.map((d) => map.get(d)!);
}

export interface PeriodGoalStat {
  goalId: string;
  title: string;
  areaId: string | null;
  type: string;
  rate: number; // completion rate over judged periods
  periods: number;
  completed: number;
  currentRatio: number;
  streak: number;
}

export function goalStats(today: DateKey, lookbackDays = 56): PeriodGoalStat[] {
  const ctx = scheduleContext();
  const from = addDays(today, -lookbackDays);
  const rules = listAllRules();
  const ms = listAllMilestones().map(toMilestone);
  const logs = logsSince(addDays(from, -31)).map(toLog);
  return listGoals().map((g) => {
    const s = toSchedule(g, rules.filter((r) => r.goal_id === g.id));
    if (g.type === 'milestone') {
      const mine = ms.filter((m) => m.goalId === g.id && !m.deletedAt);
      const done = mine.filter((m) => m.completedAt).length;
      const ratio = mine.length ? done / mine.length : 0;
      return { goalId: g.id, title: g.title, areaId: g.area_id, type: g.type, rate: ratio, periods: mine.length, completed: done, currentRatio: ratio, streak: 0 };
    }
    const hist = history(s, from > g.start_date ? from : g.start_date, today, logs, ms, ctx);
    const judged = hist.filter((h) => h.period.end < today || h.complete);
    const completed = judged.filter((h) => h.complete).length;
    let streak = 0;
    for (let i = hist.length - 1; i >= 0; i--) {
      if (hist[i].complete) streak++;
      else if (i === hist.length - 1 && hist[i].period.end >= today) continue;
      else break;
    }
    return {
      goalId: g.id,
      title: g.title,
      areaId: g.area_id,
      type: g.type,
      rate: judged.length ? completed / judged.length : 0,
      periods: judged.length,
      completed,
      currentRatio: hist[hist.length - 1]?.ratio ?? 0,
      streak,
    };
  });
}

export function weekSnapshot(today: DateKey, weekStart: 0 | 1 | 2 | 3 | 4 | 5 | 6) {
  const start = startOfWeek(today, weekStart);
  const end = endOfWeek(today, weekStart);
  const days = dailyStats(start, today);
  const scheduled = days.reduce((a, d) => a + d.scheduled, 0);
  const completed = days.reduce((a, d) => a + d.completed, 0);
  return {
    start,
    end,
    days,
    completionRate: scheduled ? completed / scheduled : 0,
    completed,
    scheduled,
    focusMinutes: days.reduce((a, d) => a + d.focusMinutes, 0),
    xp: days.reduce((a, d) => a + d.xp, 0),
  };
}

export function currentActivityStreak(today: DateKey): number {
  return activityStreak(activeDays(addDays(today, -400)), today);
}
