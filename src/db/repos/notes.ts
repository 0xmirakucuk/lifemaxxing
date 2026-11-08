import { all, getRow, insertRow, listRows, notifyChange, softDelete, updateRow } from '../client';
import type { NoteRow, TagRow } from '../types';
import { setJoin } from './goals';

export interface NoteFilter {
  search?: string;
  areaId?: string;
  goalId?: string;
  tagId?: string;
  category?: string;
}

export function listNotes(filter: NoteFilter = {}): NoteRow[] {
  const where: string[] = [];
  const params: string[] = [];
  if (filter.search?.trim()) {
    where.push('(title LIKE ? OR body LIKE ?)');
    const q = `%${filter.search.trim().replace(/[%_]/g, (c) => `\\${c}`)}%`;
    params.push(q, q);
  }
  if (filter.areaId) {
    where.push('area_id = ?');
    params.push(filter.areaId);
  }
  if (filter.goalId) {
    where.push('goal_id = ?');
    params.push(filter.goalId);
  }
  if (filter.category) {
    where.push('category = ?');
    params.push(filter.category);
  }
  if (filter.tagId) {
    where.push('id IN (SELECT note_id FROM note_tags WHERE tag_id = ? AND deleted_at IS NULL)');
    params.push(filter.tagId);
  }
  const clause = where.join(' AND ').replace(/LIKE \?/g, "LIKE ? ESCAPE '\\'") || '1=1';
  return listRows<NoteRow>('notes', clause, params, 'pinned DESC, updated_at DESC');
}

export function getNote(id: string): NoteRow | null {
  const n = getRow<NoteRow>('notes', id);
  return n && !n.deleted_at ? n : null;
}

export function createNote(input: Partial<Pick<NoteRow, 'title' | 'body' | 'area_id' | 'goal_id' | 'category' | 'template'>>): NoteRow {
  return insertRow<NoteRow>('notes', {
    title: input.title ?? '',
    body: input.body ?? '',
    area_id: input.area_id ?? null,
    goal_id: input.goal_id ?? null,
    category: input.category ?? null,
    pinned: false,
    template: input.template ?? null,
  });
}

export function saveNote(id: string, patch: Partial<Pick<NoteRow, 'title' | 'body' | 'area_id' | 'goal_id' | 'category' | 'pinned'>>) {
  const cur = getNote(id);
  if (!cur) return null;
  const changed = (Object.keys(patch) as (keyof typeof patch)[]).some((k) => cur[k] !== patch[k]);
  return changed ? updateRow<NoteRow>('notes', id, patch) : cur;
}

export const deleteNote = (id: string) => softDelete('notes', id);

export function tagsForNote(noteId: string): TagRow[] {
  return all<TagRow>(
    `SELECT t.* FROM tags t JOIN note_tags nt ON nt.tag_id = t.id
     WHERE nt.note_id = ? AND nt.deleted_at IS NULL AND t.deleted_at IS NULL ORDER BY t.name COLLATE NOCASE`,
    [noteId],
  );
}

export function setNoteTags(noteId: string, tagIds: string[]) {
  setJoin('note_tags', 'note_id', noteId, tagIds);
  notifyChange('notes');
}

export function noteCategories(): string[] {
  return listRows<{ category: string } & { id: string }>('notes', 'category IS NOT NULL', [], 'category')
    .map((n) => n.category)
    .filter((c, i, arr) => c && arr.indexOf(c) === i);
}
