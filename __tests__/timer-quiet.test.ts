import { inQuietHours, respectQuiet } from '../src/domain/quietHours';
import { breakElapsedMs, focusElapsedMs, remainingMs, savableFocusSeconds, type TimerCore } from '../src/domain/timer';

const base: TimerCore = {
  mode: 'pomodoro', phase: 'idle', running: false, segmentStartedAt: null, accumulatedFocusMs: 0,
  breakStartedAt: null, breakAccumulatedMs: 0, settings: { focusMinutes: 25, breakMinutes: 5 },
};

describe('focus timer math', () => {
  test('uses timestamps, so time passes while backgrounded', () => {
    const t0 = 1_000_000;
    const s: TimerCore = { ...base, phase: 'focus', running: true, segmentStartedAt: t0 };
    expect(focusElapsedMs(s, t0 + 10 * 60_000)).toBe(10 * 60_000);
    expect(remainingMs(s, t0 + 10 * 60_000)).toBe(15 * 60_000);
  });
  test('paused time does not count', () => {
    const s: TimerCore = { ...base, phase: 'focus', running: false, accumulatedFocusMs: 5 * 60_000 };
    expect(focusElapsedMs(s, Date.now() + 3_600_000)).toBe(5 * 60_000);
  });
  test('breaks never count as focus', () => {
    const t0 = 2_000_000;
    const s: TimerCore = { ...base, phase: 'break', running: true, accumulatedFocusMs: 25 * 60_000, breakStartedAt: t0 };
    expect(focusElapsedMs(s, t0 + 4 * 60_000)).toBe(25 * 60_000);
    expect(breakElapsedMs(s, t0 + 4 * 60_000)).toBe(4 * 60_000);
    expect(remainingMs(s, t0 + 4 * 60_000)).toBe(60_000);
  });
  test('pomodoro saves at most the planned length; stopwatch saves actual', () => {
    const t0 = 0;
    const p: TimerCore = { ...base, phase: 'focus', running: true, segmentStartedAt: t0 };
    expect(savableFocusSeconds(p, t0 + 40 * 60_000)).toBe(25 * 60);
    const w: TimerCore = { ...p, mode: 'stopwatch' };
    expect(savableFocusSeconds(w, t0 + 40 * 60_000)).toBe(40 * 60);
    expect(remainingMs(w)).toBeNull();
  });
});

describe('quiet hours', () => {
  test('overnight window', () => {
    expect(inQuietHours(23 * 60, '22:00', '07:30')).toBe(true);
    expect(inQuietHours(6 * 60, '22:00', '07:30')).toBe(true);
    expect(inQuietHours(8 * 60, '22:00', '07:30')).toBe(false);
  });
  test('daytime window and disabled', () => {
    expect(inQuietHours(13 * 60, '12:00', '14:00')).toBe(true);
    expect(inQuietHours(13 * 60, null, null)).toBe(false);
  });
  test('reminders are moved to the end of quiet hours', () => {
    expect(respectQuiet('06:00', { quiet_start: '22:00', quiet_end: '07:30' })).toBe('07:30');
    expect(respectQuiet('09:00', { quiet_start: '22:00', quiet_end: '07:30' })).toBe('09:00');
  });
});
