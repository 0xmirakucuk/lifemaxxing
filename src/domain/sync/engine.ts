/**
 * Offline-first synchronization engine.
 *
 * - Every local write marks the row dirty in an outbox keyed by (table, rowId)
 *   with a fresh mutation id. The row snapshot is read at push time, so many
 *   edits to one row coalesce into a single idempotent upsert.
 * - Deletes are soft (deleted_at), so every mutation is an upsert by primary key:
 *   replaying a mutation can never create duplicates.
 * - Failed pushes stay in the outbox with exponential backoff; nothing is dropped.
 * - Pulls use a server-assigned monotonic timestamp (server_updated_at) cursor per table.
 * - Conflicts: if a row has pending local changes and the server copy changed
 *   since we last saw it, notes keep both versions (the server version is saved
 *   as a conflict copy); other rows use last-writer-wins on client updated_at.
 */

export type Row = Record<string, unknown> & {
  id: string;
  updated_at: string;
  server_updated_at?: string | null;
};

export interface OutboxEntry {
  id: string; // mutation id
  table: string;
  rowId: string;
  createdAt: string;
  attempts: number;
  nextAttemptAt: string | null;
  lastError: string | null;
}

export interface LocalStore {
  dueOutbox(nowIso: string): OutboxEntry[];
  removeOutbox(mutationId: string): void;
  markOutboxFailed(mutationId: string, error: string, nextAttemptAt: string): void;
  hasPending(table: string, rowId: string): boolean;
  dropPending(table: string, rowId: string): void;
  getRow(table: string, id: string): Row | null;
  /** Writes a server row locally without enqueuing it. */
  applyRemote(table: string, row: Row): void;
  /** Records the server timestamp of the version we last pushed/pulled. */
  markSeen(table: string, id: string, serverUpdatedAt: string): void;
  /** Creates a new local row and enqueues it (used for conflict copies). */
  createConflictCopy(table: string, remote: Row): void;
  getCursor(table: string): string | null;
  setCursor(table: string, cursor: string): void;
}

export interface UpsertResult {
  id: string;
  server_updated_at: string;
  /**
   * Present when the server rejected our write because it already holds a
   * newer version (server-side last-writer-wins guard). That version is
   * applied locally instead.
   */
  current?: Row;
}

export interface RemoteStore {
  upsert(table: string, row: Row): Promise<UpsertResult>;
  pullSince(table: string, cursor: string | null, limit: number): Promise<Row[]>;
}

export interface SyncResult {
  pushed: number;
  failed: number;
  pulled: number;
  conflicts: number;
  errors: string[];
}

export interface SyncOptions {
  tables: string[]; // pull order: parents before children
  conflictCopyTables?: string[];
  pageSize?: number;
  now?: () => Date;
  /**
   * Re-reads this many ms before the stored cursor at the start of each pull,
   * so rows committed slightly out of timestamp order are not missed.
   * Already-seen rows are skipped, so the overlap is harmless.
   */
  overlapMs?: number;
}

export function backoffMs(attempts: number): number {
  return Math.min(30 * 60_000, 2_000 * 2 ** Math.max(0, attempts - 1));
}

export class SyncEngine {
  private running: Promise<SyncResult> | null = null;

  constructor(
    private local: LocalStore,
    private remote: RemoteStore,
    private opts: SyncOptions,
  ) {}

  /** Pull only (used before creating defaults on a newly signed-in device). */
  async pullOnly(): Promise<SyncResult> {
    const result: SyncResult = { pushed: 0, failed: 0, pulled: 0, conflicts: 0, errors: [] };
    await this.pull(result);
    return result;
  }

  /** Runs one push+pull cycle. Concurrent calls share the in-flight cycle. */
  sync(): Promise<SyncResult> {
    if (!this.running) {
      this.running = this.run().finally(() => {
        this.running = null;
      });
    }
    return this.running;
  }

  private now(): Date {
    return this.opts.now ? this.opts.now() : new Date();
  }

  private async run(): Promise<SyncResult> {
    const result: SyncResult = { pushed: 0, failed: 0, pulled: 0, conflicts: 0, errors: [] };
    await this.push(result);
    await this.pull(result);
    return result;
  }

  async push(result: SyncResult): Promise<void> {
    const entries = this.local.dueOutbox(this.now().toISOString());
    const order = new Map(this.opts.tables.map((t, i) => [t, i]));
    entries.sort(
      (a, b) => (order.get(a.table) ?? 99) - (order.get(b.table) ?? 99) || a.createdAt.localeCompare(b.createdAt),
    );
    for (const entry of entries) {
      const row = this.local.getRow(entry.table, entry.rowId);
      if (!row) {
        this.local.removeOutbox(entry.id);
        continue;
      }
      try {
        const res = await this.remote.upsert(entry.table, row);
        this.local.removeOutbox(entry.id);
        if (res.current) {
          this.local.applyRemote(entry.table, res.current);
          result.pulled++;
        } else {
          this.local.markSeen(entry.table, entry.rowId, res.server_updated_at);
          result.pushed++;
        }
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        const attempts = entry.attempts + 1;
        const next = new Date(this.now().getTime() + backoffMs(attempts)).toISOString();
        this.local.markOutboxFailed(entry.id, message, next);
        result.failed++;
        result.errors.push(`${entry.table}/${entry.rowId}: ${message}`);
      }
    }
  }

  async pull(result: SyncResult): Promise<void> {
    const pageSize = this.opts.pageSize ?? 500;
    for (const table of this.opts.tables) {
      let cursor = this.local.getCursor(table);
      for (let page = 0; page < 1000; page++) {
        let rows: Row[];
        const from = page === 0 && cursor && this.opts.overlapMs ? shiftIso(cursor, -this.opts.overlapMs) : cursor;
        try {
          rows = await this.remote.pullSince(table, from, pageSize);
        } catch (e) {
          result.errors.push(`pull ${table}: ${e instanceof Error ? e.message : String(e)}`);
          break;
        }
        if (rows.length === 0) break;
        for (const row of rows) {
          this.applyIncoming(table, row, result);
          const sv = row.server_updated_at ?? null;
          if (sv && (!cursor || sv > cursor)) cursor = sv;
        }
        if (cursor) this.local.setCursor(table, cursor);
        if (rows.length < pageSize) break;
      }
    }
  }

  applyIncoming(table: string, remote: Row, result: SyncResult): void {
    const local = this.local.getRow(table, remote.id);
    const serverTs = remote.server_updated_at ?? null;
    if (!local) {
      this.local.applyRemote(table, remote);
      result.pulled++;
      return;
    }
    const lastSeen = (local.server_updated_at as string | null | undefined) ?? null;
    if (serverTs && lastSeen && serverTs <= lastSeen) return; // already have this version
    if (this.local.hasPending(table, remote.id)) {
      const remoteChangedConcurrently = !lastSeen || (serverTs !== null && serverTs > lastSeen);
      if (!remoteChangedConcurrently) return;
      if ((this.opts.conflictCopyTables ?? []).includes(table) && !sameContent(local, remote)) {
        // Keep local edits (they will be pushed) and preserve the server version separately.
        this.local.createConflictCopy(table, remote);
        if (serverTs) this.local.markSeen(table, remote.id, serverTs);
        result.conflicts++;
        return;
      }
      if (remote.updated_at > local.updated_at) {
        this.local.dropPending(table, remote.id);
        this.local.applyRemote(table, remote);
        result.pulled++;
      } else if (serverTs) {
        this.local.markSeen(table, remote.id, serverTs);
      }
      return;
    }
    // No local changes pending: the server is the source of truth.
    this.local.applyRemote(table, remote);
    result.pulled++;
  }
}

function shiftIso(iso: string, ms: number): string {
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? iso : new Date(t + ms).toISOString();
}

const IGNORED = new Set(['updated_at', 'server_updated_at', 'created_at']);
function sameContent(a: Row, b: Row): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    if (IGNORED.has(k)) continue;
    if (JSON.stringify(a[k] ?? null) !== JSON.stringify(b[k] ?? null)) return false;
  }
  return true;
}
