import { addDays, addMonths, diffDays, toDateKey } from '../../domain/dates';
import { getRow, insertRow, listRows, softDelete, updateRow } from '../client';
import type { EventKind, EventRecurrence, EventRow } from '../types';
import { userTimeZone } from './profile';

export interface EventInput {
  title: string;
  description?: string | null;
  kind: EventKind;
  startAt: string;
  endAt: string;
  allDay?: boolean;
  areaId?: string | null;
  goalId?: string | null;
  reminderMinutes?: number | null;
  recurrence?: EventRecurrence | null;
}

export interface Occurrence {
  event: EventRow;
  date: string; // local date key of this occurrence
  startAt: string;
  endAt: string;
  completed: boolean;
  key: string; // `${eventId}:${date}`
}

export function validateEvent(input: EventInput): string | null {
  if (!input.title.trim()) return 'Give it a title.';
  if (new Date(input.endAt).getTime() < new Date(input.startAt).getTime()) return 'The end must be after the start.';
  return null;
}

export function createEvent(input: EventInput): EventRow {
  const err = validateEvent(input);
  if (err) throw new Error(err);
  return insertRow<EventRow>('calendar_events', {
    title: input.title.trim(),
    description: input.description?.trim() || null,
    kind: input.kind,
    start_at: input.startAt,
    end_at: input.endAt,
    all_day: input.allDay ?? false,
    area_id: input.areaId ?? null,
    goal_id: input.goalId ?? null,
    reminder_minutes: input.reminderMinutes ?? null,
    completed_at: null,
    completed_dates: [],
    recurrence: input.recurrence ?? { kind: 'none' },
    progress_log_id: null,
  });
}

export function updateEvent(id: string, input: EventInput) {
  const err = validateEvent(input);
  if (err) throw new Error(err);
  return updateRow<EventRow>('calendar_events', id, {
    title: input.title.trim(),
    description: input.description?.trim() || null,
    kind: input.kind,
    start_at: input.startAt,
    end_at: input.endAt,
    all_day: input.allDay ?? false,
    area_id: input.areaId ?? null,
    goal_id: input.goalId ?? null,
    reminder_minutes: input.reminderMinutes ?? null,
    recurrence: input.recurrence ?? { kind: 'none' },
  });
}

export const deleteEvent = (id: string) => softDelete('calendar_events', id);

export function getEvent(id: string): EventRow | null {
  const e = getRow<EventRow>('calendar_events', id);
  return e && !e.deleted_at ? e : null;
}

const isRecurring = (e: EventRow) => !!e.recurrence && e.recurrence.kind !== 'none';

/**
 * Marks one occurrence complete/incomplete. This only changes the calendar
 * item; recording goal progress is a separate, explicit step.
 */
export function setOccurrenceCompleted(e: EventRow, date: string, completed: boolean) {
  if (isRecurring(e)) {
    const set = new Set(e.completed_dates ?? []);
    if (completed) set.add(date);
    else set.delete(date);
    updateRow('calendar_events', e.id, { completed_dates: [...set].sort() });
  } else {
    updateRow('calendar_events', e.id, { completed_at: completed ? new Date().toISOString() : null });
  }
}

function shiftIso(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days); // local-time shift keeps wall-clock time across DST
  return d.toISOString();
}

/** Expands events (including simple recurrences) into occurrences within [fromKey, toKey]. */
export function occurrencesBetween(fromKey: string, toKey: string): Occurrence[] {
  const tz = userTimeZone();
  const fromIso = new Date(`${addDays(fromKey, -1)}T00:00:00Z`).toISOString();
  const toIso = new Date(`${addDays(toKey, 2)}T00:00:00Z`).toISOString();
  const single = listRows<EventRow>(
    'calendar_events',
    "(recurrence IS NULL OR json_extract(recurrence, '$.kind') = 'none') AND start_at < ? AND end_at >= ?",
    [toIso, fromIso],
  );
  const recurring = listRows<EventRow>(
    'calendar_events',
    "json_extract(recurrence, '$.kind') IN ('daily','weekly','monthly') AND start_at < ?",
    [toIso],
  );
  const out: Occurrence[] = [];
  for (const e of single) {
    const date = toDateKey(e.start_at, tz);
    if (date < fromKey || date > toKey) {
      const endDate = toDateKey(e.end_at, tz);
      if (!(date <= toKey && endDate >= fromKey)) continue;
    }
    out.push({ event: e, date, startAt: e.start_at, endAt: e.end_at, completed: !!e.completed_at, key: `${e.id}:${date}` });
  }
  for (const e of recurring) {
    const baseDate = toDateKey(e.start_at, tz);
    const durationMs = new Date(e.end_at).getTime() - new Date(e.start_at).getTime();
    const done = new Set(e.completed_dates ?? []);
    const kind = e.recurrence!.kind;
    const gap = Math.max(0, diffDays(baseDate, fromKey));
    const i0 = kind === 'daily' ? gap : kind === 'weekly' ? Math.floor(gap / 7) : Math.floor(gap / 31);
    for (let i = i0; i < i0 + 400; i++) {
      const date =
        kind === 'daily' ? addDays(baseDate, i) : kind === 'weekly' ? addDays(baseDate, 7 * i) : addMonths(baseDate, i);
      if (date > toKey) break;
      if (date < fromKey) continue;
      const startAt = shiftIso(e.start_at, diffDays(baseDate, date));
      out.push({
        event: e,
        date,
        startAt,
        endAt: new Date(new Date(startAt).getTime() + durationMs).toISOString(),
        completed: done.has(date),
        key: `${e.id}:${date}`,
      });
    }
  }
  return out.sort((a, b) => a.startAt.localeCompare(b.startAt));
}

export function upcoming(fromKey: string, days = 7, limit = 5): Occurrence[] {
  const now = Date.now();
  return occurrencesBetween(fromKey, addDays(fromKey, days))
    .filter((o) => !o.completed && new Date(o.endAt).getTime() >= now)
    .slice(0, limit);
}

export function eventsForGoal(goalId: string) {
  return listRows<EventRow>('calendar_events', 'goal_id = ?', [goalId], 'start_at DESC LIMIT 20');
}

export function eventsForArea(areaId: string) {
  return listRows<EventRow>('calendar_events', 'area_id = ?', [areaId], 'start_at DESC LIMIT 20');
}
