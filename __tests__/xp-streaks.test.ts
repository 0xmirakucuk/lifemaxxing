import { history } from '../src/domain/progress';
import { activityStreak, goalStreak } from '../src/domain/streaks';
import { desiredGoalXp, goalXpScope, reconcileXp, totalXp, type XpEvent } from '../src/domain/xp';
import { levelFromXp } from '../src/domain/levels';
import { goal, log, MON, rule } from './helpers';

function applyRecon(events: XpEvent[], recon: ReturnType<typeof reconcileXp>): XpEvent[] {
  let out = events.map((e) => {
    if (recon.revoke.some((r) => r.id === e.id)) return { ...e, revokedAt: 'now' };
    if (recon.revive.some((r) => r.id === e.id)) return { ...e, revokedAt: null };
    const u = recon.update.find((x) => x.event.id === e.id);
    return u ? { ...e, amount: u.amount } : e;
  });
  out = out.concat(recon.insert.map((d) => ({ id: d.sourceKey, sourceKey: d.sourceKey, amount: d.amount, reason: d.reason, revokedAt: null })));
  return out;
}

describe('XP', () => {
  const g = goal([rule({ kind: 'daily' }, 30)]);
  const scope = goalXpScope('g1', []);

  test('awards once per completed period and is idempotent', () => {
    const logs = [log('2026-01-01', 30), log('2026-01-01', 30), log('2026-01-02', 40)];
    let events: XpEvent[] = [];
    for (let i = 0; i < 3; i++) {
      events = applyRecon(events, reconcileXp(events, desiredGoalXp(g, logs, [], '2026-01-02', MON), scope));
    }
    expect(events).toHaveLength(2);
    expect(totalXp(events)).toBe(30);
  });

  test('toggling completion does not farm XP; reversal revokes', () => {
    const l = log('2026-01-01', 30);
    let events: XpEvent[] = [];
    for (let i = 0; i < 5; i++) {
      const logs = i % 2 === 0 ? [l] : [{ ...l, deletedAt: 'x' }];
      events = applyRecon(events, reconcileXp(events, desiredGoalXp(g, logs, [], '2026-01-01', MON), scope));
    }
    expect(events).toHaveLength(1); // single row, revived/revoked
    expect(totalXp(events)).toBe(15);
    events = applyRecon(events, reconcileXp(events, desiredGoalXp(g, [], [], '2026-01-01', MON), scope));
    expect(totalXp(events)).toBe(0);
  });

  test('weekly targets earn the period reward', () => {
    const w = goal([rule({ kind: 'weekly', interval: 1 }, 3, '2026-11-02')], 'quantitative', '2026-11-02');
    const d = desiredGoalXp(w, [log('2026-11-02', 3)], [], '2026-11-08', MON);
    expect(d).toEqual([expect.objectContaining({ amount: 40 })]);
  });

  test('reconciliation leaves other scopes untouched', () => {
    const other: XpEvent = { id: 'f', sourceKey: 'focus:s1', amount: 10, reason: '', revokedAt: null };
    const r = reconcileXp([other], [], scope);
    expect(r.revoke).toHaveLength(0);
  });

  test('levels', () => {
    expect(levelFromXp(0)).toMatchObject({ level: 1, current: 0, needed: 100 });
    expect(levelFromXp(100).level).toBe(2);
    expect(levelFromXp(299).level).toBe(2);
    expect(levelFromXp(300).level).toBe(3);
  });
});

describe('streaks', () => {
  test('daily streak; today in progress does not break it', () => {
    const g = goal([rule({ kind: 'daily' }, 1)], 'binary');
    const logs = ['2026-11-04', '2026-11-05', '2026-11-06', '2026-11-07'].map((d) => log(d));
    const res = history(g, '2026-11-01', '2026-11-08', logs, [], MON);
    expect(goalStreak(res, '2026-11-08')).toEqual({ current: 4, best: 4 });
  });

  test('weekly goal keeps its streak regardless of weekday', () => {
    const g = goal([rule({ kind: 'weekly', interval: 1 }, 3, '2026-10-19')], 'quantitative', '2026-10-19');
    // Two weeks completed on different weekdays, current week (Nov 2-8) still empty on Wednesday.
    const logs = [log('2026-10-19', 3), log('2026-10-31', 1), log('2026-10-28', 2), log('2026-11-01', 3)];
    const res = history(g, '2026-10-19', '2026-11-04', logs, [], MON);
    expect(goalStreak(res, '2026-11-04').current).toBe(2);
  });

  test('a missed past period resets the current streak', () => {
    const g = goal([rule({ kind: 'daily' }, 1)], 'binary');
    const logs = [log('2026-11-01'), log('2026-11-02'), log('2026-11-04')];
    const res = history(g, '2026-11-01', '2026-11-05', logs, [], MON);
    expect(goalStreak(res, '2026-11-05')).toEqual({ current: 1, best: 2 });
  });

  test('activity streak', () => {
    const days = new Set(['2026-11-05', '2026-11-06', '2026-11-07']);
    expect(activityStreak(days, '2026-11-08')).toBe(3);
    expect(activityStreak(new Set([...days, '2026-11-08']), '2026-11-08')).toBe(4);
    expect(activityStreak(days, '2026-11-09')).toBe(0);
  });
});
