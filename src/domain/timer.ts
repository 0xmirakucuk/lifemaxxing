/**
 * Pure focus-timer math. All values derive from persisted wall-clock
 * timestamps, so the timer stays correct across backgrounding and restarts.
 * Breaks and paused time never count as focus.
 */
export type TimerMode = 'pomodoro' | 'stopwatch';
export type TimerPhase = 'idle' | 'focus' | 'break';

export interface TimerSettings {
  focusMinutes: number;
  breakMinutes: number;
}

export interface TimerCore {
  mode: TimerMode;
  phase: TimerPhase;
  running: boolean;
  segmentStartedAt: number | null;
  accumulatedFocusMs: number;
  breakStartedAt: number | null;
  breakAccumulatedMs: number;
  settings: TimerSettings;
}

export function focusElapsedMs(s: TimerCore, now = Date.now()): number {
  const running = s.phase === 'focus' && s.running && s.segmentStartedAt != null ? now - s.segmentStartedAt : 0;
  return s.accumulatedFocusMs + Math.max(0, running);
}

export function breakElapsedMs(s: TimerCore, now = Date.now()): number {
  const running = s.phase === 'break' && s.running && s.breakStartedAt != null ? now - s.breakStartedAt : 0;
  return s.breakAccumulatedMs + Math.max(0, running);
}

/** Milliseconds remaining in the current pomodoro phase (null for stopwatch). */
export function remainingMs(s: TimerCore, now = Date.now()): number | null {
  if (s.mode !== 'pomodoro') return null;
  if (s.phase === 'break') return s.settings.breakMinutes * 60_000 - breakElapsedMs(s, now);
  return s.settings.focusMinutes * 60_000 - focusElapsedMs(s, now);
}

/** Seconds to save for a finished focus phase: never more than measured or planned. */
export function savableFocusSeconds(s: TimerCore, now = Date.now()): number {
  const measured = Math.round(focusElapsedMs(s, now) / 1000);
  return s.mode === 'pomodoro' ? Math.min(measured, s.settings.focusMinutes * 60) : measured;
}
