import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';
import { create } from 'zustand';
import {
  all,
  applyRemoteRow,
  first,
  getRow,
  insertRow,
  markSeen,
  onDbChange,
  run,
} from '../db/client';
import { SYNC_ORDER, TABLES, toRemote, type SyncedTable } from '../db/schema';
import { SyncEngine, type LocalStore, type OutboxEntry, type RemoteStore, type Row } from '../domain/sync/engine';
import { supabase } from './supabase';

export type SyncPhase = 'disabled' | 'idle' | 'syncing' | 'offline' | 'error';

interface SyncState {
  phase: SyncPhase;
  pending: number;
  lastSyncedAt: string | null;
  lastError: string | null;
  conflicts: number;
}

export const useSync = create<SyncState>(() => ({
  phase: 'disabled',
  pending: 0,
  lastSyncedAt: null,
  lastError: null,
  conflicts: 0,
}));

const normalizeTs = (v: unknown): unknown => {
  if (typeof v !== 'string') return v;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toISOString();
};

/** Converts a Postgres row to the local representation (ISO timestamps with Z). */
function fromRemote(table: SyncedTable, row: Record<string, unknown>): Row {
  const cols = TABLES[table].columns;
  const out: Record<string, unknown> = {};
  for (const [k, t] of Object.entries(cols)) out[k] = t === 'timestamp' ? normalizeTs(row[k]) : (row[k] ?? null);
  out.server_updated_at = normalizeTs(row.server_updated_at);
  return out as Row;
}

const sqliteLocal: LocalStore = {
  dueOutbox(nowIso) {
    return all<{ id: string; tbl: string; row_id: string; created_at: string; attempts: number; next_attempt_at: string | null; last_error: string | null }>(
      'SELECT * FROM outbox WHERE next_attempt_at IS NULL OR next_attempt_at <= ? ORDER BY created_at',
      [nowIso],
    ).map<OutboxEntry>((r) => ({
      id: r.id,
      table: r.tbl,
      rowId: r.row_id,
      createdAt: r.created_at,
      attempts: r.attempts,
      nextAttemptAt: r.next_attempt_at,
      lastError: r.last_error,
    }));
  },
  removeOutbox: (id) => run('DELETE FROM outbox WHERE id = ?', [id]),
  markOutboxFailed: (id, error, next) =>
    run('UPDATE outbox SET attempts = attempts + 1, last_error = ?, next_attempt_at = ? WHERE id = ?', [error.slice(0, 500), next, id]),
  hasPending: (table, rowId) => !!first('SELECT 1 AS x FROM outbox WHERE tbl = ? AND row_id = ?', [table, rowId]),
  dropPending: (table, rowId) => run('DELETE FROM outbox WHERE tbl = ? AND row_id = ?', [table, rowId]),
  getRow: (table, id) => getRow<Row>(table as SyncedTable, id),
  applyRemote: (table, row) => applyRemoteRow(table as SyncedTable, row),
  markSeen: (table, id, ts) => markSeen(table as SyncedTable, id, ts),
  createConflictCopy(table, remote) {
    if (table !== 'notes') return;
    insertRow('notes', {
      title: `${(remote.title as string) || 'Untitled'} (conflict copy)`,
      body: (remote.body as string) ?? '',
      area_id: remote.area_id ?? null,
      goal_id: remote.goal_id ?? null,
      category: remote.category ?? null,
      pinned: false,
      template: remote.template ?? null,
    });
  },
  getCursor: (table) => first<{ cursor: string | null }>('SELECT cursor FROM sync_state WHERE tbl = ?', [table])?.cursor ?? null,
  setCursor: (table, cursor) =>
    run('INSERT INTO sync_state (tbl, cursor) VALUES (?, ?) ON CONFLICT(tbl) DO UPDATE SET cursor = excluded.cursor', [table, cursor]),
};

const supabaseRemote: RemoteStore = {
  async upsert(table, row) {
    const sb = supabase!;
    const { data, error } = await sb
      .from(table)
      .upsert(toRemote(table as SyncedTable, row), { onConflict: 'id' })
      .select('id, server_updated_at')
      .maybeSingle();
    if (error) {
      // Two devices recorded the same timer/calendar activity for a goal while
      // offline: keep the server's copy and tombstone ours (never double count).
      if (error.code === '23505' && table === 'progress_logs' && !row.deleted_at) {
        return supabaseRemote.upsert(table, { ...row, deleted_at: new Date().toISOString(), updated_at: new Date().toISOString() });
      }
      throw new Error(error.message);
    }
    if (data) {
      const d = data as { id: string; server_updated_at: string };
      return { id: d.id, server_updated_at: normalizeTs(d.server_updated_at) as string };
    }
    // The server kept a newer version (stale write skipped by the LWW trigger).
    const cur = await sb.from(table).select('*').eq('id', row.id).maybeSingle();
    if (cur.error || !cur.data) throw new Error(cur.error?.message ?? 'Write was rejected by the server');
    const current = fromRemote(table as SyncedTable, cur.data as Record<string, unknown>);
    return { id: row.id, server_updated_at: current.server_updated_at as string, current };
  },
  async pullSince(table, cursor, limit) {
    const sb = supabase!;
    let q = sb.from(table).select('*').order('server_updated_at', { ascending: true }).limit(limit);
    if (cursor) q = q.gt('server_updated_at', cursor);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => fromRemote(table as SyncedTable, r as Record<string, unknown>));
  },
};

function pendingCount(): number {
  return first<{ n: number }>('SELECT COUNT(*) AS n FROM outbox')?.n ?? 0;
}

class SyncManager {
  private engine = new SyncEngine(sqliteLocal, supabaseRemote, {
    tables: SYNC_ORDER,
    conflictCopyTables: ['notes'],
    overlapMs: 15_000,
  });
  private unsubs: (() => void)[] = [];
  private debounce: ReturnType<typeof setTimeout> | null = null;
  private online = true;
  private active = false;

  start() {
    if (!supabase || this.active) return;
    this.active = true;
    useSync.setState({ phase: 'idle', pending: pendingCount() });
    this.unsubs.push(
      NetInfo.addEventListener((s) => {
        const was = this.online;
        this.online = s.isConnected !== false && s.isInternetReachable !== false;
        if (!this.online) useSync.setState({ phase: 'offline' });
        else if (!was) this.syncNow();
      }),
    );
    const appSub = AppState.addEventListener('change', (st) => st === 'active' && this.syncNow());
    this.unsubs.push(() => appSub.remove());
    this.unsubs.push(
      onDbChange(() => {
        useSync.setState({ pending: pendingCount() });
        this.schedule();
      }),
    );
    const interval = setInterval(() => this.syncNow(), 5 * 60_000);
    this.unsubs.push(() => clearInterval(interval));
    this.syncNow();
  }

  stop() {
    this.unsubs.forEach((u) => u());
    this.unsubs = [];
    if (this.debounce) clearTimeout(this.debounce);
    this.active = false;
    useSync.setState({ phase: 'disabled' });
  }

  private schedule() {
    if (this.debounce) clearTimeout(this.debounce);
    this.debounce = setTimeout(() => this.syncNow(), 2500);
  }

  async syncNow(): Promise<void> {
    if (!this.active) return;
    if (!this.online) {
      useSync.setState({ phase: 'offline', pending: pendingCount() });
      return;
    }
    useSync.setState({ phase: 'syncing' });
    try {
      const r = await this.engine.sync();
      const pending = pendingCount();
      useSync.setState((s) => ({
        phase: r.errors.length ? 'error' : 'idle',
        pending,
        lastError: r.errors[0] ?? null,
        lastSyncedAt: r.errors.length ? s.lastSyncedAt : new Date().toISOString(),
        conflicts: s.conflicts + r.conflicts,
      }));
    } catch (e) {
      useSync.setState({ phase: 'error', lastError: e instanceof Error ? e.message : String(e), pending: pendingCount() });
    }
  }

  pending() {
    return pendingCount();
  }

  /** Pulls existing cloud data once (bounded by a timeout) before local defaults are created. */
  async initialPull(timeoutMs = 8000): Promise<boolean> {
    if (!supabase) return false;
    try {
      const res = await Promise.race([
        this.engine.pullOnly(),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
      ]);
      return !!res && res.errors.length === 0;
    } catch {
      return false;
    }
  }
}

export const syncManager = new SyncManager();
