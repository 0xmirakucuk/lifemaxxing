/**
 * Single source of truth for synced tables. Used to create the local SQLite
 * schema and to convert rows between SQLite and Supabase representations.
 * Keep in sync with supabase/migrations.
 */
export type ColType = 'text' | 'int' | 'real' | 'bool' | 'json' | 'date' | 'timestamp' | 'uuid';

export interface TableDef {
  name: SyncedTable;
  columns: Record<string, ColType>;
  indexes?: string[][];
  unique?: string[][];
}

export const SYNCED_TABLES = [
  'profiles',
  'user_preferences',
  'notification_preferences',
  'life_areas',
  'tags',
  'goals',
  'goal_rules',
  'goal_tags',
  'milestones',
  'progress_logs',
  'calendar_events',
  'notes',
  'note_tags',
  'focus_sessions',
  'xp_events',
] as const;
export type SyncedTable = (typeof SYNCED_TABLES)[number];

const base: Record<string, ColType> = {
  id: 'uuid',
  user_id: 'uuid',
  created_at: 'timestamp',
  updated_at: 'timestamp',
  deleted_at: 'timestamp',
};

export const TABLES: Record<SyncedTable, TableDef> = {
  profiles: {
    name: 'profiles',
    columns: { ...base, display_name: 'text', avatar_url: 'text', onboarded: 'bool' },
  },
  user_preferences: {
    name: 'user_preferences',
    columns: { ...base, theme: 'text', week_start: 'int', timezone: 'text', haptics: 'bool' },
  },
  notification_preferences: {
    name: 'notification_preferences',
    columns: {
      ...base,
      enabled: 'bool',
      goal_reminders: 'bool',
      daily_reminder_time: 'text',
      event_reminders: 'bool',
      timer_alerts: 'bool',
      weekly_review: 'bool',
      weekly_review_day: 'int',
      weekly_review_time: 'text',
      quiet_start: 'text',
      quiet_end: 'text',
      streak_reminders: 'bool',
      comeback_nudges: 'bool',
      smart_timing: 'bool',
    },
  },
  life_areas: {
    name: 'life_areas',
    columns: {
      ...base,
      name: 'text',
      description: 'text',
      color: 'text',
      icon: 'text',
      cover: 'text',
      position: 'real',
      archived_at: 'timestamp',
    },
    indexes: [['user_id', 'position']],
  },
  tags: { name: 'tags', columns: { ...base, name: 'text', color: 'text' } },
  goals: {
    name: 'goals',
    columns: {
      ...base,
      area_id: 'uuid',
      title: 'text',
      description: 'text',
      type: 'text',
      priority: 'text',
      start_date: 'date',
      end_date: 'date',
      reminder_time: 'text',
      quick_amounts: 'json',
      position: 'real',
      archived_at: 'timestamp',
    },
    indexes: [['area_id'], ['user_id', 'archived_at']],
  },
  goal_rules: {
    name: 'goal_rules',
    columns: {
      ...base,
      goal_id: 'uuid',
      effective_from: 'date',
      recurrence: 'json',
      target_value: 'real',
      unit: 'text',
    },
    indexes: [['goal_id', 'effective_from']],
  },
  goal_tags: {
    name: 'goal_tags',
    columns: { ...base, goal_id: 'uuid', tag_id: 'uuid' },
    indexes: [['goal_id'], ['tag_id']],
  },
  milestones: {
    name: 'milestones',
    columns: { ...base, goal_id: 'uuid', title: 'text', position: 'real', completed_at: 'timestamp' },
    indexes: [['goal_id']],
  },
  progress_logs: {
    name: 'progress_logs',
    columns: {
      ...base,
      goal_id: 'uuid',
      amount: 'real',
      occurred_at: 'timestamp',
      local_date: 'date',
      note: 'text',
      duration_minutes: 'real',
      activity_type: 'text',
      source: 'text',
      source_ref: 'text',
    },
    indexes: [['goal_id', 'local_date'], ['local_date']],
  },
  calendar_events: {
    name: 'calendar_events',
    columns: {
      ...base,
      title: 'text',
      description: 'text',
      kind: 'text',
      start_at: 'timestamp',
      end_at: 'timestamp',
      all_day: 'bool',
      area_id: 'uuid',
      goal_id: 'uuid',
      reminder_minutes: 'int',
      completed_at: 'timestamp',
      recurrence: 'json',
      completed_dates: 'json',
      progress_log_id: 'uuid',
    },
    indexes: [['start_at'], ['goal_id']],
  },
  notes: {
    name: 'notes',
    columns: {
      ...base,
      title: 'text',
      body: 'text',
      area_id: 'uuid',
      goal_id: 'uuid',
      category: 'text',
      pinned: 'bool',
      template: 'text',
    },
    indexes: [['updated_at'], ['area_id'], ['goal_id']],
  },
  note_tags: {
    name: 'note_tags',
    columns: { ...base, note_id: 'uuid', tag_id: 'uuid' },
    indexes: [['note_id'], ['tag_id']],
  },
  focus_sessions: {
    name: 'focus_sessions',
    columns: {
      ...base,
      goal_id: 'uuid',
      event_id: 'uuid',
      mode: 'text',
      started_at: 'timestamp',
      ended_at: 'timestamp',
      focus_seconds: 'int',
      planned_seconds: 'int',
      note: 'text',
    },
    indexes: [['started_at']],
  },
  xp_events: {
    name: 'xp_events',
    columns: { ...base, source_key: 'text', amount: 'int', reason: 'text', revoked_at: 'timestamp' },
    indexes: [['source_key']],
  },
};

/** Parent tables first, so foreign keys resolve when pushing/pulling. */
export const SYNC_ORDER: SyncedTable[] = [...SYNCED_TABLES];

function sqliteType(t: ColType): string {
  switch (t) {
    case 'int':
    case 'bool':
      return 'INTEGER';
    case 'real':
      return 'REAL';
    default:
      return 'TEXT';
  }
}

export function sqliteDDL(): string {
  const parts: string[] = [];
  for (const t of Object.values(TABLES)) {
    const cols = Object.entries(t.columns).map(([c, ty]) =>
      c === 'id' ? 'id TEXT PRIMARY KEY NOT NULL' : `${c} ${sqliteType(ty)}`,
    );
    // Local-only: server timestamp of the version last seen from the server.
    cols.push('server_updated_at TEXT');
    parts.push(`CREATE TABLE IF NOT EXISTS ${t.name} (${cols.join(', ')});`);
    for (const idx of t.indexes ?? []) {
      parts.push(`CREATE INDEX IF NOT EXISTS idx_${t.name}_${idx.join('_')} ON ${t.name} (${idx.join(', ')});`);
    }
  }
  parts.push(
    'CREATE UNIQUE INDEX IF NOT EXISTS uq_progress_source ON progress_logs (goal_id, source_ref) WHERE source_ref IS NOT NULL AND deleted_at IS NULL;',
    'CREATE UNIQUE INDEX IF NOT EXISTS uq_xp_source ON xp_events (user_id, source_key);',
    `CREATE TABLE IF NOT EXISTS outbox (
      id TEXT PRIMARY KEY NOT NULL,
      tbl TEXT NOT NULL,
      row_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      next_attempt_at TEXT,
      last_error TEXT,
      UNIQUE (tbl, row_id)
    );`,
    'CREATE TABLE IF NOT EXISTS sync_state (tbl TEXT PRIMARY KEY NOT NULL, cursor TEXT);',
    'CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY NOT NULL, value TEXT);',
    'CREATE TABLE IF NOT EXISTS notification_map (ref TEXT PRIMARY KEY NOT NULL, notification_id TEXT NOT NULL);',
  );
  return parts.join('\n');
}

export type SqlValue = string | number | null;

/** JS value -> SQLite storage value. */
export function encodeValue(type: ColType, v: unknown): SqlValue {
  if (v === undefined || v === null) return null;
  switch (type) {
    case 'bool':
      return v ? 1 : 0;
    case 'json':
      return JSON.stringify(v);
    case 'int':
      return Math.round(Number(v));
    case 'real':
      return Number(v);
    default:
      return String(v);
  }
}

/** SQLite storage value -> JS value. */
export function decodeValue(type: ColType, v: unknown): unknown {
  if (v === undefined || v === null) return null;
  switch (type) {
    case 'bool':
      return v === 1 || v === true || v === '1';
    case 'json':
      if (typeof v !== 'string') return v;
      try {
        return JSON.parse(v);
      } catch {
        return null;
      }
    case 'int':
    case 'real':
      return Number(v);
    default:
      return v;
  }
}

export function decodeRow<T>(table: SyncedTable, raw: Record<string, unknown>): T {
  const cols = TABLES[table].columns;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) out[k] = cols[k] ? decodeValue(cols[k], v) : v;
  return out as T;
}

/** Row in the shape Supabase expects (no local-only columns). */
export function toRemote(table: SyncedTable, row: Record<string, unknown>): Record<string, unknown> {
  const cols = TABLES[table].columns;
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(cols)) out[k] = row[k] ?? null;
  return out;
}
