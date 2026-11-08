import { deterministicUuid } from '../../domain/ids';
import { applyRuleEdit, effectiveFromForEdit } from '../../domain/recurrence';
import type { GoalType, Priority, Recurrence } from '../../domain/types';
import {
  all,
  getRow,
  insertRow,
  listRows,
  notifyChange,
  nowIso,
  requireUserId,
  softDelete,
  transaction,
  updateRow,
} from '../client';
import type { GoalRow, GoalRuleRow, GoalTagRow, MilestoneRow, TagRow } from '../types';
import { scheduleContext, today } from './profile';
import { recomputeGoalXp } from './xp';
import { toSchedule } from './mappers';

export { toSchedule, toMilestone } from './mappers';

export interface GoalFull {
  goal: GoalRow;
  rules: GoalRuleRow[];
  milestones: MilestoneRow[];
  tags: TagRow[];
}

export function listGoals(opts: { areaId?: string; includeArchived?: boolean } = {}): GoalRow[] {
  const where: string[] = [];
  const params: string[] = [];
  if (!opts.includeArchived) where.push('archived_at IS NULL');
  if (opts.areaId) {
    where.push('area_id = ?');
    params.push(opts.areaId);
  }
  return listRows<GoalRow>('goals', where.join(' AND ') || '1=1', params, 'position ASC, created_at ASC');
}

export function listAllRules(): GoalRuleRow[] {
  return listRows<GoalRuleRow>('goal_rules', '1=1', [], 'effective_from ASC');
}

export function listAllMilestones(): MilestoneRow[] {
  return listRows<MilestoneRow>('milestones', '1=1', [], 'position ASC');
}

export function getGoal(id: string): GoalRow | null {
  const g = getRow<GoalRow>('goals', id);
  return g && !g.deleted_at ? g : null;
}

export function getGoalFull(id: string): GoalFull | null {
  const goal = getGoal(id);
  if (!goal) return null;
  return {
    goal,
    rules: listRows<GoalRuleRow>('goal_rules', 'goal_id = ?', [id], 'effective_from ASC'),
    milestones: listRows<MilestoneRow>('milestones', 'goal_id = ?', [id], 'position ASC'),
    tags: tagsForGoal(id),
  };
}

export function currentRule(rules: GoalRuleRow[]): GoalRuleRow | undefined {
  const t = today();
  const sorted = [...rules].sort((a, b) => a.effective_from.localeCompare(b.effective_from));
  return sorted.filter((r) => r.effective_from <= t).pop() ?? sorted[0];
}

export interface GoalInput {
  title: string;
  description?: string | null;
  areaId: string | null;
  type: GoalType;
  priority: Priority;
  recurrence: Recurrence;
  targetValue: number;
  unit: string;
  startDate: string;
  endDate: string | null;
  reminderTime: string | null;
  quickAmounts?: number[] | null;
  milestones?: string[];
  tagIds?: string[];
}

export function validateGoal(input: GoalInput): string | null {
  if (!input.title.trim()) return 'Give your goal a title.';
  if (input.title.trim().length > 120) return 'Keep the title under 120 characters.';
  if (input.type === 'quantitative' && !(input.targetValue > 0)) return 'Set a target greater than zero.';
  if (input.type === 'quantitative' && !input.unit.trim()) return 'Choose a unit.';
  if (input.endDate && input.endDate < input.startDate) return 'The end date must be after the start date.';
  if (input.recurrence.kind === 'range' && !input.endDate) return 'A date-range goal needs an end date.';
  if (input.recurrence.kind === 'weekdays' && input.recurrence.days.length === 0) return 'Pick at least one weekday.';
  if (input.recurrence.kind === 'everyNDays' && !(input.recurrence.n >= 2)) return 'Repeat every 2 days or more.';
  if (input.type === 'milestone' && (input.milestones ?? []).filter((m) => m.trim()).length === 0)
    return 'Add at least one milestone.';
  return null;
}

function defaultQuickAmounts(unit: string, target: number): number[] {
  const u = unit.toLowerCase();
  if (u === 'minutes') return [15, 30, 60];
  if (u === 'hours') return [0.5, 1, 2];
  if (u === 'steps') return [1000, 2500, 5000];
  if (u === 'pages') return [5, 10, 25];
  return target >= 10 ? [1, 5, 10] : [1];
}

export function createGoal(input: GoalInput): GoalRow {
  const err = validateGoal(input);
  if (err) throw new Error(err);
  let goal!: GoalRow;
  transaction(() => {
    const maxPos = all<{ m: number | null }>(
      'SELECT MAX(position) AS m FROM goals WHERE user_id = ? AND deleted_at IS NULL',
      [requireUserId()],
    )[0]?.m;
    const target = input.type === 'binary' ? 1 : input.type === 'milestone' ? 0 : input.targetValue;
    goal = insertRow<GoalRow>('goals', {
      area_id: input.areaId,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      type: input.type,
      priority: input.priority,
      start_date: input.startDate,
      end_date: input.endDate,
      reminder_time: input.reminderTime,
      quick_amounts: input.quickAmounts ?? (input.type === 'quantitative' ? defaultQuickAmounts(input.unit, target) : null),
      position: (maxPos ?? 0) + 1,
      archived_at: null,
    });
    insertRow<GoalRuleRow>('goal_rules', {
      goal_id: goal.id,
      effective_from: input.startDate,
      recurrence: input.recurrence,
      target_value: target,
      unit: input.type === 'quantitative' ? input.unit.trim() : input.type === 'binary' ? 'done' : 'milestones',
    });
    (input.milestones ?? [])
      .map((m) => m.trim())
      .filter(Boolean)
      .forEach((title, i) => insertRow<MilestoneRow>('milestones', { goal_id: goal.id, title, position: i + 1, completed_at: null }));
    if (input.tagIds?.length) setGoalTags(goal.id, input.tagIds);
  });
  return goal;
}

/**
 * Updates a goal. Changes to schedule or target create a new rule version
 * effective from the current period, so past periods keep being judged by
 * the rule that applied at the time.
 */
export function updateGoal(id: string, input: GoalInput) {
  const err = validateGoal({ ...input, milestones: input.type === 'milestone' ? ['x'] : [] });
  if (err) throw new Error(err);
  const full = getGoalFull(id);
  if (!full) throw new Error('Goal not found');
  transaction(() => {
    updateRow('goals', id, {
      area_id: input.areaId,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      priority: input.priority,
      start_date: input.startDate,
      end_date: input.endDate,
      reminder_time: input.reminderTime,
      quick_amounts: input.quickAmounts ?? full.goal.quick_amounts,
    });
    const target = full.goal.type === 'binary' ? 1 : full.goal.type === 'milestone' ? 0 : input.targetValue;
    const unit = full.goal.type === 'quantitative' ? input.unit.trim() : (currentRule(full.rules)?.unit ?? '');
    const cur = currentRule(full.rules);
    const changed =
      !cur ||
      JSON.stringify(cur.recurrence) !== JSON.stringify(input.recurrence) ||
      cur.target_value !== target ||
      cur.unit !== unit;
    if (changed) {
      const schedule = toSchedule({ ...full.goal, start_date: input.startDate, end_date: input.endDate }, full.rules);
      const t = today();
      const eff = full.rules.length <= 1 && t <= input.startDate
        ? input.startDate
        : effectiveFromForEdit(schedule, input.recurrence, t, scheduleContext());
      const nextRules = applyRuleEdit(schedule.rules, {
        id: 'new', goalId: id, effectiveFrom: eff, recurrence: input.recurrence, targetValue: target, unit,
      });
      const keep = new Set(nextRules.map((r) => r.id));
      full.rules.filter((r) => !keep.has(r.id)).forEach((r) => softDelete('goal_rules', r.id));
      insertRow<GoalRuleRow>('goal_rules', {
        goal_id: id, effective_from: eff, recurrence: input.recurrence, target_value: target, unit,
      });
    } else if (full.rules.length === 1 && full.rules[0].effective_from !== input.startDate) {
      updateRow('goal_rules', full.rules[0].id, { effective_from: input.startDate });
    }
    if (input.tagIds) setGoalTags(id, input.tagIds);
  });
  recomputeGoalXp(id);
}

export function setGoalArchived(id: string, archived: boolean) {
  updateRow('goals', id, { archived_at: archived ? nowIso() : null });
}

/** Deletes a goal and its rules, milestones and logs; earned XP is revoked. */
export function deleteGoal(id: string) {
  transaction(() => {
    for (const t of ['goal_rules', 'milestones', 'progress_logs', 'goal_tags'] as const) {
      all<{ id: string }>(`SELECT id FROM ${t} WHERE goal_id = ? AND deleted_at IS NULL`, [id]).forEach((r) =>
        softDelete(t, r.id),
      );
    }
    softDelete('goals', id);
  });
  recomputeGoalXp(id);
}

// ---------- milestones ----------

export function addMilestone(goalId: string, title: string) {
  const max = all<{ m: number | null }>('SELECT MAX(position) AS m FROM milestones WHERE goal_id = ? AND deleted_at IS NULL', [goalId])[0]?.m;
  insertRow<MilestoneRow>('milestones', { goal_id: goalId, title: title.trim(), position: (max ?? 0) + 1, completed_at: null });
  recomputeGoalXp(goalId);
}

export function toggleMilestone(m: MilestoneRow) {
  updateRow('milestones', m.id, { completed_at: m.completed_at ? null : nowIso() });
  recomputeGoalXp(m.goal_id);
}

export function renameMilestone(id: string, title: string) {
  updateRow('milestones', id, { title: title.trim() });
}

export function deleteMilestone(m: MilestoneRow) {
  softDelete('milestones', m.id);
  recomputeGoalXp(m.goal_id);
}

export function moveMilestone(goalId: string, id: string, dir: -1 | 1) {
  const ms = listRows<MilestoneRow>('milestones', 'goal_id = ?', [goalId], 'position ASC');
  const i = ms.findIndex((m) => m.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= ms.length) return;
  transaction(() => {
    updateRow('milestones', ms[i].id, { position: ms[j].position });
    updateRow('milestones', ms[j].id, { position: ms[i].position });
  });
}

// ---------- tags ----------

export const listTags = () => listRows<TagRow>('tags', '1=1', [], 'name COLLATE NOCASE ASC');

export function createTag(name: string, color: string | null = null): TagRow {
  const clean = name.trim().replace(/^#/, '');
  if (!clean) throw new Error('Tag name is empty');
  const existing = listRows<TagRow>('tags', 'name = ? COLLATE NOCASE', [clean])[0];
  return existing ?? insertRow<TagRow>('tags', { name: clean, color });
}

export function deleteTag(id: string) {
  transaction(() => {
    for (const t of ['goal_tags', 'note_tags'] as const) {
      all<{ id: string }>(`SELECT id FROM ${t} WHERE tag_id = ? AND deleted_at IS NULL`, [id]).forEach((r) => softDelete(t, r.id));
    }
    softDelete('tags', id);
  });
}

export function tagsForGoal(goalId: string): TagRow[] {
  return all<TagRow>(
    `SELECT t.* FROM tags t JOIN goal_tags gt ON gt.tag_id = t.id
     WHERE gt.goal_id = ? AND gt.deleted_at IS NULL AND t.deleted_at IS NULL ORDER BY t.name COLLATE NOCASE`,
    [goalId],
  );
}

/** Join rows use deterministic ids so the same pair never duplicates across devices. */
export function setGoalTags(goalId: string, tagIds: string[]) {
  setJoin('goal_tags', 'goal_id', goalId, tagIds);
}

export function setJoin(table: 'goal_tags' | 'note_tags', ownerCol: 'goal_id' | 'note_id', ownerId: string, tagIds: string[]) {
  const want = new Set(tagIds);
  const rows = all<GoalTagRow & { note_id?: string }>(`SELECT * FROM ${table} WHERE ${ownerCol} = ?`, [ownerId]);
  transaction(() => {
    for (const r of rows) {
      const active = !r.deleted_at;
      if (active && !want.has(r.tag_id)) softDelete(table, r.id);
      if (!active && want.has(r.tag_id)) updateRow(table, r.id, { deleted_at: null });
    }
    const have = new Set(rows.map((r) => r.tag_id));
    for (const tagId of want) {
      if (!have.has(tagId)) insertRow(table, { id: deterministicUuid(table, ownerId, tagId), [ownerCol]: ownerId, tag_id: tagId });
    }
  });
  notifyChange(table);
}
