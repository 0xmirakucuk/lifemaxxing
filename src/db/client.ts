import { openDriver, prepareDriver, type SyncDb } from './driver';
import { randomUUID } from 'expo-crypto';
import {
  TABLES,
  decodeRow,
  encodeValue,
  sqliteDDL,
  type SqlValue,
  type SyncedTable,
} from './schema';

const DB_NAME = 'lifemaxxing.db';
const SCHEMA_VERSION = 2;

let db: SyncDb | null = null;

export function getDb(): SyncDb {
  if (!db) {
    db = openDriver(DB_NAME);
    migrate(db);
  }
  return db;
}

/** Loads platform resources needed before the database opens (web preview only). */
export async function warmupDb(): Promise<void> {
  await prepareDriver();
}

function migrate(d: SyncDb) {
  const row = d.getFirstSync<{ user_version: number }>('PRAGMA user_version', []);
  const current = row?.user_version ?? 0;
  if (current < 1) {
    d.withTransactionSync(() => d.execSync(sqliteDDL()));
  }
  if (current >= 1 && current < 2) {
    // v2: engagement notification preferences (fresh installs get them from the DDL above).
    d.withTransactionSync(() => {
      for (const col of ['streak_reminders', 'comeback_nudges', 'smart_timing']) {
        d.execSync(`ALTER TABLE notification_preferences ADD COLUMN ${col} INTEGER`);
      }
    });
  }
  if (current < SCHEMA_VERSION) d.execSync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}

// ---------- change notification ----------

type Listener = (tables: Set<string>) => void;
const listeners = new Set<Listener>();
let pending = new Set<string>();
let scheduled = false;

export function onDbChange(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function notifyChange(table: string) {
  pending.add(table);
  if (scheduled) return;
  scheduled = true;
  queueMicrotask(() => {
    const tables = pending;
    pending = new Set();
    scheduled = false;
    listeners.forEach((l) => l(tables));
  });
}

// ---------- low-level helpers ----------

export function all<T>(sql: string, params: SqlValue[] = []): T[] {
  return getDb().getAllSync<T>(sql, params);
}

export function first<T>(sql: string, params: SqlValue[] = []): T | null {
  return getDb().getFirstSync<T>(sql, params);
}

export function run(sql: string, params: SqlValue[] = []): void {
  getDb().runSync(sql, params);
}

let txDepth = 0;
/** Re-entrant transaction: nested calls join the outer transaction. */
export function transaction(fn: () => void): void {
  if (txDepth > 0) {
    fn();
    return;
  }
  txDepth++;
  try {
    getDb().withTransactionSync(fn);
  } finally {
    txDepth--;
  }
}

export function kvGet(key: string): string | null {
  return first<{ value: string | null }>('SELECT value FROM kv WHERE key = ?', [key])?.value ?? null;
}

export function kvSet(key: string, value: string | null): void {
  if (value === null) run('DELETE FROM kv WHERE key = ?', [key]);
  else run('INSERT INTO kv (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [key, value]);
}

export const newId = () => randomUUID();
export const nowIso = () => new Date().toISOString();

// ---------- current owner ----------

let currentUserId: string | null = null;
export function setCurrentUserId(id: string | null) {
  currentUserId = id;
}
export function requireUserId(): string {
  if (!currentUserId) throw new Error('No active user');
  return currentUserId;
}
export function getCurrentUserId(): string | null {
  return currentUserId;
}

// ---------- synced row operations ----------

export function enqueue(table: SyncedTable, rowId: string) {
  run(
    `INSERT INTO outbox (id, tbl, row_id, created_at, attempts) VALUES (?, ?, ?, ?, 0)
     ON CONFLICT(tbl, row_id) DO UPDATE SET id = excluded.id, created_at = excluded.created_at,
       attempts = 0, next_attempt_at = NULL, last_error = NULL`,
    [newId(), table, rowId, nowIso()],
  );
}

function writeRaw(table: SyncedTable, row: Record<string, unknown>) {
  const cols = TABLES[table].columns;
  const keys = Object.keys(row).filter((k) => k in cols || k === 'server_updated_at');
  const placeholders = keys.map(() => '?').join(', ');
  const updates = keys.filter((k) => k !== 'id').map((k) => `${k} = excluded.${k}`).join(', ');
  const values = keys.map((k) =>
    k === 'server_updated_at' ? ((row[k] as string | null) ?? null) : encodeValue(cols[k], row[k]),
  );
  run(
    `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders})
     ON CONFLICT(id) DO UPDATE SET ${updates}`,
    values,
  );
}

/** Creates a row owned by the current user and queues it for sync. */
export function insertRow<T extends { id: string }>(
  table: SyncedTable,
  data: Partial<T> & Record<string, unknown>,
): T {
  const ts = nowIso();
  const row: Record<string, unknown> = {
    id: data.id ?? newId(),
    user_id: requireUserId(),
    created_at: ts,
    updated_at: ts,
    deleted_at: null,
    ...data,
  };
  writeRaw(table, row);
  enqueue(table, row.id as string);
  notifyChange(table);
  return getRow<T>(table, row.id as string)!;
}

/** Updates fields on a row, bumping updated_at and queueing it for sync. */
export function updateRow<T extends { id: string }>(
  table: SyncedTable,
  id: string,
  patch: Record<string, unknown>,
): T | null {
  const existing = getRow<Record<string, unknown> & { id: string }>(table, id);
  if (!existing) return null;
  writeRaw(table, { ...existing, ...patch, id, updated_at: nowIso() });
  enqueue(table, id);
  notifyChange(table);
  return getRow<T>(table, id);
}

/** Soft delete (tombstone) so deletion syncs to other devices. */
export function softDelete(table: SyncedTable, id: string) {
  updateRow(table, id, { deleted_at: nowIso() });
}

export function getRow<T>(table: SyncedTable, id: string): T | null {
  const raw = first<Record<string, unknown>>(`SELECT * FROM ${table} WHERE id = ?`, [id]);
  return raw ? decodeRow<T>(table, raw) : null;
}

export function listRows<T>(table: SyncedTable, where = '1=1', params: SqlValue[] = [], order = ''): T[] {
  const sql = `SELECT * FROM ${table} WHERE deleted_at IS NULL AND user_id = ? AND (${where}) ${order ? `ORDER BY ${order}` : ''}`;
  return all<Record<string, unknown>>(sql, [requireUserId(), ...params]).map((r) => decodeRow<T>(table, r));
}

/** Writes a server row locally without queueing it (used by sync pull). */
export function applyRemoteRow(table: SyncedTable, row: Record<string, unknown>) {
  writeRaw(table, row);
  notifyChange(table);
}

export function markSeen(table: SyncedTable, id: string, serverUpdatedAt: string) {
  run(`UPDATE ${table} SET server_updated_at = ? WHERE id = ?`, [serverUpdatedAt, id]);
}

/** Reassigns rows created in local-only mode to a signed-in account and queues them for upload. */
export function adoptLocalData(fromUserId: string, toUserId: string) {
  if (fromUserId === toUserId) return;
  transaction(() => {
    for (const t of Object.keys(TABLES) as SyncedTable[]) {
      if (t === 'profiles' || t === 'user_preferences' || t === 'notification_preferences') {
        // Singleton rows are keyed by user id; keep the account's copy if it already exists.
        const exists = first(`SELECT id FROM ${t} WHERE id = ?`, [toUserId]);
        if (exists) run(`DELETE FROM ${t} WHERE id = ?`, [fromUserId]);
        else run(`UPDATE ${t} SET id = ?, user_id = ? WHERE id = ?`, [toUserId, toUserId, fromUserId]);
      } else {
        run(`UPDATE ${t} SET user_id = ? WHERE user_id = ?`, [toUserId, fromUserId]);
      }
      const ids = all<{ id: string }>(`SELECT id FROM ${t} WHERE user_id = ? AND server_updated_at IS NULL`, [toUserId]);
      for (const { id } of ids) enqueue(t, id);
    }
  });
  Object.keys(TABLES).forEach(notifyChange);
}

/** Removes all local data for a user (logout of a cloud account / account deletion). */
export function wipeUserData(userId: string) {
  transaction(() => {
    for (const t of Object.keys(TABLES)) run(`DELETE FROM ${t} WHERE user_id = ?`, [userId]);
    run('DELETE FROM outbox');
    run('DELETE FROM sync_state');
    run('DELETE FROM notification_map');
  });
  Object.keys(TABLES).forEach(notifyChange);
}
