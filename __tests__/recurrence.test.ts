import { applyRuleEdit, effectiveFromForEdit, periodAt, periodsBetween } from '../src/domain/recurrence';
import { goal, MON, rule, SUN } from './helpers';

describe('recurrence periods', () => {
  test('daily', () => {
    const g = goal([rule({ kind: 'daily' })]);
    expect(periodAt(g, '2026-03-05', MON)).toMatchObject({ start: '2026-03-05', end: '2026-03-05' });
    expect(periodAt(g, '2025-12-31', MON)).toBeNull();
  });

  test('weekly uses configured week start and no fixed weekdays', () => {
    const g = goal([rule({ kind: 'weekly', interval: 1 }, 180)]);
    expect(periodAt(g, '2026-11-08', MON)).toMatchObject({ start: '2026-11-02', end: '2026-11-08' });
    expect(periodAt(g, '2026-11-08', SUN)).toMatchObject({ start: '2026-11-08', end: '2026-11-14' });
  });

  test('first weekly period is clipped to goal start', () => {
    const g = goal([rule({ kind: 'weekly', interval: 1 }, 3, '2026-11-05')], 'quantitative', '2026-11-05');
    expect(periodAt(g, '2026-11-06', MON)).toMatchObject({ start: '2026-11-05', end: '2026-11-08' });
  });

  test('every two weeks is anchored to the start week', () => {
    const g = goal([rule({ kind: 'weekly', interval: 2 }, 1, '2026-01-07')], 'binary', '2026-01-07');
    // start week (Mon) 2026-01-05; period clipped to start 01-07 .. 01-18
    expect(periodAt(g, '2026-01-10', MON)).toMatchObject({ start: '2026-01-07', end: '2026-01-18' });
    expect(periodAt(g, '2026-01-19', MON)).toMatchObject({ start: '2026-01-19', end: '2026-02-01' });
    expect(periodAt(g, '2026-02-01', MON)).toMatchObject({ start: '2026-01-19', end: '2026-02-01' });
  });

  test('monthly follows calendar months', () => {
    const g = goal([rule({ kind: 'monthly' })]);
    expect(periodAt(g, '2026-02-14', MON)).toMatchObject({ start: '2026-02-01', end: '2026-02-28' });
    expect(periodAt(g, '2026-03-31', MON)).toMatchObject({ start: '2026-03-01', end: '2026-03-31' });
    expect(periodsBetween(g, '2026-01-01', '2026-12-31', MON)).toHaveLength(12);
  });

  test('custom weekdays only schedule selected days', () => {
    const g = goal([rule({ kind: 'weekdays', days: [1, 3, 5] })]);
    expect(periodAt(g, '2026-11-02', MON)).not.toBeNull(); // Mon
    expect(periodAt(g, '2026-11-03', MON)).toBeNull(); // Tue
    expect(periodsBetween(g, '2026-11-02', '2026-11-08', MON)).toHaveLength(3);
  });

  test('every N days', () => {
    const g = goal([rule({ kind: 'everyNDays', n: 3 })]);
    expect(periodAt(g, '2026-01-01', MON)).toMatchObject({ start: '2026-01-01', end: '2026-01-03' });
    expect(periodAt(g, '2026-01-05', MON)).toMatchObject({ start: '2026-01-04', end: '2026-01-06' });
  });

  test('one-time and date-range goals have a single period', () => {
    const g = goal([rule({ kind: 'range' }, 5)], 'milestone', '2026-09-01', '2027-01-31');
    expect(periodAt(g, '2026-10-01', MON)).toMatchObject({ start: '2026-09-01', end: '2027-01-31' });
    expect(periodAt(g, '2027-02-01', MON)).toBeNull();
    expect(periodsBetween(g, '2026-09-01', '2026-12-31', MON)).toHaveLength(1);
  });

  test('editing a recurring goal preserves historical periods', () => {
    const g = goal([rule({ kind: 'daily' }, 30)]);
    const eff = effectiveFromForEdit(g, { kind: 'weekly', interval: 1 }, '2026-11-05', MON);
    expect(eff).toBe('2026-11-02');
    g.rules = applyRuleEdit(g.rules, rule({ kind: 'weekly', interval: 1 }, 180, eff));
    expect(periodAt(g, '2026-10-30', MON)).toMatchObject({ start: '2026-10-30', end: '2026-10-30' });
    expect(periodAt(g, '2026-10-30', MON)!.rule.targetValue).toBe(30);
    expect(periodAt(g, '2026-11-04', MON)).toMatchObject({ start: '2026-11-02', end: '2026-11-08' });
    expect(periodAt(g, '2026-11-04', MON)!.rule.targetValue).toBe(180);
  });

  test('editing to monthly mid-month clips previous rule periods', () => {
    const g = goal([rule({ kind: 'weekly', interval: 1 }, 3)]);
    const eff = effectiveFromForEdit(g, { kind: 'monthly' }, '2026-11-18', MON);
    expect(eff).toBe('2026-11-01');
    g.rules = applyRuleEdit(g.rules, rule({ kind: 'monthly' }, 10, eff));
    // week of Oct 26 – Nov 1 is clipped to end Oct 31
    expect(periodAt(g, '2026-10-28', MON)).toMatchObject({ start: '2026-10-26', end: '2026-10-31' });
  });
});
