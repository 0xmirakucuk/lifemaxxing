import { sameActivity, staleDateMs, STOPWATCH_SPAN_MS, toActivityProps, type ActivityExtras } from '../src/domain/liveActivity';
import type { TimerCore } from '../src/domain/timer';

const base: TimerCore = {
  mode: 'pomodoro', phase: 'idle', running: false, segmentStartedAt: null, accumulatedFocusMs: 0,
  breakStartedAt: null, breakAccumulatedMs: 0, settings: { focusMinutes: 25, breakMinutes: 5 },
};
const extras: ActivityExtras = { goalTitle: 'Deep work', completedPomodoros: 1, accent: '#F67462', sparkle: true };
const MIN = 60_000;
const t0 = 10_000_000;

describe('live activity props', () => {
  test('idle shows nothing', () => {
    expect(toActivityProps(base, t0, extras)).toBeNull();
  });

  test('running focus: interval covers the whole phase and goes stale at its end', () => {
    const s: TimerCore = { ...base, phase: 'focus', running: true, segmentStartedAt: t0 - 5 * MIN };
    const p = toActivityProps(s, t0, extras)!;
    expect(p.startMs).toBe(t0 - 5 * MIN);
    expect(p.endMs).toBe(t0 + 20 * MIN);
    expect(p.pausedAtMs).toBeNull();
    expect(p.complete).toBe(false);
    expect(p.goalTitle).toBe('Deep work');
    expect(staleDateMs(p)).toBe(t0 + 20 * MIN);
  });

  test('paused focus freezes at the elapsed time and never goes stale', () => {
    const s: TimerCore = { ...base, phase: 'focus', running: false, accumulatedFocusMs: 7 * MIN };
    const p = toActivityProps(s, t0, extras)!;
    expect(p.pausedAtMs).toBe(t0);
    expect(p.endMs - p.pausedAtMs!).toBe(18 * MIN); // remaining shown while paused
    expect(staleDateMs(p)).toBeUndefined();
  });

  test('resuming leaves the paused time out', () => {
    // 7 minutes before the pause, then a 30 minute pause, then resumed 2 minutes ago.
    const s: TimerCore = { ...base, phase: 'focus', running: true, accumulatedFocusMs: 7 * MIN, segmentStartedAt: t0 - 2 * MIN };
    const p = toActivityProps(s, t0, extras)!;
    expect(p.endMs - t0).toBe(16 * MIN);
  });

  test('break uses break length and drops the goal title', () => {
    const s: TimerCore = { ...base, phase: 'break', running: true, breakStartedAt: t0 - MIN };
    const p = toActivityProps(s, t0, extras)!;
    expect(p.phase).toBe('break');
    expect(p.endMs - t0).toBe(4 * MIN);
    expect(p.goalTitle).toBeNull();
  });

  test('a focus phase that ran its full length is complete', () => {
    const s: TimerCore = { ...base, phase: 'focus', running: false, accumulatedFocusMs: 25 * MIN };
    const p = toActivityProps(s, t0, extras)!;
    expect(p.complete).toBe(true);
    expect(staleDateMs(p)).toBeUndefined();
  });

  test('stopwatch counts up over a fixed span and is never complete', () => {
    const s: TimerCore = { ...base, mode: 'stopwatch', phase: 'focus', running: true, segmentStartedAt: t0 - 90 * MIN };
    const p = toActivityProps(s, t0, extras)!;
    expect(p.endMs - p.startMs).toBe(STOPWATCH_SPAN_MS);
    expect(p.complete).toBe(false);
    expect(staleDateMs(p)).toBeUndefined();
  });

  test('re-syncing the same state is not a change; pausing is', () => {
    const run: TimerCore = { ...base, phase: 'focus', running: true, segmentStartedAt: t0 };
    const a = toActivityProps(run, t0 + 1000, extras);
    const b = toActivityProps(run, t0 + 1300, extras);
    expect(sameActivity(a, b)).toBe(true);
    const paused: TimerCore = { ...base, phase: 'focus', running: false, accumulatedFocusMs: 1000 };
    const c = toActivityProps(paused, t0 + 1000, extras);
    expect(sameActivity(a, c)).toBe(false);
    // While paused, the interval slides with `now` but shows the same thing.
    expect(sameActivity(c, toActivityProps(paused, t0 + 60_000, extras))).toBe(true);
    expect(sameActivity(a, toActivityProps(run, t0 + 1000, { ...extras, accent: '#A78BFA' }))).toBe(false);
  });
});
