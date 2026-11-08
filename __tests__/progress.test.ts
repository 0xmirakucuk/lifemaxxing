import { addLogDeduped, evaluatePeriod, history, progressOn } from '../src/domain/progress';
import { periodAt } from '../src/domain/recurrence';
import type { Milestone } from '../src/domain/types';
import { goal, log, MON, rule } from './helpers';

describe('progress', () => {
  test('quantitative sums within the period and keeps values above 100%', () => {
    const g = goal([rule({ kind: 'weekly', interval: 1 }, 180)]);
    const logs = [log('2026-11-02', 120), log('2026-11-05', 90), log('2026-11-09', 500)];
    const p = progressOn(g, '2026-11-06', logs, [], MON)!;
    expect(p.value).toBe(210);
    expect(p.ratio).toBeCloseTo(210 / 180);
    expect(p.complete).toBe(true);
  });

  test('deleted logs are excluded (recalculation after deletion)', () => {
    const g = goal([rule({ kind: 'daily' }, 30)]);
    const logs = [log('2026-11-08', 30, { deletedAt: '2026-11-08T12:00:00Z' }), log('2026-11-08', 10)];
    expect(progressOn(g, '2026-11-08', logs, [], MON)!.value).toBe(10);
  });

  test('binary goals complete with any log', () => {
    const g = goal([rule({ kind: 'daily' })], 'binary');
    expect(progressOn(g, '2026-11-08', [], [], MON)!.complete).toBe(false);
    const p = progressOn(g, '2026-11-08', [log('2026-11-08'), log('2026-11-08')], [], MON)!;
    expect(p.complete).toBe(true);
    expect(p.value).toBe(1);
  });

  test('milestone goals measure completed milestones', () => {
    const g = goal([rule({ kind: 'range' })], 'milestone', '2026-09-01', '2027-01-31');
    const ms: Milestone[] = ['Research', 'Design', 'Build', 'Test', 'Deploy'].map((t, i) => ({
      id: `m${i}`, goalId: 'g1', title: t, position: i, completedAt: i < 2 ? '2026-10-01T00:00:00Z' : null, deletedAt: null,
    }));
    const p = evaluatePeriod(g, periodAt(g, '2026-10-02', MON)!, [], ms);
    expect(p).toMatchObject({ value: 2, target: 5, complete: false });
    expect(p.ratio).toBeCloseTo(0.4);
  });

  test('backdated entries count toward their own period', () => {
    const g = goal([rule({ kind: 'daily' }, 30)]);
    const res = history(g, '2026-11-01', '2026-11-03', [log('2026-11-01', 30)], [], MON);
    expect(res.map((r) => r.complete)).toEqual([true, false, false]);
  });

  test('duplicate prevention by id and by source reference', () => {
    const a = log('2026-11-08', 25, { source: 'timer', sourceRef: 'focus:s1' });
    let r = addLogDeduped([], a);
    expect(r.added).toBe(true);
    r = addLogDeduped(r.logs, a);
    expect(r).toMatchObject({ added: false, reason: 'duplicate-id' });
    r = addLogDeduped(r.logs, { ...a, id: 'other' });
    expect(r).toMatchObject({ added: false, reason: 'duplicate-source' });
    // after deleting, the same source can be logged again (correction)
    const corrected = r.logs.map((l) => ({ ...l, deletedAt: 'x' }));
    expect(addLogDeduped(corrected, { ...a, id: 'new' }).added).toBe(true);
  });

  test('monthly boundaries: logs on the 31st belong to that month', () => {
    const g = goal([rule({ kind: 'monthly' }, 2)], 'quantitative');
    const logs = [log('2026-10-31'), log('2026-11-01')];
    expect(progressOn(g, '2026-10-15', logs, [], MON)!.value).toBe(1);
    expect(progressOn(g, '2026-11-30', logs, [], MON)!.value).toBe(1);
  });
});
