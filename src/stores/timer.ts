import { create } from 'zustand';
import { kvGet, kvSet } from '../db/client';

/**
 * Focus timer state machine. All timing is derived from persisted wall-clock
 * timestamps, so the timer stays accurate in the background and across app
 * restarts; intervals are used only to refresh the display.
 *
 * focus time = sum of completed focus segments + current running segment.
 * Breaks and paused time never count as focus.
 */
export type TimerMode = 'pomodoro' | 'stopwatch';
export type TimerPhase = 'idle' | 'focus' | 'break';

export interface TimerSettings {
  focusMinutes: number;
  breakMinutes: number;
}

export interface TimerState {
  mode: TimerMode;
  phase: TimerPhase;
  running: boolean;
  sessionStartedAt: string | null; // first start of this session
  segmentStartedAt: number | null; // epoch ms of current running segment
  accumulatedFocusMs: number; // focus ms from completed segments
  breakStartedAt: number | null;
  breakAccumulatedMs: number;
  goalId: string | null;
  eventId: string | null;
  settings: TimerSettings;
  completedPomodoros: number;
}

const KV = 'timer_state_v1';

const initial: TimerState = {
  mode: 'pomodoro',
  phase: 'idle',
  running: false,
  sessionStartedAt: null,
  segmentStartedAt: null,
  accumulatedFocusMs: 0,
  breakStartedAt: null,
  breakAccumulatedMs: 0,
  goalId: null,
  eventId: null,
  settings: { focusMinutes: 25, breakMinutes: 5 },
  completedPomodoros: 0,
};

export function focusElapsedMs(s: TimerState, now = Date.now()): number {
  const running = s.phase === 'focus' && s.running && s.segmentStartedAt ? now - s.segmentStartedAt : 0;
  return s.accumulatedFocusMs + Math.max(0, running);
}

export function breakElapsedMs(s: TimerState, now = Date.now()): number {
  const running = s.phase === 'break' && s.running && s.breakStartedAt ? now - s.breakStartedAt : 0;
  return s.breakAccumulatedMs + Math.max(0, running);
}

/** Milliseconds remaining in the current pomodoro phase (null for stopwatch). */
export function remainingMs(s: TimerState, now = Date.now()): number | null {
  if (s.mode !== 'pomodoro') return null;
  if (s.phase === 'break') return s.settings.breakMinutes * 60_000 - breakElapsedMs(s, now);
  return s.settings.focusMinutes * 60_000 - focusElapsedMs(s, now);
}

interface Actions {
  hydrate: () => void;
  configure: (patch: Partial<Pick<TimerState, 'mode' | 'goalId' | 'eventId'>> & { settings?: Partial<TimerSettings> }) => void;
  start: () => void;
  pause: () => void;
  resume: () => void;
  /** Ends the focus phase at the current time; returns elapsed focus ms. */
  stopFocus: () => number;
  startBreak: () => void;
  endBreak: () => void;
  reset: () => void;
}

function persist(s: TimerState) {
  try {
    kvSet(KV, JSON.stringify(s));
  } catch {
    // DB not ready; state still lives in memory.
  }
}

export const useTimer = create<TimerState & Actions>((set, get) => {
  const update = (patch: Partial<TimerState>) => {
    set(patch);
    const cur = get();
    const state = Object.fromEntries(Object.keys(initial).map((k) => [k, cur[k as keyof TimerState]])) as unknown as TimerState;
    persist(state);
  };
  return {
    ...initial,
    hydrate() {
      try {
        const raw = kvGet(KV);
        if (raw) set({ ...initial, ...JSON.parse(raw) });
      } catch {
        set(initial);
      }
    },
    configure(patch) {
      const s = get();
      if (s.phase !== 'idle' && patch.mode && patch.mode !== s.mode) return;
      update({
        ...(patch.mode ? { mode: patch.mode } : {}),
        ...('goalId' in patch ? { goalId: patch.goalId ?? null } : {}),
        ...('eventId' in patch ? { eventId: patch.eventId ?? null } : {}),
        ...(patch.settings ? { settings: { ...s.settings, ...patch.settings } } : {}),
      });
    },
    start() {
      const now = Date.now();
      update({
        phase: 'focus',
        running: true,
        sessionStartedAt: get().sessionStartedAt ?? new Date(now).toISOString(),
        segmentStartedAt: now,
        breakStartedAt: null,
        breakAccumulatedMs: 0,
      });
    },
    pause() {
      const s = get();
      if (!s.running) return;
      const now = Date.now();
      if (s.phase === 'focus') update({ running: false, accumulatedFocusMs: focusElapsedMs(s, now), segmentStartedAt: null });
      else if (s.phase === 'break') update({ running: false, breakAccumulatedMs: breakElapsedMs(s, now), breakStartedAt: null });
    },
    resume() {
      const s = get();
      if (s.running || s.phase === 'idle') return;
      const now = Date.now();
      if (s.phase === 'focus') update({ running: true, segmentStartedAt: now });
      else update({ running: true, breakStartedAt: now });
    },
    stopFocus() {
      const s = get();
      const elapsed = focusElapsedMs(s);
      update({ running: false, accumulatedFocusMs: elapsed, segmentStartedAt: null });
      return elapsed;
    },
    startBreak() {
      const s = get();
      update({
        phase: 'break',
        running: true,
        accumulatedFocusMs: focusElapsedMs(s),
        segmentStartedAt: null,
        breakStartedAt: Date.now(),
        breakAccumulatedMs: 0,
        completedPomodoros: s.completedPomodoros + 1,
      });
    },
    endBreak() {
      update({ phase: 'idle', running: false, breakStartedAt: null, breakAccumulatedMs: 0, accumulatedFocusMs: 0, sessionStartedAt: null });
    },
    reset() {
      const s = get();
      update({ ...initial, mode: s.mode, settings: s.settings, goalId: s.goalId, completedPomodoros: s.completedPomodoros });
    },
  };
});
