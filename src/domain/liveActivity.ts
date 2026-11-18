/**
 * Maps focus-timer state to the props of the lock screen / Dynamic Island Live Activity.
 * See docs/focus-live-activity.md.
 *
 * The countdown is drawn by the system from [startMs, endMs] (SwiftUI `timerInterval`), so the
 * app only sends an update when the state changes, never once per second. Pausing is encoded by
 * shifting the interval so elapsed time stays right, then freezing it at `pausedAtMs`.
 */
import { breakElapsedMs, focusElapsedMs, type TimerCore } from './timer';

export interface FocusActivityProps {
  mode: 'pomodoro' | 'stopwatch';
  phase: 'focus' | 'break';
  /** Start of the timer interval: now minus the time already elapsed in this phase. */
  startMs: number;
  /** Pomodoro: startMs + phase length. Stopwatch: startMs + STOPWATCH_SPAN_MS. */
  endMs: number;
  /** When paused, the moment the timer froze; null while running. */
  pausedAtMs: number | null;
  /** The pomodoro phase has run its full length (waiting to be saved, or break over). */
  complete: boolean;
  goalTitle: string | null;
  completedPomodoros: number;
  accent: string;
  /** Coral Stack shows its sparkle; Lavender a plain timer glyph. */
  sparkle: boolean;
}

export interface ActivityExtras {
  goalTitle: string | null;
  completedPomodoros: number;
  accent: string;
  sparkle: boolean;
}

/** iOS ends a Live Activity after 8 hours, so a stopwatch interval never needs to be longer. */
export const STOPWATCH_SPAN_MS = 8 * 3_600_000;

/** Props for the current state, or null when no activity should be shown (idle). */
export function toActivityProps(s: TimerCore, now: number, extras: ActivityExtras): FocusActivityProps | null {
  if (s.phase === 'idle') return null;
  const elapsed = s.phase === 'break' ? breakElapsedMs(s, now) : focusElapsedMs(s, now);
  const startMs = now - elapsed;
  const span =
    s.mode === 'stopwatch'
      ? STOPWATCH_SPAN_MS
      : (s.phase === 'break' ? s.settings.breakMinutes : s.settings.focusMinutes) * 60_000;
  return {
    mode: s.mode,
    phase: s.phase,
    startMs,
    endMs: startMs + span,
    pausedAtMs: s.running ? null : now,
    complete: s.mode === 'pomodoro' && elapsed >= span - 1000,
    goalTitle: s.phase === 'break' ? null : extras.goalTitle,
    completedPomodoros: extras.completedPomodoros,
    accent: extras.accent,
    sparkle: extras.sparkle,
  };
}

/** When the activity's content goes stale: the end of a running pomodoro phase. */
export function staleDateMs(p: FocusActivityProps): number | undefined {
  return p.mode === 'pomodoro' && p.pausedAtMs === null && !p.complete ? p.endMs : undefined;
}

/**
 * Whether two prop sets show the same thing. Intervals recomputed a few ms apart for the same
 * running segment are treated as equal, so re-syncing without a state change sends nothing.
 */
export function sameActivity(a: FocusActivityProps | null, b: FocusActivityProps | null): boolean {
  if (!a || !b) return a === b;
  const near = (x: number, y: number) => Math.abs(x - y) < 1500;
  // Running: the interval is anchored in wall-clock time. Paused: it slides with `now`, so compare
  // how far into the interval the timer froze instead.
  const anchor = (p: FocusActivityProps) => (p.pausedAtMs === null ? p.startMs : p.pausedAtMs - p.startMs);
  return (
    a.mode === b.mode &&
    a.phase === b.phase &&
    (a.pausedAtMs === null) === (b.pausedAtMs === null) &&
    near(anchor(a), anchor(b)) &&
    near(a.endMs - a.startMs, b.endMs - b.startMs) &&
    a.complete === b.complete &&
    a.goalTitle === b.goalTitle &&
    a.completedPomodoros === b.completedPomodoros &&
    a.accent === b.accent &&
    a.sparkle === b.sparkle
  );
}
