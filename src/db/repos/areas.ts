import { all, insertRow, listRows, nowIso, softDelete, transaction, updateRow, getRow, requireUserId, notifyChange } from '../client';
import type { AreaRow } from '../types';

export function listAreas(includeArchived = false): AreaRow[] {
  return listRows<AreaRow>('life_areas', includeArchived ? '1=1' : 'archived_at IS NULL', [], 'position ASC, created_at ASC');
}

export const getArea = (id: string) => {
  const a = getRow<AreaRow>('life_areas', id);
  return a && !a.deleted_at ? a : null;
};

export interface AreaInput {
  name: string;
  description?: string | null;
  color: string;
  icon: string;
  cover: string;
}

export function createArea(input: AreaInput): AreaRow {
  const max = all<{ m: number | null }>(
    'SELECT MAX(position) AS m FROM life_areas WHERE user_id = ? AND deleted_at IS NULL',
    [requireUserId()],
  )[0]?.m;
  return insertRow<AreaRow>('life_areas', { ...input, name: input.name.trim(), position: (max ?? 0) + 1, archived_at: null });
}

export const updateArea = (id: string, patch: Partial<AreaInput>) => updateRow<AreaRow>('life_areas', id, patch);

export function setAreaArchived(id: string, archived: boolean) {
  updateRow('life_areas', id, { archived_at: archived ? nowIso() : null });
}

/** Persists a new order. */
export function reorderAreas(orderedIds: string[]) {
  transaction(() => {
    orderedIds.forEach((id, i) => updateRow('life_areas', id, { position: i + 1 }));
  });
}

/** Deletes an area. Its goals and notes are kept but become unassigned. */
export function deleteArea(id: string) {
  transaction(() => {
    const uid = requireUserId();
    for (const t of ['goals', 'notes', 'calendar_events'] as const) {
      const rows = all<{ id: string }>(`SELECT id FROM ${t} WHERE area_id = ? AND user_id = ?`, [id, uid]);
      rows.forEach((r) => updateRow(t, r.id, { area_id: null }));
    }
    softDelete('life_areas', id);
  });
  notifyChange('goals');
}

export function countGoalsByArea(): Record<string, number> {
  const rows = all<{ area_id: string; n: number }>(
    'SELECT area_id, COUNT(*) AS n FROM goals WHERE user_id = ? AND deleted_at IS NULL AND archived_at IS NULL GROUP BY area_id',
    [requireUserId()],
  );
  return Object.fromEntries(rows.map((r) => [r.area_id, r.n]));
}

