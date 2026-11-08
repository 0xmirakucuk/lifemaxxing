import * as D from '../src/domain/dates';

describe('date keys', () => {
  test('month boundaries respect calendar months', () => {
    expect(D.endOfMonth('2026-02-10')).toBe('2026-02-28');
    expect(D.endOfMonth('2028-02-10')).toBe('2028-02-29');
    expect(D.endOfMonth('2026-04-30')).toBe('2026-04-30');
    expect(D.endOfMonth('2026-12-01')).toBe('2026-12-31');
  });
  test('addMonths clamps day', () => {
    expect(D.addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(D.addMonths('2026-12-15', 1)).toBe('2027-01-15');
  });
  test('weeks honor week start', () => {
    // 2026-11-08 is a Sunday
    expect(D.weekday('2026-11-08')).toBe(0);
    expect(D.startOfWeek('2026-11-08', 1)).toBe('2026-11-02');
    expect(D.startOfWeek('2026-11-08', 0)).toBe('2026-11-08');
    expect(D.endOfWeek('2026-11-04', 1)).toBe('2026-11-08');
  });
  test('diffDays across DST and years', () => {
    expect(D.diffDays('2026-03-28', '2026-03-30')).toBe(2);
    expect(D.diffDays('2026-12-31', '2027-01-01')).toBe(1);
  });
  test('toDateKey uses the user timezone', () => {
    const instant = '2026-11-08T23:30:00Z';
    expect(D.toDateKey(instant, 'UTC')).toBe('2026-11-08');
    expect(D.toDateKey(instant, 'Europe/Rome')).toBe('2026-11-09');
    expect(D.toDateKey(instant, 'America/Los_Angeles')).toBe('2026-11-08');
  });
  test('isDateKey validates', () => {
    expect(D.isDateKey('2026-02-30')).toBe(false);
    expect(D.isDateKey('2026-02-28')).toBe(true);
  });
});
