import { focusKey } from '../../domain/xp';
import { getRow, insertRow, listRows, newId, softDelete, transaction } from '../client';
import type { FocusSessionRow, GoalRow } from '../types';
import { currentRule, getGoalFull } from './goals';
import { addLog, deleteLog, findLogBySource } from './logs';
import { setFocusXp } from './xp';

export interface SaveSessionInput {
  mode: 'pomodoro' | 'stopwatch';
  startedAt: string;
  endedAt: string;
  focusSeconds: number; // excludes breaks and pauses
  plannedSeconds: number | null;
  goalId: string | null;
  eventId: string | null;
  note?: string | null;
}

/** Converts focused time into the goal's unit, or null if the goal is not time-based. */
export function focusAmountForGoal(goal: GoalRow, unit: string | undefined, seconds: number): number | null {
  if (goal.type === 'binary') return 1;
  if (goal.type !== 'quantitative' || !unit) return null;
  const u = unit.toLowerCase();
  if (u === 'minutes' || u === 'min' || u === 'mins') return Math.round(seconds / 60);
  if (u === 'hours' || u === 'hour' || u === 'h') return Math.round((seconds / 3600) * 100) / 100;
  return null;
}

/**
 * Saves a finished session. If linked to a time-based goal, it records one
 * progress log tagged with the session id (source 'timer'), so the same
 * session can never be counted twice.
 */
export function saveFocusSession(input: SaveSessionInput): { session: FocusSessionRow; logged: number | null } {
  const id = newId();
  let logged: number | null = null;
  let session!: FocusSessionRow;
  transaction(() => {
    session = insertRow<FocusSessionRow>('focus_sessions', {
      id,
      goal_id: input.goalId,
      event_id: input.eventId,
      mode: input.mode,
      started_at: input.startedAt,
      ended_at: input.endedAt,
      focus_seconds: Math.max(0, Math.round(input.focusSeconds)),
      planned_seconds: input.plannedSeconds,
      note: input.note ?? null,
    });
  });
  if (input.goalId) {
    const full = getGoalFull(input.goalId);
    if (full) {
      const amount = focusAmountForGoal(full.goal, currentRule(full.rules)?.unit, input.focusSeconds);
      if (amount && amount > 0 && !findLogBySource(input.goalId, focusKey(id))) {
        addLog({
          goalId: input.goalId,
          amount,
          occurredAt: input.endedAt,
          durationMinutes: Math.round(input.focusSeconds / 60),
          source: 'timer',
          sourceRef: focusKey(id),
          activityType: 'Focus session',
        });
        logged = amount;
      }
    }
  }
  setFocusXp(id, input.focusSeconds);
  return { session, logged };
}

export function deleteFocusSession(id: string) {
  const s = getRow<FocusSessionRow>('focus_sessions', id);
  if (!s) return;
  if (s.goal_id) {
    const log = findLogBySource(s.goal_id, focusKey(id));
    if (log) deleteLog(log.id);
  }
  softDelete('focus_sessions', id);
  setFocusXp(id, null);
}

export function listSessions(limit = 50): FocusSessionRow[] {
  return listRows<FocusSessionRow>('focus_sessions', '1=1', [], `started_at DESC LIMIT ${Math.floor(limit)}`);
}

export function sessionsSince(fromIso: string): FocusSessionRow[] {
  return listRows<FocusSessionRow>('focus_sessions', 'started_at >= ?', [fromIso], 'started_at ASC');
}
