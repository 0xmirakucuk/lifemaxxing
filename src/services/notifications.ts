import * as Notifications from 'expo-notifications';
import { AppState, Platform } from 'react-native';
import { all, getCurrentUserId, kvGet, kvSet, onDbChange, run } from '../db/client';
import { listGoals } from '../db/repos/goals';
import { occurrencesBetween } from '../db/repos/events';
import { activeDays, logsSince } from '../db/repos/logs';
import { getNotificationPrefs, getProfile, today } from '../db/repos/profile';
import { addDays } from '../domain/dates';
import type { NotificationPrefsRow } from '../db/types';
import type { Lang } from '../domain/notificationCopy';
import { planEngagement, type EngagementPrefs } from '../domain/notificationPlan';
import { inQuietHours, respectQuiet } from '../domain/quietHours';
import { buildGoalViews } from '../features/goalViews';
import { currentActivityStreak } from '../features/stats';

export { inQuietHours, respectQuiet };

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

interface Planned {
  ref: string;
  title: string;
  body: string;
  trigger: Notifications.NotificationTriggerInput;
  data?: Record<string, string>;
}

/** Device language for notification copy: Turkish if the device is Turkish, else English. */
export function deviceLang(): Lang {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale.toLowerCase().startsWith('tr') ? 'tr' : 'en';
  } catch {
    return 'en';
  }
}

const LAST_ACTIVE = 'notifications.lastActive';

/** Records that the app was opened now (drives the come-back schedule). */
export function markActive() {
  if (!getCurrentUserId()) return;
  kvSet(LAST_ACTIVE, new Date().toISOString());
}

export function engagementPrefs(prefs: NotificationPrefsRow): EngagementPrefs {
  return {
    daily: prefs.goal_reminders,
    smartTiming: prefs.smart_timing !== false,
    dailyTime: prefs.daily_reminder_time || '09:00',
    streak: prefs.streak_reminders !== false,
    comeback: prefs.comeback_nudges !== false,
    quietStart: prefs.quiet_start,
    quietEnd: prefs.quiet_end,
  };
}

/** Minute-of-day of recent hand-made logs: when this person usually checks in. */
function recentLogMinutes(): number[] {
  return logsSince(addDays(today(), -30))
    .filter((l) => l.source === 'manual' || l.source === 'quick')
    .map((l) => {
      const d = new Date(l.occurred_at);
      return d.getHours() * 60 + d.getMinutes();
    });
}

function planEngagementNow(prefs: NotificationPrefsRow, channelId?: string): Planned[] {
  const day = today();
  const views = buildGoalViews(day);
  const last = kvGet(LAST_ACTIVE);
  const list = planEngagement(
    {
      now: new Date(),
      lang: deviceLang(),
      name: getProfile()?.display_name?.split(' ')[0] ?? null,
      lastActive: last ? new Date(last) : new Date(),
      todayActive: activeDays(day).has(day),
      todayOpen: views.filter((v) => v.current && !v.current.complete).length,
      streak: currentActivityStreak(day),
      logMinutes: recentLogMinutes(),
    },
    engagementPrefs(prefs),
  );
  return list.map((n) => ({
    ref: n.ref,
    title: n.title,
    body: n.body,
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at, channelId },
    data: { url: n.url },
  }));
}

function plan(prefs: NotificationPrefsRow): Planned[] {
  const channelId = Platform.OS === 'android' ? 'default' : undefined;
  // Engagement first (daily reminder, streak, come-back): at most 2 a day, see domain/notificationPlan.
  const out: Planned[] = planEngagementNow(prefs, channelId);
  // Reminders the person set on individual goals.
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
  // Logs and focus sessions matter too: today's streak nudge is cancelled as soon as there is activity.
  const relevant = new Set(['goals', 'calendar_events', 'notification_preferences', 'progress_logs', 'focus_sessions', 'profiles']);
  unsub = onDbChange((tables) => {
    if (![...tables].some((t) => relevant.has(t))) return;
    if (debounce) clearTimeout(debounce);
    debounce = setTimeout(() => void rescheduleAll(), 1500);
  });
  markActive();
  void rescheduleAll();
  appSub = AppState.addEventListener('change', (st) => {
    if (st !== 'active') return;
    markActive();
    void rescheduleAll();
  });
}

let appSub: { remove: () => void } | null = null;

export function stopNotificationSync() {
  unsub?.();
  unsub = null;
  appSub?.remove();
  appSub = null;
}

export async function cancelAllNotifications() {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
  run('DELETE FROM notification_map');
}
