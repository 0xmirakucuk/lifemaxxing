import type { DateKey } from '../domain/dates';
import type { GoalType, LogSource, Priority, Recurrence } from '../domain/types';

interface Base {
  id: string;
  user_id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  server_updated_at?: string | null;
}

export type ThemePref = 'system' | 'light' | 'dark';

export interface ProfileRow extends Base {
  display_name: string | null;
  avatar_url: string | null;
  onboarded: boolean;
}

export interface PreferencesRow extends Base {
  theme: ThemePref;
  week_start: number;
  timezone: string;
  haptics: boolean;
}

export interface NotificationPrefsRow extends Base {
  enabled: boolean;
  goal_reminders: boolean;
  daily_reminder_time: string; // HH:MM
  event_reminders: boolean;
  timer_alerts: boolean;
  weekly_review: boolean;
  weekly_review_day: number; // 0-6
  weekly_review_time: string;
  quiet_start: string | null; // HH:MM
  quiet_end: string | null;
  /** null on rows created before these existed: treated as on. */
  streak_reminders: boolean | null;
  comeback_nudges: boolean | null;
  smart_timing: boolean | null;
}

export interface AreaRow extends Base {
  name: string;
  description: string | null;
  color: string;
  icon: string;
  cover: string;
  position: number;
  archived_at: string | null;
}

export interface TagRow extends Base {
  name: string;
  color: string | null;
}

export interface GoalRow extends Base {
  area_id: string | null;
  title: string;
  description: string | null;
  type: GoalType;
  priority: Priority;
  start_date: DateKey;
  end_date: DateKey | null;
  reminder_time: string | null;
  quick_amounts: number[] | null;
  position: number;
  archived_at: string | null;
}

export interface GoalRuleRow extends Base {
  goal_id: string;
  effective_from: DateKey;
  recurrence: Recurrence;
  target_value: number;
  unit: string;
}

export interface GoalTagRow extends Base {
  goal_id: string;
  tag_id: string;
}

export interface MilestoneRow extends Base {
  goal_id: string;
  title: string;
  position: number;
  completed_at: string | null;
}

export interface ProgressLogRow extends Base {
  goal_id: string;
  amount: number;
  occurred_at: string;
  local_date: DateKey;
  note: string | null;
  duration_minutes: number | null;
  activity_type: string | null;
  source: LogSource;
  source_ref: string | null;
}

export type EventKind = 'event' | 'task' | 'focus';
export type EventRecurrence = { kind: 'none' } | { kind: 'daily' } | { kind: 'weekly' } | { kind: 'monthly' };

export interface EventRow extends Base {
  title: string;
  description: string | null;
  kind: EventKind;
  start_at: string;
  end_at: string;
  all_day: boolean;
  area_id: string | null;
  goal_id: string | null;
  reminder_minutes: number | null;
  completed_at: string | null;
  recurrence: EventRecurrence | null;
  completed_dates: string[] | null; // per-occurrence completion for recurring events
  progress_log_id: string | null;
}

export interface NoteRow extends Base {
  title: string;
  body: string;
  area_id: string | null;
  goal_id: string | null;
  category: string | null;
  pinned: boolean;
  template: string | null;
}

export interface NoteTagRow extends Base {
  note_id: string;
  tag_id: string;
}

export interface FocusSessionRow extends Base {
  goal_id: string | null;
  event_id: string | null;
  mode: 'pomodoro' | 'stopwatch';
  started_at: string;
  ended_at: string;
  focus_seconds: number;
  planned_seconds: number | null;
  note: string | null;
}

export interface XpEventRow extends Base {
  source_key: string;
  amount: number;
  reason: string;
  revoked_at: string | null;
}
