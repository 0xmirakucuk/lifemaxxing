import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { all, onDbChange, run } from '../db/client';
import { listGoals } from '../db/repos/goals';
import { occurrencesBetween } from '../db/repos/events';
import { getNotificationPrefs, today } from '../db/repos/profile';
import { addDays } from '../domain/dates';
import type { NotificationPrefsRow } from '../db/types';

/**
 * Local notifications. The full set of scheduled reminders is derived from
 * current data and preferences and re-applied after relevant edits, so
 * obsolete reminders are always cancelled. Kept deliberately sparse.
 */

const MAX_SCHEDULED = 48; // iOS allows 64 pending local notifications per app

let handlerSet = false;
function ensureHandler() {
  if (handlerSet || Platform.OS === 'web') return;
  handlerSet = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: 'Reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

export async function permissionStatus(): Promise<'granted' | 'denied' | 'undetermined' | 'unavailable'> {
  if (Platform.OS === 'web') return 'unavailable';
  try {
    const p = await Notifications.getPermissionsAsync();
    return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
  } catch {
    return 'unavailable';
  }
}

/** Asks for permission. Call only in context (e.g. when the user turns reminders on). */
export async function requestPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    ensureHandler();
    await ensureChannel();
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    const res = await Notifications.requestPermissionsAsync();
    return res.granted;
  } catch {
    return false;
  }
}

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

/** Whether a minute-of-day falls inside quiet hours (handles windows past midnight). */
export function inQuietHours(minuteOfDay: number, quietStart: string | null, quietEnd: string | null): boolean {
  if (!quietStart || !quietEnd) return false;
  const s = toMin(quietStart);
  const e = toMin(quietEnd);
  if (s === e) return false;
  return s < e ? minuteOfDay >= s && minuteOfDay < e : minuteOfDay >= s || minuteOfDay < e;
}

/** Moves a time out of quiet hours to the end of the quiet window. */
export function respectQuiet(hhmm: string, prefs: Pick<NotificationPrefsRow, 'quiet_start' | 'quiet_end'>): string {
  return inQuietHours(toMin(hhmm), prefs.quiet_start, prefs.quiet_end) ? (prefs.quiet_end as string) : hhmm;
}

interface Planned {
  ref: string;
  title: string;
  body: string;
  trigger: Notifications.NotificationTriggerInput;
  data?: Record<string, string>;
}

function plan(prefs: NotificationPrefsRow): Planned[] {
  const out: Planned[] = [];
  const channelId = Platform.OS === 'android' ? 'default' : undefined;
  if (prefs.goal_reminders) {
    const [h, m] = respectQuiet(prefs.daily_reminder_time || '09:00', prefs).split(':').map(Number);
    out.push({
      ref: 'daily-plan',
      title: 'Your day is ready',
      body: 'Take a moment to look at today’s quests.',
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: h, minute: m, channelId },
      data: { url: '/home' },
    });
    for (const g of listGoals()) {
      if (!g.reminder_time) continue;
      const [gh, gm] = respectQuiet(g.reminder_time, prefs).split(':').map(Number);
      out.push({
        ref: `goal:${g.id}`,
        title: g.title,
        body: 'A gentle reminder for today — any progress counts.',
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: gh, minute: gm, channelId },
        data: { url: `/goal/${g.id}` },
      });
    }
  }
  if (prefs.weekly_review) {
    const [h, m] = respectQuiet(prefs.weekly_review_time || '18:00', prefs).split(':').map(Number);
    out.push({
      ref: 'weekly-review',
      title: 'Weekly reflection',
      body: 'What went well this week? A few minutes of reflection goes a long way.',
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: (prefs.weekly_review_day ?? 0) + 1, // expo: 1 = Sunday
        hour: h,
        minute: m,
        channelId,
      },
      data: { url: '/notes' },
    });
  }
  if (prefs.event_reminders) {
    const now = Date.now();
    for (const o of occurrencesBetween(today(), addDays(today(), 14))) {
      if (o.completed || o.event.reminder_minutes === null || o.event.reminder_minutes === undefined) continue;
      const at = new Date(o.startAt).getTime() - o.event.reminder_minutes * 60_000;
      if (at <= now + 30_000) continue;
      const d = new Date(at);
      if (inQuietHours(d.getHours() * 60 + d.getMinutes(), prefs.quiet_start, prefs.quiet_end)) continue;
      out.push({
        ref: `event:${o.key}`,
        title: o.event.title,
        body: o.event.reminder_minutes ? `Starts in ${o.event.reminder_minutes} minutes` : 'Starting now',
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: d, channelId },
        data: { url: `/event/${o.event.id}` },
      });
    }
  }
  return out.slice(0, MAX_SCHEDULED);
}

async function cancelRef(ref: string) {
  const row = all<{ notification_id: string }>('SELECT notification_id FROM notification_map WHERE ref = ?', [ref])[0];
  if (row) {
    await Notifications.cancelScheduledNotificationAsync(row.notification_id).catch(() => undefined);
    run('DELETE FROM notification_map WHERE ref = ?', [ref]);
  }
}

let rescheduling: Promise<void> | null = null;

/** Re-applies all reminders (idempotent). */
export async function rescheduleAll(): Promise<void> {
  if (Platform.OS === 'web') return;
  if (rescheduling) return rescheduling;
  rescheduling = (async () => {
    try {
      const prefs = getNotificationPrefs();
      const granted = (await permissionStatus()) === 'granted';
      const planned = prefs && prefs.enabled && granted ? plan(prefs) : [];
      const existing = all<{ ref: string }>("SELECT ref FROM notification_map WHERE ref != 'timer'");
      for (const e of existing) await cancelRef(e.ref);
      if (!planned.length) return;
      ensureHandler();
      await ensureChannel();
      for (const p of planned) {
        const id = await Notifications.scheduleNotificationAsync({
          content: { title: p.title, body: p.body, data: p.data ?? {} },
          trigger: p.trigger,
        });
        run('INSERT OR REPLACE INTO notification_map (ref, notification_id) VALUES (?, ?)', [p.ref, id]);
      }
    } catch (e) {
      console.warn('Notification scheduling failed', e);
    } finally {
      rescheduling = null;
    }
  })();
  return rescheduling;
}

/** Schedules the focus-timer completion alert. */
export async function scheduleTimerAlert(at: Date, title: string, body: string) {
  if (Platform.OS === 'web') return;
  try {
    await cancelRef('timer');
    const prefs = getNotificationPrefs();
    if (prefs && !prefs.timer_alerts) return;
    if ((await permissionStatus()) !== 'granted') return;
    ensureHandler();
    await ensureChannel();
    const id = await Notifications.scheduleNotificationAsync({
      content: { title, body, data: { url: '/focus' } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: at,
        channelId: Platform.OS === 'android' ? 'default' : undefined,
      },
    });
    run('INSERT OR REPLACE INTO notification_map (ref, notification_id) VALUES (?, ?)', ['timer', id]);
  } catch (e) {
    console.warn('Timer alert failed', e);
  }
}

export async function cancelTimerAlert() {
  if (Platform.OS === 'web') return;
  await cancelRef('timer').catch(() => undefined);
}

let unsub: (() => void) | null = null;
let debounce: ReturnType<typeof setTimeout> | null = null;

/** Keeps reminders in sync with edits to goals, events and preferences. */
export function startNotificationSync() {
  ensureHandler();
  stopNotificationSync();
  const relevant = new Set(['goals', 'calendar_events', 'notification_preferences']);
  unsub = onDbChange((tables) => {
    if (![...tables].some((t) => relevant.has(t))) return;
    if (debounce) clearTimeout(debounce);
    debounce = setTimeout(() => void rescheduleAll(), 1500);
  });
  void rescheduleAll();
}

export function stopNotificationSync() {
  unsub?.();
  unsub = null;
}

export async function cancelAllNotifications() {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
  run('DELETE FROM notification_map');
}
