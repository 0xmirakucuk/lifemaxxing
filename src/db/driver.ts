import * as SQLite from 'expo-sqlite';
import type { SqlValue } from './schema';

/** Minimal synchronous SQLite surface used by the data layer. */
export interface SyncDb {
  execSync(sql: string): void;
  runSync(sql: string, params: SqlValue[]): void;
  getAllSync<T>(sql: string, params: SqlValue[]): T[];
  getFirstSync<T>(sql: string, params: SqlValue[]): T | null;
  withTransactionSync(fn: () => void): void;
}

/** Native (iOS/Android): expo-sqlite, persisted on the device. */
export async function prepareDriver(): Promise<void> {}

export function openDriver(name: string): SyncDb {
  const db = SQLite.openDatabaseSync(name);
  db.execSync('PRAGMA journal_mode = WAL;');
  db.execSync('PRAGMA foreign_keys = OFF;');
  return {
    execSync: (sql) => db.execSync(sql),
    runSync: (sql, params) => void db.runSync(sql, params),
    getAllSync: <T,>(sql: string, params: SqlValue[]) => db.getAllSync<T>(sql, params),
    getFirstSync: <T,>(sql: string, params: SqlValue[]) => db.getFirstSync<T>(sql, params) ?? null,
    withTransactionSync: (fn) => db.withTransactionSync(fn),
  };
}
