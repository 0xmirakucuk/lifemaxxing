import { SyncEngine, type LocalStore, type OutboxEntry, type RemoteStore, type Row } from '../src/domain/sync/engine';

class MemLocal implements LocalStore {
  rows = new Map<string, Row>();
  outbox: OutboxEntry[] = [];
  cursors = new Map<string, string>();
  copies = 0;
  k = (t: string, id: string) => `${t}/${id}`;
  write(table: string, row: Row) {
    this.rows.set(this.k(table, row.id), row);
    this.outbox = this.outbox.filter((e) => !(e.table === table && e.rowId === row.id));
    this.outbox.push({ id: `m${Math.random()}`, table, rowId: row.id, createdAt: row.updated_at, attempts: 0, nextAttemptAt: null, lastError: null });
  }
  dueOutbox(now: string) { return this.outbox.filter((e) => !e.nextAttemptAt || e.nextAttemptAt <= now); }
  removeOutbox(id: string) { this.outbox = this.outbox.filter((e) => e.id !== id); }
  markOutboxFailed(id: string, error: string, next: string) {
    this.outbox = this.outbox.map((e) => (e.id === id ? { ...e, attempts: e.attempts + 1, lastError: error, nextAttemptAt: next } : e));
  }
  hasPending(t: string, id: string) { return this.outbox.some((e) => e.table === t && e.rowId === id); }
  dropPending(t: string, id: string) { this.outbox = this.outbox.filter((e) => !(e.table === t && e.rowId === id)); }
  getRow(t: string, id: string) { return this.rows.get(this.k(t, id)) ?? null; }
  applyRemote(t: string, row: Row) { this.rows.set(this.k(t, row.id), { ...row }); }
  markSeen(t: string, id: string, sv: string) { const r = this.getRow(t, id); if (r) this.rows.set(this.k(t, id), { ...r, server_updated_at: sv }); }
  createConflictCopy(t: string, remote: Row) { this.copies++; this.write(t, { ...remote, id: `copy-${remote.id}`, server_updated_at: null }); }
  getCursor(t: string) { return this.cursors.get(t) ?? null; }
  setCursor(t: string, c: string) { this.cursors.set(t, c); }
}

class MemRemote implements RemoteStore {
  rows = new Map<string, Row>();
  clock = 0;
  fail = false;
  upserts = 0;
  lww = false; // emulate the server-side last-writer-wins trigger
  async upsert(table: string, row: Row) {
    if (this.fail) throw new Error('offline');
    this.upserts++;
    const existing = this.rows.get(`${table}/${row.id}`);
    if (this.lww && existing && row.updated_at < existing.updated_at) {
      return { id: row.id, server_updated_at: existing.server_updated_at as string, current: { ...existing } };
    }
    const sv = `S${String(++this.clock).padStart(6, '0')}`;
    this.rows.set(`${table}/${row.id}`, { ...row, server_updated_at: sv });
    return { id: row.id, server_updated_at: sv };
  }
  async pullSince(table: string, cursor: string | null) {
    if (this.fail) throw new Error('offline');
    return [...this.rows.entries()]
      .filter(([k, r]) => k.startsWith(`${table}/`) && (!cursor || (r.server_updated_at as string) > cursor))
      .map(([, r]) => ({ ...r }))
      .sort((a, b) => String(a.server_updated_at).localeCompare(String(b.server_updated_at)));
  }
  serverEdit(table: string, row: Row) {
    this.rows.set(`${table}/${row.id}`, { ...row, server_updated_at: `S${String(++this.clock).padStart(6, '0')}` });
  }
}

const opts = { tables: ['goals', 'progress_logs', 'notes'], conflictCopyTables: ['notes'], now: () => new Date('2026-11-08T10:00:00Z') };

describe('sync engine', () => {
  test('offline changes are preserved and pushed later, idempotently', async () => {
    const local = new MemLocal();
    const remote = new MemRemote();
    const engine = new SyncEngine(local, remote, opts);
    local.write('progress_logs', { id: 'log1', updated_at: 't1', amount: 30 });
    local.write('progress_logs', { id: 'log1', updated_at: 't2', amount: 45 }); // coalesced edit
    remote.fail = true;
    const r1 = await engine.sync();
    expect(r1.failed).toBe(1);
    expect(local.outbox).toHaveLength(1);
    expect(local.outbox[0].nextAttemptAt).not.toBeNull();
    remote.fail = false;
    local.outbox[0].nextAttemptAt = null; // backoff elapsed
    const r2 = await engine.sync();
    expect(r2.pushed).toBe(1);
    expect(local.outbox).toHaveLength(0);
    expect(remote.rows.size).toBe(1);
    expect(remote.rows.get('progress_logs/log1')!.amount).toBe(45);
    await engine.sync();
    expect(remote.upserts).toBe(1); // nothing re-pushed
  });

  test('pull applies remote rows and advances cursor', async () => {
    const local = new MemLocal();
    const remote = new MemRemote();
    remote.serverEdit('goals', { id: 'g1', updated_at: 't1', title: 'Read' });
    const engine = new SyncEngine(local, remote, opts);
    const r = await engine.sync();
    expect(r.pulled).toBe(1);
    expect(local.getRow('goals', 'g1')!.title).toBe('Read');
    expect(local.getCursor('goals')).toBe('S000001');
    expect((await engine.sync()).pulled).toBe(0);
  });

  test('conflicting note edits keep both versions', async () => {
    const local = new MemLocal();
    const remote = new MemRemote();
    const engine = new SyncEngine(local, remote, opts);
    local.write('notes', { id: 'n1', updated_at: 't1', body: 'v1' });
    await engine.sync();
    // Edited on another device and locally while offline.
    remote.serverEdit('notes', { id: 'n1', updated_at: 't3', body: 'remote edit' });
    local.write('notes', { ...local.getRow('notes', 'n1')!, updated_at: 't2', body: 'local edit' });
    // Pull first to simulate the conflict before our push lands.
    const result = { pushed: 0, failed: 0, pulled: 0, conflicts: 0, errors: [] as string[] };
    await engine.pull(result);
    expect(result.conflicts).toBe(1);
    expect(local.getRow('notes', 'n1')!.body).toBe('local edit');
    expect(local.getRow('notes', 'copy-n1')!.body).toBe('remote edit');
    await engine.sync();
    expect(remote.rows.get('notes/n1')!.body).toBe('local edit');
    expect(remote.rows.get('notes/copy-n1')!.body).toBe('remote edit');
  });

  test('non-note conflicts resolve last-writer-wins', async () => {
    const local = new MemLocal();
    const remote = new MemRemote();
    const engine = new SyncEngine(local, remote, opts);
    local.write('goals', { id: 'g1', updated_at: '2026-11-01T00:00:00Z', title: 'A' });
    await engine.sync();
    local.write('goals', { ...local.getRow('goals', 'g1')!, updated_at: '2026-11-02T00:00:00Z', title: 'Local' });
    remote.serverEdit('goals', { id: 'g1', updated_at: '2026-11-03T00:00:00Z', title: 'Remote newer' });
    const result = { pushed: 0, failed: 0, pulled: 0, conflicts: 0, errors: [] as string[] };
    await engine.pull(result);
    expect(local.getRow('goals', 'g1')!.title).toBe('Remote newer');
    expect(local.hasPending('goals', 'g1')).toBe(false);
  });

  test('concurrent sync calls share one cycle', async () => {
    const local = new MemLocal();
    const remote = new MemRemote();
    const engine = new SyncEngine(local, remote, opts);
    local.write('goals', { id: 'g1', updated_at: 't', title: 'x' });
    await Promise.all([engine.sync(), engine.sync(), engine.sync()]);
    expect(remote.upserts).toBe(1);
  });

  test('stale writes are rejected by the server and replaced locally (fresh-device defaults)', async () => {
    const local = new MemLocal();
    const remote = new MemRemote();
    remote.lww = true;
    remote.serverEdit('profiles', { id: 'u1', updated_at: '2026-10-01T00:00:00Z', display_name: 'Mira', onboarded: true });
    const engine = new SyncEngine(local, remote, { ...opts, tables: ['profiles'] });
    // Placeholder default created on a new device before the first pull.
    local.write('profiles', { id: 'u1', updated_at: '2000-01-01T00:00:00.000Z', display_name: null, onboarded: false });
    await engine.sync();
    expect(remote.rows.get('profiles/u1')!.display_name).toBe('Mira');
    expect(local.getRow('profiles', 'u1')!.display_name).toBe('Mira');
    expect(local.getRow('profiles', 'u1')!.onboarded).toBe(true);
    expect(local.outbox).toHaveLength(0);
  });
});
