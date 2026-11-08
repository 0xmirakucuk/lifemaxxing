import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { onDbChange } from '../db/client';
import { today as todayKey } from '../db/repos/profile';
import { useSession } from '../stores/session';

let version = 0;
const subs = new Set<() => void>();
let wired = false;

function subscribe(cb: () => void) {
  if (!wired) {
    wired = true;
    onDbChange(() => {
      version++;
      subs.forEach((f) => f());
    });
  }
  subs.add(cb);
  return () => subs.delete(cb);
}

export function useDbVersion(): number {
  return useSyncExternalStore(subscribe, () => version, () => version);
}

/**
 * Reads local data synchronously from SQLite and re-runs whenever the local
 * database changes (writes, sync pulls). Local reads are fast and offline.
 */
export function useData<T>(fn: () => T, deps: unknown[] = []): T | undefined {
  const v = useDbVersion();
  const uid = useSession((s) => s.userId);
  const day = useToday();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => (uid ? fn() : undefined), [v, uid, day, ...deps]);
}

/** Current date key in the user's timezone; updates at midnight and on resume. */
export function useToday(): string {
  const uid = useSession((s) => s.userId);
  const [day, setDay] = useState(() => safeToday());
  useEffect(() => {
    const check = () => setDay((d) => {
      const t = safeToday();
      return t === d ? d : t;
    });
    check();
    const t = setInterval(check, 60_000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, [uid]);
  return day;
}

function safeToday(): string {
  try {
    return todayKey();
  } catch {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
}
