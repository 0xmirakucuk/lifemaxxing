import { isDateKey, toDateKey } from '../../domain/dates';
import type { LogSource } from '../../domain/types';
import { all, first, getRow, insertRow, listRows, requireUserId, softDelete, updateRow } from '../client';
import type { ProgressLogRow } from '../types';
import { today, userTimeZone } from './profile';
import { recomputeGoalXp } from './xp';

export interface LogInput {
  goalId: string;
  amount: number;
  localDate?: string; // backdating: calendar day the activity happened
  occurredAt?: string;
  note?: string | null;
  durationMinutes?: number | null;
  activityType?: string | null;
  source?: LogSource;
  sourceRef?: string | null;
}

export class DuplicateLogError extends Error {
  constructor() {
    super('This activity has already been recorded for this goal.');
  }
}

export function findLogBySource(goalId: string, sourceRef: string): ProgressLogRow | null {
  return first<ProgressLogRow>(
    'SELECT * FROM progress_logs WHERE goal_id = ? AND source_ref = ? AND deleted_at IS NULL',
    [goalId, sourceRef],
  );
}

/**
 * Records progress. Every log gets a unique id; logs that come from a timer
 * session or calendar event carry a sourceRef, and a second log with the same
 * sourceRef for the same goal is rejected, so nothing is ever double-counted.
 */
export function addLog(input: LogInput): ProgressLogRow {
  if (!Number.isFinite(input.amount) || input.amount < 0) throw new Error('Enter a valid amount.');
  if (input.localDate && !isDateKey(input.localDate)) throw new Error('Invalid date.');
  if (input.sourceRef && findLogBySource(input.goalId, input.sourceRef)) throw new DuplicateLogError();
  const occurredAt = input.occurredAt ?? new Date().toISOString();
  const localDate = input.localDate ?? toDateKey(occurredAt, userTimeZone());
  const row = insertRow<ProgressLogRow>('progress_logs', {
    goal_id: input.goalId,
    amount: input.amount,
    occurred_at: occurredAt,
    local_date: localDate,
    note: input.note?.trim() || null,
    duration_minutes: input.durationMinutes ?? null,
    activity_type: input.activityType?.trim() || null,
    source: input.source ?? 'manual',
    source_ref: input.sourceRef ?? null,
  });
  recomputeGoalXp(input.goalId);
  return row;
}

export function updateLog(id: string, patch: { amount?: number; localDate?: string; note?: string | null; durationMinutes?: number | null; activityType?: string | null }) {
  const log = getRow<ProgressLogRow>('progress_logs', id);
  if (!log) return;
  if (patch.amount !== undefined && (!Number.isFinite(patch.amount) || patch.amount < 0)) throw new Error('Enter a valid amount.');
  if (patch.localDate && !isDateKey(patch.localDate)) throw new Error('Invalid date.');
  updateRow('progress_logs', id, {
    ...(patch.amount !== undefined ? { amount: patch.amount } : {}),
    ...(patch.localDate ? { local_date: patch.localDate } : {}),
    ...(patch.note !== undefined ? { note: patch.note?.trim() || null } : {}),
    ...(patch.durationMinutes !== undefined ? { duration_minutes: patch.durationMinutes } : {}),
    ...(patch.activityType !== undefined ? { activity_type: patch.activityType?.trim() || null } : {}),
  });
  recomputeGoalXp(log.goal_id);
}

export function deleteLog(id: string) {
  const log = getRow<ProgressLogRow>('progress_logs', id);
  if (!log) return;
  softDelete('progress_logs', id);
  recomputeGoalXp(log.goal_id);
}

export const getLog = (id: string) => getRow<ProgressLogRow>('progress_logs', id);

export function logsForGoal(goalId: string, limit?: number): ProgressLogRow[] {
  return listRows<ProgressLogRow>('progress_logs', 'goal_id = ?', [goalId], `local_date DESC, occurred_at DESC${limit ? ` LIMIT ${Math.floor(limit)}` : ''}`);
}

export function logsSince(from: string): ProgressLogRow[] {
  return listRows<ProgressLogRow>('progress_logs', 'local_date >= ?', [from], 'local_date ASC');
}

export function recentLogs(limit = 20): ProgressLogRow[] {
  return listRows<ProgressLogRow>('progress_logs', '1=1', [], `occurred_at DESC LIMIT ${Math.floor(limit)}`);
}

/** Days with any recorded activity (progress or focus) for the activity streak. */
export function activeDays(from: string): Set<string> {
  const uid = requireUserId();
  const logDays = all<{ d: string }>(
    'SELECT DISTINCT local_date AS d FROM progress_logs WHERE user_id = ? AND deleted_at IS NULL AND local_date >= ?',
    [uid, from],
  ).map((r) => r.d);
  const tz = userTimeZone();
  const focusDays = all<{ started_at: string }>(
    'SELECT started_at FROM focus_sessions WHERE user_id = ? AND deleted_at IS NULL AND started_at >= ?',
    [uid, from],
  ).map((r) => toDateKey(r.started_at, tz));
  return new Set([...logDays, ...focusDays]);
}

export { today };
