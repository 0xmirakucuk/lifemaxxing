import { deterministicUuid } from '../../domain/ids';
import { levelFromXp } from '../../domain/levels';
import { activeLogs } from '../../domain/progress';
import {
  MIN_QUALIFYING_FOCUS_SECONDS,
  XP_REWARDS,
  desiredGoalXp,
  focusKey,
  goalXpScope,
  reconcileXp,
  type DesiredXp,
  type XpEvent,
} from '../../domain/xp';
import { all, getRow, insertRow, listRows, nowIso, requireUserId, transaction, updateRow } from '../client';
import type { GoalRow, GoalRuleRow, MilestoneRow, ProgressLogRow, XpEventRow } from '../types';
import { scheduleContext, today } from './profile';
import { toLog, toMilestone, toSchedule } from './mappers';

const toXp = (e: XpEventRow): XpEvent => ({
  id: e.id,
  sourceKey: e.source_key,
  amount: e.amount,
  reason: e.reason,
  revokedAt: e.revoked_at,
});

/** XP rows are keyed by a deterministic id per source key, so re-awarding reuses the same row. */
const xpId = (sourceKey: string) => deterministicUuid('xp', sourceKey);

function applyDesired(existing: XpEvent[], desired: DesiredXp[], inScope: (k: string) => boolean) {
  const recon = reconcileXp(existing, desired, inScope);
  if (!recon.insert.length && !recon.revive.length && !recon.revoke.length && !recon.update.length) return;
  transaction(() => {
    for (const d of recon.insert) {
      const id = xpId(d.sourceKey);
      if (getRow('xp_events', id)) updateRow('xp_events', id, { amount: d.amount, reason: d.reason, revoked_at: null, deleted_at: null });
      else insertRow('xp_events', { id, source_key: d.sourceKey, amount: d.amount, reason: d.reason, revoked_at: null });
    }
    for (const e of recon.revive) updateRow('xp_events', e.id, { revoked_at: null });
    for (const e of recon.revoke) updateRow('xp_events', e.id, { revoked_at: nowIso() });
    for (const u of recon.update) updateRow('xp_events', u.event.id, { amount: u.amount });
  });
}

/** Re-derives a goal's XP from its full history. Safe to call any number of times. */
export function recomputeGoalXp(goalId: string) {
  const goal = getRow<GoalRow>('goals', goalId);
  const msAll = all<MilestoneRow>('SELECT * FROM milestones WHERE goal_id = ?', [goalId]);
  const scope = goalXpScope(goalId, msAll.map((m) => m.id));
  const existing = listRows<XpEventRow>('xp_events', `source_key LIKE ? OR source_key LIKE 'milestone:%'`, [`goal:${goalId}:%`])
    .map(toXp)
    .filter((e) => scope(e.sourceKey));
  if (!goal || goal.deleted_at) {
    applyDesired(existing, [], scope);
    return;
  }
  const rules = listRows<GoalRuleRow>('goal_rules', 'goal_id = ?', [goalId]);
  const logs = listRows<ProgressLogRow>('progress_logs', 'goal_id = ?', [goalId]).map(toLog);
  const ms = msAll.filter((m) => !m.deleted_at).map(toMilestone);
  const desired = desiredGoalXp(toSchedule(goal, rules), activeLogs(logs), ms, today(), scheduleContext());
  applyDesired(existing, desired, scope);
}

export function setFocusXp(sessionId: string, focusSeconds: number | null) {
  const key = focusKey(sessionId);
  const existing = listRows<XpEventRow>('xp_events', 'source_key = ?', [key]).map(toXp);
  const desired: DesiredXp[] =
    focusSeconds !== null && focusSeconds >= MIN_QUALIFYING_FOCUS_SECONDS
      ? [{ sourceKey: key, amount: XP_REWARDS.focusSession, reason: 'Focus session' }]
      : [];
  applyDesired(existing, desired, (k) => k === key);
}

export function totalXp(): number {
  const row = all<{ s: number | null }>(
    'SELECT SUM(amount) AS s FROM xp_events WHERE user_id = ? AND deleted_at IS NULL AND revoked_at IS NULL',
    [requireUserId()],
  )[0];
  return row?.s ?? 0;
}

export function levelInfo() {
  const xp = totalXp();
  return { xp, ...levelFromXp(xp) };
}

export function recentXp(limit = 20): XpEventRow[] {
  return listRows<XpEventRow>('xp_events', 'revoked_at IS NULL', [], `updated_at DESC LIMIT ${Math.floor(limit)}`);
}

export function xpByDay(from: string): Record<string, number> {
  const rows = all<{ d: string; s: number }>(
    `SELECT substr(created_at, 1, 10) AS d, SUM(amount) AS s FROM xp_events
     WHERE user_id = ? AND deleted_at IS NULL AND revoked_at IS NULL AND created_at >= ? GROUP BY d`,
    [requireUserId(), from],
  );
  return Object.fromEntries(rows.map((r) => [r.d, r.s]));
}
