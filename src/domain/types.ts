import type { DateKey, Weekday } from './dates';

export type GoalType = 'quantitative' | 'binary' | 'milestone';
export type Priority = 'low' | 'medium' | 'high';

export type Recurrence =
  | { kind: 'daily' }
  | { kind: 'weekly'; interval: 1 | 2 } // weekly or every two weeks; no fixed weekdays
  | { kind: 'monthly' } // calendar month
  | { kind: 'weekdays'; days: Weekday[] } // specific weekdays, one period per selected day
  | { kind: 'everyNDays'; n: number } // rolling N-day blocks anchored at the rule start
  | { kind: 'once' } // one-time goal: a single period from start to (optional) end date
  | { kind: 'range' }; // semester / custom date range: single period start..end

/** A versioned scheduling rule. Editing a goal adds a new rule instead of mutating history. */
export interface GoalRule {
  id: string;
  goalId: string;
  effectiveFrom: DateKey;
  recurrence: Recurrence;
  targetValue: number;
  unit: string;
}

export interface GoalSchedule {
  id: string;
  type: GoalType;
  startDate: DateKey;
  endDate: DateKey | null;
  rules: GoalRule[]; // any order; normalized internally
}

export type LogSource = 'manual' | 'quick' | 'timer' | 'event';

export interface ProgressLog {
  id: string;
  goalId: string;
  amount: number;
  occurredAt: string; // ISO instant
  localDate: DateKey; // calendar date in the user's timezone when the activity happened
  source: LogSource;
  sourceRef: string | null; // e.g. focus:<sessionId> — unique per goal to prevent double counting
  deletedAt: string | null;
}

export interface Milestone {
  id: string;
  goalId: string;
  title: string;
  position: number;
  completedAt: string | null;
  deletedAt: string | null;
}

export interface Period {
  key: string; // stable identifier for the period (its start date)
  start: DateKey;
  end: DateKey; // inclusive
  rule: GoalRule;
}

export interface PeriodProgress {
  period: Period;
  value: number; // actual value (may exceed target)
  target: number;
  ratio: number; // value / target, uncapped
  complete: boolean;
}
