// Web preview driver: an in-memory SQLite (sql.js) running synchronously on
// the main thread, snapshotted to localStorage. The web build is a
// development preview only; iOS and Android use expo-sqlite (see driver.ts).
import initSqlJs from 'sql.js/dist/sql-wasm-inline.js';
import type { SqlValue } from './schema';
import type { SyncDb } from './driver';

type SqlJsDatabase = {
  run(sql: string, params?: SqlValue[]): void;
  exec(sql: string): unknown;
  prepare(sql: string): { bind(p: SqlValue[]): void; step(): boolean; getAsObject(): Record<string, unknown>; free(): void };
  export(): Uint8Array;
};

let SQL: { Database: new (data?: Uint8Array) => SqlJsDatabase } | null = null;
const STORE_KEY = 'lifemaxxing-web-db';

export async function prepareDriver(): Promise<void> {
  if (!SQL) SQL = (await initSqlJs()) as typeof SQL;
}

function load(): Uint8Array | undefined {
  try {
    const raw = globalThis.localStorage?.getItem(STORE_KEY);
    if (!raw) return undefined;
    const bin = atob(raw);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return undefined;
  }
}

export function openDriver(_name: string): SyncDb {
  if (!SQL) throw new Error('Web database not initialised');
  const db = new SQL.Database(load());
  let timer: ReturnType<typeof setTimeout> | null = null;
  let depth = 0;
  const persist = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        const bytes = db.export();
        let bin = '';
        for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        globalThis.localStorage?.setItem(STORE_KEY, btoa(bin));
      } catch {
        // Storage full or unavailable: the preview keeps working in memory.
      }
    }, 400);
  };
  const all = <T,>(sql: string, params: SqlValue[]): T[] => {
    const st = db.prepare(sql);
    try {
      st.bind(params);
      const rows: T[] = [];
      while (st.step()) rows.push(st.getAsObject() as T);
      return rows;
    } finally {
      st.free();
    }
  };
  return {
    execSync: (sql) => {
      db.exec(sql);
      persist();
    },
    runSync: (sql, params) => {
      db.run(sql, params);
      if (depth === 0) persist();
    },
    getAllSync: all,
    getFirstSync: <T,>(sql: string, params: SqlValue[]) => all<T>(sql, params)[0] ?? null,
    withTransactionSync: (fn) => {
      db.run('BEGIN');
      depth++;
      try {
        fn();
        db.run('COMMIT');
      } catch (e) {
        db.run('ROLLBACK');
        throw e;
      } finally {
        depth--;
        persist();
      }
    },
  };
}
